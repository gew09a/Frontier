import type * as THREE from 'three';
import { mulberry32, type ZoneDef } from '@frontier/shared';
import { BOSS_SPOT, FIELD_RIM } from '@frontier/shared/proving';
import type { EnvironmentView } from '../../../contracts.ts';
import type { Steps } from '../../../steps.ts';
import { environmentOf } from '../index.ts';
import { block, cloth, clothRow, xf, type MeshBuilder } from '../../materials/geo/index.ts';
import { tone as hex } from '../../materials/index.ts';
import { PAL } from '../kit/palette.ts';
import { banner, boulder, brazier, part, stamp, tower, type Prop } from '../kit/index.ts';
import type { Layout } from '../layout.ts';
import { dist, fbm, noise2, smoothstep } from '../noise.ts';
import { beyond } from './beyond.ts';
import { ashlar, gateProp, SIDE_CLOTH } from './pit.ts';

/**
 * The field: a wide level floor for bosses, between the same great stones as the pit. What a boss does is drawn on the ground in
 * red and orange, so the floor is pale, dull and even, and everything with a colour hangs on the wall or stands behind it.
 * Nothing inside looks like cover, because there is none.
 */
export function* fieldSteps(zone: ZoneDef): Steps<EnvironmentView> {
  const env = environmentOf(zone, fieldLayout(zone));
  yield 0.9;
  return env;
}

/** The stones on top lie this much above the height one gives to `ashlar`: with it the wall ends where its collider does. */
const CAP_M = 0.18;
/** So far from the middle of the wall the country behind it begins to rise: the stones cover where. */
const BEHIND_M = 0.9;
/** How wide the strip along the foot of the wall is where few people walk and a little grass stays. */
const VERGE_M = 5;

export type RimDistance = (x: number, z: number) => number;
/** Metres from the line of the rim, below zero inside. The rim bends one way only (the test sees to it), so the largest of its sides counts. */
export function rimDistance(): RimDistance {
  const sides = FIELD_RIM.slice(1).map((b, i) => { const a = FIELD_RIM[i]!, l = dist(b.x - a.x, b.z - a.z); return { x: a.x, z: a.z, nx: (b.z - a.z) / l, nz: (a.x - b.x) / l }; });
  return (x, z) => { let d = -Infinity; for (const s of sides) d = Math.max(d, (x - s.x) * s.nx + (z - s.z) * s.nz); return d; };
}

export function fieldLayout(zone: ZoneDef): Layout {
  const rim = rimDistance();
  // Country all round, a little lower than the top of the wall, as at the pit.
  const height = (x: number, z: number): number => { const d = rim(x, z); return d <= BEHIND_M ? zone.height(x, z) : 3.5 * smoothstep(BEHIND_M, 7, d) + smoothstep(6, 70, d) * (fbm(x * 0.03 + 7, z * 0.03) * 13 - 2); };
  const tone = (x: number, z: number, _y: number, slope: number, out: THREE.Color): number => {
    const d = rim(x, z), n = fbm(x * 0.05 + 3, z * 0.05), n2 = noise2(x * 0.6 + 20, z * 0.6);
    if (d > BEHIND_M) { out.copy(hex(PAL.dryGrass)).lerp(hex(n > 0.5 ? PAL.grass : PAL.grassDark), 0.35 + 0.5 * n2).lerp(hex(PAL.stoneShade), smoothstep(0.35, 0.7, slope) * 0.7); return 0; }
    // Large soft patches, hardly apart from each other: a ring drawn over them has to be the only edge there.
    out.copy(hex('#8f8068')).lerp(hex(n > 0.5 ? '#9a8b70' : '#83755e'), Math.min(1, Math.abs(n - 0.5) * 2.2));
    // Trodden darker where the boss stands. Wider than deep and frayed, so that nobody takes it for a warning.
    const bx = (x - BOSS_SPOT.x) / 1.7, bz = z - BOSS_SPOT.z, worn = dist(bx, bz) + (fbm(x * 0.16, z * 0.16 + 9) - 0.5) * 9;
    out.lerp(hex('#6f624d'), 0.7 * smoothstep(9, 0, worn));
    out.lerp(hex(PAL.dryGrass), 0.6 * smoothstep(-VERGE_M, -1, d + (n2 - 0.5) * 3));
    return 0;
  };
  return {
    height, tone, bare: (x, z) => { const d = rim(x, z); return d > 2 ? 0.25 : 1 - 0.3 * smoothstep(-VERGE_M, -1, d); }, cell: 1.3, fringe: 26, extent: 120, grassCount: 2600, flowerCount: 0, pebbleCount: 80,
    grass: (x, z) => { const d = rim(x, z); return d > 2 ? 0.3 + 0.7 * fbm(x * 0.25, z * 0.25) : d < -1 ? smoothstep(-VERGE_M, -1, d) * smoothstep(0.4, 0.7, fbm(x * 0.3, z * 0.3)) : 0; }, flowers: () => 0,
    motes: [{ x: 0, z: 0, w: 110, d: 82, n: 70, ember: false }],
    // What lies beyond throws no shadow that anybody could see from inside, so it does not pay for one.
    dress(near, far) { dress(near, zone); beyond(far, height); skyline(far, height); },
  };
}

