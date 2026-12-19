import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Crosshair, Users, ShieldAlert, MapPin } from 'lucide-react';

const steps = [
  { icon: Crosshair, title: 'CHOOSE YOUR CHARACTER', text: 'Pick a Hider and a Seeker look. Cosmetic only, so skill decides the match.' },
  { icon: Users, title: 'JOIN A MATCH', text: 'Enter a six-character room code and gather 5 to 10 players in the lobby.' },
  { icon: MapPin, title: 'HIDE OR HUNT', text: 'Seekers track down Hiders in the real world. Hiders blend in and stay out of reach.' },
  { icon: ShieldAlert, title: 'SURVIVE THE ZONE', text: 'The safe zone shrinks every stage. Stay inside it or lose health.' },
];

export default function Onboarding() {
  const [i, setI] = useState(0);
  const navigate = useNavigate();
  const last = i === steps.length - 1;
  const step = steps[i];
  const Icon = step.icon;

  const finish = () => {
    localStorage.setItem('huntzone.onboarded', '1');
    navigate('/register');
  };

  return (
    <div className="tac-bg grid-overlay safe-top safe-bottom flex min-h-full flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 py-8">
        <div className="flex justify-end">
          <button onClick={finish} className="font-display text-sm tracking-widest text-muted hover:text-text">SKIP</button>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={i}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col items-center"
            >
              <div className="glow-blue mb-8 flex h-28 w-28 items-center justify-center rounded-3xl border border-neon/30 bg-card">
                <Icon size={48} className="text-neon" />
              </div>
              <h2 className="font-display text-2xl font-bold tracking-wide">{step.title}</h2>
              <p className="mt-3 max-w-xs text-muted">{step.text}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mb-6 flex justify-center gap-2" aria-label={`Step ${i + 1} of ${steps.length}`}>
          {steps.map((_, idx) => (
            <span key={idx} className={`h-1.5 rounded-full transition-all ${idx === i ? 'w-8 bg-neon' : 'w-1.5 bg-white/20'}`} />
          ))}
        </div>

        <button
          className="btn-primary"
          onClick={() => (last ? finish() : setI(i + 1))}
        >
          {last ? 'GET STARTED' : 'NEXT'}
        </button>
      </div>
    </div>
  );
}
