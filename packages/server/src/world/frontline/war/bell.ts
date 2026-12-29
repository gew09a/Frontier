import { FOOTPRINTS } from '@frontier/shared';
import { nodeOf, type NodeLayout } from '@frontier/shared/frontline';
import { requestState } from '../../../sim/ai/types.ts';
import { createNpc, type EnemyEntity } from '../../../sim/entities.ts';
import { addEntity, removeEntity } from '../../../sim/zone.ts';
import { frontSpawn, type FrontSpawn } from './people.ts';
import { nearestTo, roleOf, type FrontWar, type Site } from './state.ts';

/**
 * A place wakes up, and somebody is there to see it (shared/src/frontline/places/alarm.ts). Whoever was at work runs for the nearest door, the
 * children first; whoever has an axe comes out of one; and soldiers are those who have just marched in, not others who stand there all at once.
 */
interface Run { id: number; x: number; z: number; until: number; /** He stays there: it is his post. */ stays?: true; /** He has had enough and goes, but not while somebody is at him. */ leaves?: true }
interface Waking { runs: Run[]; /** Until when newcomers come out of a door or up the road, and from which step on. */ out: Map<Site, { until: number; seen: Set<number> }> }
const wakings = new WeakMap<FrontWar, Waking>(), wasAt = new WeakMap<Site, number>();
const of = (f: FrontWar): Waking => { let w = wakings.get(f); if (!w) wakings.set(f, w = { runs: [], out: new Map() }); return w; };
const SEEN_M = 140, RUN = 4.8, LONGEST_MS = 20_000, COMING_MS = 2500, MARCHED_M = 110;
const HOUSES: ReadonlySet<string> = new Set(['sod_hut', 'hide_hut', 'burrow_hut', 'byre', 'lodge', 'vhar_hall', 'host_barracks', 'war_tent']);

function doorBy(l: NodeLayout, x: number, z: number, least = 0): { x: number; z: number } | null {
  let best: { x: number; z: number } | null = null, near = 60;
  for (const q of l.structures) {
    if (!HOUSES.has(q.kind)) continue;
    const b = FOOTPRINTS[q.kind], out = (b.k === 'box' ? b.hz : b.k === 'circle' ? b.r : 0) * q.s + 0.9, p = { x: q.x + Math.sin(q.yaw) * out, z: q.z + Math.cos(q.yaw) * out }, d = Math.hypot(p.x - x, p.z - z);
    if (d < near && d >= least) { near = d; best = p; }
  }
  return best;
}

const send = (e: EnemyEntity, to: { x: number; z: number }): void => { e.march = { path: [{ x: e.move.x, z: e.move.z }, to], next: 1, aside: 0, arrived: false, siege: 'bell', patrol: false, run: RUN, gate: 0, yard: null, prowlAt: 0 }; requestState(e, 'march'); };

/** Just before the cells round a place are asked who lives there now. */
export function bellRings(f: FrontWar, s: Site): void {
  const { zone } = f, ready = s.wire.phase === 'enemy' ? s.wire.rdy ?? 0 : -1, was = wasAt.get(s) ?? ready;
  wasAt.set(s, ready);
  if (ready <= was || was < 0 || !s.layout || nearestTo(zone, nodeOf(f.plan, s.id).x, nodeOf(f.plan, s.id).z) > Math.max(SEEN_M, nodeOf(f.plan, s.id).r)) return;
  const w = of(f), seen = new Set<number>();
  for (const e of zone.enemies.values()) {
    const q = frontSpawn(e.slot?.spawn); if (q?.front !== s.id) continue;
    seen.add(e.id);
    // Whoever slept, drilled or skinned something has something else to do now.
    const at = e.slot!.spawn as FrontSpawn; if (was === 0 && !e.mild && at.habit) { const { habit: _was, ...awake } = at; e.slot!.spawn = awake as FrontSpawn; e.ai.doing = null; }
    if (was > 0 || !e.mild || e.state === 'dead' || e.threat.entries.size > 0) continue;
    const door = doorBy(s.layout, e.move.x, e.move.z); if (!door) continue;
    // His place there is gone in a moment, and nobody else shall put him away: he runs, and then he is gone (tendBells).
    if (e.slot) e.slot.entityId = null;
    send(e, door); w.runs.push({ id: e.id, ...door, until: zone.now + LONGEST_MS });
  }
  // A child of the layout is gone with it; the one that runs is another, in the same place.
  if (was === 0) for (const c of [...zone.npcs.values()]) {
    const r = roleOf(c); if (r?.node !== s.id || !r.key.startsWith('child.')) continue;
    const door = doorBy(s.layout, c.move.x, c.move.z); if (!door) continue;
    const e = createNpc(zone.nextId(), 'person', c.name, null, c.move.x, c.move.z, Math.atan2(door.x - c.move.x, door.z - c.move.z), zone.collision, { body: 'folk_child' });
    e.awakeUntil = Infinity; addEntity(zone, e); w.runs.push({ id: e.id, ...door, until: zone.now + LONGEST_MS });
  }
  w.out.set(s, { until: zone.now + COMING_MS, seen });
}

/**
 * One man fewer in a camp, and somebody looks on: he gets up and walks off, away from whoever is there, and is gone when he is far enough.
 * `keys`: who could go, the last to come first. Returns the one who does; null: nobody sees it, or all of them have their hands full.
 */
