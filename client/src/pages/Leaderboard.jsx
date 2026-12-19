import { useEffect, useState } from 'react';
import { Crown, Medal } from 'lucide-react';
import { leaderboardApi } from '../services/api';
import { avatarUrl } from '../services/avatars';
import { useAuth } from '../context/AuthContext';
import Skeleton from '../components/Skeleton';

const TABS = [
  { key: 'wins', label: 'WINS' },
  { key: 'matches', label: 'MATCHES' },
  { key: 'hider', label: 'HIDER' },
  { key: 'seeker', label: 'SEEKER' },
];

const SCORE = {
  wins: (e) => e.totalWins,
  matches: (e) => e.matchesPlayed,
  hider: (e) => e.hiderWins,
  seeker: (e) => e.seekerWins,
};

export default function Leaderboard() {
  const { user } = useAuth();
  const [sort, setSort] = useState('wins');
  const [entries, setEntries] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setEntries(null);
    leaderboardApi.list(sort).then((d) => setEntries(d.entries)).catch((e) => setError(e.message));
  }, [sort]);

  return (
    <div className="safe-top px-5 pt-5">
      <h1 className="font-display text-2xl font-bold tracking-wide">LEADERBOARD</h1>
      <div className="mt-4 grid grid-cols-4 gap-1.5 rounded-2xl bg-bg-2 p-1" role="tablist">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={sort === t.key} onClick={() => setSort(t.key)}
            className={`rounded-xl py-2.5 font-display text-[11px] font-bold tracking-widest transition ${sort === t.key ? 'bg-primary text-white glow-blue' : 'text-muted'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mt-5 text-center text-danger">{error}</p>}
      {!entries && !error && (
        <div className="mt-5 space-y-3"><Skeleton className="h-20" /><Skeleton className="h-20" /><Skeleton className="h-20" /></div>
      )}
      {entries && entries.length === 0 && (
        <p className="card mt-5 p-6 text-center text-sm text-muted">No finished matches yet. Play one to appear here.</p>
      )}
      {entries && entries.length > 0 && (
        <ol className="mt-5 space-y-2">
          {entries.map((e) => {
            const mine = e.userId === user?.id;
            return (
              <li key={e.userId} className={`card flex items-center gap-3 p-3 ${mine ? 'glow-blue border-neon/40' : ''}`}>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center font-display text-lg font-bold ${e.rank <= 3 ? 'text-warn' : 'text-muted'}`}>
                  {e.rank === 1 ? <Crown size={20} /> : e.rank <= 3 ? <Medal size={18} /> : e.rank}
                </span>
                <img src={avatarUrl('seeker', e.selectedSeekerAvatar)} alt="" className="h-12 w-10 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display font-bold">{e.username}{mine && <span className="ml-1 text-xs font-normal text-neon">(you)</span>}</p>
                  <p className="text-xs text-muted">{e.matchesPlayed} matches · {e.hiderWins}H / {e.seekerWins}S wins</p>
                </div>
                <span className="font-display text-2xl font-bold tabular-nums">{SCORE[sort](e)}</span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
