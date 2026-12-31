import { CELL_M, regionAt, roll, type BiomeId, type Land, type RiverLine, type RoadLine } from '@frontier/shared';
import type { DressKind, DressProp, WarmKind } from '../kit/biomes/index.ts';
import { flowOf, type Flow } from './flows.ts';

/**
 * What lies along the banks of whatever runs, stone by stone, and in the first place exactly where the ground comes up through its surface: that is
 * where one would otherwise see a line. No colliders, and nothing higher than a knee where people walk.
 */
type Ground = Pick<Land, 'height' | 'road' | 'rivers' | 'biome'>;
const known = new WeakMap<readonly RiverLine[], { flows: Flow[]; cells: Map<number, number[]> }>();
const keyOf = (cx: number, cz: number): number => (cx + 128) * 256 + cz + 128;
/** Which rows of which stream reach into which cell. Worked out once for a land. */
function rowsBy(land: Ground): { flows: Flow[]; cells: Map<number, number[]> } {
  let k = known.get(land.rivers); if (k) return k;
  const flows = land.rivers.filter((r) => r.points.length > 1).map(flowOf), cells = new Map<number, number[]>();
  flows.forEach((f, q) => { for (let i = 0; i < f.n; i++) { const far = Math.max(f.left[i]!, f.right[i]!, f.half[i]!) + 22, seen = new Set<number>(); for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const key = keyOf(Math.floor((f.x[i]! + a * far) / CELL_M), Math.floor((f.z[i]! + b * far) / CELL_M)); if (seen.has(key)) continue; seen.add(key); const l = cells.get(key); if (l) l.push(q * 65536 + i); else cells.set(key, [q * 65536 + i]); } } });
  known.set(land.rivers, (k = { flows, cells }));
  return k;
}
/** From the middle outwards: where does the ground come up through the surface? Null: not within `most` metres. */
function shore(land: Ground, x: number, z: number, ox: number, oz: number, level: number, from: number, most: number): number | null {
  for (let d = from; d <= most; d += 0.7) if (land.height(x + ox * d, z + oz * d) > level - 0.12) return d;
  return null;
}

/** Stones as each country has them; the first are for the water's edge, the second for under trees and beside bogs. */
const DARK: ReadonlySet<BiomeId> = new Set<BiomeId>(['gloam', 'blight', 'ashland', 'lavafield', 'stormrock', 'rift']), RED: ReadonlySet<BiomeId> = new Set<BiomeId>(['mesa', 'badlands', 'dunes', 'oasis', 'savanna', 'scrub']), GREEN: ReadonlySet<BiomeId> = new Set<BiomeId>(['broadleaf', 'oldgrowth', 'marsh', 'mangrove', 'jungle', 'conifer', 'meadow']);
/** Countries whose rock is red wherever it shows, whatever grows on it. */
const redLand = (x: number, z: number): boolean => { const r = regionAt(x, z); return r === 'wyrmspine' || r === 'sunscar'; };
const stoneOf = (b: BiomeId, dice: number, red = false): DressKind => (DARK.has(b) ? 'blackstones' : RED.has(b) || red ? 'redstones' : b === 'glacier' ? (dice < 0.5 ? 'icechips' : 'stones') : GREEN.has(b) && dice < 0.22 ? 'mossstones' : 'stones');

