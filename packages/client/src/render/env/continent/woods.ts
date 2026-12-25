import * as THREE from 'three';
import type { Land, ScatterProp } from '@frontier/shared';
import { createWorldMaterial, worldUniforms } from '../../materials/index.ts';
import { SHARE_GLSL } from '../../materials/share.ts';
import { throwsFar } from '../../materials/sunShade.ts';
import { probe } from '../probe.ts';
import { MODEL_SHARE, sight, sightUniforms } from '../sight.ts';
import { landUniforms, SLIDE } from './ground.ts';
import { SHEET_PX, SMALLEST, TILE_GLSL, type Portrait, type Portraits } from './impostor.ts';
import type { Labour } from './labour.ts';
import { FAR_M, LOOKS, NEAR_M, SHADE_N, UNDER_N, heightFor, newPlanted, type Planted } from './planting.ts';

/**
 * Forests from the last real tree to the horizon. Two rings of squares around the eye: in the inner
 * one every tree that stands there has its card, in the outer one a card is a grove, dealt out by how
 * wooded the country is. One picture sheet, one material; every square is one draw call.
 */
/** Squares under way at once, and how many metres before one of them is seen it is asked for. */
const ROOM = 4, AHEAD_M = 90;

export const woodUniforms = {
  /** The eye by which models end and cards begin (sight.ts). */
  uWoodEye: { value: new THREE.Vector3() },
  /** Where single trees give way to groves, and where the last grove stands. */
  uWoodEnd: { value: new THREE.Vector2(760, 3000) },
  /** So many times further out than planting.ts says a tree is still a model (detail.ts). */
  uWoodFrom: { value: 1 },
  /** Since when each square is planted (sight.ts): the single trees on the left, the groves on the right, and round again after READY_N squares. */
  uReady: { value: null as THREE.DataTexture | null },
};

/** Over so many metres single trees give way to groves. */
const GOES_M = 40;
/** Squares either way that know since when they are there: twice as many as anybody sees, so that nobody ever speaks for another. */
export const READY_N = 32;

