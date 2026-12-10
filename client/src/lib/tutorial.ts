import { useSyncExternalStore } from 'react';

// Whether the "How to play" guide is open. It opens by itself on someone's
// first visit (remembered per browser) and from the "How to play" buttons.

const KEY = 'last-card:tutorial-seen';
const listeners = new Set<() => void>();
let open = !hasSeen();

function hasSeen(): boolean {
  try {
    return localStorage.getItem(KEY) === 'yes';
  } catch {
    return true; // storage blocked: don't nag on every visit
  }
}

function emit() {
  listeners.forEach((l) => l());
}

export function openTutorial() {
  open = true;
  emit();
}

export function closeTutorial() {
  open = false;
  try {
    localStorage.setItem(KEY, 'yes');
  } catch {
    // Not remembered; it will show again next visit.
  }
  emit();
}

/** For keyboard handlers: game shortcuts pause while the guide is open. */
export function isTutorialOpen(): boolean {
  return open;
}

export function useTutorialOpen(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => open,
  );
}
