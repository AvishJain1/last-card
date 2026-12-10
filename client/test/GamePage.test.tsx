import type { Card, ClientGameView, RoomView } from '@last-card/shared';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GamePage } from '../src/pages/GamePage';

const red7: Card = { id: 'red-7-1', kind: 'number', color: 'red', value: 7 };
const blue2: Card = { id: 'blue-2-1', kind: 'number', color: 'blue', value: 2 };
const wild: Card = { id: 'wild-1', kind: 'wild' };

const room: RoomView = {
  code: 'ABCDEF',
  status: 'playing',
  youId: 'a',
  settings: { maxPlayers: 6, turnTimeoutMs: null },
  players: [
    { id: 'a', name: 'Avery', isBot: false, isHost: true, connected: true },
    { id: 'b', name: 'Bo', isBot: false, isHost: false, connected: false },
  ],
};

function view(overrides: Partial<ClientGameView> = {}): ClientGameView {
  return {
    version: 3,
    you: {
      id: 'a',
      hand: [red7, blue2, wild],
      playableCardIds: [red7.id, wild.id],
      calledLastCard: false,
    },
    opponents: [{ id: 'b', handCount: 1, calledLastCard: false }],
    seatOrder: ['a', 'b'],
    topCard: { id: 'red-5-1', kind: 'number', color: 'red', value: 5 },
    activeColor: 'red',
    drawPileCount: 80,
    currentPlayerId: 'a',
    direction: 1,
    turn: { hasDrawn: false, drawnCardId: null },
    lastCardVulnerable: null,
    phase: 'playing',
    winnerId: null,
    ...overrides,
  };
}

describe('GamePage', () => {
  it('shows your hand, enabling only playable cards', () => {
    render(<GamePage room={room} game={view()} />);
    expect(screen.getByText('Your turn')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'red 7' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'blue 2' })).toBeDisabled();
    expect(screen.getByText('1 card')).toBeInTheDocument();
  });

  it('asks for a color before playing a Wild', () => {
    render(<GamePage room={room} game={view()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Wild' }));
    expect(screen.getByRole('dialog', { name: 'Choose a color' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('offers a catch when an opponent forgot to call', () => {
    render(<GamePage room={room} game={view({ lastCardVulnerable: 'b' })} />);
    expect(screen.getByRole('button', { name: 'Catch Bo!' })).toBeInTheDocument();
  });

  it('shows the winner and a rematch button for the host', () => {
    render(
      <GamePage
        room={{ ...room, status: 'finished' }}
        game={view({ phase: 'finished', winnerId: 'b' })}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Bo won!' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play again' })).toBeInTheDocument();
  });
});
