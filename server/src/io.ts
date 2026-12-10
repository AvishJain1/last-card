import type { Server as HttpServer } from 'node:http';
import type { ClientToServerEvents, GameEvent, ServerToClientEvents } from '@last-card/shared';
import { Server, type Socket } from 'socket.io';
import { BotRunner, type BotRunnerOptions } from './bots/BotRunner';
import { broadcastGame, broadcastRoom } from './handlers/broadcast';
import { registerGameHandlers } from './handlers/gameHandlers';
import { registerRoomHandlers } from './handlers/roomHandlers';
import type { Room } from './rooms/Room';
import { RoomManager } from './rooms/RoomManager';

export type GameServer = Server<ClientToServerEvents, ServerToClientEvents>;
export type GameSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

/** Shared by all handlers: the rooms, the bots, and one way to announce game changes. */
export interface ServerContext {
  io: GameServer;
  rooms: RoomManager;
  bots: BotRunner;
  /** Broadcasts a game change to everyone in the room and lets bots react. */
  publishGame: (room: Room, events: GameEvent[]) => void;
}

export function createIo(
  httpServer: HttpServer,
  corsOrigin: string,
  rooms: RoomManager = new RoomManager(),
  botOptions: BotRunnerOptions = {},
): ServerContext {
  const io: GameServer = new Server(httpServer, {
    cors: { origin: corsOrigin },
    // Small payloads only: nothing in this game needs more than a few KB.
    maxHttpBufferSize: 16 * 1024,
  });

  const publishGame = (room: Room, events: GameEvent[]) => {
    broadcastGame(io, room, events);
    if (room.status === 'finished') broadcastRoom(io, room);
    bots.schedule(room);
  };
  const bots = new BotRunner(rooms, publishGame, botOptions);
  const ctx: ServerContext = { io, rooms, bots, publishGame };

  io.on('connection', (socket) => {
    socket.on('ping', (ack) => {
      if (typeof ack === 'function') ack({ ok: true, serverTime: Date.now() });
    });
    registerRoomHandlers(ctx, socket);
    registerGameHandlers(ctx, socket);
  });

  return ctx;
}
