import type { Point } from './search.ts';

/**
 * A road beside a scarp, as it really runs. The way finder knows one spot of it in every square; where a hairpin lies with both legs in one square that leads straight from the one to the other, up a wall as high as
 * a house. So where the way keeps to a road there, the road's own line is put in between the two. And where that line itself runs over the edge, as it does in the very bend of a narrow one, a way round is looked
 * for metre by metre, as feet find it.
 */
interface Line { readonly points: readonly Point[] }
interface On { readonly line: number; /** Metres from its beginning. */ readonly at: number }
/** So near to the line a spot lies on it; so close together are the points that are put in. */
const ON_M = 0.7, STEP_M = 2, CELL = 16;

/** From one spot on a road to another one on it, both left out: null if they lie on no road together, or the road takes more than `most` metres for it. */
type Along = (a: Point, b: Point, most: number) => Point[] | null;
function createAlong(lines: () => readonly Line[]): Along {
  let known: readonly Line[] | null = null, far: Float64Array[] = [], cells = new Map<number, [line: number, i: number][]>();
  const keyOf = (x: number, z: number): number => (Math.floor(x / CELL) + 4096) * 8192 + Math.floor(z / CELL) + 4096;
  const learn = (all: readonly Line[]): void => {
    known = all; cells = new Map(); far = all.map(({ points: p }) => { const m = new Float64Array(p.length); for (let i = 1; i < p.length; i++) m[i] = m[i - 1]! + Math.hypot(p[i]!.x - p[i - 1]!.x, p[i]!.z - p[i - 1]!.z); return m; });
    all.forEach(({ points: p }, line) => { for (let i = 1; i < p.length; i++) { const a = p[i - 1]!, b = p[i]!, k = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 8) || 1; let was = -1; for (let j = 0; j <= k; j++) { const key = keyOf(a.x + ((b.x - a.x) * j) / k, a.z + ((b.z - a.z) * j) / k); if (key === was) continue; was = key; const c = cells.get(key); if (c) c.push([line, i]); else cells.set(key, [[line, i]]); } } });
  };
  const on = (q: Point): On[] => {
    const out: On[] = [], seen = new Set<number>();
    for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const [line, i] of cells.get(keyOf(q.x + u * 2, q.z + v * 2)) ?? []) {
      if (seen.has(line * 65536 + i)) continue; seen.add(line * 65536 + i); const p = known![line]!.points, a = p[i - 1]!, b = p[i]!, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, t = Math.max(0, Math.min(1, ((q.x - a.x) * (b.x - a.x) + (q.z - a.z) * (b.z - a.z)) / (l * l)));
      if (Math.hypot(a.x + (b.x - a.x) * t - q.x, a.z + (b.z - a.z) * t - q.z) <= ON_M) out.push({ line, at: far[line]![i - 1]! + t * l });
    }
    return out;
  };
  const spot = ({ line }: On, m: number): Point => { const f = far[line]!, p = known![line]!.points; let lo = 1, hi = f.length - 1; while (lo < hi) { const k = (lo + hi) >> 1; if (f[k]! < m) lo = k + 1; else hi = k; } const t = (m - f[lo - 1]!) / (f[lo]! - f[lo - 1]! || 1), a = p[lo - 1]!, b = p[lo]!; return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }; };
  return (a, b, most) => {
    const all = lines(); if (all !== known) learn(all);
    let from: On | null = null, to: On | null = null, least = most; const there = on(b);
    for (const p of on(a)) for (const q of there) if (p.line === q.line && Math.abs(p.at - q.at) <= least) { least = Math.abs(p.at - q.at); from = p; to = q; }
    if (!from || !to) return null; const n = Math.floor(least / STEP_M), out: Point[] = []; for (let i = 1; i < n; i++) out.push(spot(from, from.at + ((to.at - from.at) * i) / n)); return out;
  };
}

