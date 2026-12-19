// End-to-end lobby check. Requires the API running with a live MongoDB.
// Run: node scripts/smoke-test-lobby.mjs   (optionally API_URL=http://localhost:5000/api)
const BASE = process.env.API_URL || 'http://localhost:5000/api';
let passed = 0;
const fail = (msg) => { console.error(`FAIL: ${msg}`); process.exit(1); };
const ok = (msg) => { passed++; console.log(`  ok  ${msg}`); };
const expect = (cond, msg) => (cond ? ok(msg) : fail(msg));

async function call(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

const suffix = Date.now().toString(36);
const users = [];
console.log('Registering 5 test players');
for (let i = 0; i < 5; i++) {
  const username = `t${suffix}${i}`.slice(0, 20);
  const r = await call('/auth/register', { method: 'POST', body: { username, email: `${username}@test.local`, password: 'password123' } });
  if (r.status !== 201) fail(`register ${username}: ${r.status} ${r.data.error}`);
  users.push({ token: r.data.token, id: r.data.user.id, username });
}
ok('5 users registered');
const [host, ...others] = users;

console.log('Lobby creation and joining');
const created = await call('/rooms', { method: 'POST', token: host.token, body: { name: 'Smoke Test', maxPlayers: 6 } });
expect(created.status === 201, 'host creates a room');
const code = created.data.code;
expect(/^[A-HJ-NP-Z2-9]{6}$/.test(code), `room code is 6 valid characters (${code})`);

for (const u of others) {
  const j = await call('/rooms/join', { method: 'POST', token: u.token, body: { code } });
  expect(j.status === 200, `${u.username} joins`);
}
const dup = await call('/rooms/join', { method: 'POST', token: others[0].token, body: { code } });
expect(dup.status === 200, 'joining the same room again is idempotent');

const view = await call(`/rooms/${code}`, { token: host.token });
expect(view.data.view.playerCount === 5, 'lobby shows 5 players');

console.log('Start rules');
const noArea = await call(`/rooms/${code}/start`, { method: 'POST', token: host.token });
expect(noArea.status === 409, 'cannot start without a playing area');

const badArea = await call(`/rooms/${code}/area`, { method: 'PATCH', token: host.token, body: { lat: 28.6, lng: 77.2, radiusM: 50 } });
expect(badArea.status === 422, 'playing area under 100 m is rejected');
const area = await call(`/rooms/${code}/area`, { method: 'PATCH', token: host.token, body: { lat: 28.6139, lng: 77.209, radiusM: 500 } });
expect(area.status === 200 && area.data.view.playingArea?.radiusM === 500, 'host sets a 500 m playing area');
const areaAsPlayer = await call(`/rooms/${code}/area`, { method: 'PATCH', token: others[0].token, body: { lat: 28.6, lng: 77.2, radiusM: 500 } });
expect(areaAsPlayer.status === 403, 'non-host cannot set the playing area');

const early = await call(`/rooms/${code}/start`, { method: 'POST', token: host.token });
expect(early.status === 409, 'cannot start while players are not ready');

for (const u of others) {
  const r = await call(`/rooms/${code}/ready`, { method: 'POST', token: u.token, body: { ready: true } });
  expect(r.status === 200, `${u.username} is ready`);
}
const hostJoinAgain = await call('/rooms/join', { method: 'POST', token: others[1].token, body: { code } });
expect(hostJoinAgain.status === 200, 'ready player still in the room');

const nonHost = await call(`/rooms/${code}/start`, { method: 'POST', token: others[0].token });
expect(nonHost.status === 403, 'non-host cannot start');

console.log('Start and role privacy');
const started = await call(`/rooms/${code}/start`, { method: 'POST', token: host.token });
expect(started.status === 200, 'host starts the match');

const roles = {};
for (const u of users) {
  const v = await call(`/rooms/${code}`, { token: u.token });
  roles[u.username] = v.data.view.me.role;
  const leaked = v.data.view.members.some((m) => 'role' in m);
  expect(!leaked, `${u.username}'s view has no other players' roles`);
}
const seekers = Object.values(roles).filter((r) => r === 'seeker').length;
const hiders = Object.values(roles).filter((r) => r === 'hider').length;
expect(seekers === 1 && hiders === 4, `5 players split into 1 seeker and 4 hiders (got ${seekers}/${hiders})`);

const again = await call(`/rooms/${code}/start`, { method: 'POST', token: host.token });
expect(again.status === 409, 'cannot start a match twice');

console.log('Membership');
const outsider = await call('/auth/register', { method: 'POST', body: { username: `o${suffix}`.slice(0, 20), email: `o${suffix}@test.local`, password: 'password123' } });
const outsiderView = await call(`/rooms/${code}`, { token: outsider.data.token });
expect(outsiderView.status === 403, 'non-member cannot read the room');
const joinAfterStart = await call('/rooms/join', { method: 'POST', token: outsider.data.token, body: { code } });
expect(joinAfterStart.status === 409, 'cannot join after the match started');

console.log('History and leaderboard');
const mine = await call('/matches/mine', { token: host.token });
expect(mine.status === 200 && Array.isArray(mine.data.matches), 'match history endpoint responds');
const board = await call('/leaderboard?sort=wins', { token: host.token });
expect(board.status === 200 && Array.isArray(board.data.entries), 'leaderboard endpoint responds');
const hidden = await call('/matches/' + '0'.repeat(24), { token: outsider.data.token });
expect(hidden.status === 404, 'a match you did not play in is not visible');

console.log(`\nAll ${passed} checks passed.`);
