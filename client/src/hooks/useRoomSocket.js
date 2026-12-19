import { useEffect, useState } from 'react';
import { getSocket } from '../services/socket';

// Subscribes to live updates for one room. Uses the shared socket and only removes its own listeners.
export default function useRoomSocket(code, initialView = null) {
  const [room, setRoom] = useState(initialView);
  const [status, setStatus] = useState('connecting');
  const [closedReason, setClosedReason] = useState(null);

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !code) return undefined;

    const join = () => {
      setStatus('live');
      socket.emit('room:join', { code }, (res) => {
        if (res?.ok) setRoom(res.view);
        else setClosedReason(res?.error || 'Could not join this room');
      });
    };
    const onDisconnect = () => setStatus('offline');
    const onUpdate = (view) => {
      if (view.code === code) setRoom(view);
    };
    const onClosed = ({ reason }) => setClosedReason(reason || 'This room has closed');
    const onRemoved = () => setClosedReason('You were removed from the room by the host');

    socket.on('connect', join);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onDisconnect);
    socket.on('room:updated', onUpdate);
    socket.on('room:closed', onClosed);
    socket.on('room:removed', onRemoved);
    if (socket.connected) join();

    return () => {
      socket.off('connect', join);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onDisconnect);
      socket.off('room:updated', onUpdate);
      socket.off('room:closed', onClosed);
      socket.off('room:removed', onRemoved);
    };
  }, [code]);

  return { room, setRoom, status, closedReason, setClosedReason };
}
