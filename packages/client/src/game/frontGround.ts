import { AT_HOME } from '@frontier/shared';
import { layout, layoutBuilt, layoutKey, newWar, nodeOf, seenOf, wireNode, FRONT_PLAN, type LayoutMore, type NodeId, type NodeState, type WireNode } from '@frontier/shared/frontline';
import { landBuilt } from './landCollision.ts';

/**
 * The nodes of the Far Shore as something to walk about in. The server says how each one stands; what is built there follows from it by the
 * same rules on both sides (shared/src/frontline/layouts). What is near is there before one gets there, one node a frame; what changes while one
 * stands in it changes at once. One for the whole session, like holdGround.
 */
type Look = { state: NodeState; more: LayoutMore };
const SIGHT_M = 330;
const now = new Map<NodeId, Look>(), first = AT_HOME ? null : newWar(FRONT_PLAN, 0, 1), built = new Map<NodeId, string>(), watching = new Set<(id: NodeId) => void>();
const keyOf = (id: NodeId, l: Look): string => layoutKey(nodeOf(FRONT_PLAN, id), l.state, l.more);
// Until the server has spoken every node is as on the first morning: so the camp stands there when the loading screen goes, and only what is different rises.
if (first) for (const { id } of FRONT_PLAN.nodes) now.set(id, seenOf(wireNode(FRONT_PLAN, first, id)));
function build(id: NodeId): void {
  const l = now.get(id); if (!l) return;
  built.set(id, keyOf(id, l));
  landBuilt(`front:${id}`, layoutBuilt(layout(nodeOf(FRONT_PLAN, id), l.state, l.more)));
}
export const frontGround = {
  set(nodes: Iterable<WireNode>): void {
    for (const n of nodes) {
      const next = seenOf(n), was = now.get(n.id);
      now.set(n.id, next);
      if (was && keyOf(n.id, was) === keyOf(n.id, next)) continue;
      if (built.has(n.id)) build(n.id);
      for (const w of watching) w(n.id);
    }
  },
  /** Once per frame on the Far Shore. */
  work(x: number, z: number): void {
    let next: NodeId | null = null, best = SIGHT_M;
    for (const [id, l] of now) { const n = nodeOf(FRONT_PLAN, id), d = Math.hypot(n.x - x, n.z - z) - n.r; if (d < best && built.get(id) !== keyOf(id, l)) { best = d; next = id; } }
    if (next) build(next);
  },
  look: (id: NodeId): Look | null => now.get(id) ?? null,
  watch(fn: (id: NodeId) => void): () => void { watching.add(fn); for (const id of now.keys()) fn(id); return () => { watching.delete(fn); }; },
};
