import { Outlet } from 'react-router-dom';
import BottomNavigation from './BottomNavigation';

export default function AppShell() {
  return (
    <div className="tac-bg mx-auto flex min-h-full max-w-md flex-col">
      <main className="flex-1 pb-28">
        <Outlet />
      </main>
      <BottomNavigation />
    </div>
  );
}
