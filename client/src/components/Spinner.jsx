export default function Spinner({ label = 'Loading' }) {
  return (
    <div className="flex flex-col items-center gap-3 text-muted" role="status">
      <div className="relative h-10 w-10">
        <span className="absolute inset-0 rounded-full border-2 border-primary/30" />
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-neon" />
      </div>
      <span className="font-display text-xs tracking-widest uppercase">{label}</span>
    </div>
  );
}
