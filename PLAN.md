# Last Card — Project Plan

A real-time multiplayer UNO-style card game for 2–6 players. TypeScript everywhere; the server is authoritative.

## 1. Key design decisions

- **Pure engine in `/shared`.** The game rules are deterministic, side-effect-free functions: `applyAction(state, playerId, action) → { ok, state, events } | { ok: false, error }`. Randomness comes from a seeded RNG stored in the state, so tests can replay games exactly.
- **The server owns the state.** Clients send _intents_ (for example "play card X") and never state. The server validates them with the engine and broadcasts a **personalized view** to each socket. A player's view contains their own hand and only the hand _counts_ of everyone else. The deck order never leaves the server.
- **Shared, typed protocol.** Socket.IO event maps live in `/shared/src/protocol.ts`, so the server and client compile against the same contract. Payloads are also checked at runtime with zod on the server.
- **Sessions survive a refresh.** On create or join, the server issues a random `sessionToken`. The client saves `{code, playerId, token}` in `sessionStorage` (per tab, survives a refresh, so two tabs can be two players) and sends `room:rejoin` on load and whenever the socket reconnects.
- **Bots are pure too.** `chooseBotAction(view)` lives in `/shared` (easy to unit test). The server's `BotRunner` calls it after a short delay so bot moves feel natural. Bots only see a normal player view, so they cannot cheat. While no human in the room is connected, bots pause.
- **npm workspaces** for the monorepo (no extra tooling). `@last-card/shared` exports its TypeScript source directly: Vite and Vitest compile it, and the server build (tsup) bundles it in. The production server also serves the built client, so the game deploys as a single service.

## 2. Rules implemented

- 108-card deck: per color (red, yellow, green, blue) one 0, two each of 1–9, two Skip, two Reverse and two Draw Two; plus 4 Wild and 4 Wild Draw Four.
- Deal 7 each. Flip a starting card. If it is a Wild Draw Four, return it and flip again. Otherwise its effect applies to the first player (a starting Wild leaves the color open, so the first player may play any card).
- A card is playable if it matches the active color or the symbol/number, or if it is a Wild. Wild Draw Four is legal only when the player holds no card of the active color (enforced by the server).
- **Skip**: next player loses their turn. **Reverse**: flips direction; with 2 players it acts as a Skip. **Draw Two / Wild Draw Four**: the next player draws 2 or 4 and loses their turn. No stacking (the official rule; stacking could be a later house-rule option).
- **Drawing**: on your turn you may draw 1 card. If it is playable you may play it right away or pass; otherwise your turn ends.
- **"Last Card!" call**: when you play down to 1 card, you must call it, either along with the play (`callLastCard: true`) or before the next player acts. Until then any opponent can `catch` you, and you draw 2. The window closes when the next player takes an action.
- **Reshuffle**: when the deck is empty, every discard except the top card is shuffled into a new deck (Wilds lose their chosen color). If both piles are empty, drawing is a no-op and the player must pass.
- **Win**: the first player to empty their hand wins the round. The game ends at once, even if the winning card is a Draw Two or Wild Draw Four. Scoring across rounds is a stretch goal.

## 3. Folder structure

