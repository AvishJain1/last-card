import { MAX_NAME_LENGTH } from '@last-card/shared';
import { useState, type FormEvent } from 'react';
import { inputClass, Button, Panel } from '../components/ui';
import { navigate } from '../lib/router';
import { loadName, saveName } from '../lib/storage';
import { actions, useGame } from '../store/gameStore';

/** Shown when someone opens a room link without being seated yet. */
export function JoinPrompt({ code }: { code: string }) {
  const busy = useGame((s) => s.busy);
  const connected = useGame((s) => s.connected);
  const [name, setName] = useState(loadName);
  const trimmed = name.trim();

  async function join(e: FormEvent) {
    e.preventDefault();
    if (!trimmed) return;
    saveName(trimmed);
    await actions.joinRoom(code, trimmed);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4">
      <Panel>
        <form onSubmit={join} className="flex flex-col gap-3">
          <h1 className="font-display text-2xl font-semibold">
            Join room <span className="font-mono tracking-widest text-sun-1">{code}</span>
          </h1>
          <label htmlFor="join-name" className="text-sm text-slate-300">
            Your name
          </label>
          <input
            id="join-name"
            className={inputClass}
            value={name}
            maxLength={MAX_NAME_LENGTH}
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit" shine disabled={!trimmed || busy || !connected}>
            Join
          </Button>
          <Button variant="secondary" onClick={() => navigate('/')}>
            Back
          </Button>
        </form>
      </Panel>
    </main>
  );
}
