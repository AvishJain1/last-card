import { COLORS, type Color } from '@last-card/shared';
import { colorClasses } from '../lib/cards';

export function ColorPicker({
  onPick,
  onCancel,
}: {
  onPick: (color: Color) => void;
  onCancel: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="color-picker-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
      onClick={onCancel}
    >
      <div
        className="rounded-2xl bg-slate-800 p-5 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="color-picker-title" className="mb-4 text-lg font-bold">
          Choose a color
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {COLORS.map((color) => (
            <button
              key={color}
              type="button"
              autoFocus={color === 'red'}
              onClick={() => onPick(color)}
              className={`${colorClasses[color]} h-20 w-28 rounded-xl font-bold text-white capitalize shadow transition hover:scale-105 focus-visible:outline-4 focus-visible:outline-amber-300`}
            >
              {color}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="mt-4 text-sm text-slate-400 hover:text-white"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
