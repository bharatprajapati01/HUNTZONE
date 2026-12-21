import { useEffect, useRef, useState } from 'react';
import { getSocket } from '../services/socket';

const SEND_EVERY_MS = 2000;
const MAX_FIX_AGE_MS = 5000;

// Sends the latest fix to the server every couple of seconds while sharing is on.
// The server decides whether each fix is believable; `lastAck` reports the outcome back.
export default function useLocationSharing({ code, enabled, position }) {
  const latest = useRef(null);
  const [lastAck, setLastAck] = useState(null);

  useEffect(() => {
    latest.current = position;
  }, [position]);

  useEffect(() => {
    if (!enabled) return undefined;
    let lastSentTimestamp = null;
    const timer = setInterval(() => {
      const socket = getSocket();
      const fix = latest.current;
      if (!socket?.connected || !fix || Date.now() - fix.timestamp > MAX_FIX_AGE_MS) return;
      // Don't resend a fix the server already has; it would only be rejected as out of order.
      if (fix.timestamp === lastSentTimestamp) return;
      lastSentTimestamp = fix.timestamp;
      socket.emit(
        'location:update',
        { code, lat: fix.lat, lng: fix.lng, accuracy: fix.accuracy, timestamp: fix.timestamp },
        (ack) => setLastAck(ack)
      );
    }, SEND_EVERY_MS);
    return () => clearInterval(timer);
  }, [code, enabled]);

  return lastAck;
}
