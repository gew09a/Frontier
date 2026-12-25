import { atan2, cos, hypot, sin } from '../exact.ts';
import type { RegionId, RoadLine } from '../continent/api.ts';
import { contRoadDistance, contRoads, contSlope, regionAt } from '../continent/index.ts';
import { growthDef } from '../continent/growth.ts';
import { besideFind, findsNear } from '../finds/defs.ts';
import type { ScatterKind, Structure, StructureKind } from '../frontier/layout.ts';
import { hashString, mulberry32, type Rng } from '../rng.ts';
import { plateOf } from '../sense/tidy.ts';
import { holdOn } from '../war/defs.ts';
import type { Piece } from './draft.ts';
import { dry, unevenness, type Spot } from './ground.ts';
import { homesOf, type Homes } from './grounds.ts';
import type { Clearing, Planted } from './plan.ts';
import { toLines } from './quiet.ts';
import { evenly } from './ways.ts';

/**
 * What a traveller meets in the first two hundred metres of a country, and of the open country before a town. Where a road
 * crosses a border both sides of it say whose land this is, in that country's manner; and from there on one thing follows
 * another that people have built, kept or lost at the road, never more than some forty paces apart. By rule, for every
 * border and every gate alike. Asked for on 2026-12-24.
 */
export const ARRIVE_M = 200, /** and so far behind a border, where everything is new. */ BORDER_M = 400;
const STEP_M = 4, POINTS = ARRIVE_M / STEP_M;
export interface Arrival { /** The country one walks in, */ into: RegionId; /** and the one one comes from: null out of a town. */ from: RegionId | null; half: number; /** Every four metres, away from the border or the town. */ pts: readonly Spot[]; /** No road, but a track over the open country to a place. */ track?: true }

interface Told { pts: Spot[]; of: (RegionId | null)[] }
const told = new WeakMap<RoadLine, Told>();
/** Whose land a road runs through, point by point. A corner that it only cuts off counts for nobody. */
function whose(r: RoadLine): Told {
  let t = told.get(r); if (t) return t;
  const pts = evenly(r.points, STEP_M), of = pts.map((q) => regionAt(q.x, q.z)); for (let i = 1; i < of.length; i++) of[i] ??= of[i - 1]!;
  for (let i = 1; i < of.length;) { let j = i; while (j < of.length && of[j] === of[i]) j++; if (of[i] !== of[i - 1] && j < of.length && of[j] === of[i - 1] && j - i < 30) of.fill(of[i - 1]!, i, j); i = j; }
  told.set(r, (t = { pts, of })); return t;
}
/** Every way into a country and out of its towns. */
export function arrivalsIn(region: RegionId, towns: readonly { x: number; z: number; r: number }[]): Arrival[] {
  const out: Arrival[] = [];
  for (const r of contRoads()) {
    const { pts, of } = whose(r), run = (i: number, d: 1 | -1, most = POINTS): Spot[] => { const l: Spot[] = []; for (let k = i; k >= 0 && k < pts.length && l.length < most && of[k] === region; k += d) l.push(pts[k]!); return l; };
    for (let i = 1; i < pts.length; i++) {
      if (of[i] !== of[i - 1]) { const into = of[i] === region ? 1 : of[i - 1] === region ? -1 : 0, from = into > 0 ? of[i - 1]! : of[i]!; if (into && from) out.push({ into: region, from, half: r.half, pts: into > 0 ? run(i, 1, BORDER_M / STEP_M) : run(i - 1, -1, BORDER_M / STEP_M) }); }
      if (of[i] !== region || of[i - 1] !== region) continue;
      for (const t of towns) { const a = hypot(pts[i - 1]!.x - t.x, pts[i - 1]!.z - t.z) < t.r, b = hypot(pts[i]!.x - t.x, pts[i]!.z - t.z) < t.r; if (a !== b) out.push({ into: region, from: null, half: r.half, pts: a ? run(i, 1) : run(i - 1, -1) }); }
    }
  }
  return out.filter((a) => a.pts.length > 4);
}

