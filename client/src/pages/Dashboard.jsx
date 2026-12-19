import { Link, useNavigate } from 'react-router-dom';
import { Bell, Settings, Crosshair, Users, Trophy, Target, Shield, Swords } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useEffect, useState } from 'react';
import { matchApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import Skeleton from '../components/Skeleton';
import Logo from '../components/Logo';
import { avatarUrl } from '../services/avatars';

function Stat({ icon: Icon, label, value, tone = 'text-neon' }) {
  return (
    <div className="card flex flex-col gap-2 p-4">
      <Icon size={18} className={tone} />
      <span className="font-display text-2xl font-bold">{value}</span>
      <span className="text-xs uppercase tracking-wider text-muted">{label}</span>
    </div>
  );
}

export default function Dashboard() {
  const { user, loading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const s = user?.statistics || {};
  const [recent, setRecent] = useState(null);
  useEffect(() => {
    matchApi.mine(3).then((d) => setRecent(d.matches)).catch(() => setRecent([]));
  }, []);
  const createGame = () => navigate('/play/create');
  const joinGame = () => navigate('/play/join');

  return (
    <div className="safe-top">
      <header className="flex items-center justify-between px-5 pb-4 pt-5">
        <div className="flex items-center gap-3">
          <Link to="/profile" aria-label="Your profile" className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl border border-neon/40 bg-card">
            {user?.selectedHiderAvatar ? (
              <img src={avatarUrl('hider', user.selectedHiderAvatar)} alt="" className="h-full w-full object-cover" />
            ) : (
              <Target size={20} className="text-neon" />
            )}
          </Link>
          <div>
            <Logo size="sm" />
            {loading ? <Skeleton className="mt-1 h-3 w-20" /> : <p className="text-xs text-muted">{user?.username}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => toast('No new notifications', 'info')} aria-label="Notifications" className="card flex h-11 w-11 items-center justify-center">
            <Bell size={18} />
          </button>
          <button onClick={() => navigate('/settings')} aria-label="Settings" className="card flex h-11 w-11 items-center justify-center">
            <Settings size={18} />
          </button>
        </div>
      </header>

      <section className="grid-overlay relative mx-5 overflow-hidden rounded-3xl border border-neon/15 bg-card p-5">
        <p className="font-display text-xs tracking-[0.25em] text-safe">SAFE ZONE READY</p>
        <h2 className="mt-1 font-display text-2xl font-bold">Choose your role.</h2>
        <p className="mt-1 text-sm text-muted">Hide from the Seekers or hunt them down.</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button onClick={createGame} className="btn-primary flex-col py-6">
            <Crosshair size={26} />
            <span>CREATE GAME</span>
          </button>
          <button onClick={joinGame} className="btn-ghost flex-col py-6">
            <Users size={26} />
            <span>JOIN GAME</span>
          </button>
        </div>
      </section>

      <section className="mt-6 px-5">
        <h3 className="mb-3 font-display text-sm tracking-widest text-muted">OPERATIVE STATS</h3>
        {loading ? (
          <div className="grid grid-cols-2 gap-3"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Stat icon={Swords} label="Matches played" value={s.matchesPlayed ?? 0} />
            <Stat icon={Trophy} label="Total wins" value={s.totalWins ?? 0} tone="text-warn" />
            <Stat icon={Shield} label="Hider wins" value={s.hiderWins ?? 0} tone="text-safe" />
            <Stat icon={Crosshair} label="Seeker wins" value={s.seekerWins ?? 0} tone="text-danger" />
          </div>
        )}
      </section>

      <section className="mt-6 px-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-sm tracking-widest text-muted">YOUR LOADOUT</h3>
          <Link to="/characters" className="font-display text-xs tracking-widest text-neon">CHANGE</Link>
        </div>
        {loading ? (
          <Skeleton className="h-32" />
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {[
              { role: 'hider', label: 'HIDER', id: user?.selectedHiderAvatar, tone: 'text-safe' },
              { role: 'seeker', label: 'SEEKER', id: user?.selectedSeekerAvatar, tone: 'text-danger' },
            ].map((slot) => (
              <Link key={slot.role} to="/characters" className="card flex items-center gap-3 p-3">
                <img src={avatarUrl(slot.role, slot.id)} alt={`${slot.label} portrait`} className="h-16 w-14 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0">
                  <p className={`font-display text-[11px] font-bold tracking-widest ${slot.tone}`}>{slot.label}</p>
                  <p className="truncate font-display text-sm font-bold">{slot.id?.replace(/-/g, ' ').toUpperCase()}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mt-6 px-5">
        <h3 className="mb-3 font-display text-sm tracking-widest text-muted">RECENT MATCHES</h3>
        {recent === null ? (
          <Skeleton className="h-16" />
        ) : recent.length === 0 ? (
          <div className="card p-5 text-center text-sm text-muted">No matches yet. Your history appears here after your first game.</div>
        ) : (
          <ul className="space-y-2">
            {recent.map((m) => (
              <li key={m.id}>
                <Link to={`/results/${m.id}`} className="card flex items-center justify-between p-4">
                  <span className={`font-display text-sm font-bold ${m.won ? 'text-safe' : 'text-danger'}`}>{m.won ? 'WIN' : 'LOSS'} · {m.me.role === 'seeker' ? 'SEEKER' : 'HIDER'}</span>
                  <span className="text-xs text-muted">{new Date(m.endedAt).toLocaleDateString()}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
