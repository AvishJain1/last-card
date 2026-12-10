import { COLORS } from './constants';
import type { Card, Color, Direction, GameState, WildCard } from './types';

export function isWild(card: Card): card is WildCard {
  return card.kind === 'wild' || card.kind === 'wild4';
}

export function isColor(value: unknown): value is Color {
  return typeof value === 'string' && (COLORS as readonly string[]).includes(value);
}

/**
 * Can `card` be played on `top`? A card matches the active color, or the top
 * card's symbol/number. Wilds always match. Wild Draw Four has an extra hand
 * check, see canPlayWildFour.
 */
export function isPlayable(card: Card, top: Card, activeColor: Color | null): boolean {
  if (isWild(card) || activeColor === null) return true;
  if (card.color === activeColor) return true;
  if (card.kind === 'number') return top.kind === 'number' && top.value === card.value;
  return card.kind === top.kind;
}

/** Wild Draw Four is only legal when the player holds no card of the active color. */
export function canPlayWildFour(hand: readonly Card[], activeColor: Color | null): boolean {
  if (activeColor === null) return true;
  return !hand.some((c) => !isWild(c) && c.color === activeColor);
}

/** The seat `steps` places away in the given direction, wrapping around the table. */
export function nextIndex(current: number, direction: Direction, playerCount: number, steps = 1) {
  return (((current + direction * steps) % playerCount) + playerCount) % playerCount;
}

export function topCard(state: Pick<GameState, 'discardPile'>): Card {
  const top = state.discardPile.at(-1);
  if (!top) throw new Error('Discard pile is empty');
  return top;
}

/**
 * Ids of the cards the player in `seat` may legally play right now.
 * Empty when it is not their turn or the game is over. After drawing, only
 * the drawn card can be played.
 */
export function playableCardIds(state: GameState, seat: number): string[] {
  if (state.phase !== 'playing' || state.currentIndex !== seat) return [];
  const player = state.players[seat];
  if (!player) return [];
  const top = topCard(state);
  const candidates = state.turn.hasDrawn
    ? player.hand.filter((c) => c.id === state.turn.drawnCardId)
    : player.hand;
  return candidates
    .filter((c) => isPlayable(c, top, state.activeColor))
    .filter((c) => c.kind !== 'wild4' || canPlayWildFour(player.hand, state.activeColor))
    .map((c) => c.id);
}
