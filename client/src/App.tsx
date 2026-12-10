import { useEffect } from 'react';
import { ConnectionBadge, ErrorBanner } from './components/ErrorBanner';
import { roomCodeFromPath, usePath } from './lib/router';
import { GamePage } from './pages/GamePage';
import { HomePage } from './pages/HomePage';
import { JoinPrompt } from './pages/JoinPrompt';
import { LobbyPage } from './pages/LobbyPage';
import { loadSession } from './session';
import { actions, useGame } from './store/gameStore';

export function App() {
  const path = usePath();
  const room = useGame((s) => s.room);
  const game = useGame((s) => s.game);
  const connected = useGame((s) => s.connected);
  const rejoining = useGame((s) => s.rejoining);
  const code = roomCodeFromPath(path);
  const hasSavedSeat = code !== null && loadSession()?.code === code;
  const seated = room !== null && room.code === code;

  // Opening (or refreshing) a room URL this tab has a seat in: take the seat back.
  useEffect(() => {
    if (connected && hasSavedSeat && !seated) void actions.rejoin();
  }, [connected, hasSavedSeat, seated]);

  let page;
  if (!code) page = <HomePage />;
  else if (!seated && (rejoining || hasSavedSeat)) page = <Reconnecting code={code} />;
  else if (!seated) page = <JoinPrompt code={code} />;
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

function Reconnecting({ code }: { code: string }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-2 px-4 text-center">
      <p className="text-lg font-semibold">Getting your seat back…</p>
      <p className="text-slate-400">
        Room <span className="font-mono text-amber-400">{code}</span>
      </p>
    </main>
  );
}