/** The longest stretch of it on which nothing stands beside the road, in metres, and how far on it begins. */
export function bareAlong(a: Arrival, things: readonly Spot[], beside = 22): { most: number; from: number } {
  let bare = 0, most = 0, from = 0; const box = a.pts.reduce((b, q) => ({ x0: Math.min(b.x0, q.x), x1: Math.max(b.x1, q.x), z0: Math.min(b.z0, q.z), z1: Math.max(b.z1, q.z) }), { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity }), here = things.filter((t) => t.x > box.x0 - beside && t.x < box.x1 + beside && t.z > box.z0 - beside && t.z < box.z1 + beside);
  a.pts.forEach((q, i) => { bare = here.some((t) => hypot(t.x - q.x, t.z - q.z) < beside) ? 0 : bare + STEP_M; if (bare > most) { most = bare; from = i * STEP_M - bare + STEP_M; } });
  return { most, from };
}

// ── What stands there ───────────────────────────────────────────────────────────

/** Metres along the road and away from its edge; turned by nothing it looks at the road. `row`: so many pieces that follow the road, so far from its edge. */
interface Wayside { wide: number; deep: number; pieces?(r: Rng, h: Homes): readonly Piece[]; trees?(r: Rng): readonly (readonly [u: number, v: number, s: number])[]; row?: { of: 'wall' | 'hedge' | StructureKind; n: number; off: number; every?: number } }
const j = (r: Rng, k: number): number => (r() - 0.5) * 2 * k, any = (r: Rng): number => r() * Math.PI * 2, Q = Math.PI / 2;
const WAYSIDES = {
  // What grows and lies there by itself.
  tree: { wide: 4, deep: 6, trees: (r) => [[j(r, 1), 4.2, 1.15 + r() * 0.3]], pieces: (r) => (r() < 0.4 ? [['bench', 0.4, 1.1, j(r, 0.1)]] : []) },
  grove: { wide: 7, deep: 8, trees: (r) => [[-4 + j(r, 1), 3.6, 0.9 + r() * 0.3], [0.6 + j(r, 1), 6.4, 1.1], [4.6 + j(r, 1), 3.8 + r(), 0.7 + r() * 0.3]] },
  fallen: { wide: 8, deep: 8, pieces: (r) => [['fallen_oak', 0, 5.8, j(r, 0.3), 0.8]] },
  // What people keep there.
  cross: { wide: 4, deep: 4, pieces: (r) => [['abbey_saint', 0, 1.5], ['bench', 2.7, 1.1, -0.15], ['candle_cluster', -1.4, 1, any(r), 0.7]] },
  well: { wide: 4, deep: 4, pieces: (r) => [['well', 0, 2.2, j(r, 0.4)], ['bench', 3, 1.2, -0.2], ['barrels', -2.5, 1.7, any(r), 0.85]] },
  graves: { wide: 4, deep: 4, pieces: (r) => [['gravestone', -1.9, 1.7, j(r, 0.2)], ['gravestone', 0, 2, j(r, 0.2), 1.12], ['gravestone', 1.9, 1.6, j(r, 0.3), 0.85], ['iron_fence', 0, 3.5]] },
  cairn: { wide: 3, deep: 4, pieces: (r) => [['f_cairn', 0, 1.6, any(r)], ['f_cairn', 2.4, 2.8, any(r), 0.6]] },
  // Where they work.
  fold: { wide: 8, deep: 9, pieces: (r) => [['fold_wall', -4.1, 1.8, j(r, 0.06)], ['wind_hurdle', 0.4, 2.3, 0.7], ['fold_wall', 4.4, 1.7, j(r, 0.06)], ['fold_wall', -6.4, 4.3, Q + j(r, 0.08)], ['fold_wall', 6.7, 4.2, Q + j(r, 0.08)], ['fold_wall', -4, 6.9, j(r, 0.08)], ['fold_wall', 0.3, 7.2, j(r, 0.08)], ['fold_wall', 4.5, 6.8, j(r, 0.08)], ['haystack', 3.4, 4.5, any(r), 0.72]] },
  wood: { wide: 5, deep: 5, pieces: (r) => [['cord_wood', -2.5, 1.3, j(r, 0.1)], ['cord_wood', 2.4, 1.6, j(r, 0.16)], ['log_pile', 0.4, 3.9, 0.2 + j(r, 0.3)]] },
  stones: { wide: 5, deep: 4, pieces: (r) => [['cut_stones', -0.6, 2, any(r)], ['rubble', 2.7, 1.7, any(r), 0.8], ['stone_sled', -5.4, 2.8, j(r, 0.3), 0.8]] },
  hay: { wide: 5, deep: 5, pieces: (r) => [['cart', -0.4, 2.1, Q + j(r, 0.2)], ['haystack', 3.7, 3, any(r)], ['haystack', -4, 3.6, any(r), 0.8]] },
  charcoal: { wide: 7, deep: 9, pieces: (r) => [['drawn_clamp', 0.6, 5, any(r)], ['cord_wood', -5, 1.7, 0.12], ['log_pile', 5.2, 2, j(r, 0.4)]] },
  bees: { wide: 4, deep: 4, pieces: (r) => [['bee_bole', 0, 2.6], ['lavender', -0.4, 0.4 + r() * 0.2, j(r, 0.1), 0.6]] },
  nets: { wide: 6, deep: 4, pieces: (r) => [['net_rack', -3.6, 1.9, 0.3], ['net_rack', 0.5, 2.5, -0.12], ['basket_heap', 4, 2, any(r), 0.8], ['barrels', -0.2, 0.9, any(r), 0.8]] },
  osier: { wide: 5, deep: 4, pieces: (r) => [['osier_rack', -2.2, 1.9, j(r, 0.15)], ['osier_rack', 2.3, 2.3, j(r, 0.2)], ['basket_heap', 0, 4.2, any(r), 0.8]] },
  fish: { wide: 6, deep: 4, pieces: (r) => [['fish_rack', -3.3, 1.8, 0.2], ['fish_rack', 0.4, 2.3, -0.1], ['barrels', 3.4, 1.6, any(r)], ['campfire', 3.6, 4, any(r)]] },
  pelts: { wide: 5, deep: 4, pieces: (r) => [['pelt_rack', -2.8, 1.8, 0.2], ['pelt_rack', 0.4, 2.2, -0.15], ['campfire', 2.9, 2.7, any(r)], ['log_pile', 0, 4.4, j(r, 0.3)]] },
  horses: { wide: 5, deep: 5, pieces: (r) => [['horse_line', 0, 1.7, j(r, 0.06)], ['haystack', -4.4, 3, any(r), 0.8], ['barrels', 4, 1.8, any(r)]] },
  shade: { wide: 4, deep: 4, pieces: (r) => [['awning', 0, 2.5], ['bench', 0, 2.8], ['cistern', 4.6, 2.9, any(r), 0.8]] },
  // What they have lost.
  cart: { wide: 4, deep: 4, pieces: (r) => [['cart', 0, 2.2, 0.8 + j(r, 0.6)], ['crates', 2.6, 1.5, any(r)], ['barrels', -2.7, 2.6, any(r)]] },
  corner: { wide: 5, deep: 6, pieces: (r) => [['ruin_wall', -2.6, 2.2, j(r, 0.1)], ['ruin_wall', 1.7, 4.4, Q + j(r, 0.1)], ['rubble', -0.4, 4.4, any(r)], ['rubble', 3.6, 1.7, any(r), 0.7]] },
  bones: { wide: 4, deep: 4, pieces: (r) => [['bone_totem', 0, 1.6], ['bone_pile', 2.8, 2.6, any(r), 0.8]] },
  ribs: { wide: 5, deep: 5, pieces: (r) => [['f_ribs', 0, 2.6, Q + j(r, 0.3), 0.9], ['barrels', 4.2, 1.4, any(r)]] },
  burnt: { wide: 5, deep: 8, pieces: (r) => [['burnt_frame', 0, 5, j(r, 0.2)], ['rubble', 4.8, 1.8, any(r), 0.8]] },
  thorns: { wide: 5, deep: 5, pieces: (r) => [['thorn_wall', -2.4, 2.8, 0.3], ['thorn_wall', 2.4, 3.4, j(r, 0.4), 0.85]] },
  lights: { wide: 3, deep: 3, pieces: (r) => [['grave_light', -1.2, 1.3], ['gravestone', 0.3, 2.1, j(r, 0.2)], ['candle_cluster', 1.6, 1.4, any(r), 0.8]] },
  braziers: { wide: 3, deep: 3, pieces: (r) => [['ember_brazier', -1, 1.5], ['rubble', 1.8, 1.9, any(r), 0.7]] },
  // What runs along beside it.
  wall: { wide: 14, deep: 3, row: { of: 'wall', n: 7, off: 1.1 }, trees: (r) => [[-6 + j(r, 2), 5, 0.8 + r() * 0.3], [7 + j(r, 2), 5.4, 0.9]] },
  hedge: { wide: 14, deep: 3, row: { of: 'hedge', n: 7, off: 1.4 }, trees: (r) => [[j(r, 5), 5, 0.9 + r() * 0.3]] },
  strip: { wide: 12, deep: 13, row: { of: 'wind_hurdle', n: 6, off: 1.1 }, pieces: (r) => [['field', -6.4, 8.2, j(r, 0.05)], ['field', 6.3, 8, j(r, 0.05)], ['scarecrow', 0.2, 6, j(r, 0.5)]] },
  posts: { wide: 14, deep: 2, row: { of: 'marsh_lantern', n: 3, off: 0.9, every: 3 } },
  poles: { wide: 14, deep: 2, row: { of: 'spirit_poles', n: 3, off: 1.6, every: 3 } },
  glows: { wide: 14, deep: 2, row: { of: 'glow_post', n: 3, off: 1.1, every: 3 } },
} satisfies Record<string, Wayside>;
type WaysideName = keyof typeof WAYSIDES;

