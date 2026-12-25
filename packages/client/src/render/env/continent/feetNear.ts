import * as THREE from 'three';
import { CELL_M, type ScatterProp } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { FEET_IN, FEET_OUT, footDistance, footOf, trunkOf, type Foot } from '../feet.ts';
import { structureFeed } from './feed.ts';

/**
 * Where trunks, rocks and walls meet the ground around the player, half a metre to a point: the same picture as Briarvale has of
 * all of itself (feet.ts), made anew every few dozen paces, a slice at a time, and swapped in when it is done.
 */
const N = 352, CELL = 0.5, SIDE = N * CELL, SHIFT = 26;
export const feetUniforms = { uFeet: { value: null as THREE.Texture | null }, /** Corner, and one over the side. */ uFeetAt: { value: new THREE.Vector4(1e6, 1e6, 1 / SIDE, 0) } };
export const FEET_NEAR_GLSL = /* glsl */`
uniform sampler2D uFeet;
uniform vec4 uFeetAt;
vec3 feetAt( vec2 p ) {
  vec2 q = ( p - uFeetAt.xy ) * uFeetAt.z;
  if ( min( q.x, q.y ) < 0.004 || max( q.x, q.y ) > 0.996 ) return vec3( ${FEET_OUT.toFixed(1)}, 0.0, 0.0 );
  vec3 f = textureLod( uFeet, q, 0.0 ).rgb; return vec3( f.r * ${(FEET_IN + FEET_OUT).toFixed(1)} - ${FEET_IN.toFixed(1)}, f.g, f.b );
}
`;
export interface FeetNear { update(x: number, z: number): void; work(until: number): boolean; /** Something was built, felled or has grown. */ stale(): void; dispose(): void }

export function createFeetNear(trees: (cx: number, cz: number) => readonly ScatterProp[]): FeetNear {
  const back = new Uint8Array(N * N * 4), data = new Uint8Array(back.length), t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat), at = feetUniforms.uFeetAt.value;
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; feetUniforms.uFeet.value = t; at.set(1e6, 1e6, 1 / SIDE, 0);
  let job: Steps<{ x0: number; z0: number }> | null = null, old = true, px = 0, pz = 0;
  const stamp = (f: Foot, x0: number, z0: number): void => {
    const reach = (f.round ? f.hx : Math.hypot(f.hx, f.hz)) + FEET_OUT, c = Math.cos(f.yaw), n = Math.sin(f.yaw), wild = f.wild * 255;
    const c0 = Math.max(0, Math.floor((f.x - reach - x0) / CELL)), c1 = Math.min(N - 1, Math.ceil((f.x + reach - x0) / CELL)), r0 = Math.max(0, Math.floor((f.z - reach - z0) / CELL)), r1 = Math.min(N - 1, Math.ceil((f.z + reach - z0) / CELL));
    for (let r = r0; r <= r1; r++) for (let q = c0; q <= c1; q++) {
      const x = x0 + (q + 0.5) * CELL, z = z0 + (r + 0.5) * CELL, i = (r * N + q) * 4, v = Math.max(0, Math.min(255, Math.round(((footDistance(f, x, z) + FEET_IN) / (FEET_IN + FEET_OUT)) * 255)));
      if (v < back[i]!) { back[i] = v; back[i + 1] = wild; }
      if (f.bare && footDistance(f, x, z) < f.bare) back[i + 2] = 255;
      if (f.door) { const dx = x - f.x, dz = z - f.z, out = dx * n + dz * c - f.hz, along = Math.abs(dx * c - dz * n); if (out > -0.6 && out < 2.4 && along < f.door + 0.4) back[i + 2] = Math.max(back[i + 2]!, 255 * Math.min(1, (f.door + 0.4 - along) / 0.4)); }
    }
  };
  function* draw(cx: number, cz: number): Steps<{ x0: number; z0: number }> {
    const x0 = Math.round((cx - SIDE / 2) / CELL) * CELL, z0 = Math.round((cz - SIDE / 2) / CELL) * CELL, a = Math.floor((x0 - 4) / CELL_M), b = Math.floor((x0 + SIDE + 4) / CELL_M), c = Math.floor((z0 - 4) / CELL_M), d = Math.floor((z0 + SIDE + 4) / CELL_M);
    for (let i = 0; i < back.length; i += 4) { back[i] = 255; back[i + 1] = back[i + 2] = 0; back[i + 3] = 255; }
    yield 0;
    let n = 0;
    for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) {
      for (const p of trees(i, j)) { stamp(trunkOf(p), x0, z0); if (++n % 24 === 0) yield 0.4; }
      for (const s of structureFeed.all()) for (const p of s.structures(i, j)) { for (const f of footOf(p)) stamp(f, x0, z0); if (++n % 12 === 0) yield 0.7; }
    }
    return { x0, z0 };
  }
  const self: FeetNear = {
    update(x, z) { px = x; pz = z; if (!job && (old || Math.abs(at.x + SIDE / 2 - x) > SHIFT || Math.abs(at.y + SIDE / 2 - z) > SHIFT)) { old = false; job = draw(x, z); } },
    work(until) {
      while (job) {
        const s = job.next();
        if (s.done) { data.set(back); t.needsUpdate = true; at.set(s.value.x0, s.value.z0, 1 / SIDE, 0); job = null; self.update(px, pz); }
        if (performance.now() > until) return true;
      }
      return false;
    },
    stale() { old = true; },
    dispose() { t.dispose(); feetUniforms.uFeet.value = null; },
  };
  return self;
}
