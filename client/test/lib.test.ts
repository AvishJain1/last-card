import type { Card, PublicPlayer } from '@last-card/shared';
import { describe, expect, it } from 'vitest';
import { cardName, cardSymbol, describeEvent } from '../src/lib/cards';
import { roomCodeFromPath } from '../src/lib/router';

const red7: Card = { id: 'red-7-1', kind: 'number', color: 'red', value: 7 };
const wild4: Card = { id: 'wild4-1', kind: 'wild4' };
const players: PublicPlayer[] = [
  { id: 'a', name: 'Avery', isBot: false, isHost: true, connected: true },
  { id: 'b', name: 'Bo', isBot: false, isHost: false, connected: true },
];

describe('card helpers', () => {
  it('names and symbols', () => {
    expect(cardName(red7)).toBe('red 7');
    expect(cardSymbol(red7)).toBe('7');
    expect(cardName(wild4)).toBe('Wild Draw Four');
    expect(cardSymbol(wild4)).toBe('+4');
  });

  it('describes events from your point of view', () => {
    expect(describeEvent({ type: 'played', playerId: 'b', card: red7 }, players, 'a')).toBe(
      'Bo played red 7',
    );
    expect(
      describeEvent(
        { type: 'played', playerId: 'a', card: wild4, chosenColor: 'blue' },
        players,
        'a',
      ),
    ).toBe('You played Wild Draw Four, chose blue');
    expect(describeEvent({ type: 'drew', playerId: 'b', count: 2 }, players, 'a')).toBe(
      'Bo drew 2 cards',
    );
    expect(describeEvent({ type: 'caught', playerId: 'a', byId: 'b' }, players, 'a')).toBe(
      'Bo caught you (+2)',
    );
  });
});

describe('roomCodeFromPath', () => {
  it('reads codes from room URLs only', () => {
    expect(roomCodeFromPath('/room/abcdef')).toBe('ABCDEF');
    expect(roomCodeFromPath('/room/abc')).toBeNull();
    expect(roomCodeFromPath('/')).toBeNull();
  });
});
