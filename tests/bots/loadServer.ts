import type { EntityFull, InventoryState, ItemInstance, ZoneId } from '@frontier/shared';
import { loadConfig } from '../../packages/server/src/config.ts';
import { startServer } from '../../packages/server/src/server.ts';
import type { QuestLogState } from '../../packages/server/src/world/types.ts';

/**
 * The real server, configured from the environment as always, with an ear for load.ts: it can say
 * what is true at the end of a given tick, how it is doing, and what it held in memory at the end.
 */
export interface Truth { tick: number; zones: Partial<Record<string, EntityFull[]>>; players: { id: number; zone: ZoneId; x: number; z: number }[] }
/** A pause between two ticks that players could feel, and how much of it this process was really computing. */
export interface Hitch { tick: number; ms: number; cpuMs: number }
export interface Vitals { hitches: Hitch[]; ticks: number; spanMs: number; mean: number; p95: number; max: number; skipped: number; heapMb: number; rssMb: number; cpuPerTick: number }
export interface Held { id: string; name: string; level: number; xp: number; inv: InventoryState; bank: readonly ItemInstance[]; quests: QuestLogState }
export type Ask = { q: 'sample' } | { q: 'vitals' } | { q: 'stop' };
export type Answer = { a: 'up'; port: number } | { a: 'soon'; tick: number } | { a: 'truth'; truth: Truth } | { a: 'vitals'; vitals: Vitals } | { a: 'held'; held: Held[] } | { a: 'stopped'; unsaved: string[] };

/** Far enough ahead that every bot hears of it in time. */
const AHEAD_TICKS = 40;
const say = (m: Answer): void => { process.send!(m); };
/** Only there when started with --expose-gc. Without it, memory would mostly show when the collector last felt like it. */
const { gc } = globalThis as { gc?: () => void };

let wanted = -1;
const s = await startServer({ ...loadConfig(process.env, []), onTicked: () => { watch(); if (s.world.startZone.tick === wanted) tell(); } });
const { world } = s;

const HITCH_MS = 150;
const DEBUG = process.env.LOAD_DEBUG === '1', dropped = new Map<number, { n: number; gap: number; at: number }>();
let hitches: Hitch[] = [], tickedAt = 0, cpuThen = process.cpuUsage();
function watch(): void {
  const now = performance.now(), ms = now - tickedAt, cpu = process.cpuUsage();
  if (tickedAt > 0 && ms > HITCH_MS) hitches.push({ tick: world.tick, ms, cpuMs: (cpu.user + cpu.system - cpuThen.user - cpuThen.system) / 1000 });
  if (DEBUG) watchDrops(ms);
  tickedAt = now;
  cpuThen = cpu;
}

/** Whose steps went unused this tick, and why. */
function watchDrops(ms: number): void {
  for (const zone of world.zones.values()) for (const p of zone.players.values()) {
    const c = p.control, d = dropped.get(p.id) ?? { n: 0, gap: 0, at: 0 };
    if (c.lastCommandAt !== d.at) { d.gap = c.lastCommandAt - d.at; d.at = c.lastCommandAt; }
    if (c.dropped > d.n) console.log(`dropped ${c.dropped - d.n} of ${p.name} in tick ${world.tick}: late ${zone.lateMs.toFixed(0)} ms, ${ms.toFixed(0)} ms since the last tick, bank left ${c.bank.toFixed(1)}, grace ${c.grace.toFixed(1)}, queue left ${c.queue.length}, ${d.gap.toFixed(0)} ms between the last two messages`);
    d.n = c.dropped;
    dropped.set(p.id, d);
  }
}

function tell(): void {
  const truth: Truth = { tick: wanted, zones: {}, players: [] };
  for (const [id, zone] of world.zones) {
    truth.zones[id] = [...zone.entities.values()].map((e) => e.wire);
    for (const p of zone.players.values()) truth.players.push({ id: p.id, zone: id as ZoneId, x: p.move.x, z: p.move.z });
  }
  say({ a: 'truth', truth });
}

let since = { tick: world.tick, at: performance.now(), cpu: process.cpuUsage(), skipped: 0 };
function vitals(): Vitals {
  const now = performance.now(), used = process.cpuUsage(since.cpu), ticks = world.tick - since.tick, { duration: d, skippedTicks } = s.stats();
  const v: Vitals = { hitches, ticks, spanMs: now - since.at, mean: d.mean, p95: d.p95, max: d.max, skipped: skippedTicks - since.skipped, heapMb: 0, rssMb: 0, cpuPerTick: (used.user + used.system) / 1000 / Math.max(1, ticks) };
  hitches = [];
  gc?.();
  const { heapUsed, rss } = process.memoryUsage();
  since = { tick: world.tick, at: performance.now(), cpu: process.cpuUsage(), skipped: skippedTicks };
  return { ...v, heapMb: heapUsed / 2 ** 20, rssMb: rss / 2 ** 20 };
}

async function stop(): Promise<void> {
  // Now, between two ticks, and then never another one.
  say({
    a: 'held',
    held: [...world.zones.values()].flatMap((zone) => [...zone.players.values()].map((p) => ({ id: p.characterId!, name: p.name, level: p.level, xp: Math.round(p.self.xp), inv: p.inv, bank: p.bank, quests: p.quests }))),
  });
  say({ a: 'stopped', unsaved: await s.close() });
  process.disconnect();
}

process.on('message', (m: Ask) => {
  if (m.q === 'sample') { wanted = world.startZone.tick + AHEAD_TICKS; say({ a: 'soon', tick: wanted }); }
  else if (m.q === 'vitals') say({ a: 'vitals', vitals: vitals() });
  else void stop();
});
process.on('disconnect', () => { void s.close().then(() => process.exit(0)); });
say({ a: 'up', port: s.port });
