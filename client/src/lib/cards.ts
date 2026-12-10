import type { Card, Color, GameEvent, PublicPlayer } from '@last-card/shared';

export const colorClasses: Record<Color, string> = {
  red: 'bg-red-600',
  yellow: 'bg-amber-400',
  green: 'bg-emerald-600',
  blue: 'bg-sky-600',
};

export const colorText: Record<Color, string> = {
  red: 'text-red-400',
  yellow: 'text-amber-300',
  green: 'text-emerald-400',
  blue: 'text-sky-400',
};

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
