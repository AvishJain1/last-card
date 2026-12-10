import { createHash, randomBytes, randomUUID } from 'node:crypto';

/** A secret, unguessable token the client stores to rejoin after a refresh. */
export function createSessionToken(): string {
  return randomBytes(24).toString('base64url');
}

/** Only the hash is kept in memory, so a leaked room dump cannot be used to take over a seat. */
export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Public player id: safe to show to other players, useless for rejoining. */
export function createPlayerId(): string {
  return randomUUID();
}
