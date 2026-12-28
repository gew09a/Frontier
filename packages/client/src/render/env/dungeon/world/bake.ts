import type { Lamp, LightAt } from '../light.ts';
import { clamp } from './dice.ts';
import type { Field } from './field.ts';

/**
 * Light that stands still, worked out once for every corner there is and painted on: hundreds of lamps for the price of none. A lamp shines as far
 * as nothing is in its way, and softly past an edge; where stone closes in round a corner it is darker without any lamp being asked.
 */
export interface Air3 {
  /** Light that is simply there: what comes from above, from the sides and from below, linear rgb. */
  above: readonly [number, number, number]; beside: readonly [number, number, number]; below: readonly [number, number, number];
}
const CELL = 7;

export function bakeLight(f: Field, lamps: readonly Lamp[], air: (x: number, y: number, z: number, out: Float32Array) => void): LightAt {
  const near = new Map<number, number[]>(), key = (i: number, j: number, k: number): number => ((i + 512) * 1024 + j + 512) * 1024 + k + 512;
  lamps.forEach((l, n) => { const r = l.reach; for (let i = Math.floor((l.x - r) / CELL); i <= Math.floor((l.x + r) / CELL); i++) for (let j = Math.floor((l.y - r) / CELL); j <= Math.floor((l.y + r) / CELL); j++) for (let k = Math.floor((l.z - r) / CELL); k <= Math.floor((l.z + r) / CELL); k++) {
    const dx = Math.max(i * CELL - l.x, 0, l.x - (i + 1) * CELL), dy = Math.max(j * CELL - l.y, 0, l.y - (j + 1) * CELL), dz = Math.max(k * CELL - l.z, 0, l.z - (k + 1) * CELL);
    if (dx * dx + dy * dy + dz * dz > r * r) continue;
    const q = key(i, j, k), list = near.get(q); if (list) list.push(n); else near.set(q, [n]);
  } });
  const a = new Float32Array(9);
  return (x, y, z, nx, ny, nz, _room, out) => {
    // How closed in it is: the further off one asks the less it says.
    let shut = 0, w = 1, sum = 0;
    for (const t of SHADE) { const h = f.at(x + nx * t, y + ny * t, z + nz * t); shut += w * clamp(1 - h / (t * 0.92)); sum += w; w *= 0.72; }
    const open = 1 - 0.80 * (shut / sum), up = ny > 0 ? ny : 0, down = ny < 0 ? -ny : 0, side = 1 - up - down;
    air(x, y, z, a);
    let r = (a[0]! * up + a[3]! * side + a[6]! * down) * open, g = (a[1]! * up + a[4]! * side + a[7]! * down) * open, b = (a[2]! * up + a[5]! * side + a[8]! * down) * open;
    const list = near.get(key(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL)));
    if (list) for (const n of list) {
      const l = lamps[n]!, dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= l.reach * l.reach) continue;
      const d = Math.sqrt(d2), face = 0.24 + 0.76 * ((dx * nx + dy * ny + dz * nz) / (d + 0.05));
      if (face <= 0) continue;
      const fall = (1 - d / l.reach) ** 2 / (0.55 + d2 * 0.055 * LARGE(l.reach)), k = fall * face * 1.35;
      if (k * (l.r + l.g + l.b) < 0.004) continue;
      const e = 0.35, past = f.clear(x + nx * e, y + ny * e, z + nz * e, l.x, l.y, l.z, 5);
      if (past <= 0) continue;
      r += l.r * k * past; g += l.g * k * past; b += l.b * k * past;
    }
    out[0] = r; out[1] = g; out[2] = b;
  };
}
const SHADE = [0.7, 1.8, 4.2, 9] as const;
/** What shines forty metres far is large itself, and does not fall off like a candle. */
const LARGE = (reach: number): number => (reach <= 12 ? 1 : (12 / reach) ** 2);
