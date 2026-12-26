import * as THREE from 'three';
import { tone } from '../../materials/index.ts';
import { drifted } from '../../materials/way.ts';
import { surfaceId, type Surface } from '../../materials/surfaces.ts';
import type { LightAt } from './light.ts';

/**
 * Big flat stonework: polygons that know which way they look, what they are made of and how much light
 * falls on them. For furniture there is the kit (see things.ts); this is for what is measured in rooms.
 */
export interface Lay {
  /** Paint before light, linear rgb. */
  r: number; g: number; b: number;
  surf: Surface;
}
export interface LitMesh {
  /** Corners in either order: they are turned to look along the normal. x, y, z of each. `shade`: per corner, 1 = as it is. */
  face(p: readonly number[], nx: number, ny: number, nz: number, lay: Lay, room: string, shade?: readonly number[]): void;
  /** The same with a normal for each corner, for round vaults. */
  round(p: readonly number[], n: readonly number[], lay: Lay, room: string, shade?: readonly number[]): void;
  readonly triangles: number;
  build(): THREE.BufferGeometry | null;
}

export function createLitMesh(light: LightAt): LitMesh {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], texN: number[] = [], idx: number[] = [], l = new Float32Array(3);
  const push = (x: number, y: number, z: number, nx: number, ny: number, nz: number, lay: Lay, k: number, room: string): void => {
    light(x, y, z, nx, ny, nz, room, l);
    pos.push(x, y, z); nor.push(nx, ny, nz); col.push(lay.r * l[0]! * k, lay.g * l[1]! * k, lay.b * l[2]! * k);
    texN.push(Math.round(nx * 127), Math.round(ny * 127), Math.round(nz * 127), surfaceId(lay.surf));
  };
  const fan = (p: readonly number[], n: number, nx: number, ny: number, nz: number, base: number): void => {
    // Which way round is it now?
    let ax = 0, ay = 0, az = 0;
    for (let i = 0; i < n; i++) { const a = i * 3, b = ((i + 1) % n) * 3; ax += (p[a + 1]! - p[b + 1]!) * (p[a + 2]! + p[b + 2]!); ay += (p[a + 2]! - p[b + 2]!) * (p[a]! + p[b]!); az += (p[a]! - p[b]!) * (p[a + 1]! + p[b + 1]!); }
    const right = ax * nx + ay * ny + az * nz > 0;
    for (let i = 1; i + 1 < n; i++) if (right) idx.push(base, base + i, base + i + 1); else idx.push(base, base + i + 1, base + i);
  };
  return {
    face(p, nx, ny, nz, lay, room, shade) {
      const n = p.length / 3, base = pos.length / 3;
      for (let i = 0; i < n; i++) push(p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!, nx, ny, nz, lay, shade?.[i] ?? 1, room);
      fan(p, n, nx, ny, nz, base);
    },
    round(p, q, lay, room, shade) {
      const n = p.length / 3, base = pos.length / 3;
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < n; i++) { nx += q[i * 3]!; ny += q[i * 3 + 1]!; nz += q[i * 3 + 2]!; push(p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!, q[i * 3]!, q[i * 3 + 1]!, q[i * 3 + 2]!, lay, shade?.[i] ?? 1, room); }
      fan(p, n, nx, ny, nz, base);
    },
    get triangles() { return idx.length / 3; },
    build() {
      if (!idx.length) return null;
      const geo = new THREE.BufferGeometry(), n = pos.length / 3;
      const at = new THREE.Float32BufferAttribute(pos, 3);
      geo.setAttribute('position', at);
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setAttribute('aFx', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
      // The texture lies in the world, so it carries on over every seam.
      geo.setAttribute('aTex', at);
      geo.setAttribute('aTexN', new THREE.Int8BufferAttribute(texN, 4));
      geo.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
      geo.computeBoundingSphere();
      return geo;
    },
  };
}

/** Cheap repeatable chance from a place: the same stone looks the same in every session. */
export const chance = (x: number, z: number, salt = 0): number => { const s = Math.sin(x * 127.1 + z * 311.7 + salt * 74.7) * 43758.5453; return s - Math.floor(s); };
/** Smooth, roughly 0..1, a few metres wide. */
export const drift = (x: number, z: number): number => 0.5 + 0.25 * Math.sin(x * 0.71 + Math.sin(z * 0.43) * 1.7) + 0.25 * Math.sin(z * 0.83 + Math.sin(x * 0.37) * 2.1);

const cache = new Map<string, THREE.Color>();
const linear = (hex: string): THREE.Color => { let c = cache.get(hex); if (!c) cache.set(hex, c = drifted(tone(hex).clone(), 'stone')); return c; };
/** Between two paints, `t` of the second, times `k`. */
export function mixLay(a: string, b: string, t: number, k: number, surf: Surface, out: Lay): Lay {
  const p = linear(a), q = linear(b);
  out.r = (p.r + (q.r - p.r) * t) * k; out.g = (p.g + (q.g - p.g) * t) * k; out.b = (p.b + (q.b - p.b) * t) * k; out.surf = surf;
  return out;
}
/** Toward a third paint: moss, soot, the line the water left. */
export function stain(lay: Lay, hex: string, t: number): Lay { const c = linear(hex); lay.r += (c.r - lay.r) * t; lay.g += (c.g - lay.g) * t; lay.b += (c.b - lay.b) * t; return lay; }
