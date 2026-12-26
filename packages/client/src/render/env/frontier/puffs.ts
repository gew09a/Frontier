import * as THREE from 'three';
import { createWorldMaterial, tone, worldUniforms } from '../../materials/index.ts';
import { seeThroughUniforms } from '../../seeThrough.ts';
import { dist, smoothstep } from '../noise.ts';
import type { Item } from './batch.ts';

/**
 * Smoke and dust as soft-edged toon clouds: flat discs of a few lobes facing the camera, three
 * tones each, blended back to front in one draw call. A puff is still only a birth time and a few
 * constants; where it is now is worked out here, because blending needs the order anyway.
 */
/** Chimneys need a few puffs; a burning roof needs a solid column. */
const PER_PLUME = 7, PER_FIRE = 18, MAX_PLUMES = 34, LOOP = 460, DUST = 260, N = LOOP + DUST, /** Of an ordinary chimney; a large fire is seen from further off. */ REACH_M = 170;
/** Floats per drawn puff: centre + size, alpha + seed + heat + turn, tint + spare. */
const STRIDE = 12;

const VERT_PARS = /* glsl */`
attribute vec4 aPuff;
attribute vec4 aLook;
attribute vec4 aTint;
varying vec2 vP;
varying float vDeep;
flat varying vec4 vLook;
`;
const VERT = /* glsl */`
vP = position.xy * 1.08;
vLook = aLook;
vec3 puffRight = vec3( viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0] ), puffUp = vec3( viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1] );
transformed = aPuff.xyz + ( puffRight * position.x + puffUp * position.y ) * aPuff.w * 1.08;
#include <project_vertex>
vDeep = -mvPosition.z;
`;
const FRAG_PARS = /* glsl */`
varying vec2 vP;
varying float vDeep;
flat varying vec4 vLook;
uniform vec4 uSeeThrough;
`;
const FRAG = /* glsl */`
{
  // Six lobes: one in the middle, five round it, melted together so that a column reads as one
  // rolling mass and not as a string of beads.
  float turn = vLook.y + vLook.w, sum = 0.0;
  vec3 n = vec3( 0.0 );
  for ( int i = 0; i < 6; i ++ ) {
    float k = float( i ), h = fract( sin( vLook.y * 12.9898 + k * 78.233 ) * 43758.5453 ), a = turn + k * 1.2566 + h * 0.5;
    vec2 c = i == 5 ? vec2( 0.0 ) : vec2( cos( a ), sin( a ) ) * ( 0.34 + 0.16 * h );
    float r = i == 5 ? 0.66 : 0.34 + 0.16 * h;
    vec2 q = ( vP - c ) / r;
    float d = length( q ), w = exp( ( 1.0 - d ) * r * 13.0 );
    sum += w; n += w * vec3( q, sqrt( max( 0.0, 1.0 - d * d ) ) );
  }
  float cover = smoothstep( 0.02, 0.34, log( sum ) / 13.0 );
  n = normalize( n );
  vec3 sun = normalize( ( viewMatrix * vec4( -0.62, 0.72, 0.5, 0.0 ) ).xyz );
  float t = dot( n, sun ), tone3 = mix( mix( 0.84, 0.97, smoothstep( -0.30, -0.02, t ) ), 1.10, smoothstep( 0.42, 0.66, t ) );
  vec3 paint = diffuseColor.rgb * tone3;
  // Close to the fire the undersides glow.
  paint = mix( paint, vec3( 0.86, 0.23, 0.05 ), vLook.z * smoothstep( 0.05, 0.75, -n.y ) );
  outgoingLight = mix( outgoingLight * tone3, paint, 0.72 );
  // Nothing hangs in front of the lens or between the player and the eye.
  float near = smoothstep( 1.5, 8.0, vDeep );
  if ( uSeeThrough.w > 0.0 ) near = min( near, mix( 0.12, 1.0, smoothstep( 0.7, 1.35, vDeep / max( -uSeeThrough.z, 0.1 ) ) ) );
  diffuseColor.a = cover * vLook.x * near;
  if ( diffuseColor.a < 0.004 ) discard;
}
#include <opaque_fragment>`;

export interface Puffs {
  readonly mesh: THREE.Mesh;
  /** Give the nearest smoking structures their columns. */
  assign(items: Iterable<Item>, x: number, z: number, extra?: readonly Item[]): void;
  /** One dust cloud now. */
  dust(x: number, y: number, z: number, size: number, ash: number): void;
  update(): void;
  dispose(): void;
}

/** Where the picture is taken from: decides the drawing order. Kept by the renderer; a one-frame preview sets it itself. */
export const smokeEye = new THREE.Vector3();

