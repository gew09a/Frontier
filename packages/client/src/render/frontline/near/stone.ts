import * as THREE from 'three';
import { createWorldMaterial } from '../../materials/index.ts';

/**
 * What the giants are made of: the world's own stone, laid on from all three sides in the grain of a hand and once more in the grain of a house, so that they are rock from ten steps and from two miles. Courses one over the other, darker where rain runs
 * down, rust and pale lichen, moss where it can lie, and on the shoulders the heather of the moor.
 */
const paint = (wood: boolean): string => (wood ? PAINT.replace('surfRound( SURF_STONE, P + 31.0, N, 8.5 )', 'surfRound( SURF_BARK, G, GN, 5.0 )').replace('surfRound( SURF_STONE, P, N, 1.7 )', 'surfRound( SURF_BARK, G, GN, 1.9 )').replace('// GRAIN', 'float lying = 1.0 - smoothstep( 4.0, 9.0, vRockUp ); vec3 G = mix( P, P.yxz, step( 0.5, lying ) ), GN = mix( N, N.yxz, step( 0.5, lying ) );').replace('wall * smoothstep( 0.44, 0.56, run )', '0.0') : PAINT);
const PAINT = /* glsl */`
{
  vec3 P = vRockAt, N = normalize( vRockN ); float far = length( vViewPosition ), ao = vColor.r;
  // GRAIN
  Surf big = surfRound( SURF_STONE, P + 31.0, N, 8.5 ); vec3 slope = big.slope * 0.55; float h = big.h;
  vec3 tint = big.tint;
  if ( far < 420.0 ) { float near = 1.0 - smoothstep( 260.0, 420.0, far ); Surf s = surfRound( SURF_STONE, P, N, 1.7 ); tint *= mix( vec3( 1.0 ), s.tint, 0.85 * near ); slope += s.slope * near; h = mix( h, h * 0.5 + s.h * 0.5, near ); }
  vec2 q = vec2( P.x + P.z * 0.7, P.z - P.x * 0.6 ); float wide = texture( uSurfTint, vec3( q / 61.0, float( SURF_EARTH ) ) ).g, mid = texture( uSurfTint, vec3( vec2( q.x * 0.9, P.y * 0.55 + q.y * 0.2 ) / 23.0, float( SURF_EARTH ) ) ).g, run = texture( uSurfTint, vec3( vec2( q.x + q.y, P.y * 0.07 ) / 13.0, float( SURF_EARTH ) ) ).g;
  // Every course of the rock has a tone of its own, and a dark joint under it here and there.
  float y = P.y * 0.95 + P.x * 0.07 + P.z * 0.04 + ( mid - 0.5 ) * 5.0, course = texture( uSurfTint, vec3( y / 31.0, 0.37, float( SURF_SCREE ) ) ).g, seam = abs( fract( y * 0.187 + wide * 0.6 ) - 0.5 );
  vec3 c = mix( uStoneDark, uStonePale, clamp( 0.52 + 1.5 * ( course - 0.5 ) + 0.5 * ( mid - 0.5 ) + 0.55 * ( h - 0.5 ), 0.0, 1.0 ) ); float wall = 1.0 - smoothstep( 0.25, 0.75, abs( N.y ) );
  c *= mix( 1.0, mix( 0.50, 1.0, smoothstep( 0.0, 0.055, seam ) ), wall * smoothstep( 0.44, 0.56, run ) ) * mix( 0.80, 1.04, smoothstep( 0.25, 0.8, big.open ) );
  c = mix( c, uStoneDark * 0.62, wall * smoothstep( 0.49, 0.41, run ) * 0.55 ); c = mix( c, uStoneRust, smoothstep( 0.53, 0.66, wide + 0.35 * ( mid - 0.5 ) ) * 0.42 );
  c *= mix( vec3( 1.0 ), tint, far < 420.0 ? 0.7 : 0.45 );
  float lie = smoothstep( 0.30, 0.72, N.y + ( h - 0.5 ) * 0.5 + ( mid - 0.5 ) * 0.9 ), foot = smoothstep( 9.0, 0.5, vRockUp + ( wide - 0.5 ) * 12.0 ) * 0.55; lie = max( lie, foot * smoothstep( -0.3, 0.5, N.y + ( h - 0.5 ) ) );
  if ( lie > 0.01 ) { Surf m = surfRound( SURF_MOSS, P, N, far < 420.0 ? 1.6 : 9.0 ); vec3 green = mix( uMossDark, uMossPale, clamp( 0.5 + 1.8 * ( mid - 0.5 ) + ( m.h - 0.5 ), 0.0, 1.0 ) ); green = mix( green, uBloom, smoothstep( 0.80, 0.97, N.y ) * smoothstep( 0.46, 0.56, run * 0.4 + wide * 0.6 ) * uBloomed ); c = mix( c, green * mix( vec3( 1.0 ), m.tint, 0.7 ), lie ); slope = mix( slope, m.slope, lie * 0.7 ); }
  diffuseColor.rgb = c * mix( vec3( 0.62, 0.64, 0.74 ), vec3( 1.0 ), ao ) * ( 0.30 + 0.70 * ao );
  sPos = P; sSlope = slope;
}
`;
export interface StoneLook { readonly key: string; readonly dark: string; readonly pale: string; readonly rust: string; readonly moss: readonly [string, string]; readonly bloom: string; /** How much of what lies level is in bloom. */ readonly bloomed: number; /** Not rock but a living tree: bark, its furrows along her limbs. */ readonly wood?: boolean }
export function stoneMaterial(l: StoneLook): THREE.MeshToonMaterial {
  const u = { uStoneDark: { value: new THREE.Color(l.dark) }, uStonePale: { value: new THREE.Color(l.pale) }, uStoneRust: { value: new THREE.Color(l.rust) }, uMossDark: { value: new THREE.Color(l.moss[0]) }, uMossPale: { value: new THREE.Color(l.moss[1]) }, uBloom: { value: new THREE.Color(l.bloom) }, uBloomed: { value: l.bloomed } };
  return createWorldMaterial({ key: l.key, surfaced: false, seeThrough: true, fogBase: 0.3, patch: (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vRockAt, vRockN;\nvarying float vRockUp;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRockAt = ( modelMatrix * vec4( position, 1.0 ) ).xyz; vRockN = mat3( modelMatrix ) * normal; vRockUp = position.y;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vRockAt, vRockN;\nvarying float vRockUp;\nuniform vec3 uStoneDark, uStonePale, uStoneRust, uMossDark, uMossPale, uBloom;\nuniform float uBloomed;\nvoid main() {').replace('#include <alphatest_fragment>', `${paint(l.wood === true)}\n#include <alphatest_fragment>`);
  } });
}
