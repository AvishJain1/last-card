import type { GameSocket, ServerContext } from '../io';
import {
  createRoomSchema,
  joinRoomSchema,
  rejoinRoomSchema,
  removeBotSchema,
  updateSettingsSchema,
} from '../schemas';
import { fail, safeAck } from './ack';
import { broadcastRoom, sendGameState } from './broadcast';

export function registerRoomHandlers(ctx: ServerContext, socket: GameSocket) {
  const { io, rooms, bots } = ctx;
  socket.on('room:create', (payload, ack) => {
    const reply = safeAck<{ code: string; playerId: string; sessionToken: string }>(payload, ack);
    const parsed = createRoomSchema.safeParse(payload);
    if (!parsed.success) return reply(fail('BAD_PAYLOAD'));

    const result = rooms.createRoom(socket.id, parsed.data.name);
    if (!result.ok) return reply(result);
    const { room, player, sessionToken } = result;
    reply({ ok: true, code: room.code, playerId: player.id, sessionToken });
    broadcastRoom(io, room);
  });

  socket.on('room:join', (payload, ack) => {
    const reply = safeAck<{ code: string; playerId: string; sessionToken: string }>(payload, ack);
    const parsed = joinRoomSchema.safeParse(payload);
    if (!parsed.success) return reply(fail('BAD_PAYLOAD'));

    const result = rooms.joinRoom(socket.id, parsed.data.code, parsed.data.name);
    if (!result.ok) return reply(result);
    const { room, player, sessionToken } = result;
    reply({ ok: true, code: room.code, playerId: player.id, sessionToken });
    broadcastRoom(io, room);
  });

  socket.on('room:rejoin', (payload, ack) => {
    const reply = safeAck<{ playerId: string }>(payload, ack);
    const parsed = rejoinRoomSchema.safeParse(payload);
    if (!parsed.success) return reply(fail('BAD_PAYLOAD'));

    const result = rooms.rejoinRoom(socket.id, parsed.data.code, parsed.data.sessionToken);
    if (!result.ok) return reply(result);
    const { room, player, previousSocketId } = result;
    if (previousSocketId) {
      io.to(previousSocketId).emit('room:closed', { reason: 'Opened in another tab' });
    }
    reply({ ok: true, playerId: player.id });
    broadcastRoom(io, room);
    sendGameState(io, room, player.id, socket.id);
    bots.schedule(room); // back in time: cancel any pending takeover of this seat
  });

  socket.on('room:leave', (ack) => {
    const reply = safeAck(ack);
    const result = rooms.leave(socket.id);
    if (!result.ok) return reply(result);
    reply({ ok: true });
    if (result.closed) bots.cancel(result.room.code);
    else {
      broadcastRoom(io, result.room);
      bots.schedule(result.room); // mid-game, a bot now plays this seat
    }
  });

  socket.on('room:addBot', (ack) => {
    const reply = safeAck<{ playerId: string }>(ack);
    const result = rooms.addBot(socket.id);
    if (!result.ok) return reply(result);
    reply({ ok: true, playerId: result.bot.id });
    broadcastRoom(io, result.room);
  });

  socket.on('room:removeBot', (payload, ack) => {
    const reply = safeAck(payload, ack);
    const parsed = removeBotSchema.safeParse(payload);
    if (!parsed.success) return reply(fail('BAD_PAYLOAD'));

    const result = rooms.removeBot(socket.id, parsed.data.playerId);
    if (!result.ok) return reply(result);
    reply({ ok: true });
    broadcastRoom(io, result.room);
  });

  socket.on('room:updateSettings', (payload, ack) => {
    const reply = safeAck(payload, ack);
    const parsed = updateSettingsSchema.safeParse(payload);
    if (!parsed.success) return reply(fail('BAD_PAYLOAD'));

    const result = rooms.updateSettings(socket.id, parsed.data);
    if (!result.ok) return reply(result);
    reply({ ok: true });
    broadcastRoom(io, result.room);
  });

  socket.on('disconnect', () => {
    const room = rooms.disconnect(socket.id);
    if (!room) return;
    broadcastRoom(io, room);
    bots.schedule(room); // starts the takeover timer if it is their turn
  });
}
