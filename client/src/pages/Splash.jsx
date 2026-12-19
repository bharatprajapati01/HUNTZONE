import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Logo from '../components/Logo';
import Spinner from '../components/Spinner';
import { useAuth } from '../context/AuthContext';

export default function Splash() {
  const navigate = useNavigate();
  const { isAuthenticated, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    const t = setTimeout(() => {
      if (isAuthenticated) navigate('/home', { replace: true });
      else if (localStorage.getItem('huntzone.onboarded')) navigate('/login', { replace: true });
      else navigate('/onboarding', { replace: true });
    }, 1600);
    return () => clearTimeout(t);
  }, [loading, isAuthenticated, navigate]);

  return (
    <div className="tac-bg grid-overlay safe-top safe-bottom relative flex min-h-full flex-col items-center justify-center overflow-hidden">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="animate-scan absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-neon/10 to-transparent" />
      </div>
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        className="relative flex flex-col items-center"
      >
        <div className="relative flex h-28 w-28 items-center justify-center">
          <span className="animate-pulse-ring absolute inset-0 rounded-full border-2 border-safe/60" />
          <span className="absolute inset-0 rounded-full border border-safe/30" />
          <span className="h-4 w-4 rounded-full bg-danger glow-red" />
        </div>
        <div className="mt-6"><Logo size="lg" /></div>
        <p className="mt-3 font-display text-sm tracking-[0.3em] text-safe">HIDE. HUNT. SURVIVE.</p>
      </motion.div>
      <div className="absolute bottom-16">
        <Spinner label="Initialising" />
      </div>
    </div>
  );
}