export function createPuffs(): Puffs {
  const geo = new THREE.InstancedBufferGeometry(), four = (a: number[], n: number) => new THREE.Float32BufferAttribute(a, n);
  geo.setAttribute('position', four([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setAttribute('normal', four([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  geo.setAttribute('color', four(new Array(12).fill(1), 3));
  geo.setAttribute('aFx', four(new Array(12).fill(0), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const out = new Float32Array(N * STRIDE), buf = new THREE.InstancedInterleavedBuffer(out, STRIDE, 1);
  buf.setUsage(THREE.DynamicDrawUsage);
  for (const [i, name] of ['aPuff', 'aLook', 'aTint'].entries()) geo.setAttribute(name, new THREE.InterleavedBufferAttribute(buf, 4, i * 4));
  const mat = createWorldMaterial({
    key: 'smoke', fogBase: 0.3,
    patch: (s) => {
      s.uniforms.uSeeThrough = seeThroughUniforms.uSeeThrough;
      s.vertexShader = s.vertexShader.replace('void main() {', `${VERT_PARS}\nvoid main() {`).replace('#include <project_vertex>', VERT).replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= aTint.rgb;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', `${FRAG_PARS}\nvoid main() {`).replace('#include <opaque_fragment>', FRAG);
    },
  });
  mat.transparent = true;
  mat.depthWrite = false;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'puffs'; mesh.frustumCulled = false; mesh.receiveShadow = false;
  geo.instanceCount = 0;
  mesh.onBeforeRender = (_r, _s, camera) => { smokeEye.setFromMatrixPosition(camera.matrixWorld); };

  // Per puff: origin, birth time (or phase) | seconds, size, rise, kind | tint. Kind: 0 empty, 1 chimney, 2 heavy, -1 once.
  const at = new Float32Array(N * 4), life = new Float32Array(N * 4), tint = new Float32Array(N * 3);
  const now = new Float32Array(N * 7), depth = new Float32Array(N), order = new Uint16Array(N), mark = new Uint8Array(N);
  let loops = 0, next = 0, dustUntil = -1, listed = 0;
  const pale = tone('#efe6da'), spray = tone('#e4eef0'), soot = tone('#55495a'), dirt = tone('#c7a67c'), cinder = tone('#6f5f60'), c = new THREE.Color();
  // Fixed-size insertion list: nearest plumes without allocating or sorting everything. The one after the last says how far they reach.
  const LIST = MAX_PLUMES + 1, best: (Item | null)[] = new Array(LIST).fill(null), bestD = new Float32Array(LIST);
  /** How thick each puff is: columns further off are thinner, and the furthest there is nothing of yet. */
  const thick = new Float32Array(N).fill(1);
  const write = (j: number, x: number, y: number, z: number, born: number, secs: number, size: number, rise: number, kind: number, much = 1): void => {
    thick[j] = much;
    at[j * 4] = x; at[j * 4 + 1] = y; at[j * 4 + 2] = z; at[j * 4 + 3] = born;
    life[j * 4] = secs; life[j * 4 + 1] = size; life[j * 4 + 2] = rise; life[j * 4 + 3] = kind;
    tint[j * 3] = c.r; tint[j * 3 + 1] = c.g; tint[j * 3 + 2] = c.b;
  };

  /** Where puff `j` is at `time`; false when there is nothing of it to see. */
  const place = (j: number, time: number): boolean => {
    const o = j * 4, kind = life[o + 3]!, secs = life[o]!, size = life[o + 1]!, rise = life[o + 2]!, loop = kind > 0;
    if (kind === 0) return false;
    const age = loop ? (time + at[o + 3]!) % secs : time - at[o + 3]!;
    if (age < 0 || age >= secs) return false;
    const k = age / secs, heavy = kind > 1.5, turn = at[o]! * 0.731 + at[o + 2]! * 0.317 + at[o + 3]! * 1.7, seed = (turn - Math.floor(turn)) * 6.283, w = j * 7;
    let ox: number, oz: number, up: number, grow: number, alpha: number;
    if (loop) {
      const drift = age * age * 0.045 * rise, wag = 0.12 * k * size;
      ox = 0.55 * drift + Math.sin(seed + age) * wag; oz = 0.22 * drift + Math.cos(seed * 1.7 + age) * wag; up = age * rise;
      grow = (0.5 + 0.5 * smoothstep(0, 0.14, k)) * (heavy ? 1.15 + 2.5 * k : 1.0 + 1.7 * k);
      // Thins out as it spreads, instead of shrinking away.
      alpha = smoothstep(0, 0.06, k) * (1 - smoothstep(heavy ? 0.42 : 0.25, 1, k)) * (heavy ? 0.80 : 0.50) * thick[j]!;
    } else {
      const far = size * 2.1 * (1 - Math.exp(-age * 3.2));
      ox = Math.cos(seed) * far; oz = Math.sin(seed) * far; up = rise * (1 - Math.exp(-age * 2.4));
      grow = k ** 0.35 * 1.35; alpha = (1 - smoothstep(0.35, 1, k)) * 0.9;
    }
    now[w] = at[o]! + ox; now[w + 1] = at[o + 1]! + up; now[w + 2] = at[o + 2]! + oz; now[w + 3] = size * grow;
    now[w + 4] = alpha; now[w + 5] = seed; now[w + 6] = heavy ? 0.75 * (1 - smoothstep(0.02, 0.2, k)) : 0;
    return alpha > 0.004;
  };

  return {
    mesh,
    assign(items, x, z, extra = []) {
      let n = 0;
      const take = (it: Item): void => {
        if (!it.plume || it.quiet) return;
        // Big columns count as closer: a burning citadel matters more than the next chimney.
        const d = dist(it.x - x, it.z - z) / Math.max(1, it.plume.size * 1.6);
        if (d > REACH_M || (n === LIST && d >= bestD[n - 1]!)) return;
        let i = Math.min(n, LIST - 1);
        while (i > 0 && bestD[i - 1]! > d) { best[i] = best[i - 1]!; bestD[i] = bestD[i - 1]!; i--; }
        best[i] = it; bestD[i] = d;
        if (n < LIST) n++;
      };
      // Two loops, not one over both lists: a loop that meets lists of several sorts makes a new object for everybody it passes.
      for (const it of extra) take(it);
      for (const it of items) take(it);
      loops = 0;
      const end = n === LIST ? bestD[--n]! : REACH_M;
      for (let i = 0; i < n; i++) {
        const much = Math.min(1, (end - bestD[i]!) / (REACH_M * 0.3));
        const it = best[i]!, p = it.plume!, heavy = (p.tall ?? 1) > 1.5, count = Math.min(LOOP - loops, heavy ? PER_FIRE : PER_PLUME), cs = Math.cos(it.yaw), sn = Math.sin(it.yaw), px = p.at[0] * it.sx, pz = p.at[2] * it.sz;
        const wx = it.x + px * cs + pz * sn, wy = it.y + p.at[1] * it.sy, wz = it.z - px * sn + pz * cs, tall = p.tall ?? 1, secs = (4.6 + p.size * 2.4) * (0.6 + 0.4 * tall);
        c.copy(p.wet ? spray : pale).lerp(soot, p.soot);
        const phase = Math.abs(it.x * 7.3 + it.z * 3.1) % secs;
        for (let k = 0; k < count; k++) write(loops + k, wx, wy, wz, (k / count) * secs + phase, secs, p.size, (0.62 + p.size * 0.5) * (0.4 + 0.6 * tall), heavy ? 2 : 1, much);
        loops += count;
      }
      best.fill(null);
      for (let j = loops; j < LOOP; j++) life[j * 4 + 3] = 0;
    },
    dust(x, y, z, size, ash) {
      const time = worldUniforms.uTime.value as number;
      c.copy(dirt).lerp(cinder, ash);
      write(LOOP + next, x, y, z, time, 1.1 + size * 0.35, size, size * 0.9, -1);
      next = (next + 1) % DUST;
      dustUntil = time + 4;
    },
    update() {
      const time = worldUniforms.uTime.value as number, end = time < dustUntil ? N : loops;
      // Last frame's order is almost this frame's: keep it, drop what is gone, append what is new, then let everything sink into place.
      let n = 0;
      const { x: ex, y: ey, z: ez } = smokeEye;
      const seen = (j: number): void => { const w = j * 7; depth[j] = (now[w]! - ex) ** 2 + (now[w + 1]! - ey) ** 2 + (now[w + 2]! - ez) ** 2; };
      for (let i = 0; i < listed; i++) { const j = order[i]!; if (j < end && place(j, time)) { seen(j); order[n++] = j; mark[j] = 1; } }
      for (let j = 0; j < end; j++) { if (mark[j]) { mark[j] = 0; continue; } if (place(j, time)) { seen(j); order[n++] = j; } }
      listed = n;
      for (let i = 1; i < n; i++) {
        const j = order[i]!, d = depth[j]!;
        let k = i - 1;
        while (k >= 0 && depth[order[k]!]! < d) { order[k + 1] = order[k]!; k--; }
        order[k + 1] = j;
      }
      for (let i = 0; i < n; i++) {
        const j = order[i]!, w = j * 7, o = i * STRIDE, t = j * 3;
        out[o] = now[w]!; out[o + 1] = now[w + 1]!; out[o + 2] = now[w + 2]!; out[o + 3] = now[w + 3]!;
        out[o + 4] = now[w + 4]!; out[o + 5] = now[w + 5]!; out[o + 6] = now[w + 6]!; out[o + 7] = time * 0.12;
        out[o + 8] = tint[t]!; out[o + 9] = tint[t + 1]!; out[o + 10] = tint[t + 2]!;
      }
      geo.instanceCount = n;
      if (n) { buf.clearUpdateRanges(); buf.addUpdateRange(0, n * STRIDE); buf.needsUpdate = true; }
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}
