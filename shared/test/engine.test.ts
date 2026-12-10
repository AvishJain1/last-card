import { describe, expect, it } from 'vitest';
import { DECK_SIZE, HAND_SIZE } from '../src/constants';
import { buildDeck } from '../src/deck';
import { applyAction, createGame } from '../src/engine';
import type { Action, Card, GameState } from '../src/types';
import { allCards, draw2, makeState, num, reverse, skip, wild, wild4 } from './helpers';

/** Applies an action that must succeed and returns the new state and events. */
function act(state: GameState, playerId: string, action: Action) {
  const result = applyAction(state, playerId, action);
  if (!result.ok)
    throw new Error(`Expected ${action.type} by ${playerId} to work: ${result.error}`);
  return result;
}

function rejects(state: GameState, playerId: string, action: Action) {
  const result = applyAction(state, playerId, action);
  if (result.ok) throw new Error(`Expected ${action.type} by ${playerId} to be rejected`);
  return result.error;
}

const hand = (state: GameState, seat: number) => state.players[seat]!.hand;

describe('createGame', () => {
  it('deals 7 cards each and flips one card', () => {
    const { state, events } = createGame(['a', 'b', 'c'], { seed: 1 });
    for (const p of state.players) expect(p.hand).toHaveLength(HAND_SIZE);
    expect(state.discardPile).toHaveLength(1);
    expect(allCards(state)).toHaveLength(DECK_SIZE);
    expect(events[0]).toMatchObject({ type: 'gameStarted' });
  });

  it('is reproducible from a seed', () => {
    expect(createGame(['a', 'b'], { seed: 99 }).state).toEqual(
      createGame(['a', 'b'], { seed: 99 }).state,
    );
  });

  it('rejects bad player counts and duplicate ids', () => {
    expect(() => createGame(['a'])).toThrow();
    expect(() => createGame(['a', 'b', 'c', 'd', 'e', 'f', 'g'])).toThrow();
    expect(() => createGame(['a', 'a'])).toThrow();
  });

  /** A deck where `players` hands get filler cards, then `flips` are turned over in order. */
  function deckStartingWith(players: number, ...flips: Card[]): Card[] {
    const filler = buildDeck().filter((c) => c.kind === 'number');
    const dealt = filler.slice(0, HAND_SIZE * players);
    const rest = filler.slice(HAND_SIZE * players, HAND_SIZE * players + 10);
    return [...rest, ...flips.reverse(), ...dealt];
  }

  it('never starts on a Wild Draw Four', () => {
    const { state } = createGame(['a', 'b'], { deck: deckStartingWith(2, wild4(), num('red', 3)) });
    expect(state.discardPile.at(-1)).toMatchObject({ kind: 'number', color: 'red' });
    expect(allCards(state).some((c) => c.kind === 'wild4')).toBe(true);
  });

  it('a starting Skip skips the first player', () => {
    const { state } = createGame(['a', 'b', 'c'], { deck: deckStartingWith(3, skip('red')) });
    expect(state.currentIndex).toBe(1);
  });

  it('a starting Reverse lets the dealer (last seat) go first, counter-clockwise', () => {
    const { state } = createGame(['a', 'b', 'c'], { deck: deckStartingWith(3, reverse('red')) });
    expect(state.direction).toBe(-1);
    expect(state.currentIndex).toBe(2);
  });

  it('a starting Draw Two makes the first player draw 2 and skip', () => {
    const { state } = createGame(['a', 'b'], { deck: deckStartingWith(2, draw2('red')) });
    expect(hand(state, 0)).toHaveLength(HAND_SIZE + 2);
    expect(state.currentIndex).toBe(1);
  });

  it('a starting Wild leaves the color open for the first player', () => {
    const { state } = createGame(['a', 'b'], { deck: deckStartingWith(2, wild()) });
    expect(state.activeColor).toBeNull();
    expect(state.currentIndex).toBe(0);
  });
});

