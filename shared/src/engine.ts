import { CATCH_PENALTY, HAND_SIZE, MAX_PLAYERS, MIN_PLAYERS } from './constants';
import { buildDeck, shuffleInPlace } from './deck';
import { nextRandom, normalizeSeed } from './rng';
import { canPlayWildFour, isColor, isPlayable, isWild, nextIndex, topCard } from './rules';
import type {
  Action,
  ActionResult,
  Card,
  EngineErrorCode,
  GameEvent,
  GameState,
  PlayerId,
  PlayerState,
} from './types';

// The engine is pure: applyAction never mutates the state it is given. Each
// action works on a fresh copy (a "draft") and returns it as the new state.

export interface CreateGameOptions {
  /** Seed for the shuffle. The server passes a random one; tests pass a fixed one. */
  seed?: number;
  /** Tests only: use this exact draw pile (last element is dealt first) instead of shuffling. */
  deck?: Card[];
}

export function createGame(
  playerIds: readonly PlayerId[],
  options: CreateGameOptions = {},
): { state: GameState; events: GameEvent[] } {
  if (playerIds.length < MIN_PLAYERS || playerIds.length > MAX_PLAYERS) {
    throw new Error(`A game needs ${MIN_PLAYERS}-${MAX_PLAYERS} players`);
  }
  if (new Set(playerIds).size !== playerIds.length) throw new Error('Player ids must be unique');

  const state: GameState = {
    version: 0,
    rngState: normalizeSeed(options.seed ?? 1),
    players: playerIds.map((id) => ({ id, hand: [], calledLastCard: false })),
    drawPile: options.deck ? [...options.deck] : buildDeck(),
    discardPile: [],
    activeColor: null,
    currentIndex: 0,
    direction: 1,
    turn: { hasDrawn: false, drawnCardId: null },
    lastCardVulnerable: null,
    phase: 'playing',
    winnerId: null,
  };
  if (!options.deck) shuffleInPlace(state.drawPile, () => random(state));

  for (let round = 0; round < HAND_SIZE; round++) {
    for (const player of state.players) player.hand.push(popCard(state.drawPile));
  }

  // Flip the starting card. A Wild Draw Four goes back into the pile at a random spot.
  let first = popCard(state.drawPile);
  while (first.kind === 'wild4') {
    const at = Math.floor(random(state) * (state.drawPile.length + 1));
    state.drawPile.splice(at, 0, first);
    first = popCard(state.drawPile);
  }
  state.discardPile.push(first);
  state.activeColor = isWild(first) ? null : first.color;

  const firstPlayer = seatPlayer(state, 0);
  const events: GameEvent[] = [
    { type: 'gameStarted', firstCard: first, firstPlayerId: firstPlayer.id },
  ];

  // The starting card affects the first player (seat 0). The dealer is the last seat.
  switch (first.kind) {
    case 'skip':
      events.push({ type: 'skipped', playerId: firstPlayer.id });
      advance(state, 1);
      break;
    case 'reverse':
      // Direction flips, so the dealer (last seat) plays first. With 2 players
      // that is the other player, which is the same as a Skip.
      state.direction = -1;
      events.push({ type: 'reversed', direction: -1 });
      state.currentIndex = state.players.length - 1;
      break;
    case 'draw2':
      drawInto(state, 0, 2, events);
      events.push({ type: 'skipped', playerId: firstPlayer.id });
      advance(state, 1);
      break;
    default:
      // Numbers start normally. A Wild leaves activeColor null: the first player
      // effectively picks the color with whatever they play.
      break;
  }

  return { state, events };
}

export function applyAction(state: GameState, playerId: PlayerId, action: Action): ActionResult {
  const seat = state.players.findIndex((p) => p.id === playerId);
  if (seat < 0) return { ok: false, error: 'NOT_IN_GAME' };
  if (state.phase !== 'playing') return { ok: false, error: 'GAME_OVER' };

  const draft = cloneState(state);
  const events: GameEvent[] = [];
  let error: EngineErrorCode | null;

  switch (action.type) {
    case 'play':
      error = play(draft, seat, action, events);
      break;
    case 'draw':
      error = draw(draft, seat, events);
      break;
    case 'pass':
      error = pass(draft, seat);
      break;
    case 'callLastCard':
      error = callLastCard(draft, seat, events);
      break;
    case 'catch':
      error = catchPlayer(draft, seat, action.targetId, events);
      break;
    default:
      error = 'NOT_IN_GAME';
  }

  if (error) return { ok: false, error };
  draft.version += 1;
  return { ok: true, state: draft, events };
}

