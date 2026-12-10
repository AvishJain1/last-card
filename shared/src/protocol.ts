// Typed Socket.IO contract shared by server and client.
// M0 only has a ping; the real room:* and game:* events arrive in M2/M3 (see PLAN.md §5).

export type Ack<T> = (res: { ok: true } & T) => void;

export interface ClientToServerEvents {
  ping: (ack: Ack<{ serverTime: number }>) => void;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ServerToClientEvents {}
