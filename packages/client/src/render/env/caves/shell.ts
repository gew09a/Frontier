import * as THREE from 'three';
import { CAVE_CELL, before, behind, caveFloor, caveRoof, type Cave, type CaveSheet, type Mouth } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { chance, drift } from '../dungeon/mesh.ts';
import type { LightAt } from '../dungeon/light.ts';
import { tone } from '../../materials/index.ts';
import { surfaceId } from '../../materials/surfaces.ts';
import type { Rock } from './rock.ts';

/**
 * The rock of a cave: the same sheet of floor and roof heights that feet and lens go by, as one skin. Where the two meet is the foot of the wall,
 * so there is nothing between floor and wall to look through. In true places.
 */
const FINE = 0.25;
/** How rough the skin is, metres. The lens keeps further away than that, and at the foot of the wall it is nothing. */
const ROUGH = 0.09;
const lump = (x: number, y: number, z: number): number => Math.sin(x * 2.3 + y * 1.1) * 0.4 + Math.sin(z * 2.9 - y * 1.7 + x * 0.6) * 0.35 + Math.sin((x - z) * 4.3 + y * 2.2) * 0.25;

/** The sheet has a point every half metre, and between them it goes straight on: good for feet, but a wall that runs across it would come out in steps. So it is drawn rounded off between its points. */
function rounded(c: CaveSheet, h: Float32Array, x: number, z: number): number {
  const u = Math.max(1, Math.min(c.cols - 2.51, (x - c.minX) / CAVE_CELL)), v = Math.max(1, Math.min(c.rows - 2.51, (z - c.minZ) / CAVE_CELL)), i = Math.round(u), j = Math.round(v), p = u - i, q = v - j;
  const a = 0.5 * (0.5 - p) ** 2, b = 0.75 - p * p, d = 0.5 * (0.5 + p) ** 2, row = (k: number): number => h[k - 1]! * a + h[k]! * b + h[k + 1]! * d, k = j * c.cols + i;
  return row(k - c.cols) * 0.5 * (0.5 - q) ** 2 + row(k) * (0.75 - q * q) + row(k + c.cols) * 0.5 * (0.5 + q) ** 2;
}
export const drawnFloor = (c: CaveSheet, x: number, z: number): number => rounded(c, c.floor, x, z), drawnRoof = (c: CaveSheet, x: number, z: number): number => rounded(c, c.roof, x, z);

