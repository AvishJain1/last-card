import type { COLORS } from './constants';

// ---------- Cards ----------
export type Color = (typeof COLORS)[number];
export type NumberValue = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type Card =
  | {
      readonly id: string;
      readonly kind: 'number';
      readonly color: Color;
      readonly value: NumberValue;
    }
  | { readonly id: string; readonly kind: 'skip' | 'reverse' | 'draw2'; readonly color: Color }
  | { readonly id: string; readonly kind: 'wild' | 'wild4' }; // color is chosen when played

export type CardKind = Card['kind'];
export type ColoredCard = Extract<Card, { color: Color }>;
export type WildCard = Extract<Card, { kind: 'wild' | 'wild4' }>;

// ---------- Players ----------
/** Opaque random id. Never the session token. */
export type PlayerId = string;

/** Server only: lives inside GameState. */
export interface PlayerState {
  id: PlayerId;
  hand: Card[];
  /** True once the player has called "Last Card!"; reset whenever they gain cards. */
  calledLastCard: boolean;
}

// ---------- Game state (server only, never sent as-is) ----------
export type Direction = 1 | -1;
export type GamePhase = 'playing' | 'finished';

export interface GameState {
  /** +1 per applied action; clients drop stale views. */
  version: number;
  /** Seeded RNG state, so a game can be replayed exactly. */
  rngState: number;
  /** Seat order. */
  players: PlayerState[];
  /** Last element is the top of the pile. */
  drawPile: Card[];
  /** Last element is the top card. */
  discardPile: Card[];
  /**
   * Color to match. Usually the top card's color, or the color chosen for a Wild.
   * null only when the game opens on a Wild: then the first player may play anything.
   */
  activeColor: Color | null;
  currentIndex: number;
  direction: Direction;
  turn: {
    /** The current player has drawn this turn: they may play that card or pass. */
    hasDrawn: boolean;
    /** The card drawn, if it is playable. null if nothing playable was drawn. */
    drawnCardId: string | null;
  };
  /** A player who went down to 1 card without calling; anyone else can catch them. */
  lastCardVulnerable: PlayerId | null;
  phase: GamePhase;
  winnerId: PlayerId | null;
}

// ---------- Actions (client intents, validated by the engine) ----------
export type Action =
  | { type: 'play'; cardId: string; chosenColor?: Color; callLastCard?: boolean }
  | { type: 'draw' }
  | { type: 'pass' } // only after drawing
  | { type: 'callLastCard' }
  | { type: 'catch'; targetId: PlayerId };

// ---------- Events (for the UI log and animations; safe to send to everyone) ----------
export type GameEvent =
  | { type: 'gameStarted'; firstCard: Card; firstPlayerId: PlayerId }
  | { type: 'played'; playerId: PlayerId; card: Card; chosenColor?: Color }
  | { type: 'drew'; playerId: PlayerId; count: number } // never the card faces
  | { type: 'skipped'; playerId: PlayerId }
  | { type: 'reversed'; direction: Direction }
  | { type: 'lastCardCalled'; playerId: PlayerId }
  | { type: 'caught'; playerId: PlayerId; byId: PlayerId }
  | { type: 'reshuffled' }
  | { type: 'gameOver'; winnerId: PlayerId };

// ---------- Engine results ----------
export type EngineErrorCode =
  | 'NOT_IN_GAME'
  | 'GAME_OVER'
  | 'NOT_YOUR_TURN'
  | 'CARD_NOT_IN_HAND'
  | 'ILLEGAL_CARD'
  | 'MUST_PLAY_DRAWN_CARD'
  | 'WILD_FOUR_NOT_ALLOWED'
  | 'COLOR_REQUIRED'
  | 'ALREADY_DRAWN'
  | 'MUST_DRAW_FIRST'
  | 'CANNOT_CALL'
  | 'INVALID_CATCH';

export type ActionResult =
  { ok: true; state: GameState; events: GameEvent[] } | { ok: false; error: EngineErrorCode };

// ---------- Per-player view (what a client actually receives) ----------
export interface OpponentView {
  id: PlayerId;
  handCount: number;
  calledLastCard: boolean;
}

export interface ClientGameView {
  version: number;
  you: {
    id: PlayerId;
    hand: Card[];
    /** Cards you may legally play right now (empty when it is not your turn). */
    playableCardIds: string[];
    calledLastCard: boolean;
  };
  /** Everyone else, in seat order. Only counts, never cards. */
  opponents: OpponentView[];
  seatOrder: PlayerId[];
  topCard: Card;
  activeColor: Color | null;
  drawPileCount: number;
  currentPlayerId: PlayerId;
  direction: Direction;
  /** hasDrawn is public; drawnCardId is only filled in when it is your turn. */
  turn: { hasDrawn: boolean; drawnCardId: string | null };
  lastCardVulnerable: PlayerId | null;
  phase: GamePhase;
  winnerId: PlayerId | null;
}
