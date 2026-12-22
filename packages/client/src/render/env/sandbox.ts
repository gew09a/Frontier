import * as THREE from 'three';
import { mulberry32, type ZoneDef } from '@frontier/shared';
import { tone as hex } from '../materials/index.ts';
import { PAL } from './kit/palette.ts';
import type { MeshBuilder } from '../materials/geo/index.ts';
import { AUTUMN, SICKLY, banner, bonePile, boulder, brazier, bush, deadTree, fissure, keep, lanternPost, pine, shards, spire, stakes, stamp, tent, tree, volcano, wall, warBanner } from './kit/index.ts';
import { dressColliders, type Layout } from './layout.ts';
import { fbm, noise2, pathDistance, smoothstep } from './noise.ts';

/**
 * Proving Field. Read south to north it tells the whole conflict: orchard green and a mended wall
 * behind the players, a worn track through the middle, ash, stakes and a burning camp at the end.
 */
const PATH: readonly (readonly [number, number])[] = [[-6, 62], [-2, 34], [0, 20], [0, 13], [1.5, 8], [0.7, 2.5], [-0.5, -2.5], [0, -7.5], [0, -13], [0.5, -20], [3, -34], [9, -60]];
const KEEP = { x: -9, z: 104 };
const ARENA = { x: 0, z: -11.4, r: 5.2 };

