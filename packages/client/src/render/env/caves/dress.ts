import { AT_HOME, HEART, POOL, contHeight, type CaveDef } from '@frontier/shared';
import { delveById, delveLong, type DelveDef } from '@frontier/shared/frontline';
import type { Prop } from '../kit/prop.ts';
import { GROWS } from './nature.ts';
import { bench, cups, flintHeap, frame, hurdle, litter, picks, roots, rubble, rush, rushWall, scythe, trough } from './pieces.ts';
import { CHALK, ROCKS, type Rock } from './rock.ts';

/**
 * What stands in the caves and what shines there. Only a flame gives light, and it stands where somebody goes on: whoever follows the
 * rushes finds the way in and the way out. Where it is dark nobody has gone for a long time.
 */
export interface Stood { make(): Prop; x: number; z: number; yaw?: number; /** Hangs on the wall one meets going that way from there, so high. */ wall?: number; /** Leans against the nearest wall. */ aside?: true; /** Hangs from the roof. */ hang?: true; /** What shines: where in its own measure, and how strong. */ glim?: { at: readonly [number, number, number]; k: number; reach: number; /** In a colour of its own, and it does not flicker. */ c?: readonly [number, number, number] } }
export interface Dress {
  things: readonly Stood[];
  /** What the hill is made of. */
  rock: Rock;
  /** The day before its mouth: how bright, and how far it comes in. Left out: as in the Underfold, whose porch goes round a bend at once. */
  sun?: readonly [bright: number, reach: number];
  /** Daylight that comes down through a crack. */
  rays: readonly { x: number; z: number; s: number }[];
  /** Standing water: `under` the middle of the first mouth. */
  pools: readonly { id: string; x: number; z: number; r: number; under: number }[];
  /** Beams across a passage, for the lens: so high over its floor, so wide to each side. */
  beams: readonly { x: number; z: number; yaw: number; half: number; h: number }[];
}

const E = Math.PI / 2;
const lit = (x: number, z: number, v = 0): Stood => ({ make: () => rush(v), x, z, aside: true, glim: { at: [0.16, 1.5, 0.1], k: 1.2, reach: 11.5 } });
const pinned = (x: number, z: number, dir: number, v = 0): Stood => ({ make: () => rushWall(v), x, z, yaw: dir, wall: 1.75, glim: { at: [0.1, 0.3, 0.35], k: 1.15, reach: 11 } });
const low = (x: number, z: number, v = 0): Stood => ({ make: () => cups(v), x, z, glim: { at: [0, 0.25, 0], k: 1.0, reach: 8 } });

