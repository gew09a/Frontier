import { ashAt, FRONTIER_BOUNDS as B, neighbors, NODE_IDS, NODES, ROADS, type NodeId } from '@frontier/shared';

/** The map is drawn at one unit per metre: x to the right, north up. */
export const MAP_W = B.maxX - B.minX, MAP_H = B.maxZ - B.minZ;
export interface P { x: number; y: number }
export const toMap = (x: number, z: number): P => ({ x: x - B.minX, y: z - B.minZ });
export const nodePoint = (id: NodeId): P => toMap(NODES[id].x, NODES[id].z);
/** My mark, moved to the rim of a settlement's picture if it would cover it: a few metres off, and both stay readable. */
export function besideSpots(p: P, spots: readonly { x: number; y: number; r: number; /** Its name stands at the right, not below. */ named?: 'right' }[], room = 9): P {
  for (const s of spots) {
    const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy), rim = s.r + room;
    if (s.r === 0 || d >= rim) continue;
    // From dead centre any side would do; the upper left has neither a label nor a badge.
    if (d < 4) return { x: s.x - rim * 0.71, y: s.y - rim * 0.71 };
    let ux = dx / d, uy = dy / d;
    // Off the name as well.
    if (s.named === 'right') { if (ux > 0.3) ux = -ux; } else if (uy > 0.2) { ux = ux > 0 ? 0.98 : -0.98; uy = 0.2; }
    return { x: s.x + ux * rim, y: s.y + uy * rim };
  }
  return p;
}

const f = (v: number): string => (Math.round(v * 10) / 10).toString();
export const poly = (pts: readonly P[], close = false): string => `M${pts.map((p) => `${f(p.x)} ${f(p.y)}`).join('L')}${close ? 'z' : ''}`;

