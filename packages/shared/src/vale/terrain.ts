import { createHeightfield } from '../heightfield.ts';
import type { Bounds } from '../world.ts';

/**
 * Briarvale: where every character begins. 640 metres across, about a minute and a half at a run.
 * North is -z. The town lies south of the middle; the further from it, the harder the ground.
 */
export const VALE_BOUNDS: Bounds = { minX: -320, maxX: 320, minZ: -320, maxZ: 320 };
export const VALE_CELL = 2.5;

export type AreaId = 'larkwell' | 'goldmeadow' | 'southwood' | 'stillmere' | 'crossways' | 'candlepit' | 'webwood' | 'northwatch' | 'redsash' | 'barrowfield' | 'thornkeep' | 'dawnroad';
export interface AreaDef {
  id: AreaId;
  name: string;
  x: number; z: number;
  /** Inside this you are there. */
  r: number;
  /** Levels of what lives there. Null: nothing hostile. */
  levels: readonly [number, number] | null;
  /** One line for the map. */
  blurb: string;
}
const area = (id: AreaId, name: string, x: number, z: number, r: number, levels: AreaDef['levels'], blurb: string): AreaDef => ({ id, name, x, z, r, levels, blurb });

export const AREAS: Readonly<Record<AreaId, AreaDef>> = {
  larkwell: area('larkwell', 'Larkwell', 0, 120, 58, null, 'A walled town holding out. Trainers, merchants, an inn, and fresh graves by the gate.'),
  goldmeadow: area('goldmeadow', 'Goldmeadow Farms', -152, 186, 68, [1, 2], 'The last wheat in the vale. Boars have been at the graves behind the barn.'),
  southwood: area('southwood', 'The Southwood', 138, 226, 70, [1, 3], 'Old oaks and no birdsong. Wolves hunt under them, bears further in.'),
  stillmere: area('stillmere', 'Stillmere', 212, 52, 80, [3, 4], 'A cold lake with an empty dock. Boglings sit along the shore at dusk.'),
  crossways: area('crossways', 'The Old North Road', 2, -12, 58, [2, 3], 'Burnt carts on both sides. Wolves have learned to wait here.'),
  candlepit: area('candlepit', 'Candlepit Quarry', -226, 38, 64, [3, 5], 'Forty men went down. There are lights in the tunnels, and they aren\'t miners.'),
  webwood: area('webwood', 'The Webwood', -186, -126, 82, [4, 6], 'Dark pines strung with silk, and things hanging in it.'),
  northwatch: area('northwatch', 'Northwatch Camp', 14, -98, 24, null, 'What\'s left of the town watch holds the road here.'),
  redsash: area('redsash', 'Redsash Hold', 98, -172, 64, [5, 7], 'Deserters in a broken tower, wearing what they took from the dead.'),
  barrowfield: area('barrowfield', 'The Barrowfield', 228, -176, 74, [6, 7], 'The dead of three wars. Somebody is calling the roll.'),
  thornkeep: area('thornkeep', 'Thornkeep', -36, -256, 58, [7, 8], 'A ruined castle. Its last lord never left his chair.'),
  dawnroad: area('dawnroad', 'The Dawnhold Road', 296, 140, 26, null, 'East, out of the vale, to Dawnhold and the burning frontier.'),
};
export const AREA_IDS = Object.keys(AREAS) as AreaId[];

/** The area somebody is in, the closest centre first. Null: open country. */
export function areaAt(x: number, z: number): AreaId | null {
  let best: AreaId | null = null, bestD = Infinity;
  for (const id of AREA_IDS) {
    const a = AREAS[id], d = Math.hypot(x - a.x, z - a.z) / a.r;
    if (d <= 1 && d < bestD) { best = id; bestD = d; }
  }
  return best;
}

export const TOWN = { x: AREAS.larkwell.x, z: AREAS.larkwell.z, /** The palisade. */ wall: 48, /** Enemies never come this close. */ safe: 50 } as const;
export const NORTHWATCH_SAFE = 19;

// ── Roads ───────────────────────────────────────────────────────────────────────

type P = { x: number; z: number };
const track = (...p: [number, number][]): P[] => p.map(([x, z]) => ({ x, z }));
/** Bends rounded off, with a point about every six metres. */
function curve(pts: readonly P[]): P[] {
  const out: P[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)]!, b = pts[i]!, c = pts[i + 1]!, d = pts[Math.min(pts.length - 1, i + 2)]!;
    const n = Math.max(2, Math.round(Math.hypot(c.x - b.x, c.z - b.z) / 6));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (p: keyof P) => 0.5 * (2 * b[p] + (c[p] - a[p]) * t + (2 * a[p] - 5 * b[p] + 4 * c[p] - d[p]) * t2 + (3 * b[p] - a[p] - 3 * c[p] + d[p]) * t3);
      out.push({ x: f('x'), z: f('z') });
    }
  }
  out.push(pts.at(-1)!);
  return out;
}
export interface ValeRoad { /** Half the width of the trodden ground. */ half: number; points: readonly P[] }
const road = (half: number, ...p: [number, number][]): ValeRoad => ({ half, points: curve(track(...p)) });

