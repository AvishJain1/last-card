import type { OpponentView, PublicPlayer } from '@last-card/shared';
import { AnimatePresence, motion } from 'motion/react';
import { CardBack } from './Card';
import { Avatar } from './ui';

export function OpponentSeat({
  opponent,
  player,
  seat,
  isTurn,
  lift = 0,
}: {
  opponent: OpponentView;
  player: PublicPlayer | undefined;
  seat: number;
  isTurn: boolean;
  /** Raises the seat a little so the seats form an arc around the table. */
  lift?: number;
}) {
  const shown = Math.min(opponent.handCount, 5);
  const offline = player?.connected === false;
  const onLastCard = opponent.handCount === 1;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: offline ? 0.55 : 1, y: -lift, scale: isTurn ? 1.06 : 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      className="relative rounded-2xl p-[2px]"
    >
      {/* Spinning gradient border on the player whose turn it is */}
      {isTurn && (
        <motion.div
          aria-hidden="true"
          className="absolute inset-0 rounded-2xl bg-[conic-gradient(from_0deg,var(--color-sun-1),var(--color-ember-2),var(--color-lagoon-2),var(--color-jade-2),var(--color-sun-1))] blur-[1px]"
          animate={{ rotate: 360 }}
          transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
          style={{ maskImage: 'radial-gradient(white, white)' }}
        />
      )}
      <div className="relative flex min-w-[100px] flex-col sm:min-w-28 items-center gap-1.5 overflow-hidden rounded-[14px] bg-night-900/85 px-2 pt-2 pb-2.5 sm:px-3 shadow-glass ring-1 ring-white/10 backdrop-blur-xl">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <Avatar name={player?.name ?? '?'} seat={seat} size="sm" />
          <span className="max-w-16 truncate sm:max-w-24 font-display text-sm font-semibold">
            {player?.name ?? 'Player'}
          </span>
          {player?.isBot && (
            <span className="hidden rounded-md bg-lagoon-2/20 px-1.5 text-[10px] font-bold tracking-wider text-lagoon-1 sm:inline">
              BOT
            </span>
          )}
          {offline && (
            <span className="rounded-md bg-white/10 px-1.5 text-[10px] font-bold tracking-wider text-slate-300">
              OFFLINE
            </span>
          )}
        </div>
        <div className="flex h-[54px] items-end" aria-hidden="true">
          <AnimatePresence initial={false}>
            {Array.from({ length: shown }, (_, i) => (
              <motion.div
                key={i}
                initial={{ y: -30, opacity: 0, scale: 0.6 }}
                animate={{ y: 0, opacity: 1, scale: 1, rotate: (i - (shown - 1) / 2) * 6 }}
                exit={{ y: 30, opacity: 0, scale: 0.6 }}
                transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                style={{ marginLeft: i === 0 ? 0 : -24 }}
              >
                <CardBack size="sm" />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-300">
          <motion.span
            key={opponent.handCount}
            initial={{ scale: 1.6, color: '#fff38a' }}
            animate={{ scale: 1, color: '#cbd5e1' }}
            className="font-display font-semibold"
          >
            {opponent.handCount} card{opponent.handCount === 1 ? '' : 's'}
          </motion.span>
          {isTurn && !offline && (
            <span className="flex gap-0.5" aria-label="Thinking">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="h-1 w-1 rounded-full bg-sun-1"
                  animate={{ opacity: [0.2, 1, 0.2] }}
                  transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                />
              ))}
            </span>
          )}
        </div>
        <AnimatePresence>
          {onLastCard && opponent.calledLastCard && (
            <motion.span
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: -6 }}
              exit={{ scale: 0 }}
              className="absolute top-1 -right-1 rounded-md bg-[linear-gradient(180deg,var(--color-sun-1),var(--color-sun-3))] px-1.5 py-0.5 font-display text-[10px] font-bold text-night-950 shadow"
            >
              Last card!
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