```
last-card/
├─ package.json              # npm workspaces: shared, server, client; root scripts
├─ tsconfig.base.json        # strict TS settings shared by all packages
├─ vitest.config.ts          # `test.projects`: runs shared + server + client tests together
├─ .github/workflows/ci.yml  # typecheck, lint, test, build
├─ PLAN.md / README.md
│
├─ shared/                   # @last-card/shared: game engine + protocol (no I/O)
│  ├─ src/
│  │  ├─ index.ts
│  │  ├─ types.ts            # Card, PlayerState, GameState, Action, GameEvent...
│  │  ├─ deck.ts             # buildDeck(), shuffle()
│  │  ├─ rng.ts              # seeded PRNG (mulberry32)
│  │  ├─ rules.ts            # isPlayable(), canPlayWildFour(), nextIndex()
│  │  ├─ engine.ts           # createGame(), applyAction()
│  │  ├─ view.ts             # toClientView(state, playerId): redaction
│  │  ├─ bot.ts              # chooseBotAction(view): bot strategy
│  │  ├─ room.ts             # RoomView, RoomSettings types
│  │  └─ protocol.ts         # ClientToServerEvents / ServerToClientEvents
│  └─ test/                  # engine.test.ts, rules.test.ts, view.test.ts, bot.test.ts
│
├─ server/                   # @last-card/server: Node + Express + Socket.IO
│  ├─ src/
│  │  ├─ index.ts            # bootstrap: HTTP server, listen
│  │  ├─ app.ts              # Express: /health, serves client build in prod
│  │  ├─ io.ts               # Socket.IO setup with typed events
│  │  ├─ handlers/
│  │  │  ├─ roomHandlers.ts  # create / join / rejoin / leave / bots / settings
│  │  │  ├─ gameHandlers.ts  # start / play / draw / pass / callLastCard / catch / rematch
│  │  │  ├─ broadcast.ts     # personalized room:state and game:state to each socket
│  │  │  └─ ack.ts           # safe ack replies for any client input
│  │  ├─ rooms/
│  │  │  ├─ Room.ts          # one room: players, sessions, game, broadcast()
│  │  │  ├─ RoomManager.ts   # code → Room map, cleanup of idle rooms
│  │  │  └─ codes.ts         # 6-letter code generator (no ambiguous letters)
│  │  │  └─ sessions.ts      # session tokens (only a sha256 hash is stored) and player ids
│  │  ├─ bots/BotRunner.ts   # schedules bot turns, also covers disconnected players
│  │  ├─ schemas.ts          # zod schemas for incoming payloads
│  │  └─ config.ts           # env: PORT (production) or SERVER_PORT/3001 (dev), CORS origin
│  └─ test/                  # Room.test.ts, integration.test.ts (socket.io-client)
│
└─ client/                   # @last-card/client: React + Vite + Tailwind
   ├─ index.html
   ├─ vite.config.ts         # dev proxy for /socket.io → server
   ├─ src/index.css         # Tailwind v4 (`@import "tailwindcss"`, via @tailwindcss/vite; no config file)
   └─ src/
      ├─ main.tsx / App.tsx  # pages by URL: /, /room/:code (tiny history-API router in lib/router.ts)
      ├─ socket.ts           # typed socket singleton
      ├─ lib/                # router, card names/log text, error messages, name storage
      ├─ session.ts          # sessionStorage {code, playerId, token} for the seat in this tab
      ├─ store/gameStore.ts  # zustand: room view, game view, event log
      ├─ pages/              # HomePage (create/join), JoinPrompt, LobbyPage, GamePage
      ├─ components/         # Card/CardBack, OpponentSeat, ColorPicker, EventLog,
      │                      # ErrorBanner, ui (Button, Panel)
      └─ test/               # component tests (Vitest + Testing Library)
```

## 4. Main data types (`shared/src/types.ts`, `room.ts`)

```ts
// ---------- Cards ----------
export type Color = 'red' | 'yellow' | 'green' | 'blue';

export type Card =
  | { id: string; kind: 'number'; color: Color; value: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 }
  | { id: string; kind: 'skip' | 'reverse' | 'draw2'; color: Color }
  | { id: string; kind: 'wild' | 'wild4' }; // color is chosen when played

// ---------- Players ----------
export type PlayerId = string; // opaque random id, never the session token

export interface PlayerState {
  // server only (lives inside GameState)
  id: PlayerId;
  hand: Card[];
  calledLastCard: boolean; // reset whenever hand size > 1
}

// ---------- Game state (server only, never sent as-is) ----------
export type Direction = 1 | -1;

export interface GameState {
  version: number; // +1 per applied action; clients drop stale views
  rngState: number; // seeded RNG, makes games reproducible
  players: PlayerState[]; // seat order
  drawPile: Card[];
  discardPile: Card[]; // last element = top card
  activeColor: Color | null; // accounts for Wild choices; null only after a starting Wild
  currentIndex: number;
  direction: Direction;
  turn: {
    hasDrawn: boolean; // drew this turn, may play that card or pass
    drawnCardId: string | null;
  };
  lastCardVulnerable: PlayerId | null; // who can be caught right now
  phase: 'playing' | 'finished';
  winnerId: PlayerId | null;
}

// ---------- Actions (client intents, validated by the engine) ----------
export type Action =
  | { type: 'play'; cardId: string; chosenColor?: Color; callLastCard?: boolean }
  | { type: 'draw' }
  | { type: 'pass' } // only after drawing
  | { type: 'callLastCard' }
  | { type: 'catch'; targetId: PlayerId };

// ---------- Events (used for the UI log and animations) ----------
export type GameEvent =
  | { type: 'gameStarted'; firstCard: Card; firstPlayerId: PlayerId }
  | { type: 'played'; playerId: PlayerId; card: Card; chosenColor?: Color }
  | { type: 'drew'; playerId: PlayerId; count: number } // no card faces for others
  | { type: 'skipped'; playerId: PlayerId }
  | { type: 'reversed'; direction: Direction }
  | { type: 'lastCardCalled'; playerId: PlayerId }
  | { type: 'caught'; playerId: PlayerId; byId: PlayerId }
  | { type: 'reshuffled' }
  | { type: 'gameOver'; winnerId: PlayerId };

// ---------- Per-player view (what a client actually receives) ----------
export interface ClientGameView {
  version: number;
  you: { id: PlayerId; hand: Card[]; playableCardIds: string[]; calledLastCard: boolean };
  opponents: { id: PlayerId; handCount: number; calledLastCard: boolean }[];
  seatOrder: PlayerId[];
  topCard: Card;
  activeColor: Color | null;
  drawPileCount: number;
  currentPlayerId: PlayerId;
  direction: Direction;
  turn: { hasDrawn: boolean; drawnCardId: string | null }; // only filled in for you
  lastCardVulnerable: PlayerId | null;
  phase: 'playing' | 'finished';
  winnerId: PlayerId | null;
}

// ---------- Room (server) ----------
export interface RoomPlayer {
  id: PlayerId;
  name: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  sessionTokenHash: string | null; // server only; sha256 of the token, null for bots
  socketId: string | null;
  disconnectedAt: number | null;
}

export interface RoomSettings {
  maxPlayers: 2 | 3 | 4 | 5 | 6;
  turnTimeoutMs: number | null; // optional turn timer
}

export interface Room {
  code: string; // 6 letters, e.g. "KXQTRM"
  status: 'lobby' | 'playing' | 'finished';
  players: RoomPlayer[]; // join order = seat order
  settings: RoomSettings;
  game: GameState | null;
  createdAt: number;
  lastActivityAt: number;
}

// ---------- Room view (sent to clients) ----------
export interface RoomView {
  code: string;
  status: Room['status'];
  players: Pick<RoomPlayer, 'id' | 'name' | 'isBot' | 'isHost' | 'connected'>[];
  settings: RoomSettings;
  youId: PlayerId;
}
```

