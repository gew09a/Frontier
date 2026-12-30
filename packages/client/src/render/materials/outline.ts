import * as THREE from 'three';
import { PAINTED, styleUniforms } from './look.ts';
import { ranked } from './ranked.ts';
import { GONE_FRAG, GONE_STEPS, INK_M } from './toon.ts';

/**
 * Inverted-hull ink line. Width is a fraction of screen height (so it looks the same at any
 * resolution), capped in world units (so far characters do not turn into blobs) and thinned
 * with distance. Highlighted characters get a thick bright line instead of the dark one.
 */
const PARS = /* glsl */`
attribute vec3 aFx;
attribute vec3 aSmooth;
uniform vec4 uBodies;
varying vec4 vInk;
varying float vGone;
`;

const BODY = /* glsl */`
{
  mat4 st = getBoneMatrix( 0.0 );
  float hl = st[3].z;
  vGone = floor( st[2].w * 0.5 + 0.01 ) / ${GONE_STEPS}.0;
  vec3 n = normalize( normalMatrix * TURNED( ( skinMatrix * vec4( aSmooth, 0.0 ) ).xyz ) );
  float depth = max( -mvPosition.z, 0.1 );
  float perScreen = depth / projectionMatrix[1][1];
  // Whoever can be fought (FOE in toon.ts) keeps a line one can see from far off; everybody else's grows thin.
  float foe = step( 5.0, st[1].w ), fade = mix( 1.0, mix( 0.45, 0.8, foe ), smoothstep( 12.0, 45.0, depth ) );
  float w = min( perScreen * 0.0052 * fade, 0.045 + foe * 0.0020 * max( 0.0, depth - 12.0 ) ) * ( 1.0 + hl * 0.9 ) * ( 1.0 - smoothstep( mix( 0.62, 0.82, foe ), 0.98, depth / mix( ${INK_M.folk}.0, ${INK_M.foe}.0, foe ) ) ) * aFx.z * ${PAINTED ? 'mix( uBodies.z, 1.0, hl )' : '1.0'};
  mvPosition.xyz += n * w;
  // Nudge the hull away from the eye: keeps ink on the silhouette and out of shallow creases.
  mvPosition.z -= w * 0.9;
  gl_Position = projectionMatrix * mvPosition;
  vInk = vec4( mix( vec3( 0.018, 0.012, 0.028 ), vec3( 1.0, 0.86, 0.55 ), hl ), hl );
}
`;

/** `by`: for bodies whose colours are pictures (modelled.ts). Their line is finer, and more of it is their own colour. */
export function createOutlineMaterial(by?: { name: string; uniforms: Record<string, THREE.IUniform>; vertexPars: string; vertex: string; pars: string }): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ vertexColors: !by, side: THREE.BackSide });
  m.name = by?.name ?? 'outline';
  m.onBeforeCompile = (s) => {
    s.uniforms.uBodies = styleUniforms.uBodies; if (by) Object.assign(s.uniforms, by.uniforms);
    s.vertexShader = ranked(s.vertexShader)
      .replace('void main() {', `${by ? `${PARS.replace('attribute vec3 aFx;', 'const vec3 aFx = vec3( 0.0, 0.0, 0.72 );')}${by.vertexPars}` : PARS}\nvoid main() {`)
      // MeshBasicMaterial already builds skinMatrix when USE_SKINNING is defined.
      .replace('#include <project_vertex>', `#include <project_vertex>\n${BODY}${by?.vertex ?? ''}`);
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `varying vec4 vInk;\n${GONE_FRAG}${by?.pars ?? ''}\nvoid main() {\ncomeOrGo();`)
      // Ink is a very dark version of the paint underneath, not flat black.
      .replace('#include <color_fragment>', by ? 'diffuseColor.rgb = mix( vec3( 0.0018, 0.0009, 0.0007 ) + painted().rgb * 0.15, vInk.rgb, vInk.a );' : 'diffuseColor.rgb = mix( vInk.rgb + vColor.rgb * 0.10, vInk.rgb, vInk.a );');
  };
  m.customProgramCacheKey = () => `frontier-${m.name}`;
  return m;
}

let outline: THREE.MeshBasicMaterial | null = null, rankOutline: THREE.MeshBasicMaterial | null = null;

/** As toonCharacterMaterial. */
export function outlineMaterial(for_: 'one' | 'ranks' = 'one'): THREE.MeshBasicMaterial {
  return for_ === 'one' ? (outline ??= createOutlineMaterial()) : (rankOutline ??= createOutlineMaterial());
}