describe('playing cards', () => {
  it('moves the card to the discard pile and passes the turn', () => {
    const card = num('red', 7);
    const state = makeState({
      hands: [[card, num('blue', 1)], [num('green', 2)]],
      top: num('red', 5),
    });
    const { state: next, events } = act(state, 'p0', { type: 'play', cardId: card.id });
    expect(next.discardPile.at(-1)).toBe(card);
    expect(hand(next, 0)).toHaveLength(1);
    expect(next.currentIndex).toBe(1);
    expect(next.version).toBe(1);
    expect(events[0]).toMatchObject({ type: 'played', playerId: 'p0' });
  });

  it('never mutates the input state', () => {
    const card = num('red', 7);
    const state = makeState({
      hands: [[card, num('blue', 1)], [num('green', 2)]],
      top: num('red', 5),
    });
    const snapshot = structuredClone(state);
    act(state, 'p0', { type: 'play', cardId: card.id });
    expect(state).toEqual(snapshot);
  });

  it('rejects illegal moves', () => {
    const blue = num('blue', 4);
    const state = makeState({
      hands: [[blue, num('red', 1)], [num('red', 2)]],
      top: num('red', 5),
    });
    expect(rejects(state, 'p1', { type: 'play', cardId: hand(state, 1)[0]!.id })).toBe(
      'NOT_YOUR_TURN',
    );
    expect(rejects(state, 'p0', { type: 'play', cardId: 'nope' })).toBe('CARD_NOT_IN_HAND');
    expect(rejects(state, 'p0', { type: 'play', cardId: blue.id })).toBe('ILLEGAL_CARD');
    expect(rejects(state, 'ghost', { type: 'draw' })).toBe('NOT_IN_GAME');
  });

  it('Skip skips the next player', () => {
    const s = skip('red');
    const state = makeState({
      hands: [[s, num('red', 1)], [num('red', 2)], [num('red', 3)]],
      top: num('red', 5),
    });
    const { state: next } = act(state, 'p0', { type: 'play', cardId: s.id });
    expect(next.currentIndex).toBe(2);
  });

  it('Reverse flips direction', () => {
    const r = reverse('red');
    const state = makeState({
      hands: [[num('red', 1)], [r, num('red', 2)], [num('red', 3)]],
      top: num('red', 5),
      current: 1,
    });
    const { state: next } = act(state, 'p1', { type: 'play', cardId: r.id });
    expect(next.direction).toBe(-1);
    expect(next.currentIndex).toBe(0);
  });

  it('Reverse acts like Skip with two players', () => {
    const r = reverse('red');
    const state = makeState({ hands: [[r, num('red', 1)], [num('red', 2)]], top: num('red', 5) });
    const { state: next } = act(state, 'p0', { type: 'play', cardId: r.id });
    expect(next.currentIndex).toBe(0);
  });

  it('Draw Two makes the next player draw 2 and lose their turn', () => {
    const d = draw2('red');
    const state = makeState({
      hands: [[d, num('red', 1)], [num('blue', 2)], [num('green', 3)]],
      top: num('red', 5),
      drawPile: [num('yellow', 1), num('yellow', 2), num('yellow', 3)],
    });
    const { state: next } = act(state, 'p0', { type: 'play', cardId: d.id });
    expect(hand(next, 1)).toHaveLength(3);
    expect(next.currentIndex).toBe(2);
  });

  it('Wild requires a color and sets it', () => {
    const w = wild();
    const state = makeState({ hands: [[w, num('red', 1)], [num('blue', 2)]], top: num('red', 5) });
    expect(rejects(state, 'p0', { type: 'play', cardId: w.id })).toBe('COLOR_REQUIRED');
    const { state: next, events } = act(state, 'p0', {
      type: 'play',
      cardId: w.id,
      chosenColor: 'blue',
    });
    expect(next.activeColor).toBe('blue');
    expect(events[0]).toMatchObject({ type: 'played', chosenColor: 'blue' });
  });

  it('Wild Draw Four is only legal without a card of the active color', () => {
    const w4 = wild4();
    const blocked = makeState({
      hands: [[w4, num('red', 1)], [num('blue', 2)]],
      top: num('red', 5),
    });
    expect(rejects(blocked, 'p0', { type: 'play', cardId: w4.id, chosenColor: 'green' })).toBe(
      'WILD_FOUR_NOT_ALLOWED',
    );

    const allowed = makeState({
      hands: [[w4, num('blue', 1)], [num('blue', 2)], [num('green', 3)]],
      top: num('red', 5),
      drawPile: [num('yellow', 1), num('yellow', 2), num('yellow', 3), num('yellow', 4)],
    });
    const { state: next } = act(allowed, 'p0', {
      type: 'play',
      cardId: w4.id,
      chosenColor: 'green',
    });
    expect(next.activeColor).toBe('green');
    expect(hand(next, 1)).toHaveLength(5);
    expect(next.currentIndex).toBe(2);
  });

  it('playing your last card wins and ends the game', () => {
    const last = num('red', 1);
    const state = makeState({ hands: [[last], [num('blue', 2)]], top: num('red', 5) });
    const { state: next, events } = act(state, 'p0', { type: 'play', cardId: last.id });
    expect(next.phase).toBe('finished');
    expect(next.winnerId).toBe('p0');
    expect(events.at(-1)).toEqual({ type: 'gameOver', winnerId: 'p0' });
    expect(rejects(next, 'p1', { type: 'draw' })).toBe('GAME_OVER');
  });
});

