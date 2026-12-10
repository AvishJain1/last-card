import { describe, expect, it } from 'vitest';
import { canPlayWildFour, isPlayable, nextIndex, playableCardIds } from '../src/rules';
import { draw2, makeState, num, skip, wild, wild4 } from './helpers';

describe('isPlayable', () => {
  const top = num('red', 5);

  it('matches on color', () => expect(isPlayable(num('red', 9), top, 'red')).toBe(true));
  it('matches on number', () => expect(isPlayable(num('blue', 5), top, 'red')).toBe(true));
  it('rejects a different color and number', () => {
    expect(isPlayable(num('blue', 4), top, 'red')).toBe(false);
  });
  it('matches action symbols across colors', () => {
    expect(isPlayable(skip('blue'), skip('red'), 'red')).toBe(true);
    expect(isPlayable(draw2('blue'), skip('red'), 'red')).toBe(false);
  });
  it('always allows wilds', () => {
    expect(isPlayable(wild(), top, 'red')).toBe(true);
    expect(isPlayable(wild4(), top, 'red')).toBe(true);
  });
  it('uses the chosen color after a wild', () => {
    expect(isPlayable(num('green', 1), wild(), 'green')).toBe(true);
    expect(isPlayable(num('red', 1), wild(), 'green')).toBe(false);
  });
  it('allows anything when no color is set (game opened on a Wild)', () => {
    expect(isPlayable(num('blue', 4), wild(), null)).toBe(true);
  });
});

describe('canPlayWildFour', () => {
  it('is allowed with no card of the active color', () => {
    expect(canPlayWildFour([num('blue', 1), wild4()], 'red')).toBe(true);
  });
  it('is not allowed while holding the active color', () => {
    expect(canPlayWildFour([num('red', 1), wild4()], 'red')).toBe(false);
  });
  it('ignores other wilds in hand', () => {
    expect(canPlayWildFour([wild(), wild4()], 'red')).toBe(true);
  });
});

describe('nextIndex', () => {
  it('wraps around in both directions', () => {
    expect(nextIndex(3, 1, 4)).toBe(0);
    expect(nextIndex(0, -1, 4)).toBe(3);
    expect(nextIndex(2, 1, 4, 2)).toBe(0);
    expect(nextIndex(1, -1, 4, 2)).toBe(3);
  });
});

describe('playableCardIds', () => {
  it('lists legal cards for the current player only', () => {
    const red = num('red', 2);
    const blue = num('blue', 7);
    const w4 = wild4();
    const state = makeState({ hands: [[red, blue, w4], [num('red', 1)]], top: num('red', 5) });
    // Wild Draw Four is excluded because the player holds a red card.
    expect(playableCardIds(state, 0)).toEqual([red.id]);
    expect(playableCardIds(state, 1)).toEqual([]);
  });
});
