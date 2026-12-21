import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { roomApi, ApiError } from '../services/api';
import { useToast } from '../context/ToastContext';

const numberField = (label, value, onChange, { min, max, unit }) => (
  <label className="block">
    <span className="label">{label}</span>
    <div className="relative">
      <input type="number" inputMode="numeric" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="input pr-16" />
      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-muted">{unit}</span>
    </div>
  </label>
);

export default function CreateGame() {
  const navigate = useNavigate();
  const toast = useToast();
  const [name, setName] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(6);
  const [settings, setSettings] = useState({
    detectionRadiusM: 100,
    taggingRadiusM: 20,
    matchDurationMin: 30,
    startRadiusM: 500,
    damagePerTick: 5,
    damageIntervalSec: 10,
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const set = (k) => (v) => setSettings((s) => ({ ...s, [k]: v }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setSubmitting(true);
    try {
      const { code } = await roomApi.create({ name, maxPlayers, settings });
      toast(`Room ${code} created`, 'success');
      navigate(`/lobby/${code}`, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        setErrors(Object.fromEntries(Object.entries(err.details).map(([k, v]) => [k, v[0]])));
      }
      toast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="safe-top px-5 pt-4">
      <Link to="/play" className="inline-flex items-center gap-1 text-sm text-muted"><ChevronLeft size={16} /> Back</Link>
      <h1 className="mt-3 font-display text-2xl font-bold tracking-wide">CREATE GAME</h1>

      <form onSubmit={onSubmit} className="mt-5 space-y-5" noValidate>
        <div className="card space-y-4 p-5">
          <label className="block">
            <span className="label">Room name</span>
            <input className="input" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Friday Night Hunt" required />
            {errors.name && <p className="mt-1.5 text-sm text-danger">{errors.name}</p>}
          </label>

          <div>
            <span className="label">Max players</span>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-9">
              {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <button type="button" key={n} onClick={() => setMaxPlayers(n)} aria-pressed={maxPlayers === n}
                  className={`rounded-xl py-3 font-display text-lg font-bold transition ${maxPlayers === n ? 'bg-primary text-white glow-blue' : 'bg-bg-2 text-muted'}`}>
                  {n}
                </button>
              ))}
            </div>
            {errors.maxPlayers && <p className="mt-1.5 text-sm text-danger">{errors.maxPlayers}</p>}
          </div>
        </div>

        <div className="card space-y-4 p-5">
          <h2 className="font-display text-sm tracking-widest text-muted">MATCH SETTINGS</h2>
          {numberField('Detection radius', settings.detectionRadiusM, set('detectionRadiusM'), { min: 10, max: 1000, unit: 'm' })}
          {numberField('Tagging radius', settings.taggingRadiusM, set('taggingRadiusM'), { min: 5, max: 100, unit: 'm' })}
          {numberField('Match duration', settings.matchDurationMin, set('matchDurationMin'), { min: 5, max: 120, unit: 'min' })}
          {numberField('Starting safe zone', settings.startRadiusM, set('startRadiusM'), { min: 50, max: 5000, unit: 'm' })}
          {numberField('Damage per tick', settings.damagePerTick, set('damagePerTick'), { min: 1, max: 100, unit: 'HP' })}
          {numberField('Damage interval', settings.damageIntervalSec, set('damageIntervalSec'), { min: 5, max: 120, unit: 's' })}
          {Object.keys(errors).some((k) => k.startsWith('settings')) && <p className="text-sm text-danger">Check the match settings.</p>}
        </div>

        <button type="submit" className="btn-primary" disabled={submitting || !name.trim()}>
          {submitting ? 'CREATING…' : 'CREATE ROOM'}
        </button>
      </form>
    </div>
  );
}