const SMALL: Wayside = { wide: 1.4, deep: 2.2, pieces: (r) => [['f_cairn', 0, 1.4, any(r), 0.9]] }, LONE: Wayside = { wide: 2, deep: 4, trees: (r) => [[0, 3, 0.8 + r() * 0.4]], pieces: (r) => [['f_cairn', 1.6, 1.4, any(r), 0.5]] };

/** `mark`: on both sides, just behind the border. `with`: beside the right one. `road`: what follows; what stands there twice is seen twice as often. `tree`: what is old enough to be a landmark. */
interface Manner { mark: StructureKind; s?: number; with: readonly Piece[]; tree: readonly ScatterKind[]; road: readonly WaysideName[] }
const HERE: Piece = ['signpost', 3.4, 1.3, 0.3], HEAP: Piece = ['f_cairn', -3.2, 1.6, 1];
export const MANNERS: Readonly<Record<RegionId, Manner>> = {
  hollowdown: { mark: 'old_stone', s: 0.8, with: [HERE, HEAP], tree: ['oak', 'fieldelm', 'appletree'], road: ['wall', 'tree', 'fold', 'cross', 'hedge', 'hay', 'wall', 'strip', 'grove', 'wood', 'stones'] },
  sallowfen: { mark: 'marsh_lantern', with: [HERE], tree: ['willow', 'willow', 'birch'], road: ['posts', 'osier', 'tree', 'nets', 'posts', 'grove', 'cart', 'wood'] },
  elderwood: { mark: 'carved_post', s: 1.2, with: [HERE, HEAP], tree: ['oak', 'beech'], road: ['wood', 'tree', 'fallen', 'charcoal', 'grove', 'cross', 'bees', 'graves'] },
  skerrow: { mark: 'rune_stone', with: [HERE], tree: ['hawthorn', 'rowan'], road: ['fish', 'wall', 'cairn', 'ribs', 'tree', 'nets', 'wall', 'fold'] },
  dawnreach: { mark: 'statue', s: 0.9, with: [HERE], tree: ['chestnut', 'oak', 'beech'], road: ['hedge', 'tree', 'strip', 'well', 'hay', 'cross', 'grove', 'wall', 'bees', 'stones'] },
  highmarch: { mark: 'rune_stone', s: 1.1, with: [HERE, HEAP], tree: ['rowan', 'larch'], road: ['wall', 'cairn', 'fold', 'pelts', 'tree', 'wood', 'stones', 'graves'] },
  amberveldt: { mark: 'spirit_poles', s: 1.1, with: [HEAP], tree: ['fieldelm', 'drythorn'], road: ['poles', 'horses', 'tree', 'cairn', 'hay', 'cart', 'grove', 'pelts'] },
  jadewater: { mark: 'serpent_pillar', s: 0.8, with: [HERE], tree: ['treefern', 'datepalm'], road: ['grove', 'nets', 'tree', 'corner', 'posts', 'fallen', 'osier'] },
  sunscar: { mark: 'obelisk', s: 0.7, with: [HERE], tree: ['olive', 'datepalm'], road: ['shade', 'wall', 'tree', 'corner', 'cairn', 'cart', 'grove'] },
  frostmere: { mark: 'rune_stone', s: 1.1, with: [HERE, HEAP], tree: ['tundrabirch', 'spruce'], road: ['cairn', 'wood', 'grove', 'pelts', 'fish', 'wall', 'tree', 'graves'] },
  gloamwood: { mark: 'glow_post', s: 1.3, with: [HERE], tree: ['gloamtree', 'glowcap'], road: ['glows', 'grove', 'graves', 'tree', 'lights', 'wall', 'thorns', 'corner'] },
  palewaste: { mark: 'bone_totem', s: 1.2, with: [HEAP], tree: ['snag'], road: ['bones', 'graves', 'corner', 'tree', 'cairn', 'cart', 'lights'] },
  cinderlands: { mark: 'ember_brazier', s: 1.4, with: [HEAP], tree: ['burnttree'], road: ['burnt', 'cairn', 'grove', 'braziers', 'corner', 'cart', 'bones'] },
  stormcrown: { mark: 'rune_stone', s: 1.2, with: [HEAP], tree: ['stormpine', 'rowan'], road: ['cairn', 'wall', 'grove', 'pelts', 'corner', 'stones', 'tree'] },
  wyrmspine: { mark: 'bone_totem', s: 1.3, with: [HEAP], tree: ['burnttree'], road: ['bones', 'cairn', 'burnt', 'corner', 'braziers', 'grove', 'cart'] },
  riven: { mark: 'grave_light', s: 1.2, with: [HEAP], tree: ['deadtree'], road: ['lights', 'corner', 'thorns', 'grove', 'graves', 'cart', 'burnt'] },
};

