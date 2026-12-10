/**
 * Mulberry32: a tiny, fast, seedable PRNG. Not for cryptography; it only needs
 * to make shuffles reproducible from a seed (the server picks a random seed).
 * Returns a float in [0, 1) and the next state.
 */
export function nextRandom(state: number): { value: number; state: number } {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, state: next };
}

/** Turns any number into a valid 32-bit seed. */
export function normalizeSeed(seed: number): number {
  return Math.floor(Math.abs(seed)) >>> 0;
}
