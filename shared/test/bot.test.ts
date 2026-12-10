import { describe, expect, it } from 'vitest';
import { chooseBotAction } from '../src/bot';
import { DECK_SIZE } from '../src/constants';
import { applyAction, createGame } from '../src/engine';
import type { ClientGameView, GameState } from '../src/types';
import { toClientView } from '../src/view';
import { allCards, draw2, makeState, num, skip, wild, wild4 } from './helpers';

const never = () => 0.99; // random() that never triggers a chance-based catch
const always = () => 0;

function viewFor(state: GameState, seat = 0): ClientGameView {
  return toClientView(state, state.players[seat]!.id);
}

describe('chooseBotAction', () => {
  it('waits when it is not its turn', () => {
    const state = makeState({
      hands: [[num('red', 1)], [num('red', 2)]],
      top: num('red', 5),
      current: 1,
    });
    expect(chooseBotAction(viewFor(state), never)).toBeNull();
  });

  it('plays a legal card, keeping Wilds for later', () => {
    const red = num('red', 3);
    const w = wild();
    const state = makeState({
      hands: [[w, red, num('blue', 1)], [num('green', 2)]],
      top: num('red', 5),
    });
    expect(chooseBotAction(viewFor(state), never)).toEqual({ type: 'play', cardId: red.id });
  });

  it('prefers the color it holds most of, then high numbers', () => {
    const red9 = num('red', 9);
    const blue5 = num('blue', 5);
    const state = makeState({
      hands: [
        [red9, blue5, num('blue', 2), num('blue', 7)],
        [num('green', 2), num('green', 3), num('green', 4)],
      ],
      top: num('red', 5),
    });
    // blue 5 matches by number and keeps the bot in blue, its strongest color.
    expect(chooseBotAction(viewFor(state), never)).toMatchObject({ cardId: blue5.id });
  });

  it('attacks with Draw Two when the next player is about to win', () => {
    const d2 = draw2('red');
    const state = makeState({
      hands: [[num('red', 9), d2, num('blue', 1)], [num('green', 2)]],
      top: num('red', 5),
    });
    expect(chooseBotAction(viewFor(state), never)).toMatchObject({ cardId: d2.id });
  });

  it('picks its strongest color for a Wild', () => {
    const w = wild();
    const state = makeState({
      hands: [[w, num('green', 1), num('green', 2), num('blue', 3)], [num('red', 2)]],
      top: num('red', 5),
    });
    expect(chooseBotAction(viewFor(state), never)).toEqual({
      type: 'play',
      cardId: w.id,
      chosenColor: 'green',
    });
  });

  it('plays Wild Draw Four only as a last resort', () => {
    const w4 = wild4();
    const w = wild();
    const state = makeState({
      hands: [[w4, w, num('blue', 1)], [num('red', 2)]],
      top: num('red', 5),
    });
    expect(chooseBotAction(viewFor(state), never)).toMatchObject({ cardId: w.id });
  });

  it('draws when nothing is playable, and passes if the piles are empty', () => {
    const state = makeState({ hands: [[num('blue', 1)], [num('red', 2)]], top: num('red', 5) });
    expect(chooseBotAction(viewFor(state), never)).toEqual({ type: 'draw' });
    const afterDraw = applyAction(state, 'p0', { type: 'draw' });
    if (!afterDraw.ok) throw new Error(afterDraw.error);
    expect(chooseBotAction(viewFor(afterDraw.state), never)).toEqual({ type: 'pass' });
  });

  it('calls "Last Card!" with its second-to-last card', () => {
    const red = num('red', 3);
    const state = makeState({
      hands: [[red, num('blue', 1)], [num('green', 2)]],
      top: num('red', 5),
    });
    expect(chooseBotAction(viewFor(state), never)).toMatchObject({
      cardId: red.id,
      callLastCard: true,
    });
  });

  it('catches an opponent who forgot to call, depending on chance', () => {
    const state = {
      ...makeState({ hands: [[num('blue', 1)], [skip('red')]], top: num('red', 5), current: 1 }),
      lastCardVulnerable: 'p1',
    };
    expect(chooseBotAction(viewFor(state), always)).toEqual({ type: 'catch', targetId: 'p1' });
    expect(chooseBotAction(viewFor(state), never)).toBeNull();
  });

  it('calls late if the player it stands in for forgot', () => {
    const state = {
      ...makeState({
        hands: [[num('blue', 1)], [num('red', 2), num('red', 3)]],
        top: num('red', 5),
        current: 1,
      }),
      lastCardVulnerable: 'p0',
    };
    expect(chooseBotAction(viewFor(state), never)).toEqual({ type: 'callLastCard' });
  });
});

describe('bot-only games', () => {
  it('always reach a winner with legal moves only', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const ids = Array.from({ length: 2 + (seed % 5) }, (_, i) => `bot${i}`);
      let { state } = createGame(ids, { seed });
      let rand = seed;
      const random = () => (rand = (Math.imul(rand, 1103515245) + 12345) >>> 0) / 2 ** 32;

      let steps = 0;
      while (state.phase === 'playing' && steps++ < 5000) {
        // Every bot may react (catch); then the current bot moves.
        let acted = false;
        for (const id of ids) {
          const action = chooseBotAction(toClientView(state, id), random);
          if (!action) continue;
          const result = applyAction(state, id, action);
          if (!result.ok) throw new Error(`seed ${seed}: ${id} ${action.type} → ${result.error}`);
          state = result.state;
          acted = true;
          break;
        }
        expect(acted).toBe(true);
      }
      expect(state.phase).toBe('finished');
      expect(allCards(state)).toHaveLength(DECK_SIZE);
    }
  });
});
