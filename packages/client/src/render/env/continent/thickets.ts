import { CELL_M, biomeByDice, findCell, holdOn, isHouse, plateOf, realmCell, roll, wornIn, type GrowthLand, type ScatterProp, type Structure } from '@frontier/shared';
import { BIOME_DRESS } from '../kit/biomes/table.ts';
import type { DressKind } from '../kit/biomes/types.ts';
import type { DressProp } from '../kit/biomes/index.ts';

/**
 * Undergrowth where things meet: a bush at the corner of a house, nettles along a wall, a thicket in the gap between a fence and
 * the wood, the wood's own edge. What a country has of bushes it has everywhere (kit/biomes/dressing.ts), dealt out by
 * chance; here it grows where something keeps the scythe off it, as it does. No colliders: one pushes through.
 */
const BUSH: ReadonlySet<DressKind> = new Set<DressKind>(['hazel', 'gorse', 'heatherbush', 'dwarfpine', 'berrybush', 'snowbush', 'sage', 'drybush', 'agave', 'pricklypear', 'laurel', 'bigleaf', 'fernclump', 'thornbush', 'cinderbush', 'blightbush']);
const STONE: ReadonlySet<DressKind> = new Set<DressKind>(['stones', 'mossstones', 'redstones', 'blackstones', 'emberstones', 'icechips']);
const EDGED = /^(low_wall|fence|stone_wall|abbey_wall|ruin_wall|ruin_house|burnt_house|burnt_barn|iron_fence|hedge|rubble|cliff|crib_wall|fold_wall|temple_wall|tomb_wall|frozen_wall)$/;
/** Metres between two tries in the open, and how many plants a cell gets at the most. */
const STEP = 10.6667, MOST = 80;

export function thicketCell(land: GrowthLand, cx: number, cz: number, trees: (cx: number, cz: number) => readonly ScatterProp[]): DressProp[] {
  const out: DressProp[] = [], here = realmCell(cx, cz).structures;
  const all: Structure[] = [], wood: ScatterProp[] = []; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { all.push(...realmCell(cx + i, cz + k).structures); wood.push(...trees(cx + i, cz + k)); }
  if (all.length === 0 && wood.length < 12) return out;
  const plates = all.map(plateOf), x0 = cx * CELL_M, z0 = cz * CELL_M, worn = wornIn(cx, cz), finds = findCell(cx, cz).clearings;
  const bare = (x: number, z: number, r: number): boolean => land.road(x, z) < 1 + r || holdOn(x, z, 4) !== null || land.water(x, z) !== null || worn.some((w) => (w.x - x) ** 2 + (w.z - z) ** 2 < (w.r + r * 0.6) ** 2) || finds.some((f) => (f.x - x) ** 2 + (f.z - z) ** 2 < (f.r + r) ** 2)
    || plates.some((p) => { const dx = x - p.cx, dz = z - p.cz; if (dx * dx + dz * dz > (p.r + r) ** 2) return false; return Math.abs(dx * p.c - dz * p.n) < p.hx + r * 0.45 && Math.abs(dx * p.n + dz * p.c) < p.hz + r * 0.45; }) || wood.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < (t.r + r * 0.4) ** 2);
  const kindAt = (x: number, z: number, d: number, stone: boolean): readonly [DressKind, number, number] | null => { const l = BIOME_DRESS[biomeByDice(land, x, z, 0.4)].filter(([k]) => (stone ? STONE : BUSH).has(k)); if (!l.length) return null; let sum = l.reduce((n, o) => n + o[1], 0) * d; for (const o of l) if ((sum -= o[1]) <= 0) return [o[0], o[2], o[3]]; const o = l[0]!; return [o[0], o[2], o[3]]; };
  const put = (x: number, z: number, n: number, size: number, stone = false): void => {
    if (out.length >= MOST || Math.floor(x / CELL_M) !== cx || Math.floor(z / CELL_M) !== cz) return;
    const ix = Math.round(x * 7), iz = Math.round(z * 7), k = kindAt(x, z, roll(ix, iz, 71 + n), stone); if (!k) return;
    const s = (k[1] + (k[2] - k[1]) * roll(ix, iz, 72 + n)) * size, r = 0.8 * s; if (bare(x, z, r)) return;
    out.push({ kind: k[0], x, z, yaw: roll(ix, iz, 73 + n) * 6.283, s, seed: Math.floor(roll(ix, iz, 74 + n) * 1e9) });
  };
  // Against walls: the scythe does not reach there.
  for (const s of here) {
    const p = plateOf(s), at = (u: number, v: number): [number, number] => [p.cx + u * p.c + v * p.n, p.cz - u * p.n + v * p.c], dice = (n: number): number => roll(Math.round(s.x * 9), Math.round(s.z * 9), n), house = isHouse(s.kind);
    if (house) { for (const [i, [u, v]] of ([[-1, -1], [1, -1], [-1, 0.2], [1, -0.3], [0.2, -1]] as const).entries()) if (dice(80 + i) < 0.66) { const [x, z] = at(u * (p.hx + 0.55), v * (p.hz + 0.55)); put(x, z, i, 0.85); } } else if (EDGED.test(s.kind)) {
      const side = dice(85) < 0.5 ? 1 : -1; if (dice(86) < 0.42) { const [x, z] = at((dice(87) - 0.5) * 1.6 * p.hx, side * (p.hz + 0.6)); put(x, z, 5, 0.72); } if (dice(88) < 0.2) { const [x, z] = at((dice(89) - 0.5) * 1.6 * p.hx, -side * (p.hz + 0.4)); put(x, z, 6, 0.8, true); }
    }
  }
  // In the gaps, and where the wood ends: three to six together, the largest in the middle.
  for (let i = 0; i < CELL_M / STEP; i++) for (let k = 0; k < CELL_M / STEP; k++) {
    const gx = cx * (CELL_M / STEP) + i, gz = cz * (CELL_M / STEP) + k, x = x0 + (i + 0.15 + 0.7 * roll(gx, gz, 90)) * STEP, z = z0 + (k + 0.15 + 0.7 * roll(gx, gz, 91)) * STEP;
    let tree = 40, trunks = 0, thing = 40; for (const t of wood) { const d = Math.hypot(t.x - x, t.z - z); if (d < tree) tree = d; if (d < 13) trunks++; } for (const p of plates) thing = Math.min(thing, Math.hypot(p.cx - x, p.cz - z) - p.r);
    const gap = thing > 1.5 && thing < 15 && tree > 3.4, edge = tree > 2.6 && tree < 8 && trunks > 0 && trunks < 4; if (roll(gx, gz, 92) > (gap ? 0.36 : edge ? 0.2 : 0)) continue;
    // And none of it where whoever walks a way has it between himself and the eye behind him.
    if (land.road(x, z) < 5.5 || worn.some((w) => (w.x - x) ** 2 + (w.z - z) ** 2 < (w.r + 4) ** 2)) continue;
    const n = 3 + Math.floor(roll(gx, gz, 93) * 3.6); put(x, z, 7, 1.12);
    for (let q = 1; q < n; q++) { const a = roll(gx, gz, 94 + q) * 6.283, d = 0.9 + roll(gx, gz, 104 + q) * 1.7; put(x + Math.sin(a) * d, z + Math.cos(a) * d, 7 + q, 0.86, q === 3); }
  }
  return out;
}
