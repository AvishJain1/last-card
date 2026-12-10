import { motion } from 'motion/react';
import { CardFace } from './Card';

const fan = [
  { card: { id: 'logo-r', kind: 'number', color: 'red', value: 7 }, rotate: -24, x: -54 },
  { card: { id: 'logo-y', kind: 'skip', color: 'yellow' }, rotate: -8, x: -18 },
  { card: { id: 'logo-g', kind: 'reverse', color: 'green' }, rotate: 8, x: 18 },
  { card: { id: 'logo-w', kind: 'wild4' }, rotate: 24, x: 54 },
] as const;

/** Title with a fan of four cards that floats gently. */
export function Logo() {
  return (
    <div className="flex flex-col items-center">
      <div className="relative h-40 w-64" aria-hidden="true">
        {fan.map(({ card, rotate, x }, i) => (
          <motion.div
            key={card.id}
            className="absolute bottom-0 left-1/2 origin-bottom"
            initial={{ opacity: 0, y: 60, rotate: 0, x: -38 }}
            animate={{ opacity: 1, y: [0, -6, 0], rotate, x: x - 38 }}
            transition={{
              opacity: { delay: i * 0.08 },
              rotate: { type: 'spring', stiffness: 120, damping: 14, delay: i * 0.08 },
              x: { type: 'spring', stiffness: 120, damping: 14, delay: i * 0.08 },
              y: { duration: 4, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 },
            }}
          >
            <CardFace card={card} size="md" />
          </motion.div>
        ))}
      </div>
      <h1 className="mt-4 font-display text-6xl font-bold tracking-tight drop-shadow-[0_6px_20px_rgb(255_120_40/0.35)] sm:text-7xl">
        <span className="text-gradient-sun">Last Card</span>
      </h1>
    </div>
  );
}