/** `light`: what is painted on. `day`: what daylight gives on top of it while it is day. */
export function* shellSteps(cave: Cave, light: LightAt, day: LightAt, mouths: readonly Mouth[], land: (x: number, z: number) => number, of: Rock): Steps<THREE.BufferGeometry[]> {
  const CHALK = of.stone.map((c) => tone(c).clone()) as [THREE.Color, THREE.Color, THREE.Color], TRODDEN = tone(of.trodden).clone(), DAMP = tone(of.damp).clone(), SOIL = tone(of.soil).clone();
  const { sheet: c } = cave, wide = (c.cols - 1) / 2, deep = (c.rows - 1) / 2, cols = Math.round(wide / FINE) + 1, rows = Math.round(deep / FINE) + 1, out: THREE.BufferGeometry[] = [];
  const gap = (x: number, z: number): number => drawnRoof(c, x, z) - drawnFloor(c, x, z);
  /** So far in it that rounding off changes nothing. */
  const rock = (x: number, z: number): boolean => caveRoof(c, x, z) - caveFloor(c, x, z) < -3;
  // By pieces of the map, so that what is behind one's back is not drawn.
  const CHUNK = 72, L = new Float32Array(3), D = new Float32Array(3), paint = new THREE.Color();
  const total = Math.ceil((rows - 1) / CHUNK) * Math.ceil((cols - 1) / CHUNK) + 1;
  let done = 0;
  for (let cj = 0; cj < rows - 1; cj += CHUNK) for (let ci = 0; ci < cols - 1; ci += CHUNK) {
    const pos: number[] = [], nor: number[] = [], col: number[] = [], sun: number[] = [], texN: number[] = [], idx: number[] = [], known = new Map<number, number>();
    /** A corner of the skin: `up` the floor, else the roof. `key` tells the same one again. */
    const corner = (x: number, z: number, up: boolean, key: number): number => {
      const k = key * 2 + (up ? 1 : 0), was = known.get(k); if (was !== undefined) return was;
      const f = up ? drawnFloor : drawnRoof, g = Math.max(0, gap(x, z)), e = 0.22, dx = (f(c, x + e, z) - f(c, x - e, z)) / (2 * e), dz = (f(c, x, z + e) - f(c, x, z - e)) / (2 * e), s = Math.min(1, 3.2 / (Math.hypot(dx, dz) || 1)), l = Math.hypot(dx * s, 1, dz * s), n = up ? 1 : -1;
      const nx = (-dx * s * n) / l, ny = n / l, nz = (-dz * s * n) / l, m0 = mouths.find((k) => k.from === 0 && Math.abs(x - k.x) < 12 && Math.abs(z - k.z) < 12), top = m0 ? land(x, z) : Infinity, b = m0 ? behind(m0, x, z) : 99;
      // Where the hill is cut open its edge has to lie exactly where the shader of the land thinks it does; and before the line the floor runs out into the grass.
      let raw = f(c, x, z); if ((up || g < 0.05) && b < 0.9 && top < raw) raw += (top + 0.045 - raw) * Math.min(1, (0.9 - b) / 1.2);
      const keep = Math.min(1, g / 0.9) * Math.min(1, Math.abs(top - raw) / 1.2), r = up ? 0 : ROUGH * keep * lump(x, raw, z), px = x + nx * r, py = raw + ny * r, pz = z + nz * r;
      light(px, py, pz, nx, ny, nz, '', L); day(px, py, pz, nx, ny, nz, '', D);
      const q = chance(Math.round(x * 1.3), Math.round(z * 1.3)), m = drift(x * 0.9 + py, z * 0.9 - py * 0.6);
      paint.copy(CHALK[0]).lerp(q > 0.5 ? CHALK[2] : CHALK[1], Math.abs(q - 0.5) * 1.3);
      if (up) paint.lerp(TRODDEN, 0.35 + 0.5 * Math.min(1, g / 2.4)); else paint.lerp(DAMP, Math.max(0, m - 0.6) * 1.1);
      // Under the turf the chalk is not chalk yet, and what the rain has washed in lies on the floor behind the opening.
      if (m0) { const turf = 1 - Math.min(1, Math.max(0, (top - py) / 1.9)), sill = up ? 1 - Math.min(1, Math.max(0, b / 5)) : 0; paint.lerp(SOIL, Math.min(0.92, Math.max(turf * (up ? 0.6 : 1) * (0.7 + 0.5 * m), sill * (0.65 + 0.5 * m)))); }
      // Dirt and shade where floor and wall meet, and in every hollow.
      const shade = (0.62 + 0.38 * Math.min(1, g / 1.3)) * (1 - 0.16 * Math.max(0, up ? 0 : -lump(x, raw, z)));
      const i = pos.length / 3; known.set(k, i); pos.push(px, py, pz); nor.push(nx, ny, nz); col.push(paint.r * L[0]! * shade, paint.g * L[1]! * shade, paint.b * L[2]! * shade); sun.push(D[0]! / L[0]!, D[1]! / L[1]!, D[2]! / L[2]!);
      texN.push(Math.round(nx * 127), Math.round(ny * 127), Math.round(nz * 127), surfaceId(up ? 'earth' : 'stone'));
      return i;
    };
    for (let j = cj; j < Math.min(rows - 1, cj + CHUNK); j++, yield done / total) for (let i = ci; i < Math.min(cols - 1, ci + CHUNK); i++) {
      if (rock(c.minX + (i + 0.5) * FINE, c.minZ + (j + 0.5) * FINE)) continue;
      const at = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const, x = (a: number): number => c.minX + a * FINE, z = (b: number): number => c.minZ + b * FINE, g = at.map(([a, b]) => gap(x(a), z(b)));
      if (g.every((v) => v <= 0)) continue;
      if (mouths.every((m) => m.from === 0) && mouths.some((m) => { return before(m, x(i), z(j)) && behind(m, x(i), z(j)) < -1.4; })) continue;
      // Round the open part of the square, cut where floor and roof meet.
      const ring: { x: number; z: number; key: number }[] = [];
      for (let k = 0; k < 4; k++) {
        const [a, b] = at[k]!, [a2, b2] = at[(k + 1) % 4]!, g0 = g[k]!, g1 = g[(k + 1) % 4]!;
        if (g0 > 0) ring.push({ x: x(a), z: z(b), key: (b * cols + a) * 3 });
        if (g0 > 0 !== g1 > 0) { let lo = 0, hi = 1; for (let n = 0; n < 9; n++) { const t = (lo + hi) / 2; if (gap(x(a) + (x(a2) - x(a)) * t, z(b) + (z(b2) - z(b)) * t) > 0 === g0 > 0) lo = t; else hi = t; } const t = (lo + hi) / 2, e0 = Math.min(b, b2) * cols + Math.min(a, a2); ring.push({ x: x(a) + (x(a2) - x(a)) * t, z: z(b) + (z(b2) - z(b)) * t, key: e0 * 3 + (a === a2 ? 1 : 2) }); }
      }
      if (ring.length < 3) continue;
      const lo = ring.map((p) => corner(p.x, p.z, true, p.key)), hi = ring.map((p) => corner(p.x, p.z, false, p.key));
      for (let k = 1; k + 1 < ring.length; k++) { idx.push(lo[0]!, lo[k + 1]!, lo[k]!); idx.push(hi[0]!, hi[k]!, hi[k + 1]!); }
    }
    done++;
    if (!idx.length) continue;
    const geo = new THREE.BufferGeometry(), n = pos.length / 3, p = new THREE.Float32BufferAttribute(pos, 3);
    geo.setAttribute('position', p); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('aDay', new THREE.Float32BufferAttribute(sun, 3)); geo.setAttribute('aFx', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('aTex', p); geo.setAttribute('aTexN', new THREE.Int8BufferAttribute(texN, 4));
    geo.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1)); geo.computeBoundingSphere();
    out.push(geo);
  }
  return out;
}

