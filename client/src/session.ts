// The seat a player holds, saved so a page refresh can rejoin it.
//
// sessionStorage (not localStorage) on purpose: it belongs to one browser tab
// and survives a refresh, so two tabs in the same browser can be two
// different players. Storage can be blocked, so every access is guarded.

export interface SavedSession {
  code: string;
  playerId: string;
  sessionToken: string;
}

const KEY = 'last-card:session';

export function loadSession(): SavedSession | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<SavedSession>;
    if (
      typeof data.code === 'string' &&
      typeof data.playerId === 'string' &&
      typeof data.sessionToken === 'string'
    ) {
      return { code: data.code, playerId: data.playerId, sessionToken: data.sessionToken };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSession(session: SavedSession) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    // Without storage, a refresh just means joining again.
  }
}

export function clearSession() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
