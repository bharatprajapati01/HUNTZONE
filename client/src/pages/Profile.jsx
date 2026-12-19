import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Lock, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { matchApi } from '../services/api';
import { avatarUrl } from '../services/avatars';
import { AVATARS } from '../services/catalog';
import Skeleton from '../components/Skeleton';

const fmtDur = (sec) => (sec >= 3600 ? `${Math.floor(sec / 3600)}h ${Math.floor((sec % 3600) / 60)}m` : `${Math.floor(sec / 60)}m`);

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [matches, setMatches] = useState(null);

  useEffect(() => {
    matchApi.mine(10).then((d) => setMatches(d.matches)).catch(() => setMatches([]));
  }, []);

  if (!user) return null;
  const s = user.statistics || {};
  const unlocked = new Set(user.unlockedAvatars || []);

  return (
    <div className="safe-top px-5 pt-5">
      <div className="card flex items-center gap-4 p-5">
        <img src={avatarUrl('seeker', user.selectedSeekerAvatar)} alt="" className="h-20 w-16 rounded-2xl object-cover" />
        <div className="min-w-0">
          <h1 className="truncate font-display text-2xl font-bold">{user.username}</h1>
          <p className="truncate text-xs text-muted">{user.email}</p>
        </div>
      </div>

      <section className="mt-5 grid grid-cols-2 gap-3">
        {[
          ['Matches', s.matchesPlayed ?? 0],
          ['Total wins', s.totalWins ?? 0],
          ['Hider wins', s.hiderWins ?? 0],
          ['Seeker wins', s.seekerWins ?? 0],
          ['Survival time', fmtDur(s.survivalSeconds ?? 0)],
          ['Tags made', s.eliminations ?? 0],
        ].map(([label, value]) => (
          <div key={label} className="card p-4">
            <p className="text-xs uppercase tracking-wider text-muted">{label}</p>
            <p className="mt-1 font-display text-2xl font-bold">{value}</p>
          </div>
        ))}
      </section>

      <section className="mt-6">
        <h2 className="mb-3 font-display text-sm tracking-widest text-muted">CHARACTERS</h2>
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {AVATARS.map((a) => {
            const isUnlocked = a.rarity === 'common' || unlocked.has(a.id);
            return (
              <Link key={a.id} to="/characters" className="relative w-16 shrink-0">
                <img src={avatarUrl(a.role, a.id)} alt={a.name} className={`h-20 w-16 rounded-xl object-cover ${isUnlocked ? '' : 'opacity-35 grayscale'}`} />
                {!isUnlocked && <Lock size={14} className="absolute right-1 top-1 text-muted" />}
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="mb-3 font-display text-sm tracking-widest text-muted">RECENT MATCHES</h2>
        {matches === null ? (
          <Skeleton className="h-16" />
        ) : matches.length === 0 ? (
          <p className="card p-5 text-center text-sm text-muted">No matches yet.</p>
        ) : (
          <ul className="space-y-2">
            {matches.map((m) => (
              <li key={m.id}>
                <Link to={`/results/${m.id}`} className="card flex items-center justify-between p-4">
                  <div>
                    <p className={`font-display text-sm font-bold ${m.won ? 'text-safe' : 'text-danger'}`}>{m.won ? 'WIN' : 'LOSS'} · {m.me.role === 'seeker' ? 'SEEKER' : 'HIDER'}</p>
                    <p className="text-xs text-muted">{new Date(m.endedAt).toLocaleDateString()} · {m.playerCount} players</p>
                  </div>
                  <ChevronRight className="text-muted" size={18} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <button className="btn-ghost mt-8" onClick={() => navigate('/settings')}>SETTINGS</button>
      <button className="mt-3 flex w-full items-center justify-center gap-2 py-4 font-display text-sm tracking-widest text-danger"
        onClick={() => { logout(); navigate('/login', { replace: true }); }}>
        <LogOut size={16} /> LOG OUT
      </button>
    </div>
  );
}
