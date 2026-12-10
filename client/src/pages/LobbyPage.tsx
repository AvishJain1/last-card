import { MAX_PLAYERS, MIN_PLAYERS, type RoomSettings, type RoomView } from '@last-card/shared';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Avatar, Button, Panel } from '../components/ui';
import { navigate } from '../lib/router';
import { openTutorial } from '../lib/tutorial';
import { actions, useGame } from '../store/gameStore';

export function LobbyPage({ room }: { room: RoomView }) {
  const busy = useGame((s) => s.busy);
  const me = room.players.find((p) => p.id === room.youId);
  const isHost = me?.isHost ?? false;
  const full = room.players.length >= room.settings.maxPlayers;
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked; the code is on screen anyway.
    }
  }

  async function leave() {
    await actions.leaveRoom();
    navigate('/');
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-5 px-4 py-10">
      <Panel className="text-center">
        <p className="font-display text-xs tracking-[0.3em] text-slate-400 uppercase">Room code</p>
        <p className="mt-1 flex justify-center gap-1.5" aria-label={room.code}>
          {room.code.split('').map((ch, i) => (
            <motion.span
              key={i}
              aria-hidden="true"
              initial={{ y: -20, opacity: 0, rotate: -10 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 18, delay: i * 0.05 }}
              className="flex h-14 w-11 items-center justify-center rounded-xl bg-night-950/70 font-mono text-3xl font-bold text-sun-1 shadow-[inset_0_2px_6px_rgb(0_0_0/0.5)] ring-1 ring-white/10"
            >
              {ch}
            </motion.span>
          ))}
        </p>
        <Button variant="secondary" className="mt-3 text-sm" onClick={copyLink}>
          {copied ? 'Link copied!' : 'Copy invite link'}
        </Button>
      </Panel>

      <Panel>
        <h2 className="mb-3 font-display text-lg font-semibold">
          Players{' '}
          <span className="text-slate-400">
            {room.players.length}/{room.settings.maxPlayers}
          </span>
        </h2>
        <ul className="flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {room.players.map((p, seat) => (
              <motion.li
                key={p.id}
                layout
                initial={{ opacity: 0, x: -24, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 24 }}
                transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                className="flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2 ring-1 ring-white/5"
              >
                <span className="relative">
                  <Avatar name={p.name} seat={seat} />
                  <span
                    className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full ring-2 ring-night-900 ${p.connected ? 'bg-jade-2' : 'bg-slate-500'}`}
                    title={p.connected ? 'Online' : 'Offline'}
                  />
                </span>
                <span className="flex-1 truncate">
                  {p.name}
                  {p.id === room.youId && <span className="text-slate-400"> (you)</span>}
                </span>
                {p.isHost && (
                  <span className="rounded-md bg-sun-2/20 px-2 py-0.5 text-[10px] font-bold tracking-wider text-sun-1 uppercase">
                    Host
                  </span>
                )}
                {p.isBot && (
                  <span className="rounded-md bg-lagoon-2/20 px-2 py-0.5 text-[10px] font-bold tracking-wider text-lagoon-1 uppercase">
                    Bot
                  </span>
                )}
                {isHost && p.isBot && (
                  <button
                    type="button"
                    className="rounded-full px-1.5 text-sm text-slate-400 hover:bg-ember-2/20 hover:text-ember-1"
                    onClick={() => actions.removeBot(p.id)}
                    aria-label={`Remove ${p.name}`}
                  >
                    ✕
                  </button>
                )}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        {isHost ? (
          <div className="mt-4 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <Button variant="secondary" onClick={actions.addBot} disabled={full || busy}>
                + Add bot
              </Button>
              <label className="ml-auto flex items-center gap-2 text-sm text-slate-300">
                Max players
                <select
                  className="rounded-lg bg-night-950/70 px-2 py-1 ring-1 ring-white/10"
                  value={room.settings.maxPlayers}
                  onChange={(e) =>
                    actions.updateSettings({
                      maxPlayers: Number(e.target.value) as RoomSettings['maxPlayers'],
                    })
                  }
                >
                  {Array.from(
                    { length: MAX_PLAYERS - MIN_PLAYERS + 1 },
                    (_, i) => i + MIN_PLAYERS,
                  ).map((n) => (
                    <option key={n} value={n} disabled={n < room.players.length}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <Button
              shine={room.players.length >= MIN_PLAYERS}
              onClick={actions.startGame}
              disabled={room.players.length < MIN_PLAYERS || busy}
            >
              {room.players.length < MIN_PLAYERS ? 'Waiting for players…' : 'Start game'}
            </Button>
          </div>
        ) : (
          <p className="mt-4 text-center text-slate-400">Waiting for the host to start…</p>
        )}
      </Panel>

      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" onClick={openTutorial}>
          📖 How to play
        </Button>
        <Button variant="secondary" onClick={leave}>
          Leave room
        </Button>
      </div>
    </main>
  );
}
