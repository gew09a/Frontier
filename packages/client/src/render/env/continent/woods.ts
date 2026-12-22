import * as THREE from 'three';
import { BIOME_GROWTH, CELL_M, growthDef, newBiomeMix, patches, type BiomeId, type Land, type ScatterProp } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { createWorldMaterial } from '../../materials/index.ts';
import { SHEET_PX, TILE_GLSL, hasGrove, type Portrait, type Portraits } from './impostor.ts';

/**
 * Forests from the last real tree to the horizon. Two rings of squares around the eye: in the inner
 * one every tree that stands there has its card, in the outer one a card is a grove, dealt out by how
 * wooded the country is. One picture sheet, one material; every square is one draw call.
 */
/** Side of a square of the inner and the outer ring, metres; how far each ring reaches. */
const NEAR_M = 256, FAR_M = 1024;
/** Metres between two groves, before they are shaken. */
const GROVE_STEP = 21;
const NEAR_ROOM = 1400, FAR_ROOM = Math.ceil(FAR_M / GROVE_STEP + 1) ** 2;

export const woodUniforms = {
  /** The eye for which trees were chosen: models end where cards begin, seen from here. */
  uWoodEye: { value: new THREE.Vector3() },
  /** Where single trees give way to groves, and where the last grove stands. */
  uWoodEnd: { value: new THREE.Vector2(760, 3000) },
};

const VERT_PARS = /* glsl */`
attribute vec4 aAt; // foot of the tree, scale
attribute vec4 aWhat; // portrait, dice, brightness, from how many metres on (in fours)
const vec3 aFx = vec3( 0.0 );
uniform sampler2D uFrames;
uniform vec3 uWoodEye;
uniform vec2 uWoodEnd;
varying vec2 vUvA;
varying vec3 vR, vU, vF;
varying float vShade;
${TILE_GLSL}
`;
const VERT = /* glsl */`
{
  vec4 frame = texelFetch( uFrames, ivec2( int( aWhat.x ), 0 ), 0 );
  vec3 c = aAt.xyz + vec3( 0.0, frame.y * aAt.w, 0.0 );
  float dice = aWhat.y / 255.0, d = distance( aAt.xyz, uWoodEye ), known = 1.0 - step( 250.0, aWhat.x );
  #ifdef GROVES
    // Fewer and larger ones in the distance: the wood stays as dense and costs less.
    float thin = smoothstep( uWoodEnd.x * 1.6, uWoodEnd.y, d ), begin = uWoodEnd.x * ( 0.90 + 0.14 * dice );
    float alive = step( begin, d ) * step( d, uWoodEnd.y * ( 0.92 + 0.08 * dice ) ) * step( thin * 0.55, fract( dice * 7.0 ) );
    float size = aAt.w * ( 1.0 + 0.42 * thin );
  #else
    float alive = step( aWhat.w * 4.0, d ) * step( d, uWoodEnd.x * ( 0.90 + 0.14 * dice ) );
    float size = aAt.w;
  #endif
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
vec4 pic = texture2D( uSheet, vUvA );
{
  // Far away the holes between the leaves close: the edge moves with the size.
  vec2 px = fwidth( vUvA ) * ${SHEET_PX.toFixed(1)}; float blurred = clamp( log2( max( max( px.x, px.y ), 1.0 ) ) / 4.0, 0.0, 1.0 );
  if ( pic.a < mix( 0.48, 0.22, blurred ) ) discard;
  vec3 c = pic.rgb / max( pic.a, 0.01 );
  diffuseColor.rgb = c * c * vShade;
}
`;

export interface Woods {
  readonly object: THREE.Group;
  /** Which squares are wanted from here. Call when the eye has moved some metres. */
  look(eye: THREE.Vector3): void;
  /** Plant until the clock says so. True while something is missing. */
  work(until: number): boolean;
  /** Something has been built or felled: plant the square around a point again. */
  stir(x: number, z: number): void;
  readonly stats: { near: number; far: number; cards: number };
  dispose(): void;
}
interface Square { far: boolean; key: number; i: number; j: number; mesh: THREE.Mesh; geo: THREE.InstancedBufferGeometry; at: THREE.InstancedBufferAttribute; what: THREE.InstancedBufferAttribute; owners: Portrait[]; count: number; stale: boolean; busy: boolean }