/** One length of the rim: a place along it (0..1), so far out (below zero: in), and which way its inside looks. */
interface Side { at(t: number, out: number, y: number): [number, number, number]; readonly yaw: number }
function side(i: number): Side {
  const a = FIELD_RIM[i]!, b = FIELD_RIM[i + 1]!, dx = b.x - a.x, dz = b.z - a.z, l = dist(dx, dz);
  return { at: (t, out, y) => [a.x + dx * t + (dz / l) * out, y, a.z + dz * t - (dx / l) * out], yaw: Math.atan2(-dz, dx) };
}
/** The lengths with a gate in them: foes come from the north, people from the south. */
const NORTH = { i: 2, t: 0.6 } as const, SOUTH = { i: 8, t: 0.14 } as const;
/** Lower than the wall, and as wide as a large boss needs it. */
const GATE = { w: 6.4, h: 4.1 } as const;

function dress(mb: MeshBuilder, zone: ZoneDef): void {
  zone.colliders.forEach((c, i) => {
    if (c.k !== 'box') throw new Error('whatever stands on the field is a wall');
    stamp(mb, ashlar(c.hx * 2, c.h - CAP_M, c.hz * 2, 700 + i), { p: [c.x, zone.height(c.x, c.z) - 0.05, c.z], yaw: c.yaw });
  });
  const wallTop = zone.colliders.reduce((h, c) => Math.max(h, c.h), 0);
  gate(mb, NORTH, 1, wallTop); gate(mb, SOUTH, 0, wallTop);
  // West teal and east crimson, as in the pit: whoever has been turned round by a boss sees again where he is.
  FIELD_RIM.slice(1).forEach((p, i) => stamp(mb, banner(i % 2 ? 5 : 6, 720 + i, { field: SIDE_CLOTH[p.x > 0 ? 1 : 0], w: 1.8 }), { p: [p.x, wallTop - 0.4, p.z], yaw: Math.atan2(-p.x, -p.z) }));
  // And cloths down the wall between them, where no gate is, so that a long wall has a measure.
  for (const i of FIELD_RIM.slice(1).keys()) {
    const s = side(i), ts = i === NORTH.i ? [0.24, 0.94] : i === SOUTH.i ? [0.5, 0.82] : [0.3, 0.7];
    for (const t of ts) { const p = s.at(t, -0.7, wallTop - 0.12); stamp(mb, hanging(SIDE_CLOTH[p[0] > 0 ? 1 : 0], t > 0.5 ? 3.1 : 2.6), { p, yaw: s.yaw }); }
  }
  // Three squat towers behind corners, none like the other. Their feet stay outside.
  for (const [i, r, h, out] of [[2, 2.2, 8.4, 3.4], [6, 1.9, 7.4, 3], [10, 2.4, 9, 3.6]] as const) {
    const p = FIELD_RIM[i]!, l = dist(p.x, p.z);
    stamp(mb, tower(r, h, 740 + i, null), { p: [p.x * (1 + out / l), 0, p.z * (1 + out / l)], yaw: Math.atan2(-p.x, -p.z) });
  }
}

/** A cloth over the edge of the wall, as good as flat on it. */
function hanging(field: string, len: number): Prop {
  return [
    part(xf(cloth({ w0: 1.5, w1: 1.42, len, cols: 6, rows: 6, thick: 0.02, pleat: 0.03, hem: (u) => 0.3 * (1 - Math.abs(u)) }), { p: [0, 0, 0.06] }), { c: (f) => (clothRow(f.g, 6) === 0 || clothRow(f.g, 6) === 5 ? PAL.brass : field), v: 0.07 }),
    part(xf(block(1.8, 0.12, 0.12, { bev: 0.02 }), { p: [0, 0, 0.05] }), { c: PAL.woodDark, v: 0.08 }),
  ];
}

/** Shut, and flat against the wall, which goes on behind it. Fire on both sides, up on the wall: on the floor it would be something to run into. */
function gate(mb: MeshBuilder, { i, t }: { i: number; t: number }, cloth: 0 | 1, wallTop: number): void {
  const s = side(i), { w, h } = GATE, a = FIELD_RIM[i]!, b = FIELD_RIM[i + 1]!, half = (w / 2 + 0.55) / dist(b.x - a.x, b.z - a.z);
  stamp(mb, [part(block(w, h, 0.2, { y0: 0 }), { c: PAL.woodDark, v: 0.06, top: 0.05 })], { p: s.at(t, -0.6, 0), yaw: s.yaw });
  stamp(mb, gateProp(w, h, cloth), { p: s.at(t, -0.66, 0), yaw: s.yaw });
  const stone = { c: '#8b816c', v: 0.07, top: 0.14, fade: [-0.1, 2.2, 0.75] as [number, number, number] };
  for (const k of [-1, 1]) {
    stamp(mb, [part(block(1.1, h, 0.5, { y0: -0.05, bev: 0.06 }), stone)], { p: s.at(t + k * half, -0.58, 0), yaw: s.yaw });
    stamp(mb, brazier(1.4, 760 + i + k), { p: s.at(t + k * half, 0, wallTop) });
  }
  stamp(mb, [part(xf(block(w + 2.6, 0.6, 0.56, { bev: 0.07 }), { p: [0, h + 0.28, 0] }), stone)], { p: s.at(t, -0.58, 0), yaw: s.yaw });
}

/** Boulders on the slopes far out, as round the pit: it is the same country. */
function skyline(mb: MeshBuilder, height: (x: number, z: number) => number): void {
  const rnd = mulberry32(198);
  for (let i = 0; i < 24; i++) { const a = rnd() * 6.283, d = 88 + rnd() * 45, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.85, r = 1.8 + rnd() * 3.6; stamp(mb, boulder(r, r * (1 + rnd() * 1.4), 800 + i, 0.2), { p: [x, height(x, z) - 0.4, z], yaw: a }); }
}
