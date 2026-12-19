import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, Volume2, Vibrate, LogOut } from 'lucide-react';
import { getSettings, saveSettings, vibrate, beep } from '../services/feedback';
import { useAuth } from '../context/AuthContext';

function Toggle({ label, icon: Icon, checked, onChange }) {
  return (
    <label className="card flex items-center justify-between p-4">
      <span className="flex items-center gap-3 font-semibold"><Icon size={18} className="text-neon" /> {label}</span>
      <input type="checkbox" className="h-6 w-11 accent-[#35D07F]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export default function Settings() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [s, setS] = useState(getSettings());
  const update = (patch) => {
    const next = { ...s, ...patch };
    setS(next);
    saveSettings(next);
  };

  return (
    <div className="safe-top px-5 pt-4">
      <Link to="/home" className="inline-flex items-center gap-1 text-sm text-muted"><ChevronLeft size={16} /> Home</Link>
      <h1 className="mt-3 font-display text-2xl font-bold tracking-wide">SETTINGS</h1>
      <p className="text-sm text-muted">Saved on this device.</p>

      <div className="mt-5 space-y-3">
        <Toggle label="Sound effects" icon={Volume2} checked={s.sound} onChange={(v) => { update({ sound: v }); if (v) beep(); }} />
        <Toggle label="Vibration" icon={Vibrate} checked={s.vibration} onChange={(v) => { update({ vibration: v }); if (v) vibrate(40); }} />
      </div>

      <button className="mt-8 flex w-full items-center justify-center gap-2 py-4 font-display text-sm tracking-widest text-danger"
        onClick={() => { logout(); navigate('/login', { replace: true }); }}>
        <LogOut size={16} /> LOG OUT
      </button>
    </div>
  );
}
