import { haversineMeters } from '../utils/geo.js';
import { getPosition, clearRoom, clearPlayer } from './locationService.js';
import GamePlayer from '../models/GamePlayer.js';
import Room from '../models/Room.js';
import { AppError } from '../utils/AppError.js';
import mongoose from 'mongoose';
import { recordMatch } from './matchService.js';

// Server-authoritative match rules. Nothing here trusts the client for role, health, zone, tags or winners.
// Live match state is held in memory for the duration of a match.
// NOTE: a server restart ends in-progress matches (state is not restored).

export const STAGE_FRACTIONS = [1, 0.7, 0.44, 0.24, 0.08]; // 500 m -> 350 -> 220 -> 120 -> 40 at the default
export const WARN_BEFORE_SHRINK_MS = 60_000;
export const FIX_MAX_AGE_MS = 10_000; // ignore positions older than this for zone damage and nearby checks
// GPS error allowed before a hider counts as outside. Capped so a noisy fix can't hide a player outside the zone.
export const ZONE_GPS_MARGIN_CAP_M = 20;
// Tag checks use the same freshness window as the Seeker's nearby list, so a hider shown as "in range" can be tagged.
export const TAG_FIX_MAX_AGE_MS = 10_000;
export const TAG_MAX_ACCURACY_M = 40;
export const TAG_COOLDOWN_MS = 10_000;
export const TICK_MS = 1000;
export const NEARBY_EVERY_MS = 2000;

const runs = new Map(); // room code -> run
const roomChannel = (code) => `room:${code}`;
const userChannel = (id) => `user:${id}`;

const fail = (message, statusCode) => Object.assign(new Error(message), { statusCode });

// Zone shrinks through the stages evenly across the match.
export function zoneAt(run, now = Date.now()) {
  const total = run.endsAt - run.startedAt;
  const stageCount = STAGE_FRACTIONS.length;
  const interval = total / stageCount;
  const elapsed = Math.max(0, now - run.startedAt);
  const idx = Math.min(stageCount - 1, Math.floor(elapsed / interval));
  const nextIdx = idx + 1;
  const nextShrinkAt = nextIdx < stageCount ? run.startedAt + nextIdx * interval : null;
  return {
    center: run.center,
    radiusM: Math.round(run.startRadius * STAGE_FRACTIONS[idx]),
    stage: idx + 1,
    stageCount,
    nextRadiusM: nextShrinkAt ? Math.round(run.startRadius * STAGE_FRACTIONS[nextIdx]) : null,
    nextShrinkAt: nextShrinkAt ? new Date(nextShrinkAt).toISOString() : null,
    warning: nextShrinkAt != null && nextShrinkAt - now <= WARN_BEFORE_SHRINK_MS,
  };
}

function aliveCount(run, role) {
  let n = 0;
  for (const p of run.players.values()) if (p.status === 'alive' && (!role || p.role === role)) n++;
  return n;
}

// Public state a viewer may see (zone is public; health is only shown to its owner).
export function snapshot(code, viewerId, now = Date.now()) {
  const run = runs.get(code);
  if (!run) return null;
  const me = run.players.get(viewerId);
  return {
    zone: zoneAt(run, now),
    aliveCount: aliveCount(run),
    finished: run.finished,
    winner: run.winner,
    me: me ? { health: me.health, status: me.status, eliminationReason: me.reason } : null,
  };
}

export function isRunning(code) {
  return runs.has(code);
}

export function begin({ io, room, members }) {
  const now = Date.now();
  const players = new Map(
    members.map((m) => [
      m.userId.toString(),
      { userId: m.userId.toString(), username: m.username, role: m.role, avatarId: m.avatarId, health: 100, status: 'alive', lastDamageAt: null, outsideSince: null, lastTagAt: 0, tags: 0, reason: null, eliminatedAt: null },
    ])
  );
  const run = {
    matchId: new mongoose.Types.ObjectId(),
    roomId: room._id.toString(),
    code: room.roomCode,
    io,
    startedAt: now,
    endsAt: now + room.settings.matchDurationMin * 60_000,
    center: { lat: room.playingArea.center.lat, lng: room.playingArea.center.lng },
    startRadius: Math.min(room.settings.startRadiusM, room.playingArea.radiusM),
    damagePerTick: room.settings.damagePerTick,
    damageIntervalMs: room.settings.damageIntervalSec * 1000,
    detectionRadius: room.settings.detectionRadiusM,
    tagRadius: room.settings.taggingRadiusM,
    players,
    finished: false,
    winner: null,
    lastZoneKey: null,
    lastNearbyKey: new Map(),
    lastNearbyAt: 0,
  };
  runs.set(room.roomCode, run);
  emitZone(run, now);
  return run;
}

