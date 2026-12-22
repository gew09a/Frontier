import { createHeightfield } from '../heightfield.ts';
import { AREAS, BARROWS, QUARRY, VALE_BOUNDS, VALE_CELL, WATER_Y, barrowReach, keepDistance, lakeAt, onRamp, quarryDistance, smooth, townDistance, valeRoadDistance, valeRoadLevel } from './terrain.ts';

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
  [-36, -260, 52, 2, 0.8], [-36, -200, 38, 4, 0.7], [-110, -260, 36, 6, 0.9], [20, -290, 46, 6, 0.9],
];
const FLAT = new Float64Array(PINS.flat());
/** Out: [height, rough, crag] at a point. One buffer, overwritten by every call. */
const lie = new Float64Array(3);
function pinned(px0: number, pz0: number): Float64Array {
  // Asked a little way off, a different way everywhere: or one would see a round hill about every pin.
  const x = px0 + 15 * Math.sin(pz0 * 0.041 + 0.7) + 9 * Math.sin(px0 * 0.052 + pz0 * 0.027 + 2.2) + 4 * Math.sin(pz0 * 0.119 - 0.4), z = pz0 + 15 * Math.sin(px0 * 0.037 - 1.1) + 9 * Math.cos(pz0 * 0.047 - px0 * 0.033 + 0.5) + 4 * Math.cos(px0 * 0.113 + 1.8);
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
  [AREAS.northwatch.x, AREAS.northwatch.z, 20, 12, 24], [-152, 186, 34, 30, 5], [120, 191, 14, 14, 13.4], [170, 72, 20, 14, 1.9],
  [98, -172, 31, 20, 32], [106, -195, 9, 8, 35], [228, -178, 38, 28, 37], [-176, 58, 9, 10, 17], [-181, -56, 8, 8, 17.6], [296, 140, 15, 14, 16.2], [-36, 22, 6, 8, 12], [26, -28, 6, 8, 12], [196, -152, 9, 10, 35.4], [-222, -168, 19, 10, 10],
];
/** How much further than its least a site reaches in one direction: up to half as far again, and no two alike. */
const sprawl = (angle: number, seed: number): number => 1.22 + 0.13 * Math.sin(angle * 2 + seed * 1.9) + 0.09 * Math.sin(angle * 3 - seed * 2.7);

const hills = (x: number, z: number): number =>
  Math.sin(x * 0.046 + 0.8) * Math.cos(z * 0.051 + 0.4) * 0.62 + Math.sin(x * 0.083 - z * 0.061 + 1.9) * 0.3 + Math.sin(x * 0.021 + z * 0.034) * 0.45 + Math.sin(x * 0.14 + 0.7) * Math.sin(z * 0.13 - 1.2) * 0.12;
/** 0..1 in patches of thirty metres or so: where a scarp stands, and where it has come down and can be walked. */
const broken = (x: number, z: number): number => 0.5 + 0.5 * Math.sin(x * 0.061 + 1.7 * Math.sin(z * 0.037) + 0.6) * Math.cos(z * 0.057 + 1.3 * Math.sin(x * 0.029) - 0.9);

/** Height of one storey. */
const STOREY = 7.5;
/** Rises in steps: a tread one can stand on, and a riser one cannot climb. */
function stepped(h: number, storey = STOREY): number {
  const k = h / storey, floor = Math.floor(k), f = k - floor;
  return (floor + 0.16 * f + 0.84 * smooth(0.60, 0.80, f)) * storey;
}