// ---------- Action handlers (validate first, then mutate the draft) ----------

function play(
  draft: GameState,
  seat: number,
  action: Extract<Action, { type: 'play' }>,
  events: GameEvent[],
): EngineErrorCode | null {
  if (seat !== draft.currentIndex) return 'NOT_YOUR_TURN';
  const player = seatPlayer(draft, seat);
  const index = player.hand.findIndex((c) => c.id === action.cardId);
  const card = player.hand[index];
  if (!card) return 'CARD_NOT_IN_HAND';
  if (draft.turn.hasDrawn && card.id !== draft.turn.drawnCardId) return 'MUST_PLAY_DRAWN_CARD';
  if (!isPlayable(card, topCard(draft), draft.activeColor)) return 'ILLEGAL_CARD';
  if (card.kind === 'wild4' && !canPlayWildFour(player.hand, draft.activeColor)) {
    return 'WILD_FOUR_NOT_ALLOWED';
  }
  if (isWild(card) && !isColor(action.chosenColor)) return 'COLOR_REQUIRED';

  // Any move by a player closes the window to catch the previous player.
  draft.lastCardVulnerable = null;

  player.hand.splice(index, 1);
  draft.discardPile.push(card);
  if (isWild(card)) {
    draft.activeColor = action.chosenColor ?? null;
    events.push({ type: 'played', playerId: player.id, card, chosenColor: action.chosenColor });
  } else {
    draft.activeColor = card.color;
    events.push({ type: 'played', playerId: player.id, card });
  }

  if (player.hand.length === 0) {
    draft.phase = 'finished';
    draft.winnerId = player.id;
    draft.turn = { hasDrawn: false, drawnCardId: null };
    events.push({ type: 'gameOver', winnerId: player.id });
    return null;
  }

  if (player.hand.length === 1) {
    if (action.callLastCard && !player.calledLastCard) {
      player.calledLastCard = true;
      events.push({ type: 'lastCardCalled', playerId: player.id });
    }
    if (!player.calledLastCard) draft.lastCardVulnerable = player.id;
  } else {
    player.calledLastCard = false;
  }

  const count = draft.players.length;
  const nextSeat = nextIndex(seat, draft.direction, count);
  switch (card.kind) {
    case 'skip':
      events.push({ type: 'skipped', playerId: seatPlayer(draft, nextSeat).id });
      advance(draft, 2);
      break;
    case 'reverse':
      draft.direction = draft.direction === 1 ? -1 : 1;
      events.push({ type: 'reversed', direction: draft.direction });
      if (count === 2) {
        // With two players, Reverse works like Skip: the same player goes again.
        events.push({ type: 'skipped', playerId: seatPlayer(draft, nextSeat).id });
        advance(draft, 2);
      } else {
        advance(draft, 1);
      }
      break;
    case 'draw2':
    case 'wild4':
      drawInto(draft, nextSeat, card.kind === 'draw2' ? 2 : 4, events);
      events.push({ type: 'skipped', playerId: seatPlayer(draft, nextSeat).id });
      advance(draft, 2);
      break;
    default:
      advance(draft, 1);
  }
  return null;
}

function draw(draft: GameState, seat: number, events: GameEvent[]): EngineErrorCode | null {
  if (seat !== draft.currentIndex) return 'NOT_YOUR_TURN';
  if (draft.turn.hasDrawn) return 'ALREADY_DRAWN';

  draft.lastCardVulnerable = null;
  const player = seatPlayer(draft, seat);
  const [card] = drawInto(draft, seat, 1, events);

  if (!card) {
    // Both piles are empty: nothing to draw, so the player can only pass.
    draft.turn = { hasDrawn: true, drawnCardId: null };
    return null;
  }
  const playable =
    isPlayable(card, topCard(draft), draft.activeColor) &&
    (card.kind !== 'wild4' || canPlayWildFour(player.hand, draft.activeColor));
  if (playable) {
    draft.turn = { hasDrawn: true, drawnCardId: card.id };
  } else {
    advance(draft, 1);
  }
  return null;
}

