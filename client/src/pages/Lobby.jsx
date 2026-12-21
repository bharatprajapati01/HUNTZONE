import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Copy, Crown, Check, UserMinus, Settings2, Wifi, WifiOff, LogOut, XCircle, Play as PlayIcon, Lock, Map as MapIcon, MapPin } from 'lucide-react';
import { roomApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useRoomSocket from '../hooks/useRoomSocket';
import { avatarUrl } from '../services/avatars';
import Skeleton from '../components/Skeleton';
import Spinner from '../components/Spinner';

const SETTING_FIELDS = [
  ['detectionRadiusM', 'Detection radius (m)', 10, 1000],
  ['taggingRadiusM', 'Tagging radius (m)', 5, 100],
  ['matchDurationMin', 'Match duration (min)', 5, 120],
  ['startRadiusM', 'Starting safe zone (m)', 50, 5000],
  ['damagePerTick', 'Damage per tick (HP)', 1, 100],
  ['damageIntervalSec', 'Damage interval (s)', 5, 120],
];

function Portrait({ role, id, locked }) {
  if (locked) {
    return (
      <div className="flex h-20 w-16 items-center justify-center rounded-xl border border-white/10 bg-bg-2">
        <span className="font-display text-2xl text-muted">?</span>
      </div>
    );
  }
  return <img src={avatarUrl(role, id)} alt="" className="h-20 w-16 rounded-xl object-cover" />;
}

export default function Lobby() {
  const { code: rawCode } = useParams();
  const code = (rawCode || '').toUpperCase();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { room: liveRoom, setRoom, status, closedReason, setClosedReason } = useRoomSocket(code);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [draft, setDraft] = useState(null);

  // Quick first paint and a clear error if the room doesn't exist or the user can't see it.
  useEffect(() => {
    roomApi.view(code).then((d) => setRoom(d.view)).catch((e) => setLoadError(e.message));
  }, [code, setRoom]);

  const room = liveRoom;
  const isHost = room?.hostId === user?.id;
  const meMember = room?.members.find((m) => m.userId === user?.id);
  // Role and avatar only come in `room.me`, never for other players.
  const me = room?.me || null;
  const isPlaying = room?.status === 'playing';

  useEffect(() => {
    if (room && showSettings && !draft) setDraft({ ...room.settings });
  }, [room, showSettings, draft]);

  const run = async (fn, successMsg) => {
    setBusy(true);
    try {
      const data = await fn();
      if (data?.view) setRoom(data.view);
      if (successMsg) toast(successMsg, 'success');
      return data;
    } catch (err) {
      toast(err.message, 'error');
      return null;
    } finally {
      setBusy(false);
    }
  };

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast('Room code copied', 'success');
    } catch {
      toast(`Code: ${code}`, 'info');
    }
  };

  const onLeave = async () => {
    if (!window.confirm(isHost ? 'Leaving as host cancels the room for everyone. Continue?' : 'Leave this lobby?')) return;
    const result = await run(() => roomApi.leave(code));
    if (result) navigate('/play', { replace: true });
  };

  const onCancel = async () => {
    if (!window.confirm('Cancel this room for all players?')) return;
    const result = await run(() => roomApi.cancel(code), 'Room cancelled');
    if (result) navigate('/play', { replace: true });
  };

  const onSaveSettings = async () => {
    const patch = Object.fromEntries(SETTING_FIELDS.map(([k]) => [k, Number(draft[k])]));
    const result = await run(() => roomApi.updateSettings(code, patch), 'Settings saved');
    if (result) setShowSettings(false);
  };

  // Closed or removed: show the reason and let the user go back to Play.
  if (closedReason) {
    return (
      <div className="safe-top flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
        <XCircle size={48} className="text-danger" />
        <h1 className="mt-4 font-display text-2xl font-bold">ROOM CLOSED</h1>
        <p className="mt-2 max-w-xs text-muted">{closedReason}</p>
        <button className="btn-primary mt-8 max-w-xs" onClick={() => { setClosedReason(null); navigate('/play', { replace: true }); }}>BACK TO PLAY</button>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="safe-top flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
        <p role="alert" className="text-danger">{loadError}</p>
        <button className="btn-ghost mt-6 max-w-xs" onClick={() => navigate('/play')}>BACK TO PLAY</button>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="safe-top space-y-4 px-5 pt-6">
        <Skeleton className="h-28" />
        <Skeleton className="h-48" />
        <div className="flex justify-center pt-4"><Spinner label="Joining lobby" /></div>
      </div>
    );
  }

  return (
    <div className="safe-top px-5 pb-6 pt-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-xs tracking-[0.25em] text-muted">{isPlaying ? 'MATCH IN PROGRESS' : 'LOBBY'}</p>
          <h1 className="font-display text-2xl font-bold tracking-wide">{room.name}</h1>
          <button onClick={onCopy} className="mt-1 inline-flex items-center gap-2 rounded-lg bg-bg-2 px-3 py-1.5 font-display text-xl font-bold tracking-[0.3em] text-neon" aria-label="Copy room code">
            {code} <Copy size={14} className="text-muted" />
          </button>
        </div>
        <div className="flex flex-col items-end gap-2 text-xs text-muted">
          <span className={`flex items-center gap-1.5 ${status === 'live' ? 'text-safe' : 'text-warn'}`}>
            {status === 'live' ? <Wifi size={14} /> : <WifiOff size={14} />} {status === 'live' ? 'Live' : status === 'offline' ? 'Reconnecting' : 'Connecting'}
          </span>
          <span className="font-display tracking-widest">{room.playerCount}/{room.maxPlayers} PLAYERS</span>
        </div>
      </header>

      {isPlaying && me && (
        <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card glow-blue mt-5 flex items-center gap-4 p-4">
          <img src={avatarUrl(me.role, me.avatarId)} alt="" className="h-24 w-20 rounded-xl object-cover" />
          <div>
            <p className={`font-display text-xs font-bold tracking-widest ${me.role === 'seeker' ? 'text-danger' : 'text-safe'}`}>
              YOU ARE A {me.role === 'seeker' ? 'SEEKER' : 'HIDER'}
            </p>
            <p className="mt-1 text-sm text-muted">
              {me.role === 'seeker' ? 'Find and tag the Hiders.' : 'Hide and survive the shrinking zone.'}
            </p>
          </div>
        </motion.section>
      )}
      {isPlaying && (
        <button className="btn-primary mt-5" onClick={() => navigate(`/game/${code}`)}>
          <MapIcon size={18} /> OPEN LIVE MAP
        </button>
      )}

      <section className="mt-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-sm tracking-widest text-muted">PLAYERS</h2>
          <span className="text-xs text-muted">{room.slotsAvailable} slot{room.slotsAvailable === 1 ? '' : 's'} free</span>
        </div>
        <ul className="space-y-2">
          {room.members.map((m) => {
            const isMe = m.userId === user?.id;
            return (
              <motion.li key={m.userId} layout className="card flex items-center gap-3 p-3">
                {isPlaying ? (
                  <Portrait locked={!isMe} role={isMe ? me.role : null} id={isMe ? me.avatarId : null} />
                ) : (
                  <div className="flex gap-1.5">
                    <img src={avatarUrl('hider', m.hiderAvatar)} alt="Selected Hider" className="h-20 w-14 rounded-xl object-cover" />
                    <img src={avatarUrl('seeker', m.seekerAvatar)} alt="Selected Seeker" className="h-20 w-14 rounded-xl object-cover" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate font-display text-base font-bold">
                    {m.isHost && <Crown size={14} className="text-warn" aria-label="Host" />}
                    {m.username}
                    {isMe && <span className="text-xs font-normal text-neon">(you)</span>}
                  </p>
                  <p className={`mt-0.5 text-xs ${m.ready ? 'text-safe' : 'text-muted'}`}>
                    {isPlaying ? 'In match' : m.ready ? 'Ready' : 'Not ready'}
                  </p>
                </div>
                {isHost && !isMe && !isPlaying && (
                  <button aria-label={`Remove ${m.username}`} disabled={busy}
                    onClick={() => run(() => roomApi.removeMember(code, m.userId), `${m.username} removed`)}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-danger/30 text-danger">
                    <UserMinus size={16} />
                  </button>
                )}
              </motion.li>
            );
          })}
        </ul>
      </section>

      {!isPlaying && (
        <section className="mt-6 space-y-3">
          {!isHost && meMember && (
            <button className={meMember.ready ? 'btn-ghost' : 'btn-primary'} disabled={busy}
              onClick={() => run(() => roomApi.setReady(code, !meMember.ready))}>
              {meMember.ready ? <><Check size={18} /> READY — TAP TO UNREADY</> : 'I AM READY'}
            </button>
          )}

          {isHost && (
            <>
              <button className="btn-ghost" onClick={() => navigate(`/lobby/${code}/area`)}>
                <MapPin size={18} /> {room.playingArea ? `PLAYING AREA: ${room.playingArea.radiusM} M (CHANGE)` : 'SET PLAYING AREA'}
              </button>
              <button className="btn-primary" disabled={busy || !room.canStart}
                onClick={() => run(() => roomApi.start(code), 'Match started')}>
                {room.canStart ? <><PlayIcon size={18} /> START MATCH</> : <><Lock size={16} /> WAITING FOR PLAYERS</>}
              </button>
              {!room.canStart && (
                <p className="text-center text-xs text-muted">
                  {!room.playingArea ? 'Set a playing area. ' : ''}Needs at least 2 players, all ready. Currently {room.playerCount}.
                </p>
              )}
              <button className="btn-ghost" onClick={() => { setDraft(null); setShowSettings((v) => !v); }}>
                <Settings2 size={18} /> {showSettings ? 'CLOSE SETTINGS' : 'CONFIGURE SETTINGS'}
              </button>
              <AnimatePresence>
                {showSettings && draft && (
                  <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    onSubmit={(e) => { e.preventDefault(); onSaveSettings(); }} className="card space-y-3 overflow-hidden p-4">
                    {SETTING_FIELDS.map(([key, label, min, max]) => (
                      <label key={key} className="block">
                        <span className="label">{label}</span>
                        <input type="number" className="input" min={min} max={max} value={draft[key]} onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))} />
                      </label>
                    ))}
                    <button type="submit" className="btn-primary" disabled={busy}>SAVE SETTINGS</button>
                  </motion.form>
                )}
              </AnimatePresence>
            </>
          )}

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button className="btn-ghost" onClick={onLeave} disabled={busy || isPlaying && !isHost}><LogOut size={16} /> LEAVE</button>
            {isHost && <button className="btn-ghost border-danger/40 text-danger" onClick={onCancel} disabled={busy}><XCircle size={16} /> CANCEL ROOM</button>}
          </div>
        </section>
      )}
    </div>
  );
}
