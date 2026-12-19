import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, Check, Crosshair, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { avatarApi } from '../services/api';
import { avatarUrl, RARITY_STYLES, isAvatarUnlocked } from '../services/avatars';
import Skeleton from '../components/Skeleton';

function RarityBadge({ rarity }) {
  const style = RARITY_STYLES[rarity];
  return (
    <span className={`rounded-full border px-3 py-0.5 font-display text-[11px] font-bold tracking-widest ${style.cls}`}>
      {style.label}
    </span>
  );
}

export default function Characters() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('hider');
  const [previewId, setPreviewId] = useState(null);
  const [pendingId, setPendingId] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    avatarApi
      .list()
      .then((d) => setCatalog(d.avatars))
      .catch((e) => setError(e.message));
  }, []);

  const roleList = useMemo(() => (catalog || []).filter((a) => a.role === tab), [catalog, tab]);
  const savedId = user ? (tab === 'hider' ? user.selectedHiderAvatar : user.selectedSeekerAvatar) : null;
  const preview = roleList.find((a) => a.id === previewId) || roleList.find((a) => a.id === savedId) || roleList[0];
  const pending = roleList.find((a) => a.id === pendingId) || null;

  // Switching tabs resets the preview to the saved character and clears any pending pick.
  useEffect(() => {
    setPreviewId(savedId);
    setPendingId(null);
  }, [tab, savedId]);

  const switchTab = (t) => setTab(t);

  const onConfirm = async () => {
    if (!pending) return;
    setSaving(true);
    try {
      const payload = tab === 'hider' ? { hiderAvatar: pending.id } : { seekerAvatar: pending.id };
      const { user: updated } = await avatarApi.select(payload);
      updateUser(updated);
      setPendingId(null);
      toast(`${pending.name} equipped as your ${tab === 'hider' ? 'Hider' : 'Seeker'}`, 'success');
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (error) {
    return (
      <div className="safe-top px-6 pt-10 text-center">
        <p role="alert" className="text-danger">{error}</p>
      </div>
    );
  }

  const selectedDisplay = pending || preview;
  const isLocked = selectedDisplay && !isAvatarUnlocked(selectedDisplay, user);
  const canConfirm = pending && !isLocked && pending.id !== savedId && !saving;

  return (
    <div className="safe-top">
      <header className="px-5 pb-3 pt-5">
        <h1 className="font-display text-2xl font-bold tracking-wide">CHARACTERS</h1>
        <p className="text-sm text-muted">Cosmetic only. Your look never changes match stats.</p>
      </header>

      <div className="mx-5 grid grid-cols-2 gap-2 rounded-2xl bg-bg-2 p-1" role="tablist">
        {[
          { key: 'hider', label: 'HIDER COLLECTION', icon: Shield, tone: 'text-safe' },
          { key: 'seeker', label: 'SEEKER COLLECTION', icon: Crosshair, tone: 'text-danger' },
        ].map(({ key, label, icon: Icon, tone }) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => switchTab(key)}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 font-display text-xs font-bold tracking-widest transition ${
              tab === key ? 'bg-primary text-white glow-blue' : 'text-muted'
            }`}
          >
            <Icon size={14} className={tab === key ? 'text-white' : tone} />
            {label}
          </button>
        ))}
      </div>

      {!catalog ? (
        <div className="space-y-4 p-5">
          <Skeleton className="h-96" />
          <Skeleton className="h-24" />
        </div>
      ) : (
        <>
          <AnimatePresence mode="wait">
            {preview && (
              <motion.section
                key={`${tab}-${preview.id}`}
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.25 }}
                className="card mx-5 mt-5 overflow-hidden p-5"
                style={{ boxShadow: `0 0 40px -10px ${preview.palette?.accent || '#3185FF'}66` }}
                aria-live="polite"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-bold tracking-wide">{preview.name}</h2>
                    <p className="mt-1 text-sm text-muted">{preview.description}</p>
                  </div>
                  <RarityBadge rarity={preview.rarity} />
                </div>

                <div className="relative mx-auto mt-4 flex h-64 w-48 items-center justify-center">
                  <img src={avatarUrl(preview.role, preview.id)} alt={preview.name} className="h-full w-full object-contain drop-shadow-[0_0_18px_rgba(49,133,255,0.35)]" draggable={false} />
                  {savedId === preview.id && (
                    <span className="absolute right-0 top-0 flex items-center gap-1 rounded-full bg-safe/20 px-2.5 py-1 font-display text-[10px] font-bold tracking-widest text-safe">
                      <Check size={12} /> EQUIPPED
                    </span>
                  )}
                </div>

                <div className="mt-2 flex items-center justify-center gap-2 text-sm">
                  {isAvatarUnlocked(preview, user) ? (
                    <span className="flex items-center gap-1.5 text-safe"><Check size={14} /> Unlocked</span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-muted"><Lock size={14} /> Locked. Earn it through match achievements.</span>
                  )}
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          <section className="mt-5 px-5" aria-label="Character carousel">
            <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
              {roleList.map((a) => {
                const unlocked = isAvatarUnlocked(a, user);
                const active = preview?.id === a.id;
                const equipped = savedId === a.id;
                return (
                  <button
                    key={a.id}
                    onClick={() => setPreviewId(a.id)}
                    aria-pressed={active}
                    aria-label={`${a.name}${unlocked ? '' : ' (locked)'}`}
                    className={`relative w-24 shrink-0 snap-center overflow-hidden rounded-2xl border-2 bg-card transition active:scale-95 ${
                      active ? 'border-neon glow-blue' : 'border-transparent'
                    }`}
                  >
                    <img src={avatarUrl(a.role, a.id)} alt="" className={`h-28 w-full object-cover ${unlocked ? '' : 'opacity-40 grayscale'}`} draggable={false} />
                    {!unlocked && (
                      <span className="absolute inset-0 flex items-center justify-center">
                        <Lock size={18} className="text-muted" />
                      </span>
                    )}
                    {equipped && (
                      <span className="absolute left-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-safe glow-green" aria-hidden="true" />
                    )}
                    <span className="block truncate px-1.5 py-1.5 text-center font-display text-[10px] font-bold tracking-wider">{a.name.toUpperCase()}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="mx-5 mt-4 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">Selected</span>
              <span className="font-semibold">{selectedDisplay?.name}</span>
            </div>
            <button
              className="btn-ghost"
              disabled={!preview || isLocked || preview.id === pendingId}
              onClick={() => preview && setPendingId(preview.id)}
            >
              {pending?.id === preview?.id ? 'SELECTED' : 'SELECT'}
            </button>
            <button className="btn-primary" disabled={!canConfirm} onClick={onConfirm}>
              {saving ? 'SAVING…' : 'CONFIRM'}
            </button>
            {isLocked && <p className="text-center text-sm text-muted">Locked characters can't be equipped yet.</p>}
          </section>
        </>
      )}
    </div>
  );
}