describe('drawing', () => {
  it('a playable drawn card may be played, but no other card', () => {
    const drawn = num('red', 9);
    const other = num('red', 1);
    const state = makeState({
      hands: [[other, num('blue', 3)], [num('blue', 2)]],
      top: num('red', 5),
      drawPile: [drawn],
    });
    const { state: afterDraw } = act(state, 'p0', { type: 'draw' });
    expect(afterDraw.currentIndex).toBe(0);
    expect(afterDraw.turn).toEqual({ hasDrawn: true, drawnCardId: drawn.id });
    expect(rejects(afterDraw, 'p0', { type: 'draw' })).toBe('ALREADY_DRAWN');
    expect(rejects(afterDraw, 'p0', { type: 'play', cardId: other.id })).toBe(
      'MUST_PLAY_DRAWN_CARD',
    );
    const { state: afterPlay } = act(afterDraw, 'p0', { type: 'play', cardId: drawn.id });
    expect(afterPlay.currentIndex).toBe(1);
  });

  it('a playable drawn card can be kept by passing', () => {
    const state = makeState({
      hands: [[num('blue', 3)], [num('blue', 2)]],
      top: num('red', 5),
      drawPile: [num('red', 9)],
    });
    expect(rejects(state, 'p0', { type: 'pass' })).toBe('MUST_DRAW_FIRST');
    const { state: afterDraw } = act(state, 'p0', { type: 'draw' });
    const { state: afterPass } = act(afterDraw, 'p0', { type: 'pass' });
    expect(hand(afterPass, 0)).toHaveLength(2);
    expect(afterPass.currentIndex).toBe(1);
    expect(afterPass.turn.hasDrawn).toBe(false);
  });

  it('an unplayable drawn card ends the turn', () => {
    const state = makeState({
      hands: [[num('blue', 3)], [num('blue', 2)]],
      top: num('red', 5),
      drawPile: [num('green', 1)],
    });
    const { state: next, events } = act(state, 'p0', { type: 'draw' });
    expect(next.currentIndex).toBe(1);
    expect(events).toEqual([{ type: 'drew', playerId: 'p0', count: 1 }]);
  });

  it('reshuffles the discard pile (except the top card) when the deck runs out', () => {
    const top = num('red', 5);
    const below = [num('green', 1), num('green', 2), num('green', 3)];
    const state = makeState({
      hands: [[num('blue', 3)], [num('blue', 2)]],
      top,
      discardBelow: below,
      drawPile: [],
    });
    const { state: next, events } = act(state, 'p0', { type: 'draw' });
    expect(events[0]).toEqual({ type: 'reshuffled' });
    expect(next.discardPile).toEqual([top]);
    expect(next.drawPile).toHaveLength(2);
    expect(hand(next, 0)).toHaveLength(2);
  });

  it('with both piles empty, drawing gives nothing and the player must pass', () => {
    const state = makeState({ hands: [[num('blue', 3)], [num('blue', 2)]], top: num('red', 5) });
    const { state: afterDraw } = act(state, 'p0', { type: 'draw' });
    expect(hand(afterDraw, 0)).toHaveLength(1);
    expect(afterDraw.turn).toEqual({ hasDrawn: true, drawnCardId: null });
    const { state: afterPass } = act(afterDraw, 'p0', { type: 'pass' });
    expect(afterPass.currentIndex).toBe(1);
  });
});

