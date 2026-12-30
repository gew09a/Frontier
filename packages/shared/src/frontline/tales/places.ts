import { HAUNTS } from '../haunts/list.ts';
import { FRONT_PLAN } from '../plan.ts';
import { linksOf, pointOn } from '../paths.ts';
import { placeId } from './people.ts';
import { SPOTS } from './shore/nodes.ts';
import type { NodeId } from '../types.ts';

/** Names for goals to point at: every node, its outer camps, and what one knows it by. Data for realm/tables.ts, which makes its places of them. */
export interface FrontPlace { id: string; name: string; blurb: string; x: number; z: number; r: number; node: NodeId }
/** Halfway along the road to that neighbour. */
export const wayPart = (to: NodeId): string => `_to_${to}`;
const PARTS: readonly FrontPlace[] = FRONT_PLAN.nodes.flatMap((d): FrontPlace[] => {
  const row = (part: string, name: string, at: { x: number; z: number }, r: number): FrontPlace => ({ id: placeId(d.id, part), name, blurb: d.blurb, x: at.x, z: at.z, r, node: d.id });
  return [row('', d.name, d, d.r * 0.6), ...d.camps.map((c, i) => row(`_camp${i}`, `Outside ${d.name}`, c, 30)), row('_mark', d.name, d.landmark, 12), row('_yard', d.name, d.yard, 12), ...linksOf(FRONT_PLAN, d.id).map((l) => { const to = FRONT_PLAN.nodes.find((n) => n.id === l.to)!; return row(wayPart(l.to), `Between ${d.name} and ${to.name}`, pointOn(FRONT_PLAN, l.way, d.id, l.length * 0.5), 42); })];
});
/** And whatever somebody asks about by name besides, land by land: a hill, a lamp (book.ts, `SpotRow`). */
export const FRONT_PLACES: readonly FrontPlace[] = [...PARTS, ...[SPOTS].flat().map(({ part, ...o }): FrontPlace => ({ id: placeId(o.node, part), ...o })),
  // Grounds nobody takes and nobody loses.
  ...HAUNTS.map((h): FrontPlace => ({ id: placeId(h.node, `_${h.id}`), name: h.name, blurb: h.blurb, x: h.x, z: h.z, r: h.r, node: h.node }))];
