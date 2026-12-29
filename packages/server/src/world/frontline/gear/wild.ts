import { CELL_M, ENEMIES, contRoadDistance, hashString, mulberry32, regionAt, wildGround, wildLevel, type EnemyId, type RegionId } from '@frontier/shared';
import { FRONT_PLAN, OLD_ONES, TOP_STRENGTH, herdAt, spanOf, stageNow, whoIn, wildOf } from '@frontier/shared/frontline';
import { hideOf } from '@frontier/shared/crafts';
import { addLife, stir, type CellSpawn } from '../../../sim/regions.ts';
import type { Zone } from '../../../sim/zone.ts';
import { troubleIn } from '../incidents/state.ts';

/**
 * The beasts of every land (shared/src/frontline/gear/beasts.ts), brought into the cells like everybody else who lives there. They keep away
 * from what is built and fought over; whatever starts something keeps away from the road as well.
 */
const KEEP = { node: 45, camp: 34, portal: 60, road: 26 } as const;
const BACK_MS = 6 * 60_000, LOOK_MS = 5000;
interface Lair { x: number; z: number; level: number }
interface Old { enemy: EnemyId; country: string; span: number; lair: Lair | null }
const olds = new WeakMap<Zone, { lookAt: number; all: Old[] }>();

const far = (x: number, z: number, o: { x: number; z: number; r?: number }, by: number): boolean => Math.hypot(o.x - x, o.z - z) > (o.r ?? 0) + by;
const free = (x: number, z: number): boolean => wildGround(x, z) && far(x, z, FRONT_PLAN.portal, KEEP.portal) && FRONT_PLAN.nodes.every((n) => far(x, z, n, KEEP.node) && n.camps.every((c) => far(x, z, c, KEEP.camp)));

