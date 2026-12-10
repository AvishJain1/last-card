import type { ClientGameView, RoomView } from '@last-card/shared';
import { useState } from 'react';
import { Card, CardBack } from '../components/Card';
import { ColorPicker } from '../components/ColorPicker';
import { EventLog } from '../components/EventLog';
import { OpponentSeat } from '../components/OpponentSeat';
import { Button, Panel } from '../components/ui';
import { colorText } from '../lib/cards';
import { navigate } from '../lib/router';
import { actions, useGame } from '../store/gameStore';

export function GamePage({ room, game }: { room: RoomView; game: ClientGameView }) {
  const log = useGame((s) => s.log);
  const gameOver = useGame((s) => s.gameOver);
  const busy = useGame((s) => s.busy);
  const [pickingFor, setPickingFor] = useState<string | null>(null);

  const players = room.players;
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? 'Player';
  const me = game.you;
  const myTurn = game.phase === 'playing' && game.currentPlayerId === me.id;
  const playable = new Set(me.playableCardIds);
  const isHost = players.find((p) => p.id === room.youId)?.isHost ?? false;

  // You may call "Last Card!" before playing your second-to-last card, or right after if you forgot.
  const canCall =
    game.phase === 'playing' &&
    ((myTurn && me.hand.length === 2 && !me.calledLastCard) || game.lastCardVulnerable === me.id);
  const catchable =
    game.phase === 'playing' && game.lastCardVulnerable && game.lastCardVulnerable !== me.id
      ? game.lastCardVulnerable
      : null;

  function playCard(cardId: string) {
    const card = me.hand.find((c) => c.id === cardId);
    if (!card || !playable.has(cardId) || busy) return;
    if (card.kind === 'wild' || card.kind === 'wild4') setPickingFor(cardId);
    else void actions.play(cardId);
  }

  async function leave() {
    await actions.leaveRoom();
    navigate('/');
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-4 px-4 py-4">
      <header className="flex items-center justify-between text-sm text-slate-400">
        <span>
          Room <span className="font-mono text-slate-200">{room.code}</span>
        </span>
        <span aria-live="polite" className="font-semibold text-slate-100">
          {game.phase === 'finished'
            ? `${game.winnerId === me.id ? 'You' : nameOf(game.winnerId ?? '')} won!`
            : myTurn
              ? 'Your turn'
              : `${nameOf(game.currentPlayerId)}'s turn`}
        </span>
        <button type="button" onClick={leave} className="hover:text-red-400">
          Leave
        </button>
      </header>

      {/* Opponents, in seat order starting after you */}
      <section aria-label="Opponents" className="flex flex-wrap justify-center gap-3">
        {orderAfterYou(game).map((opponent) => (
          <OpponentSeat
            key={opponent.id}
            opponent={opponent}
            player={players.find((p) => p.id === opponent.id)}
            isTurn={game.phase === 'playing' && game.currentPlayerId === opponent.id}
          />
        ))}
      </section>

      {/* Table centre: draw pile, discard pile, current color and direction */}
      <section aria-label="Table" className="flex flex-col items-center gap-3 py-4">
        <div className="flex items-end gap-6">
          <button
            type="button"
            onClick={() => void actions.draw()}
            disabled={!myTurn || game.turn.hasDrawn || busy}
            className="rounded-2xl transition enabled:hover:-translate-y-1 disabled:cursor-not-allowed"
            aria-label={`Draw a card (${game.drawPileCount} left)`}
          >
            <CardBack size="lg" label={`Draw pile, ${game.drawPileCount} cards`} />
          </button>
          <Card card={game.topCard} size="lg" shownColor={game.activeColor} />
        </div>
        <p className="text-sm text-slate-300">
          Color:{' '}
          <span
            className={`font-bold capitalize ${game.activeColor ? colorText[game.activeColor] : ''}`}
          >
            {game.activeColor ?? 'any'}
          </span>{' '}
          · Direction {game.direction === 1 ? '↻' : '↺'} · {game.drawPileCount} in deck
        </p>
      </section>

      {/* Actions */}
      <section aria-label="Actions" className="flex flex-wrap items-center justify-center gap-3">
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
        <Button onClick={() => void actions.callLastCard()} disabled={!canCall || busy}>
          Last Card!
        </Button>
        {catchable && (
          <Button
            variant="danger"
            onClick={() => void actions.catchPlayer(catchable)}
            disabled={busy}
          >
            Catch {nameOf(catchable)}!
          </Button>
        )}
      </section>

      {/* Your hand */}
      <section aria-label="Your hand" className="flex flex-col items-center gap-2">
        <h2 className="text-sm text-slate-400">
          Your hand · {me.hand.length} card{me.hand.length === 1 ? '' : 's'}
          {me.calledLastCard && me.hand.length === 1 && (
            <span className="ml-1 font-bold text-amber-300">· Last card called</span>
          )}
        </h2>
        <div className="flex max-w-full flex-wrap justify-center gap-2 pt-3">
          {me.hand.map((card) => (
            <Card
              key={card.id}
              card={card}
              onClick={() => playCard(card.id)}
              disabled={!playable.has(card.id) || busy}
              highlighted={card.id === game.turn.drawnCardId}
            />
          ))}
        </div>
      </section>

      <EventLog log={log} players={players} youId={me.id} />

      {game.phase === 'finished' && (
        <Panel className="text-center">
          <h2 className="text-2xl font-black text-amber-400">
            {game.winnerId === me.id ? 'You won!' : `${nameOf(game.winnerId ?? '')} won!`}
          </h2>
          {gameOver && (
            <ul className="mt-2 text-sm text-slate-300">
              {Object.entries(gameOver.finalHandCounts)
                .filter(([id]) => id !== gameOver.winnerId)
                .map(([id, count]) => (
                  <li key={id}>
                    {id === me.id ? 'You' : nameOf(id)}: {count} card{count === 1 ? '' : 's'} left
                  </li>
                ))}
            </ul>
          )}
          <div className="mt-4 flex justify-center gap-3">
            {isHost ? (
              <Button onClick={() => void actions.rematch()} disabled={busy}>
                Play again
              </Button>
            ) : (
              <p className="text-slate-400">Waiting for the host to start another game…</p>
            )}
            <Button variant="secondary" onClick={leave}>
              Leave
            </Button>
          </div>
        </Panel>
      )}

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
    </main>
  );
}

/** Opponents in play order, starting with the player after you. */
function orderAfterYou(game: ClientGameView) {
  const mySeat = game.seatOrder.indexOf(game.you.id);
  const ordered = [...game.seatOrder.slice(mySeat + 1), ...game.seatOrder.slice(0, mySeat)];
  return ordered
    .map((id) => game.opponents.find((o) => o.id === id))
    .filter((o): o is NonNullable<typeof o> => Boolean(o));
}
