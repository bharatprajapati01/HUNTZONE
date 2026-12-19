import { haversineMeters } from '../utils/geo.js';

// Live positions live only in server memory. They are never written to the database.
// roomId -> userId -> { lat, lng, accuracy, timestamp, receivedAt, status }
const positions = new Map();

export const MAX_ACCEPTED_ACCURACY_M = 100; // reject fixes worse than this
export const WEAK_ACCURACY_M = 30; // accept, but flag as weak signal
export const MIN_UPDATE_INTERVAL_MS = 1000; // server-side rate limit per player
export const MAX_SPEED_MPS = 20; // ~72 km/h. Faster is treated as a spoofed or bad fix
export const MAX_CLOCK_SKEW_MS = 30000;

const roomMap = (roomId) => {
  const key = roomId.toString();
  if (!positions.has(key)) positions.set(key, new Map());
  return positions.get(key);
};

export function getPosition(roomId, userId) {
  return positions.get(roomId.toString())?.get(userId.toString()) || null;
}

export function clearPlayer(roomId, userId) {
  positions.get(roomId.toString())?.delete(userId.toString());
}

export function clearRoom(roomId) {
  positions.delete(roomId.toString());
}

// Validates one GPS fix and stores it if it's believable. Returns the outcome; never throws on bad data.
export function recordFix({ roomId, userId, fix, now = Date.now(), playingArea }) {
  const { lat, lng, accuracy, timestamp } = fix;
  const flags = [];

  if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > MAX_ACCEPTED_ACCURACY_M) {
    return { accepted: false, reason: 'accuracy_too_low', status: 'poor' };
  }
  if (!Number.isFinite(timestamp) || Math.abs(now - timestamp) > MAX_CLOCK_SKEW_MS) {
    return { accepted: false, reason: 'stale_or_future_timestamp', status: 'poor' };
  }

  const store = roomMap(roomId);
  const previous = store.get(userId.toString());

  if (previous && now - previous.receivedAt < MIN_UPDATE_INTERVAL_MS) {
    return { accepted: false, reason: 'rate_limited', status: previous.status };
  }
  if (previous && timestamp <= previous.timestamp) {
    return { accepted: false, reason: 'out_of_order', status: previous.status };
  }
  if (previous) {
    const seconds = (timestamp - previous.timestamp) / 1000;
    const metres = haversineMeters(previous, { lat, lng });
    if (seconds > 0 && metres / seconds > MAX_SPEED_MPS) {
      flags.push('suspicious_speed');
      return { accepted: false, reason: 'suspicious_speed', flags, status: previous.status };
    }
  }

  const status = accuracy > WEAK_ACCURACY_M ? 'weak' : 'good';
  if (playingArea?.center?.lat != null) {
    const distance = haversineMeters(playingArea.center, { lat, lng });
    if (distance > (playingArea.radiusM || 0)) flags.push('outside_area');
  }

  store.set(userId.toString(), { lat, lng, accuracy, timestamp, receivedAt: now, status });
  return { accepted: true, status, flags };
}