export function bankCell(land: Ground, cx: number, cz: number): DressProp[] {
  const out: DressProp[] = [], { flows, cells } = rowsBy(land), rows = cells.get(keyOf(cx, cz));
  if (!rows) return out;
  const here = (x: number, z: number): boolean => Math.floor(x / CELL_M) === cx && Math.floor(z / CELL_M) === cz;
  for (const code of rows) {
    const q = code >> 16, i = code & 65535, f = flows[q]!, w = f.half[i]!, dice = (n: number): number => roll(q * 613 + i, 7 + q, n);
    /** `m` metres along from the row, `d` outwards from the middle to the side `s`. Lies along the stream and leans away from it, give or take `loose`. */
    const put: Put = (kind, s, m, d, size, n, loose = 0.35) => {
      const x = f.x[i]! + f.dx[i]! * m - f.dz[i]! * s * d, z = f.z[i]! + f.dz[i]! * m + f.dx[i]! * s * d;
      if (here(x, z) && land.road(x, z) > 1.5) out.push({ kind, x, z, yaw: Math.atan2(-f.dz[i]!, f.dx[i]!) + (s > 0 ? 0 : Math.PI) + (dice(n) - 0.5) * 2 * loose, s: size, seed: Math.floor(dice(n + 1) * 1e9) });
    };
    for (const s of [-1, 1]) {
      const d = shore(land, f.x[i]!, f.z[i]!, -f.dz[i]! * s, f.dx[i]! * s, f.level[i]!, w * 0.35, w + 7); if (d === null) continue;
      (f.line.kind === 'lava' ? besideLava : besideWater)(land, f, i, s, d, dice, s > 0 ? 40 : 10, put);
    }
    if (i > 0 || (f.line.head !== 'spring' && f.line.head !== 'glacier' && f.line.kind !== 'lava')) continue;
    // Where it comes out of the ground there is a rampart: of what lava has thrown up, or of the rocks a spring has washed bare. Open to the side it leaves by.
    const lava = f.line.kind === 'lava', rocks = lava ? null : stoneOf(land.biome(f.x[0]!, f.z[0]!), 0.2, redLand(f.x[0]!, f.z[0]!));
    for (let k = 0; k < 16; k++) {
      const a = ((k + dice(60 + k)) / 16 - 0.5) * 4.4 + Math.PI, ox = Math.cos(a) * f.dx[0]! - Math.sin(a) * f.dz[0]!, oz = Math.cos(a) * f.dz[0]! + Math.sin(a) * f.dx[0]!, d = shore(land, f.x[0]!, f.z[0]!, ox, oz, f.level[0]!, lava ? 1.5 : 0.5, w + 9); if (d === null) continue;
      for (const [o, kind, size] of [[lava ? 0.2 : -0.2, rocks ?? 'crustplates', lava ? 1.35 : 1.7], [lava ? 1.7 : 1.2, rocks ?? (k % 3 ? 'crustplates' : 'levee'), lava ? 1.5 : 2.2]] as const) {
        const x = f.x[0]! + ox * (d + o), z = f.z[0]! + oz * (d + o); if (!here(x, z) || (!lava && dice(140 + k) < 0.3)) continue;
        out.push({ kind, x, z, yaw: lava ? Math.atan2(ox, oz) + (dice(80 + k) - 0.5) * 0.6 : dice(80 + k) * 6.283, s: size * (0.75 + 0.6 * dice(100 + k)), seed: Math.floor(dice(120 + k) * 1e9) });
      }
    }
  }
  return out;
}
type Put = (kind: DressKind, s: number, m: number, d: number, size: number, n: number, loose?: number) => void;
type Side = (land: Ground, f: Flow, i: number, s: number, /** Metres from the middle to where the ground comes up. */ d: number, dice: (n: number) => number, t: number, put: Put) => void;

