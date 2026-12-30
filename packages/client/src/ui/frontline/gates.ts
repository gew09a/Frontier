import { FRONT_PLAN, behindWall, ringAt, type NodeDef, type WireNode } from '@frontier/shared/frontline';

/**
 * The arrow and the walls of our places. They come and go with the war, so the map by which it finds its way (logic/route/) knows nothing of them, and it led
 * whoever came home against the palisade beside the gate. Here is only what that takes: whoever has to get in or out goes by a gate, and whoever has the place
 * between himself and where he is going walks round it.
 */
interface Point { readonly x: number; readonly z: number }
/** Metres round a place within which it is looked at; how near to the middle of a gate one is going through it, and so far before it and behind it one turns; and so far off the wall one keeps. */
const NEAR_M = 120, IN_IT_M = 1.6, BEYOND_M = 6, OFF_M = 5;
const walled = (n: WireNode | undefined): boolean => n !== undefined && (n.phase === 'front' || n.phase === 'pacified' || n.keeping === true) && (n.plots.palisade ?? 0) > 0.1;
const len = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.z - b.z);
const side = (a: Point, b: Point, c: Point): number => (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
const meet = (a: Point, b: Point, c: Point, d: Point): boolean => side(a, b, c) > 0 !== side(a, b, d) > 0 && side(c, d, a) > 0 !== side(c, d, b) > 0;

/** The wall as a line that closes, and the same some metres further out. */
interface Wall { readonly line: readonly Point[]; readonly out: readonly Point[]; readonly gates: readonly { readonly at: Point; readonly outer: Point; readonly inner: Point }[] }
const walls = new WeakMap<object, Wall>();
function wallOf(d: NodeDef): Wall {
  const ring = ringAt(d); let w = walls.get(ring);
  if (!w) {
    const { mid } = ring, out = ring.line.map((p) => { const l = len(p, mid) || 1; return { x: p.x + ((p.x - mid.x) / l) * OFF_M, z: p.z + ((p.z - mid.z) / l) * OFF_M }; });
    walls.set(ring, w = { line: ring.line, out, gates: ring.gates.map((g) => { const a = { x: g.x + Math.sin(g.yaw) * BEYOND_M, z: g.z + Math.cos(g.yaw) * BEYOND_M }, b = { x: g.x - Math.sin(g.yaw) * BEYOND_M, z: g.z - Math.cos(g.yaw) * BEYOND_M }; return behindWall(d, a) ? { at: g, outer: b, inner: a } : { at: g, outer: a, inner: b }; }) });
  }
  return w;
}
const shut = (w: Wall, a: Point, b: Point): boolean => { for (let i = 0; i < w.line.length; i++) if (meet(a, b, w.line[i]!, w.line[(i + 1) % w.line.length]!)) return true; return false; };
/** From here to there outside the wall: the first corner on the way, and how long it is. */
function round(w: Wall, a: Point, b: Point): { first: Point; long: number } {
  if (!shut(w, a, b)) return { first: b, long: len(a, b) };
  const n = w.out.length, open = w.out.map((p) => !shut(w, a, p)), last = w.out.map((p) => !shut(w, p, b)); let best = { first: b, long: Infinity };
  for (let i = 0; i < n; i++) if (open[i]) for (const dir of [1, n - 1]) { let long = len(a, w.out[i]!); for (let k = 0, j = i; k < n; k++) { if (last[j]) { const all = long + len(w.out[j]!, b); if (all < best.long) best = { first: w.out[i]!, long: all }; break; } const next = (j + dir) % n; long += len(w.out[j]!, w.out[next]!); j = next; } }
  return best;
}
/** Past which place, and to where, he has been sent straight on. */
let straight: { of: NodeDef['id']; to: Point } | null = null;
let was: { mx: number; mz: number; tx: number; tz: number; to: Point | null } | null = null;
/** Where to go first, or null: straight on. `via`: where the way there leads next, as if there were no wall; it is what counts as long as both are outside. */
export function byGate(nodes: { get(id: NodeDef['id']): WireNode | undefined } | undefined, me: Point, goal: Point, via: Point = goal): Point | null {
  if (!nodes) return null;
  const d = FRONT_PLAN.nodes.find((n) => len(me, n) < n.r + NEAR_M); if (!d || !walled(nodes.get(d.id))) { straight = null; return null; }
  const w = wallOf(d), mine = behindWall(d, me), its = behindWall(d, goal), over = behindWall(d, via);
  // The road over the land runs right through the camp: whoever follows it again behind the first corner is led back in by it, and round and round. So as long
  // as the wall stands between him and where he is going it is the wall that counts, and the road only where it keeps to his side of it.
  if (mine && its) return over ? null : goal;
  // Nor back to where the wall stands before him again: one was led to and fro between two corners.
  // And what has been said once holds: off the road the way over the land leads back to it from every step anew, now through the camp and now not, and the arrow turned
  // to and fro on one spot.
  if (!mine && !its && !shut(w, me, goal)) {
    const same = straight !== null && straight.of === d.id && len(straight.to, goal) < 1; if (!same && !over && !shut(w, me, via) && !shut(w, via, goal)) return null;
    if (!same) straight = { of: d.id, to: { x: goal.x, z: goal.z } }; return goal;
  }
  const mx = Math.round(me.x * 2), mz = Math.round(me.z * 2), tx = Math.round(goal.x * 2), tz = Math.round(goal.z * 2); if (was && was.mx === mx && was.mz === mz && was.tx === tx && was.tz === tz) return was.to;
  was = { mx, mz, tx, tz, to: find(w, mine, its, me, goal) }; return was.to;
}
function find(w: Wall, within: boolean, goal: boolean, me: Point, to: Point): Point | null {
  if (within === goal) { if (within || !shut(w, me, to)) return null; return round(w, me, to).first; }
  // Beside the middle of a gate already: through it.
  let best: Point | null = null, least = Infinity;
  for (const g of w.gates) {
    const dx = g.outer.x - g.inner.x, dz = g.outer.z - g.inner.z, l = Math.hypot(dx, dz), off = Math.abs((me.x - g.at.x) * dz - (me.z - g.at.z) * dx) / l, [near, beyond] = within ? [g.inner, g.outer] : [g.outer, g.inner];
    const inIt = off < IN_IT_M && len(me, g.at) < BEYOND_M + 2, way = inIt ? { first: beyond, long: len(me, beyond) } : within ? { first: near, long: len(me, near) } : round(w, me, near), rest = within ? round(w, beyond, to).long : len(beyond, to), long = way.long + rest;
    if (long < least) { least = long; best = way.first; }
  }
  return best;
}
