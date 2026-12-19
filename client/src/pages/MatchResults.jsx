import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, Trophy, Skull, Clock } from 'lucide-react';
import { matchApi } from '../services/api';
import { avatarUrl } from '../services/avatars';
import Skeleton from '../components/Skeleton';

const fmt = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
const REASON = {
  all_hiders_eliminated: 'All Hiders were tagged or eliminated',
  all_seekers_eliminated: 'All Seekers were eliminated',
  time_up: 'Time ran out with a Hider still alive',
};

export default function MatchResults() {
  const { id } = useParams();
  const [match, setMatch] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    matchApi.get(id).then((d) => setMatch(d.match)).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="safe-top px-5 pt-6"><p role="alert" className="text-danger">{error}</p><Link to="/home" className="mt-4 inline-block text-neon">Back home</Link></div>;
  if (!match) return <div className="safe-top space-y-4 px-5 pt-6"><Skeleton className="h-32" /><Skeleton className="h-64" /></div>;

  const me = match.participants.find((p) => p.isYou);
  const iWon = me && ((match.winner === 'hiders' && me.role === 'hider') || (match.winner === 'seekers' && me.role === 'seeker'));
  const hiders = match.participants.filter((p) => p.role === 'hider');
  const seekers = match.participants.filter((p) => p.role === 'seeker');

  const Row = (p) => (
    <li key={p.userId} className={`card flex items-center gap-3 p-3 ${p.isYou ? 'border-neon/40' : ''}`}>
      <img src={avatarUrl(p.role, p.avatarId)} alt="" className="h-14 w-12 rounded-lg object-cover" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-display font-bold">{p.username}{p.isYou && <span className="ml-1 text-xs font-normal text-neon">(you)</span>}</p>
        <p className={`text-xs ${p.status === 'alive' ? 'text-safe' : 'text-danger'}`}>
          {p.status === 'alive' ? 'Survived' : `Out: ${p.eliminationReason?.replace(/_/g, ' ') || 'eliminated'}`}
        </p>
      </div>
      <div className="text-right text-xs text-muted">
        <p><Clock size={11} className="inline" /> {fmt(p.survivalSeconds)}</p>
        {p.role === 'seeker' && <p>{p.tags} tag{p.tags === 1 ? '' : 's'}</p>}
      </div>
    </li>
  );

  return (
    <div className="safe-top px-5 pb-8 pt-4">
      <Link to="/home" className="inline-flex items-center gap-1 text-sm text-muted"><ChevronLeft size={16} /> Home</Link>

      <div className="mt-4 text-center">
        <Trophy size={44} className={`mx-auto ${iWon ? 'text-warn' : 'text-muted'}`} />
        <p className="mt-3 font-display text-xs tracking-[0.3em] text-muted">ROOM {match.roomCode} · {new Date(match.endedAt).toLocaleString()}</p>
        <h1 className="font-display text-3xl font-bold">{match.winner === 'hiders' ? 'HIDERS WIN' : 'SEEKERS WIN'}</h1>
        {me && <p className={`mt-1 font-display text-sm tracking-widest ${iWon ? 'text-safe' : 'text-danger'}`}>{iWon ? 'YOUR TEAM WON' : 'YOUR TEAM LOST'}</p>}
        <p className="mt-3 text-sm text-muted">{REASON[match.reason] || match.reason} · {fmt(match.durationSec)} · {match.playerCount} players</p>
      </div>

      <h2 className="mt-8 flex items-center gap-2 font-display text-sm tracking-widest text-muted"><Skull size={14} className="text-danger" /> SEEKERS</h2>
      <ul className="mt-3 space-y-2">{seekers.map(Row)}</ul>
      <h2 className="mt-6 font-display text-sm tracking-widest text-muted">HIDERS</h2>
      <ul className="mt-3 space-y-2">{hiders.map(Row)}</ul>
    </div>
  );
}
