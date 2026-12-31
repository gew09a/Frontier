import { performance } from 'node:perf_hooks';
import { TICK_MS } from '@frontier/shared';

/**
 * Drift-corrected fixed-rate loop. Ticks are scheduled on an absolute 50 ms grid, so an error in
 * one tick never leaks into the next; the tick callback gets the SCHEDULED time, which makes
 * simulated time perfectly even no matter how noisy the machine is.
 */
export interface LoopStats { mean: number; p95: number; /** One in a hundred takes longer. */ p99: number; max: number }

export interface Loop {
  start(): void;
  stop(): void;
  readonly running: boolean;
  /** Scheduled ticks abandoned after stalls longer than the catch-up window. */
  readonly skipped: number;
  /** performance.now() at the start of the last tick. */
  readonly lastTickAt: number;
  duration(): LoopStats;
  interval(): LoopStats;
}

/** Timers fire up to ~1 ms late (on Windows, one step of its 15.6 ms clock), so sleep to just before the deadline and spin the rest. */
const SPIN_MS = process.platform === 'win32' ? 16 : 1.6;
/** After a stall run at most this many late ticks back to back, then give up on the rest. */
const MAX_CATCH_UP = 4;
/** One minute of history. */
const WINDOW = 1200;

export function createLoop(tick: (now: number) => void, onError: (err: unknown) => void): Loop {
  const durations = createSamples(WINDOW), intervals = createSamples(WINDOW);
  let running = false, skipped = 0, nextAt = 0, lastTickAt = 0;
  let timer: NodeJS.Timeout | undefined, immediate: NodeJS.Immediate | undefined;
  /** Late ticks in a row so far. */
  let late = 0;

  const schedule = (): void => {
    if (!running) return;
    const wait = nextAt - performance.now();
    if (wait > SPIN_MS) timer = setTimeout(schedule, Math.max(1, Math.floor(wait - SPIN_MS)));
    // setImmediate, not a busy loop: sockets are still served while we wait out the last moment.
    else if (wait > 0) immediate = setImmediate(schedule);
    else run();
  };

  const run = (): void => {
    const start = performance.now();
    if (lastTickAt > 0) intervals.push(start - lastTickAt);
    lastTickAt = start;
    const at = nextAt;
    nextAt += TICK_MS;
    // One broken tick must not take the server (and everyone's session) down with it.
    try { tick(at); } catch (err) { onError(err); }
    durations.push(performance.now() - start);
    if (performance.now() < nextAt) { late = 0; schedule(); return; }
    if (++late >= MAX_CATCH_UP) {
      const behind = Math.floor((performance.now() - nextAt) / TICK_MS);
      if (behind > 0) { skipped += behind; nextAt += behind * TICK_MS; }
      late = 0;
    }
    // Back to back, but not in one breath: what players have sent during the pause belongs in these very ticks.
    immediate = setImmediate(() => { if (running) run(); });
  };

  return {
    start() {
      if (running) return;
      running = true;
      nextAt = performance.now() + TICK_MS;
      schedule();
    },
    stop() {
      running = false;
      clearTimeout(timer);
      clearImmediate(immediate);
    },
    get running() { return running; },
    get skipped() { return skipped; },
    get lastTickAt() { return lastTickAt; },
    duration: () => durations.summary(),
    interval: () => intervals.summary(),
  };
}

interface Samples { push(v: number): void; summary(): LoopStats }

function createSamples(size: number): Samples {
  const buf = new Float64Array(size);
  let count = 0;
  return {
    push(v) { buf[count++ % size] = v; },
    summary() {
      const n = Math.min(count, size);
      if (n === 0) return { mean: 0, p95: 0, p99: 0, max: 0 };
      const sorted = buf.slice(0, n).sort();
      let sum = 0;
      for (const v of sorted) sum += v;
      return { mean: sum / n, p95: sorted[Math.min(n - 1, Math.floor(n * 0.95))]!, p99: sorted[Math.min(n - 1, Math.floor(n * 0.99))]!, max: sorted[n - 1]! };
    },
  };
}
