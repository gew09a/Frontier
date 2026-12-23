import { FOOTPRINTS, structureColliders, type HomeScatterKind, type ScatterKind, type ScatterProp } from '../frontier/layout.ts';
import { mulberry32 } from '../rng.ts';
import type { Collider } from '../world.ts';
import { VALE_OPEN, VALE_PLANTED, VALE_STRUCTURES } from './built.ts';
import { valeGround, type ValeGround } from './ground.ts';
import { valeSlope } from './relief.ts';
import { openViews } from './views.ts';
import { AREAS, DEEP, LAKE, QUARRY, VALE_BOUNDS, VALE_ROADS, keepDistance, lakeAt, quarryDistance, townDistance, valeRoadDistance, type AreaId } from './terrain.ts';

/** What grows in Briarvale between the things people have put there (built.ts), and what one bumps into. */
export { HUSBANDS, VALE_STRUCTURES } from './built.ts';

// ── Trees and rocks ─────────────────────────────────────────────────────────────

/** Girth and height at scale 1: exactly what the models are built to. The first row is what grows under the others. */
const BASE: Readonly<Record<HomeScatterKind, { r: number; h: number }>> = {
  tree: { r: 0.55, h: 5.5 }, pine: { r: 0.5, h: 6.5 }, deadtree: { r: 0.45, h: 4 }, boulder: { r: 1.2, h: 2.2 }, obsidian: { r: 0.9, h: 3 },
  oak: { r: 1.3, h: 26 }, beech: { r: 0.9, h: 29 }, fir: { r: 0.8, h: 32 }, snag: { r: 0.75, h: 18 }, birch: { r: 0.45, h: 19 }, willow: { r: 1.1, h: 16 }, webtree: { r: 0.8, h: 28 },
};
const YOUNG: ReadonlySet<ScatterKind> = new Set(['tree', 'pine', 'deadtree', 'boulder']);
type Mix = readonly (readonly [HomeScatterKind, number])[];
/** What grows where, as odds that add up to one. */
const MIXES: Readonly<Record<'web' | 'grave' | 'blight' | 'shore' | 'stone' | 'forest' | 'pine' | 'heath' | 'farm' | 'meadow', Mix>> = {
  forest: [['beech', 0.48], ['oak', 0.30], ['birch', 0.10], ['tree', 0.06], ['boulder', 0.06]], pine: [['fir', 0.72], ['pine', 0.08], ['birch', 0.05], ['snag', 0.04], ['boulder', 0.11]],
  heath: [['boulder', 0.46], ['fir', 0.26], ['birch', 0.18], ['snag', 0.06], ['pine', 0.04]], web: [['webtree', 0.66], ['fir', 0.14], ['snag', 0.16], ['deadtree', 0.04]],
  grave: [['snag', 0.56], ['deadtree', 0.16], ['boulder', 0.28]], blight: [['snag', 0.62], ['deadtree', 0.18], ['boulder', 0.20]], shore: [['willow', 0.5], ['birch', 0.25], ['boulder', 0.25]],
  stone: [['boulder', 1]], farm: [['oak', 0.8], ['birch', 0.2]], meadow: [['oak', 0.3], ['beech', 0.26], ['birch', 0.24], ['tree', 0.04], ['boulder', 0.16]],
};
function countryAt(g: ValeGround, lake: number): keyof typeof MIXES {
  if (g.web > 0.45) return 'web';
  if (g.blight > 0.4) return 'blight';
  if (g.grave > 0.4) return 'grave';
  if (g.stone > 0.3) return 'stone';
  if (lake < 1.45) return 'shore';
  if (g.farm > 0.5) return 'farm';
  const best = Math.max(g.forest, g.pine, g.heath);
  return best < 0.3 ? 'meadow' : best === g.forest ? 'forest' : best === g.pine ? 'pine' : 'heath';
}

