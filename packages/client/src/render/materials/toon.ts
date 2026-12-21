import * as THREE from 'three';

/**
 * The cel shader. Three patches on MeshToonMaterial so lights, shadows, fog, skinning and
 * instancing all keep working:
 *  1. a three-step ramp evaluated analytically (crisp at any resolution, no ramp texture),
 *  2. `aFx` per-vertex data: x emissive, y cast-glow mask (characters) or wind sway (world), z outline width,
 *  3. for skinned meshes, per-character state (flash, tint, rim, glow colour) read from bone 0.
 *
 * (3) is why every character in the game can share ONE material: the state travels in the bone
 * texture that is uploaded anyway, so no uniforms, no clones and no extra state changes.
 */

/** Uniforms shared by every world material. The environment advances time and wind. */
export const worldUniforms = {
  uTime: { value: 0 },
  uWind: { value: new THREE.Vector3(0.8, 0.35, 1) },
};

const RAMP = /* glsl */`
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float t = dot( normal, lightDirection );
  // Steps sit at t = -0.02 and t = 0.52. The slight slope inside each step keeps neighbouring
  // facets distinguishable; without it large armour plates merge into one flat blob.
  float mid = smoothstep( -0.06, 0.02, t );
  float hi = smoothstep( 0.48, 0.56, t );
  float ramp = mid * 0.60 + hi * 0.34 + 0.10 * clamp( t, -0.4, 1.0 );
  return vec3( max( ramp, 0.0 ) );
}
`;

const SKIN_PARS = /* glsl */`
attribute vec3 aFx;
attribute vec3 aSmooth;
varying vec3 vFx;
varying vec3 vSmooth;
varying vec4 vCast;
varying vec4 vRim;
varying vec4 vTint;
varying vec4 vState;
`;

/** Column layout of the state "bone": cast rgb+intensity, rim rgb+strength, tint rgb+amount, flash/emissive/highlight/flash rim bias */
const SKIN_BODY = /* glsl */`
{
  mat4 st = getBoneMatrix( 0.0 );
  vCast = st[0]; vRim = st[1]; vTint = st[2]; vState = st[3];
  vFx = aFx;
  vSmooth = normalize( normalMatrix * ( skinMatrix * vec4( aSmooth, 0.0 ) ).xyz );
}
`;

const SKIN_FRAG_PARS = /* glsl */`
varying vec3 vFx;
varying vec3 vSmooth;
varying vec4 vCast;
varying vec4 vRim;
varying vec4 vTint;
varying vec4 vState;
`;

const SKIN_FRAG_COLOR = /* glsl */`
  float castMask = vFx.y;
  diffuseColor.rgb = mix( diffuseColor.rgb, vCast.rgb, castMask );
`;

const SKIN_FRAG_OUT = /* glsl */`
  float glow = max( vFx.x * vState.y, castMask * vCast.a );
  {
    // Glowing facets still need form: hot toward the eye, saturated at the edge.
    float face = max( dot( normal, normalize( vViewPosition ) ), 0.0 );
    vec3 lit = diffuseColor.rgb * ( 0.78 + 0.42 * face + glow * 0.3 );
    lit = mix( lit, vec3( 1.0, 0.93, 0.8 ), 0.5 * castMask * face * face * face );
    outgoingLight = mix( outgoingLight, lit, clamp( glow, 0.0, 1.0 ) );
  }
  {
    vec3 V = normalize( vViewPosition );
    vec3 sn = normalize( vSmooth );
    float f = 1.0 - abs( dot( sn, V ) );
    // Rim favours up-facing edges so it reads as sky light, not as a sticker border.
    float up = 0.55 + 0.45 * dot( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz, sn );
    float rim = smoothstep( 0.63, 0.69, f ) * up * ( 1.0 - clamp( glow, 0.0, 1.0 ) );
    outgoingLight += vRim.rgb * rim * vRim.a * ( 0.22 + diffuseColor.rgb );
    outgoingLight += diffuseColor.rgb * vState.z * 0.35;
  }
  outgoingLight = mix( outgoingLight, vTint.rgb * ( 0.18 + 1.1 * dot( outgoingLight, vec3( 0.3, 0.5, 0.2 ) ) ), vTint.a );
  // White-hot, but the facets survive: a hit should look bright, not like a missing texture.
  outgoingLight = mix( outgoingLight, vec3( 1.25, 1.12, 0.92 ) * ( 0.62 + 0.5 * max( dot( normal, normalize( vViewPosition ) ), 0.0 ) ), vState.x * 0.88 );
`;

