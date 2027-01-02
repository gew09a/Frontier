import * as THREE from 'three';
import { PLAIN } from '../../graphics.ts';
import { flatUniforms } from './air.ts';
import { createWorldMaterial } from '../../materials/index.ts';
import { CARD_LAYER } from '../../materials/surfaces.ts';

/**
 * What a giant wears. Both are the world's own material with something laid into it, so light, haze, rain, night and the opening between lens and player are those of
 * everything else. The bark takes its grain from the bark of ordinary trees, and over that lie plates as large as doors with seams one could put an arm into.
 */
const blank = (r: number, g: number, b: number): THREE.DataTexture => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
export const giantUniforms = {
  uBark: { value: blank(190, 255, 128) as THREE.Texture }, uLeaves: { value: blank(128, 255, 0) as THREE.Texture },
};
let loading: Promise<void> | null = null;
/** Once per page; without them she is drawn plain. */
export function loadGiants(): Promise<void> {
  const load = (url: string, wrap: THREE.Wrapping): Promise<THREE.Texture> => new THREE.TextureLoader().loadAsync(url).then((t) => { t.wrapS = t.wrapT = wrap; t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.anisotropy = PLAIN ? 1 : 8; return t; });
  return (loading ??= Promise.all([load(new URL('./pictures/bark.webp', import.meta.url).href, THREE.RepeatWrapping), load(new URL('./pictures/leaves.webp', import.meta.url).href, THREE.ClampToEdgeWrapping)]).then(([b, l]) => { giantUniforms.uBark.value = b!; giantUniforms.uLeaves.value = l!; }, (e: unknown) => { console.warn('the pictures of the giants are missing, they will look plain', e); }));
}

const BARK_PARS = /* glsl */`
uniform sampler2D uBark;
varying vec4 vBark; // where on the plates, how much of them, light of the lamps
float barkHigh( vec2 q ) { return texture2D( uBark, q ).r; }
`;
/** Metres from the seam to the back of a plate, as the light sees it. */
const DEEP_M = 0.34;
const BARK_PAINT = /* glsl */`
if ( vBark.z > 0.01 ) {
  vec3 near = texture2D( uBark, vBark.xy ).rgb;
  // The same plates once more, seven times as large: from the road one sees those.
  vec3 far = texture2D( uBark, vBark.xy * vec2( 0.3333, 0.1428 ) + vec2( 0.13, 0.41 ) ).rgb;
  float seam = mix( 1.0, mix( 1.0, near.g, 0.75 ) * mix( 0.56, 1.0, smoothstep( 0.02, 0.62, near.r ) ), vBark.z ), wide = mix( 1.0, mix( 0.62, 1.08, smoothstep( 0.05, 0.7, far.r ) ), vBark.z );
  diffuseColor.rgb *= seam * wide * mix( 1.0, 0.74 + 0.52 * near.b, vBark.z );
  // What lies deep is colder.
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.80, 0.84, 1.10 ), ( 1.0 - near.r ) * 0.6 * vBark.z );
}
`;
const BARK_BEND = PLAIN ? '' : /* glsl */`
if ( vBark.z > 0.01 ) {
  vec2 bx = dFdx( vBark.xy ), by = dFdy( vBark.xy ); float h0 = barkHigh( vBark.xy );
  vec2 dh = vec2( barkHigh( vBark.xy + bx ) - h0, barkHigh( vBark.xy + by ) - h0 ) * ${DEEP_M.toFixed(2)} * vBark.z;
  vec3 px = dFdx( - vViewPosition ), py = dFdy( - vViewPosition ), r1 = cross( py, normal ), r2 = cross( normal, px ); float det = dot( px, r1 );
  normal = normalize( abs( det ) * normal - sign( det ) * ( dh.x * r1 + dh.y * r2 ) );
}
`;
/** The trees of the Giant Forest are three times as thick as they look with plates as large as doors: over the same plates lies a finer grain, as small as a hand, and what was a plate is only a shade broader or darker. */
const FINE_PAINT = /* glsl */`
if ( vBark.z > 0.01 ) {
  vec3 near = texture2D( uBark, vBark.xy * vec2( 3.3, 3.7 ) ).rgb, mid = texture2D( uBark, vBark.xy * vec2( 0.87, 0.71 ) + vec2( 0.31, 0.07 ) ).rgb, far = texture2D( uBark, vBark.xy * vec2( 0.3333, 0.1428 ) + vec2( 0.13, 0.41 ) ).rgb;
  float seam = mix( 1.0, near.g, 0.72 ) * mix( 0.60, 1.0, smoothstep( 0.02, 0.62, near.r ) ), broad = mix( 0.74, 1.05, smoothstep( 0.03, 0.5, mid.r ) ) * mix( 0.66, 1.10, smoothstep( 0.05, 0.7, far.r ) );
  diffuseColor.rgb *= mix( 1.0, seam * broad * ( 0.76 + 0.24 * near.b + 0.26 * mid.b ), vBark.z );
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.80, 0.84, 1.10 ), ( 1.0 - near.r ) * 0.5 * vBark.z );
}
`;
const LAMPLIGHT = /* glsl */`
outgoingLight += diffuseColor.rgb * vec3( 1.0, 0.56, 0.22 ) * vBark.w * uDark * 1.5;
`;
/**
 * She stands in weather of her own: a little more air lies between two of her parts than between other things, or an oak at a stone's throw and she at half a mile would look the same.
 */
