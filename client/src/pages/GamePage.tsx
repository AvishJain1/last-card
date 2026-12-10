import type { Card as CardData, ClientGameView, RoomView } from '@last-card/shared';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { ColorPicker } from '../components/ColorPicker';
import { EventLog } from '../components/EventLog';
import { GameOver } from '../components/GameOver';
import { Hand } from '../components/Hand';
import { OpponentSeat } from '../components/OpponentSeat';
import { TableCenter } from '../components/TableCenter';
import { Button } from '../components/ui';
import { palette } from '../lib/cards';
import { navigate } from '../lib/router';
import { setSoundEnabled, sfx, useSoundEnabled } from '../lib/sound';
import { isTutorialOpen, openTutorial } from '../lib/tutorial';
import { actions, useGame } from '../store/gameStore';

export function GamePage({ room, game }: { room: RoomView; game: ClientGameView }) {
  const log = useGame((s) => s.log);
  const gameOver = useGame((s) => s.gameOver);
  const busy = useGame((s) => s.busy);
  const soundOn = useSoundEnabled();
  const [pickingFor, setPickingFor] = useState<string | null>(null);

  const players = room.players;
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? 'Player';
  const seatOf = (id: string) =>
    Math.max(
      0,
      players.findIndex((p) => p.id === id),
    );
  const me = game.you;
  const myTurn = game.phase === 'playing' && game.currentPlayerId === me.id;
  const playable = new Set(me.playableCardIds);

  // You may call "Last Card!" before playing your second-to-last card, or right after if you forgot.
  const canCall =
    game.phase === 'playing' &&
    ((myTurn && me.hand.length === 2 && !me.calledLastCard) || game.lastCardVulnerable === me.id);
  const catchable =
    game.phase === 'playing' && game.lastCardVulnerable && game.lastCardVulnerable !== me.id
      ? game.lastCardVulnerable
      : null;
  const canDraw = myTurn && !game.turn.hasDrawn && !busy;
  const canPass = myTurn && game.turn.hasDrawn && !busy;

  // Recent discards, so the pile looks like a real tossed stack.
  const pile = usePileHistory(game.topCard);
  // Which cards were in your hand on the previous render: those fly from your hand to the pile.
  const handIds = new Set(me.hand.map((c) => c.id));
  const previousHand = usePreviousHand(me.hand);
  const fromYourHand = (id: string) => previousHand.has(id) && !handIds.has(id);

  useGameSounds(me.id, myTurn);

  function playCard(cardId: string) {
    const card = me.hand.find((c) => c.id === cardId);
    if (!card || !playable.has(cardId) || busy || !myTurn) return;
    if (card.kind === 'wild' || card.kind === 'wild4') setPickingFor(cardId);
    else void actions.play(cardId);
  }

  async function leave() {
    await actions.leaveRoom();
    navigate('/');
  }

  // Keyboard: 1–9 play that card, D draw, P pass, L "Last Card!", C catch.
  const keyState = { me, canDraw, canPass, canCall, catchable, busy, pickingFor };
  const keys = useRef(keyState);
  const playRef = useRef(playCard);
  useEffect(() => {
    keys.current = keyState;
    playRef.current = playCard;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = keys.current;
      if (k.pickingFor || isTutorialOpen() || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (/^[1-9]$/.test(key)) {
        const card = k.me.hand[Number(key) - 1];
        if (card) playRef.current(card.id);
      } else if (key === 'd' && k.canDraw) void actions.draw();
      else if (key === 'p' && k.canPass) void actions.pass();
      else if (key === 'l' && k.canCall && !k.busy) void actions.callLastCard();
      else if (key === 'c' && k.catchable && !k.busy) void actions.catchPlayer(k.catchable);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const opponents = orderAfterYou(game);
  const status =
    game.phase === 'finished'
      ? `${game.winnerId === me.id ? 'You' : nameOf(game.winnerId ?? '')} won!`
      : myTurn
        ? 'Your turn'
        : `${nameOf(game.currentPlayerId)}'s turn`;
  const glow = game.activeColor ? palette[game.activeColor] : null;

  return (
    <LayoutGroup>
      <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-2 px-3 py-3 sm:px-5">
        <header className="flex items-center justify-between gap-2 text-sm">
          <span className="rounded-full bg-night-900/60 px-3 py-1.5 text-slate-400 ring-1 ring-white/10 backdrop-blur">
            Room{' '}
            <span className="font-mono font-semibold tracking-widest text-sun-1">{room.code}</span>
          </span>
          <AnimatePresence mode="popLayout">
            <motion.span
              key={status}
              aria-live="polite"
              initial={{ y: -16, opacity: 0, scale: 0.9 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 16, opacity: 0 }}
              className={`rounded-full px-4 py-1.5 font-display text-base font-semibold ${
                myTurn
                  ? 'bg-[linear-gradient(180deg,var(--color-sun-1),var(--color-sun-2)_50%,var(--color-sun-3))] text-night-950 shadow-[0_0_30px_-4px_var(--color-sun-2)]'
                  : 'bg-night-900/60 text-slate-100 ring-1 ring-white/10 backdrop-blur'
              }`}
            >
              {status}
            </motion.span>
          </AnimatePresence>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={openTutorial}
              aria-label="How to play"
              className="rounded-full px-2.5 py-1 font-display text-lg font-bold text-slate-300 hover:bg-white/10 hover:text-white"
            >
              ?
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundOn)}
              aria-label={soundOn ? 'Mute sounds' : 'Turn sounds on'}
              aria-pressed={soundOn}
              className="rounded-full p-2 text-lg text-slate-300 hover:bg-white/10 hover:text-white"
            >
              {soundOn ? '🔊' : '🔇'}
            </button>
            <button
              type="button"
              onClick={leave}
              className="rounded-full px-3 py-1.5 text-slate-300 hover:bg-ember-2/20 hover:text-ember-1"
            >
              Leave
            </button>
          </div>
        </header>

        {/* Opponents, in seat order starting after you, curved like seats around a table */}
        <section
          aria-label="Opponents"
          className="-mx-3 flex items-end justify-start gap-2 overflow-x-auto px-3 pt-3 pb-1 sm:justify-center sm:gap-3 [&>*:first-child]:ml-auto [&>*:last-child]:mr-auto"
        >
          {opponents.map((opponent, i) => {
            const mid = (opponents.length - 1) / 2;
            const lift = opponents.length > 2 ? (mid - Math.abs(i - mid)) * 10 : 0;
            return (
              <OpponentSeat
                key={opponent.id}
                opponent={opponent}
                player={players.find((p) => p.id === opponent.id)}
                seat={seatOf(opponent.id)}
                isTurn={game.phase === 'playing' && game.currentPlayerId === opponent.id}
                lift={lift}
              />
            );
          })}
        </section>

        <section aria-label="Table" className="flex flex-col items-center gap-2">
          <TableCenter
            game={game}
            pile={pile}
            fromYourHand={fromYourHand}
            canDraw={canDraw}
            onDraw={() => void actions.draw()}
          />
          <p className="flex items-center gap-2 text-sm text-slate-300">
            Color
            <motion.span
              key={game.activeColor ?? 'any'}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="rounded-full px-3 py-0.5 font-display font-semibold capitalize"
              style={
                glow
                  ? {
                      background: `linear-gradient(180deg, ${glow.light}, ${glow.main} 50%, ${glow.deep})`,
                      color: game.activeColor === 'yellow' ? '#060818' : 'white',
                      boxShadow: `0 0 18px -2px ${glow.main}`,
                    }
                  : { background: 'rgb(255 255 255 / 0.1)' }
              }
            >
              {game.activeColor ?? 'any'}
            </motion.span>
            <span className="text-slate-500">·</span>
            <span>{game.direction === 1 ? 'Clockwise ↻' : 'Counter-clockwise ↺'}</span>
          </p>
        </section>

        {/* Actions */}
        <section
          aria-label="Actions"
          className="flex min-h-12 flex-wrap items-center justify-center gap-3"
        >
          {myTurn && !game.turn.hasDrawn && (
            <Button variant="secondary" onClick={() => void actions.draw()} disabled={busy}>
              Draw
            </Button>
          )}
          {myTurn && game.turn.hasDrawn && (
            <Button variant="secondary" onClick={() => void actions.pass()} disabled={busy}>
              {game.turn.drawnCardId ? 'Keep it & pass' : 'Pass'}
            </Button>
          )}
          <Button
            onClick={() => void actions.callLastCard()}
            disabled={!canCall || busy}
            shine={canCall}
          >
            Last Card!
          </Button>
          <AnimatePresence>
            {catchable && (
              <motion.div
                initial={{ scale: 0, rotate: -12 }}
                animate={{ scale: [1, 1.08, 1], rotate: 0 }}
                exit={{ scale: 0 }}
                transition={{ scale: { repeat: Infinity, duration: 0.9 } }}
              >
                <Button
                  variant="danger"
                  onClick={() => void actions.catchPlayer(catchable)}
                  disabled={busy}
                >
                  Catch {nameOf(catchable)}!
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Your hand */}
        <section aria-label="Your hand" className="flex flex-col items-center">
          <h2 className="font-display text-sm text-slate-400">
            Your hand · {me.hand.length} card{me.hand.length === 1 ? '' : 's'}
            {me.calledLastCard && me.hand.length === 1 && (
              <span className="ml-1 font-bold text-sun-2">· Last card called</span>
            )}
          </h2>
          <Hand
            cards={me.hand}
            playableIds={playable}
            drawnCardId={game.turn.drawnCardId}
            disabled={busy || !myTurn}
            onPlay={playCard}
          />
          <p className="hidden text-xs text-slate-500 sm:block">
            Keys: <Kbd>1</Kbd>–<Kbd>9</Kbd> play · <Kbd>D</Kbd> draw · <Kbd>P</Kbd> pass ·{' '}
            <Kbd>L</Kbd> last card · <Kbd>C</Kbd> catch
          </p>
        </section>

        <EventLog log={log} players={players} youId={me.id} />

        <AnimatePresence>
          {game.phase === 'finished' && (
            <GameOver
              room={room}
              game={game}
              gameOver={gameOver}
              busy={busy}
              onRematch={() => void actions.rematch()}
              onLeave={leave}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {pickingFor && (
            <ColorPicker
              onCancel={() => setPickingFor(null)}
              onPick={(color) => {
                const cardId = pickingFor;
                setPickingFor(null);
                void actions.play(cardId, color);
              }}
            />
          )}
        </AnimatePresence>
      </main>
    </LayoutGroup>
  );
}

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-slate-300 ring-1 ring-white/10">
      {children}
    </kbd>
  );
}

/** The hand before the latest change (so a card that just left it can fly from there). */
function usePreviousHand(hand: CardData[]): Set<string> {
  const key = hand.map((c) => c.id).join(',');
  const [state, setState] = useState(() => ({ key, previous: new Set<string>(), current: hand }));
  if (state.key !== key) {
    const next = { key, previous: new Set(state.current.map((c) => c.id)), current: hand };
    setState(next);
    return next.previous;
  }
  return state.previous;
}

/** Keeps the last few top cards (a new game starts a fresh pile). */
function usePileHistory(top: CardData): CardData[] {
  const [pile, setPile] = useState<CardData[]>([top]);
  const last = pile.at(-1);
  if (last?.id !== top.id) {
    const next = pile.some((c) => c.id === top.id) ? [top] : [...pile, top].slice(-5);
    setPile(next);
    return next;
  }
  return pile;
}

/** Plays a sound for each new event, and a chime when your turn starts. */
function useGameSounds(youId: string, myTurn: boolean) {
  const log = useGame((s) => s.log);
  const seen = useRef(log.at(-1)?.key ?? 0);
  useEffect(() => {
    const fresh = log.filter((e) => e.key > seen.current);
    seen.current = log.at(-1)?.key ?? seen.current;
    for (const { event } of fresh.slice(-3)) {
      if (event.type === 'played') sfx.play();
      else if (event.type === 'drew') sfx.draw();
      else if (event.type === 'reversed') sfx.reverse();
      else if (event.type === 'lastCardCalled') sfx.call();
      else if (event.type === 'caught') sfx.caught();
      else if (event.type === 'gameOver') (event.winnerId === youId ? sfx.win : sfx.lose)();
    }
  }, [log, youId]);

  const wasMyTurn = useRef(myTurn);
  useEffect(() => {
    if (myTurn && !wasMyTurn.current) sfx.turn();
    wasMyTurn.current = myTurn;
  }, [myTurn]);
}

/** Opponents in play order, starting with the player after you. */
function orderAfterYou(game: ClientGameView) {
  const mySeat = game.seatOrder.indexOf(game.you.id);
  const ordered = [...game.seatOrder.slice(mySeat + 1), ...game.seatOrder.slice(0, mySeat)];
  return ordered
    .map((id) => game.opponents.find((o) => o.id === id))
    .filter((o): o is NonNullable<typeof o> => Boolean(o));
}
