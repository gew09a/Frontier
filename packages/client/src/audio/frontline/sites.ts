import { FRONT_PLAN, linksOf, nodeOf, pointOn, type NodeId } from '@frontier/shared/frontline';
import type { FrontView } from '../../contracts.ts';
import { isOurs } from '../../ui/frontline/words.ts';

/** Where in the country something is heard. All of it follows from the plan; nobody writes a place down. */
export interface Pt { x: number; z: number }
/** The bell of theirs hangs where our war board will stand. */
export function bellOf(id: NodeId): Pt { const n = nodeOf(FRONT_PLAN, id); return n.plots.find((p) => p.kind === 'board') ?? n; }

/** The roads their next wave can come up: from every neighbour that is theirs, or if there is none, from behind the seat of whoever had it. */
export function roadsIn(f: FrontView, id: NodeId): { way: number; from: NodeId; length: number }[] {
  return linksOf(FRONT_PLAN, id).filter((l) => { const n = f.nodes.get(l.to); return n !== undefined && !isOurs(n) && n.phase === 'enemy'; }).map((l) => ({ way: l.way, from: l.to, length: l.length }));
}
const spot = { x: 0, z: 0, yaw: 0 };
/** So many metres down one of them. */
export function downTheRoad(f: FrontView, id: NodeId, i: number, metres: number): Pt {
  const roads = roadsIn(f, id), r = roads[i % Math.max(1, roads.length)];
  if (r) return pointOn(FRONT_PLAN, r.way, r.from, Math.max(0, r.length - metres), spot);
  const n = nodeOf(FRONT_PLAN, id), a = n.captain.yaw + Math.PI;
  spot.x = n.x + Math.sin(a) * metres; spot.z = n.z + Math.cos(a) * metres;
  return spot;
}
