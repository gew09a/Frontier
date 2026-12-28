import { atan2, cos, hypot, sin, sq } from '../../exact.ts';
import { CELL_M } from '../../continent/api.ts';
import type { Collider } from '../../world.ts';
import { along, aroundFrom, barkOut, between, ease, formOf, runnerHigh, runnerOut, RUNNER_HALF, type Form, type Knot } from './form.ts';
import { giantOf, niecesOf, STANDING } from './list.ts';

export * from './list.ts';
export * from './form.ts';

/**
 * What one walks on and runs into at the foot of a giant. The land knows nothing of her: the back of the vine and the shelf lie over it like the boards of a
 * bridge, and whatever is lower than somebody's head is in the way. Every spot has one height, so under the road nobody goes: there her roots hang to the ground.
 */
let standing: readonly Form[] = [], company = new Map<Form, readonly Form[]>();
export const giantForms = (): readonly Form[] => standing;
/** The lesser ones that stand round her. */
export const companyOf = (f: Form): readonly Form[] => company.get(f) ?? [];
let ground: (x: number, z: number) => number = () => 0;

/** The rim of the shelf is turned up a little, so that one sees where it ends. */
const RIM = 0.55;
export function shelfTop(f: Form, x: number, z: number): number {
  const r = f.runner!, s = r.shelf, d = hypot(x - s.x, z - s.z) / s.r; if (d > 1) return -Infinity;
  if (d <= 0.86) return s.y;
  // Where the road comes in there is no rim, and the shelf dips under it, or one would stumble there.
  const a = aroundFrom(f, x, z, r.from - 0.4), side = Math.abs(hypot(x - f.giant.x, z - f.giant.z) - runnerOut(r, a)), mouth = a < r.to + 0.25 ? 1 - ease(RUNNER_HALF + 0.2, RUNNER_HALF + 3, side) : 0;
  return s.y + sq((d - 0.86) / 0.14) * (RIM * (1 - mouth) - 0.4 * mouth);
}
/** The back of the vine: hollow in the middle by two hundred years of wheels, and rounding off at the sides. Minus infinity beside it. */
export function runnerTop(f: Form, x: number, z: number): number {
  const r = f.runner!, a = aroundFrom(f, x, z, r.from - 0.4); if (a > r.to + 0.12) return -Infinity;
  const side = hypot(x - f.giant.x, z - f.giant.z) - runnerOut(r, a), d = Math.abs(side); if (d > RUNNER_HALF + 0.9) return -Infinity;
  return runnerHigh(r, a) + (d < 3.6 ? 0.012 * sq(d) - 0.12 : 0.0355 - sq(d - 3.6) * 0.16);
}
/** So far from her middle nothing of this reaches. */
const REACH = 112;
export function giantFloor(x: number, z: number): number {
  let y = -Infinity;
  for (let i = 0; i < standing.length; i++) {
    const f = standing[i]!, dx = x - f.giant.x, dz = z - f.giant.z; if (!f.runner || dx > 80 || dx < -80 || dz > 80 || dz < -80) continue;
    y = Math.max(y, runnerTop(f, x, z), shelfTop(f, x, z));
  }
  return y;
}

