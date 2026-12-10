import type { Card as CardData } from '@last-card/shared';
import { motion } from 'motion/react';
import { useRef, useState } from 'react';
import { useElementWidth } from '../lib/useElementWidth';
import { cardSizes } from '../lib/cards';
import { Card } from './Card';

interface HandProps {
  cards: CardData[];
  playableIds: Set<string>;
  drawnCardId: string | null;
  disabled: boolean;
  onPlay: (cardId: string) => void;
}

/** Your cards, fanned in an arc. New cards fly in from the deck; played cards fly to the pile. */
export function Hand({ cards, playableIds, drawnCardId, disabled, onPlay }: HandProps) {
  const ref = useRef<HTMLDivElement>(null);
  const width = useElementWidth(ref);
  // The first time the hand appears, cards are dealt in one by one; later cards fly in at once.
  const [firstDeal] = useState(() => new Set(cards.map((c) => c.id)));
  const { w, h } = cardSizes.md;

  const n = cards.length;
  const spacing = n > 1 ? Math.max(16, Math.min(w + 8, (width - w - 24) / (n - 1))) : 0;
  const tilt = Math.min(5, 40 / Math.max(n, 1));
  const curve = Math.min(2.2, 22 / Math.max(n, 1));
  const totalWidth = spacing * (n - 1) + w;

  return (
    <div ref={ref} className="w-full overflow-x-auto overflow-y-visible px-2 pt-6 pb-1">
      <div className="relative mx-auto" style={{ height: h + 30, width: Math.max(totalWidth, w) }}>
        {cards.map((card, i) => {
          const offset = i - (n - 1) / 2;
          const canPlay = playableIds.has(card.id) && !disabled;
          return (
            <motion.div
              key={card.id}
              className="absolute top-0"
              style={{ left: totalWidth / 2 - w / 2, zIndex: i }}
              initial={false}
              animate={{
                x: offset * spacing,
                y: offset * offset * curve + (canPlay ? -10 : 0),
                rotate: offset * tilt,
              }}
              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            >
              {/* Inner layer: the one-time fly-in from the deck (dealt one by one at the start). */}
              <motion.div
                initial={{ y: -320, rotate: -25, opacity: 0, scale: 0.7 }}
                animate={{ y: 0, rotate: 0, opacity: 1, scale: 1 }}
                transition={{
                  type: 'spring',
                  stiffness: 260,
                  damping: 24,
                  delay: firstDeal.has(card.id) ? i * 0.05 : 0,
                }}
              >
                <Card
                  card={card}
                  layoutId={card.id}
                  onClick={() => onPlay(card.id)}
                  disabled={!canPlay}
                  playable={canPlay}
                  highlighted={card.id === drawnCardId}
                />
              </motion.div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
