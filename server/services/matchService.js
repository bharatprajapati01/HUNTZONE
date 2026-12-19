import Match from '../models/Match.js';
import User from '../models/User.js';
import { AVATARS } from '../config/avatarCatalog.js';
import { AppError } from '../utils/AppError.js';

// Win thresholds that unlock the non-common characters for a role (spec: unlocked through achievements).
export const UNLOCK_RULES = {
  rare: { wins: 3 },
  legendary: { wins: 10 },
};

// Saves a finished match and updates every participant's statistics. Returns the saved match id.
export async function recordMatch(summary) {
  const match = new Match({ _id: summary.id, ...summary.record });
  await match.save();

  for (const p of summary.record.participants) {
    const won = (summary.record.winner === 'hiders' && p.role === 'hider') || (summary.record.winner === 'seekers' && p.role === 'seeker');
    const inc = {
      'statistics.matchesPlayed': 1,
      'statistics.survivalSeconds': p.survivalSeconds,
      'statistics.eliminations': p.tags,
    };
    if (won) {
      inc['statistics.totalWins'] = 1;
      inc[p.role === 'hider' ? 'statistics.hiderWins' : 'statistics.seekerWins'] = 1;
    }
    const user = await User.findByIdAndUpdate(p.userId, { $inc: inc }, { new: true });
    if (user && won) await applyAchievements(user);
  }
  return match._id.toString();
}

// Unlocks characters when a player's wins in a role reach the rule's threshold.
export async function applyAchievements(user) {
  const unlocks = [];
  for (const avatar of AVATARS) {
    if (avatar.rarity === 'common') continue;
    const rule = UNLOCK_RULES[avatar.rarity];
    const winsKey = avatar.role === 'hider' ? 'hiderWins' : 'seekerWins';
    const wins = user.statistics?.[winsKey] || 0;
    if (wins >= rule.wins && !(user.unlockedAvatars || []).includes(avatar.id)) unlocks.push(avatar.id);
  }
  if (unlocks.length) {
    await User.updateOne({ _id: user._id }, { $addToSet: { unlockedAvatars: { $each: unlocks } } });
  }
  return unlocks;
}

// Only the viewer's own matches, with the viewer's own row highlighted.
export async function myMatches(userId, limit = 20) {
  const matches = await Match.find({ 'participants.userId': userId }).sort({ endedAt: -1 }).limit(Math.min(limit, 50)).lean();
  return matches.map((m) => {
    const me = m.participants.find((p) => p.userId.toString() === userId);
    return {
      id: m._id.toString(),
      roomCode: m.roomCode,
      endedAt: m.endedAt,
      durationSec: m.durationSec,
      winner: m.winner,
      playerCount: m.playerCount,
      won: (m.winner === 'hiders' && me.role === 'hider') || (m.winner === 'seekers' && me.role === 'seeker'),
      me: { role: me.role, avatarId: me.avatarId, status: me.status, eliminationReason: me.eliminationReason, survivalSeconds: me.survivalSeconds, tags: me.tags },
    };
  });
}

// Full results. Only participants may view a match.
export async function getMatch(userId, id) {
  const m = await Match.findById(id).lean();
  if (!m) throw new AppError('Match not found', 404);
  if (!m.participants.some((p) => p.userId.toString() === userId)) throw new AppError('Match not found', 404);
  return {
    id: m._id.toString(),
    roomCode: m.roomCode,
    startedAt: m.startedAt,
    endedAt: m.endedAt,
    durationSec: m.durationSec,
    winner: m.winner,
    reason: m.reason,
    playerCount: m.playerCount,
    participants: m.participants.map((p) => ({
      userId: p.userId.toString(),
      username: p.username,
      role: p.role,
      avatarId: p.avatarId,
      status: p.status,
      eliminationReason: p.eliminationReason,
      survivalSeconds: p.survivalSeconds,
      tags: p.tags,
      isYou: p.userId.toString() === userId,
    })),
  };
}

const SORTS = {
  wins: { 'statistics.totalWins': -1, 'statistics.matchesPlayed': -1 },
  matches: { 'statistics.matchesPlayed': -1, 'statistics.totalWins': -1 },
  hider: { 'statistics.hiderWins': -1, 'statistics.totalWins': -1 },
  seeker: { 'statistics.seekerWins': -1, 'statistics.totalWins': -1 },
};

export async function leaderboard(sort = 'wins', limit = 50) {
  const order = SORTS[sort] || SORTS.wins;
  const users = await User.find({ 'statistics.matchesPlayed': { $gt: 0 } })
    .sort({ ...order, _id: 1 })
    .limit(Math.min(limit, 100))
    .select('username statistics.matchesPlayed statistics.totalWins statistics.hiderWins statistics.seekerWins selectedHiderAvatar selectedSeekerAvatar')
    .lean();
  return users.map((u, i) => ({
    rank: i + 1,
    userId: u._id.toString(),
    username: u.username,
    matchesPlayed: u.statistics.matchesPlayed,
    totalWins: u.statistics.totalWins,
    hiderWins: u.statistics.hiderWins,
    seekerWins: u.statistics.seekerWins,
    selectedHiderAvatar: u.selectedHiderAvatar,
    selectedSeekerAvatar: u.selectedSeekerAvatar,
  }));
}
