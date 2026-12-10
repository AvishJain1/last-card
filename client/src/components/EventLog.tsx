import type { PublicPlayer } from '@last-card/shared';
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
    <section aria-label="Game log" className="rounded-xl bg-slate-800/60 p-3 text-sm">
      <h2 className="mb-1 text-xs font-semibold tracking-wide text-slate-400 uppercase">Log</h2>
      <ol aria-live="polite" className="flex flex-col gap-0.5">
        {recent.map((entry, i) => (
          <li key={entry.key} className={i === 0 ? 'text-slate-100' : 'text-slate-400'}>
            {describeEvent(entry.event, players, youId)}
          </li>
        ))}
      </ol>
    </section>
  );
}
