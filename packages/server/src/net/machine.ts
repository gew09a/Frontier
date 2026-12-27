import { readFileSync, readdirSync } from 'node:fs';
import { PerformanceObserver, performance } from 'node:perf_hooks';

/**
 * Is it the game that has become slow, or the machine under it? From inside the two look alike: every step takes longer. So the
 * server keeps a yardstick: the same small piece of work, twice a second, from its start to its end. The game has nothing to do
 * with how long that takes. Where a machine is shared with others it changes from one minute to the next, and only this shows it.
 */
const EVERY_MS = 500, ROUNDS = 8000, WARM = 200, MINUTE = 120;
/** As large as what a step of the world goes through, and in no order: whoever shares the memory with others notices it there first. */
const FIELD = 1 << 18;

export interface Pace {
  /** The piece of work in the last minute, ms: in the middle, and one in twenty. */
  now: number; p95: number;
  /** The best minute since the start. */
  best: number;
  /** So many times as long as in the best minute. 1 until there is something to compare. */
  times: number;
  /** Share of the last minute the collector of memory held everything up, and its longest pause, ms. */
  collector: number; longest: number;
}
export interface Yardstick { pace(): Pace; stop(): void }

const middle = (sorted: readonly number[], share: number): number => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] ?? 0;

export function createYardstick(o: { everyMs?: number; work?: () => number } = {}): Yardstick {
  const field = new Float64Array(FIELD);
  for (let i = 0; i < FIELD; i++) field[i] = (i * 7919) % FIELD;
  const work = o.work ?? ((): number => {
    const from = performance.now();
    let x = 1, k = 0;
    for (let i = 0; i < ROUNDS; i++) { k = (k * 31 + 7919 + (x | 0)) & (FIELD - 1); x += Math.sqrt(field[k]! + i) / (x + 1); }
    return x > 0 ? performance.now() - from : 0;
  });
  // The first ones are run by a compiler that is still learning, and would make everything after them look quick.
  for (let i = 0; i < WARM; i++) work();
  let last: number[] = [], best = Infinity, pauses: { at: number; ms: number }[] = [];
  const timer = setInterval(() => {
    last.push(work());
    if (last.length > MINUTE) last.shift();
    if (last.length >= MINUTE / 4) best = Math.min(best, middle([...last].sort((a, b) => a - b), 0.5));
  }, o.everyMs ?? EVERY_MS);
  timer.unref();
  const minute = (): void => { const from = performance.now() - 60_000; if (pauses.length > 0 && pauses[0]!.at < from) pauses = pauses.filter((p) => p.at >= from); };
  const collector = new PerformanceObserver((list) => { for (const e of list.getEntries()) pauses.push({ at: e.startTime, ms: e.duration }); minute(); });
  collector.observe({ entryTypes: ['gc'] });
  return {
    pace() {
      minute();
      const sorted = [...last].sort((a, b) => a - b), now = middle(sorted, 0.5);
      return {
        now, p95: middle(sorted, 0.95), best: Number.isFinite(best) ? best : now, times: Number.isFinite(best) && best > 0 ? now / best : 1,
        collector: pauses.reduce((n, p) => n + p.ms, 0) / 60_000, longest: pauses.reduce((n, p) => Math.max(n, p.ms), 0),
      };
    },
    stop() { clearInterval(timer); collector.disconnect(); last = []; pauses = []; },
  };
}

// ── What the system knows ───────────────────────────────────────────────────────

const read = (path: string): string => { try { return readFileSync(path, 'utf8'); } catch { return ''; } };
const words = (stat: string): string[] => stat.slice(stat.lastIndexOf(')') + 2).split(' ');

/** Time that others have taken from us, and time we have used ourselves, thread by thread. Everything counts up; two of them make an answer. */
export interface Account {
  at: number;
  /** Of the whole machine: taken by others on the same iron, and all there was. */ steal: number; all: number;
  /** How long our own container has been held back, ms. */ braked: number;
  /** How long this thread has been ready to go on and was not let, ms. */ waited: number;
  /** Ticks of the processor's clock by thread. The first one is the game. */ threads: Map<string, { name: string; used: number }>;
  own: NodeJS.ResourceUsage;
}
export function account(): Account {
  const t = (/^cpu +(.*)$/m.exec(read('/proc/stat'))?.[1] ?? '').split(' ').map(Number), threads = new Map<string, { name: string; used: number }>();
  let ids: string[] = [];
  try { ids = readdirSync('/proc/self/task'); } catch { /* Not Linux: then it says less. */ }
  for (const id of ids) { const s = read(`/proc/self/task/${id}/stat`), w = words(s); if (w.length > 13) threads.set(id, { name: Number(id) === process.pid ? 'the game' : s.slice(s.indexOf('(') + 1, s.lastIndexOf(')')), used: Number(w[11]) + Number(w[12]) }); }
  return {
    at: performance.now(), steal: t[7] ?? 0, all: t.slice(0, 8).reduce((a, b) => a + (b || 0), 0), braked: Number(/^throttled_usec (\d+)/m.exec(read('/sys/fs/cgroup/cpu.stat'))?.[1] ?? 0) / 1000,
    waited: Number(read('/proc/self/schedstat').split(' ')[1] ?? 0) / 1e6, threads, own: process.resourceUsage(),
  };
}
/** Hundredths of a second: what Linux counts the time of a thread in. */
const CLOCK_MS = 10;
export function between(a: Account, b: Account = account()): string[] {
  const ms = Math.max(1, b.at - a.at), share = (v: number): string => `${((v / ms) * 100).toFixed(0)}%`, busy = [...b.threads].map(([id, t]) => ({ name: t.name, ms: (t.used - (a.threads.get(id)?.used ?? 0)) * CLOCK_MS })).filter((t) => t.ms > 0).sort((x, y) => y.ms - x.ms);
  const user = (b.own.userCPUTime - a.own.userCPUTime) / 1000, system = (b.own.systemCPUTime - a.own.systemCPUTime) / 1000;
  return [
    `taken from us: ${b.all > a.all ? (((b.steal - a.steal) / (b.all - a.all)) * 100).toFixed(0) : '?'}% of the machine by others on the same iron, ${share(b.waited - a.waited)} of the time waiting for a processor, ${(b.braked - a.braked).toFixed(0)} ms held back by the container`,
    `of one processor: ${share(user)} our own work, ${share(system)} the system's for us, ${b.own.majorPageFault - a.own.majorPageFault} pages from the disk, ${b.own.minorPageFault - a.own.minorPageFault} new ones, put aside ${b.own.involuntaryContextSwitches - a.own.involuntaryContextSwitches} times; threads: ${busy.slice(0, 6).map((t) => `${t.name} ${share(t.ms)}`).join(', ') || 'unknown'}`,
  ];
}
