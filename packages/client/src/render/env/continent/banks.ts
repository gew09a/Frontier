import { CELL_M, roll, type Land, type RiverLine } from '@frontier/shared';
import type { DressKind, DressProp, WarmKind } from '../kit/biomes/index.ts';
import { flowOf, type Flow } from './flows.ts';

/**
 * What lies along the banks of whatever runs, stone by stone, and in the first place exactly where the ground comes up through its surface: that is
 * where one would otherwise see a line. No colliders, and nothing higher than a knee where people walk.
 */
type Ground = Pick<Land, 'height' | 'road' | 'rivers'>;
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

export function bankCell(land: Ground, cx: number, cz: number): DressProp[] {
  const out: DressProp[] = [], { flows, cells } = rowsBy(land), rows = cells.get(keyOf(cx, cz));
  if (!rows) return out;
  for (const code of rows) {
    const q = code >> 16, i = code & 65535, f = flows[q]!, lava = f.line.kind === 'lava'; if (!lava) continue;
    const dice = (n: number): number => roll(q * 613 + i, 7 + q, n);
    /** `m` metres along from the row, `d` outwards from the middle to the side `s`. Lies along the stream and leans away from it, give or take `loose`. */
    const put = (kind: DressKind, s: number, m: number, d: number, size: number, n: number, loose = 0.35): void => {
      const x = f.x[i]! + f.dx[i]! * m - f.dz[i]! * s * d, z = f.z[i]! + f.dz[i]! * m + f.dx[i]! * s * d;
      if (Math.floor(x / CELL_M) !== cx || Math.floor(z / CELL_M) !== cz || land.road(x, z) < 1.5) return;
      out.push({ kind, x, z, yaw: Math.atan2(-f.dz[i]!, f.dx[i]!) + (s > 0 ? 0 : Math.PI) + (dice(n) - 0.5) * 2 * loose, s: size, seed: Math.floor(dice(n + 1) * 1e9) });
    };
    for (const s of [-1, 1]) {
      const t = s > 0 ? 40 : 10, w = f.half[i]!, d = shore(land, f.x[i]!, f.z[i]!, -f.dz[i]! * s, f.dx[i]! * s, f.level[i]!, w * 0.35, w + 7); if (d === null) continue;
      // At the brink itself plate leans on plate, and now and then a gap where one can look in.
      for (const k of [0, 1]) if (dice(t + k) < 0.86) put(f.fall[i]! > 0.45 ? 'levee' : 'crustplates', s, k * 2 - 1 + dice(t + 2 + k) * 0.8, d + 0.15 + dice(t + 4 + k) * 0.7, 0.75 + 0.75 * dice(t + 6 + k) ** 2, t + 8 + k * 2);
      if (dice(t + 12) < 0.34) put('levee', s, dice(t + 13) * 4 - 2, d + 1 + dice(t + 14) * 2.2, 0.55 + 0.7 * dice(t + 15), t + 16, 1);
      if (dice(t + 18) < 0.4) put('crustplates', s, dice(t + 19) * 4 - 2, d + 2.2 + dice(t + 20) * 3.5, 0.5 + 0.6 * dice(t + 21), t + 22, 0.9);
      // Further out what came over once: folds of it gone cold, and loose clinker.
      if (dice(t + 24) < 0.2 && f.fall[i]! < 0.3) put('ropes', s, dice(t + 25) * 4 - 2, d + 4 + dice(t + 26) * 9, 0.9 + 1.1 * dice(t + 27), t + 28, 0.8);
      if (dice(t + 30) < 0.3) put('blackstones', s, dice(t + 31) * 4 - 2, d + 3 + dice(t + 32) * 14, 0.6 + 1.1 * dice(t + 33), t + 34, 3.1);
    }
    // Where it comes out of the ground there is a rampart of what it has thrown up, open to the side it leaves by.
    if (i === 0) for (let k = 0; k < 16; k++) {
      const a = ((k + dice(60 + k)) / 16 - 0.5) * 4.4 + Math.PI, ox = Math.cos(a) * f.dx[0]! - Math.sin(a) * f.dz[0]!, oz = Math.cos(a) * f.dz[0]! + Math.sin(a) * f.dx[0]!, d = shore(land, f.x[0]!, f.z[0]!, ox, oz, f.level[0]!, 1.5, f.half[0]! + 9); if (d === null) continue;
      for (const [o, kind, size] of [[0.2, 'crustplates', 1.35], [1.7, k % 3 ? 'crustplates' : 'levee', 1.5]] as const) {
        const x = f.x[0]! + ox * (d + o), z = f.z[0]! + oz * (d + o); if (Math.floor(x / CELL_M) !== cx || Math.floor(z / CELL_M) !== cz) continue;
        out.push({ kind, x, z, yaw: Math.atan2(ox, oz) + (dice(80 + k) - 0.5) * 0.6, s: size * (0.75 + 0.6 * dice(100 + k)), seed: Math.floor(dice(120 + k) * 1e9) });
      }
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
