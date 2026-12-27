import { readFileSync, readdirSync } from 'node:fs';
import { cpus } from 'node:os';
import { PerformanceObserver, performance } from 'node:perf_hooks';

/**
 * Is it the game that has become slow, or the machine under it? From inside the two look alike: every step takes longer. So the
 * server keeps a yardstick: the same small piece of work, twice a second, from its start to its end. The game has nothing to do
 * with how long that takes. Where a machine is shared with others it changes from one minute to the next, and only this shows it.
 */
const EVERY_MS = 500, ROUNDS = 8000, WARM = 200, MINUTE = 120, TURNS_EVERY = 10;
/** As large as what a step of the world goes through, and in no order: whoever shares the memory with others notices it there first. */
const FIELD = 1 << 18;

/** The collector's ways, as Node numbers them. */
const KINDS: Readonly<Record<number, string>> = { 1: 'what is young', 2: 'what is young, marking first', 4: 'everything', 8: 'a slice of everything', 16: 'weak links' };

export interface Pace {
  /**
   * The piece of work in the last minute, ms: on average, and one in twenty. The average, because somebody who takes the processor away in
   * bursts leaves most of them alone and makes a few of them fifty times as long; the one in the middle never hears of him.
   */
  now: number; p95: number;
  /** The best minute since the start. */
  best: number;
  /** So many times as long as in the best minute. 1 until there is something to compare. */
  times: number;
  /** Of the time in which this thread wanted to work during the last minute, the share in which it was not let. 0 where the system does not say. */
  kept: number;
  /** Share of the last minute the collector of memory held everything up, and its longest pause, ms. */
  collector: number; longest: number;
}
export interface Yardstick { pace(): Pace; /** How much of the time from then to then the collector took, ms. Known a moment later. */ swept(from: number, to: number): number; /** What the collector did in the last minute, by the way it works. */ sweeps(): string; stop(): void }

const mean = (l: readonly number[]): number => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);

export function createYardstick(o: { everyMs?: number; work?: () => number; turns?: () => Turns } = {}): Yardstick {
  const turns = o.turns ?? turnsOf;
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
  let last: number[] = [], best = Infinity, seen: Turns[] = [turns()], pauses: { at: number; ms: number; kind: number }[] = [];
  let n = 0;
  const timer = setInterval(() => {
    last.push(work());
    if (last.length > MINUTE) last.shift();
    if (last.length >= MINUTE / 2) best = Math.min(best, mean(last));
    if (++n % TURNS_EVERY === 0) { seen.push(turns()); if (seen.length > MINUTE / TURNS_EVERY + 1) seen.shift(); }
  }, o.everyMs ?? EVERY_MS);
  timer.unref();
  const minute = (): void => { const from = performance.now() - 60_000; if (pauses.length > 0 && pauses[0]!.at < from) pauses = pauses.filter((p) => p.at >= from); };
  const collector = new PerformanceObserver((list) => { for (const e of list.getEntries()) pauses.push({ at: e.startTime, ms: e.duration, kind: (e as unknown as { detail?: { kind?: number } }).detail?.kind ?? 0 }); minute(); });
  collector.observe({ entryTypes: ['gc'] });
  return {
    pace() {
      minute();
      const sorted = [...last].sort((a, b) => a - b), now = mean(last), a = seen[0]!, b = seen.at(-1)!, ran = b.ran - a.ran, waited = b.waited - a.waited;
      return {
        now, p95: sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? 0, kept: ran + waited > 0 ? waited / (ran + waited) : 0, best: Number.isFinite(best) ? best : now, times: Number.isFinite(best) && best > 0 ? now / best : 1,
        collector: pauses.reduce((n, p) => n + p.ms, 0) / 60_000, longest: pauses.reduce((n, p) => Math.max(n, p.ms), 0),
      };
    },
    swept: (from, to) => pauses.reduce((n, p) => n + Math.max(0, Math.min(to, p.at + p.ms) - Math.max(from, p.at)), 0),
    sweeps() {
      minute(); const kinds = [...new Set(pauses.map((p) => p.kind))];
      return kinds.map((k) => { const l = pauses.filter((p) => p.kind === k); return `${KINDS[k] ?? `kind ${k}`} ${l.length} times a minute, ${(l.reduce((n, p) => n + p.ms, 0) / l.length).toFixed(1)} ms each, ${Math.max(...l.map((p) => p.ms)).toFixed(0)} at most`; }).join('; ') || 'nothing';
    },
    stop() { clearInterval(timer); collector.disconnect(); last = []; pauses = []; },
  };
}

// ── What the system knows ───────────────────────────────────────────────────────

const read = (path: string): string => { try { return readFileSync(path, 'utf8'); } catch { return ''; } };
/** How long this thread has worked since it began, and how long it has stood in line for a processor, ms. */
export interface Turns { ran: number; waited: number }
const turnsOf = (): Turns => { const [ran = 0, waited = 0] = read('/proc/self/schedstat').split(' ').map(Number); return { ran: ran / 1e6, waited: waited / 1e6 }; };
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
    waited: turnsOf().waited, threads, own: process.resourceUsage(),
  };
}
/** What of us has been put out to the disk, and how much of the last minute somebody in our container stood still for want of memory. */
const shortOfMemory = (): string => { const swap = Number(/^VmSwap:\s+(\d+)/m.exec(read('/proc/self/status'))?.[1] ?? 0) / 1000, wants = /^some avg10=[\d.]+ avg60=([\d.]+)/m; return `${swap.toFixed(0)} MB of us put out to the disk, short of memory ${wants.exec(read('/sys/fs/cgroup/memory.pressure'))?.[1] ?? wants.exec(read('/proc/pressure/memory'))?.[1] ?? '?'}% of the last minute`; };
/** Hundredths of a second: what Linux counts the time of a thread in. */
const CLOCK_MS = 10;
export function between(a: Account, b: Account = account()): string[] {
  const ms = Math.max(1, b.at - a.at), share = (v: number): string => `${((v / ms) * 100).toFixed(0)}%`, busy = [...b.threads].map(([id, t]) => ({ name: t.name, ms: (t.used - (a.threads.get(id)?.used ?? 0)) * CLOCK_MS })).filter((t) => t.ms > 0).sort((x, y) => y.ms - x.ms);
  const user = (b.own.userCPUTime - a.own.userCPUTime) / 1000, system = (b.own.systemCPUTime - a.own.systemCPUTime) / 1000;
  return [
    `taken from us: ${b.all > a.all ? (((b.steal - a.steal) / (b.all - a.all)) * 100).toFixed(0) : '?'}% of the machine by others on the same iron, ${share(b.waited - a.waited)} of the time waiting for a processor, ${(b.braked - a.braked).toFixed(0)} ms held back by the container; ${cpus().length} processors`,
    `of one processor: ${share(user)} our own work, ${share(system)} the system's for us, ${b.own.majorPageFault - a.own.majorPageFault} pages from the disk, ${b.own.minorPageFault - a.own.minorPageFault} new ones, put aside ${b.own.involuntaryContextSwitches - a.own.involuntaryContextSwitches} times; ${shortOfMemory()}; threads: ${busy.slice(0, 6).map((t) => `${t.name} ${share(t.ms)}`).join(', ') || 'unknown'}`,
  ];
}