const UNDERFOLD: Dress = {
  rock: CHALK,
  things: [
    { make: () => frame(1.65, 3.15, 0), x: -3792, z: 2292.2, yaw: 0 }, { make: () => frame(1.55, 3.1, 1), x: -3791.7, z: 2296.4, yaw: 0.1 }, { make: () => roots(0), x: -3792.5, z: 2292.9, hang: true }, { make: () => roots(1), x: -3791.2, z: 2293.8, hang: true }, { make: () => rubble(0), x: -3789.9, z: 2294.4 },
    lit(-3794.5, 2308, 1), pinned(-3805.5, 2315, 0.51, 1), pinned(-3817.5, 2322.6, 0.55, 15), { make: () => rubble(1), x: -3790.6, z: 2303.5, aside: true }, { make: () => picks(2), x: -3799.4, z: 2309.4, yaw: 0.4 },
    // The floor where they knap.
    lit(-3840.5, 2333.5, 2), lit(-3828.5, 2340.5, 3), { make: bench, x: -3841.6, z: 2330.9, yaw: 0.9 }, { make: () => flintHeap(0), x: -3839.6, z: 2330.4 }, { make: () => flintHeap(1), x: -3828.2, z: 2334, aside: true }, { make: () => flintHeap(2), x: -3835.6, z: 2343.6, aside: true }, { make: () => picks(1), x: -3827.6, z: 2336.4, yaw: 0.6 },
    // Along the flint.
    pinned(-3846, 2349.8, -E, 4), { make: () => picks(0), x: -3850.6, z: 2355.4, yaw: 2.2 },
    // The long way.
    pinned(-3828.6, 2353, E, 5), lit(-3825.6, 2360.4, 6), pinned(-3835.5, 2376.6, Math.PI, 7), { make: () => rubble(2), x: -3827.6, z: 2369, aside: true }, { make: () => picks(2), x: -3829.2, z: 2371.4, yaw: 1.1 },
    // Where they gave it up.
    { make: () => rubble(3), x: -3806.6, z: 2375.8 }, { make: () => rubble(4), x: -3805.6, z: 2373.4 }, { make: () => picks(1), x: -3807.8, z: 2376.4, yaw: 2.7 },
    // The fold.
    lit(-3856.4, 2374, 8), pinned(-3866.5, 2382.2, -E, 9), { make: () => hurdle(0), x: -3861.6, z: 2372.6, yaw: E - 0.12 }, { make: () => hurdle(1), x: -3861.9, z: 2374.6, yaw: E + 0.05 }, { make: () => hurdle(2), x: -3864.4, z: 2378.7, yaw: 0.16 }, { make: () => hurdle(3), x: -3866.3, z: 2379.0, yaw: 0.05 },
    { make: trough, x: -3866.4, z: 2375.3, yaw: E + 0.3 }, { make: () => litter(0), x: -3864.4, z: 2374.6 }, { make: () => litter(1), x: -3863.6, z: 2377 }, { make: () => litter(2), x: -3858.6, z: 2380.6 },
    // Down.
    pinned(-3873, 2391.2, E, 10), pinned(-3880, 2403.6, E, 11), pinned(-3891.5, 2411.4, Math.PI, 12), { make: () => rubble(5), x: -3881, z: 2405.6, aside: true },
    // The heart.
    ...Array.from({ length: 7 }, (_, i): Stood => ({ make: () => scythe(i), x: -3907.6 - i * 0.95, z: 2423.6 + i * 0.74, yaw: -2.475, wall: 0 })), low(-3910.2, 2422.6, 3), low(-3914.4, 2425.8, 4), lit(-3902.5, 2421, 13), pinned(-3921.5, 2447, 0, 14), low(-3927.6, 2441.7), low(-3933.6, 2441.6, 1), low(-3926, 2446.6, 2), { make: () => flintHeap(3), x: -3921, z: 2428.8 }, { make: () => rubble(6), x: -3899.4, z: 2431, aside: true }, { make: () => flintHeap(4), x: -3904, z: 2438.5, aside: true }, { make: () => rubble(7), x: -3911.2, z: 2441.6 }, { make: () => picks(2), x: -3910.4, z: 2438.2, yaw: 0.8 }, { make: () => litter(3), x: -3923.6, z: 2443.4 },
  ],
  rays: [{ x: HEART.x, z: HEART.z, s: 1.15 }],
  pools: [{ id: 'eye', x: POOL.x, z: POOL.z, r: POOL.r + 3, under: POOL.under }],
  beams: [{ x: -3792, z: 2292.2, yaw: 0, half: 1.9, h: 3 }, { x: -3791.7, z: 2296.4, yaw: 0.1, half: 1.8, h: 2.95 }],
};
export const DRESS: Readonly<Record<string, Dress>> = { underfold: UNDERFOLD };
export const BARE: Dress = { rock: CHALK, things: [], rays: [], pools: [], beams: [] };

/**
 * One of the second world, which nobody has laid by hand (shared/src/frontline/wild/caves.ts): a light wherever the way goes on and none in the blind
 * passage, stones that have come down, what hangs from the turf over the mouth, and in the last room what somebody sits on.
 */
