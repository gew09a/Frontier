import { cos, sin } from '../../exact.ts';
import { CELL_M, type BiomeId, type Land } from '../../continent/api.ts';
import { roll } from '../../continent/growthCell.ts';
import { findCell } from '../../finds/index.ts';
import type { ScatterProp } from '../../frontier/layout.ts';
import { plateOf } from '../../sense/index.ts';
import { holdOn } from '../../war/index.ts';
import { realmCell, wornIn } from '../cell.ts';
import type { DressProp } from './cells.ts';
import type { DressKind } from './table.ts';

type Ground = Pick<Land, 'biome' | 'road' | 'water'>;
type TreesOf = (cx: number, cz: number) => readonly ScatterProp[];
const DRY: ReadonlySet<BiomeId> = new Set<BiomeId>(['downs', 'steppe', 'scrub', 'savanna', 'dunes', 'mesa', 'badlands', 'beach', 'heath']), PALE: ReadonlySet<BiomeId> = new Set<BiomeId>(['taiga', 'tundra', 'glacier', 'scree', 'snowpeak', 'saltflat', 'ashland', 'blight']), BLUE: ReadonlySet<BiomeId> = new Set<BiomeId>(['gloam', 'stormrock', 'rift']), FIRS: ReadonlySet<BiomeId> = new Set<BiomeId>(['conifer', 'taiga', 'alpine', 'heath', 'tundra', 'seacliff']), DEAD: ReadonlySet<BiomeId> = new Set<BiomeId>(['gloam', 'blight', 'ashland', 'lavafield', 'rift', 'badlands']), BARREN: ReadonlySet<BiomeId> = new Set<BiomeId>(['lavafield', 'glacier', 'saltflat', 'snowpeak']);
/** Ground by what grows on it, and which of the four kinds of long grass stands there; and which young tree. */
export const GROUND_KINDS = { DRY, DEAD, BARREN } as const;
export const straw = (b: BiomeId): number => (BLUE.has(b) ? 3 : PALE.has(b) ? 2 : DRY.has(b) ? 1 : 0), young = (b: BiomeId, dice: number): number => (DEAD.has(b) ? 3 : FIRS.has(b) ? 2 : dice < 0.22 ? 1 : 0);