const LEAVES_M = 62, LEAVING = 3.1;
export function goesHome(f: FrontWar, s: Site, keys: readonly string[]): string | null {
  const { zone } = f, all = new Map<string, EnemyEntity>();
  for (const e of zone.enemies.values()) { const q = frontSpawn(e.slot?.spawn); if (q?.front === s.id && e.state !== 'dead' && e.threat.entries.size === 0) all.set(q.key, e); }
  for (const key of keys) {
    const e = all.get(key); if (!e || nearestTo(zone, e.move.x, e.move.z) > SEEN_M) continue;
    const by = [...zone.players.values()].reduce((a, b) => (Math.hypot(b.move.x - e.move.x, b.move.z - e.move.z) < Math.hypot(a.move.x - e.move.x, a.move.z - e.move.z) ? b : a)), a = Math.atan2(e.move.x - by.move.x, e.move.z - by.move.z);
    // Where he can put his feet: straight away from them, or as near to that as the hill lets him.
    const to = [0, 0.5, -0.5, 1, -1, 1.6, -1.6].map((t) => ({ x: e.move.x + Math.sin(a + t) * LEAVES_M, z: e.move.z + Math.cos(a + t) * LEAVES_M })).find((p) => Math.abs(zone.collision.height(p.x, p.z) - e.move.y) < 14) ?? { x: e.move.x + Math.sin(a) * LEAVES_M, z: e.move.z + Math.cos(a) * LEAVES_M };
    if (e.slot) e.slot.entityId = null;
    e.ai.doing = null; send(e, to); if (e.march) e.march.run = LEAVING;
    of(f).runs.push({ id: e.id, ...to, until: zone.now + LONGEST_MS + 4000, leaves: true });
    return key;
  }
  return null;
}

/** Once a second: whoever sleeps wakes up when somebody fights between the houses, and that takes a breath or two. */
const HEARS_MS = 3000, since = new WeakMap<Site, number>();
export function fightIn(f: FrontWar, s: Site): boolean {
  if (s.wire.phase !== 'enemy' || (s.wire.rdy ?? 0) > 0 || !s.layout) return false;
  let loud = false; for (const e of f.zone.enemies.values()) if (e.threat.entries.size > 0 && e.state !== 'dead') { const q = frontSpawn(e.slot?.spawn); if (q?.front === s.id && q.camp_ === 'captain') { loud = true; break; } }
  if (!loud) { since.delete(s); return false; }
  const at = since.get(s); if (at === undefined) { since.set(s, f.zone.now); return false; }
  return f.zone.now - at >= HEARS_MS;
}

/** Somebody new does not stand there all at once: he comes from there, at a run, to what is his place. */
export function comeFrom(f: FrontWar, e: EnemyEntity, from: { x: number; z: number }, way?: readonly { x: number; z: number }[]): void {
  const home = { x: e.move.x, z: e.move.z }; e.home.x = home.x; e.home.z = home.z; e.move.x = from.x; e.move.z = from.z; e.move.y = f.zone.collision.height(from.x, from.z); e.move.yaw = e.ai.lookYaw = Math.atan2(home.x - from.x, home.z - from.z); e.ai.doing = null;
  send(e, home); if (way && e.march) e.march.path = [{ x: from.x, z: from.z }, ...way]; of(f).runs.push({ id: e.id, ...home, until: f.zone.now + LONGEST_MS, stays: true });
}
/** Every tick, after the spawner. */
export function tendBells(f: FrontWar, dt: number): void {
  const w = wakings.get(f); if (!w || (w.runs.length === 0 && w.out.size === 0)) return;
  const { zone } = f;
  w.runs = w.runs.filter((r) => {
    const c = zone.npcs.get(r.id), e = c ?? zone.enemies.get(r.id); if (!e || e.state === 'dead') return false;
    const dx = r.x - e.move.x, dz = r.z - e.move.z, d = Math.hypot(dx, dz);
    if (c && d > 0) { const go = Math.min(d, (RUN * dt) / 1000); c.move.x += (dx / d) * go; c.move.z += (dz / d) * go; c.move.y = zone.collision.height(c.move.x, c.move.z); c.move.yaw = Math.atan2(dx, dz); c.spd = RUN; }
    if (r.leaves && (e as EnemyEntity).threat.entries.size > 0) { r.until = zone.now + LONGEST_MS; return true; }
    if (!c && (e as EnemyEntity).threat.entries.size > 0) { if (r.stays) (e as EnemyEntity).march = null; return !r.stays && zone.now < r.until; }
    // Two metres from its end a march is over (sim/ai/march.ts), and whoever stands about after it looks for a quarrel.
    if (d > (c ? 0.6 : r.stays ? 2.3 : 2.6) && zone.now < r.until) return true;
    if (r.stays) { const q = e as EnemyEntity; q.march = null; if (q.state !== 'idle') requestState(q, 'idle'); return false; }
    removeEntity(zone, r.id); return false;
  });
  for (const [s, o] of w.out) {
    if (zone.now > o.until || !s.layout) { w.out.delete(s); continue; }
    for (const e of zone.enemies.values()) {
      const q = frontSpawn(e.slot?.spawn); if (q?.front !== s.id || o.seen.has(e.id) || e.state === 'dead') continue;
      o.seen.add(e.id); if (e.threat.entries.size > 0 || q.camp_ !== 'captain' || q.captain) continue;
      // One who has marched in takes this post; without one, whoever it is comes out of a door.
      let from: { x: number; z: number } | null = null, man: number | null = null;
      for (const id of f.stragglers) { const m = zone.enemies.get(id); if (m && m.state !== 'dead' && m.threat.entries.size === 0 && Math.hypot(m.move.x - e.move.x, m.move.z - e.move.z) < MARCHED_M) { from = { x: m.move.x, z: m.move.z }; man = id; break; } }
      if (man !== null) { f.stragglers.delete(man); removeEntity(zone, man); }
      from ??= doorBy(s.layout, e.move.x, e.move.z, 4); if (!from) continue;
      comeFrom(f, e, from);
    }
  }
}