/** From how many metres on this is a card, in whole fours. 0: too low for one, it is simply gone by then. */
export function cardFrom(p: ScatterProp): number { return p.h > 17 ? 152 : p.h > 9 ? 124 : p.h > 5 ? 104 : p.h > 3 ? 92 : 0; }

export function createWoods(land: Pick<Land, 'height' | 'water' | 'biomes' | 'road'>, trees: (cx: number, cz: number) => readonly ScatterProp[], portraits: Portraits): Woods {
  const object = new THREE.Group(), squares = new Map<number, Square>(), spare: Record<'near' | 'far', Square[]> = { near: [], far: [] }, eye = new THREE.Vector3(1e9, 0, 0), mix = newBiomeMix();
  object.name = 'woods';
  const stats = { near: 0, far: 0, cards: 0 };
  const material = (groves: boolean): THREE.MeshToonMaterial => {
    const m = createWorldMaterial({
      key: groves ? 'continent-groves' : 'continent-trees', surfaced: false,
      patch: (s) => {
        Object.assign(s.uniforms, woodUniforms, portraits.uniforms);
        s.vertexShader = (groves ? '#define GROVES\n' : '') + s.vertexShader.replace('attribute vec3 aFx;', VERT_PARS)
          .replace(/#include <beginnormal_vertex>[^\n]*\n[^\n]*/, `vec3 transformed;\n${VERT}\nvec3 objectNormal = vF;`).replace('#include <begin_vertex>', '');
        s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D uSheet, uSheetN;\nvarying vec2 vUvA;\nvarying vec3 vR, vU, vF;\nvarying float vShade;\nvoid main() {')
          .replace('#include <color_fragment>', FRAG)
          .replace('#include <normal_fragment_maps>', 'vec3 cardN = normalize( texture2D( uSheetN, vUvA ).rgb / max( pic.a, 0.01 ) * 2.0 - 1.0 );\nnormal = normalize( ( viewMatrix * vec4( vR * cardN.x + vU * cardN.y + vF * cardN.z, 0.0 ) ).xyz );');
      },
    });
    m.vertexColors = false; m.side = THREE.DoubleSide;
    return m;
  };
  const mats = [material(false), material(true)] as const, quad = new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3), quadN = new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3), quadI = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1);

  const make = (far: boolean): Square => {
    const room = far ? FAR_ROOM : NEAR_ROOM, geo = new THREE.InstancedBufferGeometry(), at = new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4), what = new THREE.InstancedBufferAttribute(new Uint8Array(room * 4), 4);
    at.setUsage(THREE.DynamicDrawUsage); what.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', quad); geo.setAttribute('normal', quadN); geo.setIndex(quadI); geo.setAttribute('aAt', at); geo.setAttribute('aWhat', what);
    geo.instanceCount = 0; geo.boundingSphere = new THREE.Sphere();
    const mesh = new THREE.Mesh(geo, mats[far ? 1 : 0]);
    mesh.name = far ? 'groves' : 'trees'; mesh.matrixAutoUpdate = false; mesh.visible = false; mesh.receiveShadow = false;
    object.add(mesh);
    return { far, key: 0, i: 0, j: 0, mesh, geo, at, what, owners: [], count: 0, stale: true, busy: false };
  };
  const keyOf = (far: boolean, i: number, j: number): number => (far ? 1 : 0) + ((i + 64) * 256 + j + 64) * 2;
  /** Metres from the eye to a square, as the crow flies: from high up there are no single trees below. */
  const reach = (s: number, i: number, j: number): number => { const dx = Math.max(i * s - eye.x, 0, eye.x - (i + 1) * s), dz = Math.max(j * s - eye.z, 0, eye.z - (j + 1) * s), dy = Math.max(0, eye.y - 60 - Math.max(0, land.height((i + 0.5) * s, (j + 0.5) * s))); return Math.sqrt(dx * dx + dz * dz + dy * dy); };

  let job: Steps<void> | null = null, wanted: { far: boolean; i: number; j: number; d: number }[] = [];

  const put = (s: Square, n: number, x: number, y: number, z: number, size: number, p: Portrait, dice: number, shade: number, from: number): void => {
    const a = s.at.array as Float32Array, w = s.what.array as Uint8Array, o = n * 4;
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = size;
    let k = s.owners.indexOf(p);
    if (k < 0) k = s.owners.push(p) - 1;
    // Which portrait it is among this square's own, until they have their places on the sheet.
    w[o] = k; w[o + 1] = dice; w[o + 2] = shade; w[o + 3] = from / 4;
  };
  function* plantNear(s: Square): Steps<void> {
    let n = 0, lo = Infinity, hi = -Infinity;
    const per = NEAR_M / CELL_M;
    for (let b = 0; b < per; b++) for (let a = 0; a < per; a++) {
      for (const p of trees(s.i * per + a, s.j * per + b)) {
        const from = cardFrom(p);
        if (!from || n >= NEAR_ROOM) continue;
        const y = land.height(p.x, p.z) - 0.1;
        put(s, n++, p.x, y, p.z, p.s, portraits.tree(p.kind, p.seed), p.seed & 255, 176 + ((p.seed >> 8) % 48), from);
        lo = Math.min(lo, y); hi = Math.max(hi, y + p.h);
      }
      yield 0;
    }
    finish(s, n, lo, hi, NEAR_M);
  }
  function* plantFar(s: Square): Steps<void> {
    let n = 0, lo = Infinity, hi = -Infinity;
    const k0 = Math.floor((s.i * FAR_M) / GROVE_STEP), j0 = Math.floor((s.j * FAR_M) / GROVE_STEP), per = Math.ceil(FAR_M / GROVE_STEP);
    for (let b = 0; b <= per; b++) {
      for (let a = 0; a <= per; a++) {
        const ix = k0 + a, iz = j0 + b, h = hash(ix, iz), x = (ix + 0.5 + ((h & 255) / 255 - 0.5) * 0.9) * GROVE_STEP, z = (iz + 0.5 + (((h >> 8) & 255) / 255 - 0.5) * 0.9) * GROVE_STEP;
        if (x < s.i * FAR_M || z < s.j * FAR_M || x >= (s.i + 1) * FAR_M || z >= (s.j + 1) * FAR_M || n >= FAR_ROOM) continue;
        land.biomes(x, z, mix);
        const dice = ((h >> 16) & 255) / 255, biome: BiomeId = dice < mix.wa ? mix.a : dice < mix.wa + mix.wb ? mix.b : mix.c, g = BIOME_GROWTH[biome];
        // The same groves and clearings as up close. A full wood has about 45 trees on a cell, and a grove here stands for five or six.
        const open = 1 - g.grove + g.grove * 2 * smooth(0.36, 0.64, patches(x, z, g.groveM, 11)), full = Math.min(1, (g.per * open * woodShare(biome)) / 34);
        if (((h >> 24) & 255) / 255 > full || !hasGrove(biome) || land.road(x, z) < 9) continue;
        const w = land.water(x, z);
        if (w && w.depth > 0.9) continue;
        const y = land.height(x, z) - 1.2;
        put(s, n++, x, y, z, 0.92 + 0.3 * dice, portraits.grove(biome), (h >> 5) & 255, 172 + ((h >> 3) % 56), 0);
        lo = Math.min(lo, y); hi = Math.max(hi, y + 40);
      }
      yield 0;
    }
    finish(s, n, lo, hi, FAR_M);
  }
  const finish = (s: Square, n: number, lo: number, hi: number, size: number): void => {
    stats.cards += n - s.count; s.count = n; s.stale = s.busy = false;
    if (!n) { s.mesh.visible = false; return; }
    s.geo.boundingSphere!.center.set((s.i + 0.5) * size, (lo + hi) / 2, (s.j + 0.5) * size); s.geo.boundingSphere!.radius = Math.hypot(size, size, hi - lo) / 2 + 20;
    s.at.clearUpdateRanges(); s.at.addUpdateRange(0, n * 4); s.at.needsUpdate = true;
    settle(s);
  };
  /** Sheet places instead of the square's own numbers. What has not been painted yet is not seen. */
  const places = new Map<Square, Uint8Array>();
  const settle = (s: Square): void => {
    if (s.stale || !s.count) return;
    const w = s.what.array as Uint8Array;
    let own = places.get(s);
    if (!own || own.length < s.count) { own = new Uint8Array(s.far ? FAR_ROOM : NEAR_ROOM); places.set(s, own); s.mesh.userData.raw = false; }
    if (!s.mesh.userData.raw) { for (let i = 0; i < s.count; i++) own[i] = w[i * 4]!; s.mesh.userData.raw = true; }
    for (let i = 0; i < s.count; i++) w[i * 4] = slotOf(s.owners[own[i]!]!);
    s.what.clearUpdateRanges(); s.what.addUpdateRange(0, s.count * 4); s.what.needsUpdate = true;
    s.geo.instanceCount = s.count; s.mesh.visible = true;
  };
  const slotOf = (p: Portrait): number => (p.slot < 0 ? 255 : p.slot);
  portraits.onReady = () => { for (const s of squares.values()) settle(s); };

  const drop = (s: Square): void => { squares.delete(s.key); s.mesh.visible = false; stats.cards -= s.count; s.count = 0; s.owners.length = 0; spare[s.far ? 'far' : 'near'].push(s); };

  const self: Woods = {
    object, stats,
    look(e) {
      eye.copy(e); woodUniforms.uWoodEye.value.copy(e); portraits.tick();
      const [mid, end] = [woodUniforms.uWoodEnd.value.x * 1.05, woodUniforms.uWoodEnd.value.y];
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
    work(until) {
      for (;;) {
        if (!job) {
          const w = wanted.pop();
          if (!w) return false;
          let s = squares.get(keyOf(w.far, w.i, w.j));
          if (!s) { s = spare[w.far ? 'far' : 'near'].pop() ?? make(w.far); s.far = w.far; s.i = w.i; s.j = w.j; s.key = keyOf(w.far, w.i, w.j); squares.set(s.key, s); }
          s.busy = true; s.owners.length = 0; s.mesh.userData.raw = false; stats.cards -= s.count; s.count = 0; s.mesh.visible = false;
          stats.near = stats.far = 0; for (const q of squares.values()) if (q.far) stats.far++; else stats.near++;
          job = w.far ? plantFar(s) : plantNear(s);
        }
        if (job.next().done) job = null;
        if (performance.now() > until) return true;
      }
    },
    stir(x, z) { const s = squares.get(keyOf(false, Math.floor(x / NEAR_M), Math.floor(z / NEAR_M))); if (s && !s.busy) { s.stale = true; wanted.push({ far: false, i: s.i, j: s.j, d: 0 }); } },
    dispose() { object.removeFromParent(); for (const s of [...squares.values(), ...spare.near, ...spare.far]) s.geo.dispose(); for (const m of mats) m.dispose(); squares.clear(); places.clear(); portraits.onReady = null; job = null; },
  };
  return self;
}

/** Share of what grows somewhere that is a tree, and no stump or stone. */
const shares = new Map<BiomeId, number>();
function woodShare(b: BiomeId): number {
  let s = shares.get(b);
  if (s === undefined) { let tall = 0, all = 0; for (const [k, w] of BIOME_GROWTH[b].kinds) { all += w; if (growthDef(k).h > 5.5) tall += w; } shares.set(b, (s = tall / all)); }
  return s;
}
const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x: number, z: number): number => { let h = Math.imul(x | 0, 0x1f1f1f1f) ^ Math.imul(z | 0, 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; };
