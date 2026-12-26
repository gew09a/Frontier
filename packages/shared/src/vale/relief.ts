import { atan2, cos, exp, hypot, pow, sin, sq } from '../exact.ts';
import type { WaterAt } from '../continent/api.ts';
import { createHeightfield } from '../heightfield.ts';
import { WALL, type Beneath } from '../world.ts';
import { FOOTPRINTS, type StructureKind } from '../frontier/layout.ts';
import { BROOK_DEEP, brookAt } from './brook.ts';
import { VALE_STRUCTURES } from './built.ts';
import { stonesUp } from './dress.ts';
import { valeDecks } from './decks.ts';
import { AREAS, BARROWS, LAKE, QUARRY, VALE_BOUNDS, VALE_CELL, WATER_Y, barrowReach, galleryDistance, keepDistance, lakeAt, onRamp, quarryDistance, smooth, townDistance, valeRoadDistance, valeRoadLevel } from './terrain.ts';

/**
 * The lie of the land. The vale climbs from the farms in the south-west to the castle in the north:
 * three storeys, with scarps between them that only roads and a few gentler flanks get over.
 */
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Pins the whole land hangs from: how high it lies there, how restless it is (metres of hill on top),
 * and how much of its rise is taken in cliffs instead of slopes.
 */
type Pin = readonly [x: number, z: number, y: number, rough: number, crag: number];
const PINS: readonly Pin[] = [
  // The low country.
  [0, 120, 8, 1.5, 0], [0, 200, 9, 3, 0], [-152, 186, 5, 1.6, 0], [-60, 170, 7, 3, 0], [-230, 250, 8, 3, 0], [-290, 160, 14, 5, 0.3], [-90, 270, 10, 5, 0], [40, 280, 13, 6, 0.1],
  // The Southwood: a big wood on folded ground.
  [105, 185, 13, 2, 0], [138, 235, 17, 7, 0.25], [185, 280, 24, 7, 0.5], [215, 215, 20, 7, 0.35], [80, 245, 14, 6, 0.1], [275, 250, 28, 7, 0.6],
  // The lake in its bowl: low to the west, bluffs on every other side.
  [170, 66, 2, 1, 0], [232, 48, 1, 0, 0], [150, 20, 10, 5, 0.4], [300, 60, 30, 5, 1], [295, 0, 32, 5, 1], [225, -45, 24, 5, 0.9], [175, -40, 18, 5, 0.7], [250, 120, 12, 3, 0.3], [300, 175, 26, 6, 0.6], [296, 140, 16, 2, 0],
  // The old road runs in a cut between two long backs.
  [0, 60, 8, 2, 0], [0, 0, 8, 2, 0], [-2, -36, 12, 2, 0.2], [-62, 40, 20, 5, 0.6], [-72, -20, 26, 5, 0.8], [62, 44, 18, 5, 0.5], [72, -20, 25, 5, 0.8], [110, 40, 16, 5, 0.4], [-120, 20, 18, 5, 0.4],
  // The upland, one storey up.
  [14, -98, 24, 1.5, 0.3], [-50, -85, 27, 4, 0.9], [70, -80, 28, 4, 0.9], [-90, -130, 24, 6, 0.7], [-60, -170, 31, 6, 0.6], [40, -150, 27, 4, 0.4], [130, -90, 29, 5, 0.8],
  // The quarry shelf, and the hollow the spiders have.
  [-226, 38, 17, 2, 0.5], [-168, 58, 17, 1.5, 0.2], [-290, 60, 24, 5, 0.8], [-195, -20, 21, 4, 0.5], [-186, -126, 9, 4, 0.2], [-220, -165, 11, 3, 0.3], [-270, -120, 24, 6, 0.9], [-190, -210, 26, 6, 0.9], [-120, -110, 22, 5, 0.8], [-290, -250, 36, 7, 0.8],
  // Redsash's crags, the bare moor of the barrows, and the castle over all of it.
  [98, -172, 32, 3, 0.4], [106, -205, 39, 4, 1], [150, -190, 37, 6, 0.9], [70, -240, 40, 6, 0.9], [160, -260, 44, 6, 0.8], [228, -176, 37, 2, 0.2], [250, -230, 40, 3, 0.4], [290, -130, 36, 4, 0.7], [200, -110, 33, 4, 0.8], [290, -280, 48, 6, 0.8],
  [-36, -260, 57, 2, 0.8], [-36, -200, 38, 4, 0.7], [-110, -260, 36, 6, 0.9], [20, -290, 46, 6, 0.9],
];
const FLAT = new Float64Array(PINS.flat());
/** Out: [height, rough, crag] at a point. One buffer, overwritten by every call. */
const lie = new Float64Array(3);
function pinned(px0: number, pz0: number): Float64Array {
  // Asked a little way off, a different way everywhere: or one would see a round hill about every pin.
  const x = px0 + 15 * sin(pz0 * 0.041 + 0.7) + 9 * sin(px0 * 0.052 + pz0 * 0.027 + 2.2) + 4 * sin(pz0 * 0.119 - 0.4), z = pz0 + 15 * sin(px0 * 0.037 - 1.1) + 9 * cos(pz0 * 0.047 - px0 * 0.033 + 0.5) + 4 * cos(px0 * 0.113 + 1.8);
  let y = 0, rough = 0, crag = 0, sum = 0;
  // Asked for every corner of the map: plain numbers in a row, not little arrays.
  for (let i = 0; i < FLAT.length; i += 5) {
    const dx = x - FLAT[i]!, dz = z - FLAT[i + 1]!, d2 = dx * dx + dz * dz + 1000, w = 1 / (d2 * d2);
    y += FLAT[i + 2]! * w; rough += FLAT[i + 3]! * w; crag += FLAT[i + 4]! * w; sum += w;
  }
  lie[0] = y / sum; lie[1] = rough / sum; lie[2] = crag / sum;
  return lie;
}