const VERT_PARS = /* glsl */`
#define GOES_M ${GOES_M.toFixed(1)}
#define READY_N ${READY_N.toFixed(1)}
#ifdef GROVES
#define SQUARE_M ${FAR_M.toFixed(1)}
#define SQUARE_AT ${READY_N.toFixed(1)}
#else
#define SQUARE_M ${NEAR_M.toFixed(1)}
#define SQUARE_AT 0.0
#endif
attribute vec4 aAt; // foot of the tree, scale
attribute vec4 aWhat; // portrait, dice, brightness, from how many metres on (in fours)
const vec3 aFx = vec3( 0.0 );
uniform sampler2D uFrames;
uniform vec3 uWoodEye;
uniform vec2 uWoodEnd;
uniform float uWoodFrom, uNow;
uniform highp sampler2D uReady;
varying vec2 vUvA;
varying vec3 vR, vU, vF;
varying float vShade;
varying float vShare; // see share.ts
${TILE_GLSL}
${SLIDE}
#ifdef GROVES
attribute vec2 aFoot; // height there on squares of 32 and of 64 metres
#endif
`;
const VERT = /* glsl */`
{
  vec4 frame = texelFetch( uFrames, ivec2( int( aWhat.x ), 0 ), 0 );
  vec3 c = aAt.xyz + vec3( 0.0, frame.y * aAt.w, 0.0 );
  // How long its square has been planted and its portrait painted.
  float since = uNow - max( frame.w, texelFetch( uReady, ivec2( mod( floor( aAt.xz / SQUARE_M ), READY_N ) + vec2( SQUARE_AT, 0.0 ) ), 0 ).r );
  float dice = aWhat.y / 255.0, d = distance( aAt.xyz, uWoodEye ), known = 1.0 - step( 250.0, aWhat.x );
  #ifdef GROVES
    // They stand on the ground as it is drawn at that distance, and sink and rise with it.
    c.y += mix( mix( aAt.y, aFoot.x, slide( aAt.xyz, 16.0 ) ), aFoot.y, slide( aAt.xyz, 32.0 ) ) - aAt.y;
    // Fewer and larger ones in the distance: the wood stays as dense and costs less.
    float thin = smoothstep( uWoodEnd.x * 1.6, uWoodEnd.y, d ), begin = uWoodEnd.x * ( 0.90 + 0.14 * dice );
    float come = max( clamp( ( begin - d ) / GOES_M, 0.0, 1.0 ), 1.0 - clamp( since / 0.7, 0.0, 1.0 ) ), stay = min( clamp( ( uWoodEnd.y * ( 0.92 + 0.08 * dice ) - d ) / 200.0, 0.0, 1.0 ), clamp( ( fract( dice * 7.0 ) - thin * 0.61 + 0.06 ) / 0.06, 0.0, 1.0 ) );
    float size = aAt.w * ( 1.0 + 0.42 * thin );
  #else
    // How far the model has given way, by the same reckoning as in env/quickBatch.ts.
    float far = aWhat.w * 4.0 * uWoodFrom, come = ${MODEL_SHARE}, stay = clamp( ( uWoodEnd.x * ( 0.90 + 0.14 * dice ) - d ) / GOES_M, 0.0, 1.0 );
    float size = aAt.w;
    // The ground gets coarser with the distance, so the foot goes a little deeper into it.
    c.y -= 0.55 * smoothstep( 170.0, 640.0, d );
  #endif
  // It comes up behind the whole model, and the model goes when it is all there (partOf in sight.ts).
  stay = min( stay, 2.0 * ( 1.0 - come ) );
  float alive = stay > 0.004 ? 1.0 : 0.0;
  vShare = stay > 0.996 ? 2.0 : stay;
  vec3 f = normalize( cameraPosition - c ), r = normalize( vec3( f.z, 0.0, - f.x ) + vec3( 1e-5, 0.0, 0.0 ) ), u = cross( f, r );
  // The picture that was taken from nearest to this height; every tree turns to the next one a little earlier or later than its neighbour.
  float high = asin( clamp( f.y, -1.0, 1.0 ) ) + ( dice - 0.5 ) * 0.16, view = high < 0.36 ? 0.0 : high < 0.98 ? 1.0 : 2.0, side = fract( dice * 13.0 ) < 0.5 ? - 1.0 : 1.0;
  transformed = c + ( r * position.x + u * position.y ) * frame.x * size * alive * known;
  vUvA = tileAt( frame.z + view, vec2( position.x * side, position.y ) * 0.5 + 0.5 );
  vR = r * side; vU = u; vF = f; vShade = aWhat.z / 200.0;
}
`;
const FRAG = /* glsl */`
#include <color_fragment>
vec2 cardPx = fwidth( vUvA ) * ${SHEET_PX.toFixed(1)};
float cardLod = log2( max( max( cardPx.x, cardPx.y ), 1.0 ) );
float cardRead = min( cardLod, ${SMALLEST.toFixed(1)} );
vec4 pic = textureLod( uSheet, vUvA, cardRead );
{
  // Far away the holes between the leaves close: the edge moves with the size.
  float blurred = clamp( cardLod / 4.0, 0.0, 1.0 );
  if ( pic.a < mix( 0.48, 0.22, blurred ) ) discard;
  vec3 c = pic.rgb / max( pic.a, 0.01 );
  diffuseColor.rgb = c * c * vShade;
}
`;

