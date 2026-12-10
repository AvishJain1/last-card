import { useSyncExternalStore } from 'react';

// A tiny router: the app only has "/" and "/room/:code", so the browser's
// history API is enough and no router library is needed.

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
window.addEventListener('popstate', notify);

export function navigate(path: string, { replace = false } = {}) {
  if (path === window.location.pathname) return;
  if (replace) window.history.replaceState(null, '', path);
  else window.history.pushState(null, '', path);
  notify();
}

export function usePath(): string {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => window.location.pathname,
  );
}

/** "/room/kxqtrm" → "KXQTRM"; null for any other path. */
export function roomCodeFromPath(path: string): string | null {
  const match = /^\/room\/([A-Za-z]{6})\/?$/.exec(path);
  return match ? match[1]!.toUpperCase() : null;
}
