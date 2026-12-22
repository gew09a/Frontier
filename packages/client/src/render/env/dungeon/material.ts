import * as THREE from 'three';
import { createWorldMaterial } from '../../materials/index.ts';

/**
 * Stone and wood indoors. Their light is painted on already (light.ts), so lamps that three.js knows
 * about, which are there for the people, must not light them a second time. What comes on top are the
 * few flames right around the player, trembling, and whatever the bell does.
 */
export const LAMPS = 8;
export const lampUniforms = {
  /** World position; w: reach. */
  uLampAt: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -100, 0, 1)) },
  /** Colour times what it has more or less than usual right now; may be below zero. */
  uLampGlow: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3()) },
};

const PARS = /* glsl */`
varying vec3 vWorldAt;
uniform vec4 uLampAt[${LAMPS}];
uniform vec3 uLampGlow[${LAMPS}];
`;
const VERT = /* glsl */`
{
  vec4 wq = vec4( transformed, 1.0 );
  #ifdef USE_BATCHING
    wq = batchingMatrix * wq;
  #endif
  vWorldAt = ( modelMatrix * wq ).xyz;
}
`;
const GLOW = /* glsl */`
{
  vec3 extra = vec3( 0.0 );
  for ( int i = 0; i < ${LAMPS}; i ++ ) {
    float d = distance( vWorldAt, uLampAt[ i ].xyz ), k = max( 1.0 - d / uLampAt[ i ].w, 0.0 );
    extra += uLampGlow[ i ] * k * k;
  }
  outgoingLight = max( outgoingLight + diffuseColor.rgb * extra, vec3( 0.0 ) );
}
`;

function patch(s: THREE.WebGLProgramParametersWithUniforms): void {
  Object.assign(s.uniforms, lampUniforms);
  s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vWorldAt;\nvoid main() {').replace('#include <project_vertex>', `${VERT}\n#include <project_vertex>`);
  s.fragmentShader = s.fragmentShader
    .replace('void main() {', `${PARS}\nvoid main() {`)
    .replace(/#if \( NUM_POINT_LIGHTS > 0 \) && defined\( RE_Direct \)/g, '#if 0')
    .replace('#include <opaque_fragment>', `${GLOW}\n#include <opaque_fragment>`);
}

let shell: THREE.MeshToonMaterial | null = null, things: THREE.MeshToonMaterial | null = null;
/** Walls, floors, vaults. Drawn from inside only: from behind they are not there, and the camera can look in from outside. */
export const shellMaterial = (): THREE.MeshToonMaterial => (shell ??= createWorldMaterial({ key: 'hall-shell', pall: false, patch }));
/** Furniture and pillars: opens up between the camera and the player. */
export const thingMaterial = (): THREE.MeshToonMaterial => (things ??= createWorldMaterial({ key: 'hall-things', pall: false, seeThrough: true, patch: (s) => { patch(s); s.fragmentShader = `#define GLOW_SHAPED\n${s.fragmentShader}`; } }));
