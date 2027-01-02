import { cos, hypot, sin } from '../../exact.ts';
import { CELL_M, type Land } from '../../continent/api.ts';
import { newBiomeMix } from '../../continent/index.ts';
import { FARMED } from '../../continent/fields.ts';
import { biomeByDice, patches, roll, type GrowthLand } from '../../continent/growthCell.ts';
import { findCell } from '../../finds/index.ts';
import type { ScatterProp } from '../../frontier/layout.ts';
import { hashString, mulberry32 } from '../../rng.ts';
import { isHouse, plateOf } from '../../sense/index.ts';
import type { Structure } from '../../frontier/layout.ts';
import { holdOn } from '../../war/index.ts';
import { realmCell, wornIn } from '../cell.ts';
import { BIOME_DRESS, DRESS_WET, type DressKind } from './table.ts';

export interface DressProp { kind: DressKind; x: number; z: number; yaw: number; s: number; seed: number }

/** Small things of one cell of 64 m. The same every time; nothing lies inside a tree or a rock. */
export function dressCell(land: GrowthLand, cx: number, cz: number, props: readonly ScatterProp[], share = 1): DressProp[] {
  const r = mulberry32(hashString(`dress ${cx} ${cz}`)), out: DressProp[] = [], done = new Set<string>(), M = 5;
  // Every country found in the cell deals out its own share, and keeps what falls on its own ground.
  for (let i = 0; i < M; i++) for (let k = 0; k < M; k++) done.add(biomeByDice(land, (cx + (i + 0.5) / M) * CELL_M, (cz + (k + 0.5) / M) * CELL_M, (i * 3 + k * 7) % 5 / 5));
  for (const biome of [...done].sort() as (keyof typeof BIOME_DRESS)[]) BIOME_DRESS[biome].forEach(([kind, per, lo, hi, patch], j) => {
    const n = Math.floor(per * share + r());
    for (let q = 0; q < n; q++) {
      const s = lo + (hi - lo) * r() ** 1.4, yaw = r() * Math.PI * 2, seed = Math.floor(r() * 1e9);
      // A few tries for a spot in one of its own patches.
      for (let t = 0; t < 5; t++) {
        const x = (cx + r()) * CELL_M, z = (cz + r()) * CELL_M, dice = r();
        if (patch > 0 && patches(x, z, 11 + j * 2.3, 40 + j) < 0.3 + patch * 0.34 && t < 4) continue;
        if (biomeByDice(land, x, z, dice) !== biome) break;
        const w = land.water(x, z), depth = w ? w.depth : 0, wet = DRESS_WET[kind];
        if (w?.kind === 'lava' || depth < (wet?.[0] ?? 0) || depth > (wet?.[1] ?? 0.05) || land.road(x, z) < 1) break;
        if (props.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + 0.35 * s) ** 2)) continue;
        out.push({ kind, x, z, yaw, s, seed });
        break;
      }
    }
  });
  return out;
}

/**
 * Undergrowth where things meet: a bush at the corner of a house, nettles along a wall, a thicket in the gap between a fence and
 * the wood, the wood's own edge. What a country has of bushes it has everywhere (dressCell), dealt out by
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
    let tree = 40, trunks = 0, thing = 40; for (const t of wood) { const d = hypot(t.x - x, t.z - z); if (d < tree) tree = d; if (d < 13) trunks++; } for (const p of plates) thing = Math.min(thing, hypot(p.cx - x, p.cz - z) - p.r);
    const gap = thing > 1.5 && thing < 15 && tree > 3.4, edge = tree > 2.6 && tree < 8 && trunks > 0 && trunks < 4; if (roll(gx, gz, 92) > (gap ? 0.36 : edge ? 0.2 : 0)) continue;
    // And none of it where whoever walks a way has it between himself and the eye behind him.
    if (land.road(x, z) < 5.5 || worn.some((w) => (w.x - x) ** 2 + (w.z - z) ** 2 < (w.r + 4) ** 2)) continue;
    const n = 3 + Math.floor(roll(gx, gz, 93) * 3.6); put(x, z, 7, 1.12);
    for (let q = 1; q < n; q++) { const a = roll(gx, gz, 94 + q) * 6.283, d = 0.9 + roll(gx, gz, 104 + q) * 1.7; put(x + sin(a) * d, z + cos(a) * d, 7 + q, 0.86, q === 3); }
  }
  return out;
}

// ── Hedges ──
const farmed = newBiomeMix();
export const isFarmed = (land: Pick<Land, 'biomes'>, x: number, z: number): boolean => { land.biomes(x, z, farmed); return FARMED.has(farmed.a) && farmed.wa > 0.55; };
/** Metres between two bushes, and how far off the line one may stand. */
const BUSH_STEP = 1.9, OFF = 0.85;
const HEDGE = ['hazel', 'hazel', 'thornbush', 'berrybush'] as const;

/** The hedges round the fields of one cell, bush by bush, with a gap now and then where a gate once was. No colliders: one pushes through, as everybody does. */
export function hedgeCell(land: Pick<Land, 'biomes' | 'road' | 'water' | 'height' | 'field'>, cx: number, cz: number): DressProp[] {
  const out: DressProp[] = [], { field } = land, n = Math.floor(CELL_M / BUSH_STEP);
  if (!field) return out;
  const x0 = Math.ceil((cx * CELL_M) / BUSH_STEP), z0 = Math.ceil((cz * CELL_M) / BUSH_STEP);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const ix = x0 + i, iz = z0 + j, x = (ix + (roll(ix, iz, 61) - 0.5) * 0.5) * BUSH_STEP, z = (iz + (roll(ix, iz, 62) - 0.5) * 0.5) * BUSH_STEP;
    if (Math.floor(x / CELL_M) !== cx || Math.floor(z / CELL_M) !== cz) continue;
    const f = field(x, z);
    if (!f || f.edge > OFF || roll(Math.floor(x / 9), Math.floor(z / 9), 63) < 0.1 || !isFarmed(land, x, z) || land.road(x, z) < 2.4 || land.water(x, z)) continue;
    out.push({ kind: HEDGE[Math.floor(roll(ix, iz, 64) * HEDGE.length)]!, x, z, yaw: roll(ix, iz, 65) * 6.283, s: 0.8 + 0.5 * roll(ix, iz, 66), seed: Math.floor(roll(ix, iz, 67) * 1e9) });
  }
  return out;
}
