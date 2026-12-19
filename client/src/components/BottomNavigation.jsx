import { NavLink } from 'react-router-dom';
import { Home, Swords, Play, Trophy, User } from 'lucide-react';

const items = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/characters', label: 'Characters', icon: Swords },
  { to: '/play', label: 'Play', icon: Play, primary: true },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/profile', label: 'Profile', icon: User },
];

export default function BottomNavigation() {
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-50 border-t border-white/5 bg-bg-2/90 backdrop-blur-xl">
      <ul className="mx-auto grid max-w-md grid-cols-5 items-end px-2 pt-2">
        {items.map(({ to, label, icon: Icon, end, primary }) => (
          <li key={to} className="flex justify-center">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                primary
                  ? `-mt-7 flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-bg transition ${
                      isActive ? 'bg-neon glow-blue' : 'bg-primary glow-blue'
                    } text-white active:scale-95`
                  : `flex flex-col items-center gap-1 py-2 text-[11px] font-medium transition ${
                      isActive ? 'text-neon' : 'text-muted'
                    }`
              }
              aria-label={label}
            >
              <Icon size={primary ? 26 : 20} strokeWidth={2.2} />
              {!primary && <span>{label}</span>}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
