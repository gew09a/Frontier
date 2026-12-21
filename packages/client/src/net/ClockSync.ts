/**
 * Estimates the server's clock from ping/pong pairs.
 *
 * A pong only ever arrives late, never early, so the exchange with the smallest round trip is the
 * most truthful one. We follow that sample and slew toward it instead of jumping, because every
 * animation on screen is timed against this clock.
 */
const WINDOW = 20;
/** Fastest we bend time while correcting: 4% is invisible and still fixes 40 ms in a second. */
const SLEW_RATE = 0.04;
/** Beyond this the estimate is simply wrong (tab was asleep, server restarted): jump. */
const SNAP_MS = 250;
/** The first few answers are taken as they come so the game is usable right after joining. */
const WARMUP_SAMPLES = 5;

export interface ClockSync {
  /** Rough start value from the welcome message, before any pong. */
  seed(serverTime: number, now: number): void;
  onPong(sentAt: number, serverTime: number, now: number): void;
  /** Advance the slew. Call once per frame. */
  update(now: number): void;
  /** Server time at local time `now`; never runs backwards between calls. */
  serverNow(now: number): number;
  /** Same mapping without the monotonic guard, for frame timestamps that lie slightly in the past. */
  at(now: number): number;
  readonly ping: number;
  readonly jitter: number;
  readonly synced: boolean;
  reset(): void;
}

export function createClockSync(): ClockSync {
  const rtts = new Float64Array(WINDOW);
  const offsets = new Float64Array(WINDOW);
  const sorted = new Float64Array(WINDOW);
  let count = 0;
  let offset = 0;
  let target = 0;
  let lastUpdate = -1;
  let last = -Infinity;
  let ping = 0;
  let jitter = 0;

  return {
    seed(serverTime, now) {
      if (count > 0) return;
      offset = target = serverTime - now;
      last = -Infinity;
    },
    onPong(sentAt, serverTime, now) {
      const rtt = Math.max(0, now - sentAt);
      const slot = count % WINDOW;
      rtts[slot] = rtt;
      offsets[slot] = serverTime + rtt / 2 - now;
      count++;

      const n = Math.min(count, WINDOW);
      let best = 0;
      for (let i = 0; i < n; i++) {
        sorted[i] = rtts[i]!;
        if (rtts[i]! < rtts[best]!) best = i;
      }
      target = offsets[best]!;
      const used = sorted.subarray(0, n);
      used.sort();
      ping = used[n >> 1]!;
      let dev = 0;
      for (let i = 0; i < n; i++) dev += Math.abs(used[i]! - ping);
      jitter = dev / n;
      if (count <= WARMUP_SAMPLES || Math.abs(target - offset) > SNAP_MS) offset = target;
    },
    update(now) {
      const dt = lastUpdate < 0 ? 0 : Math.max(0, now - lastUpdate);
      lastUpdate = now;
      const max = dt * SLEW_RATE;
      offset += Math.max(-max, Math.min(max, target - offset));
    },
    serverNow(now) {
      // Never run backwards: a cast bar that rewinds looks broken. A true jump (> SNAP_MS) is let through.
      const t = now + offset;
      if (t < last && last - t < SNAP_MS) return last;
      last = t;
      return t;
    },
    at: (now) => now + offset,
    get ping() { return ping; },
    get jitter() { return jitter; },
    get synced() { return count >= WARMUP_SAMPLES; },
    reset() {
      count = 0; ping = 0; jitter = 0; lastUpdate = -1; last = -Infinity;
    },
  };
}
