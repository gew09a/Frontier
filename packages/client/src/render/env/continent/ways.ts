import * as THREE from 'three';
import type { RoadLine } from '@frontier/shared';
import { noise2, smoothstep } from '../noise.ts';
import type { Steps } from '../../../steps.ts';
import { landUniforms } from './ground.ts';

/**
 * Where people walk, as two pictures for the ground shader: the roads of the whole land, five metres
 * to a pixel, and a sharp one of the surroundings that follows the player and also knows about yards.
 */
export interface Yard { x: number; z: number; r: number; /** 0.34 beaten earth, 0.7 cobbles, 1 paving. */ grade: number }

/** Something that lights the ground around it. */
export interface Lamp { x: number; z: number; r: number }

/** How far from a road's edge the picture still knows about it, and where its shader draws the edge. As in frontier/groundTextures.ts. */
const REACH = 8, EDGE = 2.45;
const FAR_N = 2048, FAR_CELL = 10240 / FAR_N;
const NEAR_N = 512, NEAR_CELL = 1.25, NEAR_M = NEAR_N * NEAR_CELL;
/** The near picture is made again when the player is this far off its middle. */
const SHIFT = 110;

function stamp(m: Uint8Array, n: number, cell: number, x0: number, z0: number, stride: number, a: { x: number; z: number }, b: { x: number; z: number }, half: number, paved: boolean): void {
  // A wider road is the same picture further out: its edge has to land where the shader looks for one.
  const wider = half - EDGE, reach = REACH + wider, dx = b.x - a.x, dz = b.z - a.z, len2 = dx * dx + dz * dz || 1;
  const c0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - reach - x0) / cell)), c1 = Math.min(n - 1, Math.ceil((Math.max(a.x, b.x) + reach - x0) / cell)), r0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - reach - z0) / cell)), r1 = Math.min(n - 1, Math.ceil((Math.max(a.z, b.z) + reach - z0) / cell));
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const x = x0 + (c + 0.5) * cell, z = z0 + (r + 0.5) * cell, k = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / len2)), ex = x - a.x - dx * k, ez = z - a.z - dz * k;
    const v = 255 * Math.min(1, Math.max(0, 1 - (Math.sqrt(ex * ex + ez * ez) - wider) / REACH)), i = (r * n + c) * stride;
    if (v > m[i]!) { m[i] = v; if (stride > 2 && paved) m[i + 2] = Math.max(m[i + 2]!, 178); }
  }
}

export interface Ways {
  /** Around the player. Cheap until he has gone far enough. */
  update(x: number, z: number): void;
  /** Work on the next near picture. True while there is something to do. */
  work(until: number): boolean;
  /** Settled ground has changed: draw the near picture again. */
  setYards(yards: readonly Yard[]): void;
  setLamps(lamps: readonly Lamp[]): void;
  dispose(): void;
}

