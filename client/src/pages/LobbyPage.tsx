import { MAX_PLAYERS, MIN_PLAYERS, type RoomSettings, type RoomView } from '@last-card/shared';
import { useState } from 'react';
import { Button, Panel } from '../components/ui';
import { navigate } from '../lib/router';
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
        <p className="text-sm text-slate-400">Room code</p>
        <p className="font-mono text-5xl font-black tracking-[0.3em] text-amber-400">{room.code}</p>
        <Button variant="secondary" className="mt-3 text-sm" onClick={copyLink}>
          {copied ? 'Link copied!' : 'Copy invite link'}
        </Button>
      </Panel>

      <Panel>
        <h2 className="mb-3 text-lg font-bold">
          Players{' '}
          <span className="text-slate-400">
            {room.players.length}/{room.settings.maxPlayers}
          </span>
        </h2>
        <ul className="flex flex-col gap-2">
          {room.players.map((p) => (
            <li key={p.id} className="flex items-center gap-2 rounded-lg bg-slate-900/60 px-3 py-2">
              <span
                className={`h-2.5 w-2.5 rounded-full ${p.connected ? 'bg-emerald-400' : 'bg-slate-500'}`}
                title={p.connected ? 'Online' : 'Offline'}
              />
              <span className="flex-1 truncate">
                {p.name}
                {p.id === room.youId && <span className="text-slate-400"> (you)</span>}
              </span>
              {p.isHost && (
                <span className="rounded bg-amber-400/20 px-2 text-xs text-amber-300">Host</span>
              )}
              {p.isBot && (
                <span className="rounded bg-sky-400/20 px-2 text-xs text-sky-300">Bot</span>
              )}
              {isHost && p.isBot && (
                <button
                  type="button"
                  className="text-sm text-slate-400 hover:text-red-400"
                  onClick={() => actions.removeBot(p.id)}
                  aria-label={`Remove ${p.name}`}
                >
                  ✕
                </button>
              )}
            </li>
          ))}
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
                  className="rounded-md bg-slate-900 px-2 py-1"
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

      <Button variant="secondary" onClick={leave}>
        Leave room
      </Button>
    </main>
  );
}