const besideLava: Side = (_land, f, i, s, d, dice, t, put) => {
  // Down a face of rock nothing holds on beside it: its own crust is its bank there.
  if (f.fall[i]! > 0.8) return;
  // At the brink itself plate leans on plate, and now and then a gap where one can look in.
  for (const k of [0, 1]) if (dice(t + k) < 0.86) put(f.fall[i]! > 0.45 ? 'levee' : 'crustplates', s, k * 2 - 1 + dice(t + 2 + k) * 0.8, d + 0.15 + dice(t + 4 + k) * 0.7, 0.75 + 0.75 * dice(t + 6 + k) ** 2, t + 8 + k * 2);
  if (dice(t + 12) < 0.34) put('levee', s, dice(t + 13) * 4 - 2, d + 1 + dice(t + 14) * 2.2, 0.55 + 0.7 * dice(t + 15), t + 16, 1);
  if (dice(t + 18) < 0.4) put('crustplates', s, dice(t + 19) * 4 - 2, d + 2.2 + dice(t + 20) * 3.5, 0.5 + 0.6 * dice(t + 21), t + 22, 0.9);
  // Further out what came over once: folds of it gone cold, and loose clinker.
  if (dice(t + 24) < 0.2 && f.fall[i]! < 0.3) put('ropes', s, dice(t + 25) * 4 - 2, d + 4 + dice(t + 26) * 9, 0.9 + 1.1 * dice(t + 27), t + 28, 0.8);
  if (dice(t + 30) < 0.3) put('blackstones', s, dice(t + 31) * 4 - 2, d + 3 + dice(t + 32) * 14, 0.6 + 1.1 * dice(t + 33), t + 34, 3.1);
};
const besideWater: Side = (land, f, i, s, d, dice, t, put) => {
  // On a face of rock no stone lies in the water, and hardly one beside it.
  if (f.fall[i]! > 0.75) { if (dice(t) < 0.3) put(stoneOf(land.biome(f.x[i]!, f.z[i]!), dice(t + 1), redLand(f.x[i]!, f.z[i]!)), s, 0, d + 0.9 + dice(t + 2), 0.5 + 0.5 * dice(t + 3), t + 4, 3.1); return; }
  const biome = land.biome(f.x[i]!, f.z[i]!), kind = stoneOf(biome, dice(t), redLand(f.x[i]!, f.z[i]!)), quick = Math.min(1, f.fall[i]! / 0.25);
  // They lie in companies, as the water has sorted them, and nowhere evenly.
  const here = 0.5 + 0.5 * Math.sin(f.at[i]! * 0.043 + s * 1.9 + f.at[i]! * 0.0117), much = Math.max(quick, here * here);
  for (const k of [0, 1]) if (dice(t + 1 + k) < 0.12 + 0.66 * much) put(kind, s, k * 2 - 1.4 + dice(t + 3 + k) * 1.6, d - 0.5 + dice(t + 5 + k) * 1.3, 0.45 + (0.55 + 0.6 * quick) * dice(t + 7 + k), t + 9 + k * 2, 3.1);
  if (dice(t + 13) < 0.05 + 0.75 * quick) put(kind, s, dice(t + 14) * 4 - 2, d * (0.1 + 0.8 * dice(t + 15)), 1.5 + 1.1 * dice(t + 16) + 0.4 * quick, t + 17, 3.1);
  if (dice(t + 19) < 0.16 * (1 - quick)) put(kind, s, dice(t + 20) * 4 - 2, d + 1.5 + dice(t + 21) * 4, 0.4 + 0.5 * dice(t + 22), t + 23, 3.1);
  if (dice(t + 25) < 0.022) put('driftwood', s, 0, d + dice(t + 26) * 1.2, 0.8 + 0.5 * dice(t + 27), t + 28, 0.9);
};

