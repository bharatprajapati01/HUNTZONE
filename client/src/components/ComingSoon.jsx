import { Construction } from 'lucide-react';

export default function ComingSoon({ title, phase, note }) {
  return (
    <div className="safe-top flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <div className="card mb-6 flex h-20 w-20 items-center justify-center">
        <Construction className="text-warn" size={32} />
      </div>
      <h1 className="font-display text-2xl font-bold tracking-wide">{title}</h1>
      <p className="mt-2 font-display text-sm tracking-widest text-warn">UNLOCKS IN {phase}</p>
      <p className="mt-3 max-w-xs text-sm text-muted">{note}</p>
    </div>
  );
}
