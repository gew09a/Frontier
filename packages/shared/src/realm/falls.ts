import { waterAt } from '../continent/index.ts';
import type { Spot } from './ground.ts';

/** From here to there the water of a brook has to drop before one calls it a fall, metres. */
const DROP = 2.5, STEP = 6;
/** Where water comes down within `r` metres, the highest first. Looked for step by step, so only whoever lays a plan asks, and only once for each place. */
export function fallsNear(x: number, z: number, r: number): (Spot & { drop: number })[] {
  const out: (Spot & { drop: number })[] = [], n = Math.floor(r / STEP);
  for (let i = -n; i <= n; i++) for (let k = -n; k <= n; k++) {
    const u = x + i * STEP, v = z + k * STEP, here = waterAt(u, v); if (!here) continue;
    let drop = 0; for (const [a, b] of [[8, 0], [-8, 0], [0, 8], [0, -8]] as const) { const there = waterAt(u + a, v + b); if (there) drop = Math.max(drop, here.level - there.level); }
    if (drop > DROP) out.push({ x: u, z: v, drop });
  }
  return out.sort((a, b) => b.drop - a.drop);
}
