import { playableCardIds, topCard } from './rules';
import type { ClientGameView, GameState, PlayerId } from './types';

/**
 * What one player is allowed to see. Their own hand is included; everyone
 * else is reduced to a card count. The draw pile order and the RNG state
 * never leave the server.
 */
export function toClientView(state: GameState, playerId: PlayerId): ClientGameView {
  const seat = state.players.findIndex((p) => p.id === playerId);
  const me = state.players[seat];
  if (!me) throw new Error(`Player ${playerId} is not in this game`);
  const current = state.players[state.currentIndex];
  if (!current) throw new Error('Invalid current player');
  const isMyTurn = state.phase === 'playing' && state.currentIndex === seat;

  return {
    version: state.version,
    you: {
      id: me.id,
      hand: [...me.hand],
      playableCardIds: playableCardIds(state, seat),
      calledLastCard: me.calledLastCard,
    },
    opponents: state.players
      .filter((p) => p.id !== playerId)
      .map((p) => ({ id: p.id, handCount: p.hand.length, calledLastCard: p.calledLastCard })),
    seatOrder: state.players.map((p) => p.id),
    topCard: topCard(state),
    activeColor: state.activeColor,
    drawPileCount: state.drawPile.length,
    currentPlayerId: current.id,
    direction: state.direction,
    turn: {
      hasDrawn: state.turn.hasDrawn,
      drawnCardId: isMyTurn ? state.turn.drawnCardId : null,
    },
    lastCardVulnerable: state.lastCardVulnerable,
    phase: state.phase,
    winnerId: state.winnerId,
  };
}