/** Lower than this over the ground it is in somebody's way. */
const HEAD_M = 3;
const by = new Map<number, Collider[]>(), keyOf = (cx: number, cz: number): number => (cx + 512) * 1024 + cz + 512;
/** What stands along the edge of the road and round the shelf: leaves as high as a man, and where they grow. */
export interface Stalk { x: number; y: number; z: number; /** Which way is out. */ out: number; /** Metres from here down to whatever is below. */ drop: number }
export function parapetOf(f: Form): Stalk[] {
  const r = f.runner, out: Stalk[] = []; if (!r) return out;
  const { x: X, z: Z } = f.giant, s = r.shelf, onShelf = (x: number, z: number): boolean => hypot(x - s.x, z - s.z) < s.r - 0.8, onRoad = (x: number, z: number): boolean => runnerTop(f, x, z) > -1e9;
  const put = (x: number, z: number, y: number, a: number, ox: number, oz: number): void => { const drop = y - Math.max(ground(ox, oz), giantFloor(ox, oz)); out.push({ x, y, z, out: a, drop }); };
  for (let a = r.from + 0.02; a < r.to + 0.1; a += 0.95 / runnerOut(r, a)) for (const side of [1, -1]) {
    const o = runnerOut(r, a) + side * (RUNNER_HALF + 0.35), x = X + sin(a) * o, z = Z + cos(a) * o; if (onShelf(x, z)) continue;
    const y = runnerTop(f, x, z), b = o + side * 1.9; put(x, z, y, side > 0 ? a : a + Math.PI, X + sin(a) * b, Z + cos(a) * b);
  }
  for (let q = 0, n = Math.round((s.r * Math.PI * 2) / 0.95); q < n; q++) {
    const a = (q / n) * Math.PI * 2, x = s.x + sin(a) * (s.r - 0.45), z = s.z + cos(a) * (s.r - 0.45); if (onRoad(x, z)) continue;
    put(x, z, shelfTop(f, x, z), a, s.x + sin(a) * (s.r + 1.2), s.z + cos(a) * (s.r + 1.2));
  }
  return out;
}
/** Five houses: three that have grown out of her side, and two on the shelf's own edge. Down the valley nothing stands: that is where one looks out. */
export interface Hut { x: number; y: number; z: number; r: number; /** Which way its door looks. */ door: number; leans: boolean }
const LEANING: readonly (readonly [degrees: number, r: number])[] = [[264.5, 2.5], [281, 3.3], [298, 2.9]], FREE: readonly (readonly [out: number, side: number, r: number])[] = [[5, -15.2, 2.0], [14.6, -5.5, 2.4]];
const built = new WeakMap<Form, Hut[]>();
export function hutsOf(f: Form): Hut[] {
  const s = f.runner?.shelf; if (!s) return []; const known = built.get(f); if (known) return known; const u = sin(s.turn), v = cos(s.turn);
  const l = [
    ...LEANING.map(([d, r]): Hut => { const a = (d * Math.PI) / 180, o = Math.max(barkOut(f, a, s.y + 0.8), barkOut(f, a, s.y + 2.6)) + r * 0.42; return { x: f.giant.x + sin(a) * o, z: f.giant.z + cos(a) * o, y: s.y, r, door: a, leans: true }; }),
    ...FREE.map(([out, side, r]): Hut => { const x = s.x + u * out + v * side, z = s.z + v * out - u * side; return { x, z, y: s.y, r, door: atan2(s.x + u * 3 - x, s.z + v * 3 - z), leans: false }; }),
  ];
  built.set(f, l); return l;
}
/** A table with three seats, beside the place where one sees furthest. */
export function tableSpot(f: Form): { x: number; y: number; z: number } | null { const s = f.runner?.shelf; if (!s) return null; const a = s.view + 0.62; return { x: s.x + sin(a) * 16.8, y: s.y, z: s.z + cos(a) * 16.8 }; }
/** Nobody goes over the edge who only walks. */
const HOLDS_FROM = 1.3;
export function collidersOf(f: Form): Collider[] {
  const out: Collider[] = [], { x: X, z: Z } = f.giant, p: Knot = { x: 0, y: 0, z: 0, r: 0 }, put = (x: number, z: number, r: number, h: number, tag: string): void => { out.push({ k: 'circle', x, z, r, h, tag }); };
  // Legs and roots, where they are lower than somebody's head and higher than his knee.
  for (const s of f.strands) for (let t = 0, step = 0.05; t <= s.closes; t += step) {
    along(s, t, p); const g = ground(p.x, p.z), up = p.y - g; step = p.r > 4 ? 0.12 : 0.05;
    if (up - p.r > HEAD_M || up + p.r < 0.7) continue;
    // As wide as it is between the ground and there.
    const off = up < 0 ? -up : up > HEAD_M ? up - HEAD_M : 0; let r = Math.sqrt(Math.max(0, p.r * p.r - off * off)) * 0.98; if (r < 0.35) continue;
    // Under the road nobody gets to it, and on the road it must not hold anybody up.
    if (f.runner) { if (giantFloor(p.x, p.z) > g + 1.5) continue; for (let q = 0; q < 8; q++) while (r > 0.4 && giantFloor(p.x + sin(q * 0.785) * r, p.z + cos(q * 0.785) * r) > g + 2.5) r -= 0.4; if (r < 0.5) continue; }
    put(p.x, p.z, r, Math.max(2, Math.min(40, up + p.r)), 'giant');
  }
  const r = f.runner; if (!r) return out;
  for (const s of parapetOf(f)) if (s.drop > HOLDS_FROM) put(s.x, s.z, 0.55, 1.5, 'giant_leaf');
  for (const h of hutsOf(f)) put(h.x, h.z, h.r * 1.08 + 0.1, 3, 'giant');
  { const t = tableSpot(f)!; put(t.x, t.z, 0.7, 0.8, 'giant_leaf'); }
  // Her bark beside the road, at the height of whoever walks there.
  for (let a = r.from; a < r.to + 0.45; a += 0.028) { const y = a > r.to ? r.shelf.y : runnerHigh(r, a), o = Math.max(barkOut(f, a, y + 0.6), barkOut(f, a, y + 2.2)), x = X + sin(a) * (o - 0.95), z = Z + cos(a) * (o - 0.95); if (o > 20 && giantFloor(X + sin(a) * o, Z + cos(a) * o) > -1e9) put(x, z, 1.0, 9, 'giant'); }
  return out;
}