/** Ground flattened for people to camp and fight on: middle, how far at least, how gently it runs out, how high. The town and the castle have outlines of their own. */
const SITES: readonly (readonly [x: number, z: number, r: number, soft: number, y: number])[] = [
  [AREAS.northwatch.x, AREAS.northwatch.z, 21, 13, 24], [-14, -99, 14, 12, 24.2], [44, -101, 13, 12, 24.4], [-152, 186, 40, 30, 5], [116, 190, 18, 14, 13.4], [170, 72, 20, 14, 1.9], [168, 40, 13, 10, 2], [166, 18, 10, 10, 2.7], [182, 98, 11, 9, 2],
  // The mill on its hill, and the oak on its own.
  [-112, 177, 9, 19, 11.6], [152, 238, 15, 16, 17.2], [198, 238, 13, 13, 20.8], [172, 266, 9, 9, 18.6], [240, 194, 20, 14, 22], [-98, 126, 9, 12, 6.4],
  // Where the north road's village was: a shelf on either side, a little above the road.
  [-18, 26, 11, 12, 9], [18, 22, 11, 12, 9], [18, -10, 9, 10, 10.2], [-20, -8, 9, 10, 10.4], [34, -44, 8, 10, 14.6],
  [96, -170, 31, 18, 32], [106, -195, 9, 8, 35], [232, -178, 42, 28, 37], [-174, 60, 13, 12, 17], [-150, 72, 10, 12, 14.4], [-178, -55, 15, 11, 17.6], [284, 140, 18, 16, 16.2], [196, -150, 9, 10, 35.4], [-222, -168, 19, 10, 10], [-146, -118, 14, 14, 10.4], [43, -187, 11, 10, 32],
  [AREAS.tithepost.x + 2, AREAS.tithepost.z, 29, 14, 23.4], [AREAS.lookout.x + 4, AREAS.lookout.z, 20, 11, 32.4], [168, -96, 8, 9, 31.4], [AREAS.wagonroad.x, AREAS.wagonroad.z, 27, 14, 45], [AREAS.highfold.x, AREAS.highfold.z, 20, 14, 25.6], [-56, -76, 8, 10, 26.4], [-238, 262, 21, 15, 3.1], [-256, 150, 14, 14, 14], [-8, 256, 20, 16, 12], [54, 270, 16, 18, 13.4], [4, -196, 8, 9, 40.4], [-42, -182, 9, 9, 34.6],
];
/** How much further than its least a site reaches in one direction: up to half as far again, and no two alike. */
const sprawl = (angle: number, seed: number): number => 1.22 + 0.13 * sin(angle * 2 + seed * 1.9) + 0.09 * sin(angle * 3 - seed * 2.7);