export function sandboxLayout(zone: ZoneDef): Layout {
  const b = zone.bounds;
  const outside = (x: number, z: number) => Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));
  const burn = (x: number, z: number) => smoothstep(5, -9.5, z + (noise2(x * 0.22 + 4, z * 0.22) - 0.5) * 9);

  const height = (x: number, z: number): number => {
    const base = zone.height(x, z), d = outside(x, z);
    if (d <= 0) return base;
    // Level for the first few metres (the camera lives there), then rising into framing hills with
    // a gap along the road so the landmarks at both ends stay visible.
    const rise = smoothstep(9, 62, d), gap = 0.12 + 0.88 * smoothstep(5, 34, Math.abs(x - (z < 0 ? 4 : -4)));
    const roll = fbm(x * 0.035 + 11, z * 0.035 - 4), foe = smoothstep(4, -30, z);
    const crag = Math.pow(1 - Math.abs(noise2(x * 0.055 - 8, z * 0.055 + 2) * 2 - 1), 1.6);
    // The keep's own hill, so it stands on something.
    const mound = 10 * smoothstep(52, 16, Math.hypot(x - KEEP.x, z - KEEP.z));
    return mound + base * (1 - rise * 0.7) + rise * gap * (4 + 17 * roll + foe * 15 * crag) + smoothstep(0.5, 6, d) * (fbm(x * 0.16, z * 0.16) - 0.45) * 0.9;
  };

  const c = new THREE.Color();
  const tone = (x: number, z: number, y: number, slope: number, out: THREE.Color): number => {
    const n = fbm(x * 0.16, z * 0.16), n2 = noise2(x * 0.55 + 20, z * 0.55), foe = burn(x, z), d = outside(x, z);
    // Player ground: three greens in soft patches, going to straw at the frontier.
    out.copy(hex(PAL.grass)).lerp(hex(n > 0.52 ? PAL.grassLight : PAL.grassDark), Math.min(1, Math.abs(n - 0.52) * 3.4));
    out.lerp(hex(PAL.dryGrass), smoothstep(0.02, 0.4, foe) * 0.85);
    c.copy(hex(PAL.ashGround)).lerp(hex(n2 > 0.55 ? PAL.ashGroundDark : '#574b4b'), Math.abs(n2 - 0.5) * 1.3);
    out.lerp(c, smoothstep(0.32, 0.72, foe));
    // Trampled ring where the Champion holds court.
    const ar = Math.hypot(x - ARENA.x, z - ARENA.z) + (n2 - 0.5) * 1.6;
    if (ar < ARENA.r) out.lerp(hex(PAL.scorch), 0.55 * smoothstep(ARENA.r, ARENA.r - 1.4, ar));
    // Road: pale and broken-edged, sooty in the north.
    const pd = pathDistance(PATH, x, z) + (n2 - 0.5) * 1.1, w = 1.35;
    if (pd < w + 0.5) { c.copy(hex(n2 > 0.5 ? PAL.path : PAL.pathDark)).lerp(hex('#51454a'), smoothstep(0.35, 0.8, foe)); out.lerp(c, 0.9 * smoothstep(w + 0.5, w - 0.25, pd)); }
    if (d > 0) {
      // Rock shows on steep faces; far hills cool slightly so depth reads before fog does.
      out.lerp(hex(foe > 0.5 ? '#3a313a' : PAL.stoneShade), smoothstep(0.1, 0.3, slope) * 0.8);
      if (foe < 0.4) out.lerp(hex('#4d5648'), smoothstep(20, 90, d) * 0.4);
      // Heat-stained ground only beyond the play area: inside it, red on the floor must mean danger.
      if (foe > 0.6 && z < b.minZ - 4) out.lerp(hex('#4f2826'), smoothstep(0.05, 0.015, Math.abs(noise2(x * 0.13 + 40, z * 0.13) - 0.5)) * 0.55);
    }
    void y;
    return 0;
  };

  const road = (x: number, z: number) => smoothstep(1.2, 2.3, pathDistance(PATH, x, z));
  const clear = (x: number, z: number) => {
    let k = road(x, z);
    for (const q of zone.colliders) if (Math.hypot(x - q.x, z - q.z) < (q.k === 'circle' ? q.r * 0.9 : 0.5)) k = 0;
    return k;
  };

  return {
    height, tone, bare: (x, z) => Math.max(1 - road(x, z), smoothstep(0.3, 0.75, burn(x, z))), fringe: 15, extent: 165, grassCount: 2700, flowerCount: 210, pebbleCount: 200,
    grass: (x, z) => clear(x, z) * (1 - smoothstep(0.3, 0.85, burn(x, z)) * 0.93) * (0.25 + 0.75 * smoothstep(0.36, 0.6, fbm(x * 0.3 + 5, z * 0.3))),
    flowers: (x, z) => clear(x, z) * (burn(x, z) < 0.12 ? 1 : 0) * smoothstep(0.52, 0.66, noise2(x * 0.4 + 50, z * 0.4)),
    motes: [
      { x: 0, z: 8, w: 40, d: 26, n: 70, ember: false }, { x: 0, z: -13, w: 38, d: 18, n: 80, ember: true },
      { x: -6.5, z: -17.2, w: 1.2, d: 1.2, n: 10, ember: true }, { x: 6.5, z: -17.2, w: 1.2, d: 1.2, n: 10, ember: true },
    ],
    dress(near, far) { dressColliders(near, zone.colliders, height, burn); bounds(near, zone, height); homeSide(near, height); warCamp(near, height); woods(far, height, outside); skyline(far, height); },
  };
}

type H = (x: number, z: number) => number;

