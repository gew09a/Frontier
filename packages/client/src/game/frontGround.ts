import { AT_HOME } from '@frontier/shared';
import { isLaid, layAhead, layout, layoutBuilt, layoutKey, newWar, nodeOf, seenOf, wireNode, FRONT_PLAN, type LayoutMore, type NodeId, type NodeState, type WireNode } from '@frontier/shared/frontline';
import { landBuilt } from './landCollision.ts';

/**
 * The nodes of the Far Shore as something to walk about in. The server says how each one stands; what is built there follows from it by the
 * same rules on both sides (shared/src/frontline/layouts). What is near is there before one gets there, one node a frame; what changes while one
 * stands in it changes at once. One for the whole session, like holdGround.
 */
type Look = { state: NodeState; more: LayoutMore };
const SIGHT_M = 330;
/** A town takes longer to lay out than a picture may: from this far on it is done piece by piece, so many milliseconds of each picture. Only whoever stands before it all of a sudden waits. */
const AHEAD_M = 620, LAY_MS = 3, AT_ONCE_M = 45;
const now = new Map<NodeId, Look>(), first = AT_HOME ? null : newWar(FRONT_PLAN, 0, 1), built = new Map<NodeId, string>(), watching = new Set<(id: NodeId) => void>();
const keyOf = (id: NodeId, l: Look): string => layoutKey(nodeOf(FRONT_PLAN, id), l.state, l.more);
// Until the server has spoken every node is as on the first morning: so the camp stands there when the loading screen goes, and only what is different rises.
if (first) for (const { id } of FRONT_PLAN.nodes) now.set(id, seenOf(wireNode(FRONT_PLAN, first, id)));
function build(id: NodeId): void {
  const l = now.get(id); if (!l) return;
  built.set(id, keyOf(id, l));
  landBuilt(`front:${id}`, layoutBuilt(layout(nodeOf(FRONT_PLAN, id), l.state, l.more)));
}
/** Places the picture has asked for before they were laid out; and when somebody last played: while a loading screen shows nobody minds. */
const wanted = new Set<NodeId>(); let played = -Infinity;
/** One piece after the other of the nearest place that nobody has laid out yet. */
function lay(away: (id: NodeId) => number): void {
  let next: NodeId | null = null, best = Infinity; for (const id of now.keys()) { const d = away(id); if (d < best && (d < AHEAD_M || wanted.has(id)) && !isLaid(nodeOf(FRONT_PLAN, id))) { best = d; next = id; } } if (next === null) return;
  const stop = performance.now() + LAY_MS, n = nodeOf(FRONT_PLAN, next); while (!layAhead(n)) if (performance.now() >= stop) return;
  wanted.delete(next); for (const w of watching) w(next);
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
    const away = (id: NodeId): number => { const n = nodeOf(FRONT_PLAN, id); return Math.hypot(n.x - x, n.z - z) - n.r; }; played = performance.now(); lay(away);
    let next: NodeId | null = null, best = SIGHT_M;
    for (const [id, l] of now) { const d = away(id); if (d < best && (d < AT_ONCE_M || isLaid(nodeOf(FRONT_PLAN, id))) && built.get(id) !== keyOf(id, l)) { best = d; next = id; } }
    if (next) build(next);
  },
  look: (id: NodeId): Look | null => now.get(id) ?? null,
  /** Whether the picture has to do without this place for now. Whoever asks gets it as soon as it is laid out. */
  wait(id: NodeId): boolean { if (performance.now() - played > 400 || isLaid(nodeOf(FRONT_PLAN, id))) return false; wanted.add(id); return true; },
  watch(fn: (id: NodeId) => void): () => void { watching.add(fn); for (const id of now.keys()) fn(id); return () => { watching.delete(fn); }; },
};
