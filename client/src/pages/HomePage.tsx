import { GAME_NAME, MAX_NAME_LENGTH, MAX_PLAYERS, MIN_PLAYERS } from '@last-card/shared';
import { useState, type FormEvent } from 'react';
import { inputClass, Button, Panel } from '../components/ui';
import { navigate } from '../lib/router';
import { loadName, saveName } from '../lib/storage';
import { clearSession, loadSession } from '../session';
import { actions, useGame } from '../store/gameStore';

export function HomePage() {
  const busy = useGame((s) => s.busy);
  const connected = useGame((s) => s.connected);
  const [name, setName] = useState(loadName);
  const [code, setCode] = useState('');
  const [saved, setSaved] = useState(loadSession);
  const trimmed = name.trim();

  async function create(e: FormEvent) {
    e.preventDefault();
    if (!trimmed) return;
    saveName(trimmed);
    const result = await actions.createRoom(trimmed);
    if (result.ok) navigate(`/room/${result.code}`);
  }

  async function join(e: FormEvent) {
    e.preventDefault();
    if (!trimmed || code.length !== 6) return;
    saveName(trimmed);
    const result = await actions.joinRoom(code, trimmed);
    if (result.ok) navigate(`/room/${result.code}`);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-4 py-10">
      <header className="text-center">
        <h1 className="text-5xl font-black tracking-tight text-amber-400">{GAME_NAME}</h1>
        <p className="mt-2 text-slate-400">
          Match colors and numbers. Empty your hand first. {MIN_PLAYERS}–{MAX_PLAYERS} players.
        </p>
      </header>

      {saved && (
        <Panel className="border border-amber-400/40 text-center">
          <p>
            You still have a seat in room{' '}
            <span className="font-mono font-bold text-amber-400">{saved.code}</span>.
          </p>
          <div className="mt-3 flex justify-center gap-3">
            <Button onClick={() => navigate(`/room/${saved.code}`)}>Return to room</Button>
            <Button
              variant="secondary"
              onClick={() => {
                clearSession();
                setSaved(null);
              }}
            >
              Forget it
            </Button>
          </div>
        </Panel>
      )}

      <Panel>
        <label htmlFor="name" className="mb-1 block text-sm font-medium text-slate-300">
          Your name
        </label>
        <input
          id="name"
          className={inputClass}
          value={name}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="nickname"
          placeholder="e.g. Sam"
          onChange={(e) => setName(e.target.value)}
        />
      </Panel>

      <Panel>
        <form onSubmit={create}>
          <h2 className="mb-3 text-lg font-bold">Start a new room</h2>
          <Button type="submit" className="w-full" disabled={!trimmed || busy || !connected}>
            Create room
          </Button>
        </form>
      </Panel>

      <Panel>
        <form onSubmit={join} className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">Join a friend</h2>
          <label htmlFor="code" className="sr-only">
            Room code
          </label>
          <input
            id="code"
            className={`${inputClass} text-center font-mono text-2xl tracking-[0.4em] uppercase`}
            value={code}
            maxLength={6}
            placeholder="ABCDEF"
            autoComplete="off"
            onChange={(e) => setCode(e.target.value.replace(/[^a-z]/gi, '').toUpperCase())}
          />
          <Button
            type="submit"
            variant="secondary"
            disabled={!trimmed || code.length !== 6 || busy || !connected}
          >
            Join room
          </Button>
        </form>
      </Panel>
    </main>
  );
}