/** Low broken wall just outside the bounds: warm and mended in the south, giving way to stakes and glass. */
function bounds(mb: MeshBuilder, zone: ZoneDef, h: H): void {
  const { minX, maxX, minZ, maxZ } = zone.bounds, rnd = mulberry32(404), off = 0.55, seg = 3.1;
  const run = (x0: number, z0: number, x1: number, z1: number, yaw: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / seg);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = h(x, z), L = len / n;
      if (z > 10 && Math.abs(x) < 2.2) continue; // gateway onto the road
      if (z < -14 && Math.abs(x) < 3.2) continue; // and the way up to the mountain
      const s = 700 + i * 31 + Math.round(x * 3 + z * 7);
      if (z > 3) stamp(mb, wall(L * 0.97, z > 12 ? 0.62 : 0.8, s, 0.35), { p: [x, y, z], yaw });
      else if (z > -7) { if (rnd() > 0.22) stamp(mb, wall(L * 0.9, 0.78, s, 0.95), { p: [x, y, z], yaw }); else stamp(mb, stakes(L * 0.8, 1.1, s), { p: [x, y, z], yaw }); }
      else if (i % 2) stamp(mb, stakes(L * 0.86, 1.5, s), { p: [x, y, z], yaw: yaw + (rnd() - 0.5) * 0.2 });
      else stamp(mb, shards(1.3 + rnd() * 0.9, s, 4), { p: [x, y - 0.05, z] });
    }
  };
  run(minX - off, maxZ + off, maxX + off, maxZ + off, 0); run(minX - off, minZ - off, maxX + off, minZ - off, 0);
  run(minX - off, minZ - off, minX - off, maxZ + off, Math.PI / 2); run(maxX + off, minZ - off, maxX + off, maxZ + off, Math.PI / 2);
  // Standards on the corners and mid-walls: whose ground is it?
  const flag = (x: number, z: number, yaw: number, foe: boolean, k: number) => stamp(mb, foe ? warBanner(3.6 * k, Math.round(x * 5 + z)) : banner(3.4 * k, Math.round(x * 5 + z), { field: x < 0 ? PAL.teal : PAL.crimson }), { p: [x, h(x, z), z], yaw, tilt: [0, (rnd() - 0.5) * 0.08] });
  flag(-4.3, 16.75, 0.1, false, 1.1); flag(4.3, 16.75, -0.1, false, 1.1);
  flag(-16.7, 16.7, 2.4, false, 1); flag(16.7, 16.7, -2.4, false, 1); flag(-16.7, 6.4, Math.PI / 2, false, 0.95); flag(16.7, 6.4, -Math.PI / 2, false, 0.95);
  flag(-16.8, -10.5, Math.PI / 2, true, 1); flag(16.8, -10.5, -Math.PI / 2, true, 1);
}

/** Behind the spawn: a lived-in edge of friendly country. */
function homeSide(mb: MeshBuilder, h: H): void {
  const at = (x: number, z: number, y = 0) => [x, h(x, z) + y, z] as const;
  stamp(mb, lanternPost(2.7), { p: at(3.3, 18.6), yaw: 2.6 }); stamp(mb, lanternPost(2.7), { p: at(-3.0, 21.5), yaw: 0.4 });
  stamp(mb, tree(6.2, 31), { p: at(-9.5, 25), yaw: 1 }); stamp(mb, tree(5.4, 32, AUTUMN), { p: at(11, 27), yaw: 2 }); stamp(mb, tree(7, 33), { p: at(21.5, 14), yaw: 4 }); stamp(mb, tree(6.4, 34, AUTUMN), { p: at(-22, 15), yaw: 5 }); stamp(mb, tree(5.8, 35), { p: at(-21, 4), yaw: 3 });
  for (const [x, z, s] of [[-6, 18.5, 1], [7.5, 18.9, 2], [-18.6, 11, 3], [18.8, 9, 4], [14, 19, 5], [-14, 18.8, 6]] as const) stamp(mb, bush(0.75 + (s % 3) * 0.16, s * 9), { p: at(x, z) });
}

