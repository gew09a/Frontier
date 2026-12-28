import { atan2, cos, hypot, sin, sq } from '../../exact.ts';
import { CELL_M } from '../../continent/api.ts';
import type { Collider } from '../../world.ts';
import { along, aroundFrom, barkOut, between, ease, formOf, runnerHigh, runnerOut, RUNNER_HALF, type Form, type Knot } from './form.ts';
import { giantOf, niecesOf, STANDING, type Giant } from './list.ts';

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
/**
 * What lies on the shelf, in metres from its middle, east and south. The houses are built to her: two stand in folds between her legs, one she has grown over since, two lean on the torn edge.
 * Between them roots of hers come up through the floor, and where none is it has sunk; the ways to the doors keep clear of both, or have worn the root down.
 */
interface Laid { huts: readonly (Omit<Hut, 'x' | 'y' | 'z'> & { at: Spot })[]; ways: readonly (readonly Spot[])[]; roots: readonly { r: number; p: readonly Spot[] }[]; hollows: readonly (readonly [x: number, z: number, r: number])[] }
type Spot = readonly [x: number, z: number];
const LAID: Readonly<Record<string, Laid>> = {
  first: {
    huts: [
      { at: [9.6, -10.3], door: 266, wide: 1.9, long: 7.5, high: 3.7, eave: 1.15, lean: 0.05, bend: 0.3, of: 'fold' }, { at: [2.0, 5.3], door: 286, wide: 2.5, long: 8, high: 4.9, eave: 1.45, lean: -0.02, bend: 0, of: 'bark' },
      { at: [8.6, 14.05], door: 292, wide: 2.15, long: 8, high: 4.2, eave: 1.3, lean: -0.07, bend: -0.5, of: 'fold' }, { at: [-5.7, -13.3], door: 35, wide: 1.6, long: 6.2, high: 3.3, eave: 1.0, lean: 0.09, bend: 0.7, of: 'rim' },
      { at: [-14.6, -5.3], door: 155, wide: 1.95, long: 8.2, high: 3.8, eave: 1.35, lean: -0.06, bend: -0.6, of: 'rim' },
    ],
    ways: [[[3.4, -23.2], [1.5, -15], [-1.5, -8], [-3, -4], [-2.5, 1.5], [0.4, 5.7]], [[0.4, -12], [5, -11.2], [8.0, -10.4]], [[-2.5, 1.5], [-3.2, 7.5], [0.5, 12.6], [6.9, 14.7]], [[0, -11.4], [-3, -10.8], [-4.9, -12.2]], [[-3, -4], [-9, -5.8], [-13.7, -7.2]], [[-3.1, 6], [-7.5, 8.5], [-11.1, 11.5]]],
    roots: [{ r: 0.44, p: [[2.0, 1.0], [-1.6, 0.2], [-5, 1.6], [-8.6, 0.6], [-11.5, 1.8]] }, { r: 0.40, p: [[4.2, 9.8], [-0.6, 9.8], [-3.2, 13.2], [-2.6, 17]] }, { r: 0.38, p: [[10.5, -5.6], [6.8, -5], [3.4, -6.6], [0.6, -5.9]] }, { r: 0.36, p: [[-14.5, -12.5], [-11.2, -10.2], [-8.2, -9.6], [-6.2, -7.4]] }, { r: 0.32, p: [[-17.6, 6.5], [-14, 6.2], [-10.6, 4.4], [-7.8, 4.9]] }, { r: 0.36, p: [[11.5, 16.9], [7.6, 18.2], [3.2, 18], [0.2, 19.2]] }],
    hollows: [[2.4, -2.6, 2.0], [3.4, 16.2, 1.6], [-7.2, 14.8, 2.2], [-10.6, -1.6, 2.1], [-10.4, -13, 1.7]],
  },
};
const NO_SHELF: Laid = { huts: [], ways: [], roots: [], hollows: [] };
const laidOf = (f: Form): Laid => LAID[f.giant.id] ?? NO_SHELF;
/** How far it is to a line of so many turns. */
function toLine(l: readonly Spot[], x: number, z: number): number {
  let d = Infinity; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1]!, ux = l[i]![0] - ax, uz = l[i]![1] - az, t = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))); d = Math.min(d, sq(x - ax - ux * t) + sq(z - az - uz * t)); } return Math.sqrt(d);
}
/** How far it is to where people have gone on the shelf. */
export function toShelfWay(f: Form, x: number, z: number): number { const s = f.runner!.shelf; let d = 99; for (const l of laidOf(f).ways) d = Math.min(d, toLine(l, x - s.x, z - s.z)); return d; }
const inWorld = (f: Form) => ([x, z]: Spot): { x: number; z: number } => ({ x: f.runner!.shelf.x + x, z: f.runner!.shelf.z + z });
export const shelfWays = (f: Form): { x: number; z: number }[][] => laidOf(f).ways.map((l) => l.map(inWorld(f)));
export const shelfRoots = (f: Form): { r: number; p: { x: number; z: number }[] }[] => laidOf(f).roots.map((q) => ({ r: q.r, p: q.p.map(inWorld(f)) }));
export const shelfHollows = (f: Form): { x: number; z: number; r: number }[] => laidOf(f).hollows.map(([x, z, r]) => ({ ...inWorld(f)([x, z]), r }));
/** Up over a root, down into a hollow: at most a foot either way. */
function relief(f: Form, x: number, z: number, roots: boolean): number {
  const l = laidOf(f); let y = 0, up = 0;
  for (const [hx, hz, r] of l.hollows) { const q = (sq(x - hx) + sq(z - hz)) / (r * r); if (q < 1) y -= 0.30 * sq(1 - q); }
  if (roots) for (const q of l.roots) { const w = 1.5 * q.r, d = toLine(q.p, x, z); if (d < w) { let way = 99; for (const p of l.ways) way = Math.min(way, toLine(p, x, z)); up = Math.max(up, 0.62 * q.r * (1 - sq(d / w)) * (0.3 + 0.7 * ease(0.5, 1.9, way))); } }
  return y + up;
}
/** `roots`: with those that come up through it, as the feet have it; the floor between them is drawn without. */
export function shelfTop(f: Form, x: number, z: number, roots = true): number {
  const r = f.runner!, s = r.shelf, d = hypot(x - s.x, z - s.z) / s.r; if (d > 1) return -Infinity;
  const own = d < 0.92 ? relief(f, x - s.x, z - s.z, roots) * (1 - ease(0.86, 0.92, d)) : 0; if (d <= 0.86) return s.y + own;
  // Where the road comes in there is no rim, and the shelf dips under it, or one would stumble there.
  const a = aroundFrom(f, x, z, r.from - 0.4), side = Math.abs(hypot(x - f.giant.x, z - f.giant.z) - runnerOut(r, a)), mouth = a < r.to + 0.25 ? 1 - ease(RUNNER_HALF + 0.2, RUNNER_HALF + 3, side) : 0;
  return s.y + own + sq((d - 0.86) / 0.14) * (RIM * (1 - mouth) - 0.4 * mouth);
}
/** The back of the vine: hollow in the middle by two hundred years of wheels, and rounding off at the sides. Minus infinity beside it. */
export function runnerTop(f: Form, x: number, z: number): number {
  const r = f.runner!, a = aroundFrom(f, x, z, r.from - 0.4); if (a > r.to + 0.12) return -Infinity;
  const side = hypot(x - f.giant.x, z - f.giant.z) - runnerOut(r, a), d = Math.abs(side); if (d > RUNNER_HALF + 0.9) return -Infinity;
  return runnerHigh(r, a) + (d < 3.6 ? 0.012 * sq(d) - 0.12 : 0.0355 - sq(d - 3.6) * 0.16);
}
/**
 * Two bands of rock lie between the stone and her, and nobody would get up them again. A root of hers winds down there, broad as a cart, with steps on its back. At every turn: where,
 * and how high over the side the hill is on; below 0, how deep in the ground: there it comes out. The land decided this line: nowhere steeper than 4 in 5, and never far off the rock.
 */