const CUT_M = 26, CUT_N = 104;
export interface Cut { map: THREE.DataTexture; x: number; z: number; size: number }
/** Round a mouth: where the cave has air and where the hill is, for the two shaders that have to agree about it (dungeon/material.ts). Heights over `base`. */
export function* cutSteps(cave: Cave, m: Mouth, land: (x: number, z: number) => number, base: number): Steps<Cut> {
  const x0 = m.x - CUT_M / 2, z0 = m.z - CUT_M / 2, data = new Uint16Array(CUT_N * CUT_N * 4), h = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < CUT_N; j++, yield j / CUT_N) for (let i = 0; i < CUT_N; i++) {
    const x = x0 + ((i + 0.5) * CUT_M) / CUT_N, z = z0 + ((j + 0.5) * CUT_M) / CUT_N, k = (j * CUT_N + i) * 4;
    data[k] = h(drawnFloor(cave.sheet, x, z) - base); data[k + 1] = h(drawnRoof(cave.sheet, x, z) - base); data[k + 2] = h(land(x, z) - base); data[k + 3] = h(behind(m, x, z));
  }
  const map = new THREE.DataTexture(data, CUT_N, CUT_N, THREE.RGBAFormat, THREE.HalfFloatType);
  map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
  return { map, x: x0, z: z0, size: CUT_M };
}
