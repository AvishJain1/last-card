import { describe, expect, it } from 'vitest';
import { applyAction, createGame } from '../src/engine';
import type { GameState } from '../src/types';
import { toClientView } from '../src/view';
import { makeState, num } from './helpers';

/** Collects every `id` that appears anywhere in a JSON value. */
function idsIn(value: unknown, found = new Set<string>()): Set<string> {
  if (Array.isArray(value)) value.forEach((v) => idsIn(v, found));
  else if (value && typeof value === 'object') {
    for (const [key, v] of Object.entries(value)) {
      if ((key === 'id' || key.endsWith('CardId') || key === 'playableCardIds') && v) {
        [v].flat().forEach((id) => typeof id === 'string' && found.add(id));
      }
      idsIn(v, found);
    }
  }
  return found;
}

describe('toClientView', () => {
  const { state } = createGame(['a', 'b', 'c'], { seed: 5 });

  it('shows your own hand and only counts for opponents', () => {
    const view = toClientView(state, 'b');
    expect(view.you.hand).toEqual(state.players[1]!.hand);
    expect(view.opponents).toEqual([
      { id: 'a', handCount: 7, calledLastCard: false },
      { id: 'c', handCount: 7, calledLastCard: false },
    ]);
    expect(view.seatOrder).toEqual(['a', 'b', 'c']);
  });

  it('never leaks other hands or the draw pile, even serialized', () => {
    const check = (s: GameState) => {
      for (const player of s.players) {
        const sent = JSON.parse(JSON.stringify(toClientView(s, player.id)));
        const visible = idsIn(sent);
        const hidden = [
          ...s.drawPile,
          ...s.players.filter((p) => p.id !== player.id).flatMap((p) => p.hand),
        ];
        for (const card of hidden) expect(visible.has(card.id)).toBe(false);
        expect(JSON.stringify(sent)).not.toContain('rngState');
      }
    };
    check(state);
    const next = applyAction(state, state.players[state.currentIndex]!.id, { type: 'draw' });
    if (next.ok) check(next.state);
  });

  it('only lists playable cards and the drawn card for the current player', () => {
    const drawn = num('red', 9);
    const s = makeState({
      hands: [[num('blue', 1)], [num('red', 1)]],
      top: num('red', 5),
      drawPile: [drawn],
    });
    const afterDraw = applyAction(s, 'p0', { type: 'draw' });
    if (!afterDraw.ok) throw new Error(afterDraw.error);
    const mine = toClientView(afterDraw.state, 'p0');
    const theirs = toClientView(afterDraw.state, 'p1');
    expect(mine.you.playableCardIds).toEqual([drawn.id]);
    expect(mine.turn).toEqual({ hasDrawn: true, drawnCardId: drawn.id });
    expect(theirs.you.playableCardIds).toEqual([]);
    expect(theirs.turn).toEqual({ hasDrawn: true, drawnCardId: null });
  });

  it('throws for someone not in the game', () => {
    expect(() => toClientView(state, 'zzz')).toThrow();
  });
});