const hills = (x: number, z: number): number =>
  sin(x * 0.046 + 0.8) * cos(z * 0.051 + 0.4) * 0.62 + sin(x * 0.083 - z * 0.061 + 1.9) * 0.3 + sin(x * 0.021 + z * 0.034) * 0.45 + sin(x * 0.14 + 0.7) * sin(z * 0.13 - 1.2) * 0.12;
/** 0..1 in patches of thirty metres or so: where a scarp stands, and where it has come down and can be walked. */
const broken = (x: number, z: number): number => 0.5 + 0.5 * sin(x * 0.061 + 1.7 * sin(z * 0.037) + 0.6) * cos(z * 0.057 + 1.3 * sin(x * 0.029) - 0.9);

/** Height of one storey. */
const STOREY = 7.5;
/** Rises in steps: a tread one can stand on, and a riser one cannot climb. */
function stepped(h: number, storey = STOREY): number {
  const k = h / storey, floor = Math.floor(k), f = k - floor;
  return (floor + 0.16 * f + 0.84 * smooth(0.60, 0.80, f)) * storey;
}

/**
 * Every house has levelled its own yard: middle, how far, and how high, which is as high as the land lies there anyway.
 * So a place may lie on a slope, one house above the other, and nothing floats and nothing is buried.
 */
interface Pad { x: number; z: number; r: number; y: number }
const HOUSES: ReadonlySet<string> = new Set(['burnt_frame', 'cottage', 'longhouse', 'storehouse', 'townhouse', 'chapel', 'barn', 'windmill', 'lodge', 'stables', 'warehouse', 'watch_house', 'harbour_house', 'smithy', 'worksite', 'burnt_house', 'burnt_barn', 'ruin_house', 'broken_tower', 'tent', 'war_tent', 'bandit_tent', 'host_tent', 'host_pavilion', 'host_hall', 'host_forge', 'host_dump', 'host_tower', 'host_beacon', 'host_engine', 'round_tower', 'burrow_hut', 'crane', 'watch_beacon', 'straw_king', 'faceless_lord', 'stair_tower', 'market', 'statue', 'stone_shepherd', 'sod_hut', 'hay_cover', 'watchtower', 'carpet_roof', 'hull_house', 'crypt', 'scaffold', 'waiting_sail', 'host_scaffold', 'abbey_arch', 'abbey_wall', 'clamp']);
const SOFT = 6.5;
let pads: Pad[] | null = null;
function padsOf(): Pad[] {
  if (pads) return pads;
  pads = []; const out: Pad[] = [];
  for (const s of VALE_STRUCTURES) { if (!HOUSES.has(s.kind)) continue; const f = FOOTPRINTS[s.kind], r = (f.k === 'circle' ? f.r : f.k === 'none' ? (s.kind === 'stair_tower' ? 5.8 : 1.5) : hypot(f.hx, f.hz)) * s.s + 0.5; out.push({ x: s.x, z: s.z, r, y: rawHeight(s.x, s.z) }); }
  return pads = out;
}

/** The far shore, bay after bay: how much further back the cliffs stand there, in shares of the lake. Between the bays they come down to the shingle. */
const strip = (x: number, z: number): number => (x < 262 ? 0 : (0.02 + 0.17 * pow(0.5 + 0.5 * sin(z * 0.157 - 1.563), 0.8)) * smooth(262, 274, x) * smooth(4, 16, z) * (1 - smooth(104, 114, z)));

