import { useSyncExternalStore } from 'react';

// Small synthesized sound effects (Web Audio), so there are no audio files to
// load. Off switch is remembered per browser. Browsers only allow audio after
// the player has clicked something, which every game action involves anyway.

const KEY = 'last-card:sound';
const listeners = new Set<() => void>();
let enabled = readSetting();
let ctx: AudioContext | null = null;

function readSetting(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setSoundEnabled(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // Setting just won't be remembered.
  }
  listeners.forEach((l) => l());
}

export function useSoundEnabled(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => enabled,
  );
}

function audio(): AudioContext | null {
  if (!enabled || typeof window === 'undefined' || !('AudioContext' in window)) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

interface Tone {
  freq: number;
  to?: number;
  at?: number;
  dur?: number;
  type?: OscillatorType;
  gain?: number;
}

function play(tones: Tone[]) {
  const ac = audio();
  if (!ac) return;
  const now = ac.currentTime;
  for (const { freq, to, at = 0, dur = 0.12, type = 'sine', gain = 0.12 } of tones) {
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + at);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, now + at + dur);
    amp.gain.setValueAtTime(0.0001, now + at);
    amp.gain.exponentialRampToValueAtTime(gain, now + at + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + at + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(now + at);
    osc.stop(now + at + dur + 0.02);
  }
}

export const sfx = {
  play: () => play([{ freq: 520, to: 300, dur: 0.09, type: 'triangle', gain: 0.16 }]),
  draw: () => play([{ freq: 260, to: 520, dur: 0.12, type: 'sine', gain: 0.08 }]),
  turn: () =>
    play([
      { freq: 660, dur: 0.12, type: 'sine' },
      { freq: 990, at: 0.1, dur: 0.18, type: 'sine' },
    ]),
  call: () =>
    play([
      { freq: 784, dur: 0.1, type: 'square', gain: 0.06 },
      { freq: 1175, at: 0.1, dur: 0.16, type: 'square', gain: 0.06 },
    ]),
  caught: () => play([{ freq: 220, to: 110, dur: 0.3, type: 'sawtooth', gain: 0.07 }]),
  reverse: () => play([{ freq: 300, to: 700, dur: 0.18, type: 'triangle', gain: 0.08 }]),
  win: () =>
    play(
      [523, 659, 784, 1047].map((freq, i) => ({
        freq,
        at: i * 0.11,
        dur: 0.22,
        type: 'triangle' as const,
      })),
    ),
  lose: () =>
    play([
      { freq: 392, dur: 0.2, type: 'triangle' },
      { freq: 311, at: 0.18, dur: 0.32, type: 'triangle' },
    ]),
  error: () => play([{ freq: 140, dur: 0.14, type: 'square', gain: 0.05 }]),
};