/** Once the land is there, and before anybody asks for a cell. */
export function openGiants(height: (x: number, z: number) => number, plans: readonly { readonly structures: readonly { readonly x: number; readonly z: number }[] }[] = []): void {
  ground = height; standing = STANDING.map((id) => formOf(giantOf(id), height)); company = new Map(standing.map((f) => [f, niecesOf(f.giant).map((g) => formOf(g, height))])); by.clear();
  // The plans were laid before she stood there: a few stumps and a dead tree make way.
  for (const p of plans) { const l = p.structures as { x: number; z: number }[], left = l.filter((s) => !standing.some((f) => { const d = hypot(s.x - f.giant.x, s.z - f.giant.z); return d < 34 || (d < 80 && [0, 1, 2, 3].some((q) => giantFloor(s.x + 2 * sin(q * 1.571), s.z + 2 * cos(q * 1.571)) > -1e9)); })); if (left.length < l.length) l.splice(0, l.length, ...left); }
  for (const f of [...standing, ...[...company.values()].flat()]) for (const c of collidersOf(f)) { const k = keyOf(Math.floor(c.x / CELL_M), Math.floor(c.z / CELL_M)), l = by.get(k); if (l) l.push(c); else by.set(k, [c]); }
}
const NONE: readonly Collider[] = [];
export const giantColliders = (cx: number, cz: number): readonly Collider[] => by.get(keyOf(cx, cz)) ?? NONE;

/** Where people have always gone: over the pass, in at one gate, up the road or through and out at the other. For whoever paints the ground and lets grass grow. */
const WAYS: Readonly<Record<string, readonly (readonly (readonly [number, number])[])[]>> = {
  first: [[[1094, 2006], [1064, 2020], [1040, 2035], [1034, 2078], [1014, 2116], [987, 2148], [962, 2178], [945, 2204], [926, 2230], [908, 2250], [884, 2275], [856, 2312], [818, 2352], [776, 2392]], [[945, 2204], [934, 2215], [928, 2213]]],
};
export function* giantWays(): Iterable<{ x: number; z: number; r: number; grade: number }> {
  for (const f of standing) for (const line of WAYS[f.giant.id] ?? []) for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1]!, [bx, bz] = line[i]!, l = hypot(bx - ax, bz - az), n = Math.ceil(l / 2.3);
    for (let k = 0; k < n; k++) { const t = k / n, w = 1.5 * sin((i * 13 + t * l) * 0.16); yield { x: ax + (bx - ax) * t + ((bz - az) / l) * w, z: az + (bz - az) * t - ((bx - ax) / l) * w, r: 1.75 + 0.45 * sin(k * 2.1 + i), grade: 0.34 }; }
  }
}

/** Nobody lies in wait between her legs, or on the way up. */
export const underGiant = (x: number, z: number, more = 0): boolean => standing.some((f) => sq(x - f.giant.x) + sq(z - f.giant.z) < sq(78 + more));
/** So far down the valley nothing is as high as the eye of whoever stands at the rim of the shelf: that is what the way up is for. */
const VIEW_M = 360, VIEW_HALF = 0.34;
function inView(f: Form, x: number, z: number, h: number): boolean {
  const s = f.runner!.shelf, dx = x - s.x, dz = z - s.z, d = hypot(dx, dz); if (d < 16 || d > VIEW_M || Math.abs(between(s.view, atan2(dx, dz))) > VIEW_HALF) return false;
  return ground(x, z) + 1.8 * h > s.y + 2 - 0.07 * d;
}
/** What grows makes way for her: high trees all round, so that one sees her stand, and everything where she herself is. */
export function clearOfGiants<T extends { x: number; z: number; r?: number; h?: number }>(list: readonly T[], cx: number, cz: number): readonly T[] {
  const x = (cx + 0.5) * CELL_M, z = (cz + 0.5) * CELL_M, near = standing.filter((f) => sq(x - f.giant.x) + sq(z - f.giant.z) < sq(f.runner ? VIEW_M + 90 : REACH + 60)); if (near.length === 0) return list;
  const cells: Collider[] = []; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) cells.push(...giantColliders(cx + i, cz + k));
  return list.filter((t) => { const h = t.h ?? 0, r = t.r ?? 0; for (const f of near) { const d = hypot(t.x - f.giant.x, t.z - f.giant.z); if (d < 31 || (h > 7 && d < 74) || (h > 13 && d < REACH)) return false; if (d < 80 && giantFloor(t.x, t.z) > -1e9) return false; if (h > 5 && f.runner && inView(f, t.x, t.z, h)) return false; } return !cells.some((c) => c.k === 'circle' && sq(c.x - t.x) + sq(c.z - t.z) < sq(c.r + r + 0.6)); });
}
