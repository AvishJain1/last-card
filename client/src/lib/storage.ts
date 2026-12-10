// Remembers the player's name between visits. Storage can be blocked
// (private mode, strict settings), so every access is guarded.
const NAME_KEY = 'last-card:name';

export function loadName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveName(name: string) {
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {
    // Not important: the player just types their name again next time.
  }
}
