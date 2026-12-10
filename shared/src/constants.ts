export const GAME_NAME = 'Last Card';

export const COLORS = ['red', 'yellow', 'green', 'blue'] as const;

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;

/** Cards dealt to each player at the start. */
export const HAND_SIZE = 7;

/** Total cards in a deck: 4 colors × 25 + 8 wilds. */
export const DECK_SIZE = 108;

/** Cards drawn by a player caught without calling "Last Card!". */
export const CATCH_PENALTY = 2;
