import { groundOf, type DungeonDef, type DungeonId, type PropDef } from '@frontier/shared';
import { styleOf } from './styles.ts';

/**
 * Light that never moves is worked out once and painted into the stone: every candle, torch, window
 * and ray of daylight, how far it reaches and what stands in its way. That is hundreds of lamps for the
 * price of none. Only what flickers right around the player is added live (see lamps.ts).
 */
export interface Lamp { x: number; y: number; z: number; r: number; g: number; b: number; /** Metres to where nothing is left of it. */ reach: number; /** A flame: trembles, and is worth a halo. */ flame: number; room: string }

/** Colour, strength, reach and height over the floor (or over its own `lift`). */
const FIRE = [1.0, 0.55, 0.22] as const, WAX = [1.0, 0.68, 0.34] as const, DAY = [0.62, 0.80, 0.92] as const, DEEP = [0.25, 0.80, 0.78] as const;
interface Source { c: readonly [number, number, number]; k: number; reach: number; up: number; flame: number; /** Metres in front of the thing. */ out?: number }
const SOURCES: Readonly<Record<string, Source>> = {
  candles: { c: WAX, k: 0.95, reach: 6, up: 0.5, flame: 0.55 }, candle_stand: { c: WAX, k: 1.15, reach: 7.5, up: 1.7, flame: 0.7 }, torch: { c: FIRE, k: 1.7, reach: 11, up: 0.5, flame: 1.1, out: 0.45 }, lamp: { c: WAX, k: 1.25, reach: 9, up: 0, flame: 0.7, out: 0.35 },
  brazier: { c: FIRE, k: 1.7, reach: 10, up: 1.3, flame: 1.3 }, chandelier: { c: WAX, k: 1.35, reach: 12, up: -0.2, flame: 0.8 }, hearth: { c: FIRE, k: 1.6, reach: 10, up: 0.6, flame: 0, out: 1 },
  window: { c: DAY, k: 1.25, reach: 13, up: 0, flame: 0, out: 1.4 }, rose_window: { c: [0.75, 0.72, 0.95], k: 2, reach: 20, up: 0, flame: 0, out: 2.5 }, ray: { c: DAY, k: 1.35, reach: 10, up: 1.6, flame: 0 }, bell: { c: DEEP, k: 2.1, reach: 17, up: 2.4, flame: 0 },
};

export function lampsOf(def: DungeonDef, id: DungeonId): Lamp[] {
  const g = groundOf(id), out: Lamp[] = [], heightAt = (q: PropDef): number => (q.tier ? g.tiers.find((t) => t.id === q.tier)?.height(q.x, q.z) : undefined) ?? g.height(q.x, q.z);
  for (const q of def.props) {
    const s = SOURCES[q.kind];
    if (!s) continue;
    const yaw = q.yaw ?? 0, d = s.out ?? 0, x = q.x + Math.sin(yaw) * d, z = q.z + Math.cos(yaw) * d, k = s.k * (q.kind === 'candles' ? [1, 0.8, 0.7][q.v ?? 0]! : 1) * (q.kind === 'ray' || q.kind === 'chandelier' ? 0.75 + 0.25 * (q.s ?? 1) : 1);
    out.push({ x, y: heightAt(q) + (q.lift ?? 0) + s.up, z, r: s.c[0] * k, g: s.c[1] * k, b: s.c[2] * k, reach: s.reach * (q.kind === 'ray' ? 0.8 + 0.3 * (q.s ?? 1) : 1), flame: s.flame, room: g.roomAt(q.x, q.z)?.id ?? '' });
  }
  return out;
}

/** Light at a point of a surface looking (nx, ny, nz). Linear rgb into `out`. */
export type LightAt = (x: number, y: number, z: number, nx: number, ny: number, nz: number, room: string, out: Float32Array) => void;

const CELL = 1;