const WORLD_PARS = /* glsl */`
attribute vec3 aFx;
varying float vGlow;
uniform float uTime;
uniform vec3 uWind;
`;

/** Sway in world space so a field of tufts bends the same way whatever yaw each instance has. */
const WORLD_BODY = /* glsl */`
vGlow = aFx.x;
if ( aFx.y > 0.0 ) {
  #ifdef USE_INSTANCING
    vec3 wp = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;
  #else
    vec3 wp = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
  #endif
  float gust = sin( uTime * 1.35 + wp.x * 0.32 + wp.z * 0.21 ) * 0.6 + sin( uTime * 3.1 + wp.x * 0.9 - wp.z * 0.7 + wp.y * 1.3 ) * 0.4;
  vec3 push = vec3( uWind.x, -0.12 * abs( gust ), uWind.y ) * ( 0.35 + gust ) * uWind.z * aFx.y;
  #ifdef USE_INSTANCING
    mat3 im = mat3( instanceMatrix );
    push = ( push * im ) / dot( im[1], im[1] );
  #endif
  transformed += push;
}
`;

/**
 * Cast shadows get the same hard step as the ramp; PCF blur would smear airbrush gradients across
 * facets. On facets the light only grazes, the ramp already darkens and the shadow map only adds
 * stair-stepped acne, so it is faded out there.
 */
const STEPPED_LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replace(/\? (getShadow\([^;]*\)) : 1\.0;/g, '? mix( 1.0, smoothstep( 0.30, 0.62, $1 ), smoothstep( 0.10, 0.40, dot( geometryNormal, directLight.direction ) ) ) : 1.0;');

function patchRamp(fragment: string): string {
  return fragment.replace('#include <gradientmap_pars_fragment>', RAMP).replace('#include <lights_fragment_begin>', STEPPED_LIGHTS);
}

function createCharacterMaterial(): THREE.MeshToonMaterial {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, shadowSide: THREE.FrontSide });
  m.name = 'toon-character';
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('void main() {', `${SKIN_PARS}\nvoid main() {`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n${SKIN_BODY}`);
    s.fragmentShader = patchRamp(s.fragmentShader)
      .replace('void main() {', `${SKIN_FRAG_PARS}\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${SKIN_FRAG_COLOR}`)
      .replace('#include <opaque_fragment>', `${SKIN_FRAG_OUT}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'frontier-toon-character';
  return m;
}

function createWorldMaterial(): THREE.MeshToonMaterial {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, shadowSide: THREE.FrontSide });
  m.name = 'toon-world';
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = worldUniforms.uTime;
    s.uniforms.uWind = worldUniforms.uWind;
    s.vertexShader = s.vertexShader
      .replace('void main() {', `${WORLD_PARS}\nvoid main() {`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${WORLD_BODY}`);
    s.fragmentShader = patchRamp(s.fragmentShader)
      .replace('void main() {', 'varying float vGlow;\nvoid main() {')
      .replace('#include <opaque_fragment>', 'outgoingLight = mix( outgoingLight, diffuseColor.rgb * ( 1.0 + vGlow * 0.6 ), min( vGlow, 1.0 ) );\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'frontier-toon-world';
  return m;
}

let characterMaterial: THREE.MeshToonMaterial | null = null;
let worldMaterial: THREE.MeshToonMaterial | null = null;

/** The one material every character shares. Never clone or dispose it per instance. */
export function toonCharacterMaterial(): THREE.MeshToonMaterial {
  return (characterMaterial ??= createCharacterMaterial());
}

/** The one opaque material for terrain, props, foliage and cloth. Works with InstancedMesh. */
export function toonWorldMaterial(): THREE.MeshToonMaterial {
  return (worldMaterial ??= createWorldMaterial());
}
