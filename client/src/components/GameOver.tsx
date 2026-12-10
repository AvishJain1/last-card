import type { ClientGameView, GameOverPayload, RoomView } from '@last-card/shared';
import confetti from 'canvas-confetti';
import { motion } from 'motion/react';
import { useEffect } from 'react';
import { palette } from '../lib/cards';
import { CardBack } from './Card';
import { Avatar, Button } from './ui';

export function GameOver({
  room,
  game,
  gameOver,
  busy,
  onRematch,
  onLeave,
}: {
  room: RoomView;
  game: ClientGameView;
  gameOver: GameOverPayload | null;
  busy: boolean;
  onRematch: () => void;
  onLeave: () => void;
}) {
  const youWon = game.winnerId === game.you.id;
  const winner = room.players.find((p) => p.id === game.winnerId);
  const isHost = room.players.find((p) => p.id === room.youId)?.isHost ?? false;
  const seatOf = (id: string) => room.players.findIndex((p) => p.id === id);

  useEffect(() => {
    if (!youWon) return;
    const colors = Object.values(palette).flatMap((c) => [c.light, c.main]);
    const fire = (x: number, angle: number) =>
      confetti({
        particleCount: 90,
        spread: 70,
        angle,
        origin: { x, y: 0.75 },
        colors,
        disableForReducedMotion: true,
      });
    fire(0.15, 60);
    fire(0.85, 120);
    const t = setTimeout(
      () =>
        confetti({
          particleCount: 140,
          spread: 120,
          origin: { y: 0.4 },
          colors,
          disableForReducedMotion: true,
        }),
      400,
    );
    return () => clearTimeout(t);
  }, [youWon]);

  const standings = gameOver
    ? Object.entries(gameOver.finalHandCounts).sort(([, a], [, b]) => a - b)
    : [];

  return (
    <motion.div
      className="fixed inset-0 z-30 flex items-center justify-center bg-night-950/60 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <motion.section
        aria-labelledby="game-over-title"
        className="w-full max-w-sm rounded-3xl bg-night-900/90 p-6 text-center shadow-glass ring-1 ring-white/10"
        initial={{ scale: 0.7, y: 40, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.15 }}
      >
        <motion.div
          aria-hidden="true"
          className="mx-auto mb-3 flex justify-center text-6xl"
          initial={{ rotate: -30, scale: 0 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 12, delay: 0.3 }}
        >
          {youWon ? '🏆' : <CardBack size="md" />}
        </motion.div>
        <h2 id="game-over-title" className="font-display text-3xl font-bold">
          <span className="text-gradient-sun">
            {youWon ? 'You won!' : `${winner?.name ?? 'Someone'} won!`}
          </span>
        </h2>
        {standings.length > 0 && (
          <ol className="mt-4 flex flex-col gap-1.5 text-left">
            {standings.map(([id, count], i) => {
              const player = room.players.find((p) => p.id === id);
              const name = id === game.you.id ? 'You' : (player?.name ?? 'Player');
              return (
                <motion.li
                  key={id}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + i * 0.07 }}
                  className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2"
                >
                  <span className="w-4 font-display text-slate-400">{i + 1}</span>
                  <Avatar name={player?.name ?? '?'} seat={seatOf(id)} size="sm" />
                  <span className="flex-1 truncate">{name}</span>
                  <span className="font-display text-sm text-slate-300">
                    {count === 0 ? 'Winner' : `${count} card${count === 1 ? '' : 's'} left`}
                  </span>
                </motion.li>
              );
            })}
          </ol>
        )}
        <div className="mt-6 flex flex-col gap-2">
          {isHost ? (
            <Button onClick={onRematch} disabled={busy} shine>
              Play again
            </Button>
          ) : (
            <p className="text-slate-400">Waiting for the host to start another game…</p>
          )}
          <Button variant="secondary" onClick={onLeave}>
            Leave
          </Button>
        </div>
      </motion.section>
    </motion.div>
  );
}
