import * as THREE from 'three';
import { DECAL_FRAG, DECAL_GRID, DECAL_VERT, DECAL_VERTS } from './decalShader.ts';
import { effectUniforms, instanceBuffer, paintBlending } from './glsl.ts';

/** Shader branches. 0-3 are telegraphs, see shapeParams(). */
export const DecalStyle = { shock: 4, scorch: 5, ice: 6, bless: 7, blade: 8, sigil: 9 } as const;
export type DecalStyleName = keyof typeof DecalStyle;

/** Lift above the ground in metres; the shader pulls depth a little further. */
const LIFT = 0.045;
export const DECAL_SLOTS = 44;
const RESERVED = 14;
export const DECAL_TRIANGLES = DECAL_GRID * DECAL_GRID * 2;

/**
 * Everything painted on the ground, in one draw call. Each decal owns a row of a small float
 * texture with the terrain height under each of its vertices, so patches of any size follow any
 * zone's ground without the CPU touching geometry per frame.
 */
export interface Decals {
  readonly object: THREE.Mesh;
  /** Reserve a patch. Returns a slot or -1. Decoration may not take the last ones: those are for warnings. */
  claim(essential?: boolean): number;
  release(slot: number): void;
  /** Sample the ground under a patch. Call on spawn, and again only if it moved. */
  settle(slot: number, x: number, z: number, yaw: number, halfX: number, halfZ: number, offZ: number): void;
  /** Draw a settled patch this frame. */
  put(slot: number, style: number, p0: number, p1: number, p2: number, ramp: number, stage: number, progress: number, gone: number, flash: number, alpha: number, seed: number, add: number): void;
  flush(): void;
  readonly count: number;
  dispose(): void;
}

export function createDecals(groundHeight: (x: number, z: number) => number): Decals {
  const geo = new THREE.InstancedBufferGeometry();
  const pos = new Float32Array(DECAL_VERTS * 3), ids = new Float32Array(DECAL_VERTS), idx: number[] = [], n = DECAL_GRID + 1;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = j * n + i;
    pos[v * 3] = (i / DECAL_GRID) * 2 - 1; pos[v * 3 + 2] = (j / DECAL_GRID) * 2 - 1;
    ids[v] = v;
    // Alternate diagonals, so radial shapes do not pick up a bias.
    if (i < DECAL_GRID && j < DECAL_GRID) idx.push(...((i + j) % 2 ? [v, v + n, v + 1, v + 1, v + n, v + n + 1] : [v, v + n, v + n + 1, v, v + n + 1, v + 1]));
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aIndex', new THREE.BufferAttribute(ids, 1));
  geo.setIndex(idx);
  const buf = instanceBuffer(geo, DECAL_SLOTS, [['iCentre', 4], ['iPatch', 4], ['iShape', 4], ['iLook', 4], ['iMore', 4]]);

  const heights = new Float32Array(DECAL_VERTS * DECAL_SLOTS);
  const tex = new THREE.DataTexture(heights, DECAL_VERTS, DECAL_SLOTS, THREE.RedFormat, THREE.FloatType);
  tex.needsUpdate = true;
  const mat = paintBlending(new THREE.ShaderMaterial({ name: 'vfx-decal', vertexShader: DECAL_VERT, fragmentShader: DECAL_FRAG, uniforms: effectUniforms({ uHeights: { value: tex } }), fog: true }));
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -1;
  mat.polygonOffsetUnits = -2;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'vfx-decals';
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.visible = false;
  // Under the target ring (2): you must always see whom you have selected.
  mesh.renderOrder = 1;

  const used = new Uint8Array(DECAL_SLOTS);
  const place = new Float32Array(DECAL_SLOTS * 7);
  let drawn = 0, taken = 0;
  return {
    object: mesh,
    claim(essential = false) {
      if (!essential && taken >= DECAL_SLOTS - RESERVED) return -1;
      const s = used.indexOf(0);
      if (s >= 0) { used[s] = 1; taken++; }
      return s;
    },
    release(slot) { if (slot >= 0 && used[slot]) { used[slot] = 0; taken--; } },
    settle(slot, x, z, yaw, halfX, halfZ, offZ) {
      const s = Math.sin(yaw), c = Math.cos(yaw), row = slot * DECAL_VERTS;
      for (let v = 0; v < DECAL_VERTS; v++) {
        const lx = pos[v * 3]! * halfX, lz = pos[v * 3 + 2]! * halfZ + offZ;
        heights[row + v] = groundHeight(x + lx * c + lz * s, z - lx * s + lz * c) + LIFT;
      }
      tex.needsUpdate = true;
      const o = slot * 7;
      place[o] = x; place[o + 2] = z; place[o + 3] = yaw; place[o + 4] = halfX; place[o + 5] = halfZ; place[o + 6] = offZ;
    },
    put(slot, style, p0, p1, p2, ramp, stage, progress, gone, flash, alpha, seed, add) {
      if (slot < 0) return;
      const o = buf.next();
      if (o < 0) return;
      const d = buf.data, k = slot * 7;
      d[o] = place[k]!; d[o + 1] = 0; d[o + 2] = place[k + 2]!; d[o + 3] = place[k + 3]!;
      d[o + 4] = place[k + 4]!; d[o + 5] = place[k + 5]!; d[o + 6] = place[k + 6]!; d[o + 7] = slot;
      d[o + 8] = style; d[o + 9] = p0; d[o + 10] = p1; d[o + 11] = p2;
      d[o + 12] = ramp; d[o + 13] = stage; d[o + 14] = progress; d[o + 15] = gone;
      d[o + 16] = flash; d[o + 17] = alpha; d[o + 18] = seed; d[o + 19] = add;
    },
    flush() { drawn = buf.count; buf.flush(mesh); },
    get count() { return drawn; },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); tex.dispose(); },
  };
}