function rawHeight(x: number, z: number): number {
  const pin = pinned(x, z), crag = pin[2]!;
  let h = pin[0]! + hills(x, z) * pin[1]!;
  const cliffs = Math.min(1, crag * 1.25) * smooth(0.22, 0.5, broken(x, z));
  if (cliffs > 0.01) h = mix(h, stepped(h + 0.8 * sin(x * 0.19) * sin(z * 0.17)), cliffs);
  // Hollows, not ponds: only the lake lies below the water line.
  if (h < 2.2) h = 1.2 + exp(h - 2.2);

  for (let i = 0; i < SITES.length; i++) {
    const s = SITES[i]!, dx = x - s[0], dz = z - s[1], least = s[2], soft = s[3], far = least * 1.45 + soft, d2 = dx * dx + dz * dz;
    if (d2 > far * far) continue;
    const r = least * sprawl(atan2(dx, dz), i + 1);
    h = mix(s[4], h, smooth(r, r + soft, Math.sqrt(d2)));
  }
  // Fell's terraces: three steps in the hillside, each with a wall before it (built.ts), and a slope one can walk up where the wall leaves off.
  if (Math.abs(x + 260) < 42 && z > 146 && z < 208) {
    const t = z - 146 + 0.0055 * sq(x + 260), up = (edge: number): number => 1.5 * smooth(edge - 1.3, edge + 1.3, t);
    h = mix(h, 14 + up(13) + up(25.8) + up(38), (1 - smooth(25, 40, Math.abs(x + 262))) * smooth(5, 11, t) * (1 - smooth(45, 60, t)));
  }
  if (Math.abs(x) < 95 && Math.abs(z - 120) < 95) h = mix(8, h, smooth(6, 26, townDistance(x, z)));

  // The land rises all around: the vale is a vale. The east road leaves through a gap.
  const way = valeRoadDistance(x, z), edge = Math.min(x - VALE_BOUNDS.minX, VALE_BOUNDS.maxX - x, z - VALE_BOUNDS.minZ, VALE_BOUNDS.maxZ - z);
  if (edge < 46) h += 17 * (1 - smooth(4, 46, edge)) * smooth(4, 26, way);

  // The lake: a flat shore first, then down into it. The bluffs begin a few paces from the water, and stand in ledges one above the other.
  const l = lakeAt(x, z);
  if (l < 1.75) {
    // The foot of the bluffs runs in and out: spurs that reach for the water, and gullies between them.
    const tall = smooth(9, 18, h), foot = 1.12 + tall * (0.07 + 0.15 * sin(x * 0.10 + 0.9) * cos(z * 0.085 - 0.4) + 0.08 * sin((x - z) * 0.19 + 1.6)) + strip(x, z);
    h = mix(WATER_Y + 0.55, h, smooth(foot - 0.04, foot + 0.38 - 0.13 * tall, l));
  }
  if (l > 1.1 && l < 2) {
    const ledges = smooth(3, 8, h) * (1 - smooth(1.6, 2, l)) * (0.35 + 0.65 * smooth(0.15, 0.4, broken(x + 40, z - 70))) * smooth(6, 20, way);
    if (ledges > 0.01) h = mix(h, stepped(h + 1.5 * sin(x * 0.09 + 1.2) + 1.1 * sin(z * 0.12 + x * 0.05), 5.5) - 0.4, ledges);
  }
  if (l < 1.08) h = mix(WATER_Y - 3.2, WATER_Y + 0.55, smooth(0.42, 1.08, l));
  // The drowned spire stands on a rise: whoever built a chapel there did not build it in a hole.
  if (l < 0.76) h -= deepOf(x, z) * smooth(0.76, 0.3, l) * smooth(5, 16, hypot(x - 224, z - 20));

  // Roads are cut into the hillside and banked up over hollows.
  const level = valeRoadLevel(x, z);
  // Along the lake they have less room for that: the shore is where the water is, and not where the road would like it.
  const bank = 15 - 9.5 * (1 - smooth(0.93, 1.04, l));
  if (level !== null && way < bank) h = mix(level, h, smooth(1.2, bank, way)) - 0.18 * (1 - smooth(-1, 2.5, way)) * smooth(-6, 0, townDistance(x, z));

  // The quarry: a rim of spoil, a sharp edge, a floor; the ramp cuts through all of it.
  if (Math.abs(x - QUARRY.x) < 75 && Math.abs(z - QUARRY.z) < 95) {
    const q = quarryDistance(x, z);
    if (q < 32) {
      const top = mix(17.4 + 1.1 * sin(x * 0.13 + z * 0.07), h, smooth(QUARRY.rim, 32, q)), pit = PIT_Y + 1.7 * smooth(56, 63, z + 2 * sin(x * 0.2)) - 1.5 * smooth(2, -6, z + 2.4 * sin(x * 0.17 + 1)), cut = mix(pit, top, smooth(0, 3.8, q)), ramp = mix(PIT_Y, h, smooth(-16, 27, q));
      h = mix(cut, ramp, onRamp(x, z));
    }
    // The first gallery goes into the hill at the level of the floor. What it is roofed with is timber and hope.
    const g = galleryDistance(x, z);
    if (g < 2.8) h = mix(PIT_Y, h, smooth(-0.2, 2.8, g));
  }
  // The castle's crag: broken off all around, a few paces from the foot of its walls. More of it has fallen in some places than in others.
  if (Math.abs(x + 36) < 90 && Math.abs(z + 260) < 90) {
    const k = keepDistance(x, z), ledge = 4.5 + 3 * sin(x * 0.11 + 0.5) * cos(z * 0.09);
    h = mix(54, h, mix(smooth(ledge, ledge + 10, k), smooth(0, 27, k), 1 - smooth(8, 20, way)));
  }
  // Within its own yard a house has its own way; between two of them the ground goes from one to the other.
  // The yards come last, whatever the road or the shore has done to the ground; only the road itself stays as it is.
  let sum = 0, weight = 0, most = 0; const yards = padsOf();
  for (let i = 0; i < yards.length; i++) { const p = yards[i]!, dx = x - p.x, dz = z - p.z, far = p.r + SOFT; if (dx > far || dx < -far || dz > far || dz < -far) continue; const w = 1 - smooth(p.r, far, Math.sqrt(dx * dx + dz * dz)); if (w <= 0) continue; const own = w / (1.002 - w); sum += p.y * own; weight += own; most = Math.max(most, w); }
  if (weight > 0) h = mix(h, sum / weight, most * smooth(-0.4, 2.2, way));
  if (x > 180 && z < -120) for (const b of BARROWS) { const d = barrowReach(b, x, z); if (d > 1.3) continue;
    // The mound stops at the walls of the door that leads into it: in there one walks on the level.
    const s = sin(b.turn), c = cos(b.turn), dx = x - b.x - s * (b.long - 2), dz = z - b.z - c * (b.long - 2), beside = Math.max(Math.abs(dx * c - dz * s) - 4.4, Math.abs(dx * s + dz * c) - 5.2);
    h += 2.6 * (1 - smooth(0.3, 1.3, d)) * smooth(0, 2.4, beside); }
  // Last of all the Lark, which has had longer than anybody to make its bed: level at the bottom, and banks that are gentle on one side and steep on the other.
  const b = brookAt(x, z);
  if (b.d < 24) {
    // Where the land beside it lies lower than the water, it has built itself a bank, except in the lake.
    const rim = b.y + 0.3; if (h < rim && b.d < 9 && l > 1.02) h = mix(h, mix(rim, h, smooth(4.8, 9, b.d)), smooth(1.02, 1.16, l));
    const bed = b.y - BROOK_DEEP, cut = h - bed, wide = 2.2 + Math.max(3.4, cut * (1.25 + 0.4 * sin(x * 0.11 + z * 0.05) + 0.2 * sin(z * 0.23 - x * 0.07)));
    if (cut > 0) h = mix(bed, h, smooth(1.7, wide, b.d)); else if (b.d < 7) h = mix(bed, h, smooth(1.7, 7, b.d));
  }
  return h;
}
/** The floor of the quarry. */
const PIT_Y = 7;