export const VALE_ROADS: readonly ValeRoad[] = [
  road(2.6, [0, 108], [0, 72], [-6, 40], [4, 5], [-2, -35], [10, -72], [14, -98]),
  road(2.2, [14, -98], [44, -122], [72, -140], [98, -150]),
  road(2.0, [14, -98], [-6, -138], [-20, -180], [-34, -220], [-36, -240]),
  road(2.0, [72, -140], [116, -128], [162, -142], [196, -164], [216, -172]),
  road(2.6, [-12, 120], [-48, 120], [-86, 106], [-130, 80], [-168, 58], [-198, 46]),
  road(2.2, [-86, 106], [-112, 146], [-140, 170], [-150, 192]),
  road(1.8, [-168, 58], [-190, 0], [-192, -48], [-184, -84]),
  road(2.6, [12, 120], [48, 120], [92, 112], [150, 102], [208, 126], [262, 138], [318, 140]),
  road(2.0, [150, 102], [164, 84], [172, 68]),
  road(2.0, [92, 112], [104, 152], [114, 184]),
];
const segments = VALE_ROADS.flatMap((r) => r.points.slice(1).map((p, i) => ({ ax: r.points[i]!.x, az: r.points[i]!.z, bx: p.x, bz: p.z, half: r.half })));

/** Farther from any road than this and the answer is this: nobody asks beyond. */
export const ROAD_FAR = 32;
const BUCKET = 16;
type Segment = (typeof segments)[number];
const bucketKey = (x: number, z: number): number => Math.floor(x / BUCKET) * 4096 + Math.floor(z / BUCKET);
let buckets: Map<number, Segment[]> | null = null;
/** Every segment under each square of the map it could matter to. */
function sortedByPlace(): Map<number, Segment[]> {
  const out = new Map<number, Segment[]>();
  for (const s of segments) {
    const reach = ROAD_FAR + s.half;
    for (let x = Math.min(s.ax, s.bx) - reach; x < Math.max(s.ax, s.bx) + reach + BUCKET; x += BUCKET) for (let z = Math.min(s.az, s.bz) - reach; z < Math.max(s.az, s.bz) + reach + BUCKET; z += BUCKET) {
      const k = bucketKey(x, z), list = out.get(k);
      if (list) list.push(s); else out.set(k, [s]);
    }
  }
  return out;
}

/** Metres to the edge of the nearest road, at most ROAD_FAR; negative on it. */
export function valeRoadDistance(x: number, z: number): number {
  let best = ROAD_FAR;
  for (const s of (buckets ??= sortedByPlace()).get(bucketKey(x, z)) ?? []) {
    const dx = s.bx - s.ax, dz = s.bz - s.az;
    const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz))), ox = x - s.ax - dx * t, oz = z - s.az - dz * t;
    best = Math.min(best, Math.sqrt(ox * ox + oz * oz) - s.half);
  }
  return best;
}

// ── Water ───────────────────────────────────────────────────────────────────────

/** Height of the lake's surface. */
export const WATER_Y = 0;
export const LAKE = { x: 232, z: 48, rx: 46, rz: 56 } as const;
/** 0 in the middle of the lake, 1 at its shore. The shore wobbles, so it reads as one. */
export function lakeAt(x: number, z: number): number {
  const a = Math.atan2(x - LAKE.x, z - LAKE.z);
  const wobble = 1 + 0.07 * Math.sin(a * 3 + 1.1) + 0.05 * Math.sin(a * 5 - 0.6) + 0.03 * Math.sin(a * 9 + 2);
  return Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) / wobble;
}
/** Beyond this it is too deep to wade. Closed off by colliders tagged 'deepwater', which show as nothing but water. */
export const DEEP = 0.8;

// ── The lie of the land ─────────────────────────────────────────────────────────

const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The pit of the quarry, and the hill of the castle. */
export const QUARRY = { x: -230, z: 34, floor: 33, rim: 43, /** Ramp down, toward the road. */ ramp: Math.atan2(32, 12) } as const;
export const KEEP = { x: -36, z: -260, top: 30, foot: 56 } as const;
/** Grave mounds: centre and radius. */
export const BARROWS: readonly { x: number; z: number; r: number }[] = [{ x: 236, z: -208, r: 9 }, { x: 264, z: -182, r: 8 }, { x: 254, z: -148, r: 8 }, { x: 206, z: -206, r: 7 }];

const hills = (x: number, z: number) =>
  Math.sin(x * 0.0165 + 0.8) * Math.cos(z * 0.0185 + 0.4) * 3.4 + Math.sin(x * 0.041 - z * 0.027 + 1.9) * 1.3 + Math.sin(x * 0.096 + 0.7) * Math.sin(z * 0.088 - 1.2) * 0.42 + 3.2;