const STAIRS: Readonly<Record<string, readonly (readonly [x: number, z: number, over: number])[]>> = {
  first: [[1053, 2105, -0.6], [1048.5, 2103.5, 0], [1036.5, 2099, 0.8], [1030.5, 2087, 0.8], [1023, 2078, 0.8], [1014, 2069, 0.8], [1006.5, 2058.5, 0.8], [1000.5, 2046.5, 0], [991.5, 2045, 0], [986.5, 2054.5, -0.05], [985.5, 2057, -0.7]],
};
export const STAIR_HALF = 1.9;
export interface Stair { of: string; p: readonly { readonly x: number; readonly y: number; readonly z: number }[]; x0: number; x1: number; z0: number; z1: number }
let stairs: readonly Stair[] = [];
export const stairsOf = (f: Form): Stair[] => stairs.filter((q) => q.of === f.giant.id);
function stairOf(of: string, line: readonly (readonly [number, number, number])[]): Stair {
  const p = line.map(([x, z, over]) => { let y = ground(x, z); if (over < 0) return { x, z, y: y + over }; for (let q = 0; q < 12; q++) y = Math.max(y, ground(x + sin(q * 0.5236) * STAIR_HALF, z + cos(q * 0.5236) * STAIR_HALF)); return { x, z, y: y + 0.05 + over }; });
  const xs = p.map((q) => q.x), zs = p.map((q) => q.z); return { of, p, x0: Math.min(...xs) - 3, x1: Math.max(...xs) + 3, z0: Math.min(...zs) - 3, z1: Math.max(...zs) + 3 };
}
/** At every turn it is level for a pace each way. */
const LEVEL_M = 1.1;
export const stairHigh = (a: { y: number }, b: { y: number }, s: number, long: number): number => { const l = Math.min(LEVEL_M, long * 0.2); return a.y + (b.y - a.y) * Math.min(1, Math.max(0, (s - l) / (long - 2 * l))); };
/** How high one stands there; minus infinity beside it. Where two runs meet, the nearer one counts for more: so there is no edge between them. */
export function stairTop(q: Stair, x: number, z: number): number {
  if (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1) return -Infinity;
  let sum = 0, all = 0, near = Infinity;
  for (let i = 1; i < q.p.length; i++) {
    const a = q.p[i - 1]!, b = q.p[i]!, l = hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, s = Math.min(l, Math.max(0, (x - a.x) * ux + (z - a.z) * uz)), d = hypot(x - a.x - ux * s, z - a.z - uz * s); if (d > STAIR_HALF + 0.6) continue;
    near = Math.min(near, d); const w = sq(1 - d / (STAIR_HALF + 0.6)) + 1e-6; sum += w * stairHigh(a, b, s, l); all += w;
  }
  return near > STAIR_HALF + 0.2 ? -Infinity : sum / all;
}
/** So far from her middle nothing of this reaches. */
const REACH = 112;
export function giantFloor(x: number, z: number): number {
  let y = -Infinity;
  for (let i = 0; i < standing.length; i++) {
    const f = standing[i]!, dx = x - f.giant.x, dz = z - f.giant.z; if (!f.runner || dx > 80 || dx < -80 || dz > 80 || dz < -80) continue;
    y = Math.max(y, runnerTop(f, x, z), shelfTop(f, x, z));
  }
  for (let i = 0; i < stairs.length; i++) y = Math.max(y, stairTop(stairs[i]!, x, z));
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
/** A house on the shelf: a low one with a long roof, its door in the gable. Down the valley none stands: that is where one looks out. */
export interface Hut {
  /** The middle of its front wall, on the floor. */ readonly x: number; readonly y: number; readonly z: number; /** Which way its door looks. */ readonly door: number;
  /** Half as broad as it is between its walls; how far it goes back; how high its ridge lies over the door, and its eaves over the floor. */ readonly wide: number; readonly long: number; readonly high: number; readonly eave: number;
  /** To the side with every metre of height; and how far its far end lies beside where it would, if it were straight. */ readonly lean: number; readonly bend: number;
  /** What it leans on: a fold between two of her legs; her bark, which has grown on and round it; the torn edge of the shelf. */ readonly of: 'fold' | 'bark' | 'rim';
}
const built = new WeakMap<Form, Hut[]>();
export function hutsOf(f: Form): Hut[] {
  if (!f.runner) return []; let l = built.get(f); if (!l) built.set(f, (l = laidOf(f).huts.map(({ at, door, ...h }) => ({ ...inWorld(f)(at), y: f.runner!.shelf.y, door: (door * Math.PI) / 180, ...h })))); return l;
}
/** A place in a house: `u` metres before its front wall, `v` to the side. */
export const hutSpot = (h: Hut, u: number, v: number): { x: number; z: number } => ({ x: h.x + sin(h.door) * u + cos(h.door) * v, z: h.z + cos(h.door) * u - sin(h.door) * v });
/** As broad as at its front it is not everywhere: those at the edge taper like a boat. */
export const hutNarrow = (h: Hut, u: number): number => { const b = Math.min(1, Math.max(0, -u / h.long)); return h.of === 'rim' ? 1 - 0.55 * ease(0.35, 1.05, b) : 1 - 0.06 * b; };
/** Metres from its walls, less than nothing inside. */
export function toHut(h: Hut, x: number, z: number): number { const dx = x - h.x, dz = z - h.z, u = dx * sin(h.door) + dz * cos(h.door), v = dx * cos(h.door) - dz * sin(h.door), b = Math.min(1, Math.max(0, -u / h.long)); return Math.max(u, -h.long - u, Math.abs(v - h.bend * b * b) - h.wide * hutNarrow(h, u)); }
/** A burr one can sit round, beside the place where one sees furthest. */
export function tableSpot(f: Form): { x: number; y: number; z: number } | null { const s = f.runner?.shelf; if (!s) return null; const a = s.view + 0.62; return { x: s.x + sin(a) * 16.8, y: s.y, z: s.z + cos(a) * 16.8 }; }
/** Two posts stand before every door: half the way between them, and how far out. */
export const PORCH_HALF = 1.0;
export const porchOf = (h: Hut): number => Math.max(0.62, 0.15 * h.high);
/** Nobody goes over the edge who only walks. */
const HOLDS_FROM = 1.3;
/** Whoever jumps means it: the leaves give way to him, however late he jumps. */
const HOLDS_M = 1.0;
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
  for (const s of parapetOf(f)) if (s.drop > HOLDS_FROM) out.push({ k: 'circle', x: s.x, z: s.z, r: 0.55, h: 1.5, top: HOLDS_M, tag: 'giant_leaf' });
  for (const h of hutsOf(f)) {
    const at = (u: number, v: number, r: number): void => { const b = Math.min(1, Math.max(0, -u / h.long)), p = hutSpot(h, u, v + h.bend * b * b); put(p.x, p.z, r, 3, 'giant'); };
    // To the drip of the eaves, for they hang lower than a head; the corners of the front; what carries the porch.
    for (let u = 0.12 - (h.wide + 0.25); u > 0.6 - h.long; u -= 0.8 * h.wide * hutNarrow(h, u)) at(u, 0, h.wide * hutNarrow(h, u) + 0.25);
    for (const q of [-1, 1]) { at(-0.32, q * (h.wide - 0.15), 0.42); at(porchOf(h), q * PORCH_HALF, 0.17); if (h.of === 'bark') { at(-0.9, q * (h.wide + 1.2), 0.85); at(-2.0, q * (h.wide + 2.6), 1.0); } }
  }
  { const t = tableSpot(f)!; put(t.x, t.z, 0.7, 0.8, 'giant_leaf'); }
  // Her bark beside the road and at the back of the shelf, at the height of whoever walks there.
  for (let a = r.from; a < r.to + 0.93; a += 0.028) { const y = a > r.to ? r.shelf.y : runnerHigh(r, a), o = Math.max(barkOut(f, a, y + 0.6), barkOut(f, a, y + 2.2)), x = X + sin(a) * (o - 0.95), z = Z + cos(a) * (o - 0.95); if (o > 20 && giantFloor(X + sin(a) * o, Z + cos(a) * o) > -1e9) put(x, z, 1.0, 9, 'giant'); }
  return out;
}