function emitZone(run, now = Date.now()) {
  const zone = zoneAt(run, now);
  const key = `${zone.radiusM}|${zone.stage}|${zone.warning}|${aliveCount(run)}`;
  if (key === run.lastZoneKey) return;
  run.lastZoneKey = key;
  run.io.to(roomChannel(run.code)).emit('zone:updated', { ...zone, aliveCount: aliveCount(run) });
}

function freshFix(run, userId, now, maxAge) {
  const pos = getPosition(run.roomId, userId);
  return pos && now - pos.receivedAt <= maxAge ? pos : null;
}

function persistPlayer(run, p) {
  const update = { health: p.health, status: p.status, eliminatedAt: p.eliminatedAt, eliminationReason: p.reason };
  if (p.status !== 'alive') update.active = false;
  GamePlayer.updateOne({ roomId: run.roomId, userId: p.userId }, update).catch((err) => console.error('[engine] persist player failed', err.message));
}

function eliminate(run, p, reason, byUserId = null, now = Date.now()) {
  if (run.finished || p.status !== 'alive') return;
  p.status = 'eliminated';
  p.reason = reason;
  p.eliminatedAt = new Date(now);
  persistPlayer(run, p);
  clearPlayer(run.roomId, p.userId);

  const payload = { userId: p.userId, username: p.username, role: p.role, reason, at: p.eliminatedAt };
  run.io.to(roomChannel(run.code)).emit('player:eliminated', payload);
  run.io.to(userChannel(p.userId)).emit('player:eliminated', { ...payload, you: true });
  if (reason === 'tagged') {
    run.io.to(roomChannel(run.code)).emit('player:tagged', { by: byUserId, target: p.userId });
  }
  checkWinner(run, now);
}

function checkWinner(run, now = Date.now()) {
  if (run.finished) return;
  const hidersAlive = aliveCount(run, 'hider');
  const seekersAlive = aliveCount(run, 'seeker');
  if (hidersAlive === 0) return finish(run, 'seekers', 'all_hiders_eliminated', now);
  if (seekersAlive === 0) return finish(run, 'hiders', 'all_seekers_eliminated', now);
}

function finish(run, winner, reason, now = Date.now()) {
  run.finished = true;
  run.winner = winner;
  const survivors = [...run.players.values()].filter((p) => p.status === 'alive').map((p) => ({ userId: p.userId, username: p.username, role: p.role }));
  const eliminated = [...run.players.values()].filter((p) => p.status !== 'alive').map((p) => ({ userId: p.userId, username: p.username, role: p.role, reason: p.reason }));
  Room.updateOne({ roomCode: run.code }, { status: 'finished', winner, endedAt: new Date(now) }).catch((err) => console.error('[engine] persist room failed', err.message));

  const record = {
    roomCode: run.code,
    startedAt: new Date(run.startedAt),
    endedAt: new Date(now),
    durationSec: Math.round((now - run.startedAt) / 1000),
    winner,
    reason,
    playerCount: run.players.size,
    participants: [...run.players.values()].map((p) => ({
      userId: p.userId,
      username: p.username,
      role: p.role,
      avatarId: p.avatarId,
      status: p.status,
      eliminationReason: p.reason,
      survivalSeconds: Math.round(((p.eliminatedAt ? p.eliminatedAt.getTime() : now) - run.startedAt) / 1000),
      tags: p.tags || 0,
    })),
  };
  recordMatch({ id: run.matchId, record }).catch((err) => console.error('[engine] could not save match', err));

  run.io.to(roomChannel(run.code)).emit('game:finished', {
    matchId: run.matchId.toString(),
    winner,
    reason,
    durationSec: Math.round((now - run.startedAt) / 1000),
    survivors,
    eliminated,
  });
  clearRoom(run.roomId);
  runs.delete(run.code);
}

