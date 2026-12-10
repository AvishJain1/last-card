import { motion, type HTMLMotionProps } from 'motion/react';
import type { ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

const variants: Record<Variant, string> = {
  primary:
    'text-night-950 bg-[linear-gradient(180deg,var(--color-sun-1),var(--color-sun-2)_45%,var(--color-sun-3))] shadow-[0_8px_24px_-8px_var(--color-sun-2),inset_0_1px_0_rgb(255_255_255/0.6)]',
  secondary:
    'text-slate-100 bg-white/8 ring-1 ring-white/15 hover:bg-white/14 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]',
  danger:
    'text-white bg-[linear-gradient(180deg,var(--color-ember-1),var(--color-ember-2)_45%,var(--color-ember-3))] shadow-[0_8px_24px_-8px_var(--color-ember-2),inset_0_1px_0_rgb(255_255_255/0.45)]',
  ghost: 'text-slate-300 hover:text-white hover:bg-white/8',
};

export function Button({
  variant = 'primary',
  className = '',
  shine = false,
  children,
  ...props
}: HTMLMotionProps<'button'> & { variant?: Variant; shine?: boolean; children?: ReactNode }) {
  return (
    <motion.button
      type="button"
      whileHover={props.disabled ? undefined : { y: -2, scale: 1.02 }}
      whileTap={props.disabled ? undefined : { scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      className={`relative overflow-hidden rounded-xl px-5 py-2.5 font-display font-semibold tracking-wide transition-[filter,opacity,background-color] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun-2 disabled:cursor-not-allowed disabled:opacity-40 disabled:saturate-50 ${variants[variant]} ${className}`}
      {...props}
    >
      {shine && !props.disabled && (
        <span aria-hidden="true" className="shine pointer-events-none absolute inset-0" />
      )}
      <span className="relative">{children}</span>
    </motion.button>
  );
}

export function Panel({
  children,
  className = '',
  ...props
}: HTMLMotionProps<'section'> & { children?: ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      className={`rounded-3xl bg-night-900/55 p-5 shadow-glass ring-1 ring-white/10 backdrop-blur-xl ${className}`}
      {...props}
    >
      {children}
    </motion.section>
  );
}

export const inputClass =
  'w-full rounded-xl bg-night-950/70 px-4 py-2.5 text-slate-100 ring-1 ring-white/12 placeholder:text-slate-500 shadow-[inset_0_2px_6px_rgb(0_0_0/0.4)] transition focus:outline-none focus:ring-2 focus:ring-sun-2';

/** Gradient initials bubble, colored by seat. */
const avatarGradients = [
  'from-ember-1 to-ember-3',
  'from-lagoon-1 to-lagoon-3',
  'from-jade-1 to-jade-3',
  'from-sun-1 to-sun-3',
  'from-fuchsia-300 to-violet-700',
  'from-cyan-200 to-teal-700',
];

export function Avatar({
  name,
  seat,
  size = 'md',
}: {
  name: string;
  seat: number;
  size?: 'sm' | 'md';
}) {
  const initials = name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-linear-to-br font-display font-bold text-night-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.6),0_4px_10px_-4px_rgb(0_0_0/0.8)] ${
        avatarGradients[seat % avatarGradients.length]
      } ${size === 'sm' ? 'h-7 w-7 text-xs' : 'h-9 w-9 text-sm'}`}
    >
      {initials || '?'}
    </span>
  );
}
