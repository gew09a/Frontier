import * as THREE from 'three';
import type { RiverLine } from '@frontier/shared';
import { createWorldMaterial } from '../../materials/index.ts';
import { flowOf, type Flow } from './flows.ts';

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
attribute vec4 aLine; // metres along as it is carried, metres from the middle, half the width, crust
attribute vec4 aEnd; // metres from the head, metres to the mouth, rise over run, room for the bank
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
  float head = 1.0 - smoothstep( 2.0, 26.0, vEnd.x ), tail = 1.0 - smoothstep( 4.0, 60.0, vEnd.y );
  float rim = 0.35 + 0.13 * vLine.z + vLine.w * 0.16 * vLine.z + vLine.z * ( 0.42 * head + 0.55 * tail );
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

/** Vertices across as shares of the half width; the outermost pair lies in the bank, so many metres further out and lower. */
const ACROSS = [-1, -0.62, -0.22, 0.22, 0.62, 1] as const, SHOULDER = 3.4, SINK = 1.7;
/** Drawn in pieces of about this length, so that what is behind one costs nothing. From this far off every third row is enough. */
const PIECE = 420, PLAIN_M = 700;

export interface Lava { readonly object: THREE.Group; readonly flows: readonly Flow[]; look(eye: THREE.Vector3): void; dispose(): void }
export function createLava(lines: readonly RiverLine[]): Lava {
  const object = new THREE.Group(), mat = createMeltMaterial(), flows = lines.filter((l) => l.kind === 'lava' && l.points.length > 1).map(flowOf), pieces: { mesh: THREE.Mesh; near: THREE.BufferGeometry; far: THREE.BufferGeometry; box: THREE.Box3 }[] = [];
  object.name = 'lava';
  const wide = ACROSS.length + 2, v = new THREE.Vector3();
  for (const f of flows) for (let from = 0; from + 1 < f.n;) {
    let to = from + 1; while (to + 1 < f.n && f.at[to]! - f.at[from]! < PIECE) to++; if (f.len - f.at[to]! < PIECE / 3) to = f.n - 1;
    const rows = to - from + 1, pos = new Float32Array(rows * wide * 3), nor = new Float32Array(rows * wide * 3), line = new Float32Array(rows * wide * 4), end = new Float32Array(rows * wide * 4), box = new THREE.Box3();
    for (let r = 0; r < rows; r++) {
      const i = from + r, w = f.half[i]!, up = 1 / Math.hypot(1, f.fall[i]!);
      for (let k = 0; k < wide; k++) {
        const o = r * wide + k, rim = k === 0 || k === wide - 1, m = rim ? (k ? 1 : -1) * (w + SHOULDER) : ACROSS[k - 1]! * w, x = f.x[i]! - f.dz[i]! * m, z = f.z[i]! + f.dx[i]! * m, y = f.level[i]! + (rim ? -SINK : 0.16 * (1 - (m / w) ** 2)), lean = rim ? 0.3 * Math.sign(m) : 0;
        pos.set([x, y, z], o * 3); nor.set([f.dx[i]! * f.fall[i]! * up - f.dz[i]! * lean, up, f.dz[i]! * f.fall[i]! * up + f.dx[i]! * lean], o * 3); line.set([f.run[i]!, m, w, f.crust[i]!], o * 4); end.set([f.at[i]!, f.len - f.at[i]!, f.fall[i]!, 0], o * 4); box.expandByPoint(v.set(x, y, z));
      }
    }
    const index = (every: number): number[] => { const out: number[] = []; for (let a = 0; a < rows - 1;) { const b = Math.min(rows - 1, a + every); for (let k = 0; k < wide - 1; k++) { const p = a * wide + k, q = b * wide + k; out.push(p, p + 1, q + 1, p, q + 1, q); } a = b; } return out; };
    const near = new THREE.BufferGeometry(); near.setAttribute('position', new THREE.BufferAttribute(pos, 3)); near.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); near.setAttribute('aLine', new THREE.BufferAttribute(line, 4)); near.setAttribute('aEnd', new THREE.BufferAttribute(end, 4));
    const far = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(near.attributes)) far.setAttribute(k, a);
    near.setIndex(index(1)); far.setIndex(index(3)); near.boundingSphere = far.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const mesh = new THREE.Mesh(near, mat); mesh.name = 'lava'; mesh.matrixAutoUpdate = false; mesh.receiveShadow = true; object.add(mesh); pieces.push({ mesh, near, far, box });
    from = to;
  }
  return {
    object, flows,
    look(eye) { for (const q of pieces) q.mesh.geometry = q.box.distanceToPoint(eye) > PLAIN_M ? q.far : q.near; },
    dispose() { object.removeFromParent(); for (const q of pieces) { q.near.dispose(); q.far.dispose(); } mat.dispose(); },
  };
}