// ── The foot of walls ──
const GRID = 4, ROOM = 2, SIDE_N = CELL_M / GRID + 1 + ROOM * 2, HIGH = new Float32Array(SIDE_N * SIDE_N);
/** What has broken off a wall and lies at its foot: the largest where they fell, the small ones rolled on. As high as a knee, seldom as a hip: they stop nobody. */
export function footCell(land: Ground & Pick<Land, 'sampleGrid' | 'water'>, cx: number, cz: number): DressProp[] {
  const out: DressProp[] = [], x0 = cx * CELL_M, z0 = cz * CELL_M;
  if (land.sampleGrid) land.sampleGrid(x0 - ROOM * GRID, z0 - ROOM * GRID, GRID, SIDE_N, { height: HIGH }); else for (let j = 0; j < SIDE_N; j++) for (let i = 0; i < SIDE_N; i++) HIGH[j * SIDE_N + i] = land.height(x0 + (i - ROOM) * GRID, z0 + (j - ROOM) * GRID);
  for (let j = 0; j < SIDE_N - ROOM * 2 - 1; j++) for (let i = 0; i < SIDE_N - ROOM * 2 - 1; i++) {
    const o = (j + ROOM) * SIDE_N + i + ROOM, y = HIGH[o]!, gx = (HIGH[o + 1]! - HIGH[o - 1]!) / (2 * GRID), gz = (HIGH[o + SIDE_N]! - HIGH[o - SIDE_N]!) / (2 * GRID); if (gx * gx + gz * gz > 0.75) continue;
    let wall = 0, near = false; for (const k of [1, ROOM]) for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const rise = (HIGH[o + (q * SIDE_N + p) * k]! - y) / (k * GRID * (p && q ? 1.4142 : 1)); if (rise > wall) { wall = rise; near = k === 1; } }
    if (wall < 0.85) continue;
    const ix = cx * 16 + i, iz = cz * 16 + j, much = Math.min(1, (wall - 0.7) / 0.7);
    for (let k = 0; k < 3; k++) {
      if (roll(ix, iz, 160 + k) > (near ? 0.5 : 0.3) * much) continue;
      const x = x0 + (i + roll(ix, iz, 163 + k)) * GRID, z = z0 + (j + roll(ix, iz, 166 + k)) * GRID, big = near && k === 0; if (land.road(x, z) < 2 || land.water(x, z)) continue;
      const biome = land.biome(x, z), block = big && wall > 1.1 && roll(ix, iz, 181) < 0.3; if (block) { out.push({ kind: 'fallen', x, z, yaw: roll(ix, iz, 182) * 6.283, s: 0.8 + 0.7 * roll(ix, iz, 183), seed: (DARK.has(biome) ? 2 : RED.has(biome) || redLand(x, z) ? 1 : 0) + (roll(ix, iz, 184) < 0.5 ? 3 : 0) }); continue; }
      out.push({ kind: stoneOf(biome, roll(ix, iz, 169 + k), redLand(x, z)), x, z, yaw: roll(ix, iz, 172 + k) * 6.283, s: (big ? 1.1 : 0.5) + (big ? 1.5 : 0.7) * roll(ix, iz, 175 + k) ** 2, seed: Math.floor(roll(ix, iz, 178 + k) * 1e9) });
    }
  }
  return out;
}

