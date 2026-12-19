import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Crosshair, Users, ArrowRight } from 'lucide-react';
import { roomApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import Skeleton from '../components/Skeleton';

export default function Play() {
  const navigate = useNavigate();
  const toast = useToast();
  const [current, setCurrent] = useState(undefined);

  useEffect(() => {
    roomApi.current().then((d) => setCurrent(d.code)).catch(() => setCurrent(null));
  }, []);

  return (
    <div className="safe-top px-5 pt-5">
      <h1 className="font-display text-2xl font-bold tracking-wide">PLAY</h1>
      <p className="text-sm text-muted">Start a match or join one with a room code.</p>

      {current === undefined ? (
        <Skeleton className="mt-5 h-24" />
      ) : current ? (
        <Link to={`/lobby/${current}`} className="card mt-5 flex items-center justify-between p-4">
          <div>
            <p className="font-display text-xs tracking-widest text-safe">YOU HAVE AN OPEN ROOM</p>
            <p className="font-display text-lg font-bold">Return to lobby {current}</p>
          </div>
          <ArrowRight className="text-neon" />
        </Link>
      ) : null}

      <div className="mt-5 grid grid-cols-1 gap-3">
        <button onClick={() => navigate('/play/create')} className="btn-primary py-6">
          <Crosshair size={22} /> CREATE GAME
        </button>
        <button onClick={() => navigate('/play/join')} className="btn-ghost py-6">
          <Users size={22} /> JOIN GAME
        </button>
      </div>
      {current === null && (
        <p className="mt-6 text-center text-xs text-muted" onClick={() => toast('You are not in a room', 'info')}>
          Create or join a room to see the lobby here.
        </p>
      )}
    </div>
  );
}
