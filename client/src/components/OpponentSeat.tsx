import type { OpponentView, PublicPlayer } from '@last-card/shared';
import { CardBack } from './Card';

export function OpponentSeat({
  opponent,
  player,
  isTurn,
}: {
  opponent: OpponentView;
  player: PublicPlayer | undefined;
  isTurn: boolean;
}) {
  const shown = Math.min(opponent.handCount, 7);
  return (
    <div
      className={`flex min-w-28 flex-col items-center gap-2 rounded-xl px-3 py-2 ${
        isTurn ? 'bg-amber-400/15 ring-2 ring-amber-400' : 'bg-slate-800/60'
      }`}
    >
      <div className="flex items-center gap-1.5 text-sm font-semibold">
        <span
          className={`h-2 w-2 rounded-full ${player?.connected === false ? 'bg-slate-500' : 'bg-emerald-400'}`}
          title={player?.connected === false ? 'Offline' : 'Online'}
        />
        <span className="max-w-24 truncate">{player?.name ?? 'Player'}</span>
        {player?.isBot && <span className="text-xs text-sky-300">bot</span>}
      </div>
      <div className="flex h-14 -space-x-7" aria-hidden="true">
        {Array.from({ length: shown }, (_, i) => (
          <CardBack key={i} size="sm" />
        ))}
      </div>
      <div className="text-xs text-slate-300">
        {opponent.handCount} card{opponent.handCount === 1 ? '' : 's'}
        {opponent.calledLastCard && opponent.handCount === 1 && (
          <span className="ml-1 font-bold text-amber-300">· Last card!</span>
        )}
      </div>
    </div>
  );
}