function pass(draft: GameState, seat: number): EngineErrorCode | null {
  if (seat !== draft.currentIndex) return 'NOT_YOUR_TURN';
  if (!draft.turn.hasDrawn) return 'MUST_DRAW_FIRST';
  draft.lastCardVulnerable = null;
  advance(draft, 1);
  return null;
}

function callLastCard(draft: GameState, seat: number, events: GameEvent[]): EngineErrorCode | null {
  const player = seatPlayer(draft, seat);
  // Late call: you went down to 1 card and nobody has caught you yet.
  const lateCall = draft.lastCardVulnerable === player.id;
  // Early call: it is your turn and you are about to play your second-to-last card.
  const earlyCall =
    seat === draft.currentIndex && player.hand.length === 2 && !player.calledLastCard;
  if (!lateCall && !earlyCall) return 'CANNOT_CALL';

  if (lateCall) draft.lastCardVulnerable = null;
  player.calledLastCard = true;
  events.push({ type: 'lastCardCalled', playerId: player.id });
  return null;
}

function catchPlayer(
  draft: GameState,
  seat: number,
  targetId: PlayerId,
  events: GameEvent[],
): EngineErrorCode | null {
  const catcher = seatPlayer(draft, seat);
  const targetSeat = draft.players.findIndex((p) => p.id === targetId);
  if (draft.lastCardVulnerable !== targetId || targetId === catcher.id || targetSeat < 0) {
    return 'INVALID_CATCH';
  }
  draft.lastCardVulnerable = null;
  events.push({ type: 'caught', playerId: targetId, byId: catcher.id });
  drawInto(draft, targetSeat, CATCH_PENALTY, events);
  return null;
}

// ---------- Helpers (all mutate the draft) ----------

function random(state: GameState): number {
  const { value, state: next } = nextRandom(state.rngState);
  state.rngState = next;
  return value;
}

function popCard(pile: Card[]): Card {
  const card = pile.pop();
  if (!card) throw new Error('Tried to take a card from an empty pile');
  return card;
}

function seatPlayer(state: GameState, seat: number): PlayerState {
  const player = state.players[seat];
  if (!player) throw new Error(`No player in seat ${seat}`);
  return player;
}

/** Moves the turn on by `steps` seats and resets the per-turn flags. */
function advance(state: GameState, steps: number) {
  state.currentIndex = nextIndex(state.currentIndex, state.direction, state.players.length, steps);
  state.turn = { hasDrawn: false, drawnCardId: null };
}

/** Shuffles every discard except the top card back into the draw pile. */
function reshuffle(state: GameState, events: GameEvent[]) {
  if (state.discardPile.length <= 1) return;
  const top = popCard(state.discardPile);
  state.drawPile = shuffleInPlace(state.discardPile, () => random(state));
  state.discardPile = [top];
  events.push({ type: 'reshuffled' });
}

/** Gives up to `count` cards to a player, reshuffling when the pile runs out. */
function drawInto(state: GameState, seat: number, count: number, events: GameEvent[]): Card[] {
  const player = seatPlayer(state, seat);
  const drawn: Card[] = [];
  for (let i = 0; i < count; i++) {
    if (state.drawPile.length === 0) reshuffle(state, events);
    const card = state.drawPile.pop();
    if (!card) break;
    drawn.push(card);
  }
  if (drawn.length === 0) return drawn;

  player.hand.push(...drawn);
  events.push({ type: 'drew', playerId: player.id, count: drawn.length });
  if (player.hand.length > 1) {
    player.calledLastCard = false;
    if (state.lastCardVulnerable === player.id) state.lastCardVulnerable = null;
  }
  return drawn;
}

/** Copies everything an action can change. Cards are immutable, so they are shared. */
function cloneState(state: GameState): GameState {
  return {
    ...state,
    players: state.players.map((p) => ({ ...p, hand: [...p.hand] })),
    drawPile: [...state.drawPile],
    discardPile: [...state.discardPile],
    turn: { ...state.turn },
  };
}