/** The enemy camp: braziers framing the gap, tents behind, everything leaning at the players. */
function warCamp(mb: MeshBuilder, h: H): void {
  const at = (x: number, z: number, y = 0) => [x, h(x, z) + y, z] as const;
  for (const s of [-1, 1]) {
    stamp(mb, brazier(1.25, 60 + s), { p: at(s * 3.7, -16.9) }); stamp(mb, brazier(1.05, 64 + s), { p: at(s * 11.5, -17.2) });
    stamp(mb, warBanner(5.4, 70 + s), { p: at(s * 5.4, -17.4), yaw: -s * 0.15, tilt: [0.05, s * 0.03] });
    stamp(mb, shards(4.6, 80 + s, 6), { p: at(s * 8.3, -18.6, -0.2), yaw: s });
    stamp(mb, stakes(3.4, 1.7, 85 + s), { p: at(s * 7.4, -20.5), yaw: s * 0.4 });
  }
  stamp(mb, tent(2.1, 3.1, 91), { p: at(-11.5, -21.5), yaw: 0.6 }); stamp(mb, tent(1.8, 2.7, 92), { p: at(-6.6, -24.5), yaw: 0.2 }); stamp(mb, tent(2.4, 3.6, 93), { p: at(11.8, -23.2), yaw: -0.5 });
  for (const [x, z, y, i] of [[6.4, -27, 2.2, 2], [-15, -26.5, -0.6, 3], [15.8, -19.8, 0.9, 4], [-3.4, -27, 1.7, 5]] as const) stamp(mb, fissure(5.5 + i, 110 + i, (u, v) => h(x + Math.cos(y) * u + Math.sin(y) * v, z - Math.sin(y) * u + Math.cos(y) * v) - h(x, z)), { p: at(x, z, 0.02), yaw: y });
  stamp(mb, bonePile(94), { p: at(-9.2, -17.6), yaw: 1 }); stamp(mb, bonePile(95), { p: at(9.9, -17.5), yaw: 2 });
  stamp(mb, deadTree(5.4, 96), { p: at(-19.6, -13), yaw: 2 }); stamp(mb, deadTree(6, 97), { p: at(19.4, -17), yaw: 4 }); stamp(mb, deadTree(4.4, 98, 0.26), { p: at(-19, -4.5), yaw: 1 });
  stamp(mb, boulder(1.7, 2.8, 99, 1), { p: at(18.9, -5) }); stamp(mb, shards(3.4, 100, 5), { p: at(-20, -8.5) }); stamp(mb, shards(2.8, 102, 5), { p: at(20.4, -11) });
}

/** Tree line on the hills: pines on our side, snags and glass on theirs. */
function woods(mb: MeshBuilder, h: H, outside: H): void {
  const rnd = mulberry32(777);
  for (let i = 0, tries = 0; i < 74 && tries < 900; tries++) {
    const x = (rnd() - 0.5) * 120, z = (rnd() - 0.5) * 120, d = outside(x, z);
    if (d < 13 || d > 52 || Math.abs(x + 2) < 7) continue;
    const p = [x, h(x, z) - 0.15, z] as const, yaw = rnd() * 6;
    if (z > -2 + (rnd() - 0.5) * 12) stamp(mb, pine(4.2 + rnd() * 4, 300 + i, i % 4 ? undefined : SICKLY, 1), { p, yaw });
    else if (rnd() > 0.45) stamp(mb, deadTree(3.6 + rnd() * 2.6, 300 + i, 0.22, 1), { p, yaw });
    else stamp(mb, shards(1.8 + rnd() * 3.4, 300 + i, 3, false), { p, yaw });
    i++;
  }
}

/** Landmarks past the fog line: the keep we came from, the mountain they came out of. */
function skyline(mb: MeshBuilder, h: H): void {
  const kx = KEEP.x, kz = KEEP.z, ky = h(kx, kz) - 0.8;
  for (const q of keep(1.55, 12)) stamp(mb, q.prop, { p: [kx - q.at[0], ky + q.at[1], kz - q.at[2]], yaw: Math.PI });
  stamp(mb, volcano(58, 47, 5), { p: [14, -3, -148], yaw: 0.1 });
  for (const [x, z, s, i] of [[-26, -84, 25, 1], [-36, -92, 34, 2], [-46, -88, 21, 3], [42, -90, 23, 4], [50, -98, 31, 5], [-64, -70, 18, 6], [66, -66, 20, 7]] as const) stamp(mb, spire(s, 500 + i), { p: [x, h(x, z) - 2, z], yaw: i });
}
