import type { Card } from '@last-card/shared';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import { closeTutorial } from '../lib/tutorial';
import { CardFace } from './Card';
import { Button } from './ui';

// Example cards for the pictures. Ids only need to be unique within this guide.
const c = {
  red7: { id: 't-r7', kind: 'number', color: 'red', value: 7 },
  red2: { id: 't-r2', kind: 'number', color: 'red', value: 2 },
  blue7: { id: 't-b7', kind: 'number', color: 'blue', value: 7 },
  green3: { id: 't-g3', kind: 'number', color: 'green', value: 3 },
  yellow5: { id: 't-y5', kind: 'number', color: 'yellow', value: 5 },
  skip: { id: 't-sk', kind: 'skip', color: 'yellow' },
  reverse: { id: 't-rv', kind: 'reverse', color: 'green' },
  draw2: { id: 't-d2', kind: 'draw2', color: 'blue' },
  draw2red: { id: 't-d2r', kind: 'draw2', color: 'red' },
  wild: { id: 't-w', kind: 'wild' },
  wild4: { id: 't-w4', kind: 'wild4' },
} satisfies Record<string, Card>;

function Example({ card, mark, label }: { card: Card; mark?: 'yes' | 'no'; label?: string }) {
  return (
    <figure className="flex flex-col items-center gap-1.5">
      <div className="relative">
        <CardFace card={card} size="md" />
        {mark && (
          <span
            aria-label={mark === 'yes' ? 'can be played' : 'cannot be played'}
            className={`absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold text-white shadow-lg ring-2 ring-night-900 ${
              mark === 'yes' ? 'bg-jade-2' : 'bg-ember-2'
            }`}
          >
            {mark === 'yes' ? '✓' : '✕'}
          </span>
        )}
      </div>
      {label && (
        <figcaption className="max-w-24 text-center text-xs text-slate-300">{label}</figcaption>
      )}
    </figure>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-end justify-center gap-4 py-2">{children}</div>;
}

function Arrow() {
  return (
    <span aria-hidden="true" className="pb-14 text-2xl text-slate-500">
      →
    </span>
  );
}

/** Small "Can I…? No." rows for the questions people ask most. */
function Faq({ q, a }: { q: string; a: ReactNode }) {
  return (
    <div className="rounded-xl bg-white/5 px-3.5 py-2.5 ring-1 ring-white/5">
      <p className="font-display font-semibold text-slate-100">{q}</p>
      <p className="mt-0.5 text-sm text-slate-300">{a}</p>
    </div>
  );
}

interface Step {
  title: string;
  body: ReactNode;
}

const steps: Step[] = [
  {
    title: 'Empty your hand first',
    body: (
      <>
        <p>
          Everyone starts with <b>7 cards</b>. Players take turns placing <b>one card</b> on the
          pile in the middle. The first player with no cards left wins.
        </p>
        <Row>
          <Example card={c.red7} />
          <Example card={c.skip} />
          <Example card={c.wild} />
          <Example card={c.draw2} />
        </Row>
        <p className="text-sm text-slate-400">
          The glowing arrows around the table show which way turns go, and a spinning colored border
          shows whose turn it is.
        </p>
      </>
    ),
  },
  {
    title: 'Match the color, number or symbol',
    body: (
      <>
        <p>
          Your card must match the top card of the pile by <b>color</b>, by <b>number</b>, or by{' '}
          <b>symbol</b> (Skip on Skip, for example). Cards you can play glow gold in your hand.
        </p>
        <Row>
          <Example card={c.red7} label="Top of the pile" />
          <Arrow />
          <Example card={c.red2} mark="yes" label="Same color" />
          <Example card={c.blue7} mark="yes" label="Same number" />
          <Example card={c.green3} mark="no" label="No match" />
        </Row>
      </>
    ),
  },
  {
    title: 'No match? Draw one card',
    body: (
      <>
        <p>
          Click the deck (or <b>Draw</b>) to take <b>one</b> card. You can draw even if you have a
          match.
        </p>
        <ul className="list-disc space-y-1 pl-5 text-slate-300">
          <li>
            If the new card can be played, you may <b>play it right away</b> (it glows), or keep it
            and <b>Pass</b>.
          </li>
          <li>If it can&apos;t be played, your turn simply ends.</li>
          <li>You only draw once per turn, and only that new card can be played after drawing.</li>
        </ul>
        <p className="text-sm text-slate-400">
          When the deck runs out, the pile (except its top card) is shuffled into a new deck.
        </p>
      </>
    ),
  },
  {
    title: 'Action cards',
    body: (
      <>
        <Row>
          <Example card={c.skip} label="Skip: the next player misses their turn" />
          <Example card={c.reverse} label="Reverse: turns go the other way" />
          <Example card={c.draw2} label="Draw Two: next player draws 2 and misses their turn" />
        </Row>
        <p className="text-sm text-slate-400">
          With only two players, Reverse works like Skip: you go again. If the very first card
          turned over is an action card, it affects the first player.
        </p>
      </>
    ),
  },
  {
    title: 'Wild cards',
    body: (
      <>
        <Row>
          <Example card={c.wild} label="Wild: play on anything, then pick the color" />
          <Example
            card={c.wild4}
            label="Wild Draw Four: pick the color; next player draws 4 and misses their turn"
          />
        </Row>
        <p>
          A <b>Wild Draw Four</b> can only be played when you have{' '}
          <b>no card of the current color</b>. (Matching numbers or other Wilds don&apos;t count.)
          The chosen color is shown under the table.
        </p>
      </>
    ),
  },
  {
    title: 'No stacking: one card per turn',
    body: (
      <>
        <p>This game uses the official rules, so there is no stacking of any kind.</p>
        <Row>
          <Example card={c.draw2} label="Played on you" />
          <Arrow />
          <Example card={c.draw2red} mark="no" label="You can't add yours" />
        </Row>
        <div className="flex flex-col gap-2">
          <Faq
            q="Can I put my +2 on a +2 (or +4 on +4) to pass it on?"
            a="No. You draw the cards and your turn is skipped straight away. You don't get to play anything."
          />
          <Faq
            q="Can I block a Skip with my own Skip?"
            a="No. A Skip played on you ends your turn. You can play your Skip on your next turn like any matching card."
          />
          <Faq
            q="Can I play several of the same card at once (like two 7s)?"
            a="No. Exactly one card per turn. Your second 7 can still match on a later turn."
          />
        </div>
      </>
    ),
  },
  {
    title: 'Say "Last Card!"',
    body: (
      <>
        <p>
          When you are about to go down to <b>one card</b>, press <b>Last Card!</b>: either just
          before you play your second-to-last card, or right after.
        </p>
        <p>
          Forget, and any other player can press <b>Catch</b> before the next move is made. You then
          draw <b>2 cards</b>. Bots will catch you too!
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <span className="rounded-xl bg-[linear-gradient(180deg,var(--color-sun-1),var(--color-sun-2)_50%,var(--color-sun-3))] px-4 py-2 font-display font-semibold text-night-950">
            Last Card!
          </span>
          <span className="rounded-xl bg-[linear-gradient(180deg,var(--color-ember-1),var(--color-ember-2)_50%,var(--color-ember-3))] px-4 py-2 font-display font-semibold text-white">
            Catch Bo!
          </span>
        </div>
      </>
    ),
  },
  {
    title: "You're ready!",
    body: (
      <>
        <p>
          Create a room and share the code with friends, or add bots and practise. If your page
          refreshes, you get your seat back automatically.
        </p>
        <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
          {[
            ['1–9', 'play a card'],
            ['D', 'draw'],
            ['P', 'pass'],
            ['L', 'Last Card!'],
            ['C', 'catch'],
            ['Esc', 'close pop-ups'],
          ].map(([key, what]) => (
            <span key={key} className="flex items-center gap-2 rounded-lg bg-white/5 px-2.5 py-1.5">
              <kbd className="rounded bg-white/10 px-1.5 font-mono text-xs ring-1 ring-white/15">
                {key}
              </kbd>
              <span className="text-slate-300">{what}</span>
            </span>
          ))}
        </div>
        <p className="text-sm text-slate-400">
          You can open this guide again any time from the <b>How to play</b> button.
        </p>
      </>
    ),
  },
];

/** A step-by-step "How to play" guide in a pop-up. */
export function HowToPlay() {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const step = steps[index]!;
  const last = index === steps.length - 1;

  const go = (to: number) => {
    if (to < 0 || to >= steps.length) return;
    setDir(to > index ? 1 : -1);
    setIndex(to);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTutorial();
      else if (e.key === 'ArrowRight') go(index + 1);
      else if (e.key === 'ArrowLeft') go(index - 1);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-night-950/75 p-3 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={closeTutorial}
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-to-play-title"
        className="flex max-h-[92vh] w-full max-w-xl flex-col rounded-3xl bg-night-900/95 shadow-glass ring-1 ring-white/10"
        initial={{ scale: 0.9, y: 30 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 30 }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between px-5 pt-4">
          <p className="font-display text-xs tracking-[0.25em] text-sun-1 uppercase">
            How to play · {index + 1}/{steps.length}
          </p>
          <button
            type="button"
            onClick={closeTutorial}
            aria-label="Close how to play"
            className="rounded-full px-2 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div className="relative overflow-x-hidden overflow-y-auto px-5 pt-2 pb-4">
          <AnimatePresence mode="wait" initial={false} custom={dir}>
            <motion.div
              key={index}
              custom={dir}
              initial={{ x: dir * 60, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: dir * -60, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="flex flex-col gap-3 leading-relaxed text-slate-200"
            >
              <h2 id="how-to-play-title" className="font-display text-2xl font-semibold">
                <span className="text-gradient-sun">{step.title}</span>
              </h2>
              {step.body}
            </motion.div>
          </AnimatePresence>
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-white/10 px-5 py-3">
          <Button variant="ghost" onClick={() => go(index - 1)} disabled={index === 0}>
            Back
          </Button>
          <div className="flex gap-1.5" aria-hidden="true">
            {steps.map((s, i) => (
              <button
                key={s.title}
                type="button"
                tabIndex={-1}
                onClick={() => go(i)}
                className={`h-2 rounded-full transition-all ${i === index ? 'w-6 bg-sun-2' : 'w-2 bg-white/25 hover:bg-white/50'}`}
              />
            ))}
          </div>
          {last ? (
            <Button onClick={closeTutorial} shine>
              Let&apos;s play!
            </Button>
          ) : (
            <Button onClick={() => go(index + 1)}>Next</Button>
          )}
        </footer>
      </motion.section>
    </motion.div>
  );
}
