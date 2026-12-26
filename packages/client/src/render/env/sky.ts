import * as THREE from 'three';
import { OTHER, WAY, worldUniforms } from '../materials/index.ts';
import { PLAIN } from '../graphics.ts';
import { SUN_DIR } from './lights.ts';
import { plainSky } from './plainSky.ts';

/** A low, heavy sky: folds of cloud lit from behind, torn only near the horizon. Toward the enemy it turns to smoke over furnace light. */
const VERT = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  gl_Position = p.xyww;
}`;

/**
 * A sky with weather in it: one wide sheet, drawn out by the wind and torn into fine edges, thin enough in places for the blue behind it.
 * No heaps, no folds of cotton. Sober: high and broken. Harsh: a lid, with light left only over the horizon. Painted: broader masses.
 */
const [LONG, FINE, SHUT, BODY, GREY] = WAY === 'harsh' ? [0.34, 0.95, 0.34, 1.0, 0.72] : WAY === 'paint' ? [0.40, 0.80, 0.50, 1.2, 0.24] : [0.26, 0.92, 0.49, 0.8, 0.36];
const CLOUDS = /* glsl */`
  if ( d.y > 0.0 ) {
    vec2 uv = d.xz / ( d.y + 0.10 ), w = mat2( 0.83, 0.56, -0.56, 0.83 ) * uv, drift = vec2( uTime * 0.0050, uTime * 0.0012 );
    vec2 p = vec2( w.x * ${LONG.toFixed(2)}, w.y * ${FINE.toFixed(2)} ) + drift, q = p + 0.42 * vec2( fbm( p * 1.4 + 11.0 ), fbm( p * 1.4 - 5.0 ) );
    float fine = n2( q * 9.7 + 2.0 ) * 0.6 + n2( q * 21.0 - 9.0 ) * 0.4, wide = fbm( q ), c = wide * 0.86 + fine * 0.14, lit = fbm( q + uSun.xz * 0.16 );
    float shut = ${SHUT.toFixed(2)} - 0.10 * ( uCover - 0.4 ), there = smoothstep( shut, shut + 0.24, c ), thick = smoothstep( shut + 0.10, shut + 0.42, c );
    vec3 bright = mix( uMid * 1.10, uPale, 0.62 ), under = mix( uSmoke, uHorizon, 0.35 ) * ${(1 - GREY * 0.35).toFixed(2)};
    float turned = clamp( 0.55 + ( lit - wide ) * -${(2.2 * BODY).toFixed(2)} - thick * ${GREY.toFixed(2)}, 0.0, 1.0 );
    vec3 sheet = mix( under, bright, turned ) + vec3( 0.22, 0.20, 0.16 ) * pow( s, 4.0 ) * shine * ( 1.0 - thick * 0.6 );
    col = mix( col, sheet, there * smoothstep( 0.01, 0.22, d.y ) * 0.92 );
  }`;
const FRAG = /* glsl */`
varying vec3 vDir;
uniform float uTime, uFoe, uGloom, uCover, uFair, uNight;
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
  col = mix( col, mix( mix( vec3( 1.0, 0.96, 0.88 ), vec3( 0.9, 0.38, 0.2 ), uGloom ), vec3( 0.86, 0.92, 1.0 )${OTHER ? ' * ( 0.70 + 0.36 * n2( d.xy * 70.0 + d.z * 40.0 ) )' : ''}, uNight ), smoothstep( ${OTHER ? '0.99945, 0.99962' : '0.9982, 0.9988'}, s ) * ( 1.0 - uCover ) );

${OTHER ? CLOUDS : ''}
  // Clouds lie on a plane overhead: big slow folds, and darker shreds that hurry by underneath.
  if ( d.y > 0.0 ${OTHER ? '&& false' : ''} ) {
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
    name: 'sky', vertexShader: VERT, fragmentShader: PLAIN ? plainSky('uZenith') : FRAG, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTime: worldUniforms.uTime, uFoe: { value: 1 }, uGloom: { value: 0 }, uCover: { value: c.cover ?? 0.9 }, uFair: { value: 0 }, uNight: { value: 0 }, uPale: { value: new THREE.Color('#ffffff') }, uSun: { value: SUN_DIR }, uZenith: { value: new THREE.Color(c.zenith) }, uMid: { value: new THREE.Color(c.mid) },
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
