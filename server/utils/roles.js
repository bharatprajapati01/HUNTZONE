import { randomInt } from 'node:crypto';

// Seeker count per player total, from the spec. Everyone else is a Hider.
const SEEKERS_BY_PLAYERS = { 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 2, 8: 2, 9: 2, 10: 2 };

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;

export function seekerCountFor(playerCount) {
  if (!SEEKERS_BY_PLAYERS[playerCount]) {
    throw new RangeError(`Unsupported player count: ${playerCount}`);
  }
  return SEEKERS_BY_PLAYERS[playerCount];
}

// Fisher-Yates with a CSPRNG so roles can't be predicted from join order.
export function assignRoles(userIds) {
  const seekers = seekerCountFor(userIds.length);
  const shuffled = [...userIds];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return Object.fromEntries(shuffled.map((id, idx) => [id, idx < seekers ? 'seeker' : 'hider']));
}
