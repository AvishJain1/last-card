import type { GameServer } from '../io';
import type { Room } from '../rooms/Room';

/** Sends every connected player in the room their own copy of the room state. */
export function broadcastRoom(io: GameServer, room: Room) {
  for (const player of room.players) {
    if (player.socketId) io.to(player.socketId).emit('room:state', room.toView(player.id));
  }
}