export function createWays(roads: readonly RoadLine[]): Ways {
  const far = new Uint8Array(FAR_N * FAR_N);
  for (const r of roads) for (let i = 0; i + 1 < r.points.length; i++) stamp(far, FAR_N, FAR_CELL, -5120, -5120, 1, r.points[i]!, r.points[i + 1]!, Math.max(3.4, r.half), false);
  const farT = new THREE.DataTexture(far, FAR_N, FAR_N, THREE.RedFormat, THREE.UnsignedByteType);
  farT.minFilter = THREE.LinearMipmapLinearFilter; farT.magFilter = THREE.LinearFilter; farT.generateMipmaps = true; farT.anisotropy = 4; farT.needsUpdate = true;
  const near = new Uint8Array(NEAR_N * NEAR_N * 4), back = new Uint8Array(near.length), nearT = new THREE.DataTexture(near, NEAR_N, NEAR_N, THREE.RGBAFormat, THREE.UnsignedByteType);
  nearT.minFilter = nearT.magFilter = THREE.LinearFilter; nearT.needsUpdate = true;
  landUniforms.uFar.value = farT; landUniforms.uNear.value = nearT;
  const at = landUniforms.uNearAt.value;
  at.set(1e6, 1e6, NEAR_M, 1 / NEAR_M);
  let yards: readonly Yard[] = [], lamps: readonly Lamp[] = [], px = 1e6, pz = 1e6, job: Steps<{ x0: number; z0: number }> | null = null, stale = true;

  function* draw(cx: number, cz: number): Steps<{ x0: number; z0: number }> {
    const x0 = Math.round((cx - NEAR_M / 2) / NEAR_CELL) * NEAR_CELL, z0 = Math.round((cz - NEAR_M / 2) / NEAR_CELL) * NEAR_CELL, x1 = x0 + NEAR_M, z1 = z0 + NEAR_M;
    back.fill(0);
    yield 0;
    let n = 0;
    for (const r of roads) for (let i = 0; i + 1 < r.points.length; i++) {
      const a = r.points[i]!, b = r.points[i + 1]!, q = REACH + r.half;
      if (Math.max(a.x, b.x) + q < x0 || Math.min(a.x, b.x) - q > x1 || Math.max(a.z, b.z) + q < z0 || Math.min(a.z, b.z) - q > z1) continue;
      stamp(back, NEAR_N, NEAR_CELL, x0, z0, 4, a, b, r.half, r.paved);
      if (++n % 6 === 0) yield 0.4;
    }
    for (const y of yards) {
      const q = y.r + 9;
      if (y.x + q < x0 || y.x - q > x1 || y.z + q < z0 || y.z - q > z1) continue;
      const c0 = Math.max(0, Math.floor((y.x - q - x0) / NEAR_CELL)), c1 = Math.min(NEAR_N - 1, Math.ceil((y.x + q - x0) / NEAR_CELL)), r0 = Math.max(0, Math.floor((y.z - q - z0) / NEAR_CELL)), r1 = Math.min(NEAR_N - 1, Math.ceil((y.z + q - z0) / NEAR_CELL));
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const x = x0 + (c + 0.5) * NEAR_CELL, z = z0 + (r + 0.5) * NEAR_CELL, dx = x - y.x, dz = z - y.z, d = Math.sqrt(dx * dx + dz * dz), i = (r * NEAR_N + c) * 4;
          const rag = ((noise2(x * 0.14, z * 0.14) - 0.5) * 7 + (noise2(x * 0.45, z * 0.45) - 0.5) * 2) * Math.min(1, y.r / 10), on = smoothstep(2.5, -2.5, d - y.r + rag);
          if (on * 255 > back[i + 1]!) back[i + 1] = on * 255;
          if (on > 0.02) back[i + 2] = Math.max(back[i + 2]!, 255 * y.grade);
        }
        if (r % 24 === 0) yield 0.7;
      }
    }
    for (const l of lamps) {
      if (l.x + l.r < x0 || l.x - l.r > x1 || l.z + l.r < z0 || l.z - l.r > z1) continue;
      const c0 = Math.max(0, Math.floor((l.x - l.r - x0) / NEAR_CELL)), c1 = Math.min(NEAR_N - 1, Math.ceil((l.x + l.r - x0) / NEAR_CELL)), r0 = Math.max(0, Math.floor((l.z - l.r - z0) / NEAR_CELL)), r1 = Math.min(NEAR_N - 1, Math.ceil((l.z + l.r - z0) / NEAR_CELL));
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const dx = x0 + (c + 0.5) * NEAR_CELL - l.x, dz = z0 + (r + 0.5) * NEAR_CELL - l.z, d = Math.sqrt(dx * dx + dz * dz) / l.r, i = (r * NEAR_N + c) * 4 + 3; if (d < 1) back[i] = Math.max(back[i]!, 255 * (1 - d) * (1 - d * 0.4)); }
    }
    return { x0, z0 };
  }

  return {
    update(x, z) { px = x; pz = z; if (!job && (stale || Math.abs(at.x + NEAR_M / 2 - x) > SHIFT || Math.abs(at.y + NEAR_M / 2 - z) > SHIFT)) { job = draw(x, z); stale = false; } },
    work(until) {
      while (job) {
        const s = job.next();
        if (s.done) { near.set(back); nearT.needsUpdate = true; at.set(s.value.x0, s.value.z0, NEAR_M, 1 / NEAR_M); job = null; this.update(px, pz); }
        if (performance.now() > until) return true;
      }
      return false;
    },
    setYards(y) { yards = y; stale = true; if (px < 1e5) this.update(px, pz); },
    setLamps(l) { const same = l.length === lamps.length && l.every((q, i) => q.x === lamps[i]!.x && q.z === lamps[i]!.z); if (same) return; lamps = l; stale = true; if (px < 1e5) this.update(px, pz); },
    dispose() { farT.dispose(); nearT.dispose(); landUniforms.uFar.value = landUniforms.uNear.value = null; },
  };
}