/** Direction from the pit is on the ramp: 1 in its middle, 0 beside it. */
export const onRamp = (x: number, z: number): number => { const d = Math.atan2(x - QUARRY.x, z - QUARRY.z) - QUARRY.ramp; return 1 - smooth(0.2, 0.42, Math.abs(Math.atan2(Math.sin(d), Math.cos(d)))); };

function rawHeight(x: number, z: number): number {
  let h = hills(x, z);
  // Hollows, not ponds: only the lake lies below the water line.
  if (h < 2.2) h = 1.2 + Math.exp(h - 2.2);
  const way = valeRoadDistance(x, z);
  h = mix(h, h * 0.75 + 0.6, 1 - smooth(0, 12, way)) - 0.18 * (1 - smooth(-1, 2.5, way));
  const level = (cx: number, cz: number, r: number, soft: number, to: number) => { const d = Math.hypot(x - cx, z - cz); if (d < r + soft) h = mix(to, h, smooth(r, r + soft, d)); };
  level(TOWN.x, TOWN.z, TOWN.wall + 5, 26, 3.4);
  level(AREAS.northwatch.x, AREAS.northwatch.z, 19, 16, 4.2);
  level(-152, 186, 34, 30, 2.6);
  // The lake: a flat shore first, then down into it.
  const l = lakeAt(x, z);
  if (l < 1.75) h = mix(WATER_Y + 0.55, h, smooth(1.06, 1.75, l));
  if (l < 1.06) h = mix(WATER_Y - 3.2, WATER_Y + 0.55, smooth(0.42, 1.06, l));
  // The quarry: a rim of spoil, a sharp edge, a floor; the ramp cuts through all of it.
  const q = Math.hypot(x - QUARRY.x, z - QUARRY.z);
  if (q < QUARRY.rim + 22) {
    const open = onRamp(x, z), rim = mix(5.6, h, smooth(QUARRY.rim, QUARRY.rim + 22, q));
    const cut = mix(-3.6, rim, smooth(QUARRY.floor, QUARRY.floor + 5, q)), ramp = mix(-3.6, h, smooth(QUARRY.floor - 12, QUARRY.rim + 14, q));
    h = mix(cut, ramp, open);
  }
  const k = Math.hypot(x - KEEP.x, z - KEEP.z);
  if (k < KEEP.foot) h = mix(11, h, smooth(KEEP.top, KEEP.foot, k));
  for (const b of BARROWS) { const d = Math.hypot(x - b.x, z - b.z); if (d < b.r + 3) h += 2.4 * (1 - smooth(b.r * 0.3, b.r + 3, d)); }
  // The land rises all around: the vale is a vale. The east road leaves through a gap.
  const edge = Math.min(x - VALE_BOUNDS.minX, VALE_BOUNDS.maxX - x, z - VALE_BOUNDS.minZ, VALE_BOUNDS.maxZ - z);
  if (edge < 46) h += 13 * (1 - smooth(4, 46, edge)) * smooth(4, 26, way);
  return h;
}

export const VALE_FIELD = createHeightfield(VALE_BOUNDS, VALE_CELL, rawHeight);
export const valeHeight = VALE_FIELD.height;

// ── What the ground is made of ──────────────────────────────────────────────────

/** Shares from 0 to 1. They overlap; what is left over is meadow. Footsteps, trees and ground colour all ask here. */
export interface ValeGround { town: number; road: number; farm: number; forest: number; web: number; stone: number; shore: number; grave: number; blight: number }

export function valeGround(x: number, z: number): ValeGround {
  const wobble = Math.sin(x * 0.07 + 1.3) * 5 + Math.sin(z * 0.061 - x * 0.023) * 6;
  const within = (id: AreaId, soft: number) => { const a = AREAS[id]; return 1 - smooth(a.r - soft, a.r + soft * 0.5, Math.hypot(x - a.x, z - a.z) + wobble); };
  const edge = Math.min(x - VALE_BOUNDS.minX, VALE_BOUNDS.maxX - x, z - VALE_BOUNDS.minZ, VALE_BOUNDS.maxZ - z), way = valeRoadDistance(x, z);
  const web = within('webwood', 26), q = Math.hypot(x - QUARRY.x, z - QUARRY.z);
  return {
    town: 1 - smooth(TOWN.wall - 5, TOWN.wall + 1, Math.hypot(x - TOWN.x, z - TOWN.z)),
    road: 1 - smooth(-0.6, 1.4, way),
    farm: within('goldmeadow', 22),
    forest: Math.max(within('southwood', 24), (1 - smooth(20, 62, edge + wobble)) * smooth(5, 24, way)) * (1 - web),
    web,
    stone: 1 - smooth(QUARRY.rim + 2, QUARRY.rim + 14, q),
    shore: 1 - smooth(1.02, 1.32, lakeAt(x, z)),
    grave: within('barrowfield', 24),
    blight: 1 - smooth(KEEP.top + 4, KEEP.foot + 14, Math.hypot(x - KEEP.x, z - KEEP.z)),
  };
}
