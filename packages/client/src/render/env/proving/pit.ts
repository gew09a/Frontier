import type * as THREE from 'three';
import { mulberry32, type Collider, type ZoneDef } from '@frontier/shared';
import { DECK, LANE, PIT_NORTH, PIT_SOUTH, type Side } from '@frontier/shared/proving';
import { tone as hex } from '../../materials/index.ts';
import { block, join, xf, type MeshBuilder, type Poly } from '../../materials/geo/index.ts';
import { PAL } from '../kit/palette.ts';
import { banner, boulder, brazier, part, ruinColumn, stamp, type Prop } from '../kit/index.ts';
import type { Layout } from '../layout.ts';
import { fbm, noise2, smoothstep } from '../noise.ts';

/**
 * The pit: sand between high walls of great stones, sunk into dry country. Plain on purpose: whoever fights here has to see who
 * stands where, so the floor is light, nothing lies about that is no cover, and what hides somebody is dark stone. The west is
 * teal and the east is crimson, as in the window.
 */
export const SIDE_CLOTH: readonly [string, string] = [PAL.teal, PAL.crimson];
/** The ground gives way so far before an edge of the deck: the wall that holds it up covers what is left. */
const BACK = 0.85;
/** And beside the lane so far out: the stones of its sides are as thick as that. */
const KERB = 0.75, ROUND: readonly (readonly [number, number])[] = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [Math.cos(i * 0.785) * KERB * 0.85, Math.sin(i * 0.785) * KERB * 0.85]);

export function pitLayout(zone: ZoneDef): Layout {
  const b = zone.bounds;
  const outside = (x: number, z: number): number => Math.hypot(Math.max(b.minX + 1 - x, 0, x - b.maxX + 1), Math.max(b.minZ + 1 - z, 0, z - b.maxZ + 1));
  const lane = (x: number, z: number): number => Math.max(0, -zone.height(x, z));
  const height = (x: number, z: number): number => {
    const d = outside(x, z);
    if (d <= 0) return z > 4 ? ROUND.reduce((y, [dx, dz]) => Math.min(y, zone.height(x + dx, z + dz)), zone.height(x, z)) : zone.height(x, z < DECK.south ? Math.min(DECK.south + 0.01, z + BACK) : z);
    // Country all round, a little lower than the top of the walls.
    return 3.6 * smoothstep(0, 5, d) + smoothstep(4, 60, d) * (fbm(x * 0.03 + 7, z * 0.03) * 13 - 2);
  };
  const tone = (x: number, z: number, _y: number, slope: number, out: THREE.Color): number => {
    const n = fbm(x * 0.14 + 3, z * 0.14), n2 = noise2(x * 0.6 + 20, z * 0.6), d = outside(x, z);
    out.copy(hex('#8f7f62')).lerp(hex(n > 0.5 ? '#a08f6e' : '#77694f'), Math.min(1, Math.abs(n - 0.5) * 2.6));
    // Dug up by many feet in the middle, where most of it happens.
    out.lerp(hex('#6a5c46'), 0.35 * smoothstep(15, 4, Math.hypot(x * 0.7, z)) * (0.5 + n2));
    if (d <= 0 && lane(x, z) > 0.1) out.lerp(hex('#5d5344'), 0.55);
    if (d > 0) { out.copy(hex(PAL.dryGrass)).lerp(hex(n > 0.5 ? PAL.grass : PAL.grassDark), 0.35 + 0.5 * n2); out.lerp(hex(PAL.stoneShade), smoothstep(0.35, 0.7, slope) * 0.7); }
    return 0;
  };
  return {
    height, tone, bare: (x, z) => (outside(x, z) > 2 ? 0.25 : 1), cell: 0.5, fringe: 26, extent: 120, grassCount: 1700, flowerCount: 0, pebbleCount: 140,
    grass: (x, z) => (outside(x, z) > 2.5 ? 0.3 + 0.7 * fbm(x * 0.25, z * 0.25) : 0), flowers: () => 0,
    motes: [{ x: 0, z: 0, w: 56, d: 38, n: 60, ember: false }],
    dress(near, far) { dress(near, zone); skyline(far, height); },
  };
}

/** Stone that has been cut: long courses, each stone as high as a man's hip. `high`: bright along the top, so that one sees from the floor where it ends. */
export function ashlar(len: number, h: number, depth: number, seed: number, cap = true): Prop {
  const rnd = mulberry32(seed), stones: Poly[] = [], rows = Math.max(1, Math.round(h / 0.95)), rh = h / rows;
  for (let j = 0; j < rows; j++) {
    for (let x = -len / 2 - (j % 2 ? 0.7 : 0); x < len / 2 - 0.05;) {
      const from = Math.max(x, -len / 2), to = Math.min(x + 1.5 + rnd() * 1.1, len / 2), w = to - from;
      if (w > 0.15) stones.push(xf(block(w * 0.985, rh * 0.985, depth * (0.94 + rnd() * 0.1), { bev: 0.05 }), { p: [(from + to) / 2, rh * (j + 0.5), (rnd() - 0.5) * 0.06] }));
      x = Math.max(to, x + 0.5);
    }
  }
  const out: Prop = [part(join(...stones), { c: (f) => (f.g % 4 === 0 ? PAL.stoneShade : f.g % 7 === 0 ? '#857c69' : PAL.stone), v: 0.1, top: 0.14, fade: [-0.1, Math.min(2.2, h), 0.7] })];
  if (cap) out.push(part(xf(block(len * 1.005, 0.26, depth * 1.22, { bev: 0.05 }), { p: [0, h + 0.1, 0] }), { c: '#9a907a', v: 0.05, top: 0.16 }));
  return out;
}