const FAR_OFF = (glsl: string): string => PLAIN ? glsl.replace('void main() {', 'uniform vec3 uFlat;\nvoid main() {').replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', 'gl_FragColor.rgb = mix( gl_FragColor.rgb, uFlat, fogFactor );') : glsl.replace('hazeOf( hazeWay, cameraPosition.y ) )', '1.0 - ( 1.0 - hazeOf( hazeWay, cameraPosition.y ) ) * ( 0.50 + 0.50 * exp( - max( 0.0, length( hazeWay ) - 70.0 ) / 430.0 ) ) )');
let leaves: THREE.MeshToonMaterial | null = null; const barks: (THREE.MeshToonMaterial | undefined)[] = [];
/** `walked`: what one stands on stays whole; all else opens up between the lens and the player. `fine`: the trees of the Giant Forest. */
export function barkMaterial(walked = false, fine = false): THREE.MeshToonMaterial {
  return (barks[fine ? 2 : walked ? 1 : 0] ??= createWorldMaterial({ key: fine ? 'forest-bark' : walked ? 'giant-boards' : 'giant-bark', ...(walked ? {} : { seeThrough: true }), fogBase: 0.3, patch: (s) => {
    Object.assign(s.uniforms, giantUniforms, flatUniforms);
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 aBark;\nvarying vec4 vBark;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBark = aBark;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${BARK_PARS}\nvoid main() {`).replace('#include <alphatest_fragment>', `${fine ? FINE_PAINT : BARK_PAINT}\n#include <alphatest_fragment>`)
      .replace('#include <opaque_fragment>', `${LAMPLIGHT}\n#include <opaque_fragment>`).replace(/normal = surfBend\([^;]*;/, (m) => `${m}\n${fine ? BARK_BEND.replace('barkHigh( vBark.xy )', 'barkHigh( at )').replace('vec2 bx = dFdx( vBark.xy ), by = dFdy( vBark.xy );', 'vec2 at = vBark.xy * vec2( 3.3, 3.7 ), bx = dFdx( at ), by = dFdy( at );').replaceAll('vBark.xy + b', 'at + b').replace(DEEP_M.toFixed(2), '0.11') : BARK_BEND}`);
    s.fragmentShader = FAR_OFF(s.fragmentShader);
  } }));
}

/** What grows at her foot and along the road: the same as other plants of the world, but seen from both sides, and lit like the ground where it says so. */
let green: THREE.MeshToonMaterial | null = null;
export function floraMaterial(): THREE.MeshToonMaterial {
  if (green) return green;
  green = createWorldMaterial({ key: 'giant-flora', leafy: true, patch: (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 aBark;\nvarying float vLamp;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp = aBark.w;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vLamp;\nvoid main() {').replace('#include <normal_fragment_begin>', `float faceDirection = gl_FrontFacing ? 1.0 : - 1.0; vec3 normal = normalize( vNormal ); if ( ! gl_FrontFacing && vTexN.w < ${(CARD_LAYER - 0.5).toFixed(1)} ) normal = - normal; vec3 nonPerturbedNormal = normal;`)
      // A leaf with the sun behind it is lighter than one with the sun on it.
      .replace('#include <opaque_fragment>', `#if NUM_DIR_LIGHTS > 0
outgoingLight += diffuseColor.rgb * vec3( 1.2, 1.3, 0.5 ) * directionalLights[ 0 ].color * 0.10 * max( 0.0, dot( normalize( vViewPosition ), - directionalLights[ 0 ].direction ) * 0.5 + 0.5 );
#endif
${LAMPLIGHT.replace('vBark.w', 'vLamp')}\n#include <opaque_fragment>`);
  } });
  green.side = THREE.DoubleSide; return green;
}

/**
 * Leaves on cards, thousands to a crown. A tuft is lit like the round thing it stands for, not like the card; and whoever looks up sees the sun come through where there is
 * little above: that is what makes it a wood one stands in and no ceiling.
 */
export function leafMaterial(): THREE.MeshToonMaterial {
  if (leaves) return leaves;
  leaves = createWorldMaterial({ key: 'giant-leaves', surfaced: false, leafy: true, patch: (s) => {
    Object.assign(s.uniforms, giantUniforms, flatUniforms);
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 aLeaf;\nvarying vec4 vLeaf;\nvoid main() {').replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
vLeaf = aLeaf;
{ // A crown this large breathes; it does not shake.
  float t = uTime * 0.42 + transformed.x * 0.035 + transformed.z * 0.028, q = uTime * 1.1 + transformed.x * 0.21 + transformed.y * 0.17;
  transformed += ( vec3( uWind.x, 0.0, uWind.y ) * sin( t ) * 0.9 + vec3( 0.25, 0.35, - 0.2 ) * sin( q ) * 0.45 ) * uWind.z;
}`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D uLeaves;\nvarying vec4 vLeaf;\nfloat leafLit = 0.0;\nvoid main() {')
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
{
  vec2 px = fwidth( vLeaf.xy ) * vec2( 1024.0, 512.0 ); float lod = max( 0.0, log2( max( max( px.x, px.y ), 1.0 ) ) - 0.9 );
  vec2 k = textureLod( uLeaves, vLeaf.xy, min( lod, 6.0 ) ).rg;
  // Far away the holes between the leaves close, or a crown would dissolve into dots.
  if ( k.g < mix( 0.50, 0.30, clamp( lod / 4.0, 0.0, 1.0 ) ) ) discard;
  diffuseColor.rgb *= 0.40 + 1.22 * k.r; leafLit = k.r;
}`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;')
      .replace('#include <opaque_fragment>', /* glsl */`
#if NUM_DIR_LIGHTS > 0
{
  vec3 sun = directionalLights[ 0 ].direction, eye = normalize( vViewPosition ); float into = max( dot( eye, - sun ), 0.0 ), under = max( - dot( normal, sun ), 0.0 );
  outgoingLight += diffuseColor.rgb * vec3( 1.30, 1.42, 0.42 ) * directionalLights[ 0 ].color * vLeaf.w * ( 0.10 + 0.85 * under + 0.95 * into * into );
}
#endif
${PLAIN ? 'outgoingLight = max( outgoingLight, mix( vec3( 0.050, 0.092, 0.026 ), vec3( 0.150, 0.250, 0.055 ), leafLit * ( 0.45 + 0.55 * vLeaf.w ) ) * ( 1.0 - 0.86 * uDark ) ); // Few lights are lit for weak machines, and none from below.' : ''}
#include <opaque_fragment>`);
    // The leaves are what keeps the light off; how much of it gets to each of them they know themselves.
    s.fragmentShader = FAR_OFF(s.fragmentShader).replace('if ( uGiant.w > 0.0 )', 'if ( false )');
  } });
  leaves.side = THREE.DoubleSide;
  return leaves;
}
