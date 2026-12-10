import { MAX_NAME_LENGTH, MAX_PLAYERS, MIN_PLAYERS } from '@last-card/shared';
import { useState, type FormEvent } from 'react';
import { Logo } from '../components/Logo';
import { inputClass, Button, Panel } from '../components/ui';
import { navigate } from '../lib/router';
import { openTutorial } from '../lib/tutorial';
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
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-5 px-4 py-10">
      <header className="text-center">
        <Logo />
        <p className="mt-3 text-slate-300">
          Match colors and numbers. Empty your hand first.
          <br />
          <span className="text-slate-400">
            {MIN_PLAYERS}–{MAX_PLAYERS} players · friends or bots · real time
          </span>
        </p>
        <Button variant="secondary" className="mt-4 text-sm" onClick={openTutorial}>
          📖 How to play
        </Button>
      </header>

      {saved && (
        <Panel className="text-center ring-2 ring-sun-2/50">
          <p>
            You still have a seat in room{' '}
            <span className="font-mono font-bold text-sun-1">{saved.code}</span>.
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
        <label
          htmlFor="name"
          className="mb-1.5 block font-display text-sm font-medium tracking-wide text-slate-300"
        >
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
          <h2 className="mb-3 font-display text-lg font-semibold">Start a new room</h2>
          <Button type="submit" className="w-full" shine disabled={!trimmed || busy || !connected}>
            Create room
          </Button>
        </form>
      </Panel>

      <Panel>
        <form onSubmit={join} className="flex flex-col gap-3">
          <h2 className="font-display text-lg font-semibold">Join a friend</h2>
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
