import type { Card as CardData, Color } from '@last-card/shared';
import { motion, type HTMLMotionProps } from 'motion/react';
import {
  cardName,
  cardSizes,
  cardSymbol,
  faceGradient,
  palette,
  wildGradient,
  type CardSize,
} from '../lib/cards';

interface CardFaceProps {
  card: CardData;
  size?: CardSize;
  /** For a Wild on the discard pile: the color that was chosen (adds a glow ring). */
  shownColor?: Color | null;
}

/**
 * The look of one card: a pearly frame, a gradient face lit from the top-left,
 * a tilted white oval with the symbol, small corner indices and a glossy sheen.
 */
export function CardFace({ card, size = 'md', shownColor }: CardFaceProps) {
  const s = cardSizes[size];
  const isWild = !('color' in card);
  const color = 'color' in card ? card.color : null;
  const symbol = cardSymbol(card);
  const ring = isWild && shownColor ? palette[shownColor].main : null;
  const inkColor = color ? palette[color].deep : undefined;

  return (
    <div
      className="relative select-none"
      style={{
        width: s.w,
        height: s.h,
        borderRadius: s.radius,
        padding: size === 'sm' ? 2 : 4,
        background: 'linear-gradient(160deg, #ffffff 0%, #eef1fa 55%, #c9cfe3 100%)',
        boxShadow: ring
          ? `0 0 0 3px ${ring}, 0 0 26px 4px ${ring}aa, var(--shadow-card)`
          : 'var(--shadow-card)',
      }}
    >
      <div
        className="relative h-full w-full overflow-hidden"
        style={{
          borderRadius: s.radius - 3,
          background: color ? faceGradient(color) : wildGradient,
          boxShadow: 'inset 0 0 0 1px rgb(0 0 0 / 0.18), inset 0 -10px 18px rgb(0 0 0 / 0.25)',
        }}
      >
        {/* Centre oval */}
        <div
          className="absolute top-1/2 left-1/2 flex items-center justify-center rounded-[50%]"
          style={{
            width: '78%',
            height: '66%',
            transform: 'translate(-50%, -50%) rotate(-28deg)',
            background: isWild
              ? 'radial-gradient(circle at 40% 30%, #2a2f4a, #0b0d1c 70%)'
              : 'radial-gradient(circle at 40% 30%, #ffffff, #e8ecf7 70%, #cfd5e8)',
            boxShadow: 'inset 0 2px 6px rgb(0 0 0 / 0.25), 0 2px 6px rgb(0 0 0 / 0.25)',
          }}
        >
          <span
            className={`font-display leading-none font-bold ${isWild ? 'text-gradient-wild' : ''}`}
            style={{
              fontSize: s.symbol,
              transform: 'rotate(28deg)',
              color: inkColor,
              textShadow: isWild ? undefined : '0 2px 0 rgb(0 0 0 / 0.12)',
            }}
          >
            {symbol}
          </span>
        </div>

        {/* Corner indices */}
        {s.corner > 0 && (
          <>
            <span
              className="absolute top-1 left-1.5 font-display leading-none font-bold text-white"
              style={{ fontSize: s.corner, textShadow: '0 1px 2px rgb(0 0 0 / 0.5)' }}
            >
              {symbol}
            </span>
            <span
              className="absolute right-1.5 bottom-1 rotate-180 font-display leading-none font-bold text-white"
              style={{ fontSize: s.corner, textShadow: '0 1px 2px rgb(0 0 0 / 0.5)' }}
            >
              {symbol}
            </span>
          </>
        )}

        {/* Glossy sheen */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(135deg, rgb(255 255 255 / 0.5) 0%, rgb(255 255 255 / 0.12) 34%, transparent 36%, transparent 70%, rgb(0 0 0 / 0.12) 100%)',
          }}
        />
      </div>
    </div>
  );
}

interface CardProps extends CardFaceProps {
  onClick?: () => void;
  disabled?: boolean;
  /** Glows to show the card can be played. */
  playable?: boolean;
  highlighted?: boolean;
  layoutId?: string;
  motionProps?: HTMLMotionProps<'div'>;
}

/** A card that can be shown or clicked, with hover lift and a glow when playable. */
export function Card({
  card,
  size = 'md',
  shownColor,
  onClick,
  disabled,
  playable,
  highlighted,
  layoutId,
  motionProps,
}: CardProps) {
  const face = <CardFace card={card} size={size} shownColor={shownColor} />;
  const glow =
    playable || highlighted ? (
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1 rounded-[16px]"
        style={{
          boxShadow: `0 0 0 2px ${highlighted ? '#ffffff' : '#ffd84d'}, 0 0 12px 1px rgb(255 198 31 / 0.45)`,
        }}
        animate={{ opacity: [0.55, 1, 0.55] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
      />
    ) : null;

  if (!onClick) {
    return (
      <motion.div layoutId={layoutId} role="img" aria-label={cardName(card)} {...motionProps}>
        {face}
      </motion.div>
    );
  }
  return (
    <motion.div layoutId={layoutId} className="relative" {...motionProps}>
      <motion.button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={cardName(card)}
        whileHover={disabled ? undefined : { y: -22, scale: 1.08, rotate: 0 }}
        whileTap={disabled ? undefined : { scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
        className={`relative block rounded-[14px] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-sun-2 ${
          disabled ? 'cursor-not-allowed brightness-[0.72] saturate-[0.75]' : 'cursor-pointer'
        }`}
      >
        {glow}
        {face}
      </motion.button>
    </motion.div>
  );
}

/** The back of a card: deep indigo with fine diagonal stripes and the golden logo oval. */
export function CardBack({ size = 'md', label }: { size?: CardSize; label?: string }) {
  const s = cardSizes[size];
  return (
    <div
      role="img"
      aria-label={label ?? 'Face-down card'}
      className="relative shrink-0 select-none"
      style={{
        width: s.w,
        height: s.h,
        borderRadius: s.radius,
        padding: size === 'sm' ? 2 : 4,
        background: 'linear-gradient(160deg, #ffffff 0%, #eef1fa 55%, #c9cfe3 100%)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <div
        className="relative flex h-full w-full items-center justify-center overflow-hidden"
        style={{
          borderRadius: s.radius - 3,
          background:
            'repeating-linear-gradient(135deg, rgb(255 255 255 / 0.05) 0 6px, transparent 6px 12px), radial-gradient(120% 90% at 30% 15%, #3b3f9e 0%, #1c1f5e 55%, #0b0c2e 100%)',
          boxShadow: 'inset 0 0 0 1px rgb(0 0 0 / 0.25)',
        }}
      >
        <div
          className="flex items-center justify-center rounded-[50%]"
          style={{
            width: '74%',
            height: '58%',
            transform: 'rotate(-28deg)',
            background:
              'radial-gradient(circle at 40% 30%, var(--color-sun-1), var(--color-sun-2) 50%, var(--color-sun-3))',
            boxShadow: '0 0 18px rgb(255 198 31 / 0.35), inset 0 2px 4px rgb(255 255 255 / 0.5)',
          }}
        >
          {size !== 'sm' && (
            <span
              className="text-center font-display leading-[0.9] font-bold text-night-950"
              style={{ fontSize: s.symbol * 0.36 }}
            >
              LAST
              <br />
              CARD
            </span>
          )}
        </div>
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(135deg, rgb(255 255 255 / 0.25) 0%, transparent 35%, transparent 70%, rgb(0 0 0 / 0.2) 100%)',
          }}
        />
      </div>
    </div>
  );
}
