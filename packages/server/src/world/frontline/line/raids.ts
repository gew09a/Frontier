import type { EnemyId } from '@frontier/shared';
import { foeFor, ourWorks, oursAt, phasesOf, tierAt, worksOf, type StretchId } from '@frontier/shared/frontline';
import { requestState } from '../../../sim/ai/types.ts';
import type { EnemyEntity } from '../../../sim/entities.ts';
import { removeEntity, type Zone } from '../../../sim/zone.ts';
import { luckOf, nearestTo, type FrontWar } from '../war/state.ts';
import { COMING } from './coming.ts';
import { manOf } from './traffic.ts';

/**
 * Before a front that stands still there is never quite peace: now and then a handful of theirs comes out of the gate at our post, fights with whoever stands there,
 * and goes home if anybody is left. Only where somebody sees it; nothing is won or lost by it but quiet.
 */
const SEEN_M = 120, FIRST_MS = 70_000, EVERY_MS = 5.5 * 60_000, STAYS_MS = 75_000, MEN = 4;
interface Raid { nextAt: number; men: Set<number>; since: number; home: boolean; in: { x: number; z: number }; out: { x: number; z: number } }
const all = new WeakMap<Zone, Map<StretchId, Raid>>(), of = (zone: Zone): Map<StretchId, Raid> => { let m = all.get(zone); if (!m) all.set(zone, m = new Map()); return m; };
const go = (e: EnemyEntity, path: readonly { x: number; z: number }[], i: number, yard: { x: number; z: number; from: number; to: number } | null): void => { e.march = { path: [{ x: e.move.x, z: e.move.z }, ...path.map((p) => ({ ...p }))], next: 1, aside: ((i % 2) - 0.5) * 1.6, arrived: false, siege: 'raid', patrol: false, run: 3.6, gate: 0, yard, prowlAt: 0 }; e.awakeUntil = Infinity; requestState(e, 'march'); };

/** Once a second. */
export function tendRaids(f: FrontWar): void {
  const { zone } = f, m = of(zone), { now } = zone;
  for (const [id, r] of m) {
    if (!r.men.size) continue; const men: EnemyEntity[] = []; for (const k of r.men) { const e = zone.enemies.get(k); if (!e) r.men.delete(k); else if (e.state !== 'dead') men.push(e); }
    const busy = men.some((e) => e.threat.entries.size > 0 || e.duel !== undefined && e.duel !== null && e.duel.until > now);
    if (!r.home && now - r.since > STAYS_MS && !busy) { r.home = true; men.forEach((e, i) => { go(e, [r.out, r.in], i, null); }); }
    if (r.home) for (const e of men) if (e.threat.entries.size === 0 && (e.march?.arrived || Math.hypot(e.move.x - r.in.x, e.move.z - r.in.z) < 4)) { removeEntity(zone, e.id); r.men.delete(e.id); }
    if (men.length && Math.min(...men.map((e) => nearestTo(zone, e.move.x, e.move.z))) > SEEN_M * 1.6) { for (const e of men) removeEntity(zone, e.id); r.men.clear(); }
    if (!f.war.line?.fronts[id.slice(0, id.lastIndexOf('/')) as never] && !men.length) m.delete(id);
  }
  for (const w of oursAt(f.plan, phasesOf(f.war))) {
    if (w.kind !== 'post') continue; const post = ourWorks(w).posts[0]; if (!post) continue; const near = nearestTo(zone, post.x, post.z) < SEEN_M; let r = m.get(w.stretch.id);
    if (!near) { if (r && !r.men.size) m.delete(w.stretch.id); continue; }
    const front = f.war.line?.fronts[w.stretch.border]; if (!front) continue; const g = worksOf(w.stretch, front.held).gate, x = Math.sin(g.yaw), z = Math.cos(g.yaw), at = (d: number): { x: number; z: number } => ({ x: g.x + x * d, z: g.z + z * d });
    if (!r) { m.set(w.stretch.id, r = { nextAt: now + FIRST_MS * (0.6 + luckOf(w.stretch.id) * 0.8), men: new Set(), since: 0, home: false, in: at(-14), out: at(8) }); continue; }
    if (now < r.nextAt || r.men.size) continue; r.nextAt = now + EVERY_MS; r.since = now; r.home = false;
    const tier = tierAt(f.plan, f.war, front.held); for (let i = 0; i < MEN; i++) { const s = at(-14 - Math.floor(i / 2) * 2), e = manOf(f, front.held, foeFor(i === 3 ? 'shot' : 'foot', 13, (i * 0.31) % 1) as EnemyId, tier, s.x + z * ((i % 2) - 0.5) * 1.6, s.z - x * ((i % 2) - 0.5) * 1.6, g.yaw, { party: `raid:${w.stretch.id}`, camp: 7_000_000 + Math.floor(luckOf(w.stretch.id) * 1000) }); r.men.add(e.id); go(e, [at(-3), at(8), { x: post.x + x * 3, z: post.z + z * 3 }], i, { x: post.x, z: post.z, from: 1.5, to: 8 }); }
    for (const p of zone.players.values()) if (Math.hypot(p.move.x - post.x, p.move.z - post.z) < SEEN_M) p.outbox.push({ t: 'notice', kind: 'siege', text: 'Their gate opens. A handful of them is coming at our post.' });
  }
}
COMING.push(function* (f) { for (const r of of(f.zone).values()) for (const k of r.men) { const e = f.zone.enemies.get(k); if (e && e.state !== 'dead') yield e.move; } });