/** Smooth line through all points (Catmull-Rom as cubic Béziers). */
export function smooth(pts: readonly P[]): string {
  let d = `M${f(pts[0]!.x)} ${f(pts[0]!.y)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)]!, b = pts[i]!, c = pts[i + 1]!, e = pts[Math.min(pts.length - 1, i + 2)]!;
    d += `C${f(b.x + (c.x - a.x) / 6)} ${f(b.y + (c.y - a.y) / 6)} ${f(c.x - (e.x - b.x) / 6)} ${f(c.y - (e.y - b.y) / 6)} ${f(c.x)} ${f(c.y)}`;
  }
  return d;
}

/** Unsteady hand: moves every point a little, the same way for everything drawn through it. */
export const shaky = (p: P): P => ({
  x: p.x + 4.5 * Math.sin(p.y * 0.046 + 1) + 2.4 * Math.sin(p.x * 0.083 + p.y * 0.031),
  y: p.y + 4.5 * Math.sin(p.x * 0.051 + 2) + 2.4 * Math.sin(p.y * 0.092 - p.x * 0.022),
});

/** Line across the map where the ground is this scorched (0 green .. 1 ash). */
export function ashLine(level: number): P[] {
  const out: P[] = [];
  for (let x = B.minX; x <= B.maxX; x += 10) {
    let lo = B.minZ, hi = B.maxZ;
    for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; if (ashAt(x, mid) > level) lo = mid; else hi = mid; }
    out.push(toMap(x, lo));
  }
  return out;
}

// ── Territory: every spot belongs to the nearest node ───────────────────────────

interface Corner extends P { /** Node on the other side of the edge that starts here; null = edge of the map. */ next: NodeId | null }
export interface Border { of: NodeId; with: NodeId | null; points: P[] }

const INSET = 9;
function cellOf(id: NodeId): Corner[] {
  let c: Corner[] = [{ x: INSET, y: INSET, next: null }, { x: MAP_W - INSET, y: INSET, next: null }, { x: MAP_W - INSET, y: MAP_H - INSET, next: null }, { x: INSET, y: MAP_H - INSET, next: null }];
  const me = nodePoint(id);
  for (const other of NODE_IDS) {
    if (other === id) continue;
    const o = nodePoint(other), mx = (me.x + o.x) / 2, my = (me.y + o.y) / 2;
    const side = (p: P) => (p.x - mx) * (me.x - o.x) + (p.y - my) * (me.y - o.y);
    const out: Corner[] = [];
    for (let i = 0; i < c.length; i++) {
      const a = c[i]!, b = c[(i + 1) % c.length]!, sa = side(a), sb = side(b);
      if (sa >= 0) out.push(a);
      if ((sa >= 0) !== (sb >= 0)) { const t = sa / (sa - sb); out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, next: sa >= 0 ? other : a.next }); }
    }
    c = out;
  }
  return c;
}

const STEP = 8;
/** The borders of one node's ground, in order around it. Neighbours share the exact same line. */
export const borders = Object.fromEntries(NODE_IDS.map((id) => {
  const c = cellOf(id);
  return [id, c.map((a, i): Border => {
    const b = c[(i + 1) % c.length]!, n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / STEP));
    return { of: id, with: a.next, points: Array.from({ length: n + 1 }, (_, k) => shaky({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n })) };
  })];
})) as Readonly<Record<NodeId, Border[]>>;

export const ground = (id: NodeId): string => poly(borders[id].flatMap((b) => b.points.slice(0, -1)), true);

/** Teeth along a front, pointing away from whoever holds `b.of`. */
export function teeth(b: Border, gap = 25, size = 10): string {
  const from = nodePoint(b.of);
  let d = '', walked = gap / 2;
  for (let i = 1; i < b.points.length; i++) {
    const p = b.points[i - 1]!, q = b.points[i]!;
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    if (len < 0.01) continue;
    const ux = (q.x - p.x) / len, uy = (q.y - p.y) / len;
    let nx = -uy, ny = ux;
    if (nx * (p.x - from.x) + ny * (p.y - from.y) < 0) { nx = -nx; ny = -ny; }
    for (; walked < len; walked += gap) {
      const x = p.x + ux * walked, y = p.y + uy * walked;
      d += `M${f(x - ux * size * 0.7)} ${f(y - uy * size * 0.7)}L${f(x + nx * size)} ${f(y + ny * size)}L${f(x + ux * size * 0.7)} ${f(y + uy * size * 0.7)}z`;
    }
    walked -= len;
  }
  return d;
}

// ── Roads, arrows, chains ───────────────────────────────────────────────────────

export const roadLines: readonly P[][] = ROADS.map((r) => r.points.map((p) => toMap(p.x, p.z)));
/** The road between two neighbours, starting at `from`. */
export function roadBetween(from: NodeId, to: NodeId): P[] | null {
  const i = ROADS.findIndex((r) => (r.a === from && r.b === to) || (r.b === from && r.a === to));
  if (i < 0) return null;
  return ROADS[i]!.a === from ? roadLines[i]! : [...roadLines[i]!].reverse();
}

/** Point at a share of the line's length. */
export function along(pts: readonly P[], t: number): P {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
  let left = Math.max(0, Math.min(1, t)) * total;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!, len = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= len && len > 0) return { x: a.x + ((b.x - a.x) * left) / len, y: a.y + ((b.y - a.y) * left) / len };
    left -= len;
  }
  return pts[pts.length - 1]!;
}

/** The way an army takes: along the roads, by the fewest towns. Straight across when there is none. */
export function marchPath(from: NodeId, to: NodeId): P[] {
  const back = new Map<NodeId, NodeId>(), line: NodeId[] = [from];
  for (let i = 0; i < line.length && !back.has(to); i++) for (const nb of neighbors(line[i]!)) if (nb !== from && !back.has(nb)) { back.set(nb, line[i]!); line.push(nb); }
  const pts: P[] = [];
  for (let at = to; at !== from;) {
    const prev = back.get(at), road = prev ? roadBetween(prev, at) : null;
    if (!prev || !road) return [nodePoint(from), nodePoint(to)];
    pts.unshift(...road);
    at = prev;
  }
  return pts;
}

/** Broad campaign arrow along a road. `power` 0..1 makes it longer and fatter; `reach` fixes where the point is instead. */
export function pushArrow(pts: readonly P[], power: number, reach?: { from: number; to: number }): string {
  const k = Math.max(0, Math.min(1, power)), start = reach?.from ?? 0.2, end = reach?.to ?? 0.42 + 0.34 * k;
  const half = 2.6 + 4.6 * k, head = half + 5.5, headLen = 0.1 + 0.03 * k;
  const left: P[] = [], right: P[] = [];
  const N = 12;
  const rib = (t: number, w: number) => {
    const p = along(pts, t), a = along(pts, t - 0.01), b = along(pts, t + 0.01), l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l;
    left.push({ x: p.x + nx * w, y: p.y + ny * w });
    right.push({ x: p.x - nx * w, y: p.y - ny * w });
  };
  for (let i = 0; i <= N; i++) rib(start + ((end - headLen - start) * i) / N, half * (0.35 + 0.65 * (i / N)));
  rib(end - headLen, head);
  return poly([...left, along(pts, end), ...right.reverse()], true);
}

/** Curve from the node that holds to the node that is held, bowing away from the middle of the map. */
export function chain(from: NodeId, to: NodeId, trimA: number, trimB: number): { d: string; lock: P } {
  const a = nodePoint(from), b = nodePoint(to), len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const out = -uy * (mid.x - MAP_W / 2) + ux * (mid.y - MAP_H / 2) >= 0 ? 1 : -1;
  const c = { x: mid.x - uy * out * len * 0.2, y: mid.y + ux * out * len * 0.2 };
  const q = (t: number): P => ({ x: (1 - t) ** 2 * a.x + 2 * t * (1 - t) * c.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * t * (1 - t) * c.y + t * t * b.y });
  const t0 = Math.min(0.4, trimA / len), t1 = Math.max(0.6, 1 - trimB / len);
  return { d: poly(Array.from({ length: 17 }, (_, i) => q(t0 + ((t1 - t0) * i) / 16))), lock: q(t0 + (t1 - t0) * 0.36) };
}
