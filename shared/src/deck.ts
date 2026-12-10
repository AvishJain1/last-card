import { COLORS } from './constants';
import type { Card, NumberValue } from './types';

const ONE_TO_NINE: NumberValue[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * The standard 108-card deck, unshuffled. Ids are stable and readable,
 * e.g. "red-0", "blue-7-2", "green-skip-1", "wild-3", "wild4-4".
 */
export function buildDeck(): Card[] {
  const cards: Card[] = [];
  for (const color of COLORS) {
    cards.push({ id: `${color}-0`, kind: 'number', color, value: 0 });
    for (const copy of [1, 2]) {
      for (const value of ONE_TO_NINE) {
        cards.push({ id: `${color}-${value}-${copy}`, kind: 'number', color, value });
      }
      for (const kind of ['skip', 'reverse', 'draw2'] as const) {
        cards.push({ id: `${color}-${kind}-${copy}`, kind, color });
      }
    }
  }
  for (let copy = 1; copy <= 4; copy++) {
    cards.push({ id: `wild-${copy}`, kind: 'wild' });
    cards.push({ id: `wild4-${copy}`, kind: 'wild4' });
  }
  return cards;
}

/** Fisher–Yates shuffle in place, using the given random source in [0, 1). */
export function shuffleInPlace<T>(items: T[], random: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j] as T, items[i] as T];
  }
  return items;
}
