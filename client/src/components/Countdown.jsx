import { useEffect, useState } from 'react';

// Shows mm:ss until `iso`. Pure display; the server decides when the zone actually shrinks.
export default function Countdown({ iso }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  if (!iso) return null;
  const s = Math.max(0, Math.ceil((new Date(iso).getTime() - now) / 1000));
  return <span className="tabular-nums">{String(Math.floor(s / 60)).padStart(2, '0')}:{String(s % 60).padStart(2, '0')}</span>;
}
