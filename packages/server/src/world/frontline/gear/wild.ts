import { CELL_M, hashString, mulberry32, regionAt, type EnemyId } from '@frontier/shared';
import { CRAFT_NODES } from '@frontier/shared/crafts';
import { FRONT_PLAN, OLD_ONES, THE_GROUND, TOP_STRENGTH, spanOf, stageNow, whoIn, wildOf, wildStrength } from '@frontier/shared/frontline';
import { addLife, stir, type CellSpawn } from '../../../sim/regions.ts';
import type { Zone } from '../../../sim/zone.ts';
import { troubleIn } from '../incidents/state.ts';

/**
 * The old ones (shared/src/frontline/gear/beasts.ts): one in every country, each day somewhere else, away from what is built and fought over, and
 * from the road. What else lives in the country is in ../wild.
 */
const LOOK_MS = 5000;
interface Lair { x: number; z: number; level: number }
interface Old { enemy: EnemyId; country: string; span: number; lair: Lair | null }
const olds = new WeakMap<Zone, { lookAt: number; all: Old[] }>();


/** Metres to the nearest way of the war, however far. (contRoadDistance knows only what lies close to a road.) */
const toWay = (x: number, z: number): number => {
  let d = Infinity;
  for (const w of FRONT_PLAN.ways) for (let i = 1; i < w.points.length; i++) {
    const [ax, az] = w.points[i - 1]!, [bx, bz] = w.points[i]!, ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / Math.max(1e-6, ux * ux + uz * uz)));
    d = Math.min(d, Math.hypot(ax + ux * t - x, az + uz * t - z));
  }
  return d;
};
/** Where it is in this stretch of time: level, quiet, and a walk from the next way. Tried out beside the ways of its country until one is right, so a dozen lands cost no more than one; and beside what people gather there, for a country may lie where hardly a way goes. */
/** Whoever has just come through is out for goats with a crate lid on his arm: none of them within so many metres of the portal. */
const FAR_FROM_HOME_M = 480,
  /** Nor behind the last hill, where no place is and nobody ever goes. */ WITHIN_M = 1250;
function lairFor(id: string, country: string, span: number): Lair | null {
  const rng = mulberry32(hashString(`${id} ${span}`)), beside = besides(country);
  for (let k = 0; k < 240 && beside.length > 0; k++) {
    const [px, pz] = beside[Math.floor(rng() * beside.length)]!, a = rng() * 6.28, d = 70 + rng() * 150, x = Math.round(px + Math.sin(a) * d), z = Math.round(pz + Math.cos(a) * d), here = regionAt(x, z);
    if (here !== country || toWay(x, z) < 60 || Math.hypot(x - FRONT_PLAN.portal.x, z - FRONT_PLAN.portal.z) < FAR_FROM_HOME_M || !FRONT_PLAN.nodes.some((n) => Math.hypot(n.x - x, n.z - z) < WITHIN_M) || !THE_GROUND.free(x, z, false)) continue;
    return { x, z, level: Math.min(TOP_STRENGTH, wildStrength(x, z, here) + 1) };
  }
  return null;
}
const ways = new Map<string, (readonly [number, number])[]>(), beds = new Map<string, readonly (readonly [number, number])[]>();
function besides(country: string): readonly (readonly [number, number])[] {
  if (ways.size === 0) for (const w of FRONT_PLAN.ways) for (const p of w.points) { const c = regionAt(p[0], p[1]); if (c !== null) { const l = ways.get(c); if (l) l.push(p); else ways.set(c, [p]); } }
  let l = beds.get(country); if (!l) beds.set(country, l = [...(ways.get(country) ?? []).filter((_, i) => i % 6 === 0), ...CRAFT_NODES.filter((n) => n.country === country).map((n) => [n.x, n.z] as const)]);
  return l;
}
export function settleWild(zone: Zone): void {
  if (!zone.life) return;
  const span = spanOf(Date.now()), all: Old[] = OLD_ONES.map((o) => ({ enemy: o.enemy, country: o.in, span, lair: lairFor(o.enemy, o.in, span) }));
  olds.set(zone, { lookAt: 0, all });
  addLife(zone, { id: 'front-old', cell(cx, cz) {
    const spawns: CellSpawn[] = [];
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
