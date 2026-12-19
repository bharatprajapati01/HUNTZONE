import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Circle, useMapEvents, useMap } from 'react-leaflet';
import { ChevronLeft, LocateFixed, ShieldAlert } from 'lucide-react';
import { roomApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import MapBase from '../components/MapBase';
import Spinner from '../components/Spinner';

const FALLBACK_CENTER = [20, 0];

function ClickToPlace({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng) });
  return null;
}

function Recenter({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.setView([target.lat, target.lng], Math.max(map.getZoom(), 16));
  }, [target, map]);
  return null;
}

export default function AreaSelect() {
  const { code: rawCode } = useParams();
  const code = (rawCode || '').toUpperCase();
  const navigate = useNavigate();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [center, setCenter] = useState(null);
  const [recenterTarget, setRecenterTarget] = useState(null);
  const [radiusM, setRadiusM] = useState(500);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    roomApi
      .view(code)
      .then(({ view }) => {
        if (view.playingArea) {
          setCenter(view.playingArea.center);
          setRecenterTarget(view.playingArea.center);
          setRadiusM(view.playingArea.radiusM);
        }
        if (view.hostId !== view.me?.userId) {
          toast('Only the host can set the playing area', 'error');
          navigate(`/lobby/${code}`, { replace: true });
        }
      })
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  }, [code, navigate, toast]);

  const useMyLocation = () => {
    if (!window.isSecureContext || !navigator.geolocation) {
      toast('Location needs HTTPS and browser support', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const here = { lat: p.coords.latitude, lng: p.coords.longitude };
        setCenter(here);
        setRecenterTarget(here);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        toast(err.code === 1 ? 'Location permission denied. Tap the map instead.' : 'Could not get your location', 'error');
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  const onConfirm = async () => {
    if (!center) return toast('Tap the map to choose the centre', 'error');
    setSaving(true);
    try {
      await roomApi.setArea(code, { lat: center.lat, lng: center.lng, radiusM });
      toast('Playing area saved', 'success');
      navigate(`/lobby/${code}`, { replace: true });
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex min-h-[70vh] items-center justify-center"><Spinner label="Loading map" /></div>;
  }

  return (
    <div className="flex h-[100dvh] flex-col">
      <div className="safe-top space-y-3 px-5 pt-4">
        <Link to={`/lobby/${code}`} className="inline-flex items-center gap-1 text-sm text-muted"><ChevronLeft size={16} /> Back to lobby</Link>
        <div className="flex items-center justify-between">
          <h1 className="font-display text-xl font-bold tracking-wide">PLAYING AREA</h1>
          <button onClick={useMyLocation} disabled={locating} className="flex items-center gap-1.5 rounded-xl border border-neon/30 bg-card px-3 py-2 text-xs font-bold text-neon">
            {locating ? 'FINDING…' : <><LocateFixed size={14} /> MY LOCATION</>}
          </button>
        </div>
        <p className="flex items-start gap-2 rounded-xl bg-warn/10 p-3 text-xs text-warn">
          <ShieldAlert size={14} className="mt-0.5 shrink-0" />
          Tap the map to set the centre. Choose an approved outdoor area, away from roads, private property and hazards.
        </p>
      </div>

      <div className="relative mt-3 flex-1 overflow-hidden rounded-t-3xl border-t border-neon/20">
        <MapBase center={recenterTarget ? [recenterTarget.lat, recenterTarget.lng] : FALLBACK_CENTER} zoom={recenterTarget ? 16 : 2}>
          <ClickToPlace onPick={(latlng) => setCenter({ lat: latlng.lat, lng: latlng.lng })} />
          <Recenter target={recenterTarget} />
          {center && (
            <Circle
              center={[center.lat, center.lng]}
              radius={radiusM}
              pathOptions={{ color: '#42A5FF', fillColor: '#3185FF', fillOpacity: 0.18, weight: 2 }}
            />
          )}
        </MapBase>
      </div>

      <div className="card safe-bottom m-4 space-y-3 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted">Radius</span>
          <span className="font-display text-lg font-bold">{radiusM} m</span>
        </div>
        <input type="range" min={100} max={1000} step={50} value={radiusM} onChange={(e) => setRadiusM(Number(e.target.value))} className="w-full accent-[#3185FF]" aria-label="Playing area radius" />
        <button className="btn-primary" onClick={onConfirm} disabled={saving || !center}>{saving ? 'SAVING…' : 'CONFIRM AREA'}</button>
      </div>
    </div>
  );
}
