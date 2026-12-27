import { Session } from 'node:inspector/promises';
import { performance } from 'node:perf_hooks';
import { timeSystems } from '../sim/tick.ts';
import type { World } from '../sim/world.ts';
import type { LoopStats } from '../sim/loop.ts';
import { account, between, createYardstick, type Pace, type Yardstick } from './machine.ts';

/**
 * A server that cannot keep up says why, by itself: when the last minute was much too slow it looks over its own shoulder for a few
 * seconds and writes down whether it is the game or the machine, which functions the time went into, and what was going on in the
 * world. When something has taken long in one go, it times the parts of a step for a while and names the one it happens in again.
 * And every ten minutes one line says how things stand: without knowing how it was before, nobody can tell what has changed.
 */
const LOOK_EVERY_MS = 15_000, SLOW_MS = 12, PROFILE_MS = 4000, AGAIN_MS = 20 * 60_000, LINES = 14, PULSE_MS = 10 * 60_000;
/** One step this long is felt by everybody. For so long afterwards every part is timed: asking the clock a hundred times a step is not free. */
const LONG_MS = 150, WATCHED_MS = 10 * 60_000, SAYS_AGAIN_MS = 60_000;
/** So many times its best time for the same piece of work, or kept from working for so much of the time, and it is the machine; so much of all time, and it is the collector. */
const MACHINE_TIMES = 1.7, KEPT_SHARE = 0.3, COLLECTOR_SHARE = 0.15;

export interface Slowness { pace(): Pace; stop(): void }

export function watchSlowness(o: { world: World; loop: { duration(): LoopStats; interval(): LoopStats }; log(line: string): void; lookEveryMs?: number; slowMs?: number; profileMs?: number; pulseMs?: number; yard?: Yardstick }): Slowness {
  const yard = o.yard ?? createYardstick(), slowMs = o.slowMs ?? SLOW_MS;
  let last = -Infinity, slow = 0, busy = false, pulseAt = performance.now() + (o.pulseMs ?? PULSE_MS), watchedUntil = -Infinity, saidAt = -Infinity, many = 0;
  const longest = new Map<string, number>();
  const long = (system: string, zone: string, ms: number): void => { if (ms >= LONG_MS) { many++; const what = `${system} in ${zone}`; if ((longest.get(what) ?? 0) < ms) longest.set(what, ms); } };
  /** One line a minute at most. The same part again and again is a part to look at; another one each time only happened to be on when somebody pulled the plug. */
  const tellLong = (): void => {
    if (many === 0 || performance.now() - saidAt < SAYS_AGAIN_MS) return;
    saidAt = performance.now();
    o.log(`[slow] ${many === 1 ? 'once' : `${many} times`} a part of a step took more than ${LONG_MS} ms in one go${many === 1 ? '' : longest.size === 1 ? ', always the same one' : `, ${longest.size} different ones`}: ${[...longest].sort((x, y) => y[1] - x[1]).slice(0, 6).map(([what, ms]) => `${what} ${ms.toFixed(0)}`).join(', ')}`);
    many = 0; longest.clear();
  };
  const look = async (): Promise<void> => {
    const d = o.loop.duration(), now = performance.now();
    if (d.max > LONG_MS && now > watchedUntil) { watchedUntil = now + WATCHED_MS; timeSystems(long); } else if (now > watchedUntil) timeSystems(null);
    tellLong();
    if (now >= pulseAt) { pulseAt = now + (o.pulseMs ?? PULSE_MS); o.log(`[pace] ${stepsOf(d)}; ${people(o.world)} on; ${paceOf(yard.pace())}; ${memory()}`); }
    slow = d.mean > slowMs ? slow + 1 : 0;
    // Twice in a row: a town being laid out or an old server beside this one are over by then.
    if (slow < 2 || busy || now - last < AGAIN_MS) return;
    busy = true; last = now;
    try {
      o.log(`[slow] ${stepsOf(d)}; ${memory()}`);
      o.log(`[slow] ${verdict(yard.pace(), d.mean)}`);
      for (const line of goingsOn(o.world)) o.log(`[slow] ${line}`);
      const before = account(), lines = await profile(o.profileMs ?? PROFILE_MS);
      for (const line of [...between(before), ...lines]) o.log(`[slow] ${line}`);
    } catch (err) { o.log(`[slow] could not look closer: ${err instanceof Error ? err.message : String(err)}`); } finally { busy = false; }
  };
  const timer = setInterval(() => void look(), o.lookEveryMs ?? LOOK_EVERY_MS);
  timer.unref();
  return { pace: () => yard.pace(), stop() { clearInterval(timer); timeSystems(null); if (!o.yard) yard.stop(); } };
}

