import * as THREE from 'three';
import type { Land } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { createWorldMaterial } from '../../materials/index.ts';
import type { Item } from '../frontier/batch.ts';
import { noise2, smoothstep } from '../noise.ts';
import { flowOf, shoresOf, type Flow } from './flows.ts';

import { landUniforms } from './ground.ts';
import { GROUND_GLSL, groundUniforms } from './groundPictures.ts';
import { lightUniforms } from './light.ts';
import { MELT_GLSL, rafts } from './melt.ts';

/**
 * Molten rock. It runs the way lava does in a channel: along the banks it has stood still for long and carries black crust, in the
 * middle rafts of crust drift by as one, and between what stands and what runs it is torn open. Where it falls the rafts break to
 * pieces, towards the end they close, and out of the ground it comes as a crack that opens. All of it hangs on the line and the
 * bed the land gives; nothing here is round or ends of itself.
 */

const VERT_PARS = /* glsl */`
attribute vec4 aLine; // metres along as it is carried, metres from the middle, metres from there to this shore, crust
attribute vec4 aEnd; // metres from the head, metres to the mouth, rise over run, spread out over the shore it has built
varying vec4 vLine, vEnd;
varying vec3 vWater;
const vec3 aFx = vec3( 0.0 );
`;
const FRAG_PARS = /* glsl */`
varying vec4 vLine, vEnd;
varying vec3 vWater;
uniform float uTime, uHeat, uNight;
vec3 meltGlow = vec3( 0.0 );
`;
/** Metres a second on the flat. */
const SPEED = 0.34;
const FRAG = /* glsl */`
#include <color_fragment>
{
  vec2 p = vWater.xz; float dist = length( vViewPosition ), v = abs( vLine.y ), shore = vLine.z - v;
  // It comes up through a crack that widens, and dies under a crust that closes from the banks.
  float head = 1.0 - smoothstep( 2.0, 26.0, vEnd.x ), tail = 1.0 - smoothstep( 4.0, 60.0, vEnd.y ), open = vEnd.w * smoothstep( 0.62, 0.70, texture2D( uRafts, p / 31.0 + 0.13 ).a );
  float rim = 0.35 + 0.13 * vLine.z + vLine.w * 0.16 * vLine.z + vLine.z * ( 0.42 * head + 0.50 * tail + 0.7 * vEnd.w * ( 1.0 - open ) );
  Melt m = melt( p, vec2( vLine.x - uTime * ${SPEED.toFixed(2)}, vLine.y ), shore, rim, clamp( vLine.w + 0.7 * tail - 0.4 * head, 0.0, 1.0 ), vEnd.z, dist );
  float breath = 0.90 + 0.10 * sin( uTime * 0.6 + vLine.x * 0.09 );
  diffuseColor = vec4( m.col, 1.0 );
  meltGlow = m.glow * uHeat * breath * ( 1.0 + 0.25 * uNight );
  sPos = vWater; sSlope = m.slope; sGloss = m.gloss;
}
`;

