// Typed Socket.IO contract shared by server and client (PLAN.md §5).
// Every client→server event takes an acknowledgement callback ("ack") that
// receives either { ok: true, ...data } or { ok: false, error }.

import type { RoomSettings, RoomView } from './room';
import type { EngineErrorCode, PlayerId } from './types';

export type ServerErrorCode =
  | 'BAD_PAYLOAD'
  | 'ROOM_NOT_FOUND'
  | 'ROOM_FULL'
  | 'GAME_IN_PROGRESS'
  | 'ALREADY_IN_ROOM'
  | 'NOT_IN_ROOM'
  | 'NOT_HOST'
  | 'NOT_A_BOT'
  | 'INVALID_SETTINGS'
  | 'INVALID_SESSION'
  | 'INTERNAL_ERROR';

export type ErrorCode = ServerErrorCode | EngineErrorCode;

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export type AckResult<T = {}> = ({ ok: true } & T) | { ok: false; error: ErrorCode };
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export type Ack<T = {}> = (res: AckResult<T>) => void;

export interface JoinedRoom {
  code: string;
  playerId: PlayerId;
  /** Secret that lets this player rejoin after a refresh. Store it, never show it. */
  sessionToken: string;
}

export interface ClientToServerEvents {
  ping: (ack: (res: { ok: true; serverTime: number }) => void) => void;
  'room:create': (payload: { name: string }, ack: Ack<JoinedRoom>) => void;
  'room:join': (payload: { code: string; name: string }, ack: Ack<JoinedRoom>) => void;
  'room:rejoin': (
    payload: { code: string; sessionToken: string },
    ack: Ack<{ playerId: PlayerId }>,
  ) => void;
  'room:leave': (ack: Ack) => void;
  'room:addBot': (ack: Ack<{ playerId: PlayerId }>) => void;
  'room:removeBot': (payload: { playerId: PlayerId }, ack: Ack) => void;
  'room:updateSettings': (payload: Partial<RoomSettings>, ack: Ack) => void;
}

export interface ServerToClientEvents {
  'room:state': (view: RoomView) => void;
  'room:closed': (payload: { reason: string }) => void;
}
