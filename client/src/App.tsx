import { ConnectionBadge, ErrorBanner } from './components/ErrorBanner';
import { roomCodeFromPath, usePath } from './lib/router';
import { GamePage } from './pages/GamePage';
import { HomePage } from './pages/HomePage';
import { JoinPrompt } from './pages/JoinPrompt';
import { LobbyPage } from './pages/LobbyPage';
import { useGame } from './store/gameStore';

export function App() {
  const path = usePath();
  const room = useGame((s) => s.room);
  const game = useGame((s) => s.game);
  const code = roomCodeFromPath(path);

  let page;
  if (!code) page = <HomePage />;
  else if (!room || room.code !== code) page = <JoinPrompt code={code} />;
  else if (room.status === 'lobby' || !game) page = <LobbyPage room={room} />;
  else page = <GamePage room={room} game={game} />;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <ErrorBanner />
      <ConnectionBadge />
      {page}
    </div>
  );
}
