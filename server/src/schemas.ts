import { COLORS, MAX_NAME_LENGTH, MAX_PLAYERS, MIN_PLAYERS } from '@last-card/shared';
import { z } from 'zod';

// Runtime checks for everything a client sends. TypeScript types vanish at
// runtime, and a client can send anything, so the server validates again.

const name = z
  .string()
  .trim()
  .min(1)
  .max(MAX_NAME_LENGTH)
  // No control characters or invisible tricks in names.
  .regex(/^[^\p{C}]+$/u);
const code = z.string().trim().min(1).max(12);

export const createRoomSchema = z.object({ name }).strict();
export const joinRoomSchema = z.object({ code, name }).strict();
export const rejoinRoomSchema = z
  .object({ code, sessionToken: z.string().min(16).max(128) })
  .strict();
export const removeBotSchema = z.object({ playerId: z.string().min(1).max(64) }).strict();
export const updateSettingsSchema = z
  .object({
    maxPlayers: z
      .number()
      .int()
      .min(MIN_PLAYERS)
      .max(MAX_PLAYERS)
      .transform((n) => n as 2 | 3 | 4 | 5 | 6)
      .optional(),
    turnTimeoutMs: z.union([z.null(), z.number().int().min(10_000).max(120_000)]).optional(),
  })
  .strict();

const cardId = z.string().min(1).max(32);
const playerId = z.string().min(1).max(64);

export const playSchema = z
  .object({
    cardId,
    chosenColor: z.enum(COLORS).optional(),
    callLastCard: z.boolean().optional(),
  })
  .strict();
export const catchSchema = z.object({ targetId: playerId }).strict();