/** Metres to the nearest way of the war, however far. (contRoadDistance knows only what lies close to a road.) */
const toWay = (x: number, z: number): number => {
  let d = Infinity;
  for (const w of FRONT_PLAN.ways) for (let i = 1; i < w.points.length; i++) {
    const [ax, az] = w.points[i - 1]!, [bx, bz] = w.points[i]!, ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / Math.max(1e-6, ux * ux + uz * uz)));
    d = Math.min(d, Math.hypot(ax + ux * t - x, az + uz * t - z));
  }
  return d;
};
/** Where it is in this stretch of time: level, quiet, and a walk from the next way. Tried out beside the ways of its country until one is right, so a dozen lands cost no more than one. */
function lairFor(id: string, country: string, span: number): Lair | null {
  const rng = mulberry32(hashString(`${id} ${span}`)), beside = besides(country);
  for (let k = 0; k < 240 && beside.length > 0; k++) {
    const [px, pz] = beside[Math.floor(rng() * beside.length)]!, a = rng() * 6.28, d = 70 + rng() * 150, x = px + Math.sin(a) * d, z = pz + Math.cos(a) * d, here = regionAt(x, z);
    if (here !== country || toWay(x, z) < 60 || !free(x, z)) continue;
    return { x: Math.round(x), z: Math.round(z), level: Math.min(TOP_STRENGTH, wildLevel(x, z, here) + 1) };
  }
  return null;
}
const ways = new Map<string, (readonly [number, number])[]>();
function besides(country: string): readonly (readonly [number, number])[] {
  if (ways.size === 0) for (const w of FRONT_PLAN.ways) for (const p of w.points) { const c = regionAt(p[0], p[1]); if (c !== null) { const l = ways.get(c); if (l) l.push(p); else ways.set(c, [p]); } }
  return ways.get(country) ?? [];
}
/** The herd of a cell, as many of it as find room there. */
function herdIn(cx: number, cz: number): CellSpawn[] {
  const spawns: CellSpawn[] = [], herd = herdAt(cx, cz, CELL_M, regionAt);
  herd?.at.forEach((p, i) => {
    const country: RegionId | null = regionAt(p.x, p.z);
    if (country !== null && free(p.x, p.z) && (herd.mild || contRoadDistance(p.x, p.z) > KEEP.road)) spawns.push({ key: `herd.${i}`, enemy: herd.enemy, x: p.x, z: p.z, roam: herd.mild ? 9 : 6, level: wildLevel(p.x, p.z, country), respawnMs: BACK_MS, ...(herd.mild ? { mild: true } : {}) });
  });
  return spawns;
}
/** Every herd stays where it is for good, so each cell is asked once. */
interface HerdSpot { x: number; z: number; n: number; hide: string }
const spots = new Map<string, HerdSpot | null>();
function spotIn(cx: number, cz: number): HerdSpot | null {
  const key = `${cx},${cz}`, had = spots.get(key); if (had !== undefined) return had;
  const all = herdIn(cx, cz), a = all[0], hide = a && hideOf(ENEMIES[a.enemy], a.level ?? 12, regionAt(a.x, a.z))?.id, spot = a && hide ? { x: Math.round(a.x), z: Math.round(a.z), n: all.length, hide } : null;
  spots.set(key, spot); return spot;
}
/** The nearest herd with one of these hides on, further away than one sees. A single beast is worth a longer way less than a whole flock is. */
const HERD_CELLS = 12, FEW_M = 60;
export function herdFor(of: readonly string[], x: number, z: number, beyond: number): { x: number; z: number; r: number } | null {
  const cx = Math.floor(x / CELL_M), cz = Math.floor(z / CELL_M); let best: HerdSpot | null = null, least = Infinity;
  for (let ring = 0; ring <= HERD_CELLS && (ring - 1) * CELL_M < least; ring++) for (let i = -ring; i <= ring; i++) for (let k = -ring; k <= ring; k += Math.abs(i) === ring ? 1 : Math.max(1, 2 * ring)) {
    const h = spotIn(cx + i, cz + k); if (!h || !of.includes(h.hide)) continue;
    const d = Math.hypot(h.x - x, h.z - z), dear = d + (h.n < 2 ? FEW_M : 0); if (d > beyond && dear < least) { least = dear; best = h; }
  }
  return best && { x: best.x, z: best.z, r: 16 };
}
export function settleWild(zone: Zone): void {
  if (!zone.life) return;
  const span = spanOf(Date.now()), all: Old[] = OLD_ONES.map((o) => ({ enemy: o.enemy, country: o.in, span, lair: lairFor(o.enemy, o.in, span) }));
  olds.set(zone, { lookAt: 0, all });
  addLife(zone, { id: 'front-wild', cell(cx, cz) {
    const spawns = herdIn(cx, cz);
    // The key says which lair: killed there, it is not back there before it has been somewhere else.
    for (const o of all) { const l = o.lair; if (l && Math.floor(l.x / CELL_M) === cx && Math.floor(l.z / CELL_M) === cz) spawns.push({ key: `${o.enemy}.${o.span}`, enemy: o.enemy, x: l.x, z: l.z, roam: 12, level: l.level, respawnMs: 24 * 3_600_000 }); }
    return spawns.length > 0 ? { spawns } : null;
  } });
}
/** Whom the dens that are awake have called home (incidents/). */
function atHome(zone: Zone): string[] {
  const t = troubleIn(zone);
  return t ? t.q.list.flatMap((q) => { const at = stageNow(q).parts.who === '@old' ? wildOf(t.f.plan, q.place) : null; return at ? [whoIn('@old', regionAt(at.x, at.z), 0)] : []; }) : [];
}
/** Now and then: has one of the old ones moved on? Whoever is fighting it is not left standing there: a cell only lets go of what is quiet. */
export function runWild(zone: Zone): void {
  const w = olds.get(zone);
  if (!w || zone.now < w.lookAt) return;
  w.lookAt = zone.now + LOOK_MS;
  const span = spanOf(Date.now()), dens = atHome(zone);
  for (const o of w.all) {
    // There is one of it. Once a den has it, its lair stays empty until it would have moved on anyway, whether it still lives or not.
    const home = dens.includes(o.enemy);
    if (o.span === span && !(home && o.lair)) continue;
    const was = o.lair;
    o.span = span; o.lair = home ? null : lairFor(o.enemy, o.country, span);
    for (const l of [was, o.lair]) if (l) stir(zone, l.x, l.z, 1);
  }
}
/** Where whoever wants it has to go: to its lair, or into the den that has it. Null: it is nowhere just now, or it is not one of them. */
export function whereOld(zone: Zone, enemy: string): { x: number; z: number } | null {
  const o = olds.get(zone)?.all.find((q) => q.enemy === enemy);
  if (!o) return null;
  const den = troubleIn(zone)?.q.list.find((q) => { const at = stageNow(q).parts.who === '@old' ? wildOf(FRONT_PLAN, q.place) : null; return at && whoIn('@old', regionAt(at.x, at.z), 0) === enemy; });
  return den ? wildOf(FRONT_PLAN, den.place)! : o.lair;
}
/** Dev: where it is now, if not in a den. */
export const oldOnesNow = (zone: Zone): { enemy: EnemyId; x: number; z: number; level: number }[] => (olds.get(zone)?.all ?? []).flatMap((o) => { const l = o.lair; return l ? [{ enemy: o.enemy, ...l }] : []; });
