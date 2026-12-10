import { toClientView, type GameEvent } from '@last-card/shared';
import type { GameServer } from '../io';
import type { Room } from '../rooms/Room';

/** Sends every connected player in the room their own copy of the room state. */
export function broadcastRoom(io: GameServer, room: Room) {
  for (const player of room.players) {
    if (player.socketId) io.to(player.socketId).emit('room:state', room.toView(player.id));
  }
}

/**
 * Sends each connected player their own game view (their hand, everyone
 * else's card counts), then the events that just happened, then game:over
 * if the game ended.
 */
export function broadcastGame(io: GameServer, room: Room, events: GameEvent[]) {
  const game = room.game;
  if (!game) return;
  const finalHandCounts =
    game.phase === 'finished'
      ? Object.fromEntries(game.players.map((p) => [p.id, p.hand.length]))
      : null;

  for (const player of room.players) {
    if (!player.socketId) continue;
    const socket = io.to(player.socketId);
    socket.emit('game:state', toClientView(game, player.id));
    if (events.length > 0) socket.emit('game:events', events);
    if (finalHandCounts && game.winnerId) {
      socket.emit('game:over', { winnerId: game.winnerId, finalHandCounts });
    }
  }
}

/** Sends one player their current game view, e.g. right after a rejoin. */
export function sendGameState(io: GameServer, room: Room, playerId: string, socketId: string) {
  if (room.game) io.to(socketId).emit('game:state', toClientView(room.game, playerId));
}