/** Iron bars between two beams, with the colour of whoever waits behind it. */
export function gateProp(len: number, h: number, side: Side): Prop {
  const bars = Array.from({ length: Math.round(len / 0.55) }, (_, i, a = Math.round(len / 0.55)) => xf(block(0.14, h, 0.14, { y0: 0 }), { p: [-len / 2 + ((i + 0.5) * len) / a, 0, 0] }));
  const beams = [0.5, h * 0.5, h - 0.35].map((y) => xf(block(len, 0.3, 0.26, { bev: 0.03 }), { p: [0, y, 0] }));
  return [
    part(join(...bars), { c: PAL.steelDark, v: 0.06, top: 0.1 }), part(join(...beams), { c: PAL.woodDark, v: 0.08, top: 0.12 }),
    part(join(xf(block(1.7, 1.7, 0.12, { bev: 0.04 }), { p: [0, h * 0.5, 0.16], r: [0, 0, Math.PI / 4] }), xf(block(1.7, 1.7, 0.12, { bev: 0.04 }), { p: [0, h * 0.5, -0.16], r: [0, 0, Math.PI / 4] })), { c: SIDE_CLOTH[side], v: 0.05, top: 0.1 }),
  ];
}

function dress(mb: MeshBuilder, zone: ZoneDef): void {
  zone.colliders.forEach((c: Collider, i) => {
    const at = { p: [c.x, zone.height(c.x, c.z) - 0.05, c.z] as const };
    if (c.tag === 'proving_gate') return;
    if (c.k === 'circle') { stamp(mb, ruinColumn(c.r, c.h, 40 + i), at); return; }
    stamp(mb, ashlar(c.hx * 2, c.h, c.hz * 2, 60 + i), { ...at, yaw: c.yaw });
  });
  deckWalls(mb); laneWalls(mb, zone);
  // Colours over each gate, and along the rim on that half: wherever somebody stands he knows which way he looks.
  const flag = (x: number, z: number, side: Side, h: number): void => stamp(mb, banner(h, Math.round(x * 3 + z), { field: SIDE_CLOTH[side], w: 1.2 }), { p: [x, 4.6, z], yaw: Math.atan2(-x, -z) });
  for (const side of [0, 1] as const) {
    const n = PIT_NORTH.at(side ? -1 : 0)!, s = PIT_SOUTH.at(side ? -1 : 0)!;
    flag(n.x, n.z, side, 4.4); flag(s.x, s.z, side, 4.4);
    for (const line of [PIT_NORTH, PIT_SOUTH]) for (const p of line.slice(1, -1)) if ((p.x > 0) === (side === 1)) flag(p.x, p.z, side, 3.4);
    for (const z of [n.z + 0.6, s.z - 0.6]) stamp(mb, brazier(1.3, 7 + side), { p: [n.x + (side ? 1.6 : -1.6), 0, z] });
  }
}

/** What holds up the deck and its two ramps. They lean against the wall in the north, so only the south and the two cheeks are seen. */
function deckWalls(mb: MeshBuilder): void {
  const { h, west, east, south, westRamp, eastRamp, westSouth, eastSouth } = DECK, put = (x: number, z: number, len: number, high: number, seed: number, yaw = 0): void => stamp(mb, ashlar(len, high, BACK + 0.1, seed), { p: [x, -0.15, z], yaw });
  put((west + east) / 2, south - BACK / 2, east - west, h + 0.02, 201);
  // A cheek is as high as the ramp beside it: in steps, one length of stone each.
  const cheek = (from: number, to: number, z: number, seed: number): void => { const n = 5; for (let i = 0; i < n; i++) { const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1)) / n; put((a + b) / 2, z - BACK / 2, Math.abs(b - a), Math.max(0.12, h * (1 - (i + 0.5) / n)), seed + i); } };
  cheek(west, west - westRamp, westSouth, 210); cheek(east, east + eastRamp, eastSouth, 220);
  put(west, (south + westSouth) / 2 - BACK / 2, westSouth - south === 0 ? BACK : Math.abs(westSouth - south), h, 230, Math.PI / 2);
}

/** The sides of the lane: a kerb one sees from above, and stones all the way down. */
function laneWalls(mb: MeshBuilder, zone: ZoneDef): void {
  LANE.line.slice(1).forEach((b, i) => {
    const a = LANE.line[i]!, dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz), n = Math.max(1, Math.round(len / 2)), ux = dx / len, uz = dz / len;
    for (const s of [-1, 1]) for (let k = 0; k < n; k++) {
      const t = ((k + 0.5) / n) * len, off = LANE.half + KERB / 2 - 0.1, x = a.x + ux * t - uz * s * off, z = a.z + uz * t + ux * s * off, deep = -zone.height(x + uz * s * KERB, z - ux * s * KERB);
      if (deep < 0.15) continue;
      // On the inside of the bend one side would stand in the other stretch of the lane.
      if (zone.height(x - uz * s * KERB, z + ux * s * KERB) < -0.15) continue;
      stamp(mb, ashlar(len / n + 0.06, deep + 0.16, KERB, 300 + i * 40 + k * 2 + (s > 0 ? 1 : 0), false), { p: [x, -deep - 0.1, z], yaw: Math.atan2(-uz, ux) });
    }
  });
}

/** Boulders on the slopes round about, so that one sees that there is a country. */
function skyline(mb: MeshBuilder, height: (x: number, z: number) => number): void {
  const rnd = mulberry32(99);
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, d = 58 + rnd() * 40, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.8, r = 1.5 + rnd() * 3.5; stamp(mb, boulder(r, r * (1 + rnd() * 1.4), 500 + i, 0.2), { p: [x, height(x, z) - 0.4, z], yaw: a }); }
}
