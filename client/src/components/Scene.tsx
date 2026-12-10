import type { ReactNode } from 'react';

/**
 * The backdrop behind every screen: a midnight gradient, four slowly drifting
 * glows in the card colors, a soft vignette and a film-grain texture.
 */
export function Scene({ children }: { children: ReactNode }) {
  return (
    <div className="grain relative min-h-screen overflow-hidden bg-night-950 text-slate-100">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_-10%,#2b1f6b_0%,transparent_55%),radial-gradient(ellipse_at_50%_115%,#0c3b5a_0%,transparent_55%)]" />
        <div className="animate-drift absolute -top-[10%] -left-[10%] h-[45vmax] w-[45vmax] rounded-full bg-ember-2/35 blur-[90px]" />
        <div className="animate-drift absolute -top-[15%] -right-[10%] h-[40vmax] w-[40vmax] rounded-full bg-lagoon-2/35 blur-[90px] [animation-delay:-8s]" />
        <div className="animate-drift absolute -bottom-[20%] -left-[5%] h-[42vmax] w-[42vmax] rounded-full bg-jade-2/30 blur-[100px] [animation-delay:-14s]" />
        <div className="animate-drift absolute -right-[10%] -bottom-[15%] h-[38vmax] w-[38vmax] rounded-full bg-sun-2/25 blur-[100px] [animation-delay:-20s]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgb(3_4_14/0.75)_100%)]" />
      </div>
      <div className="relative">{children}</div>
    </div>
  );
}