/** What of the land it needs: how high it is, from what rise on it is a wall there, and whether feet get straight from one spot to another. */
export interface Footing { height(x: number, z: number): number; wall(x: number, z: number): number; straight(ax: number, az: number, bx: number, bz: number): boolean }
/** A hairpin is no longer than this from one leg to the other, by the road; and where the slope between them can be walked, one goes round it only if that is no longer than so many times straight on. */
const LEGS_M = 90, ROUND = 2.2;
/** So far beside the road somebody may have to go, metres; what a metre right beside a wall costs more. Looked at every half metre, for a leg can be as narrow as two. */
const ASIDE_M = 6, BESIDE = 2.5, FINE = 0.5, SIDE = 120;
/** From the first of these points to the last over ground that is no wall. `rims`: along the upper edge of one as well, where feet just stand (movement.ts, `wallAt`). */
function feetFind(f: Footing, old: readonly Point[], rims: boolean): Point[] | null {
  const a = old[0]!, b = old[old.length - 1]!, xs = old.map((p) => p.x), zs = old.map((p) => p.z), x0 = Math.floor(Math.min(...xs) - ASIDE_M), z0 = Math.floor(Math.min(...zs) - ASIDE_M), w = Math.ceil((Math.max(...xs) + ASIDE_M - x0) / FINE), h = Math.ceil((Math.max(...zs) + ASIDE_M - z0) / FINE); if (w > SIDE || h > SIDE) return null;
  const H = new Float32Array(w * h), wall = new Uint8Array(w * h).fill(1), cost = new Float32Array(w * h).fill(Infinity), back = new Int32Array(w * h).fill(-1), done = new Uint8Array(w * h), most = f.wall(a.x, a.z);
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) H[r * w + c] = f.height(x0 + c * FINE, z0 + r * FINE);
  for (let r = 1; r < h - 1; r++) for (let c = 1; c < w - 1; c++) {
    const i = r * w + c, gx = (H[i + 1]! - H[i - 1]!) / (2 * FINE), gz = (H[i + w]! - H[i - w]!) / (2 * FINE), steep = Math.hypot(gx, gz); let shut = steep > most;
    if (shut && rims) { const x = x0 + c * FINE, z = z0 + r * FINE; shut = (f.height(x + (gx / steep) * FINE, z + (gz / steep) * FINE) - H[i]!) / FINE > most; } wall[i] = shut ? 1 : 0;
  }
  const of = (p: Point): number => Math.round((p.z - z0) / FINE) * w + Math.round((p.x - x0) / FINE), goal = of(b), open = [of(a)], round = [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1]; cost[open[0]!] = 0; wall[open[0]!] = wall[goal] = 0;
  while (open.length) {
    let k = 0; for (let i = 1; i < open.length; i++) if (cost[open[i]!]! < cost[open[k]!]!) k = i; const i = open[k]!; open[k] = open[open.length - 1]!; open.pop(); if (i === goal) break; if (done[i]) continue; done[i] = 1;
    for (const d of round) {
      const j = i + d, long = Math.abs(d) === 1 || Math.abs(d) === w ? FINE : FINE * Math.SQRT2; if (wall[j] || done[j]) continue;
      const e = cost[i]! + long * (round.some((q) => wall[j + q]) ? BESIDE : 1); if (e < cost[j]!) { cost[j] = e; back[j] = i; open.push(j); }
    }
  }
  if (back[goal] === -1) return null; const out: Point[] = []; for (let i = back[goal]!, n = 0; back[i] !== -1; i = back[i]!, n++) if (n % 2) out.push({ x: x0 + (i % w) * FINE, z: z0 + Math.floor(i / w) * FINE }); return out.reverse();
}

/** The way as the roads run on it, wherever one of them runs beside a scarp (`tight`). */
export type Legs = (line: readonly Point[], tight: (p: Point) => boolean) => Point[];
export function createLegs(lines: () => readonly Line[], f: Footing): Legs {
  const along = createAlong(lines), steep = (a: Point, b: Point): boolean => !f.straight(a.x, a.z, b.x, b.z);
  return (line, tight) => {
    if (line.length < 2) return [...line]; const out = [line[0]!]; let was = tight(line[0]!);
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1]!, b = line[i]!, now = tight(b), put = was || now ? along(a, b, steep(a, b) ? LEGS_M : Math.hypot(b.x - a.x, b.z - a.z) * ROUND) : null; was = now;
      if (put) out.push(...put); out.push(b); if (!put) continue;
      // Over the edge in the bend itself: from two steps before it to two behind it.
      const from = out.length - put.length - 2, l = out.slice(from); let lo = -1, hi = -1; for (let k = 1; k < l.length; k++) if (steep(l[k - 1]!, l[k]!)) { if (lo < 0) lo = k - 1; hi = k; } if (lo < 0) continue;
      lo = Math.max(0, lo - 2); hi = Math.min(l.length - 1, hi + 2); const part = l.slice(lo, hi + 1), round = feetFind(f, part, false) ?? feetFind(f, part, true); if (round) out.splice(from + lo + 1, hi - lo - 1, ...round);
    }
    return out;
  };
}
