import * as THREE from 'three';
import { cloudMaterial } from './cloud.ts';
import { COMMON_VERT, LEGS, OUTPUT, effectUniforms, instanceBuffer, type InstanceBuffer } from './glsl.ts';
import { SHAPES, SHAPE_CAPACITY, shapeGeometry, type ShapeName } from './shapes.ts';

/**
 * Opaque instanced solids: shards, chunks, arrows, ice. One draw call per shape in use. They write
 * depth and never blend, so a burst of sixty shards has sixty crisp silhouettes and no sorting.
 * Puffs live in the same pools but are drawn as clouds (cloud.ts).
 */
export interface Solids {
  readonly object: THREE.Object3D;
  /**
   * Draw one solid this frame. `glow` 0 = painted by the sun, 1 = its own light (hot toward the eye).
   * `wear` 0 = fresh, 1 = about to go: only clouds show it, by coming apart.
   */
  put(shape: ShapeName, x: number, y: number, z: number, q: THREE.Quaternion, sx: number, sy: number, sz: number, ramp: number, stage: number, glow: number, wear?: number): void;
  flush(): void;
  readonly triangles: number;
  readonly drawCalls: number;
  dispose(): void;
}

const VERT = /* glsl */`
attribute vec4 iPos;
attribute vec4 iQuat;
attribute vec4 iSize;
attribute vec2 iLook;
attribute float aFacet;
uniform vec3 uSun;
flat varying vec3 vCol;
#include <fog_pars_vertex>
${COMMON_VERT}
${LEGS}
void main() {
  // Solids cannot fade, so one that would cover the player's legs shrinks out of the way.
  float keep = clearOfLegs( iPos.xyz, max( iSize.x, max( iSize.y, iSize.z ) ) );
  vec3 p = qrot( iQuat, position * iSize.xyz * keep ) + iPos.xyz;
  vec3 n = normalize( qrot( iQuat, normal / max( iSize.xyz, vec3( 1e-3 ) ) ) );
  vec3 eye = normalize( cameraPosition - p );
  float ndl = dot( n, uSun ), face = dot( n, eye );
  // Painted: three hard steps from the sun. Glowing: hottest where the facet looks at you.
  float sun = ndl > 0.42 ? -0.45 : ( ndl > -0.12 ? 0.3 : 1.05 );
  float hot = face > 0.72 ? -0.6 : ( face > 0.38 ? 0.2 : 0.9 );
  float stage = iSize.w + mix( sun, hot, iLook.x ) + ( aFacet - 0.5 ) * 0.5;
  vCol = rampAt( iPos.w, stage ) * ( 0.94 + 0.12 * aFacet ) * ( 1.0 + 0.10 * iLook.x );
  vec4 mvPosition = viewMatrix * vec4( p, 1.0 );
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */`
flat varying vec3 vCol;
#include <common>
#include <fog_pars_fragment>
void main() {
  gl_FragColor = vec4( vCol, 1.0 );
  ${OUTPUT}
}`;

interface Pool { mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>; buf: InstanceBuffer; tris: number }

export function createSolids(): Solids {
  const object = new THREE.Group();
  object.name = 'vfx-solids';
  const hard = new THREE.ShaderMaterial({ name: 'vfx-solid', vertexShader: VERT, fragmentShader: FRAG, uniforms: effectUniforms(), fog: true }), cloud = cloudMaterial();
  const pools = {} as Record<ShapeName, Pool>;
  let triangles = 0, drawCalls = 0;
  for (const s of SHAPES) {
    const geo = shapeGeometry(s);
    const buf = instanceBuffer(geo, SHAPE_CAPACITY[s], [['iPos', 4], ['iQuat', 4], ['iSize', 4], ['iLook', 2]]);
    const mesh = new THREE.Mesh(geo, s === 'puff' ? cloud.material : hard);
    mesh.name = `vfx-${s}`;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    object.add(mesh);
    pools[s] = { mesh, buf, tris: geo.getAttribute('position').count / 3 };
  }
  return {
    object,
    put(shape, x, y, z, q, sx, sy, sz, ramp, stage, glow, wear = 0) {
      const b = pools[shape].buf, o = b.next();
      if (o < 0) return;
      const d = b.data;
      d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = ramp;
      d[o + 4] = q.x; d[o + 5] = q.y; d[o + 6] = q.z; d[o + 7] = q.w;
      d[o + 8] = sx; d[o + 9] = sy; d[o + 10] = sz; d[o + 11] = stage;
      d[o + 12] = glow; d[o + 13] = wear;
    },
    flush() {
      triangles = 0; drawCalls = 0;
      for (const s of SHAPES) {
        const p = pools[s], n = p.buf.count;
        if (n > 0) { drawCalls++; triangles += n * p.tris; }
        p.buf.flush(p.mesh);
      }
    },
    get triangles() { return triangles; },
    get drawCalls() { return drawCalls; },
    dispose() {
      object.removeFromParent();
      for (const s of SHAPES) pools[s].mesh.geometry.dispose();
      hard.dispose(); cloud.dispose();
    },
  };
}