/** Round these nothing large grows up to the wall: light has to fall in at a window. */
const HOMELY: ReadonlySet<string> = new Set(['cottage', 'longhouse', 'storehouse', 'barn', 'windmill', 'lodge', 'stables', 'warehouse', 'watch_house', 'harbour_house', 'chapel', 'stilt_house', 'garden', 'burnt_house', 'burnt_barn', 'host_tent', 'host_pavilion', 'host_hall', 'host_beacon', 'host_tower', 'worksite', 'crane', 'obelisk', 'tomb_gate', 'broken_tower', 'round_tower']);
/** 0 in a thicket, 1 in a hall: every sixty paces the wood opens, and closes again. Nothing in a wood is evenly spread but a plantation. */
const hallAt = (x: number, z: number): number => { const a = Math.sin(x * 0.052 + 1.9 * Math.sin(z * 0.031 + 0.4)) * Math.cos(z * 0.049 - 1.6 * Math.sin(x * 0.027 - 1.1)), b = Math.sin(x * 0.021 - z * 0.017 + 2.6); const v = Math.max(0, Math.min(1, (a * 0.72 + b * 0.42 + 0.12) / 0.62)); return v * v * (3 - 2 * v); };
let scattered: ScatterProp[] | null = null;
/** Trees at most. */
const MOST = 3400;
export function valeScatter(): readonly ScatterProp[] {
  if (scattered) return scattered;
  const r = mulberry32(77031), out: ScatterProp[] = [], b = VALE_BOUNDS, CELL = 7;
  const near = new Map<number, ScatterProp[]>(), key = (x: number, z: number) => Math.floor((x + 400) / CELL) * 1000 + Math.floor((z + 400) / CELL);
  // Old trees keep their distance from each other; young ones stand wherever two bodies still pass between.
  const crowded = (x: number, z: number, young: boolean, wide: number) => { for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) if (near.get(key(x + i * CELL, z + k * CELL))?.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < (young || YOUNG.has(o.kind) ? 4.5 : wide) ** 2)) return true; return false; };
  // What somebody planted stood there before the wind had its turn: Dilys Cobb's rows, and the Old Oak, which planted itself.
  for (const [i, p] of VALE_PLANTED.entries()) { const base = BASE[p.kind]; out.push({ kind: p.kind, x: p.x, z: p.z, r: base.r * p.s, h: base.h * p.s, s: p.s, yaw: i * 1.3, seed: 7000 + i }); }
  const solid = VALE_STRUCTURES.map((s) => { const f = FOOTPRINTS[s.kind]; return { x: s.x, z: s.z, r: (f.k === 'circle' ? f.r : f.k === 'none' ? (s.kind === 'field' ? 5.5 : s.kind === 'dock' ? 5 : 2) : Math.hypot(f.hx, f.hz)) * s.s + (HOMELY.has(s.kind) ? 3.6 : 0) }; });
  for (let i = 0; i < 90_000 && out.length < MOST; i++) {
    const x = b.minX + 3 + r() * (b.maxX - b.minX - 6), z = b.minZ + 3 + r() * (b.maxZ - b.minZ - 6), roll = r(), size = r();
    let pick = r();
    const way = valeRoadDistance(x, z), lake = lakeAt(x, z);
    if (way < 2.4 || lake < 1.04 || quarryDistance(x, z) < QUARRY.rim + 4 || keepDistance(x, z) < 2 || townDistance(x, z) < 6) continue;
    const g = valeGround(x, z);
    // Woods stand dense, the moor and the meadows in clumps, fields and graves almost bare. A road through a wood keeps a verge.
    const clump = 0.5 + 0.5 * Math.sin(x * 0.047 + 2.2) * Math.cos(z * 0.043 - 0.7), hall = hallAt(x, z);
    const density = Math.max(0.12 + 0.2 * clump * clump, g.forest, g.pine * 0.95, g.web * 0.92, g.heath * (0.16 + 0.3 * clump * clump)) * (1 - 0.8 * g.farm) * (1 - 0.72 * g.grave) * (1 - 0.6 * g.blight) * (1 - 0.7 * g.stone) * (0.12 + 0.88 * Math.min(1, Math.max(0, way - 3) / 9)) * (1 - 0.88 * hall);
    if (roll > density) continue;
    const mix = MIXES[countryAt(g, lake)];
    let kind = mix[mix.length - 1]![0];
    for (const [k, odds] of mix) { if (pick < odds) { kind = k; break; } pick -= odds; }
    // Young trees carry their leaves where the camera flies. They only grow where nobody fights: on slopes, and along the edge of the world.
    const steep = valeSlope(x, z);
    if ((kind === 'tree' || kind === 'pine') && steep < 0.55 && Math.min(x - b.minX, b.maxX - x, z - b.minZ, b.maxZ - z) > 30) continue;
    if (crowded(x, z, YOUNG.has(kind), 6.2 + 6.4 * hall) || VALE_OPEN.some((c) => Math.hypot(c.x - x, c.z - z) < c.r) || solid.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + BASE[kind].r + 1.2) || steep > (kind === 'boulder' ? 0.75 : 1)) continue;
    const s = YOUNG.has(kind) ? 0.8 + size * 0.5 : 0.92 + size * 0.36, base = BASE[kind];
    const p: ScatterProp = { kind, x, z, r: base.r * s, h: base.h * s, s, yaw: r() * Math.PI * 2, seed: Math.floor(r() * 1e9) };
    out.push(p);
    const cell = near.get(key(x, z)); if (cell) cell.push(p); else near.set(key(x, z), [p]);
  }
  return scattered = openViews(out, VALE_PLANTED.length);
}

/** Too deep to wade: circles inside the lake's outline. Low, so arrows and spells cross the water. */
function deepWater(): Collider[] {
  const out: Collider[] = [];
  for (let x = LAKE.x - LAKE.rx - 8; x <= LAKE.x + LAKE.rx + 8; x += 6) for (let z = LAKE.z - LAKE.rz - 8; z <= LAKE.z + LAKE.rz + 8; z += 6) {
    // A circle stays inside the deep part when its whole rim does.
    for (const r of [7, 5, 3.4]) {
      if (![0, 1, 2, 3, 4, 5, 6, 7].every((k) => lakeAt(x + Math.sin(k * 0.785) * r, z + Math.cos(k * 0.785) * r) < DEEP)) continue;
      out.push({ k: 'circle', x, z, r, h: 0.2, tag: 'deepwater' });
      break;
    }
  }
  return out;
}

let colliders: Collider[] | null = null;
export const valeColliders = (): Collider[] => (colliders ??= [
  ...valeScatter().map((p): Collider => ({ k: 'circle', x: p.x, z: p.z, r: p.r, h: p.h, tag: p.kind })), ...structureColliders(VALE_STRUCTURES), ...deepWater(),
]);

/** Middle of an area, for whoever wants to put something there. */
export const centreOf = (id: AreaId): { x: number; z: number } => ({ x: AREAS[id].x, z: AREAS[id].z });
export const VALE_ROAD_ENDS = VALE_ROADS.map((r) => r.points.at(-1)!);
