import { hypot } from '../../exact.ts';
import { HAUNTS } from '../haunts/list.ts';
import { FRONT_PLAN } from '../plan.ts';
import { linksOf, pointOn } from '../paths.ts';
import { JOBS } from '../jobs/list.ts';
import { jobPart, lairPart, walkAt } from '../jobs/lay.ts';
import { inFrame } from '../jobs/anchor.ts';
import type { JobDef } from '../jobs/types.ts';
import { placeId } from './people.ts';
import { SPOTS } from './shore/nodes.ts';
import type { NodeId } from '../types.ts';

/** Names for goals to point at: every node, its outer camps, and what one knows it by. Data for realm/tables.ts, which makes its places of them. */
export interface FrontPlace { id: string; name: string; blurb: string; x: number; z: number; r: number; node: NodeId }
/**
 * Metres along the road to a neighbour, from `on`, where one is between the two of them: the middle, or as near to it as there is a stretch that belongs to nobody. A road
 * may run through a third place on its way, or halfway into a picket.
 */
const OUT_M = 45, BESIDE_M = 60, betweens = new Map<string, number>();
export function betweenOn(on: NodeId, to: NodeId): number {
  const key = `${on} ${to}`, had = betweens.get(key); if (had !== undefined) return had;
  const l = linksOf(FRONT_PLAN, on).find((q) => q.to === to)!, half = l.length / 2; let at = half;
  const free = (m: number): boolean => { const p = pointOn(FRONT_PLAN, l.way, on, m); return FRONT_PLAN.nodes.every((n) => hypot(n.x - p.x, n.z - p.z) > n.r + OUT_M) && FRONT_PLAN.pickets.every((q) => hypot(q.x - p.x, q.z - p.z) > q.r + BESIDE_M); };
  search: for (let off = 0; off < half * 0.75; off += 10) for (const m of on < to ? [half + off, half - off] : [half - off, half + off]) if (free(m)) { at = m; break search; }
  betweens.set(key, at); return at;
}
/** Halfway along the road to that neighbour. */
export const wayPart = (to: NodeId): string => `_to_${to}`;
const PARTS: readonly FrontPlace[] = FRONT_PLAN.nodes.flatMap((d): FrontPlace[] => {
  const row = (part: string, name: string, at: { x: number; z: number }, r: number): FrontPlace => ({ id: placeId(d.id, part), name, blurb: d.blurb, x: at.x, z: at.z, r, node: d.id });
  return [row('', d.name, d, d.r * 0.6), ...d.camps.map((c, i) => row(`_camp${i}`, `Outside ${d.name}`, c, 30)), row('_mark', d.name, d.landmark, 12), row('_yard', d.name, d.yard, 12), ...linksOf(FRONT_PLAN, d.id).map((l) => { const to = FRONT_PLAN.nodes.find((n) => n.id === l.to)!; return row(wayPart(l.to), `Between ${d.name} and ${to.name}`, pointOn(FRONT_PLAN, l.way, d.id, betweenOn(d.id, l.to)), 42); })];
});
/** And whatever somebody asks about by name besides, land by land: a hill, a lamp (book.ts, `SpotRow`). */
export const FRONT_PLACES: readonly FrontPlace[] = [...PARTS, ...[SPOTS].flat().map(({ part, ...o }): FrontPlace => ({ id: placeId(o.node, part), ...o })),
  // Grounds nobody takes and nobody loses.
  ...HAUNTS.map((h): FrontPlace => ({ id: placeId(h.node, `_${h.id}`), name: h.name, blurb: h.blurb, x: h.x, z: h.z, r: h.r, node: h.node })),
  // Where a job begins, and the lair at the end of a trail.
  ...JOBS.flatMap((j): FrontPlace[] => { const row = (part: string, name: string, blurb: string, { x, z }: { x: number; z: number }, r: number): FrontPlace => ({ id: placeId(j.node, part), name, blurb, x, z, r, node: j.node }), lair = j.kind === 'trail' ? j.lair : undefined; return [row(jobPart(j.id), j.name, j.blurb, beginOf(j), j.kind === 'free' || j.kind === 'burn' ? HAUNTS.find((h) => h.id === j.haunt)!.r : 14), ...(j.kind === 'trail' && lair ? [row(lairPart(j.id), lair.name, lair.blurb, inFrame(j.to, 0, 0), 30)] : [])]; })];
/** Known before the land is there, so where the plan has put the end of a trail and not where the last tracks have come to lie. */
function beginOf(j: JobDef): { x: number; z: number } { switch (j.kind) { case 'free': case 'burn': return HAUNTS.find((h) => h.id === j.haunt)!; case 'hold': return j.spot; case 'walk': return walkAt(j, 0); case 'trail': return j.from; } }
