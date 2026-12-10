import type { PlayerId } from './types';

export type RoomStatus = 'lobby' | 'playing' | 'finished';

export interface RoomSettings {
  maxPlayers: 2 | 3 | 4 | 5 | 6;
  /** Optional per-turn time limit in ms; null means no limit. */
  turnTimeoutMs: number | null;
}

/** What everyone in a room may know about a player. */
export interface PublicPlayer {
  id: PlayerId;
  name: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
}

/** Room state as sent to one client (youId is personalized). */
export interface RoomView {
  code: string;
  status: RoomStatus;
  /** Join order, which is also the seat order. */
  players: PublicPlayer[];
  settings: RoomSettings;
  youId: PlayerId;
}

export const ROOM_CODE_LENGTH = 6;
/** Letters used in room codes. I, L and O are left out because they look like 1 and 0. */
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ';
export const MAX_NAME_LENGTH = 20;
export const DEFAULT_ROOM_SETTINGS: RoomSettings = { maxPlayers: 6, turnTimeoutMs: null };