function rawHeight(x: number, z: number): number {
  const pin = pinned(x, z), crag = pin[2]!;
  let h = pin[0]! + hills(x, z) * pin[1]!;
  const cliffs = Math.min(1, crag * 1.25) * smooth(0.22, 0.5, broken(x, z));
  if (cliffs > 0.01) h = mix(h, stepped(h + 0.8 * Math.sin(x * 0.19) * Math.sin(z * 0.17)), cliffs);
  // Hollows, not ponds: only the lake lies below the water line.
  if (h < 2.2) h = 1.2 + Math.exp(h - 2.2);

  for (let i = 0; i < SITES.length; i++) {
    const s = SITES[i]!, dx = x - s[0], dz = z - s[1], least = s[2], soft = s[3], far = least * 1.45 + soft, d2 = dx * dx + dz * dz;
    if (d2 > far * far) continue;
    const r = least * sprawl(Math.atan2(dx, dz), i + 1);
    h = mix(s[4], h, smooth(r, r + soft, Math.sqrt(d2)));
  }
  if (Math.abs(x) < 95 && Math.abs(z - 120) < 95) h = mix(8, h, smooth(6, 26, townDistance(x, z)));

  // The land rises all around: the vale is a vale. The east road leaves through a gap.
  const way = valeRoadDistance(x, z), edge = Math.min(x - VALE_BOUNDS.minX, VALE_BOUNDS.maxX - x, z - VALE_BOUNDS.minZ, VALE_BOUNDS.maxZ - z);
  if (edge < 46) h += 17 * (1 - smooth(4, 46, edge)) * smooth(4, 26, way);

  // The lake: a flat shore first, then down into it. The bluffs begin a few paces from the water, and stand in ledges one above the other.
  const l = lakeAt(x, z);
  if (l < 1.75) {
    // The foot of the bluffs runs in and out: spurs that reach for the water, and gullies between them.
    const tall = smooth(9, 18, h), foot = 1.12 + tall * (0.07 + 0.15 * Math.sin(x * 0.10 + 0.9) * Math.cos(z * 0.085 - 0.4) + 0.08 * Math.sin((x - z) * 0.19 + 1.6));
    h = mix(WATER_Y + 0.55, h, smooth(foot - 0.04, foot + 0.38 - 0.13 * tall, l));
  }
  if (l > 1.1 && l < 2) {
    const ledges = smooth(3, 8, h) * (1 - smooth(1.6, 2, l)) * (0.35 + 0.65 * smooth(0.15, 0.4, broken(x + 40, z - 70))) * smooth(6, 20, way);
    if (ledges > 0.01) h = mix(h, stepped(h + 1.5 * Math.sin(x * 0.09 + 1.2) + 1.1 * Math.sin(z * 0.12 + x * 0.05), 5.5) - 0.4, ledges);
  }
  if (l < 1.08) h = mix(WATER_Y - 3.2, WATER_Y + 0.55, smooth(0.42, 1.08, l));

  // Roads are cut into the hillside and banked up over hollows.
  const level = valeRoadLevel(x, z);
  if (level !== null && way < 15) h = mix(level, h, smooth(1.2, 15, way)) - 0.18 * (1 - smooth(-1, 2.5, way));

  // The quarry: a rim of spoil, a sharp edge, a floor; the ramp cuts through all of it.
  if (Math.abs(x - QUARRY.x) < 75 && Math.abs(z - QUARRY.z) < 95) {
    const q = quarryDistance(x, z);
    if (q < 32) {
      const top = mix(17.4 + 1.1 * Math.sin(x * 0.13 + z * 0.07), h, smooth(QUARRY.rim, 32, q)), cut = mix(PIT_Y, top, smooth(0, 5, q)), ramp = mix(PIT_Y, h, smooth(-16, 27, q));
      h = mix(cut, ramp, onRamp(x, z));
    }
  }
  // The castle's crag: broken off all around, a few paces from the foot of its walls. More of it has fallen in some places than in others.
  if (Math.abs(x + 36) < 80 && Math.abs(z + 260) < 80) {
    const k = keepDistance(x, z), ledge = 4.5 + 3 * Math.sin(x * 0.11 + 0.5) * Math.cos(z * 0.09);
    h = mix(48, h, mix(smooth(ledge, ledge + 10, k), smooth(0, 27, k), 1 - smooth(8, 20, way)));
  }
  if (x > 180 && z < -120) for (const b of BARROWS) { const d = barrowReach(b, x, z); if (d < 1.3) h += 2.6 * (1 - smooth(0.3, 1.3, d)); }
  return h;
}
/** The floor of the quarry. */
const PIT_Y = 7;


export const VALE_FIELD = createHeightfield(VALE_BOUNDS, VALE_CELL, rawHeight);
export const valeHeight = VALE_FIELD.height;

/** What feet hold on: a little under 48 degrees, which is also where the ground shader lays bare rock. */
export const VALE_CLIMB = 1.1;
/** How steep it is, as rise over run: 1 is 45 degrees. */
export function valeSlope(x: number, z: number, e = 1.6): number {
  return Math.hypot(valeHeight(x + e, z) - valeHeight(x - e, z), valeHeight(x, z + e) - valeHeight(x, z - e)) / (2 * e);
}
