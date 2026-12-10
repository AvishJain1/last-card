import type { Card as CardData, ClientGameView } from '@last-card/shared';
import { AnimatePresence, motion } from 'motion/react';
import { useRef } from 'react';
import { useElementWidth } from '../lib/useElementWidth';
import { cardSizes, palette } from '../lib/cards';
import { Card, CardBack } from './Card';

interface TableCenterProps {
  game: ClientGameView;
  /** Recent top cards, oldest first (the last one is the current top card). */
  pile: CardData[];
  /** Cards that were in your hand a moment ago: those fly from your hand instead of dropping in. */
  fromYourHand: (cardId: string) => boolean;
  canDraw: boolean;
  onDraw: () => void;
}

/** Deterministic little tilt per card, so the pile looks tossed but never jumps around. */
function tiltFor(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return { rotate: (h % 24) - 12, x: ((h >> 3) % 10) - 5, y: ((h >> 6) % 8) - 4 };
}

/** The felt table: draw pile, discard pile, active-color halo and the direction ring. */
export function TableCenter({ game, pile, fromYourHand, canDraw, onDraw }: TableCenterProps) {
  const glow = game.activeColor ? palette[game.activeColor].main : '#c8b6ff';
  const top = pile.at(-1) ?? game.topCard;
  const under = pile.slice(-4, -1);
  const ref = useRef<HTMLDivElement>(null);
  const compact = useElementWidth(ref, 580) < 460;
  const size = compact ? 'md' : 'lg';
  const { w, h } = cardSizes[size];

  return (
    <div
      ref={ref}
      className={`relative mx-auto flex w-full max-w-[580px] items-center justify-center ${compact ? 'aspect-[1.7/1]' : 'aspect-[2.3/1]'}`}
    >
      {/* Felt */}
      <div className="absolute inset-0 rounded-[50%] bg-[radial-gradient(ellipse_at_50%_40%,#2a3f8f_0%,#18245a_55%,#0d1338_100%)] shadow-[0_0_0_2px_rgb(255_214_130/0.25),0_0_0_10px_rgb(18_20_52/0.9),0_0_0_12px_rgb(255_214_130/0.18),0_40px_90px_-20px_rgb(0_0_0/0.9),inset_0_0_90px_rgb(0_0_0/0.55)]" />

      {/* Active-color halo */}
      <motion.div
        aria-hidden="true"
        className="absolute h-[70%] w-[45%] rounded-full blur-3xl"
        animate={{ backgroundColor: glow, opacity: 0.45 }}
        transition={{ duration: 0.6 }}
      />

      {/* Direction ring */}
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 200 200"
        className="absolute h-[96%] opacity-60"
        animate={{ rotate: game.direction === 1 ? 360 : -360 }}
        transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
        key={game.direction}
      >
        <defs>
          <marker
            id="arrow"
            viewBox="0 0 10 10"
            refX="5"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto"
          >
            <path d="M0 0 L10 5 L0 10 z" fill={glow} />
          </marker>
        </defs>
        {[0, 120, 240].map((start) => {
          const a1 = ((start + 10) * Math.PI) / 180;
          const a2 = ((start + 95) * Math.PI) / 180;
          const r = 92;
          const [x1, y1] = [100 + r * Math.cos(a1), 100 + r * Math.sin(a1)];
          const [x2, y2] = [100 + r * Math.cos(a2), 100 + r * Math.sin(a2)];
          const d =
            game.direction === 1
              ? `M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`
              : `M ${x2} ${y2} A ${r} ${r} 0 0 0 ${x1} ${y1}`;
          return (
            <path
              key={start}
              d={d}
              fill="none"
              stroke={glow}
              strokeWidth="2.5"
              strokeLinecap="round"
              markerEnd="url(#arrow)"
            />
          );
        })}
      </motion.svg>

      <div className="relative flex items-center gap-8 sm:gap-14">
        {/* Draw pile */}
        <motion.button
          type="button"
          onClick={onDraw}
          disabled={!canDraw}
          aria-label={`Draw a card (${game.drawPileCount} left)`}
          whileHover={canDraw ? { y: -6, rotate: -2 } : undefined}
          whileTap={canDraw ? { scale: 0.95 } : undefined}
          className="relative rounded-2xl focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-sun-2 disabled:cursor-default"
        >
          <span className="absolute top-1.5 left-1.5" aria-hidden="true">
            <CardBack size={size} />
          </span>
          <span className="absolute top-0.5 left-0.5" aria-hidden="true">
            <CardBack size={size} />
          </span>
          <span className="relative block">
            <CardBack size={size} label={`Draw pile, ${game.drawPileCount} cards`} />
          </span>
          {canDraw && (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-2 rounded-[20px] ring-2 ring-sun-1"
              animate={{ opacity: [0.3, 1, 0.3], scale: [0.98, 1.02, 0.98] }}
              transition={{ duration: 1.6, repeat: Infinity }}
            />
          )}
          <span className="absolute -top-2.5 -right-2.5 rounded-full bg-[linear-gradient(180deg,var(--color-sun-1),var(--color-sun-3))] px-2 py-0.5 font-display text-xs font-bold text-night-950 shadow-lg">
            {game.drawPileCount}
          </span>
        </motion.button>

        {/* Discard pile */}
        <div className="relative" style={{ width: w, height: h }}>
          {under.map((card) => {
            const t = tiltFor(card.id);
            return (
              <div
                key={card.id}
                className="absolute inset-0"
                style={{ transform: `translate(${t.x}px, ${t.y}px) rotate(${t.rotate}deg)` }}
              >
                <Card card={card} size={size} />
              </div>
            );
          })}
          <AnimatePresence initial={false}>
            <Card
              key={top.id}
              card={top}
              size={size}
              shownColor={game.activeColor}
              layoutId={top.id}
              motionProps={{
                className: 'absolute inset-0',
                initial: fromYourHand(top.id)
                  ? false
                  : { y: -180, scale: 1.4, rotate: tiltFor(top.id).rotate - 40, opacity: 0 },
                animate: {
                  x: tiltFor(top.id).x,
                  y: tiltFor(top.id).y,
                  rotate: tiltFor(top.id).rotate,
                  scale: 1,
                  opacity: 1,
                },
                transition: { type: 'spring', stiffness: 260, damping: 22 },
              }}
            />
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
