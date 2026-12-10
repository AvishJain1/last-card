import type { Card, Color, GameEvent, PublicPlayer } from '@last-card/shared';

/** The signature palette: each card color is a light → main → deep gradient plus a glow. */
export const palette: Record<Color, { light: string; main: string; deep: string; label: string }> =
  {
    red: { light: '#ff9a8b', main: '#ff3d5e', deep: '#a50e3a', label: 'Ember red' },
    yellow: { light: '#fff38a', main: '#ffc61f', deep: '#f07c00', label: 'Sunburst yellow' },
    green: { light: '#8dffcf', main: '#16cf8e', deep: '#04704f', label: 'Jade green' },
    blue: { light: '#8ae6ff', main: '#2f8cff', deep: '#2337c4', label: 'Lagoon blue' },
  };

/** Face gradient for a colored card: a lit corner falling off into the deep tone. */
export function faceGradient(color: Color): string {
  const c = palette[color];
  return `radial-gradient(120% 90% at 25% 15%, ${c.light} 0%, ${c.main} 42%, ${c.deep} 100%)`;
}

/** Wild cards: all four colors swirling around a dark centre. */
export const wildGradient = `conic-gradient(from 225deg at 50% 50%, ${palette.red.main}, ${palette.yellow.main}, ${palette.green.main}, ${palette.blue.main}, ${palette.red.main})`;

/** Big symbol shown in the middle of a card. */
export function cardSymbol(card: Card): string {
  switch (card.kind) {
    case 'number':
      return String(card.value);
    case 'skip':
      return '⊘';
    case 'reverse':
      return '⇄';
    case 'draw2':
      return '+2';
    case 'wild':
      return 'W';
    case 'wild4':
      return '+4';
  }
}

/** Plain-English name, used for screen readers and the event log. */
export function cardName(card: Card): string {
  switch (card.kind) {
    case 'number':
      return `${card.color} ${card.value}`;
    case 'skip':
      return `${card.color} Skip`;
    case 'reverse':
      return `${card.color} Reverse`;
    case 'draw2':
      return `${card.color} Draw Two`;
    case 'wild':
      return 'Wild';
    case 'wild4':
      return 'Wild Draw Four';
  }
}

/** One line of the game log, e.g. "Bo played red 7". */
export function describeEvent(event: GameEvent, players: PublicPlayer[], youId: string): string {
  const name = (id: string) =>
    id === youId ? 'You' : (players.find((p) => p.id === id)?.name ?? 'Someone');
  switch (event.type) {
    case 'gameStarted':
      return `Game started with ${cardName(event.firstCard)}. ${name(event.firstPlayerId)} first.`;
    case 'played':
      return `${name(event.playerId)} played ${cardName(event.card)}${
        event.chosenColor ? `, chose ${event.chosenColor}` : ''
      }`;
    case 'drew':
      return `${name(event.playerId)} drew ${event.count} card${event.count === 1 ? '' : 's'}`;
    case 'skipped':
      return `${name(event.playerId)} ${event.playerId === youId ? 'are' : 'is'} skipped`;
    case 'reversed':
      return 'Direction reversed';
    case 'lastCardCalled':
      return `${name(event.playerId)} called "Last Card!"`;
    case 'caught':
      return `${name(event.byId)} caught ${name(event.playerId) === 'You' ? 'you' : name(event.playerId)} (+2)`;
    case 'reshuffled':
      return 'Discard pile shuffled into a new deck';
    case 'gameOver':
      return `${name(event.winnerId)} won!`;
  }
}

/** Card dimensions in pixels for each size. */
export type CardSize = 'sm' | 'md' | 'lg';

export const cardSizes: Record<
  CardSize,
  { w: number; h: number; radius: number; symbol: number; corner: number }
> = {
  sm: { w: 36, h: 54, radius: 7, symbol: 16, corner: 0 },
  md: { w: 76, h: 114, radius: 12, symbol: 36, corner: 13 },
  lg: { w: 100, h: 150, radius: 15, symbol: 48, corner: 16 },
};
