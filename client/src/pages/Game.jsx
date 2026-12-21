import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Circle, CircleMarker, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { AnimatePresence, motion } from 'framer-motion';
import { Crosshair, Shield, Wifi, WifiOff, MapPin, Locate, Power, AlertTriangle, ChevronLeft, Target, Skull, Trophy, Heart } from 'lucide-react';
import MapBase from '../components/MapBase';
import Spinner from '../components/Spinner';
import Countdown from '../components/Countdown';
import useRoomSocket from '../hooks/useRoomSocket';
import useGeolocation from '../hooks/useGeolocation';
import useLocationSharing from '../hooks/useLocationSharing';
import useMatchSocket from '../hooks/useMatchSocket';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { distanceMeters, gpsQuality } from '../services/geo';
import { avatarUrl } from '../services/avatars';
import { getSocket } from '../services/socket';
import { vibrate, beep } from '../services/feedback';

const consentKey = (code) => `huntzone.consent.${code}`;

function FollowController({ position, follow, onManualMove }) {
  const map = useMap();
  useMapEvents({ dragstart: () => onManualMove() });
  useEffect(() => {
    if (follow && position) map.setView([position.lat, position.lng], map.getZoom(), { animate: true });
  }, [follow, position, map]);
  return null;
}

function dotIcon(color, pulse) {
  return L.divIcon({
    className: '',
    html: `<div class="relative flex h-6 w-6 items-center justify-center">
      ${pulse ? `<span class="animate-pulse-ring absolute inset-0 rounded-full ${color === 'red' ? 'bg-danger/60' : 'bg-safe/60'}"></span>` : ''}
      <span class="relative h-4 w-4 rounded-full border-2 border-white ${color === 'red' ? 'bg-danger' : 'bg-safe'}"></span></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

function Consent({ onAgree, onBack }) {
  return (
    <div className="safe-top flex min-h-[80vh] flex-col justify-center px-6">
      <div className="card glow-blue space-y-4 p-6">
        <MapPin className="text-neon" size={32} />
        <h1 className="font-display text-2xl font-bold tracking-wide">SHARE YOUR LOCATION?</h1>
        <ul className="list-inside list-disc space-y-2 text-sm text-muted">
          <li>Your position goes to the match server while this screen is open.</li>
          <li>Positions stay in server memory and are not saved as history.</li>
          <li>Seekers see Hiders only inside the detection radius. Hiders never see Seekers.</li>
          <li>Keep the browser open. Background tracking isn't reliable on phones.</li>
        </ul>
        <button className="btn-primary" onClick={onAgree}>I AGREE — START SHARING</button>
        <button className="btn-ghost" onClick={onBack}>NOT NOW</button>
      </div>
    </div>
  );
}

export default function Game() {
  const { code: rawCode } = useParams();
  const code = (rawCode || '').toUpperCase();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { room, status, closedReason, setClosedReason } = useRoomSocket(code);
  const [consented, setConsented] = useState(() => sessionStorage.getItem(consentKey(code)) === '1');
  const [follow, setFollow] = useState(true);
  const [now, setNow] = useState(Date.now());
  const [health, setHealth] = useState(null);
  const [eliminated, setEliminated] = useState(null);
  const [tagBusy, setTagBusy] = useState(false);
  const outsideWarned = useRef(false);
  const warnedShrink = useRef(null);

  const isPlaying = room?.status === 'playing' && !eliminated;
  const onDamaged = useCallback(({ health: h, amount }) => {
    setHealth(h);
    vibrate([120, 60, 120]);
    beep(220, 180);
    toast(`-${amount} HP outside the safe zone`, 'error');
  }, [toast]);
  const onEliminated = useCallback((p) => {
    if (p.you) {
      setEliminated(p.reason);
      vibrate([300, 150, 300]);
      beep(140, 400);
      sessionStorage.removeItem(consentKey(code));
      setConsented(false);
      toast(p.reason === 'tagged' ? 'You were tagged. You are now a spectator.' : p.reason === 'zone' ? 'You ran out of health. Spectating.' : 'You left the match.', 'error');
    } else if (p.reason === 'tagged') {
      toast(`${p.username} was tagged and eliminated`, 'info');
    } else if (p.reason === 'zone') {
      toast(`${p.username} ran out of health outside the zone`, 'info');
    } else if (p.reason === 'left') {
      toast(`${p.username} left the match`, 'info');
    }
  }, [code, toast]);

  const match = useMatchSocket(code, { onDamaged, onEliminated });
  const geo = useGeolocation(consented && isPlaying);
  const lastAck = useLocationSharing({ code, enabled: consented && isPlaying, position: geo.position });

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (room?.me && health == null) setHealth(room.me.health);
    if (room?.me?.status === 'eliminated' && !eliminated) setEliminated(room.me.eliminationReason || 'out');
  }, [room, health, eliminated]);

  useEffect(() => {
    if (closedReason) toast(closedReason, 'error');
  }, [closedReason, toast]);

  // Use the server's zone as soon as it's known; fall back to the room view.
  const zone = match.zone || room?.zone || null;
  const aliveCount = match.zone?.aliveCount ?? room?.aliveCount ?? room?.playerCount;
  const zoneCenter = zone?.center || room?.playingArea?.center || null;
  const distanceToZone = zone && geo.position ? distanceMeters(geo.position, zoneCenter) - zone.radiusM : null;
  // Same GPS margin as the server (capped at 20 m), so the warning and the damage agree.
  const outside = distanceToZone != null && distanceToZone > Math.min(geo.position?.accuracy || 0, 20);

  useEffect(() => {
    if (outside && !outsideWarned.current && isPlaying) {
      toast('Outside the safe zone. Get back inside.', 'error');
      outsideWarned.current = true;
    }
    if (!outside) outsideWarned.current = false;
  }, [outside, isPlaying, toast]);

  useEffect(() => {
    if (zone?.warning && zone.nextShrinkAt && warnedShrink.current !== zone.nextShrinkAt) {
      warnedShrink.current = zone.nextShrinkAt;
      toast(`Zone shrinks to ${zone.nextRadiusM} m soon`, 'info');
    }
  }, [zone, toast]);

  const me = room?.me;
  const role = me?.role;
  const finished = match.finished || (room?.status === 'finished' ? { winner: room.winner } : null);
  const elapsed = room?.startedAt ? Math.max(0, Math.floor((now - new Date(room.startedAt).getTime()) / 1000)) : 0;
  const clock = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
  const gps = geo.status === 'active' ? gpsQuality(geo.position?.accuracy) : geo.status;
  const bestTarget = useMemo(() => (match.nearby || []).filter((n) => n.tagEligible).sort((a, b) => a.distance - b.distance)[0] || null, [match.nearby]);

  const agree = () => {
    sessionStorage.setItem(consentKey(code), '1');
    setConsented(true);
  };
  const stopSharing = () => {
    sessionStorage.removeItem(consentKey(code));
    setConsented(false);
    toast('Location sharing stopped', 'info');
  };

  const tag = () => {
    if (!bestTarget || tagBusy) return;
    setTagBusy(true);
    getSocket()?.emit('player:tag', { code, targetUserId: bestTarget.userId }, (res) => {
      setTagBusy(false);
      if (res?.ok) {
        vibrate(60);
        beep(990, 90);
        toast(`Tagged ${bestTarget.username}`, 'success');
      }
      else toast(res?.error || 'Tag failed', 'error');
    });
  };

  const leaveMatch = async () => {
    if (!window.confirm('Leave the match? This counts as an elimination.')) return;
    getSocket()?.emit('room:leave', { code }, () => navigate('/play', { replace: true }));
  };

  if (closedReason) {
    return (
      <div className="safe-top flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-2xl font-bold">MATCH ENDED</h1>
        <p className="mt-2 text-muted">{closedReason}</p>
        <button className="btn-primary mt-8 max-w-xs" onClick={() => { setClosedReason(null); navigate('/play', { replace: true }); }}>BACK TO PLAY</button>
      </div>
    );
  }

  if (!room) return <div className="flex min-h-[70vh] items-center justify-center"><Spinner label="Loading match" /></div>;

  if (finished) {
    const iWon = (finished.winner === 'hiders' && role === 'hider') || (finished.winner === 'seekers' && role === 'seeker');
    return (
      <div className="safe-top px-5 pb-10 pt-10 text-center">
        <Trophy size={48} className={iWon ? 'mx-auto text-warn' : 'mx-auto text-muted'} />
        <p className="mt-4 font-display text-xs tracking-[0.3em] text-muted">MATCH OVER</p>
        <h1 className="font-display text-3xl font-bold">{finished.winner === 'hiders' ? 'HIDERS WIN' : finished.winner === 'seekers' ? 'SEEKERS WIN' : 'MATCH ENDED'}</h1>
        <p className={`mt-2 font-display text-sm tracking-widest ${iWon ? 'text-safe' : 'text-danger'}`}>{role ? (iWon ? 'YOUR TEAM WON' : 'YOUR TEAM LOST') : ''}</p>
        <div className="mt-8 flex flex-col gap-3">
          {finished.matchId && <Link to={`/results/${finished.matchId}`} className="btn-primary">VIEW RESULTS</Link>}
          <Link to={`/lobby/${code}`} className="btn-ghost">BACK TO LOBBY</Link>
          <Link to="/play" className="btn-primary">PLAY AGAIN</Link>
        </div>
      </div>
    );
  }

  if (room.status !== 'playing') {
    return (
      <div className="safe-top flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
        <p className="text-muted">This match isn't running.</p>
        <Link to={`/lobby/${code}`} className="btn-ghost mt-6 max-w-xs">BACK TO LOBBY</Link>
      </div>
    );
  }

  if (!consented && !eliminated) return <Consent onAgree={agree} onBack={() => navigate(`/lobby/${code}`)} />;

  const center = geo.position ? [geo.position.lat, geo.position.lng] : zoneCenter ? [zoneCenter.lat, zoneCenter.lng] : [20, 0];
  const isSpectator = !!eliminated;
  const hp = health ?? me?.health ?? 100;

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-bg">
      <MapBase center={center} zoom={17} className="absolute inset-0">
        <FollowController position={geo.position} follow={follow} onManualMove={() => setFollow(false)} />
        {room.playingArea && (
          <Circle center={[room.playingArea.center.lat, room.playingArea.center.lng]} radius={room.playingArea.radiusM}
            pathOptions={{ color: '#42A5FF', dashArray: '6 8', weight: 2, fill: false }} />
        )}
        {zone && (
          <Circle center={[zone.center.lat, zone.center.lng]} radius={zone.radiusM}
            pathOptions={{ color: zone.warning ? '#FFAA35' : '#35D07F', fillColor: '#35D07F', fillOpacity: 0.12, weight: 3 }} />
        )}
        {zone?.nextRadiusM && zone.warning && (
          <Circle center={[zone.center.lat, zone.center.lng]} radius={zone.nextRadiusM}
            pathOptions={{ color: '#FFAA35', dashArray: '4 6', weight: 2, fill: false }} />
        )}
        {role === 'seeker' && !isSpectator && match.nearby.map((n) => (
          <Marker key={n.userId} position={[n.lat, n.lng]} icon={dotIcon('green', false)} interactive={false} />
        ))}
        {geo.position && !isSpectator && (
          <>
            <CircleMarker center={[geo.position.lat, geo.position.lng]} radius={Math.min(40, Math.max(6, geo.position.accuracy))} pathOptions={{ color: '#42A5FF', fillOpacity: 0.08, weight: 1 }} />
            <Marker position={[geo.position.lat, geo.position.lng]} icon={dotIcon(role === 'seeker' ? 'red' : 'green', true)} interactive={false} />
          </>
        )}
      </MapBase>

      <div className="safe-top pointer-events-none absolute inset-x-0 top-0 z-[500] p-3">
        <div className="pointer-events-auto mx-auto flex max-w-md items-center justify-between gap-2 rounded-2xl border border-white/10 bg-bg-2/90 px-4 py-2.5 backdrop-blur">
          <div>
            <p className="font-display text-[10px] tracking-widest text-muted">MATCH</p>
            <p className="font-display text-lg font-bold tabular-nums">{clock}</p>
          </div>
          <div className="text-center">
            <p className="font-display text-[10px] tracking-widest text-muted">ALIVE</p>
            <p className="font-display text-lg font-bold">{aliveCount}</p>
          </div>
          <div className="text-right">
            <p className="font-display text-[10px] tracking-widest text-muted">ZONE {zone?.stage ?? '-'}/{zone?.stageCount ?? '-'}</p>
            <p className="font-display text-sm font-bold">{zone ? `${zone.radiusM} M` : '—'}</p>
          </div>
          <span className={`flex items-center gap-1 text-xs font-semibold ${status === 'live' ? 'text-safe' : 'text-warn'}`}>
            {status === 'live' ? <Wifi size={14} /> : <WifiOff size={14} />}
          </span>
        </div>
        <AnimatePresence>
          {zone?.warning && zone.nextShrinkAt && (
            <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="pointer-events-auto mx-auto mt-2 max-w-md rounded-xl bg-warn/90 px-3 py-2 text-center text-sm font-bold text-bg">
              ZONE SHRINKS TO {zone.nextRadiusM} M IN <Countdown iso={zone.nextShrinkAt} />
            </motion.p>
          )}
          {outside && isPlaying && (
            <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="pointer-events-auto mx-auto mt-2 flex max-w-md items-center justify-center gap-2 rounded-xl bg-danger/90 px-3 py-2 text-sm font-bold text-white">
              <AlertTriangle size={16} /> OUTSIDE SAFE ZONE — {Math.round(distanceToZone)} M AWAY
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {!isSpectator && (
        <button onClick={() => setFollow(true)} aria-label="Follow my position"
          className={`absolute right-4 z-[500] flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-bg-2/90 backdrop-blur ${follow ? 'text-neon' : 'text-muted'}`}
          style={{ bottom: 'calc(env(safe-area-inset-bottom) + 15rem)' }}>
          <Locate size={20} />
        </button>
      )}

      <div className="safe-bottom absolute inset-x-0 bottom-0 z-[500] p-3">
        <div className="mx-auto max-w-md space-y-3 rounded-3xl border border-white/10 bg-bg-2/95 p-4 backdrop-blur">
          {isSpectator ? (
            <div className="flex items-center gap-3">
              <Skull className="text-danger" size={28} />
              <div>
                <p className="font-display text-sm font-bold tracking-widest text-danger">ELIMINATED — SPECTATING</p>
                <p className="text-xs text-muted">You can watch the zone. Your location is no longer shared.</p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3">
                {me?.role && <img src={avatarUrl(me.role, me.avatarId)} alt="" className="h-14 w-12 rounded-xl object-cover" />}
                <div className="min-w-0 flex-1">
                  <p className={`flex items-center gap-1.5 font-display text-xs font-bold tracking-widest ${role === 'seeker' ? 'text-danger' : 'text-safe'}`}>
                    {role === 'seeker' ? <Crosshair size={14} /> : <Shield size={14} />} {role === 'seeker' ? 'SEEKER' : 'HIDER'}
                  </p>
                  <p className="truncate text-sm text-muted">{user?.username}</p>
                </div>
                <button onClick={stopSharing} className="flex items-center gap-1.5 rounded-xl border border-danger/40 px-3 py-2 text-xs font-bold text-danger">
                  <Power size={14} /> STOP
                </button>
              </div>

              {role === 'hider' && (
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1 text-muted"><Heart size={12} /> HEALTH</span>
                    <span className="font-display font-bold">{hp}/100</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                    <motion.div className={`h-full rounded-full ${hp > 40 ? 'bg-safe' : 'bg-danger'}`} animate={{ width: `${Math.max(0, hp)}%` }} transition={{ duration: 0.4 }} />
                  </div>
                </div>
              )}

              {role === 'seeker' && (
                <button className="btn-primary" disabled={!bestTarget || tagBusy} onClick={tag}>
                  <Target size={18} />
                  {bestTarget ? `TAG ${bestTarget.username.toUpperCase()} (${bestTarget.distance} M)` : 'NO HIDER IN TAG RANGE'}
                </button>
              )}
              {role === 'seeker' && match.nearby.length > 0 && !bestTarget && (
                <p className="text-center text-xs text-muted">{match.nearby.length} Hider{match.nearby.length > 1 ? 's' : ''} detected nearby. Get within {room.settings?.taggingRadiusM} m to tag.</p>
              )}

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl bg-card p-2">
                  <p className="text-muted">GPS</p>
                  <p className={`font-display font-bold ${gps === 'good' ? 'text-safe' : gps === 'weak' ? 'text-warn' : 'text-danger'}`}>
                    {gps === 'good' ? 'GOOD' : gps === 'weak' ? 'WEAK' : gps === 'searching' ? 'SEARCHING' : gps === 'denied' ? 'DENIED' : 'NO FIX'}
                  </p>
                </div>
                <div className="rounded-xl bg-card p-2">
                  <p className="text-muted">ZONE</p>
                  <p className={`font-display font-bold ${outside ? 'text-danger' : 'text-safe'}`}>{distanceToZone == null ? '—' : outside ? `+${Math.round(distanceToZone)} M` : 'INSIDE'}</p>
                </div>
                <div className="rounded-xl bg-card p-2">
                  <p className="text-muted">DETECT</p>
                  <p className="font-display font-bold">{role === 'seeker' ? match.nearby.length : '—'}</p>
                </div>
              </div>

              {geo.error && <p role="alert" className="text-center text-xs text-danger">{geo.error}</p>}
              {lastAck && !lastAck.accepted && lastAck.reason && lastAck.reason !== 'rate_limited' && (
                <p className="text-center text-xs text-warn">Fix not used: {lastAck.reason.replace(/_/g, ' ')}</p>
              )}
            </>
          )}

          <div className="flex items-center justify-between text-xs">
            <Link to={`/lobby/${code}`} className="flex items-center gap-1 text-muted"><ChevronLeft size={12} /> Lobby</Link>
            {!isSpectator && <button onClick={leaveMatch} className="text-danger">Leave match</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
