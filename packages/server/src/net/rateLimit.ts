import { performance } from 'node:perf_hooks';

/** Token buckets by key: `burst` at once, then `perMinute`. */
export interface RateLimiter {
  /** Seconds to wait, or 0 when the request may go ahead (and has been counted). */
  take(key: string): number;
  /** The same answer, without counting anything. */
  peek(key: string): number;
  /** It was fine after all: `take` has not happened. */
  giveBack(key: string): void;
  /** Start again with a full bucket. */
  clear(key: string): void;
}

const PRUNE_AT = 10_000;

export function createRateLimiter(limit: { perMinute: number; burst: number }, scale = 1, now: () => number = () => performance.now()): RateLimiter {
  const burst = limit.burst * scale, perMs = (limit.perMinute * scale) / 60_000;
  const buckets = new Map<string, { tokens: number; at: number }>();
  const refilled = (b: { tokens: number; at: number }, t: number): number => Math.min(burst, b.tokens + (t - b.at) * perMs);
  const wait = (tokens: number): number => (tokens < 1 ? Math.ceil((1 - tokens) / perMs / 1000) : 0);
  return {
    giveBack(key) { const b = buckets.get(key); if (b) b.tokens = Math.min(burst, b.tokens + 1); },
    clear(key) { buckets.delete(key); },
    peek(key) { const b = buckets.get(key); return b ? wait(refilled(b, now())) : 0; },
    take(key) {
      const t = now();
      // Full buckets carry no information, so memory stays bounded by who is actually being limited.
      if (buckets.size >= PRUNE_AT) for (const [k, b] of buckets) if (refilled(b, t) >= burst) buckets.delete(k);
      const b = buckets.get(key) ?? { tokens: burst, at: t };
      b.tokens = refilled(b, t);
      b.at = t;
      buckets.set(key, b);
      if (b.tokens < 1) return wait(b.tokens);
      b.tokens -= 1;
      return 0;
    },
  };
}