// ── Beside roads ──
/** Metres of one piece of wall, and how far beside the road the hill has to begin to fall for it to be the road's own. */
const PIECE = 2.6, SHELF = 5;
interface Way { half: number; /** RoadLine.path. */ path: boolean; n: number; x: Float32Array; z: Float32Array; dx: Float32Array; dz: Float32Array; /** What the hill does beside piece k: how steeply it falls, where it begins to, how far down it goes. */ brink: Map<number, readonly [falls: number, e: number, deep: number]> }
const laid = new WeakMap<readonly RoadLine[], { ways: Way[]; cells: Map<number, number[]> }>();
/** Every road cut into pieces as long as one of wall, and which of them lie in which cell. */
function piecesBy(roads: readonly RoadLine[]): { ways: Way[]; cells: Map<number, number[]> } {
  let k = laid.get(roads); if (k) return k;
  const cells = new Map<number, number[]>(), ways = roads.map((r, q): Way => {
    const x: number[] = [], z: number[] = [], dx: number[] = [], dz: number[] = []; let at = PIECE / 2;
    for (let i = 0; i + 1 < r.points.length; i++) { const a = r.points[i]!, b = r.points[i + 1]!, l = Math.hypot(b.x - a.x, b.z - a.z); for (; at < l; at += PIECE) { x.push(a.x + ((b.x - a.x) * at) / l); z.push(a.z + ((b.z - a.z) * at) / l); dx.push((b.x - a.x) / l); dz.push((b.z - a.z) / l); } at -= l; }
    x.forEach((u, i) => { const seen = new Set<number>(); for (const o of [-9, 9]) for (const p of [-9, 9]) { const key = keyOf(Math.floor((u + o) / CELL_M), Math.floor((z[i]! + p) / CELL_M)); if (seen.has(key)) continue; seen.add(key); const l = cells.get(key); if (l) l.push(q * 65536 + i); else cells.set(key, [q * 65536 + i]); } });
    return { half: r.half, path: r.path === true, n: x.length, x: Float32Array.from(x), z: Float32Array.from(z), dx: Float32Array.from(dx), dz: Float32Array.from(dz), brink: new Map() };
  });
  laid.set(roads, (k = { ways, cells }));
  return k;
}
const beside = (w: Way, k: number, s: number, d: number): [number, number] => [w.x[k]! - w.dz[k]! * s * d, w.z[k]! + w.dx[k]! * s * d];
function brinkOf(land: Ground, w: Way, k: number, s: number): readonly [number, number, number] {
  const key = k * 2 + (s > 0 ? 1 : 0), had = w.brink.get(key); if (had) return had;
  let falls = 0, e = w.half + 0.75, y = land.height(...beside(w, k, s, w.half + 0.6));
  for (let d = w.half + 0.6; d < w.half + SHELF; d += 1.3) { const below = land.height(...beside(w, k, s, d + 1.3)), slope = (y - below) / 1.3; if (slope > falls) { falls = slope; e = d + 0.1; if (slope > 0.62) break; } y = below; }
  const out = [falls, e, falls > 0.5 ? land.height(...beside(w, k, s, e)) - land.height(...beside(w, k, s, e + 3.6)) : 0] as const; w.brink.set(key, out);
  return out;
}
/** Does a wall stand here? Asked of seven pieces in a row: it runs through where the hill leans back for a pace or two, and nowhere is there a piece by itself. */
function walled(land: Ground, w: Way, k: number, s: number): boolean {
  // Under a path they have shored up what had begun to slide, and nothing else.
  if (w.path && Math.sin(k * 0.19 + w.n) + Math.sin(k * 0.071 + s) < 0.35) return false;
  if (k < 0 || k >= w.n) return false;
  let steep = 0; for (let i = k - 3; i <= k + 3; i++) if (i >= 0 && i < w.n && brinkOf(land, w, i, s)[0] > 0.58) steep++;
  return steep >= 4;
}
/** Where the hill falls away beside a road it is held up by a wall without mortar, from where it begins to fall to where it has done; where it only leans, by a few stones. Along the rest lies what wheels have thrown aside. */
export function roadsideCell(land: Ground & Pick<Land, 'roads' | 'water' | 'sites'>, cx: number, cz: number): DressProp[] {
  const out: DressProp[] = [], { ways, cells } = piecesBy(land.roads), mine = cells.get(keyOf(cx, cz)); if (!mine) return out;
  const spans = land.sites.filter((s) => s.kind === 'bridge' && Math.abs(s.x - (cx + 0.5) * CELL_M) < 90 && Math.abs(s.z - (cz + 0.5) * CELL_M) < 90);
  for (const code of mine) {
    const q = code >> 16, k = code & 65535, w = ways[q]!; if (Math.floor(w.x[k]! / CELL_M) !== cx || Math.floor(w.z[k]! / CELL_M) !== cz) continue;
    for (const s of [-1, 1]) {
      const dice = (c: number): number => roll(q * 977 + k, s + 5, 190 + c), [falls, e, deep] = brinkOf(land, w, k, s), wall = walled(land, w, k, s);
      // In line with its neighbours, or every piece would look for a brink of its own.
      const line = wall ? (brinkOf(land, w, Math.max(0, k - 1), s)[1] + 2 * e + brinkOf(land, w, Math.min(w.n - 1, k + 1), s)[1]) / 4 : e, [x, z] = beside(w, k, s, line), biome = land.biome(x, z), along = Math.atan2(-w.dz[k]!, w.dx[k]!) + (s > 0 ? 0 : Math.PI);
      if (land.road(x, z) < 0.3 || land.water(x, z) || spans.some((b) => (b.x - x) ** 2 + (b.z - z) ** 2 < (b.r + 7) ** 2)) continue;
      if (wall) {
        // Where it begins and ends it is lower and turns into the slope.
        const first = !walled(land, w, k - 1, s), last = !walled(land, w, k + 1, s), end = first || last; if (first && last) continue;
        out.push({ kind: !end && deep > 1.7 && deep < 4.6 ? 'highwall' : 'drystone', x, z, yaw: along + (end ? (last === s > 0 ? -0.32 : 0.32) : (dice(1) - 0.5) * 0.07), s: end ? 0.72 : 1.04 + dice(2) * 0.05, seed: (DARK.has(biome) ? 2 : RED.has(biome) || redLand(x, z) ? 1 : 0) + (dice(3) < 0.5 ? 3 : 0) });
        continue;
      }
      if (dice(4) > (falls > 0.3 ? 0.42 : 0.07)) continue;
      const off = dice(5) * 0.8, [u, v] = beside(w, k, s, e + off); out.push({ kind: stoneOf(biome, dice(6), redLand(u, v)), x: u, z: v, yaw: dice(7) * 6.283, s: (falls > 0.3 ? 0.55 : 0.3) + 0.45 * dice(8), seed: Math.floor(dice(9) * 1e9) });
    }
  }
  return out;
}