// ── Laying it out ───────────────────────────────────────────────────────────────

export interface Arriving {
  region: RegionId; towns: readonly { x: number; z: number; r: number }[]; structures: Structure[]; planted: Planted[]; clearings: Clearing[];
  lanes: readonly (readonly Spot[])[]; ways: readonly (readonly Spot[])[]; /** Those of the ways that lead over open country to a place. */ tracks: readonly (readonly Spot[])[]; /** Turf with a picture in it. */ bare: readonly Clearing[];
  /** Everybody who stands or walks about here, and everything one has to reach. */ feet: readonly Spot[]; /** Within so many metres of a plot, a street or a strip of a town. */ tilled(x: number, z: number, r: number): boolean;
}
/** Nobody walks farther than this along a road here without something beside it that is worth a look; so far one sees it beside the road; and so far before a town the open field begins, which belongs to it. */
const BARE_M = 40, BESIDE_M = 20, BEFORE_TOWN_M = 46, /** Half a track, and how much of it is worth the trouble. */ TRACK_HALF = 1.9, TRACK_M = 48;

export function arrive(o: Arriving): void {
  const { region } = o, m = MANNERS[region], homes = homesOf(region), G = 24, cells = new Map<string, { x: number; z: number; r: number }[]>(), cm = (v: number): number => Math.round(v * 20) / 20;
  const book = (x: number, z: number, r: number): void => { const k = `${Math.floor(x / G)},${Math.floor(z / G)}`, l = cells.get(k); if (l) l.push({ x, z, r }); else cells.set(k, [{ x, z, r }]); };
  const near = (x: number, z: number, far: number): boolean => { for (let i = Math.floor((x - far - 12) / G); i <= Math.floor((x + far + 12) / G); i++) for (let k = Math.floor((z - far - 12) / G); k <= Math.floor((z + far + 12) / G); k++) for (const q of cells.get(`${i},${k}`) ?? []) if (hypot(q.x - x, q.z - z) < far + q.r) return true; return false; };
  for (const s of o.structures) { const p = plateOf(s); book(p.cx, p.cz, p.r * 0.85); }
  let ways = o.ways;
  const feet = o.feet.filter((f) => contRoadDistance(f.x, f.z) > -0.6);
  /** Firm ground of this country on which nothing stands yet, nobody goes (whoever goes on the road itself is in nobody's way) and nobody has laid out anything. */
  const room = (x: number, z: number, r: number): boolean => dry(x, z) && regionAt(x, z) === region && contSlope(x, z, 3) < 0.45 && !o.tilled(x, z, r * 0.8) && (r < 2 || unevenness(x, z, r * 0.7) < 0.8 + r * 0.16) && !near(x, z, r) && !holdOn(x, z, 20 + r) && !besideFind(x, z) && findsNear(x, z, 12 + r).length === 0
    && o.towns.every((t) => hypot(t.x - x, t.z - z) > t.r + BEFORE_TOWN_M - 10) && !feet.some((f) => Math.abs(f.x - x) < r + 2 && Math.abs(f.z - z) < r + 2) && !o.bare.some((b) => hypot(b.x - x, b.z - z) < b.r + r) && (o.lanes.length === 0 || toLines(o.lanes, x, z, r + 6) > r + 2.4) && (ways.length === 0 || toLines(ways, x, z, r + 6) > r + 1.2);
  const put = (kind: StructureKind, x: number, z: number, yaw: number, s: number, rng: Rng, like?: number): void => { const t: Structure = { kind, x: cm(x), z: cm(z), yaw: Math.round(atan2(sin(yaw), cos(yaw)) * 100) / 100, s: Math.round(s * 100) / 100, seed: like ?? Math.floor(rng() * 256) }, p = plateOf(t); o.structures.push(t); book(p.cx, p.cz, p.r * 0.85); };
  const plant = (x: number, z: number, s: number, rng: Rng): void => { const kind = m.tree[Math.floor(rng() * m.tree.length)]!, d = growthDef(kind), r = d.r * s; if (!dry(x, z) || contSlope(x, z, 3) > d.slope || contRoadDistance(x, z) < r + 1.8 || near(x, z, r + 1) || o.tilled(x, z, r)) return; o.planted.push({ kind, x: cm(x), z: cm(z), s: Math.round(s * 100) / 100, seed: Math.floor(rng() * 4096) }); book(x, z, r + 0.5); };
  /** Lays out one of them at point `i` of the way, on the side `side`; false where there is no room for it. */
  const lay = (a: Arrival, i: number, side: 1 | -1, w: Wayside, rng: Rng, seen = false): boolean => {
    const at = (k: number, v: number): { x: number; z: number; yaw: number } | null => { const q = a.pts[k]; if (!q) return null; const p = a.pts[Math.max(0, k - 1)]!, n = a.pts[Math.min(a.pts.length - 1, k + 1)]!, l = hypot(n.x - p.x, n.z - p.z) || 1; const nx = ((n.z - p.z) / l) * side, nz = (-(n.x - p.x) / l) * side; return { x: q.x + nx * (a.half + v), z: q.z + nz * (a.half + v), yaw: atan2(-nx, -nz) }; };
    const o0 = at(i, 0); if (!o0) return false; const c = cos(o0.yaw), n = sin(o0.yaw), spot = (u: number, v: number): Spot => ({ x: o0.x + u * c - v * n, z: o0.z - u * n - v * c }), row = w.row;
    if (row) { const step = row.every ?? 1, k0 = Math.max(0, Math.min(a.pts.length - 1 - (row.n - 1) * step, i - Math.floor(((row.n - 1) * step) / 2))), l = Array.from({ length: row.n }, (_, k) => at(k0 + k * step, row.off)); if (l.some((q) => !q || !room(q.x, q.z, 1.2) || contRoadDistance(q.x, q.z) < 0.7)) return false; }
    if (w.pieces || !row) { const deep = w.deep / 2, mid = spot(0, deep + 0.6); if (!seen && !room(mid.x, mid.z, Math.max(deep, Math.min(w.wide, 6)) * 0.9)) return false; if (contRoadDistance(mid.x, mid.z) < deep * 0.7 || (a.track && toLines([a.pts], mid.x, mid.z, deep + 6) < deep + 1)) return false; }
    if (row) { const step = row.every ?? 1, k0 = Math.max(0, Math.min(a.pts.length - 1 - (row.n - 1) * step, i - Math.floor(((row.n - 1) * step) / 2))), kind = row.of === 'wall' ? homes.wall : row.of === 'hedge' ? homes.hedge : row.of, gap = 1 + Math.floor(rng() * (row.n - 2)); for (let k = 0; k < row.n; k++) { if (step === 1 && k === gap && rng() < 0.6) continue; const q = at(k0 + k * step, row.off)!; put(kind, q.x, q.z, q.yaw + (step === 1 ? (rng() - 0.5) * 0.08 : 0), kind === 'hedge' ? 0.94 : 1, rng); } }
    for (const [kind, u, v, yaw = 0, s = 1] of w.pieces?.(rng, homes) ?? []) { const q = spot(u, v); if (dry(q.x, q.z) && regionAt(q.x, q.z) === region && !besideFind(q.x, q.z) && !o.tilled(q.x, q.z, 1)) put(kind, q.x, q.z, o0.yaw + yaw, s, rng, kind === m.mark ? Math.abs(Math.round(a.pts[0]!.x)) % 256 : undefined); }
    for (const [u, v, s] of w.trees?.(rng) ?? []) { const q = spot(u, v); plant(q.x, q.z, s, rng); }
    // One clearing for all of it: no tree comes up in the middle of a fold, and none in a wall.
    if (w.pieces) { const m0 = spot(0, w.deep / 2 + 0.4); o.clearings.push({ x: cm(m0.x), z: cm(m0.z), r: cm(hypot(w.wide, w.deep / 2) * (w.wide > 9 ? 0.8 : 1) + 1) }); }
    if (row && (row.every ?? 1) === 1) for (let k = 1; k < row.n; k += 2) { const q = at(Math.min(a.pts.length - 1, i - Math.floor(row.n / 2) + k), row.off); if (q) o.clearings.push({ x: cm(q.x), z: cm(q.z), r: 4.4 }); }
    return true;
  };
  const marked: Spot[] = [];
  // A track over the open country is told the same way as a road, only that it has no border to mark.
  const tracks = o.tracks.filter((l) => l.length * STEP_M > TRACK_M).map((l): Arrival => ({ into: region, from: null, half: TRACK_HALF, pts: l, track: true }));
  for (const a of [...arrivalsIn(region, o.towns), ...tracks]) {
    ways = a.track ? o.ways.filter((l) => l !== a.pts) : o.ways; const b = a.pts[0]!, rng = mulberry32(hashString(`${region} arrives ${Math.round(b.x)} ${Math.round(b.z)}`)); let from = 0;
    if (a.from) {
      // Two roads may cross the same border side by side: one pair of stones will do.
      if (!marked.some((q) => hypot(q.x - b.x, q.z - b.z) < 45)) for (const side of [1, -1] as const) for (const i of [2, 3, 1, 4, 5, 7, 9]) {
        const pieces: Piece[] = [[m.mark, 0, 1.6, 0, m.s ?? 1], ...(side > 0 ? m.with : [])]; if (!lay(a, i, side, { wide: 2, deep: 2.4, pieces: () => pieces }, rng)) continue; marked.push(b); break;
      }
      from = 6;
    } else from = a.track ? 4 : Math.ceil(BEFORE_TOWN_M / STEP_M);
    const bag = [...m.road]; let side: 1 | -1 = rng() < 0.5 ? 1 : -1;
    for (let i = from, bare = 0; i < a.pts.length; i++) {
      const q = a.pts[i]!; bare = near(q.x, q.z, BESIDE_M - 6) ? 0 : bare + STEP_M; if (bare < BARE_M / 2) continue;
      // Whatever comes next in this country, on whichever side has room for it.
      let ok = false; for (let t = 0; t < 7 && !ok; t++) { if (!bag.length) bag.push(...m.road); const k = Math.floor(rng() * bag.length), w = WAYSIDES[bag[k]!] as Wayside; ok = lay(a, i, side, w, rng) || lay(a, i, -side as 1 | -1, w, rng); if (ok) bag.splice(k, 1); }
      // Where there is no room for any of them there is room for a heap of stones that everybody has added one to, or for a tree.
      if (!ok && bare >= BARE_M) for (const t of [side, -side as 1 | -1]) { ok = lay(a, i, t, rng() < 0.5 ? SMALL : LONE, rng) || lay(a, i, t, SMALL, rng); if (ok) break; }
      if (ok) { bare = 0; side = -side as 1 | -1; }
    }
  }
}
