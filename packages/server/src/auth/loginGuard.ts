import { createRateLimiter } from '../net/rateLimit.ts';
import { networkOf } from '../net/validate.ts';

/**
 * How often somebody may try to log in. Two things must not happen: that a password is guessed by
 * trying, and that whoever knows a username can keep its owner out by trying.
 *
 * So what blocks is only ever counted per address. The sum over all addresses slows strangers down;
 * an address that has got into this account before is not a stranger.
 */
export interface LoginGuard {
  /** Seconds to wait before anything is looked at, or 0. */
  admit(address: string): number;
  /** The same for one account. `delayMs`: go ahead, but only after that. */
  attempt(username: string, address: string): { wait: number; delayMs: number };
  succeeded(username: string, address: string): void;
}

/** Long enough to make guessing slow, short enough for somebody at a new computer during an attack. */
const DELAY_MS = 3000;
const REMEMBER_MS = 30 * 24 * 3_600_000, REMEMBER_MAX = 20_000;

export function createLoginGuard(scale = 1, now: () => number = () => performance.now()): LoginGuard {
  // Also what a full classroom behind one router needs.
  const single = createRateLimiter({ perMinute: 20, burst: 30 }, scale, now);
  const network = createRateLimiter({ perMinute: 60, burst: 90 }, scale, now);
  // One person's password, from one place.
  const pair = createRateLimiter({ perMinute: 4, burst: 10 }, scale, now);
  // One person's password, from however many places.
  const account = createRateLimiter({ perMinute: 10, burst: 30 }, scale, now);
  /** When this address last got into this account. The oldest come first. In memory only: after a restart everyone is a stranger, who is slowed down at worst. */
  const known = new Map<string, number>();
  const both = (username: string, address: string): string => `${username.toLowerCase()} ${address}`;

  return {
    admit(address) {
      const wait = single.take(address), net = networkOf(address);
      // An IPv4 network is many customers, and nobody answers for the neighbours.
      return wait > 0 || !net.endsWith('/48') ? wait : network.take(net);
    },
    attempt(username, address) {
      const key = both(username, address), wait = pair.take(key);
      if (wait > 0) return { wait, delayMs: 0 };
      const seen = known.get(key);
      if (seen !== undefined && now() - seen < REMEMBER_MS) return { wait: 0, delayMs: 0 };
      return { wait: 0, delayMs: account.take(username.toLowerCase()) > 0 ? DELAY_MS : 0 };
    },
    succeeded(username, address) {
      const key = both(username, address);
      pair.clear(key);
      if (!known.delete(key)) account.giveBack(username.toLowerCase());
      known.set(key, now());
      if (known.size > REMEMBER_MAX) known.delete(known.keys().next().value!);
    },
  };
}
