import { clamp, swell, swells } from '../../render/env/dungeon/world/dice.ts';
import type { Box3, Solid } from '../../render/env/dungeon/world/field.ts';
import { landHeight, landSlope, landWalk, type Land } from '../../render/env/dungeon/world/land.ts';
import type { FrontPlan, HallPlan } from '../../render/env/dungeon/world/hall.ts';
import { PANES, STONES } from '../../render/env/dungeon/world/gothic.ts';
import { inPoly, landOf, type Way } from './shapes.ts';

/**
 * A trial scene, in no dungeon of the game: a hollow of 150 by 120 metres and 42 high under a hill, a stair down its east side, a bridge that
 * has lost an arch, black water, and a church that grows out of the rock on the far bank. Light comes through one hole.
 */
export const BOX: Box3 = { x0: -84, y0: -10, z0: -106, x1: 84, y1: 50, z1: 68 };
export const WATER = 0;
const OUTLINE = [[70, 58], [40, 60], [14, 48], [-18, 56], [-52, 50], [-72, 30], [-76, 2], [-66, -26], [-44, -48], [-26, -60], [22, -62], [44, -46], [66, -34], [75, -4], [72, 26]] as const;
export const HOLE = { x: -30, z: 2, r: 9 } as const;
const STAIR: Way = { line: [[66, 54, 18.5, 3], [56, 46, 18, 7], [49, 38, 18, 5.5], [58, 26, 15, 3.6], [63, 10, 11, 3.4], [61, -6, 7.5, 3.8], [52, -16, 5.2, 6.5]], falls: 3.2 };
const GALLERY: Way = { line: [[-28, -30, 4.6, 5], [-46, -28, 6, 3.6], [-60, -14, 10, 3.2], [-65, 4, 14, 3.2], [-60, 20, 16, 5]], falls: 3.4 };
const SPIT: Way = { line: [[-58, 44, 2.6, 5], [-44, 34, 0.7, 4], [-34, 26, -1.2, 3]], falls: 0.5 };
export const TERRACE = [[-31, -44], [-33, -24], [-20, -15], [-2, -13], [12, -17], [21, -24], [23, -44], [18, -62], [9.4, -63], [9.4, -97], [-17.4, -97], [-17.4, -63], [-26, -62]] as const;

export const LAND: Land = landOf(-84, -106, 84, 68, 1,
  (x, z) => { const s = inPoly(OUTLINE, x, z), deep = -7 + 4 * swell(x / 21, 0.5, z / 21, 5); return Math.max(deep, 4.5 - s * 0.62 + 3 * (swells(x / 11, 0.5, z / 11, 6) - 0.5)); },
  [STAIR, GALLERY, SPIT],
  [{ shape: TERRACE, y: (_x, z) => (z > -34 ? 4.6 : z > -37 ? 4.6 + ((-34 - z) / 3) * 1.8 : 6.4), falls: 2.4 }]);

const ROOF = (x: number, z: number, s: number): number => { const t = clamp(s / 40), dome = Math.sqrt(1 - (1 - t) ** 2); return 9 + 33 * dome - 9 * swells(x / 24, 0.5, z / 24, 9) + 3; };
const smooth = (a: number, b: number, k: number): number => { const h = clamp(0.5 + (0.5 * (b - a)) / k); return b + (a - b) * h - k * h * (1 - h); };

/** Metres of air: below zero in the hill. */
export const SMOOTH: Solid = (x, y, z) => {
  const s0 = inPoly(OUTLINE, x, z), s = s0 + 5 * (swell(x / 19, y / 26, z / 19, 3) - 0.45), roof = ROOF(x, z, s0);
  // Walls belly out half way up and come together above.
  let d = smooth(s + 2.2 * Math.sin(Math.max(0, y) * 0.16) - Math.max(0, y - 22) * 0.18, (roof - y) * 0.82, 7);
  // The way in, behind the ledge.
  const tx = x - 68, tz = z - 56, tunnel = Math.min(5.2 - Math.hypot((tx * 0.6 - tz * 0.8) * 1, Math.max(0, y - 19.5) * 0.85), 26 - Math.hypot(tx, tz));
  d = Math.max(d, tunnel);
  // The hole, and what it is worn to.
  const hr = HOLE.r + 0.22 * Math.max(0, 40 - y) + 3 * (swell(x / 5, y / 9, z / 5, 14) - 0.5);
  if (y > 26) d = Math.max(d, Math.min(hr - Math.hypot(x - HOLE.x - (y - 40) * 0.3, (z - HOLE.z) * 1.15), y - 26));
  // Room for the church, whose back lies in the rock.
  d = Math.max(d, Math.min(21 - Math.abs(x + 4), z + 60, -38 - z, 37 - y, y - 2), room(x, y, z));
  // Pillars the water has left.
  for (const [px, pz, r] of PILLARS) { const e = Math.hypot(x - px - 0.05 * y, z - pz) - r * (0.8 + 0.0011 * (y - 14) ** 2); if (e < d) d = e; }
  const ground = landHeight(LAND, x, z), lie = (y - ground) / Math.sqrt(1 + Math.min(4, landSlope(LAND, x, z)) ** 2);
  d = Math.min(d, lie);
  return d;
};
/** What the church needs for itself in the rock: its aisles, and higher up its nave. */
const room = (x: number, y: number, z: number): number => Math.min(z + 97, -44 - z, y - 2, Math.max(Math.min(13.1 - Math.abs(x + 4), 18 - y), Math.min(8.6 - Math.abs(x + 4), 35 - y)));
const PILLARS = [[34, 14, 4.2], [-52, -4, 3.4]] as const;
/** Where people walk no stone may stand in the way, whatever the breaking of it did: air from under the ground to well over their heads. */
export const FREE: Solid = (x, y, z) => { const w = landWalk(LAND, x, z); const g = landHeight(LAND, x, z); return Math.max(Math.min(w + 0.3, y - g + 0.5, g + 4.4 - y), room(x, y, z) - 0.2); };

/** The church: where it stands, and its plan. */
export const CHURCH = { x: -4, y: 6.4, z: -42 } as const;
export const FRONT: FrontPlan = { wide: 34, tower: 8, up: [44, -25], body: 24.5, stone: STONES.ash, seed: 11, broken: [0.05, 0.22] };
export const NAVE: HallPlan = { bays: 6, bay: 8, half: 6.6, aisle: 5.6, arcade: 10.6, gallery: 15, spring: 16.4, top: 26.5, stone: STONES.ash, glass: PANES.cold!, low: PANES.warm!, seed: 5, fallen: [{ x: 1.5, z: -28, r: 5.2, walls: 14.5 }] };