function dressOf(d: DelveDef): Dress {
  const p = d.plan(contHeight), { rooms, line } = p, n = line.length, things: Stood[] = [], seed = Math.round(delveLong(p) * 7) % 40;
  const m = p.mouths[0]!, s = Math.sin(m.yaw), c = Math.cos(m.yaw), fwd = (a: number, b = 0): { x: number; z: number } => ({ x: m.x + s * a + c * b, z: m.z + c * a - s * b });
  things.push({ make: () => roots(seed % 5), ...fwd(1.6), hang: true }, { make: () => roots(seed % 5 + 1), ...fwd(2.8, 0.8), hang: true }, { make: () => rubble(seed), ...fwd(5, 1.4), aside: true });
  line.forEach(([x, z], i) => {
    if (i < 1) return;
    things.push(i % 3 === 2 ? pinned(x, z, Math.atan2(line[Math.min(n - 1, i + 1)]![0] - x, line[Math.min(n - 1, i + 1)]![1] - z) + Math.PI / 2, seed + i) : lit(x, z, seed + i));
    const q = line[i + 1]; if (q && Math.hypot(q[0] - x, q[1] - z) > 9) things.push(lit((x + q[0]) / 2, (z + q[1]) / 2, seed + 20 + i));
  });
  for (const [i, r] of [rooms.first, rooms.second, rooms.heart].entries()) {
    for (let k = 0; k < 2 + i; k++) { const a = 1.1 + i + (k * Math.PI * 2) / (2 + i); things.push(lit(r.x + Math.sin(a) * r.r * 0.75, r.z + Math.cos(a) * r.r * 0.75, seed + 30 + i * 4 + k)); }
    things.push({ make: () => rubble(seed + i), x: r.x + Math.sin(i + 2.6) * r.r * 0.8, z: r.z + Math.cos(i + 2.6) * r.r * 0.8, aside: true }, { make: () => litter(seed + i), x: r.x + Math.sin(i * 2 + 0.4) * r.r * 0.4, z: r.z + Math.cos(i * 2 + 0.4) * r.r * 0.4 });
  }
  const { heart, side, second } = rooms, nature = delveById(d.id)?.nature ?? 'field', { floor, roof, shines } = GROWS[nature];
  // What is at home in this hill: along the walls of every room, thickest where nobody walks, and over it.
  for (const [i, r] of [rooms.first, rooms.second, side, rooms.heart].entries()) for (let k = 0; k < 5 + (i === 3 ? 2 : 0); k++) {
    const a = seed + i * 2.3 + (k * Math.PI * 2) / 5.6, kind = k % 3 === 1 && floor[1] ? 1 : 0, b = a + 0.9, make = floor[kind]!, hang = roof[k % roof.length]!, v = seed + i * 9 + k;
    things.push({ make: () => make(v), x: r.x + Math.sin(a) * r.r * 0.8, z: r.z + Math.cos(a) * r.r * 0.8, yaw: a * 3, aside: true, ...(shines && kind === 0 && k % 2 === 0 ? { glim: { at: [0, 0.7, 0.3] as const, k: 1, reach: shines.reach, c: shines.c } } : {}) });
    if (k < 5) things.push({ make: () => hang(v), x: r.x + Math.sin(b) * r.r * 0.52, z: r.z + Math.cos(b) * r.r * 0.52, yaw: b, hang: true });
  }
  things.push({ make: () => flintHeap(seed), x: heart.x + s * heart.r * 0.55, z: heart.z + c * heart.r * 0.55 }, { make: () => flintHeap(seed + 1), x: heart.x + s * heart.r * 0.5 + c * 1.5, z: heart.z + c * heart.r * 0.5 - s * 1.5 }, low(heart.x + s * heart.r * 0.35 - c, heart.z + c * heart.r * 0.35 + s, seed), low(heart.x + s * heart.r * 0.35 + c * 2.2, heart.z + c * heart.r * 0.35 - s * 2.2, seed + 1), { make: () => picks(seed), x: side.x, z: side.z, yaw: seed }, { make: () => rubble(seed + 7), x: side.x + 1, z: side.z + 1.2, aside: true });
  return { rock: ROCKS[nature], sun: ROCKS[nature].sun, things, rays: [{ x: second.x, z: second.z, s: 1.05 }], pools: p.pool ? [{ id: 'still', x: p.pool.x, z: p.pool.z, r: p.pool.r + 2.4, under: p.pool.under }] : [], beams: [] };
}
const laid = new WeakMap<CaveDef, Dress>();
export function dressFor(d: CaveDef): Dress {
  if (AT_HOME) return DRESS[d.id] ?? BARE;
  let q = laid.get(d); if (!q) laid.set(d, q = dressOf(d as DelveDef)); return q;
}
