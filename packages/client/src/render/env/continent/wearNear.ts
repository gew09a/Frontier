import * as THREE from 'three';
import { CELL_M } from '@frontier/shared';
import { structureFeed } from './feed.ts';
import type { Labour } from './labour.ts';
import { WEAR_CELL, WEAR_M, WEAR_N, newWear, traceOf, type WearOut } from './wear.ts';

/**
 * The picture of worn ground round the player (wear.ts says what is in it): ordered from the helper thread when he has gone far
 * enough or something was built, and swapped in when it is there. All this side does is to write down what stands round about.
 */
/** Made again when he is this far off its middle: beyond the rim it holds for another hundred metres and more. */
const SHIFT = 56;
/** Towns come house by house: so long it has to have been quiet. */
const QUIET_MS = 700, PATIENCE_MS = 5000;
const nothing = (): THREE.DataTexture => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; };
export const wearUniforms = { uWear: { value: nothing() as THREE.Texture }, /** Corner, and one over the side. */ uWearAt: { value: new THREE.Vector4(1e6, 1e6, 1 / WEAR_M, 0) } };
/** Trodden, rubble, soot and drift at a point, 0..1 each. Beyond the picture nothing, and towards its rim less and less. */
export const WEAR_GLSL = /* glsl */`
uniform sampler2D uWear;
uniform vec4 uWearAt;
vec4 wearAt( vec2 p ) {
  vec2 q = ( p - uWearAt.xy ) * uWearAt.z, e = abs( q - 0.5 ); float in_ = 1.0 - smoothstep( 0.40, 0.49, max( e.x, e.y ) );
  return in_ > 0.0 ? textureLod( uWear, q, 0.0 ) * in_ : vec4( 0.0 );
}
`;
export interface WearNear {
  update(x: number, z: number): void;
  /** At once, whatever has been: for somebody who has just arrived and waits. */
  order(x: number, z: number): void;
  /** Something was built or burnt down. */
  stale(): void;
  readonly waiting: boolean;
  dispose(): void;
}

export function createWearNear(labour: Labour): WearNear {
  let spare: WearOut = newWear(), shown = new Uint8Array(spare.px.length) as Uint8Array<ArrayBuffer>, next: { x: number; z: number } | null = null, under = false, old = true, since = 0, last = 0, gone = false;
  const t = new THREE.DataTexture(shown, WEAR_N, WEAR_N, THREE.RGBAFormat), at = wearUniforms.uWearAt.value;
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; wearUniforms.uWear.value = t; at.set(1e6, 1e6, 1 / WEAR_M, 0);
  const order = (cx: number, cz: number): void => {
    const x0 = Math.round((cx - WEAR_M / 2) / WEAR_CELL) * WEAR_CELL, z0 = Math.round((cz - WEAR_M / 2) / WEAR_CELL) * WEAR_CELL, kinds: string[] = [], of = new Map<string, number>(), list: number[] = [], far = 48;
    for (let j = Math.floor((z0 - far) / CELL_M); j <= Math.floor((z0 + WEAR_M + far) / CELL_M); j++) for (let i = Math.floor((x0 - far) / CELL_M); i <= Math.floor((x0 + WEAR_M + far) / CELL_M); i++) for (const s of structureFeed.all()) for (const b of s.structures(i, j, true)) {
      let k = of.get(b.kind); if (k === undefined) { of.set(b.kind, (k = kinds.length)); kinds.push(b.kind); traceOf(b.kind); }
      list.push(k, b.x, b.z, b.yaw, b.s);
    }
    under = true;
    labour.ask({ k: 'wear', o: { x0, z0, kinds, things: Float32Array.from(list) }, out: spare }, (a) => {
      under = false; if (gone) return;
      // The two change places: what was shown is what the next one is written into.
      spare = { px: shown }; shown = a.px as Uint8Array<ArrayBuffer>; t.image.data = shown; t.needsUpdate = true; at.set(x0, z0, 1 / WEAR_M, 0);
      if (next) { const { x, z } = next; next = null; order(x, z); }
    });
  };
  return {
    get waiting() { return under; },
    update(x, z) {
      if (under) return; const now = performance.now(), far = Math.max(Math.abs(at.x + WEAR_M / 2 - x), Math.abs(at.y + WEAR_M / 2 - z)) > SHIFT;
      if (far || (old && (now - last > QUIET_MS || now - since > PATIENCE_MS))) { old = false; order(x, z); }
    },
    order(x, z) { old = false; if (under) next = { x, z }; else order(x, z); },
    stale() { last = performance.now(); if (!old) since = last; old = true; },
    dispose() { gone = true; t.dispose(); wearUniforms.uWear.value = nothing(); at.set(1e6, 1e6, 1 / WEAR_M, 0); },
  };
}