## 5. Socket events (`shared/src/protocol.ts`)

Client→server events use Socket.IO **acknowledgement callbacks** that return `{ ok: true, ... } | { ok: false, error: ErrorCode }`. Rejected moves get an error back only to the sender, with no broadcast.

### Client → Server

| Event                 | Payload                                   | Ack result                         | Notes                                    |
| --------------------- | ----------------------------------------- | ---------------------------------- | ---------------------------------------- |
| `room:create`         | `{ name }`                                | `{ code, playerId, sessionToken }` | Creator becomes host                     |
| `room:join`           | `{ code, name }`                          | `{ code, playerId, sessionToken }` | Fails if full, started, or not found     |
| `room:rejoin`         | `{ code, sessionToken }`                  | `{ playerId }`                     | Used after a refresh; rebinds the socket |
| `room:leave`          | —                                         | `{}`                               | In a game, a bot takes over the seat     |
| `room:addBot`         | —                                         | `{ playerId }`                     | Host only, lobby only                    |
| `room:removeBot`      | `{ playerId }`                            | `{}`                               | Host only                                |
| `room:updateSettings` | `Partial<RoomSettings>`                   | `{}`                               | Host only                                |
| `game:start`          | —                                         | `{}`                               | Host only, needs 2+ players              |
| `game:play`           | `{ cardId, chosenColor?, callLastCard? }` | `{}`                               |                                          |
| `game:draw`           | —                                         | `{}`                               |                                          |
| `game:pass`           | —                                         | `{}`                               | Only after drawing                       |
| `game:callLastCard`   | —                                         | `{}`                               |                                          |
| `game:catch`          | `{ targetId }`                            | `{}`                               | Wrong catch is rejected with no penalty  |
| `game:rematch`        | —                                         | `{}`                               | Host only, after `finished`; same seats  |

### Server → Client

| Event         | Payload                         | When                                                                                                           |
| ------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `room:state`  | `RoomView`                      | Any lobby or player change (join, leave, connected flag, host change)                                          |
| `game:state`  | `ClientGameView`                | After every applied action, **personalized for each socket**                                                   |
| `game:events` | `GameEvent[]`                   | Alongside `game:state`, for the log and animations (identical for everyone: events never contain hidden cards) |
| `game:over`   | `{ winnerId, finalHandCounts }` | Round ends                                                                                                     |
| `room:closed` | `{ reason }`                    | Room cleaned up or host closed it                                                                              |

Server errors (`ServerErrorCode` in `shared/src/protocol.ts`): `BAD_PAYLOAD`, `ROOM_NOT_FOUND`, `ROOM_FULL`, `GAME_IN_PROGRESS`, `ALREADY_IN_ROOM`, `NOT_IN_ROOM`, `NOT_HOST`, `NOT_A_BOT`, `INVALID_SETTINGS`, `INVALID_SESSION`, `NOT_ENOUGH_PLAYERS`, `GAME_NOT_STARTED`, `INTERNAL_ERROR`. Engine errors (`EngineErrorCode` in `shared/src/types.ts`): `NOT_IN_GAME`, `GAME_OVER`, `NOT_YOUR_TURN`, `CARD_NOT_IN_HAND`, `ILLEGAL_CARD`, `MUST_PLAY_DRAWN_CARD`, `WILD_FOUR_NOT_ALLOWED`, `COLOR_REQUIRED`, `ALREADY_DRAWN`, `MUST_DRAW_FIRST`, `CANNOT_CALL`, `INVALID_CATCH`.

