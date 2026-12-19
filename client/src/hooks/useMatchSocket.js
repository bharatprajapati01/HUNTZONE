import { useEffect, useState } from 'react';
import { getSocket } from '../services/socket';

// Listens for in-match events. Each handler only updates this component's state.
export default function useMatchSocket(code, { onEliminated, onDamaged } = {}) {
  const [zone, setZone] = useState(null);
  const [nearby, setNearby] = useState([]);
  const [finished, setFinished] = useState(null);

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !code) return undefined;

    const onZone = (z) => setZone(z);
    const onNearby = ({ nearby: list }) => setNearby(list);
    const onDmg = (p) => onDamaged?.(p);
    const onElim = (p) => onEliminated?.(p);
    const onFinish = (result) => {
      setFinished(result);
      setNearby([]);
    };

    socket.on('zone:updated', onZone);
    socket.on('players:nearby', onNearby);
    socket.on('player:damaged', onDmg);
    socket.on('player:eliminated', onElim);
    socket.on('game:finished', onFinish);
    return () => {
      socket.off('zone:updated', onZone);
      socket.off('players:nearby', onNearby);
      socket.off('player:damaged', onDmg);
      socket.off('player:eliminated', onElim);
      socket.off('game:finished', onFinish);
    };
  }, [code, onDamaged, onEliminated]);

  return { zone, setZone, nearby, finished };
}