/** Small deterministic value noise, as the page has it (render/env/noise.ts takes it from here). */
const hash = (x: number, y: number): number => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise2(x: number, y: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// ── Where a wood ends ──
const BUSHES: Readonly<Partial<Record<BiomeId, readonly DressKind[]>>> = { jungle: ['bigleaf', 'laurel', 'fernclump', 'thicket'], mangrove: ['bigleaf', 'fernclump'], oasis: ['laurel', 'bigleaf'], gloam: ['thornbush'], blight: ['blightbush', 'thornbush'], conifer: ['thicket', 'berrybush', 'dwarfpine', 'fernclump'], alpine: ['dwarfpine', 'berrybush'], heath: ['gorse', 'heatherbush'], seacliff: ['gorse', 'dwarfpine'], taiga: ['snowbush', 'berrybush'], tundra: ['berrybush'], savanna: ['drybush'], steppe: ['drybush'], scrub: ['sage', 'drybush'], mesa: ['sage', 'drybush'], badlands: ['thornbush'], ashland: ['cinderbush'], stormrock: ['dwarfpine', 'thornbush'], rift: ['thornbush'] }, MILD_BUSH: readonly DressKind[] = ['thicket', 'hazel', 'thicket', 'fernclump', 'thicket'];
/** How high the taller ones of them are at their own size, and how far those keep off ways. */
export const BUSH_HIGH: Readonly<Partial<Record<DressKind, number>>> = { thicket: 1.95, hazel: 1.86, sapling: 1.9, laurel: 2, bigleaf: 1.5, dwarfpine: 1.5, snowbush: 1.55, gorse: 1.45, thornbush: 1.25, blightbush: 1.35, cinderbush: 1.1, drybush: 1.3 }, BUSH_CLEAR_M = 4;
const EDGE = 14, FEET_MOST = 26, EDGE_MOST = 84;
/** Lives in thickets and not evenly: where one bush stands there are six, and then for a while there is none and one sees in under the crowns. */
const thicket = (x: number, z: number): number => { const v = noise2(x * 0.062 + 7.3, z * 0.062 - 2.1) * 0.72 + noise2(x * 0.17, z * 0.17 + 5.7) * 0.28; return Math.max(0, Math.min(1, (v - 0.31) / 0.12)); };
/**
 * From the trunks out into the open: ferns and fallen boughs under the last crowns, a dark thicket of bushes and young trees where the light comes in, long
 * grass before it, and single ones of everything ahead of the rest. And no trunk comes straight out of a lawn: whatever cannot be mown stands round its foot.
 */
export function edgeCell(land: Ground, cx: number, cz: number, trees: TreesOf): DressProp[] {
  const out: DressProp[] = [], x0 = cx * CELL_M, z0 = cz * CELL_M, step = CELL_M / EDGE, wood: ScatterProp[] = []; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const t of trees(cx + i, cz + k)) if (t.h > 4 && t.r < t.h * 0.3 && t.x > x0 - 18 && t.x < x0 + CELL_M + 18 && t.z > z0 - 18 && t.z < z0 + CELL_M + 18) wood.push(t);
  if (!wood.length) return out;
  const near = realmCell(cx, cz).structures.map(plateOf), finds = findCell(cx, cz).clearings;
  /** Nobody wants to look at his own back through leaves: what is taller than a man's chest keeps this far from every way and every track. */
  const worn = wornIn(cx, cz), LOW = 1.15, tall = (kind: DressKind, s: number): number => (BUSH_HIGH[kind] ?? 0) * s, clear = (x: number, z: number, r: number): boolean => land.road(x, z) > BUSH_CLEAR_M + r && !worn.some((w) => (w.x - x) ** 2 + (w.z - z) ** 2 < (w.r + BUSH_CLEAR_M + r) ** 2);
  const shut = (x: number, z: number): boolean => land.road(x, z) < 1.6 || land.water(x, z) !== null || holdOn(x, z, 6) !== null || finds.some((f) => (f.x - x) ** 2 + (f.z - z) ** 2 < (f.r + 1) ** 2) || near.some((p) => (p.cx - x) ** 2 + (p.cz - z) ** 2 < (p.r + 1.2) ** 2);
  /** How far in among them a place lies, and how far it is to the next trunk. */
  const among = (x: number, z: number): readonly [w: number, next: number] => { let w = 0, next = 99; for (const t of wood) { const dx = t.x - x, dz = t.z - z, d2 = dx * dx + dz * dz; if (d2 > 324) continue; const d = Math.sqrt(d2), r = Math.min(18, 9 + t.h * 0.34); if (d - t.r < next) next = d - t.r; if (d < r) w += (1 - (d / r) ** 2) ** 2 * 0.8; } return [w, next]; };
  const lay = (kind: DressKind, x: number, z: number, yaw: number, s: number, seed: number): void => { const h = tall(kind, s); if (h > LOW && !clear(x, z, h * 0.8)) { if (kind === 'sapling') return; out.push({ kind, x, z, yaw, s: s * (LOW / h) * 0.9, seed }); return; } out.push({ kind, x, z, yaw, s, seed }); }, grass = (b: BiomeId, ripe: boolean, any: number): number => (ripe && straw(b) === 0 ? 1 : straw(b)) + (any % 2) * 4;
  // ── Round every trunk ──
  for (const t of wood) {
    if (t.h < 6 || Math.floor(t.x / CELL_M) !== cx || Math.floor(t.z / CELL_M) !== cz) continue; const b = land.biome(t.x, t.z); if (BARREN.has(b) || b === 'beach' || b === 'dunes') continue;
    const dice = (c: number): number => roll(t.seed & 0xffff, (t.seed >>> 16) & 0xffff, 620 + c), deep = among(t.x, t.z)[0]; if (deep > 2.4 && dice(0) > 0.3) continue;
    const bushes = BUSHES[b] ?? MILD_BUSH, n = (t.h > 14 ? 3 : 1) + Math.floor(dice(1) * 2.4), way = dice(2) * 6.283;
    for (let k = 0; k < n && out.length < FEET_MOST; k++) { const a = way + k * 1.25 + dice(3 + k) * 0.7, d = t.r + 0.4 + dice(10 + k) * 1.3, x = t.x + sin(a) * d, z = t.z + cos(a) * d, what = dice(20 + k), any = Math.floor(dice(30 + k) * 1e6); if (Math.floor(x / CELL_M) !== cx || Math.floor(z / CELL_M) !== cz || shut(x, z)) continue; if (what < 0.42) lay('tussock', x, z, a, 0.8 + 0.6 * dice(40 + k), grass(b, false, any)); else if (what < 0.72 && !DRY.has(b) && !PALE.has(b)) lay('fernclump', x, z, a, 0.8 + 0.55 * dice(40 + k), any); else lay(bushes[any % bushes.length]!, x, z, a, 0.6 + 0.5 * dice(40 + k), any); }
  }
  if (wood.length < 4) return out;
  // Not row by row: where there is more than may be, it is thinner everywhere and not missing on one side.
  for (let k = 0; k < EDGE * EDGE; k++) {
    if (out.length >= EDGE_MOST) return out;
    const at = (k * 97) % (EDGE * EDGE), i = at % EDGE, j = Math.floor(at / EDGE);
    const gx = cx * EDGE + i, gz = cz * EDGE + j, dice = (c: number): number => roll(gx, gz, 580 + c), x = x0 + (i + dice(0)) * step, z = z0 + (j + dice(1)) * step, thick = thicket(x, z); if (dice(2) > 0.12 + 0.86 * thick) continue;
    const [w, next] = among(x, z); if (w < 0.02 || next < 0.9) continue;
    const rim = w < 1.15; if (!rim && dice(9) > (w > 2 ? 0.16 : 0.42)) continue;
    if (shut(x, z)) continue;
    const b = land.biome(x, z); if (BARREN.has(b) || b === 'beach' || b === 'dunes') continue;
    const d = dice(3), yaw = dice(4) * 6.283, any = Math.floor(dice(6) * 1e6), bushes = BUSHES[b] ?? MILD_BUSH, bush = bushes[any % bushes.length]!, sprout = (s: number): void => { lay('sapling', x, z, yaw, s, young(b, dice(7)) + (any % 2) * 4); };
    // It rises from the meadow inwards: a hem of long grass, a mantle of bushes that closes the view under the crowns, young trees looking out over it.
    if (w < 0.11) { if (d < 0.72) lay('tussock', x, z, yaw, 1.0 + 0.65 * dice(5), grass(b, dice(8) < 0.6, any)); else lay(bush, x, z, yaw, 0.75 + 0.45 * dice(5), any); }
    else if (rim) { const high = Math.min(1, (w - 0.11) / 0.4); if (d < 0.74) lay(bush, x, z, yaw, 1.0 + 0.45 * high + 0.45 * dice(5) * thick, any); else if (d < 0.92) sprout(0.85 + 0.35 * dice(5)); else if (d < 0.96) lay('tussock', x, z, yaw, 1 + 0.5 * dice(5), grass(b, true, any)); else lay('deadbough', x, z, yaw, 0.7 + 0.4 * dice(5), any); }
    else if (d < 0.34) lay('deadbough', x, z, yaw, 0.7 + 0.45 * dice(5), any); else if (d < 0.8) lay(b === 'jungle' || b === 'oldgrowth' || b === 'broadleaf' || b === 'conifer' ? 'fernclump' : 'twigs', x, z, yaw, 0.8 + 0.5 * dice(5), any); else sprout(0.6 + 0.4 * dice(5));
  }
  return out;
}