// Called once per second for every running match.
export function tick(run, now) {
  if (run.finished) return;

  if (now >= run.endsAt) {
    const hidersAlive = aliveCount(run, 'hider');
    return finish(run, hidersAlive > 0 ? 'hiders' : 'seekers', 'time_up', now);
  }

  const zone = zoneAt(run, now);
  emitZone(run, now);

  // Zone damage. A player only counts as outside when the whole GPS circle is outside the zone.
  for (const p of run.players.values()) {
    if (p.role !== 'hider' || p.status !== 'alive') continue;
    const pos = freshFix(run, p.userId, now, FIX_MAX_AGE_MS);
    if (!pos) {
      p.outsideSince = null;
      continue; // no recent fix: no damage (benefit of the doubt)
    }
    const distance = haversineMeters(run.center, pos);
    const outside = distance - Math.min(pos.accuracy, ZONE_GPS_MARGIN_CAP_M) > zone.radiusM;
    if (!outside) {
      p.outsideSince = null;
      p.lastDamageAt = null;
      continue;
    }
    if (p.lastDamageAt == null) p.lastDamageAt = now;
    if (now - p.lastDamageAt >= run.damageIntervalMs) {
      p.lastDamageAt = now;
      p.health = Math.max(0, p.health - run.damagePerTick);
      run.io.to(userChannel(p.userId)).emit('player:damaged', { health: p.health, amount: run.damagePerTick, reason: 'outside_zone' });
      persistPlayer(run, p);
      if (p.health <= 0) eliminate(run, p, 'zone', null, now);
    }
  }
  if (run.finished) return;

  // Visibility: seekers get hider positions only for hiders inside their detection radius.
  if (now - run.lastNearbyAt >= NEARBY_EVERY_MS) {
    run.lastNearbyAt = now;
    for (const seeker of run.players.values()) {
      if (seeker.role !== 'seeker' || seeker.status !== 'alive') continue;
      const spos = freshFix(run, seeker.userId, now, FIX_MAX_AGE_MS);
      if (!spos) continue;
      const nearby = [];
      for (const h of run.players.values()) {
        if (h.role !== 'hider' || h.status !== 'alive') continue;
        const hpos = freshFix(run, h.userId, now, FIX_MAX_AGE_MS);
        if (!hpos) continue;
        const d = haversineMeters(spos, hpos);
        if (d <= run.detectionRadius) {
          nearby.push({ userId: h.userId, username: h.username, lat: hpos.lat, lng: hpos.lng, distance: Math.round(d), tagEligible: d <= run.tagRadius });
        }
      }
      const key = nearby.map((n) => `${n.userId}:${n.tagEligible}`).join(',');
      if (run.lastNearbyKey.get(seeker.userId) !== key) {
        run.lastNearbyKey.set(seeker.userId, key);
        run.io.to(userChannel(seeker.userId)).emit('players:nearby', { nearby, tagRadiusM: run.tagRadius, detectionRadiusM: run.detectionRadius });
      }
    }
  }
}

setInterval(() => {
  const now = Date.now();
  for (const run of [...runs.values()]) {
    try {
      tick(run, now);
    } catch (err) {
      console.error('[engine] tick failed', err);
    }
  }
}, TICK_MS).unref();

// Seeker tags a hider. Every rule is checked here.
export function tag({ code, seekerId, targetId, now = Date.now() }) {
  const run = runs.get(code);
  if (!run || run.finished) throw fail('The match is not in progress', 409);
  const seeker = run.players.get(seekerId);
  const target = run.players.get(targetId);
  if (!seeker || seeker.role !== 'seeker') throw fail('Only Seekers can tag', 403);
  if (seeker.status !== 'alive') throw fail('You have been eliminated', 403);
  if (!target || target.role !== 'hider') throw fail('That player cannot be tagged', 422);
  if (target.status !== 'alive') throw fail('That player is already eliminated', 409);
  if (now - seeker.lastTagAt < TAG_COOLDOWN_MS) throw fail('Tag is on cooldown', 429);

  const sPos = freshFix(run, seekerId, now, TAG_FIX_MAX_AGE_MS);
  const tPos = freshFix(run, targetId, now, TAG_FIX_MAX_AGE_MS);
  if (!sPos || !tPos) throw fail('Need a recent GPS fix from both players', 409);
  if (sPos.accuracy > TAG_MAX_ACCURACY_M) throw fail('GPS accuracy is too low to tag', 409);

  const distance = haversineMeters(sPos, tPos);
  if (distance > run.tagRadius) throw fail('Target is out of tagging range', 409);

  seeker.lastTagAt = now;
  seeker.tags = (seeker.tags || 0) + 1;
  eliminate(run, target, 'tagged', seekerId, now);
  return { tagged: targetId, distance: Math.round(distance) };
}

// A player leaves a match in progress: counted as eliminated.
export function voluntaryExit({ code, userId }) {
  const run = runs.get(code);
  if (!run || run.finished) throw fail('The match is not in progress', 409);
  const p = run.players.get(userId);
  if (!p) throw fail('You are not in this match', 403);
  eliminate(run, p, 'left', null);
  return { left: true };
}

// Host cancels mid-match: no winner is recorded.
export function stop(code) {
  const run = runs.get(code);
  if (!run) return;
  run.finished = true;
  clearRoom(run.roomId);
  runs.delete(code);
}
