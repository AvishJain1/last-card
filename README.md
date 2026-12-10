# Last Card

A real-time multiplayer card game for 2–6 players. Match the color or number, play action cards to disrupt your friends, and empty your hand first. Remember to call **"Last Card!"** before you're down to one card, or someone can catch you.

Play with friends using a 6-letter room code, fill empty seats with bots, and pick up where you left off if your page refreshes.

**▶ Play it live: [last-card-qc73.onrender.com](https://last-card-qc73.onrender.com)**
<sub>(Free hosting: the first visit after a quiet spell takes 30–60 s to wake the server.)</sub>

![CI](https://github.com/AvishJain1/last-card/actions/workflows/ci.yml/badge.svg)

<p align="center">
  <img src="docs/screenshot-game.jpg" alt="A game in progress against three bots" width="720" />
</p>

<p align="center">
  <img src="docs/screenshot-home.jpg" alt="Home screen" width="440" />
  &nbsp;
  <img src="docs/screenshot-mobile.jpg" alt="The game on a phone" width="200" />
</p>

## Features

- **Full rules:** number cards, Skip, Reverse, Draw Two, Wild and Wild Draw Four. Calling "Last Card!" and catching players who forget are both enforced. The discard pile is reshuffled when the deck runs out.
- **Rooms:** create a room, share the link or code, and the host starts when 2–6 players are in.
- **Bots:** fill seats with bots that play sensible cards, call "Last Card!" and sometimes catch you. A bot also stands in for a player who drops offline on their turn.
- **Reconnects:** refresh the page or lose your connection, and you get your seat and hand back.
- **Server-authoritative:** the server checks every move and never sends anyone else's cards to your browser.
- **Polished feel:** glossy gradient cards, animated deals and plays, a glowing table that follows the active color, confetti, optional sound effects, keyboard shortcuts and a phone layout. Animation respects "reduce motion" settings.

### Keyboard shortcuts

| Key   | Action                            |
| ----- | --------------------------------- |
| `1–9` | Play that card from your hand     |
| `D`   | Draw a card                       |
| `P`   | Pass (after drawing)              |
| `L`   | Call "Last Card!"                 |
| `C`   | Catch a player who forgot to call |
| `Esc` | Close the color picker            |

## How it works

```mermaid
flowchart LR
  subgraph Browser["Browser (React)"]
    UI[Pages and components] --> Store[zustand store]
  end
  subgraph Server["Server (Node + Socket.IO)"]
    Handlers[Socket handlers<br/>zod validation] --> Rooms[RoomManager]
    Rooms --> Engine
    Bots[BotRunner] --> Engine
  end
  subgraph Shared["shared (pure TypeScript)"]
    Engine[Game engine<br/>applyAction] --> View[toClientView<br/>hides other hands]
    Strategy[Bot strategy]
  end
  Store -- "actions: play, draw, call…" --> Handlers
  View -- "your personal view + events" --> Store
  Bots --> Strategy
```

1. **The engine is a pure function.** `applyAction(state, playerId, action)` returns the next state plus a list of events, or an error. It never changes its input and has no network code, which makes it easy to test.
2. **Every player gets their own view.** After each move, the server turns the full game state into a per-player view: your cards, but only card _counts_ for everyone else. Cheating by reading network traffic is impossible.
3. **Bots are ordinary players.** A bot receives the same view a human does and picks a move with `chooseBotAction`. The server's `BotRunner` adds a short, human-feeling delay.

## Project layout

```
shared/   Game rules, engine, bot strategy, types and the socket protocol
server/   Express + Socket.IO: rooms, reconnects, bots, validation
client/   React 19 + Vite + Tailwind v4 + motion
docs/     Screenshots
PLAN.md   Design notes and the milestone plan
```

## Running it locally

You need Node 24 (see `.nvmrc`).

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5173. Open a second browser window (or a private window) to join as another player, or add bots from the lobby.

### Checks

```bash
npm test
```

```bash
npm run typecheck && npm run lint && npm run format:check
```

The tests include unit tests for the rules, a test that plays thousands of random moves while checking no cards are ever lost or duplicated, 50 complete bot-only games, and end-to-end tests that drive real Socket.IO connections.

### Production build

```bash
npm run build && NODE_ENV=production PORT=3000 npm start
```

This serves the built client and the game server together on one port, at http://localhost:3000.

### Deploying

The live demo runs on [Render](https://render.com) from [`render.yaml`](render.yaml): a single free web service. Every push to `main` redeploys it. Rooms are kept in memory, so they reset when the service restarts or sleeps.

## Tech stack

TypeScript everywhere · React 19 · Vite · Tailwind CSS v4 · motion · zustand · Node · Express 5 · Socket.IO · zod · Vitest · ESLint · Prettier · GitHub Actions.
