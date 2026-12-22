import * as THREE from 'three';
import type { Steps } from '../../../steps.ts';
import { FRONTIER_BOUNDS as B, ashAt, frontierHeight, mulberry32 } from '@frontier/shared';
import { PAL, tone as hex, toonWorldMaterial } from '../../materials/index.ts';
import { createMeshBuilder, rock } from '../../materials/geo/index.ts';
import { stamp, volcano } from '../kit/index.ts';
import { KIT } from '../kit/structures.ts';
import { fbm, jitter, noise2, smoothstep } from '../noise.ts';
import { baseTone } from './ground.ts';

/** Everything past the playable bounds: framing ranges on all sides and the mountain the war comes from. */
export const VOLCANO = { x: 0, z: -570, r: 225, h: 262 };
const EXTENT = 330;

const outside = (x: number, z: number) => Math.hypot(Math.max(B.minX - x, 0, x - B.maxX), Math.max(B.minZ - z, 0, z - B.maxZ));

function height(x: number, z: number): number {
  const d = outside(x, z), cx = Math.min(B.maxX, Math.max(B.minX, x)), cz = Math.min(B.maxZ, Math.max(B.minZ, z)), base = frontierHeight(cx, cz);
  if (d <= 0) return base;
  const north = smoothstep(40, -260, z), south = smoothstep(180, 300, z);
  // A scarp right at the border says "this far", then real mountains stack up behind it.
  const scarp = smoothstep(1, 16, d) * (3.5 + 6 * noise2(x * 0.05, z * 0.05)), rise = smoothstep(8, 190, d);
  const ridge = Math.pow(1 - Math.abs(noise2(x * 0.0115 + 5, z * 0.0115 - 3) * 2 - 1), 1.5) * 0.75 + fbm(x * 0.03, z * 0.03) * 0.4;
  // The northern range opens like a gate so nothing hides the volcano's foot.
  const gap = 1 - 0.8 * Math.exp(-((x / 110) ** 2)) * smoothstep(-300, -360, z);
  return base * (1 - rise) + scarp * gap + rise * ridge * (78 - 38 * south + 34 * north) * gap;
}

export interface Skyline { readonly object: THREE.Group; dispose(): void }