/** How much deeper than a man can stand the lake is out in the middle: humps and hollows, and through them the bed the Lark had before there was a lake. */
function deepOf(x: number, z: number): number {
  const old = LAKE.x - 6 + 11 * sin(z * 0.062 + 0.7) + 4 * sin(z * 0.15), d = Math.abs(x - old);
  return 4.6 + 1.7 * sin(x * 0.13 + 1.3) * cos(z * 0.1 - 0.4) + 0.8 * sin((x + z) * 0.21) + 3.6 * (1 - smooth(2, 10.5, d));
}

export const VALE_FIELD = createHeightfield(VALE_BOUNDS, VALE_CELL, rawHeight);
/** The land alone, without the boards that lie over it: what a building stands on. */
export const valeLand = VALE_FIELD.height;
/** What floats or stands on posts takes its height from the water and not from what lies under it: how far over the surface its own zero is. */
const AFLOAT: Readonly<Partial<Record<StructureKind, number>>> = { dock: 0.35, boardwalk: 0.35, stilt_house: -0.55, stilt_hut: -0.55, rowboat: -0.3, boat: -0.3, candle_boats: 0.1 };
/** The height a thing is set on: the land, or the lake for what belongs to it. */
export const standsOn = (s: { readonly kind: StructureKind; readonly x: number; readonly z: number }): number => { const up = AFLOAT[s.kind]; return up !== undefined && lakeAt(s.x, s.z) < 1.5 ? WATER_Y + up : valeLand(s.x, s.z); };
let boards: { x: number; z: number; reach: number; base: number; over(x: number, z: number): number | null }[] | null = null;
/** What carries somebody at a point: the land, or whatever has been laid over it. */
export function valeHeight(x: number, z: number): number {
  const land = valeLand(x, z) + stonesUp(x, z);
  if (!boards) { boards = []; boards = valeDecks().map((d) => ({ ...d, base: standsOn(d) })); }
  for (let i = 0; i < boards.length; i++) { const d = boards[i]!; if (x - d.x > d.reach || d.x - x > d.reach || z - d.z > d.reach || d.z - z > d.reach) continue; const up = d.over(x, z); if (up !== null && d.base + up > land) return d.base + up; }
  return land;
}

