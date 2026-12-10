import type { Card, Color, Direction, GameState, NumberValue } from '../src/types';

let counter = 0;
const uid = (base: string) => `${base}-t${++counter}`;

export const num = (color: Color, value: NumberValue): Card => ({
  id: uid(`${color}-${value}`),
  kind: 'number',
  color,
  value,
});
export const skip = (color: Color): Card => ({ id: uid(`${color}-skip`), kind: 'skip', color });
export const reverse = (color: Color): Card => ({
  id: uid(`${color}-reverse`),
  kind: 'reverse',
  color,
});
export const draw2 = (color: Color): Card => ({ id: uid(`${color}-draw2`), kind: 'draw2', color });
export const wild = (): Card => ({ id: uid('wild'), kind: 'wild' });
export const wild4 = (): Card => ({ id: uid('wild4'), kind: 'wild4' });

export interface StateSetup {
  hands: Card[][];
  top: Card;
  /** Cards under the top card (oldest first). */
  discardBelow?: Card[];
  /** Last element is drawn first. */
  drawPile?: Card[];
  activeColor?: Color | null;
  current?: number;
  direction?: Direction;
}

/** Builds a mid-game state directly, so each test controls exactly what is in play. */
export function makeState(setup: StateSetup): GameState {
  const top = setup.top;
  return {
    version: 0,
    rngState: 42,
    players: setup.hands.map((hand, i) => ({
      id: `p${i}`,
      hand: [...hand],
      calledLastCard: false,
    })),
    drawPile: [...(setup.drawPile ?? [])],
    discardPile: [...(setup.discardBelow ?? []), top],
    activeColor:
      setup.activeColor !== undefined ? setup.activeColor : 'color' in top ? top.color : null,
    currentIndex: setup.current ?? 0,
    direction: setup.direction ?? 1,
    turn: { hasDrawn: false, drawnCardId: null },
    lastCardVulnerable: null,
    phase: 'playing',
    winnerId: null,
  };
}

export function allCards(state: GameState): Card[] {
  return [...state.drawPile, ...state.discardPile, ...state.players.flatMap((p) => p.hand)];
}