function createMeltMaterial(): THREE.MeshToonMaterial {
  const m = createWorldMaterial({
    key: 'continent-lava', surfaced: false, pall: false,
    patch: (s) => {
      Object.assign(s.uniforms, groundUniforms, { uHeat: landUniforms.uHeat, uNight: lightUniforms.uNight, uRafts: { value: rafts() } });
      s.vertexShader = s.vertexShader.replace('attribute vec3 aFx;', VERT_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\nvLine = aLine; vEnd = aEnd; vWater = ( modelMatrix * vec4( position, 1.0 ) ).xyz;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', `${GROUND_GLSL}\n${MELT_GLSL}\n${FRAG_PARS}\nvoid main() {`)
        .replace('#include <color_fragment>', FRAG)
        .replace('#include <opaque_fragment>', 'outgoingLight += meltGlow;\n#include <opaque_fragment>');
    },
  });
  m.vertexColors = false;
  return m;
}

/** Vertices across as shares of the way to the shore; the outermost pair lies in the bank, so many metres further out and lower. */
const ACROSS = [-1, -0.62, -0.22, 0.22, 0.62, 1] as const, SHOULDER = 2.6, SINK = 1.5;
/** Drawn in pieces of about this length, so that what is behind one costs nothing. From this far off every third row is enough. */
const PIECE = 420, PLAIN_M = 700;
/** Where it runs out into the sea it spreads over what it has built there before: metres further on, how wide, how high over the water. */
const FAN = [[5, 1.25, 0.30], [10, 1.55, 0.26], [16, 1.75, 0.05], [22, 1.6, -0.35], [29, 1.1, -1.4]] as const;
/** Where it dies on land its front is as thick as a man is tall, and stands on what lies there. */
const FRONT = [[4, 1.0, 0.1], [8, 0.8, -0.3], [11, 0.5, -1.6]] as const;

interface Row { x: number; z: number; dx: number; dz: number; y: number; left: number; right: number; run: number; at: number; to: number; fall: number; crust: number; /** 0..1: spread out, uneven, all of it crust. */ loose: number }
function rowsOf(f: Flow, land: Pick<Land, 'height' | 'water'>): Row[] {
  const { left, right } = shoresOf(f, land.height), n = f.n - 1, sea = f.line.mouth === 'fan', out: Row[] = [];
  for (let i = 0; i <= n; i++) out.push({ x: f.x[i]!, z: f.z[i]!, dx: f.dx[i]!, dz: f.dz[i]!, y: f.level[i]! + (sea ? 0.32 * smoothstep(40, 0, f.len - f.at[i]!) : 0), left: left[i]!, right: right[i]!, run: f.run[i]!, at: f.at[i]!, to: f.len - f.at[i]!, fall: f.fall[i]!, crust: f.crust[i]!, loose: 0 });
  // Through a breach it comes over the rim: as far as the lake lies over it, it runs with the lake, and then goes down all at once.
  const over = (i: number): number | null => { const w = land.water(f.x[i]!, f.z[i]!); return w?.kind === 'lava' && !w.flowX && !w.flowZ && w.level > f.level[i]! - 0.1 ? w.level : null; };
  let up: number | null = null; for (let i = 0, y = over(0); i < n && y !== null; i++, y = over(i)) { up = y; out[i]!.y = y - 0.12; out[i]!.fall = out[i + 1]!.fall = Math.max(out[i + 1]!.fall, Math.min(1.2, (y - out[i + 1]!.y) / 4)); }
  // Both ends go into something: back into the rock it comes from, on over the shore it has made.
  const a = out[0]!, b = out[n]!, w = (b.left + b.right) / 2;
  if (f.line.head !== 'fork') out.unshift({ ...a, x: a.x - a.dx * 4, z: a.z - a.dz * 4, y: a.y - (up === null ? 1.6 : 0.5), run: a.run - 4, at: -4, to: a.to + 4 });
  if (f.line.mouth === 'fan' || f.line.mouth === 'crust') for (const [m, k, up] of sea ? FAN : FRONT) out.push({ ...b, x: b.x + b.dx * m, z: b.z + b.dz * m, y: (sea ? 0 : b.y) + up, left: w * k, right: w * k, run: b.run + m, at: b.at + m, to: 0, fall: 0, crust: 1, loose: 1 });
  return out;
}

export interface Lava {
  readonly object: THREE.Group; readonly flows: readonly Flow[];
  /** Where smoke and steam stand over it, as whoever draws smoke wants it (frontier/puffs.ts). */
  readonly vents: readonly Item[];
  look(eye: THREE.Vector3): void; dispose(): void;
}
export function* lavaSteps(land: Pick<Land, 'rivers' | 'height' | 'water'>): Steps<Lava> {
  const object = new THREE.Group(), mat = createMeltMaterial(), flows = land.rivers.filter((l) => l.kind === 'lava' && l.points.length > 1).map(flowOf), pieces: { mesh: THREE.Mesh; near: THREE.BufferGeometry; far: THREE.BufferGeometry; box: THREE.Box3 }[] = [], vents: Item[] = [];
  object.name = 'lava';
  const wide = ACROSS.length + 2, v = new THREE.Vector3();
  const vent = (x: number, y: number, z: number, size: number, soot: number, tall: number): void => { vents.push({ id: -2 - vents.length, near: 0, far: 0, x, y, z, yaw: 0, sx: 1, sy: 1, sz: 1, gx: 0, gz: 0, lx: 0, lz: 0, lod: 0, hide: 0, plume: { at: [0, 0, 0], size, soot, tall }, key: 'vent', harm: 0, quiet: false }); };
  for (const f of flows) {
    yield 0; const all = rowsOf(f, land), last = all.length - 1; yield 0.5;
    if (f.line.head !== 'fork') vent(f.x[0]!, f.level[0]! + 0.5, f.z[0]!, 2.4, 0.75, 1.8);
    if (f.line.mouth === 'fan') for (const [m, s] of [[20, -0.9], [24, 0.7], [27, -0.1]] as const) { const b = all[last]!, w = (f.half[f.n - 1]! + 3) * s; vent(f.x[f.n - 1]! + b.dx * m - b.dz * w, 0.2, f.z[f.n - 1]! + b.dz * m + b.dx * w, 2.6 + Math.abs(s), 0.05, 1.9); }
    for (let from = 0; from < last;) {
      let to = from + 1; while (to < last && all[to]!.at - all[from]!.at < PIECE) to++; if (all[last]!.at - all[to]!.at < PIECE / 3) to = last;
      const rows = to - from + 1, pos = new Float32Array(rows * wide * 3), nor = new Float32Array(rows * wide * 3), line = new Float32Array(rows * wide * 4), end = new Float32Array(rows * wide * 4), box = new THREE.Box3();
      for (let r = 0; r < rows; r++) {
        const q = all[from + r]!, up = 1 / Math.hypot(1, q.fall);
        for (let k = 0; k < wide; k++) {
          const o = r * wide + k, rim = k === 0 || k === wide - 1, w = k < wide / 2 ? q.left : q.right, m = rim ? (k ? 1 : -1) * (w + SHOULDER) : ACROSS[k - 1]! * w, lean = rim ? 0.3 * Math.sign(m) : 0;
          // Spread out it lies in heaps and has no even edge.
          const x = q.x - q.dz * m, z = q.z + q.dx * m, rough = q.loose * (noise2(x * 0.21, z * 0.21) - 0.45) * 1.5, y = q.y + (rim ? -SINK : 0.16 * (1 - (m / w) ** 2)) + rough;
          pos.set([x, y, z], o * 3); nor.set([q.dx * q.fall * up - q.dz * lean, up, q.dz * q.fall * up + q.dx * lean], o * 3); line.set([q.run, m, w, q.crust], o * 4); end.set([q.at, q.to, q.fall, q.loose], o * 4); box.expandByPoint(v.set(x, y, z));
        }
      }
      const index = (every: number): number[] => { const out: number[] = []; for (let a = 0; a < rows - 1;) { const b = Math.min(rows - 1, a + every); for (let k = 0; k < wide - 1; k++) { const p = a * wide + k, q = b * wide + k; out.push(p, p + 1, q + 1, p, q + 1, q); } a = b; } return out; };
      const near = new THREE.BufferGeometry(); near.setAttribute('position', new THREE.BufferAttribute(pos, 3)); near.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); near.setAttribute('aLine', new THREE.BufferAttribute(line, 4)); near.setAttribute('aEnd', new THREE.BufferAttribute(end, 4));
      const far = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(near.attributes)) far.setAttribute(k, a);
      near.setIndex(index(1)); far.setIndex(index(3)); near.boundingSphere = far.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      const mesh = new THREE.Mesh(near, mat); mesh.name = 'lava'; mesh.matrixAutoUpdate = false; mesh.receiveShadow = true; object.add(mesh); pieces.push({ mesh, near, far, box });
      from = to;
    }
  }
  return {
    object, flows, vents,
    look(eye) { for (const q of pieces) q.mesh.geometry = q.box.distanceToPoint(eye) > PLAIN_M ? q.far : q.near; },
    dispose() { object.removeFromParent(); for (const q of pieces) { q.near.dispose(); q.far.dispose(); } mat.dispose(); },
  };
}
