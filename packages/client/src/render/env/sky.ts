import * as THREE from 'three';
import { worldUniforms } from '../materials/index.ts';
import { richUniforms } from '../materials/lightSet.ts';
import { SUN_DIR } from './lights.ts';

/** A low, heavy sky: folds of cloud lit from behind, torn only near the horizon. Toward the enemy it turns to smoke over furnace light. */
const VERT = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  gl_Position = p.xyww;
}`;

const FRAG = /* glsl */`
varying vec3 vDir;
uniform float uTime, uFoe, uGloom, uCover, uFair, uNight;
uniform vec4 uRich;
uniform vec3 uPale, uSun, uZenith, uMid, uHorizon, uSmoke, uFurnace;
float h2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float fbm( vec2 p ) { return n2( p ) * 0.55 + n2( p * 2.2 + 3.1 ) * 0.3 + n2( p * 4.6 - 7.0 ) * 0.15; }
void main() {
  vec3 d = normalize( vDir );
  float up = max( d.y, 0.0 );
  // How far the view is turned toward the enemy (north, -z).
  float foe = smoothstep( 0.05, 0.95, -d.z ) * uFoe;
  vec3 col = mix( uHorizon, uMid, smoothstep( 0.0, 0.22, up ) );
  col = mix( col, uZenith, smoothstep( 0.16, 0.7, up ) );
  vec3 dark = mix( uHorizon * vec3( 0.92, 0.72, 0.7 ), uSmoke, smoothstep( 0.02, 0.4, up ) );
  col = mix( col, dark, foe * 0.8 );
  col = mix( col, uFurnace, foe * foe * 0.55 * exp( -up * 9.0 ) );

  if ( uNight > 0.01 && d.y > 0.02 ) {
    // Stars: a grid on the inside of the sky, one square in a few hundred lit.
    vec3 q = d * 118.0, c = floor( q ), f = fract( q ) - 0.5; float dice = fract( sin( dot( c, vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 );
    col += vec3( 0.85, 0.92, 1.0 ) * step( 0.989, dice ) * smoothstep( 0.42, 0.05, length( f ) ) * ( 0.65 + 0.35 * sin( uTime * 1.7 + dice * 900.0 ) ) * uNight * smoothstep( 0.02, 0.10, d.y );
  }
  float s = max( dot( d, uSun ), 0.0 ), shine = ( 1.0 - uGloom * 0.8 ) * ( 1.0 - 0.72 * uNight );
  col += vec3( 1.0, 0.92, 0.78 ) * ( pow( s, 5.0 ) * 0.10 + pow( s, 40.0 ) * 0.22 ) * shine;
  // In rich light its edge is soft and it shines a little way into the air; without, it is a plain disc.
  col = mix( col, mix( mix( vec3( 1.0, 0.96, 0.88 ), vec3( 0.9, 0.38, 0.2 ), uGloom ), vec3( 0.86, 0.92, 1.0 ), uNight ), ( uRich.x < 0.5 ? smoothstep( 0.9982, 0.9988, s ) : smoothstep( 0.99925, 0.99965, s ) + ( 1.0 - smoothstep( 0.99925, 0.99965, s ) ) * ( 0.34 * exp( ( s - 0.99965 ) * 900.0 ) + 0.10 * exp( ( s - 0.99965 ) * 130.0 ) ) ) * ( 1.0 - uCover ) );

  // Clouds lie on a plane overhead: big slow folds, and darker shreds that hurry by underneath.
  if ( d.y > 0.0 ) {
    vec2 uv = d.xz / ( d.y + 0.13 );
    float fade = smoothstep( 0.015, 0.30, d.y );
    vec2 drift = vec2( uTime * 0.0045, uTime * 0.0016 ), p = uv * 0.62 + drift;
    float warp = fbm( p * 0.9 + 11.0 ), c = fbm( p + warp * 0.9 ), toSun = fbm( p + warp * 0.9 + uSun.xz * 0.22 );
    // Thin where it faces the sun, thick and dark where it turns away: that alone gives the folds their body.
    float body = clamp( 0.5 + ( toSun - c ) * -2.6, 0.0, 1.0 ), holes = smoothstep( 0.60 - 0.52 * uCover, 0.78 - 0.42 * uCover, c );
    vec3 pale = mix( mix( uMid * 1.22 + 0.03, uPale, uFair ), vec3( 0.42, 0.24, 0.22 ), foe * 0.8 ), dark = mix( uSmoke, uSmoke * vec3( 0.8, 0.62, 0.66 ), foe );
    pale += vec3( 0.30, 0.27, 0.22 ) * pow( s, 3.0 ) * shine;
    col = mix( col, mix( dark, pale, smoothstep( 0.12, 0.88, body ) ), holes * fade * 0.94 );
    float shred = smoothstep( 0.56, 0.74, fbm( uv * 1.05 + drift * 3.4 + 40.0 ) ) * smoothstep( 0.05, 0.3, d.y );
    col = mix( col, dark * 0.82, shred * 0.42 * uCover );
  }
  gl_FragColor = vec4( col, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export interface SkyColors { /** How much of the sky is cloud, 0..1. */ cover?: number; zenith: string; mid: string; horizon: string; smoke: string; furnace: string }

export function createSky(c: SkyColors): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    name: 'sky', vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTime: worldUniforms.uTime, uRich: richUniforms.uRich, uFoe: { value: 1 }, uGloom: { value: 0 }, uCover: { value: c.cover ?? 0.9 }, uFair: { value: 0 }, uNight: { value: 0 }, uPale: { value: new THREE.Color('#ffffff') }, uSun: { value: SUN_DIR }, uZenith: { value: new THREE.Color(c.zenith) }, uMid: { value: new THREE.Color(c.mid) },
      uHorizon: { value: new THREE.Color(c.horizon) }, uSmoke: { value: new THREE.Color(c.smoke) }, uFurnace: { value: new THREE.Color(c.furnace) },
    },
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(100, 24, 14), mat);
  m.name = 'sky';
  m.frustumCulled = false;
  // Drawn last at the far plane, so only uncovered pixels pay for the clouds.
  m.renderOrder = 10;
  return m;
}