export function lightSteps(def: DungeonDef, id: DungeonId, lamps: readonly Lamp[]): Generator<number, LightAt> {
  const ambient = new Map(def.rooms.map((r) => [r.id, styleOf(r.style).ambient])), any = ambient.values().next().value!;
  return lightOver(groundOf(id), lamps, (room) => ambient.get(room) ?? any);
}
/** What light has to know of a floor plan. */
export interface Lit { readonly bounds: { minX: number; minZ: number; maxX: number; maxZ: number }; inside(x: number, z: number): boolean }
/** In small steps: for every lamp, which places it can see. Then asking is cheap. `ambient`: what there is without any lamp. */
export function* lightOver(g: Lit, lamps: readonly Lamp[], ambient: (room: string) => readonly [number, number, number]): Generator<number, LightAt> {
  const { minX, minZ, maxX, maxZ } = g.bounds, cols = Math.ceil((maxX - minX) / CELL), rows = Math.ceil((maxZ - minZ) / CELL);
  const near: number[][] = Array.from({ length: cols * rows }, () => []), inside = new Uint8Array(cols * rows * 4);
  // Twice as fine for asking whether a wall is in between.
  const fine = (x: number, z: number): boolean => { const i = Math.floor((x - minX) * 2), j = Math.floor((z - minZ) * 2); return i >= 0 && j >= 0 && i < cols * 2 && j < rows * 2 && inside[j * cols * 2 + i] === 1; };
  for (let j = 0; j < rows * 2; j++) { for (let i = 0; i < cols * 2; i++) if (g.inside(minX + (i + 0.5) / 2, minZ + (j + 0.5) / 2)) inside[j * cols * 2 + i] = 1; if (j % 16 === 0) yield (j / (rows * 2)) * 0.3; }
  for (const [n, l] of lamps.entries()) {
    const i0 = Math.max(0, Math.floor((l.x - l.reach - minX) / CELL)), i1 = Math.min(cols - 1, Math.floor((l.x + l.reach - minX) / CELL)), j0 = Math.max(0, Math.floor((l.z - l.reach - minZ) / CELL)), j1 = Math.min(rows - 1, Math.floor((l.z + l.reach - minZ) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = minX + (i + 0.5) * CELL, z = minZ + (j + 0.5) * CELL, dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz);
      if (d > l.reach) continue;
      const steps = Math.ceil(d / 0.5);
      let clear = 1;
      // The last bit does not count: a wall is lit although it is a wall.
      for (let s = 1; s < steps - 1 && clear > 0; s++) if (!fine(l.x + (dx * s) / steps, l.z + (dz * s) / steps)) clear = 0;
      if (clear > 0) near[j * cols + i]!.push(n);
    }
    if (n % 6 === 0) yield 0.3 + (n / lamps.length) * 0.7;
  }
  return (x, y, z, nx, ny, nz, room, out) => {
    const a = ambient(room), up = 0.72 + 0.28 * ny;
    let r = a[0] * up, gr = a[1] * up, b = a[2] * up;
    // Between the four cells around it, or the light would end in squares.
    const fx = (x - minX) / CELL - 0.5, fz = (z - minZ) / CELL - 0.5, ci = Math.floor(fx), cj = Math.floor(fz), tx = fx - ci, tz = fz - cj;
    for (let q = 0; q < 4; q++) {
      const i = ci + (q & 1), j = cj + (q >> 1), w = (q & 1 ? tx : 1 - tx) * (q >> 1 ? tz : 1 - tz);
      if (w < 0.01 || i < 0 || j < 0 || i >= cols || j >= rows) continue;
      for (const n of near[j * cols + i]!) {
        const l = lamps[n]!, dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2);
        if (d >= l.reach) continue;
        const fall = (1 - d / l.reach) ** 2 / (0.55 + d2 * 0.055), face = Math.max(0, 0.28 + 0.72 * ((dx * nx + dy * ny + dz * nz) / (d + 0.05))), k = fall * face * w * 1.35;
        r += l.r * k; gr += l.g * k; b += l.b * k;
      }
    }
    out[0] = r; out[1] = gr; out[2] = b;
  };
}
export const isLit = (q: PropDef): boolean => q.kind in SOURCES;
