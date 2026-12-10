import { COLORS, type Color } from '@last-card/shared';
import { motion } from 'motion/react';
import { useEffect } from 'react';
import { faceGradient, palette } from '../lib/cards';

const corners: Record<Color, string> = {
  red: 'rounded-tl-full',
  yellow: 'rounded-tr-full',
  green: 'rounded-bl-full',
  blue: 'rounded-br-full',
};

/** A four-color wheel that pops up when you play a Wild. */
export function ColorPicker({
  onPick,
  onCancel,
}: {
  onPick: (color: Color) => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="color-picker-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-night-950/70 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onClick={onCancel}
    >
      <motion.div
        className="flex flex-col items-center rounded-3xl bg-night-900/90 p-6 shadow-glass ring-1 ring-white/10"
        initial={{ scale: 0.6, rotate: -20, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 20 }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="color-picker-title" className="mb-5 font-display text-xl font-semibold">
          Choose a color
        </h2>
        <div className="grid h-56 w-56 grid-cols-2 gap-2 rounded-full p-1 shadow-[0_0_60px_-10px_rgb(255_255_255/0.25)]">
          {COLORS.map((color, i) => (
            <motion.button
              key={color}
              type="button"
              autoFocus={i === 0}
              aria-label={color}
              onClick={() => onPick(color)}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 18, delay: 0.05 * i }}
              whileHover={{ scale: 1.07 }}
              whileTap={{ scale: 0.92 }}
              className={`${corners[color]} relative overflow-hidden shadow-[inset_0_2px_0_rgb(255_255_255/0.45),0_10px_24px_-8px_rgb(0_0_0/0.8)] focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-white`}
              style={{ background: faceGradient(color) }}
            >
              <span className="sr-only">{palette[color].label}</span>
            </motion.button>
          ))}
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="mt-5 text-sm text-slate-400 hover:text-white"
        >
          Cancel
        </button>
      </motion.div>
    </motion.div>
  );
}