/** Further out from the middle than this in lakeAt() the lake reaches nowhere. */
const LAKE_FAR = 1.3;
const pool = { kind: 'lake' as const, level: WATER_Y, depth: 0, flowX: 0, flowZ: 0 };
/** The lake, boards or not. The Lark is no water to swim in: a man can wade it everywhere, and it is over before it slows him down. One object, overwritten by every call. */
function lakeWater(x: number, z: number): WaterAt | null {
  if (Math.abs(x - LAKE.x) > 78 || Math.abs(z - LAKE.z) > 86 || lakeAt(x, z) > LAKE_FAR) return null;
  const bed = valeLand(x, z); if (bed >= WATER_Y) return null;
  pool.depth = WATER_Y - bed; return pool;
}
/** What feet get wet in: under a dock's boards there is water, on them there is none. */
export const valeWater = (x: number, z: number): WaterAt | null => { const w = lakeWater(x, z); return w && valeHeight(x, z) >= WATER_Y ? null : w; };
/** See CollisionWorld.under. */
export const VALE_UNDER: Beneath = { height: (x, z) => valeLand(x, z) + stonesUp(x, z), water: lakeWater };

/** What feet hold on: a little under 48 degrees, which is also where the ground shader lays bare rock. */
export const VALE_CLIMB = 1.1;
/** From here on the ground is a wall (see CollisionWorld.cliffAt). The first gallery of the Candlepit lies in the hill, and the foot of the hill reaches onto the edge of its floor by a square of the land: in there one stands. */
export const valeWall = (x: number, z: number): number => (galleryDistance(x, z) < 0.5 ? Infinity : WALL);
/** How steep it is, as rise over run: 1 is 45 degrees. */
export function valeSlope(x: number, z: number, e = 1.6): number {
  return hypot(valeHeight(x + e, z) - valeHeight(x - e, z), valeHeight(x, z + e) - valeHeight(x, z - e)) / (2 * e);
}
