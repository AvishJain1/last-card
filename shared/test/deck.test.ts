import { describe, expect, it } from 'vitest';
import { DECK_SIZE } from '../src/constants';
import { buildDeck, shuffleInPlace } from '../src/deck';
import { nextRandom } from '../src/rng';

describe('buildDeck', () => {
  const deck = buildDeck();

  it('has 108 cards with unique ids', () => {
    expect(deck).toHaveLength(DECK_SIZE);
    expect(new Set(deck.map((c) => c.id)).size).toBe(DECK_SIZE);
  });

  it('has the standard mix of cards', () => {
    const count = (pred: (c: (typeof deck)[number]) => boolean) => deck.filter(pred).length;
    expect(count((c) => c.kind === 'number')).toBe(76);
    expect(count((c) => c.kind === 'number' && c.value === 0)).toBe(4);
    expect(count((c) => c.kind === 'skip')).toBe(8);
    expect(count((c) => c.kind === 'reverse')).toBe(8);
    expect(count((c) => c.kind === 'draw2')).toBe(8);
    expect(count((c) => c.kind === 'wild')).toBe(4);
    expect(count((c) => c.kind === 'wild4')).toBe(4);
    expect(count((c) => 'color' in c && c.color === 'red')).toBe(25);
  });
});

describe('rng + shuffle', () => {
  const shuffled = (seed: number) => {
    let state = seed;
    const random = () => {
      const r = nextRandom(state);
      state = r.state;
      return r.value;
    };
    return shuffleInPlace(buildDeck(), random).map((c) => c.id);
  };

  it('is deterministic for a seed', () => {
    expect(shuffled(123)).toEqual(shuffled(123));
    expect(shuffled(123)).not.toEqual(shuffled(124));
  });

  it('keeps every card', () => {
    expect([...shuffled(7)].sort()).toEqual(
      buildDeck()
        .map((c) => c.id)
        .sort(),
    );
  });

  it('produces values in [0, 1)', () => {
    let state = 1;
    for (let i = 0; i < 1000; i++) {
      const r = nextRandom(state);
      expect(r.value).toBeGreaterThanOrEqual(0);
      expect(r.value).toBeLessThan(1);
      state = r.state;
    }
  });
});
