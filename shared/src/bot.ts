import { COLORS } from './constants';
import type { Action, Card, ClientGameView, Color } from './types';

// A bot sees exactly what a human player would (a ClientGameView), so it can
// never cheat by looking at other hands. It is a pure function: give it a view
// and a random source, get back the action it wants (or null to wait).

export interface BotOptions {
  /** Chance (0–1) of catching someone who forgot to call "Last Card!". */
  catchChance?: number;
}

export function chooseBotAction(
  view: ClientGameView,
  random: () => number = Math.random,
  { catchChance = 0.6 }: BotOptions = {},
): Action | null {
  if (view.phase !== 'playing') return null;
  const me = view.you;

  // Forgot to call (only possible for a human the bot stands in for): call now.
  if (view.lastCardVulnerable === me.id) return { type: 'callLastCard' };

  // Someone else forgot to call: catch them, sometimes.
  if (view.lastCardVulnerable && random() < catchChance) {
    return { type: 'catch', targetId: view.lastCardVulnerable };
  }

  if (view.currentPlayerId !== me.id) return null;

  const playable = me.hand.filter((c) => me.playableCardIds.includes(c.id));
  if (playable.length === 0) return view.turn.hasDrawn ? { type: 'pass' } : { type: 'draw' };

  const card = pickCard(playable, view);
  const action: Action = { type: 'play', cardId: card.id };
  if (card.kind === 'wild' || card.kind === 'wild4') {
    action.chosenColor = bestColor(
      me.hand.filter((c) => c.id !== card.id),
      random,
    );
  }
  // Going down to one card: always call it with the play.
  if (me.hand.length === 2) action.callLastCard = true;
  return action;
}

/**
 * Simple, reasonable strategy:
 * - keep Wilds for later (Wild Draw Four last of all);
 * - if the next player is close to winning, hit them with Draw Two / Skip / Reverse;
 * - otherwise stay in the color we hold most of, dumping high numbers first.
 */
function pickCard(playable: Card[], view: ClientGameView): Card {
  const colored = playable.filter((c): c is Extract<Card, { color: Color }> => 'color' in c);
  if (colored.length === 0) {
    return playable.find((c) => c.kind === 'wild') ?? (playable[0] as Card);
  }

  const counts = colorCounts(view.you.hand);
  const nextCount = nextOpponentHandCount(view);
  const attack = nextCount !== null && nextCount <= 2;
  const actionRank = (c: Card) =>
    c.kind === 'draw2' ? 3 : c.kind === 'skip' ? 2 : c.kind === 'reverse' ? 1 : 0;

  return [...colored].sort((a, b) => {
    if (attack && actionRank(a) !== actionRank(b)) return actionRank(b) - actionRank(a);
    if (counts[a.color] !== counts[b.color]) return counts[b.color] - counts[a.color];
    const value = (c: Card) => (c.kind === 'number' ? c.value : 10 + actionRank(c));
    return value(b) - value(a);
  })[0] as Card;
}

/** The color the hand holds most of; random when the hand has no colored cards. */
function bestColor(hand: Card[], random: () => number): Color {
  const counts = colorCounts(hand);
  const best = Math.max(...COLORS.map((c) => counts[c]));
  const candidates = COLORS.filter((c) => counts[c] === best);
  return candidates[Math.floor(random() * candidates.length)] ?? 'red';
}

function colorCounts(hand: Card[]): Record<Color, number> {
  const counts: Record<Color, number> = { red: 0, yellow: 0, green: 0, blue: 0 };
  for (const card of hand) if ('color' in card) counts[card.color] += 1;
  return counts;
}

function nextOpponentHandCount(view: ClientGameView): number | null {
  const seats = view.seatOrder;
  const mySeat = seats.indexOf(view.you.id);
  const nextId = seats[(mySeat + view.direction + seats.length) % seats.length];
  return view.opponents.find((o) => o.id === nextId)?.handCount ?? null;
}