export interface Woods {
  readonly object: THREE.Group;
  /** Which squares are wanted from here. Call when the eye has moved some metres. `cards`, `groves`: how far single trees and groves are seen, or soon will be. */
  look(eye: THREE.Vector3, cards?: number, groves?: number): void;
  /** Order what is missing. True while something is. */
  order(): boolean;
  /** Something has been built or felled: plant the square around a point again. */
  stir(x: number, z: number): void;
  /** Whether squares nearer than this are still missing. */
  wants(within: number): boolean;
  /** Since when the card of this tree is there to stand in for its model (sight.ts); Infinity as long as it is not. */
  since(p: Pick<ScatterProp, 'kind' | 'seed' | 'x' | 'z'>): number;
  /** Told whenever cards have come for which there were none. */
  onReady: (() => void) | null;
  readonly stats: { near: number; far: number; cards: number };
  dispose(): void;
}
interface Square { far: boolean; key: number; i: number; j: number; mesh: THREE.Mesh; geo: THREE.InstancedBufferGeometry; at: THREE.InstancedBufferAttribute; what: THREE.InstancedBufferAttribute; foot: THREE.InstancedBufferAttribute; owners: Portrait[]; /** Whose portrait each card shows, by its place in `owners`; 255 where the tree had to go. */ own: Uint8Array; count: number; stale: boolean; busy: boolean; /** Since when it is planted. */ since: number; gone: boolean }