/** Once the land is there, and before anybody asks for a cell. */
export function openGiants(height: (x: number, z: number) => number, plans: readonly { readonly structures: readonly { readonly x: number; readonly z: number }[] }[] = [], who: readonly Giant[] = STANDING.map(giantOf), nieces: (g: Giant) => readonly Giant[] = niecesOf): void {
  ground = height; standing = who.map((g) => formOf(g, height)); company = new Map(standing.map((f) => [f, nieces(f.giant).map((g) => formOf(g, height))])); by.clear();
  stairs = who.map((g) => g.id).flatMap((id) => (STAIRS[id] ? [stairOf(id, STAIRS[id]!)] : []));
  // The plans were laid before she stood there: a few stumps and a dead tree make way.
  for (const p of plans) { const l = p.structures as { x: number; z: number }[], left = l.filter((s) => !standing.some((f) => { const d = hypot(s.x - f.giant.x, s.z - f.giant.z); return d < 34 || (d < 80 && [0, 1, 2, 3].some((q) => giantFloor(s.x + 2 * sin(q * 1.571), s.z + 2 * cos(q * 1.571)) > -1e9)); })); if (left.length < l.length) l.splice(0, l.length, ...left); }
  for (const f of [...standing, ...[...company.values()].flat()]) for (const c of collidersOf(f)) { const k = keyOf(Math.floor(c.x / CELL_M), Math.floor(c.z / CELL_M)), l = by.get(k); if (l) l.push(c); else by.set(k, [c]); }
}
const NONE: readonly Collider[] = [];
export const giantColliders = (cx: number, cz: number): readonly Collider[] => by.get(keyOf(cx, cz)) ?? NONE;

