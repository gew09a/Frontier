import { ENEMIES, regionAt, type EnemyId } from '@frontier/shared';
import { THE_GROUND, WILD_KINDS, wildStrength, type WildWay } from '@frontier/shared/frontline';
import { requestState } from '../../../sim/ai/types.ts';
import { createEnemy, type PlayerEntity } from '../../../sim/entities.ts';
import { addEntity, removeEntity, type Zone } from '../../../sim/zone.ts';
import { advance, openGoals } from '../../vale/tales.ts';

/**
 * Standing by something (`watch`, shared/src/frontline/tales/terms.ts): a lamp, a grave, whatever a quest names. As soon as whoever has been asked stands
 * beside it, things come for it out of the dark, one lot after the other, and when the last lot lies there it is done for everybody who stood by it. Who
 * comes is whatever goes about by night in that country, so it needs no list. Nobody comes for what nobody stands by.
 */
const WATCH = {
  /** Metres: as close as that it begins; as far off as that one is still standing by. */ near: 10, by: 40,
  /** They come out of the dark this far off, and take so long to make up their minds. */ from: 36, firstMs: 4000, nextMs: 5000, /** The way takes a quarter of a minute. */ lostMs: 45_000,
  /** Lot by lot: how they live, and how many of them for one. Each person more brings one more. */ lots: [[['swarm', 2]], [['pack', 2]], [['swarm', 3]], [['pack', 1], ['lone', 1]]] as readonly (readonly (readonly [WildWay, number])[])[],
  /** So much weaker than what lives there by itself: whoever stands here has had his first weapon for ten minutes. */ less: 0.6,
} as const;
interface Watch { x: number; z: number; lot: number; at: number; /** When the last of them came. */ came: number; readonly out: Set<number> }
const watches = new WeakMap<Zone, Map<string, Watch>>();
const far = (p: PlayerEntity, w: { x: number; z: number }): number => Math.hypot(p.move.x - w.x, p.move.z - w.z);

/** Once a second. */
export function runWatches(zone: Zone): void {
  let all = watches.get(zone); if (!all) watches.set(zone, all = new Map());
  const asked: { p: PlayerEntity; tale: string; i: number; at: { x: number; z: number } }[] = [];
  for (const p of zone.players.values()) if (p.tales.active.length && p.state !== 'dead') for (const { tale, i, goal } of openGoals(p, 'war')) if (goal.act === 'watch' && goal.at) asked.push({ p, tale: tale.id, i, at: goal.at });
  for (const a of asked) { const key = `${a.at.x},${a.at.z}`; if (!all.has(key) && far(a.p, a.at) < WATCH.near) { all.set(key, { ...a.at, lot: 0, at: zone.now + WATCH.firstMs, came: zone.now, out: new Set() }); a.p.outbox.push({ t: 'notice', kind: 'siege', text: 'The lamp is lit. Creatures are coming out of the water.' }); } }
  for (const [key, w] of all) {
    const by = asked.filter((a) => a.at.x === w.x && a.at.z === w.z && far(a.p, w) < WATCH.by);
    for (const id of [...w.out]) if ((zone.enemies.get(id)?.state ?? 'dead') === 'dead') w.out.delete(id);
    if (by.length === 0) { for (const id of w.out) removeEntity(zone, id); all.delete(key); continue; }
    // Whoever has not got here by then, held up by a tree on the way, has thought better of it: nobody stands by a lamp all night for him.
    if (zone.now - w.came > WATCH.lostMs) for (const id of [...w.out]) { const e = zone.enemies.get(id)!; if (e.threat.entries.size === 0 && Math.hypot(e.move.x - w.x, e.move.z - w.z) > 7) { removeEntity(zone, id); w.out.delete(id); } }
    if (w.out.size > 0) { w.at = zone.now + WATCH.nextMs; continue; }
    if (zone.now < w.at) continue;
    if (w.lot === WATCH.lots.length) { for (const a of by) advance(a.p, a.tale, a.i); all.delete(key); continue; }
    come(zone, w, WATCH.lots[w.lot]!, new Set(by.map((a) => a.p.id)).size - 1); w.lot++; w.at = zone.now + WATCH.nextMs; w.came = zone.now;
  }
}
function come(zone: Zone, w: Watch, lot: readonly (readonly [WildWay, number])[], more: number): void {
  const nature = THE_GROUND.nature(w.x, w.z), country = regionAt(w.x, w.z); if (nature === null || country === null) return;
  const turn = zone.rng() * Math.PI * 2; let k = 0;
  lot.forEach(([way, n], j) => {
    const kinds = WILD_KINDS.filter((q) => q.when === 'night' && q.way === way && q.in.includes(nature)), kind = kinds[Math.floor(zone.rng() * kinds.length)]; if (!kind) return;
    for (let i = 0; i < n + (j === 0 ? more : 0); i++, k++) for (let tries = 0; tries < 24; tries++) {
      const a = turn + k * 0.5 + tries * 0.55, x = w.x + Math.sin(a) * WATCH.from, z = w.z + Math.cos(a) * WATCH.from; if (!THE_GROUND.free(x, z, true) && tries < 23) continue;
      const e = createEnemy(zone.nextId(), ENEMIES[kind.enemy as EnemyId], wildStrength(w.x, w.z, country) - WATCH.less, x, z, a + Math.PI, 8, null, zone.collision);
      e.march = { path: [{ x, z }, { x: w.x + Math.sin(a) * 2, z: w.z + Math.cos(a) * 2 }], next: 1, aside: 0, arrived: false, siege: null, patrol: false, run: 2, gate: 0, yard: null, prowlAt: 0 };
      requestState(e, 'march'); addEntity(zone, e); w.out.add(e.id); break;
    }
  });
}