export function* skylineSteps(): Steps<Skyline> {
  const object = new THREE.Group(), geos: THREE.BufferGeometry[] = [], mat = toonWorldMaterial();
  object.name = 'skyline';
  const add = (g: THREE.BufferGeometry, name: string) => { geos.push(g); const m = new THREE.Mesh(g, mat); m.name = name; m.matrixAutoUpdate = false; object.add(m); return m; };

  const line = (min: number, max: number): number[] => {
    const out: number[] = []; const n = Math.round((max - min) / 10);
    for (let i = 0; i <= n; i++) out.push(min + ((max - min) * i) / n);
    for (let step = 8, a = min, b = max; b < max + EXTENT; step = Math.min(44, step * 1.32)) { a -= step; b += step; out.unshift(a); out.push(b); }
    return out;
  };
  const xs = line(B.minX, B.maxX), zs = line(B.minZ, B.maxZ);
  const pt = (i: number, j: number): [number, number, number] => {
    let x = xs[i]!, z = zs[j]!;
    const d = outside(x, z);
    if (d > 4) { const k = Math.min(16, d * 0.34); x += jitter(x, z, 1) * k; z += jitter(xs[i]!, z, 2) * k; }
    return [x, height(x, z), z];
  };
  const inside = (a: number, b: number, lo: number, hi: number) => a >= lo - 0.01 && b <= hi + 0.01;
  const c = new THREE.Color(), t = new THREE.Color();
  // One mesh per side, so three of the four are normally culled.
  const sides: Record<'n' | 's' | 'w' | 'e', number[]> = { n: [], s: [], w: [], e: [] };
  for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i + 1 < xs.length; i++) {
    if (i === 0) yield (0.5 * j) / zs.length;
    const x0 = xs[i]!, x1 = xs[i + 1]!, z0 = zs[j]!, z1 = zs[j + 1]!;
    if (inside(x0, x1, B.minX, B.maxX) && inside(z0, z1, B.minZ, B.maxZ)) continue;
    const list = sides[z1 <= B.minZ + 0.01 ? 'n' : z0 >= B.maxZ - 0.01 ? 's' : x0 < 0 ? 'w' : 'e'];
    const a = pt(i, j), b = pt(i + 1, j), d = pt(i, j + 1), e = pt(i + 1, j + 1);
    list.push(...(jitter(x0, z0, 4) > 0 ? [...a, ...d, ...e, ...a, ...e, ...b] : [...a, ...d, ...b, ...b, ...d, ...e]));
  }
  for (const [name, list] of Object.entries(sides)) {
    const n = list.length, pos = Float32Array.from(list), nor = new Float32Array(n), col = new Float32Array(n), fx = new Float32Array(n);
    for (let o = 0; o < n; o += 9) {
      const ux = pos[o + 3]! - pos[o]!, uy = pos[o + 4]! - pos[o + 1]!, uz = pos[o + 5]! - pos[o + 2]!, vx = pos[o + 6]! - pos[o]!, vy = pos[o + 7]! - pos[o + 1]!, vz = pos[o + 8]! - pos[o + 2]!;
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      const cx = (pos[o]! + pos[o + 3]! + pos[o + 6]!) / 3, cy = (pos[o + 1]! + pos[o + 4]! + pos[o + 7]!) / 3, cz = (pos[o + 2]! + pos[o + 5]! + pos[o + 8]!) / 3, ash = ashAt(cx, cz), slope = 1 - y;
      baseTone(cx, cz, 0, c, t);
      c.lerp(hex(ash > 0.5 ? '#4b3d49' : '#8d8069'), smoothstep(0.1, 0.32, slope) * 0.9);
      if (ash < 0.45) c.lerp(hex('#efe6d6'), smoothstep(52, 66, cy + (noise2(cx * 0.05, cz * 0.05) - 0.5) * 16) * 0.9);
      const k = 1 + jitter(cx, cz, 3) * 0.12;
      for (let q = 0; q < 9; q += 3) { nor[o + q] = x; nor[o + q + 1] = y; nor[o + q + 2] = z; col[o + q] = c.r * k; col[o + q + 1] = c.g * k; col[o + q + 2] = c.b * k; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aFx', new THREE.BufferAttribute(fx, 3));
    g.computeBoundingSphere();
    add(g, `range-${name}`);
    yield 0.7;
  }

  // Woods and snags on the slopes, silhouette models only.
  const mb = createMeshBuilder(), r = mulberry32(5150);
  for (let i = 0, tries = 0; i < 150 && tries < 4000; tries++) {
    const x = (r() - 0.5) * 620, z = -25 + (r() - 0.5) * 760, d = outside(x, z);
    if (d < 6 || d > 95 || (z < B.minZ && Math.abs(x) < 70)) continue;
    const ash = ashAt(x, z), kind = ash > 0.55 ? (r() < 0.6 ? 'deadtree' : 'obsidian') : r() < 0.75 ? 'pine' : 'tree', e = KIT[kind];
    stamp(mb, e.build(i % e.variants, 1), { p: [x, height(x, z) - 0.6, z], yaw: r() * 6, scale: 1.2 + r() * 1.1 });
    i++;
  }
  add(mb.build(false), 'slope-woods');

  const v = createMeshBuilder();
  stamp(v, volcano(VOLCANO.r, VOLCANO.h, 5), { p: [VOLCANO.x, -14, VOLCANO.z], yaw: -0.12 });
  // Ash column: a stack of faceted billows lit from below, leaning with the wind.
  for (let i = 0; i < 15; i++) {
    const k = i / 14, y = VOLCANO.h - 22 + k * 330, s = 30 + k * 74 + r() * 14;
    v.place(rock(r, s, { detail: 1, cuts: 2, rough: 0.16, squash: [1.15, 0.8, 1] }), { c: (f) => (f.ny < -0.1 && k < 0.42 ? (k < 0.16 ? PAL.emberHot : '#c9542e') : f.ny > 0.35 ? '#7a6570' : '#51434f'), glow: (f) => (f.ny < -0.1 && k < 0.42 ? 0.8 - k * 1.5 : 0), v: 0.07, top: 0.14 }, { p: [VOLCANO.x + k * k * 190 + (r() - 0.5) * 34, y, VOLCANO.z + (r() - 0.5) * 34] });
  }
  add(v.build(false), 'volcano');
  return { object, dispose() { for (const g of geos) g.dispose(); } };
}
