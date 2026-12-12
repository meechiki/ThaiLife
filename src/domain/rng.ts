/**
 * Deterministic Seeded PRNG (Mulberry32 + FNV-1a string hash).
 * Zero dependency on Math.random() or Date.now().
 */
export function hashSeed(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0 || 1;
}

export function nextRng(state: number): { value: number; nextState: number } {
  let t = (state + 0x6d2b79f5) | 0;
  const nextState = t >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState };
}

export function rngInt(state: number, minInclusive: number, maxInclusive: number): { value: number; nextState: number } {
  const { value, nextState } = nextRng(state);
  const span = maxInclusive - minInclusive + 1;
  return {
    value: minInclusive + Math.floor(value * span),
    nextState,
  };
}

export function pickWeighted<T>(
  state: number,
  items: readonly T[],
  getWeight: (item: T) => number
): { item: T | null; nextState: number } {
  const totalWeight = items.reduce((sum, item) => sum + Math.max(0, getWeight(item)), 0);
  if (totalWeight <= 0 || items.length === 0) {
    return { item: null, nextState: state };
  }
  const { value, nextState } = nextRng(state);
  let cursor = value * totalWeight;
  for (const item of items) {
    cursor -= Math.max(0, getWeight(item));
    if (cursor <= 0) {
      return { item, nextState };
    }
  }
  return { item: items[items.length - 1], nextState };
}

export function pickOne<T>(state: number, items: readonly T[]): { item: T; nextState: number } {
  const { value, nextState } = rngInt(state, 0, items.length - 1);
  return { item: items[value], nextState };
}
