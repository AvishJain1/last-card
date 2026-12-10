import type {
  AckResult,
  ClientGameView,
  Color,
  ErrorCode,
  GameEvent,
  GameOverPayload,
  PlayerId,
  RoomSettings,
  RoomView,
} from '@last-card/shared';
import { create } from 'zustand';
import { errorMessage } from '../lib/errors';
import { navigate } from '../lib/router';
import { clearSession, loadSession, saveSession } from '../session';
import { socket } from '../socket';

export interface LogEntry {
  key: number;
  event: GameEvent;
}

interface State {
  connected: boolean;
  room: RoomView | null;
  game: ClientGameView | null;
  gameOver: GameOverPayload | null;
  log: LogEntry[];
  error: string | null;
  /** True while waiting for the server to answer a request. */
  busy: boolean;
  /** True while trying to get back into a saved seat. */
  rejoining: boolean;
}

const LOG_LIMIT = 50;
let logKey = 0;

const initialState: State = {
  connected: false,
  room: null,
  game: null,
  gameOver: null,
  log: [],
  error: null,
  busy: false,
  rejoining: false,
};

export const useGame = create<State>(() => initialState);

const set = useGame.setState;

/** Subscribes the store to server messages. Called once from main.tsx. */
export function bindSocket() {
  socket.on('connect', () => {
    set({ connected: true });
    // After a dropped connection the server no longer knows this socket: take the seat back.
    if (useGame.getState().room) void actions.rejoin();
  });
  // Keep showing the table while offline; the badge says we are reconnecting.
  socket.on('disconnect', () => set({ connected: false }));
  socket.on('room:state', (room) => set({ room }));
  socket.on('room:closed', ({ reason }) => {
    clearSession();
    set({ ...initialState, connected: socket.connected, error: reason });
    navigate('/', { replace: true });
  });
  socket.on('game:state', (view) =>
    set((s) => {
      // Ignore anything older than what we have, except a new deal (rematch) after a finished game.
      const current = s.game;
      if (current && current.phase === 'playing' && view.version <= current.version) return s;
      const newGame = !current || (current.phase === 'finished' && view.phase === 'playing');
      return newGame ? { game: view, gameOver: null, log: [] } : { game: view };
    }),
  );
  socket.on('game:events', (events) =>
    set((s) => ({
      log: [...s.log, ...events.map((event) => ({ key: ++logKey, event }))].slice(-LOG_LIMIT),
    })),
  );
  socket.on('game:over', (gameOver) => set({ gameOver }));
}

/** Runs a request and turns a failed ack into a readable error message. */
async function request<T>(send: () => Promise<AckResult<T>>): Promise<AckResult<T>> {
  set({ busy: true, error: null });
  try {
    const result = await send();
    set({ busy: false, error: result.ok ? null : errorMessage(result.error) });
    return result;
  } catch {
    set({ busy: false, error: 'The server did not answer. Check your connection.' });
    return { ok: false, error: 'INTERNAL_ERROR' as ErrorCode };
  }
}

const TIMEOUT = 5000;
// timeout() only applies to the next emit, so it is called fresh every time.
const emit = () => socket.timeout(TIMEOUT);

export const actions = {
  clearError: () => set({ error: null }),

  createRoom: async (name: string) => {
    const result = await request(() => emit().emitWithAck('room:create', { name }));
    if (result.ok) saveSession(result);
    return result;
  },
  joinRoom: async (code: string, name: string) => {
    const result = await request(() => emit().emitWithAck('room:join', { code, name }));
    if (result.ok) saveSession(result);
    return result;
  },
  /** Takes back the seat saved in this tab (after a refresh or a dropped connection). */
  rejoin: async () => {
    const saved = loadSession();
    if (!saved || useGame.getState().rejoining) return;
    set({ rejoining: true });
    const result = await request(() =>
      emit().emitWithAck('room:rejoin', { code: saved.code, sessionToken: saved.sessionToken }),
    );
    if (!result.ok && (result.error === 'INVALID_SESSION' || result.error === 'ROOM_NOT_FOUND')) {
      // The seat is gone (left, removed after being away, or the room closed).
      clearSession();
      set({ room: null, game: null, gameOver: null, log: [] });
    }
    set({ rejoining: false });
  },
  leaveRoom: async () => {
    const result = await request(() => emit().emitWithAck('room:leave'));
    clearSession();
    set({ ...initialState, connected: socket.connected });
    return result;
  },
  addBot: () => request(() => emit().emitWithAck('room:addBot')),
  removeBot: (playerId: PlayerId) =>
    request(() => emit().emitWithAck('room:removeBot', { playerId })),
  updateSettings: (settings: Partial<RoomSettings>) =>
    request(() => emit().emitWithAck('room:updateSettings', settings)),

  startGame: () => request(() => emit().emitWithAck('game:start')),
  rematch: () => request(() => emit().emitWithAck('game:rematch')),
  play: (cardId: string, chosenColor?: Color) =>
    request(() =>
      emit().emitWithAck('game:play', chosenColor ? { cardId, chosenColor } : { cardId }),
    ),
  draw: () => request(() => emit().emitWithAck('game:draw')),
  pass: () => request(() => emit().emitWithAck('game:pass')),
  callLastCard: () => request(() => emit().emitWithAck('game:callLastCard')),
  catchPlayer: (targetId: PlayerId) =>
    request(() => emit().emitWithAck('game:catch', { targetId })),
};