### Disconnects and reconnects

- On socket `disconnect`: set `connected=false`, broadcast `room:state`, and start a grace timer.
  - **Lobby**: remove the player after 60 s.
  - **In game**: when it is their turn, `BotRunner` plays for them once they have been offline ~15 s (a rejoin cancels it). They keep their seat until the game ends.
- On `room:rejoin` with a valid token, re-attach the socket and immediately send `room:state` and `game:state`.
- Empty or idle rooms are deleted after 30 min (checked by `RoomManager`).

## 6. Milestones

Each milestone ends with green tests and a commit.

**M0: Scaffolding (½ day)**
npm workspaces, `tsconfig.base.json` (strict), ESLint + Prettier, Vitest projects, and GitHub Actions CI (typecheck, lint, test, build). Placeholder packages that import each other.

**M1: Game engine in `/shared` (2–3 days, most important)**
Types, deck, seeded RNG, `isPlayable`, `createGame`, and `applyAction` covering all card effects, the draw-then-play/pass flow, the Last Card call and catch, reshuffling, and winning. Plus `toClientView` redaction.
Tests: every rule in section 2, 2-player Reverse, Wild Draw Four legality, reshuffle when the deck runs out, an invariant test (108 cards in total after any random action sequence), and a check that redaction never leaks other hands.

**M2: Server rooms and lobby (1–2 days)**
`RoomManager`, 6-letter codes, create/join/leave/settings, sessions, zod validation, and typed Socket.IO.
Integration tests run a real server and several `socket.io-client`s.

**M3: Server gameplay (1 day)**
Wire `game:*` events to the engine, send personalized broadcasts, handle rematch.
Integration test: a full scripted game with a fixed seed, asserting that no client ever receives another player's cards.

**M4: Client, a playable but plain UI (2–3 days)**
Home (create or join with a code), Lobby (player list, add bot, start), Game (hand, opponents with card counts, discard and draw piles, color picker, Last Card and Catch buttons, event log). Zustand store fed by `room:state` and `game:state`.

**M5: Reconnect and resilience (1 day)**
sessionStorage seat (per tab), automatic `room:rejoin` on load or reconnect, connected indicators, disconnect grace timers, idle-room cleanup.
Test: drop a socket mid-game, reconnect, and check that the state is identical.

**M6: Bots (1 day)**
`chooseBotAction`: prefer matching color, keep Wilds for later, pick the color it holds most of, always call Last Card, and catch opponents with some probability. `BotRunner` adds a 1.6–2.4 s delay so people can follow each move. Also covers disconnected and left players, and pauses when no human is connected. Handlers share a `ServerContext` (`io`, `rooms`, `bots`, `publishGame`) so every game change is broadcast and then lets bots react.
Test: bot-only games with many seeds always finish without errors.

**M7: Polish and portfolio (2+ days)**
Card animations (Framer Motion), responsive and mobile layout, sounds (toggleable), an accessible keyboard flow, and a README with a GIF and architecture diagram. Deploy as a single service (for example Render or Fly.io) with a live demo link. Optional: Playwright e2e test with two browser contexts.

Done so far: a full visual design and a README.

- **Palette:** four gradient card colors (Ember, Sunburst, Jade, Lagoon) on a midnight backdrop with drifting color glows and film grain. Fredoka is used for display text and Nunito for body text.
- **Cards and table:** glossy cards with corner indices, and a felt table whose halo follows the active color, with a rotating direction ring.
- **Seats and dialogs:** glass panels and avatars, a color wheel, and a game-over screen with standings and confetti.
- **Animation:** done with `motion`. Cards deal into a fanned hand, played cards fly to a tossed pile (shared `layoutId`), and the current player's seat gets a spinning gradient border. `MotionConfig reducedMotion="user"` honours "reduce motion".
- **Sound and controls:** synthesized Web Audio sounds with a mute toggle remembered per browser, keyboard shortcuts (1–9, D, P, L, C), and a compact phone layout.
- **Deployed:** on Render's free plan from `render.yaml`, at https://last-card-qc73.onrender.com. Every push to `main` redeploys it.

**Stretch goals:** scoring over multiple rounds, house rules (stacking, 7-0 swapping), Wild Draw Four challenge, spectators, in-room chat, and Redis-backed rooms for horizontal scaling.

## 7. Verification (whole project)

- `npm test` at the root runs the engine, server and client test suites.
- `npm run dev` runs the server and the Vite client together. Open 2–3 browser windows, join one room, play a full game, refresh one window mid-game and confirm it resumes.
- In DevTools → Network → WS frames, confirm no frame contains another player's cards.
