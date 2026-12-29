import { FRONT_PLAN, landDef, landOf, type LandId, type NodeId } from '@frontier/shared/frontline';

/**
 * Whose ground is whose, and the line between them, for the map: plain arrays over a square grid that lies over the whole land (`n` points along a
 * side, the first at `lo`, `step` metres apart). Every point belongs to the nearest node of its own land, if one is within `REACH_M`.
 */
export interface Grid { n: number; lo: number; step: number }
const REACH_M = 760;
/** `landAt`: which land a point lies in; null: none, or the sea. Numbers of nodes in the plan, -1 nobody's. Worked out once. */
export function groundsOf(g: Grid, landAt: (i: number) => LandId | null): Int16Array {
  const out = new Int16Array(g.n * g.n).fill(-1), by = new Map<LandId, { k: number; x: number; z: number }[]>();
  FRONT_PLAN.nodes.forEach((d, k) => { const l = landOf(d.id), a = by.get(l) ?? []; a.push({ k, x: d.x, z: d.z }); by.set(l, a); });
  for (let j = 0; j < g.n; j++) for (let i = 0; i < g.n; i++) {
    const land = landAt(j * g.n + i); if (land === null) continue;
    const x = g.lo + i * g.step, z = g.lo + j * g.step; let least = REACH_M * REACH_M;
    for (const q of by.get(land) ?? []) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < least) { least = d; out[j * g.n + i] = q.k; } }
  }
  return out;
}
/** 0 nobody's, 1 ours, 2 theirs. */
export type Side = 0 | 1 | 2;
/** The front: where one side's ground meets the other's, as lines of points in metres, evened out. */
export function frontLines(g: Grid, sideAt: (i: number) => Side): (readonly [x: number, z: number])[][] {
  // Edges between two squares, from corner to corner; a corner has one or two of them, so they chain up.
  const next = new Map<number, number[]>(), M = g.n + 1, tie = (a: number, b: number): void => { for (const [p, q] of [[a, b], [b, a]] as const) { const l = next.get(p); if (l) l.push(q); else next.set(p, [q]); } };
  for (let j = 0; j < g.n; j++) for (let i = 0; i < g.n; i++) {
    const s = sideAt(j * g.n + i); if (s === 0) continue;
    if (i + 1 < g.n && sideAt(j * g.n + i + 1) === 3 - s) tie(j * M + i + 1, (j + 1) * M + i + 1);
    if (j + 1 < g.n && sideAt((j + 1) * g.n + i) === 3 - s) tie((j + 1) * M + i, (j + 1) * M + i + 1);
  }
  const lines: (readonly [number, number])[][] = [], take = (a: number, b: number): void => { for (const [p, q] of [[a, b], [b, a]] as const) { const l = next.get(p)!; l.splice(l.indexOf(q), 1); } };
  const walk = (from: number): void => {
    const chain = [from]; for (let at = from; next.get(at)?.length;) { const to = next.get(at)![0]!; take(at, to); chain.push(to); at = to; }
    if (chain.length > 2) lines.push(even(chain.map((c) => [g.lo + ((c % M) - 0.5) * g.step, g.lo + (Math.floor(c / M) - 0.5) * g.step] as const)));
  };
  // Those with ends first, rings after them.
  for (const [c, l] of next) if (l.length % 2 === 1) walk(c);
  for (const [c, l] of next) if (l.length) walk(c);
  return lines;
}
/** Squares have corners, a front has none: three times each point goes halfway to its neighbours. */
function even(p: readonly (readonly [number, number])[]): (readonly [number, number])[] {
  let q = [...p];
  for (let k = 0; k < 4; k++) q = q.map((c, i) => { const a = q[i - 1], b = q[i + 1]; return a && b ? [(a[0] + 2 * c[0] + b[0]) / 4, (a[1] + 2 * c[1] + b[1]) / 4] as const : c; });
  return q;
}
/** A bar across the middle of a road, so many metres to each side. */
export function acrossWay(p: readonly (readonly [number, number])[], half = 130): (readonly [number, number])[] {
  const i = Math.max(1, p.length >> 1), a = p[Math.max(0, i - 6)]!, b = p[Math.min(p.length - 1, i + 6)]!, m = p[i]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
  return [[m[0] - nx * half, m[1] - nz * half], m, [m[0] + nx * half, m[1] + nz * half]];
}
/** The square round a land's nodes, for whoever wants to see all of it. */
export function boxOf(lands: readonly LandId[]): { x: number; z: number; w: number; h: number } {
  const all = lands.flatMap((id) => landDef(FRONT_PLAN, id).nodes), xs = all.flatMap((n) => [n.x - n.r, n.x + n.r]), zs = all.flatMap((n) => [n.z - n.r, n.z + n.r]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, h: z1 - z0 };
}
export type { NodeId };