// ── What is still hot ──
/** So near to living lava, metres, things are warm; everywhere else what burnt is black. */
const WARM = 15;
const HOT: Partial<Record<string, WarmKind>> = { lavarock: 'hotrock', burnttree: 'hottree', lavaspire: 'hotspire' };
/** The same thing with fire under its skin, if there is one. */
export const hotOf = (kind: string): WarmKind | undefined => HOT[kind];
/** Metres to the brink of the nearest lava, streams and lakes; 99 where there is none within some twenty. */
export function lavaNear(land: Ground & Pick<Land, 'water'>, x: number, z: number): number {
  const { flows, cells } = rowsBy(land); let best = 99;
  for (const code of cells.get(keyOf(Math.floor(x / CELL_M), Math.floor(z / CELL_M))) ?? []) { const f = flows[code >> 16]!, i = code & 65535; if (f.line.kind === 'lava') best = Math.min(best, Math.hypot(f.x[i]! - x, f.z[i]! - z) - f.half[i]!); }
  if (best > 8) for (let k = 0; k < 8 && best > 8; k++) for (const r of [7, 14]) { const w = land.water(x + Math.sin(k * 0.785) * r, z + Math.cos(k * 0.785) * r); if (w?.kind === 'lava') { best = Math.min(best, r); break; } }
  return best;
}
/** Which of these trees and rocks are warm, by their seeds. */
export const warm = (land: Ground & Pick<Land, 'water'>, list: readonly { kind: string; x: number; z: number; seed: number }[]): number[] => list.filter((p) => HOT[p.kind] && lavaNear(land, p.x, p.z) < WARM).map((p) => p.seed);
/** Small things far from lava: stones without embers in them, and hardly a crack that burns. */
export const cooled = (land: Ground & Pick<Land, 'water'>, list: readonly DressProp[]): DressProp[] => list.flatMap((p) => (p.kind !== 'emberstones' && p.kind !== 'firecrack') || lavaNear(land, p.x, p.z) < WARM ? [p] : p.kind === 'emberstones' ? [{ ...p, kind: 'blackstones' as const }] : p.seed % 9 === 0 ? [p] : []);