/** Where people have always gone: over the pass, in at one gate, up the road or through and out at the other. For whoever paints the ground and lets grass grow. */
const WAYS: Readonly<Record<string, readonly (readonly (readonly [number, number])[])[]>> = {
  // From the stone round the crag to the Rim, down the root, over the pass, and out into the valley.
  first: [[[1101, 2003], [1097.5, 1980], [1087.5, 1980], [1060, 2005], [1052, 2022], [1044, 2036], [1048, 2066], ...STAIRS.first!.map(([x, z]) => [x, z] as const), [984, 2060], [983.6, 2062], [981.5, 2064.5], [980.3, 2067], [979.5, 2073], [978, 2099], [981, 2118], [972, 2145],
    [962, 2178], [945, 2204], [926, 2230], [908, 2250], [870, 2284], [842, 2312], [814, 2340], [786, 2376], [776, 2392]], [[945, 2204], [934, 2215], [928, 2213]]],
};
export function* giantWays(): Iterable<{ x: number; z: number; r: number; grade: number }> {
  for (const f of standing) for (const line of WAYS[f.giant.id] ?? []) for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1]!, [bx, bz] = line[i]!, l = hypot(bx - ax, bz - az), n = Math.ceil(l / 2.3);
    for (let k = 0; k < n; k++) { const t = k / n, w = 0.4 * sin((i * 13 + t * l) * 0.16); yield { x: ax + (bx - ax) * t + ((bz - az) / l) * w, z: az + (bz - az) * t - ((bx - ax) / l) * w, r: 1.75 + 0.45 * sin(k * 2.1 + i), grade: 0.34 }; }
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
/** What grows makes way for her: high trees all round, so that one sees her stand, everything where she herself is, and whatever one would run into on the trodden way. */
export function clearOfGiants<T extends { x: number; z: number; r?: number; h?: number }>(list: readonly T[], cx: number, cz: number): readonly T[] {
  const x = (cx + 0.5) * CELL_M, z = (cz + 0.5) * CELL_M, near = standing.filter((f) => sq(x - f.giant.x) + sq(z - f.giant.z) < sq(f.runner ? VIEW_M + 90 : REACH + 60)); if (near.length === 0) return list;
  const cells: Collider[] = []; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) cells.push(...giantColliders(cx + i, cz + k));
  const way = [...giantWays()].filter((p) => Math.abs(p.x - x) < CELL_M && Math.abs(p.z - z) < CELL_M);
  return list.filter((t) => { const h = t.h ?? 0, r = t.r ?? 0; if (way.some((p) => sq(t.x - p.x) + sq(t.z - p.z) < sq(p.r + r))) return false; for (const f of near) { const d = hypot(t.x - f.giant.x, t.z - f.giant.z); if (d < 31 || (h > 7 && d < 74) || (h > 13 && d < REACH)) return false; if (d < 80 && giantFloor(t.x, t.z) > -1e9) return false; if (h > 5 && f.runner && inView(f, t.x, t.z, h)) return false; } return !cells.some((c) => c.k === 'circle' && sq(c.x - t.x) + sq(c.z - t.z) < sq(c.r + r + 0.6)); });
}
