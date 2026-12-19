// Unit tests for match rules. No database needed: model writes are stubbed out.
// Run: node scripts/test-game-rules.mjs
import GamePlayer from '../models/GamePlayer.js';
import Room from '../models/Room.js';
GamePlayer.updateOne = () => Promise.resolve();
Room.updateOne = () => Promise.resolve();
const Match = (await import('../models/Match.js')).default;
const User = (await import('../models/User.js')).default;
Match.prototype.save = function () { return Promise.resolve(this); };
User.findByIdAndUpdate = () => Promise.resolve(null);

const engine = await import('../services/gameEngine.js');
const loc = await import('../services/locationService.js');
const { haversineMeters } = await import('../utils/geo.js');

let passed = 0, failed = 0;
const check = (name, cond, extra = '') => {
  if (cond) { passed++; console.log(`  ok   ${name}`); }
  else { failed++; console.log(`  FAIL ${name} ${extra}`); }
};

// Fake Socket.IO server that records emitted events per channel.
function fakeIo() {
  const events = [];
  const io = {
    to: (channel) => ({ emit: (name, payload) => events.push({ channel, name, payload }) }),
  };
  return { io, events, named: (name) => events.filter((e) => e.name === name) };
}

const CENTER = { lat: 28.6139, lng: 77.209 };
// Move a point by metres (approx, north/east) for test positions.
const offset = (north, east) => ({
  lat: CENTER.lat + north / 111320,
  lng: CENTER.lng + east / (111320 * Math.cos((CENTER.lat * Math.PI) / 180)),
});

function setup({ seekers = 1, hiders = 4, startRadiusM = 500, durationMin = 30, damagePerTick = 5, damageIntervalSec = 10 } = {}) {
  const members = [];
  for (let i = 0; i < seekers; i++) members.push({ userId: { toString: () => `s${i}` }, username: `seeker${i}`, role: 'seeker' });
  for (let i = 0; i < hiders; i++) members.push({ userId: { toString: () => `h${i}` }, username: `hider${i}`, role: 'hider' });
  const room = {
    _id: 'room-' + Math.random().toString(36).slice(2),
    roomCode: 'T' + Math.random().toString(36).slice(2, 7).toUpperCase(),
    settings: { matchDurationMin: durationMin, startRadiusM, damagePerTick, damageIntervalSec, detectionRadiusM: 100, taggingRadiusM: 20 },
    playingArea: { center: CENTER, radiusM: 1000 },
  };
  const fake = fakeIo();
  const t0 = 1_000_000_000_000;
  const run = engine.begin({ io: fake.io, room, members });
  // Pin the match start to our fake clock.
  run.startedAt = t0;
  run.endsAt = t0 + durationMin * 60_000;
  run.lastNearbyAt = 0;
  return { run, room, fake, t0 };
}

const fix = (roomId, userId, at, pos, accuracy = 5) => loc.recordFix({ roomId, userId, fix: { ...pos, accuracy, timestamp: at }, now: at, playingArea: { center: CENTER, radiusM: 1000 } });

console.log('Zone');
{
  const { run, t0 } = setup();
  const z0 = engine.zoneAt(run, t0);
  check('stage 1 starts at 500 m', z0.radiusM === 500 && z0.stage === 1);
  const interval = (30 * 60_000) / 5;
  check('stage 2 at 350 m after first interval', engine.zoneAt(run, t0 + interval).radiusM === 350);
  check('stage 3 at 220 m', engine.zoneAt(run, t0 + 2 * interval).radiusM === 220);
  check('stage 4 at 120 m', engine.zoneAt(run, t0 + 3 * interval).radiusM === 120);
  check('final stage 40 m', engine.zoneAt(run, t0 + 4 * interval).radiusM === 40);
  check('stays 40 m after last shrink', engine.zoneAt(run, t0 + 29 * 60_000).radiusM === 40);
  check('warning shows within 60 s of a shrink', engine.zoneAt(run, t0 + interval - 30_000).warning === true);
  check('no warning well before a shrink', engine.zoneAt(run, t0 + 1000).warning === false);
  check('zone centre is the playing-area centre', engine.zoneAt(run, t0).center.lat === CENTER.lat);
  engine.stop(run.code);
}

console.log('Tagging');
{
  const { run, room, t0 } = setup();
  const s = 's0', h = 'h0';
  fix(room._id, s, t0, offset(0, 0));
  fix(room._id, h, t0, offset(10, 0));
  let r = engine.tag({ code: run.code, seekerId: s, targetId: h, now: t0 });
  check('seeker tags hider within 20 m', r.tagged === h && r.distance <= 20);

  let err = null; try { engine.tag({ code: run.code, seekerId: s, targetId: 'h1', now: t0 }); } catch (e) { err = e; }
  check('cooldown blocks a second tag immediately', err?.statusCode === 429 || (err === null && false));
  check('tagged hider cannot be tagged again', (() => { try { engine.tag({ code: run.code, seekerId: s, targetId: h, now: t0 + 20_000 }); return false; } catch (e) { return e.statusCode === 409; } })());

  fix(room._id, 'h1', t0 + 20_000, offset(0, 5));
  fix(room._id, s, t0 + 20_000, offset(0, 0));
  fix(room._id, 'h2', t0 + 20_000, offset(0, 60));
  check('hider 60 m away is out of range', (() => { try { engine.tag({ code: run.code, seekerId: s, targetId: 'h2', now: t0 + 20_000 }); return false; } catch (e) { return e.statusCode === 409; } })());

  check('hider cannot tag', (() => { try { engine.tag({ code: run.code, seekerId: 'h1', targetId: 'h2', now: t0 + 20_000 }); return false; } catch (e) { return e.statusCode === 403; } })());

  fix(room._id, 'h3', t0 + 20_000, offset(0, 3));
  check('tag needs recent fixes (stale target refused)', (() => { try { engine.tag({ code: run.code, seekerId: s, targetId: 'h3', now: t0 + 60_000 }); return false; } catch (e) { return e.statusCode === 409; } })());
  engine.stop(run.code);
}