describe('"Last Card!" call and catch', () => {
  const setup = () => {
    const play = num('red', 7);
    const state = makeState({
      hands: [[play, num('blue', 1)], [num('green', 2), num('green', 3)], [num('yellow', 4)]],
      top: num('red', 5),
      drawPile: [num('yellow', 1), num('yellow', 2), num('yellow', 3)],
    });
    return { state, play };
  };

  it('calling with the play makes you safe', () => {
    const { state, play } = setup();
    const { state: next, events } = act(state, 'p0', {
      type: 'play',
      cardId: play.id,
      callLastCard: true,
    });
    expect(next.lastCardVulnerable).toBeNull();
    expect(next.players[0]!.calledLastCard).toBe(true);
    expect(events).toContainEqual({ type: 'lastCardCalled', playerId: 'p0' });
    expect(rejects(next, 'p2', { type: 'catch', targetId: 'p0' })).toBe('INVALID_CATCH');
  });

  it('calling before playing your second-to-last card also works', () => {
    const { state, play } = setup();
    const { state: called } = act(state, 'p0', { type: 'callLastCard' });
    const { state: next } = act(called, 'p0', { type: 'play', cardId: play.id });
    expect(next.lastCardVulnerable).toBeNull();
  });

  it('forgetting to call can be caught: you draw 2', () => {
    const { state, play } = setup();
    const { state: next } = act(state, 'p0', { type: 'play', cardId: play.id });
    expect(next.lastCardVulnerable).toBe('p0');
    // Anyone else may catch, even when it is not their turn.
    const { state: caught, events } = act(next, 'p2', { type: 'catch', targetId: 'p0' });
    expect(hand(caught, 0)).toHaveLength(3);
    expect(caught.lastCardVulnerable).toBeNull();
    expect(events[0]).toEqual({ type: 'caught', playerId: 'p0', byId: 'p2' });
  });

  it('a late call before anyone catches you is fine', () => {
    const { state, play } = setup();
    const { state: next } = act(state, 'p0', { type: 'play', cardId: play.id });
    const { state: safe } = act(next, 'p0', { type: 'callLastCard' });
    expect(safe.lastCardVulnerable).toBeNull();
    expect(rejects(safe, 'p1', { type: 'catch', targetId: 'p0' })).toBe('INVALID_CATCH');
  });

  it('the catch window closes when the next player acts', () => {
    const { state, play } = setup();
    const { state: next } = act(state, 'p0', { type: 'play', cardId: play.id });
    const { state: moved } = act(next, 'p1', { type: 'draw' });
    expect(moved.lastCardVulnerable).toBeNull();
    expect(rejects(moved, 'p2', { type: 'catch', targetId: 'p0' })).toBe('INVALID_CATCH');
  });

  it('you cannot catch yourself, or call at the wrong time', () => {
    const { state, play } = setup();
    const { state: next } = act(state, 'p0', { type: 'play', cardId: play.id });
    expect(rejects(next, 'p0', { type: 'catch', targetId: 'p0' })).toBe('INVALID_CATCH');
    expect(rejects(next, 'p2', { type: 'callLastCard' })).toBe('CANNOT_CALL');
  });

  it('drawing cards clears a previous call', () => {
    const { state } = setup();
    const { state: called } = act(state, 'p0', { type: 'callLastCard' });
    const { state: drew } = act(called, 'p0', { type: 'draw' });
    expect(drew.players[0]!.calledLastCard).toBe(false);
  });
});

describe('random games (invariants)', () => {
  /** Plays a whole game with random legal moves, checking invariants after every step. */
  function playRandomGame(seed: number, playerCount: number) {
    const ids = Array.from({ length: playerCount }, (_, i) => `p${i}`);
    let { state } = createGame(ids, { seed });
    let rand = seed;
    const pick = (n: number) => {
      rand = (Math.imul(rand, 1103515245) + 12345) >>> 0;
      return rand % n;
    };
    const colors = ['red', 'yellow', 'green', 'blue'] as const;

    for (let step = 0; step < 3000 && state.phase === 'playing'; step++) {
      // Sometimes someone tries to catch whoever is vulnerable.
      if (state.lastCardVulnerable && pick(2) === 0) {
        const catcher = ids.find((id) => id !== state.lastCardVulnerable)!;
        state = act(state, catcher, { type: 'catch', targetId: state.lastCardVulnerable }).state;
        continue;
      }
      const seat = state.currentIndex;
      const me = ids[seat]!;
      const player = state.players[seat]!;
      const playable = player.hand.filter((c) => {
        if (state.turn.hasDrawn && c.id !== state.turn.drawnCardId) return false;
        return applyAction(state, me, {
          type: 'play',
          cardId: c.id,
          chosenColor: 'red',
        }).ok;
      });

      let action: Action;
      if (playable.length > 0) {
        const card = playable[pick(playable.length)]!;
        action = {
          type: 'play',
          cardId: card.id,
          chosenColor: colors[pick(4)],
          callLastCard: pick(3) !== 0,
        };
      } else if (!state.turn.hasDrawn) {
        action = { type: 'draw' };
      } else {
        action = { type: 'pass' };
      }
      state = act(state, me, action).state;

      const cards = allCards(state);
      expect(cards).toHaveLength(DECK_SIZE);
      expect(new Set(cards.map((c) => c.id)).size).toBe(DECK_SIZE);
      expect(state.currentIndex).toBeGreaterThanOrEqual(0);
      expect(state.currentIndex).toBeLessThan(playerCount);
    }
    return state;
  }

  it('keeps all 108 cards and finishes, across many seeds and table sizes', () => {
    let finished = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const state = playRandomGame(seed, 2 + (seed % 5));
      if (state.phase === 'finished') finished++;
    }
    // A random player can in theory loop forever; nearly every game should still end.
    expect(finished).toBeGreaterThanOrEqual(55);
  });
});
