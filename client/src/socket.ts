import type { ClientToServerEvents, ServerToClientEvents } from '@last-card/shared';
import { io, type Socket } from 'socket.io-client';

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/**
 * One socket for the whole app. Same origin in dev (Vite proxies /socket.io
 * to the server) and in production (the server serves this page).
 * It connects when main.tsx calls socket.connect(), so tests never open a connection.
 */
export const socket: GameSocket = io({ autoConnect: false, transports: ['websocket'] });
