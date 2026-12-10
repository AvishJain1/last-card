import type { PublicPlayer } from '@last-card/shared';
import { AnimatePresence, motion } from 'motion/react';
import { describeEvent } from '../lib/cards';
import type { LogEntry } from '../store/gameStore';

export function EventLog({
  log,
  players,
  youId,
}: {
  log: LogEntry[];
  players: PublicPlayer[];
  youId: string;
}) {
  const recent = log.slice(-8).reverse();
  return (
    <section
      aria-label="Game log"
      className="rounded-2xl bg-night-900/55 p-4 text-sm shadow-glass ring-1 ring-white/10 backdrop-blur-xl"
    >
      <h2 className="mb-2 font-display text-xs font-semibold tracking-[0.2em] text-slate-400 uppercase">
        Log
      </h2>
      <ol aria-live="polite" className="flex flex-col gap-1">
        <AnimatePresence initial={false}>
          {recent.map((entry, i) => (
            <motion.li
              key={entry.key}
              layout
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: i === 0 ? 1 : Math.max(0.35, 0.85 - i * 0.1), x: 0 }}
              exit={{ opacity: 0 }}
              className={i === 0 ? 'font-semibold text-white' : 'text-slate-300'}
            >
              {describeEvent(entry.event, players, youId)}
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
    </section>
  );
}
