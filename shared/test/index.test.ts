import { describe, expect, it } from 'vitest';
import { COLORS, GAME_NAME, MAX_PLAYERS, MIN_PLAYERS } from '../src/index';

describe('shared package', () => {
  it('exposes the game constants', () => {
    expect(GAME_NAME).toBe('Last Card');
    expect(COLORS).toHaveLength(4);
    expect(MIN_PLAYERS).toBeLessThan(MAX_PLAYERS);
  });
});
