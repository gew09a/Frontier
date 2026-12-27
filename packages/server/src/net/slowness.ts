import { readFileSync } from 'node:fs';
import { Session } from 'node:inspector/promises';
import { cpus, loadavg } from 'node:os';
import type { World } from '../sim/world.ts';
import type { LoopStats } from '../sim/loop.ts';

/**
 * A server that cannot keep up says why, by itself: when the last minute was much too slow it looks over its own shoulder for a few
 * seconds and writes down which functions the time went into, and what was going on in the world. Seldom enough to cost nothing.
 */
const LOOK_EVERY_MS = 15_000, SLOW_MS = 20, PROFILE_MS = 4000, AGAIN_MS = 20 * 60_000, LINES = 14;

export interface Slowness { stop(): void }

export function watchSlowness(o: { world: World; loop: { duration(): LoopStats; interval(): LoopStats }; log(line: string): void; lookEveryMs?: number; slowMs?: number; profileMs?: number }): Slowness {
  let last = -Infinity, slow = 0, busy = false;
  /** How long the same small sum took while all was well. */
  let sum = Infinity;
  const look = async (): Promise<void> => {
    const d = o.loop.duration();
    if (d.mean < (o.slowMs ?? SLOW_MS) / 2) sum = Math.min(sum, doSum());
    slow = d.mean > (o.slowMs ?? SLOW_MS) ? slow + 1 : 0;
    // Twice in a row: a town being laid out or an old server beside this one are over by then.
    if (slow < 2 || busy || performance.now() - last < AGAIN_MS) return;
    busy = true; last = performance.now();
    try {
      o.log(`[slow] a step takes ${d.mean.toFixed(0)} ms on average, one in twenty ${d.p95.toFixed(0)}, the longest ${d.max.toFixed(0)}; heap ${mb(process.memoryUsage().heapUsed)} of ${mb(process.memoryUsage().heapTotal)}, resident ${mb(process.memoryUsage().rss)} MB`);
      for (const line of goingsOn(o.world)) o.log(`[slow] ${line}`);
      const now = doSum(), before = machine(), used = process.resourceUsage(), at = performance.now();
      const lines = await profile(o.profileMs ?? PROFILE_MS);
      o.log(`[slow] the machine: the same sum takes ${now.toFixed(1)} ms${Number.isFinite(sum) ? `, ${sum.toFixed(1)} when all was well` : ''}; ${since(before)}; load ${loadavg().map((v) => v.toFixed(1)).join(' ')} on ${cpus().length} cores`);
      o.log(`[slow] of a processor: ${spent(used, performance.now() - at)}`);
      for (const line of lines) o.log(`[slow] ${line}`);
    } catch (err) { o.log(`[slow] could not look closer: ${err instanceof Error ? err.message : String(err)}`); } finally { busy = false; }
  };
  const timer = setInterval(() => void look(), o.lookEveryMs ?? LOOK_EVERY_MS);
  timer.unref();
  return { stop() { clearInterval(timer); } };
}
/** The same work every time: if that has become slow, it is the machine and not the game. */
function doSum(): number { const t = performance.now(); let x = 0; for (let i = 1; i < 2_000_000; i++) x += Math.sqrt(i) / (x + 1); return x > 0 ? performance.now() - t : 0; }
/** What Linux knows about time somebody else has taken from us: `steal` by other machines on the same iron, and the brake of our own container. */
interface Taken { steal: number; all: number; braked: number }
const read = (path: string): string => { try { return readFileSync(path, 'utf8'); } catch { return ''; } };
function machine(): Taken {
  const t = (/^cpu +(.*)$/m.exec(read('/proc/stat'))?.[1] ?? '').split(' ').map(Number);
  return { steal: t[7] ?? 0, all: t.slice(0, 8).reduce((a, b) => a + (b || 0), 0), braked: Number(/^throttled_usec (\d+)/m.exec(read('/sys/fs/cgroup/cpu.stat'))?.[1] ?? 0) };
}
function since(a: Taken): string { const b = machine(); return `${b.all > a.all ? (((b.steal - a.steal) / (b.all - a.all)) * 100).toFixed(0) : '?'}% of the time stolen by others, ${((b.braked - a.braked) / 1000).toFixed(0)} ms braked`; }
const mb = (v: number): string => (v / 1e6).toFixed(0);
/** Time in our own program against time the system works for us: memory that is fetched back from the disk or given out and taken again shows only there, and in no profile. */
function spent(a: NodeJS.ResourceUsage, ms: number): string {
  const b = process.resourceUsage(), share = (us: number): string => `${(us / ms / 10).toFixed(0)}%`;
  return `${share(b.userCPUTime - a.userCPUTime)} ours (all threads), ${share(b.systemCPUTime - a.systemCPUTime)} the system's, ${b.majorPageFault - a.majorPageFault} pages from the disk, ${b.minorPageFault - a.minorPageFault} new ones, put aside ${b.involuntaryContextSwitches - a.involuntaryContextSwitches} times`;
}

/** Where people are and how much is awake round them. Places and numbers, no names. */
function goingsOn(world: World): string[] {
  return [...world.zones].flatMap(([key, z]) => {
    if (z.players.size === 0 && z.lively.size < 50) return [];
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
