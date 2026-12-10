import { COLORS, GAME_NAME, MAX_PLAYERS, MIN_PLAYERS } from '@last-card/shared';

const swatch: Record<(typeof COLORS)[number], string> = {
  red: 'bg-red-500',
  yellow: 'bg-yellow-400',
  green: 'bg-green-500',
  blue: 'bg-blue-500',
};

// Placeholder screen for M0; the real Home / Lobby / Game pages arrive in M4.
export function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-900 p-4 text-slate-100">
      <h1 className="text-4xl font-bold tracking-tight">{GAME_NAME}</h1>
      <div className="flex gap-2" aria-hidden="true">
        {COLORS.map((color) => (
          <div key={color} className={`h-16 w-11 rounded-md shadow ${swatch[color]}`} />
        ))}
      </div>
      <p className="text-slate-400">
        {MIN_PLAYERS}–{MAX_PLAYERS} players · coming soon
      </p>
    </main>
  );
}
