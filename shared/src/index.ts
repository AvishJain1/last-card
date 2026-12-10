// Public entry point of the game engine. Real modules (types, deck, rules,
// engine, view, bot, protocol) arrive in M1; see PLAN.md.

export const GAME_NAME = 'Last Card';

export const COLORS = ['red', 'yellow', 'green', 'blue'] as const;
export type Color = (typeof COLORS)[number];

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;

export type * from './protocol';
