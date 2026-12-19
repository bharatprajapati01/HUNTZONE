import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import AppShell from './components/AppShell';
import Splash from './pages/Splash';
import Onboarding from './pages/Onboarding';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Characters from './pages/Characters';
import Leaderboard from './pages/Leaderboard';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import MatchResults from './pages/MatchResults';
import Play from './pages/Play';
import CreateGame from './pages/CreateGame';
import JoinGame from './pages/JoinGame';
import Lobby from './pages/Lobby';
import AreaSelect from './pages/AreaSelect';
import Game from './pages/Game';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Splash />} />
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<ProtectedRoute />}>
        {/* Full-screen map screens: no bottom navigation. */}
        <Route path="/lobby/:code/area" element={<AreaSelect />} />
        <Route path="/game/:code" element={<Game />} />
        <Route path="/results/:id" element={<MatchResults />} />
        <Route path="/settings" element={<Settings />} />
        <Route element={<AppShell />}>
          <Route path="/home" element={<Dashboard />} />
          <Route path="/characters" element={<Characters />} />
          <Route path="/play" element={<Play />} />
          <Route path="/play/create" element={<CreateGame />} />
          <Route path="/play/join" element={<JoinGame />} />
          <Route path="/lobby/:code" element={<Lobby />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