console.log('Zone damage');
{
  const { run, room, fake, t0 } = setup({ hiders: 1 });
  // Hider outside the 500 m zone by ~1 km, accuracy 5 m.
  const outside = offset(0, 1000);
  fix(room._id, 'h0', t0, outside);
  engine.tick(run, t0);
  check('no damage on the first tick outside', run.players.get('h0').health === 100);
  engine.tick(run, t0 + 10_000);
  check('5 HP after 10 s outside', run.players.get('h0').health === 95);
  const dmg = fake.named('player:damaged');
  check('damage event sent to the hider', dmg.length >= 1 && dmg[0].channel === 'user:h0');

  // Inside the zone again: damage clock resets.
  fix(room._id, 'h0', t0 + 12_000, offset(0, 0));
  engine.tick(run, t0 + 12_000);
  check('no damage when back inside', run.players.get('h0').health === 95);
  engine.stop(run.code);
}
{
  // GPS uncertainty: a fix 10 m outside the edge with 50 m accuracy must not count as outside.
  const { run, room, t0 } = setup({ hiders: 1 });
  const edge = offset(0, 505);
  loc.recordFix({ roomId: room._id, userId: 'h0', fix: { ...edge, accuracy: 50, timestamp: t0 }, now: t0, playingArea: null });
  engine.tick(run, t0 + 1000);
  engine.tick(run, t0 + 11_000);
  check('GPS-uncertain edge fix does not cause damage', run.players.get('h0').health === 100);
  engine.stop(run.code);
}

console.log('Visibility');
{
  const { run, room, fake, t0 } = setup({ hiders: 2 });
  fix(room._id, 's0', t0, offset(0, 0));
  fix(room._id, 'h0', t0, offset(0, 50));   // within 100 m detection
  fix(room._id, 'h1', t0, offset(0, 400));  // outside detection
  engine.tick(run, t0);
  const nearby = fake.named('players:nearby');
  check('seeker receives nearby event', nearby.length === 1 && nearby[0].channel === 'user:s0');
  const list = nearby[0]?.payload.nearby || [];
  check('only the hider in detection range is revealed', list.length === 1 && list[0].userId === 'h0');
  check('nearby entry has distance and tag eligibility', list[0]?.distance === 50 && list[0]?.tagEligible === false);
  const leaked = fake.events.some((e) => e.channel.startsWith('user:h') && e.name === 'players:nearby');
  check('hiders never receive seeker or nearby data', !leaked);
  engine.stop(run.code);
}

console.log('Winners and elimination');
{
  const { run, room, fake, t0 } = setup({ seekers: 1, hiders: 2 });
  fix(room._id, 's0', t0, offset(0, 0));
  fix(room._id, 'h0', t0, offset(0, 5));
  engine.tag({ code: run.code, seekerId: 's0', targetId: 'h0', now: t0 });
  check('tag emits player:tagged to the room', fake.named('player:tagged').length === 1);
  check('tag emits elimination', fake.named('player:eliminated').some((e) => e.payload.userId === 'h0' && e.payload.reason === 'tagged'));
  check('game continues with one hider left', !run.finished);

  fix(room._id, 's0', t0 + 15_000, offset(0, 0));
  fix(room._id, 'h1', t0 + 15_000, offset(0, 5));
  engine.tag({ code: run.code, seekerId: 's0', targetId: 'h1', now: t0 + 15_000 });
  const fin = fake.named('game:finished');
  check('last hider tagged -> seekers win', run.finished && run.winner === 'seekers' && fin.length === 1 && fin[0].payload.winner === 'seekers');
}
{
  const { run, room, fake, t0 } = setup({ seekers: 1, hiders: 2 });
  engine.voluntaryExit({ code: run.code, userId: 's0' }); // seeker quits
  check('all seekers gone -> hiders win', run.finished && run.winner === 'hiders');
  check('finish event has winner and reason', fake.named('game:finished')[0]?.payload.reason === 'all_seekers_eliminated');
}
{
  const { run, t0, fake } = setup({ seekers: 1, hiders: 2, durationMin: 5 });
  engine.tick(run, t0 + 5 * 60_000 + 1);
  check('time up with hiders alive -> hiders win', run.finished && run.winner === 'hiders' && fake.named('game:finished')[0]?.payload.reason === 'time_up');
}
{
  const { run, t0 } = setup({ seekers: 1, hiders: 1, durationMin: 5 });
  engine.stop(run.code);
  check('stopped match is removed', !engine.isRunning(run.code));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
