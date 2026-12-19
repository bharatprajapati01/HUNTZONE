export default function Logo({ size = 'md' }) {
  const text = size === 'lg' ? 'text-5xl' : size === 'sm' ? 'text-xl' : 'text-3xl';
  return (
    <div className={`font-display ${text} font-bold tracking-[0.12em] leading-none`}>
      HUNT<span className="text-neon">ZONE</span>
    </div>
  );
}
