import type { Action } from '@last-card/shared';
import type { GameSocket, ServerContext } from '../io';
import { catchSchema, playSchema } from '../schemas';
import { fail, safeAck } from './ack';
import { broadcastRoom } from './broadcast';

// Broadcasts go out before the ack, so when a client's emit resolves it has
// already received the new state (Socket.IO keeps per-socket order).

export function registerGameHandlers(ctx: ServerContext, socket: GameSocket) {
  const { io, rooms, publishGame } = ctx;
  /** Runs a move, then tells everyone. Never lets an unexpected error crash the server. */
  function move(action: Action, reply: ReturnType<typeof safeAck>) {
    try {
      const result = rooms.act(socket.id, action);
      if (!result.ok) return reply(result);
      publishGame(result.room, result.events);
      reply({ ok: true });
    } catch (error) {
      console.error('game move failed', error);
      reply(fail('INTERNAL_ERROR'));
    }
  }

  socket.on('game:start', (ack) => {
    const reply = safeAck(ack);
    const result = rooms.startGame(socket.id);
    if (!result.ok) return reply(result);
    broadcastRoom(io, result.room);
    publishGame(result.room, result.events);
    reply({ ok: true });
  });

  socket.on('game:rematch', (ack) => {
    const reply = safeAck(ack);
    const result = rooms.rematch(socket.id);
    if (!result.ok) return reply(result);
    broadcastRoom(io, result.room);
    publishGame(result.room, result.events);
    reply({ ok: true });
  });

  socket.on('game:play', (payload, ack) => {
    const reply = safeAck(payload, ack);
    const parsed = playSchema.safeParse(payload);
    if (!parsed.success) return reply(fail('BAD_PAYLOAD'));
    move({ type: 'play', ...parsed.data }, reply);
  });

  socket.on('game:draw', (ack) => move({ type: 'draw' }, safeAck(ack)));
  socket.on('game:pass', (ack) => move({ type: 'pass' }, safeAck(ack)));
  socket.on('game:callLastCard', (ack) => move({ type: 'callLastCard' }, safeAck(ack)));

  socket.on('game:catch', (payload, ack) => {
    const reply = safeAck(payload, ack);
    const parsed = catchSchema.safeParse(payload);
    if (!parsed.success) return reply(fail('BAD_PAYLOAD'));
    move({ type: 'catch', targetId: parsed.data.targetId }, reply);
  });
}
