import { actions, useGame } from '../store/gameStore';

export function ErrorBanner() {
  const error = useGame((s) => s.error);
  if (!error) return null;
  return (
    <div
      role="alert"
      className="fixed inset-x-4 top-4 z-50 mx-auto flex max-w-md items-start gap-3 rounded-xl bg-red-900/95 px-4 py-3 text-red-50 shadow-xl"
    >
      <p className="flex-1 text-sm">{error}</p>
      <button
        type="button"
        onClick={actions.clearError}
        className="text-red-200 hover:text-white"
        aria-label="Dismiss"
      >
        ✕
      </button>
    </div>
  );
}

export function ConnectionBadge() {
  const connected = useGame((s) => s.connected);
  const inRoom = useGame((s) => s.room !== null);
  if (connected) return null;
  return (
    <div
      role="status"
      className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 rounded-full bg-slate-700 px-4 py-1.5 text-sm text-slate-200 shadow"
    >
      {inRoom ? 'Connection lost. Reconnecting…' : 'Connecting to server…'}
    </div>
  );
}