const stepsOf = (d: LoopStats): string => `a step takes ${d.mean.toFixed(1)} ms on average, one in twenty ${d.p95.toFixed(0)}, the longest ${d.max.toFixed(0)}`;
const paceOf = (p: Pace): string => `the same small piece of work takes ${p.now.toFixed(2)} ms, one in twenty ${p.p95.toFixed(2)}, in the best minute ${p.best.toFixed(2)}; kept waiting for a processor for ${(p.kept * 100).toFixed(0)}% of the time we wanted one; the collector held us up for ${(p.collector * 100).toFixed(1)}% of the time, ${p.longest.toFixed(0)} ms at most`;
/** What it looks like. The numbers stand beside it, for whoever does not believe it. */
export function verdict(p: Pace, mean: number): string {
  const what = p.kept >= KEPT_SHARE ? `it is the machine: others have the processor for ${(p.kept * 100).toFixed(0)}% of the time we want it, a step would be ${(mean * (1 - p.kept)).toFixed(1)} ms without them`
    : p.times >= MACHINE_TIMES ? `it is the machine: everything takes ${p.times.toFixed(1)} times as long as in its best minute, a step would be ${(mean / p.times).toFixed(1)} ms there`
    : p.collector >= COLLECTOR_SHARE ? 'it is the collector of memory: too much is alive for the room there is' : 'it is the game: the machine is as quick as at its best';
  return `${what}; ${paceOf(p)}`;
}
const memory = (): string => { const m = process.memoryUsage(); return `heap ${mb(m.heapUsed)} of ${mb(m.heapTotal)}, buffers ${mb(m.external)}, resident ${mb(m.rss)} MB`; };
const people = (w: World): number => { let n = 0; for (const z of w.zones.values()) n += z.players.size; return n; };
const mb = (v: number): string => (v / 1e6).toFixed(0);

/** Where people are and how much is awake round them. Places and numbers, no names. */
function goingsOn(world: World): string[] {
  const somebody = [...world.zones.values()].some((z) => z.players.size > 0);
  return [...world.zones].flatMap(([key, z]) => {
    if (z.players.size === 0 && (somebody || z.lively.size < 50)) return [];
    const at = [...z.players.values()].map((p) => `${p.state} at ${p.move.x.toFixed(0)}/${p.move.y.toFixed(0)}/${p.move.z.toFixed(0)}`), states = new Map<string, number>();
    for (const e of z.enemies.values()) if (z.lively.has(e.id)) states.set(e.ai.state, (states.get(e.ai.state) ?? 0) + 1);
    return [`${key}: ${at.length ? `players ${at.join(', ')}; ` : ''}${z.enemies.size} enemies, ${z.lively.size} awake (${[...states].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([s, n]) => `${n} ${s}`).join(', ')})`];
  });
}

interface Node { id: number; callFrame: { functionName: string; url: string; lineNumber: number }; children?: number[] }
async function profile(ms: number): Promise<string[]> {
  const s = new Session();
  s.connect();
  try {
    await s.post('Profiler.enable'); await s.post('Profiler.setSamplingInterval', { interval: 1000 }); await s.post('Profiler.start');
    await new Promise((r) => { setTimeout(r, ms); });
    const { profile: p } = await s.post('Profiler.stop') as { profile: { nodes: Node[]; samples?: number[]; timeDeltas?: number[]; startTime: number; endTime: number } };
    const byId = new Map(p.nodes.map((n) => [n.id, n])), parent = new Map<number, number>(), own = new Map<string, number>(), all = new Map<string, number>(), total = p.endTime - p.startTime;
    for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
    const name = (n: Node): string => `${n.callFrame.functionName || '(nameless)'} ${n.callFrame.url.split('/').slice(-2).join('/')}:${n.callFrame.lineNumber + 1}`;
    (p.samples ?? []).forEach((id, i) => {
      const us = p.timeDeltas?.[i] ?? 0, n = byId.get(id)!;
      if (n.callFrame.functionName === '(idle)' || n.callFrame.functionName === '(root)') return;
      own.set(name(n), (own.get(name(n)) ?? 0) + us);
      const seen = new Set<string>();
      for (let at: number | undefined = id; at !== undefined; at = parent.get(at)) { const k = name(byId.get(at)!); if (!seen.has(k)) { seen.add(k); all.set(k, (all.get(k) ?? 0) + us); } }
    });
    const top = (m: Map<string, number>, n: number): string => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, us]) => `${((us / total) * 100).toFixed(0)}% ${k}`).join(' | ');
    return [`itself: ${top(own, LINES)}`, `with all below: ${top(all, LINES * 2 + 4)}`];
  } finally { s.disconnect(); }
}
