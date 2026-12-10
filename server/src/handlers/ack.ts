import type { AckResult, ErrorCode } from '@last-card/shared';

type Reply<T> = (res: AckResult<T>) => void;

/**
 * Socket.IO passes whatever the client sent, so the "ack" may be missing or
 * in the wrong position. This returns a safe reply function either way.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export function safeAck<T = {}>(...args: unknown[]): Reply<T> {
  const ack = args.findLast((a) => typeof a === 'function');
  return (ack as Reply<T> | undefined) ?? (() => {});
}

export const fail = (error: ErrorCode) => ({ ok: false, error }) as const;