/** `free`: false where something has been built since we came, and the tree has made way. */
export function createWoods(land: Pick<Land, 'height' | 'sampleGrid'>, labour: Labour, portraits: Portraits, free: (x: number, z: number, r: number) => boolean): Woods {
  const object = new THREE.Group(), squares = new Map<number, Square>(), spare: Record<'near' | 'far', Square[]> = { near: [], far: [] }, eye = new THREE.Vector3(1e9, 0, 0), bags = [false, true].map((far) => Array.from({ length: ROOM }, () => newPlanted(far))) as [Planted[], Planted[]];
  object.name = 'woods';
  const stats = { near: 0, far: 0, cards: 0 };
  const material = (groves: boolean): THREE.MeshToonMaterial => {
    const m = createWorldMaterial({
      key: groves ? 'continent-groves' : 'continent-trees', surfaced: false,
      patch: (s) => {
        Object.assign(s.uniforms, woodUniforms, sightUniforms, portraits.uniforms, { uEye: landUniforms.uEye, uReach: landUniforms.uReach });
        s.vertexShader = (groves ? '#define GROVES\n' : '') + s.vertexShader.replace('attribute vec3 aFx;', VERT_PARS)
          .replace(/#include <beginnormal_vertex>[^\n]*\n[^\n]*/, `vec3 transformed;\n${VERT}\nvec3 objectNormal = vF;`).replace('#include <begin_vertex>', '');
        s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D uSheet, uSheetN;\nvarying vec2 vUvA;\nvarying vec3 vR, vU, vF;\nvarying float vShade;\nvarying float vShare;\nvoid main() {\n' + SHARE_GLSL)
          .replace('#include <color_fragment>', FRAG)
          .replace('#include <normal_fragment_maps>', 'vec3 cardN = normalize( textureLod( uSheetN, vUvA, cardRead ).rgb / max( pic.a, 0.01 ) * 2.0 - 1.0 );\nnormal = normalize( ( viewMatrix * vec4( vR * cardN.x + vU * cardN.y + vF * cardN.z, 0.0 ) ).xyz );');
      },
    });
    m.vertexColors = false; m.side = THREE.DoubleSide;
    return m;
  };
  const shadow = new THREE.MeshDepthMaterial();
  shadow.name = 'trees-depth'; shadow.customProgramCacheKey = () => 'frontier-trees-depth';
  shadow.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, woodUniforms, sightUniforms, portraits.uniforms, { uEye: landUniforms.uEye, uReach: landUniforms.uReach, uTime: worldUniforms.uTime });
    s.vertexShader = s.vertexShader.replace('void main() {', `uniform float uTime;\n${VERT_PARS}\nvoid main() {`).replace('#include <begin_vertex>', `vec3 transformed;\n${VERT}`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform sampler2D uSheet;\nvarying vec2 vUvA;\nvarying float vShare;\nvoid main() {\n${SHARE_GLSL}\nif ( textureLod( uSheet, vUvA, 1.0 ).a < 0.4 ) discard;`);
  };
  const mats = [material(false), material(true)] as const, quad = new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3), quadN = new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3), quadI = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1);

  const shade = new THREE.DataArrayTexture(new Uint8Array(SHADE_N * SHADE_N * UNDER_N * UNDER_N), SHADE_N, SHADE_N, UNDER_N * UNDER_N);
  shade.format = THREE.RedFormat; shade.minFilter = shade.magFilter = THREE.LinearFilter; shade.needsUpdate = true; landUniforms.uUnder.value = shade;
  /** The square's own picture, or none any more. */
  const whose = new Float64Array(UNDER_N * UNDER_N).fill(-1);
  const darken = (s: Square, a: Uint8Array | null): void => {
    const l = (s.i & (UNDER_N - 1)) + (s.j & (UNDER_N - 1)) * UNDER_N, d = shade.image.data as Uint8Array, at = l * SHADE_N * SHADE_N;
    if (a) { d.set(a, at); whose[l] = s.key; } else if (whose[l] === s.key) { d.fill(0, at, at + SHADE_N * SHADE_N); whose[l] = -1; } else return;
    shade.addLayerUpdate(l); shade.needsUpdate = true;
  };

  const make = (far: boolean): Square => {
    const first = newPlanted(far), geo = new THREE.InstancedBufferGeometry(), at = new THREE.InstancedBufferAttribute(first.at, 4), what = new THREE.InstancedBufferAttribute(first.what, 4), foot = new THREE.InstancedBufferAttribute(first.foot, 2);
    foot.setUsage(THREE.DynamicDrawUsage); if (far) geo.setAttribute('aFoot', foot);
    at.setUsage(THREE.DynamicDrawUsage); what.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', quad); geo.setAttribute('normal', quadN); geo.setIndex(quadI); geo.setAttribute('aAt', at); geo.setAttribute('aWhat', what);
    geo.instanceCount = 0; geo.boundingSphere = new THREE.Sphere();
    const mesh = new THREE.Mesh(geo, mats[far ? 1 : 0]);
    mesh.name = far ? 'groves' : 'trees'; mesh.matrixAutoUpdate = false; mesh.visible = false; mesh.receiveShadow = false;
    // Seen from the sun a card turns to the sun: what it shows there is what it keeps from the ground.
    if (!far) { mesh.castShadow = true; mesh.customDepthMaterial = shadow; throwsFar(mesh); }
    object.add(mesh);
    return { far, key: 0, i: 0, j: 0, mesh, geo, at, what, foot, owners: [], own: new Uint8Array(first.what.length / 4), count: 0, stale: true, busy: false, since: Infinity, gone: false };
  };
  const keyOf = (far: boolean, i: number, j: number): number => (far ? 1 : 0) + ((i + 64) * 256 + j + 64) * 2;
  /** Metres from the eye to a square, as the crow flies: from high up there are no single trees below. */
  const reach = (s: number, i: number, j: number): number => { const dx = Math.max(i * s - eye.x, 0, eye.x - (i + 1) * s), dz = Math.max(j * s - eye.z, 0, eye.z - (j + 1) * s), dy = Math.max(0, eye.y - 60 - Math.max(0, heightFor(land, (i + 0.5) * s, (j + 0.5) * s))); return Math.sqrt(dx * dx + dz * dz + dy * dy); };

  let wanted: { far: boolean; i: number; j: number; d: number }[] = [], over = false;

  /** A square has been planted: take over its buffers, find its portraits. */
  const take = (s: Square, a: Planted): void => {
    const at = s.at.array as Float32Array, what = s.what.array as Uint8Array, foot = s.foot.array as Float32Array, size = s.far ? FAR_M : NEAR_M, n = a.count;
    s.at.array = a.at; s.what.array = a.what; s.foot.array = a.foot; a.at = at; a.what = what; a.foot = foot;
    if (!s.far) darken(s, a.shade);
    const again = s.count > 0;
    stats.cards += n - s.count; s.count = n; s.busy = false;
    if (probe.late && n && !again) { const d = reach(size, s.i, s.j), to = s.far ? woodUniforms.uWoodEnd.value.y : woodUniforms.uWoodEnd.value.x; if (d < to) probe.late(s.far ? 'groves' : 'cards', d, to); }
    for (const q of a.subjects) s.owners.push('grove' in q ? portraits.grove(q.grove) : portraits.tree(q.kind, q.variant));
    const p = s.at.array as Float32Array, w = s.what.array as Uint8Array;
    for (let i = 0; i < n; i++) s.own[i] = s.far || free(p[i * 4]!, p[i * 4 + 2]!, 1) ? w[i * 4]! : 255;
    if (!n) { s.mesh.visible = false; return; }
    s.geo.boundingSphere!.center.set((s.i + 0.5) * size, (a.lo + a.hi) / 2, (s.j + 0.5) * size); s.geo.boundingSphere!.radius = Math.hypot(size, size, a.hi - a.lo) / 2 + 20;
    s.at.clearUpdateRanges(); s.at.addUpdateRange(0, n * 4); s.at.needsUpdate = true;
    if (s.far) { s.foot.clearUpdateRanges(); s.foot.addUpdateRange(0, n * 2); s.foot.needsUpdate = true; }
    settle(s);
  };
  /** Places on the sheet instead of the square's own numbers. What has not been painted yet is not seen. */
  const settle = (s: Square): void => {
    if (s.stale || s.busy || !s.count) return;
    const w = s.what.array as Uint8Array;
    for (let i = 0; i < s.count; i++) { const p = s.owners[s.own[i]!]; w[i * 4] = p ? slotOf(p) : 255; }
    s.what.clearUpdateRanges(); s.what.addUpdateRange(0, s.count * 4); s.what.needsUpdate = true;
    s.geo.instanceCount = s.count; s.mesh.visible = true;
    if (s.since === Infinity) { since(s, sight.covered ? -1e6 : sight.now); self.onReady?.(); }
  };
  const readyData = new Float32Array(READY_N * READY_N * 2).fill(1e9), ready = new THREE.DataTexture(readyData, READY_N * 2, READY_N, THREE.RedFormat, THREE.FloatType); ready.needsUpdate = true; woodUniforms.uReady.value = ready;
  const since = (s: Square, t: number): void => { s.since = t; readyData[(s.j & (READY_N - 1)) * READY_N * 2 + (s.i & (READY_N - 1)) + (s.far ? READY_N : 0)] = t === Infinity ? 1e9 : t; ready.needsUpdate = true; };
  const slotOf = (p: Portrait): number => (p.slot < 0 ? 255 : p.slot);
  portraits.onReady = () => { for (const s of squares.values()) settle(s); self.onReady?.(); };

  const drop = (s: Square): void => { if (!s.far && !s.stale) darken(s, null); squares.delete(s.key); since(s, Infinity); s.mesh.visible = false; s.gone = true; stats.cards -= s.count; s.count = 0; s.owners.length = 0; spare[s.far ? 'far' : 'near'].push(s); };

  const self: Woods = {
    object, stats, onReady: null,
    since(p) { const s = squares.get(keyOf(false, Math.floor(p.x / NEAR_M), Math.floor(p.z / NEAR_M))); return s ? Math.max(s.since, portraits.tree(p.kind, p.seed % LOOKS).since) : Infinity; },
    wants(within) { for (const w of wanted) if (w.d < within) return true; for (const s of squares.values()) if (s.busy && !s.far && reach(NEAR_M, s.i, s.j) < within) return true; return false; },
    look(e, cards = woodUniforms.uWoodEnd.value.x, groves = woodUniforms.uWoodEnd.value.y) {
      eye.copy(e); portraits.tick();
      // Asked for before they are seen: on a horse eight seconds before.
      const mid = Math.max(cards * 1.05, cards + AHEAD_M), end = groves + AHEAD_M;
      landUniforms.uUnderEnd.value = woodUniforms.uWoodEnd.value.x * 0.94;
      for (const s of [...squares.values()]) if (!s.busy && reach(s.far ? FAR_M : NEAR_M, s.i, s.j) > (s.far ? end : mid) + (s.far ? 300 : 90)) drop(s);
      wanted = [];
      for (const far of [false, true]) {
        const size = far ? FAR_M : NEAR_M, r = far ? end : mid, i0 = Math.floor((eye.x - r) / size), i1 = Math.floor((eye.x + r) / size), j0 = Math.floor((eye.z - r) / size), j1 = Math.floor((eye.z + r) / size), edge = 5120 / size;
        for (let j = Math.max(-edge, j0); j <= Math.min(edge - 1, j1); j++) for (let i = Math.max(-edge, i0); i <= Math.min(edge - 1, i1); i++) {
          const d = reach(size, i, j), s = squares.get(keyOf(far, i, j));
          // Nothing of a square is seen that lies wholly inside the ring before.
          if (d > r || (far && Math.hypot(Math.max(Math.abs(eye.x - i * size), Math.abs(eye.x - (i + 1) * size)), Math.max(Math.abs(eye.z - j * size), Math.abs(eye.z - (j + 1) * size))) < mid * 0.85)) continue;
          if (s && !s.stale) { for (const p of s.owners) portraits.touch(p); continue; }
          if (!s?.busy) wanted.push({ far, i, j, d: d * (far ? 0.5 : 1) });
        }
      }
      wanted.sort((a, b) => b.d - a.d);
    },
    order() {
      for (;;) {
        const w = wanted[wanted.length - 1];
        if (!w || labour.under('near') + labour.under('far') >= ROOM) break;
        wanted.pop();
        let s = squares.get(keyOf(w.far, w.i, w.j));
        if (!s) { s = spare[w.far ? 'far' : 'near'].pop() ?? make(w.far); s.far = w.far; s.i = w.i; s.j = w.j; s.key = keyOf(w.far, w.i, w.j); s.gone = false; s.owners.length = 0; squares.set(s.key, s); }
        if (s.busy) continue;
        // A square that is planted again stays as it was until the new cards are there.
        const q = s, again = q.stale && q.count > 0;
        q.busy = true;
        labour.ask({ k: w.far ? 'far' : 'near', i: w.i, j: w.j, out: bags[w.far ? 1 : 0].pop()! }, (a) => {
          if (over) return;
          if (again) q.owners.length = 0;
          q.stale = false;
          if (q.gone) { q.busy = false; spare[q.far ? 'far' : 'near'].push(q); } else take(q, a);
          bags[q.far ? 1 : 0].push(a);
        });
        stats.near = stats.far = 0; for (const o of squares.values()) if (o.far) stats.far++; else stats.near++;
      }
      return wanted.length > 0 || labour.under('near') + labour.under('far') > 0;
    },
    stir(x, z) { const s = squares.get(keyOf(false, Math.floor(x / NEAR_M), Math.floor(z / NEAR_M))); if (s && !s.busy) { s.stale = true; wanted.push({ far: false, i: s.i, j: s.j, d: 0 }); } },
    dispose() { over = true; object.removeFromParent(); for (const s of [...squares.values(), ...spare.near, ...spare.far]) s.geo.dispose(); for (const m of mats) m.dispose(); shadow.dispose(); shade.dispose(); ready.dispose(); woodUniforms.uReady.value = null; landUniforms.uUnder.value = null; squares.clear(); portraits.onReady = null; },
  };
  return self;
}
