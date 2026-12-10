import type { Card as CardData, Color } from '@last-card/shared';
import { cardName, cardSymbol, colorClasses } from '../lib/cards';

type Size = 'sm' | 'md' | 'lg';

const sizes: Record<Size, string> = {
  sm: 'h-14 w-10 text-lg rounded-md',
  md: 'h-24 w-16 text-3xl rounded-xl',
  lg: 'h-32 w-22 text-5xl rounded-2xl',
};

interface CardProps {
  card: CardData;
  size?: Size;
  /** For a Wild on the discard pile: the color that was chosen. */
  shownColor?: Color | null;
  onClick?: () => void;
  disabled?: boolean;
  highlighted?: boolean;
}

export function Card({ card, size = 'md', shownColor, onClick, disabled, highlighted }: CardProps) {
  const color = 'color' in card ? card.color : shownColor;
  const background = color
    ? colorClasses[color]
    : 'bg-[conic-gradient(var(--color-red-600)_0_25%,var(--color-amber-400)_0_50%,var(--color-emerald-600)_0_75%,var(--color-sky-600)_0)]';
  const face = (
    <span className="flex h-full w-full items-center justify-center">
      <span className="flex h-[70%] w-[80%] -rotate-12 items-center justify-center rounded-[50%] bg-white/90 font-black text-slate-900 shadow-inner">
        {cardSymbol(card)}
      </span>
    </span>
  );
  const base = `${sizes[size]} ${background} shrink-0 border-4 border-white shadow-md select-none`;

  if (!onClick) {
    return (
      <div className={base} role="img" aria-label={cardName(card)}>
        {face}
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={cardName(card)}
      className={`${base} transition focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
        disabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer hover:-translate-y-3'
      } ${highlighted ? '-translate-y-2 ring-4 ring-amber-300' : ''}`}
    >
      {face}
    </button>
  );
}

export function CardBack({ size = 'md', label }: { size?: Size; label?: string }) {
  return (
    <div
      role="img"
      aria-label={label ?? 'Face-down card'}
      className={`${sizes[size]} flex shrink-0 items-center justify-center border-4 border-white bg-slate-900 shadow-md`}
    >
      {size === 'sm' ? (
        <span className="h-3/5 w-3/5 -rotate-12 rounded-[50%] bg-amber-400/80" />
      ) : (
        <span className="-rotate-12 text-[0.5em] font-black text-amber-400">LAST CARD</span>
      )}
    </div>
  );
}
