import * as THREE from 'three';
import { worldUniforms } from '../materials/index.ts';
import { SUN_DIR } from './lights.ts';

/** Gradient dome with cut-paper clouds. Two moods in one sky: honey haze behind the players, smoke and furnace light over the enemy. */
const VERT = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  gl_Position = p.xyww;
}`;

const FRAG = /* glsl */`
varying vec3 vDir;
uniform float uTime, uFoe, uGloom;
uniform vec3 uSun, uZenith, uMid, uHorizon, uSmoke, uFurnace;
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

  float s = max( dot( d, uSun ), 0.0 );
  col += vec3( 1.0, 0.78, 0.45 ) * ( pow( s, 6.0 ) * 0.16 + pow( s, 60.0 ) * 0.4 ) * ( 1.0 - uGloom * 0.7 );
  col = mix( col, mix( vec3( 1.0, 0.95, 0.82 ), vec3( 1.0, 0.45, 0.2 ), uGloom ), smoothstep( 0.9982, 0.9988, s ) );

  // Clouds: project onto a plane, threshold in two steps so they read as layered shapes.
  if ( d.y > 0.02 ) {
    vec2 uv = d.xz / ( d.y + 0.16 ) * 1.15 + vec2( uTime * 0.006, uTime * 0.002 );
    float c = fbm( uv + fbm( uv * 0.7 ) * 0.6 ), fade = smoothstep( 0.03, 0.2, d.y );
    float lit = fbm( uv + uSun.xz * 0.16 );
    float a = smoothstep( 0.545, 0.565, c ) * 0.55 + smoothstep( 0.625, 0.645, c ) * 0.3;
    vec3 bright = mix( vec3( 1.0, 0.93, 0.82 ), vec3( 0.50, 0.36, 0.40 ), foe ), shade = mix( vec3( 0.78, 0.70, 0.74 ), vec3( 0.30, 0.22, 0.29 ), foe );
    // Under the smoke even the southern sky loses its white.
    bright = mix( bright, uSmoke * 1.7 + vec3( 0.05, 0.01, 0.0 ), uGloom * 0.9 ); shade = mix( shade, uSmoke * 1.05, uGloom * 0.9 );
    col = mix( col, mix( bright, shade, step( lit, c - 0.02 ) * 0.75 ), a * fade );
  }
  gl_FragColor = vec4( col, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export interface SkyColors { zenith: string; mid: string; horizon: string; smoke: string; furnace: string }

export function createSky(c: SkyColors): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    name: 'sky', vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTime: worldUniforms.uTime, uFoe: { value: 1 }, uGloom: { value: 0 }, uSun: { value: SUN_DIR }, uZenith: { value: new THREE.Color(c.zenith) }, uMid: { value: new THREE.Color(c.mid) },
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
