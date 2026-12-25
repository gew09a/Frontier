import { light } from '../../materials/lightSet.ts';
import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import { PAINTED, surfaceUniforms, worldUniforms } from '../../materials/index.ts';
import { lightUniforms } from './light.ts';
import type { MoodNow } from './moods.ts';
import { COVERS, COARSE, FINE, patchUniforms } from './patch.ts';
import { over, roofUniforms } from '../showers.ts';

/**
 * What is in the air around the eye: rain, snow and ash that fall, sand that blows, embers that rise,
 * pollen by day and fireflies by night, and beams of sun between the trees. A few hundred specks live
 * in a box that wraps around the eye; the card moves them, nobody else.
 */
const FALL_BOX = 34, GLOW_BOX = 46;
const WRAP = /* glsl */`
uniform float uTime, uGust, uBlown;
uniform vec3 uAir; // the eye
vec3 wrapped( vec3 p, float box ) { return p + floor( ( uAir - p ) / box + 0.5 ) * box; }
`;
const FALL_VERT = /* glsl */`
attribute vec4 aSeed; // where in the box, dice
uniform vec4 uFall; // rain, snow, ash, sand
uniform vec4 uRoof, uRoofAt;
varying vec4 vCol;
varying vec2 vP;
varying float vLong;
${WRAP}
void main() {
  float d = aSeed.w, r = fract( d * 91.7 ), box = ${FALL_BOX.toFixed(1)};
  vec4 to = vec4( uFall.x, uFall.x + uFall.y, uFall.x + uFall.y + uFall.z, uFall.x + uFall.y + uFall.z + uFall.w );
  float rain = step( d, to.x ), snow = step( to.x, d ) * step( d, to.y ), ash = step( to.y, d ) * step( d, to.z ), sand = step( to.z, d ) * step( d, to.w ), on = rain + snow + ash + sand;
  vec3 v = rain * vec3( 5.0 * uGust, -24.0 - 5.0 * r, 1.5 * uGust ) + snow * vec3( 2.6 * uGust, -1.5 - r, 0.9 * uGust ) + ash * vec3( 1.1 * uGust, -0.7 - 0.5 * r, 0.4 * uGust ) + sand * vec3( 15.0 * uGust * ( 0.7 + 0.6 * r ), 0.25, 5.0 * uGust );
  // The wind has a past: what it has blown so far counts, not how hard it blows now, or every gust would throw the whole shower aside.
  vec3 drops = rain * vec3( 0.0, -24.0 - 5.0 * r, 0.0 ) + snow * vec3( 0.0, -1.5 - r, 0.0 ) + ash * vec3( 0.0, -0.7 - 0.5 * r, 0.0 ) + sand * vec3( 0.0, 0.25, 0.0 );
  vec3 blown = rain * vec3( 5.0, 0.0, 1.5 ) + snow * vec3( 2.6, 0.0, 0.9 ) + ash * vec3( 1.1, 0.0, 0.4 ) + sand * vec3( 15.0 * ( 0.7 + 0.6 * r ), 0.0, 5.0 );
  vec3 p = aSeed.xyz * box + drops * uTime + blown * uBlown;
  p += ( snow + ash ) * vec3( sin( uTime * 0.9 + d * 40.0 ), 0.0, cos( uTime * 0.7 + d * 70.0 ) ) * 0.7;
  // Sand keeps low.
  p = wrapped( p, box ); p.y = mix( p.y, uAir.y - 2.6 + fract( aSeed.y + 0.5 ) * 3.4, sand );
  // None of it in the room one is in.
  vec2 in_ = p.xz - uRoof.xy; in_ = vec2( in_.x * uRoofAt.x - in_.y * uRoofAt.y, in_.x * uRoofAt.y + in_.y * uRoofAt.x );
  on *= 1.0 - step( 0.01, uRoof.z ) * step( abs( in_.x ), uRoof.z ) * step( abs( in_.y ), uRoof.w ) * step( uRoofAt.z, p.y ) * step( p.y, uRoofAt.w );
  vec4 mv = viewMatrix * vec4( p, 1.0 );
  vec3 along = normalize( ( viewMatrix * vec4( v, 0.0 ) ).xyz );
  float streak = rain * ${PAINTED ? '0.85' : '0.55'} + sand * 0.9, wide = rain * ${PAINTED ? '0.011' : '0.006'} + snow * ( ${PAINTED ? '0.030 + 0.030' : '0.022 + 0.022'} * r ) + ash * ( 0.020 + 0.03 * r ) + sand * 0.012, near = -mv.z;
  // To the right of where it falls: to the left, a streak would turn its back to the eye and never be drawn.
  vec2 dir = normalize( along.xy + 1e-4 ), side = vec2( dir.y, - dir.x );
  // Never thinner than a pixel, or it would flicker instead of falling.
  float w = max( wide, near * 0.0011 );
  mv.xy += ( streak > 0.0 ? dir : vec2( 0.0, 1.0 ) ) * position.y * max( streak * 0.5, w ) + ( streak > 0.0 ? side : vec2( 1.0, 0.0 ) ) * position.x * w;
  gl_Position = projectionMatrix * mv;
  float fade = smoothstep( ${PAINTED ? '1.0 + rain * 0.4, 2.6 + rain * 1.8' : '0.6, 2.4'}, near ) * ( 1.0 - smoothstep( box * 0.36, box * 0.5, distance( p, uAir ) ) ) * ( wide / w );
  vCol = vec4( rain * vec3( 0.62, 0.68, 0.76 ) + snow * vec3( 0.92, 0.95, 1.0 ) + ash * vec3( 0.30, 0.28, 0.28 ) + sand * vec3( 0.86, 0.70, 0.46 ), on * fade * ( rain * ${PAINTED ? '0.62' : '0.42'} + snow * 0.85 + ash * 0.75 + sand * 0.30 ) );
  vP = position.xy; vLong = step( 0.001, streak );
}`;
const FALL_FRAG = /* glsl */`
varying vec4 vCol;
varying vec2 vP;
varying float vLong;
uniform float uLit;
void main() {
  float a = mix( 1.0 - smoothstep( 0.45, 1.0, length( vP ) ), ( 1.0 - vP.x * vP.x ) * ( 1.0 - vP.y * vP.y ), vLong ) * vCol.a;
  if ( a < 0.01 ) discard;
  gl_FragColor = vec4( vCol.rgb * uLit, a );
  #include <colorspace_fragment>
}`;

const GLOW_VERT = /* glsl */`
attribute vec4 aSeed;
uniform vec3 uGlowMix; // embers, motes, fireflies
uniform float uNight;
varying vec4 vCol;
varying vec2 vP;
${WRAP}
void main() {
  float d = aSeed.w, r = fract( d * 77.3 ), box = ${GLOW_BOX.toFixed(1)}, t = uTime * ( 0.6 + 0.8 * r ) + d * 60.0;
  float ember = step( d, uGlowMix.x ), mote = step( uGlowMix.x, d ) * step( d, uGlowMix.x + uGlowMix.y ), fly = mote * uNight, on = ember + mote;
  vec3 p = aSeed.xyz * box;
  p += ember * vec3( uBlown * 1.6 + sin( t * 1.7 ) * 0.8, uTime * ( 0.9 + r ), cos( t * 1.3 ) * 0.8 ) + mote * ( vec3( sin( t * 0.6 ), sin( t * 0.7 ) * 0.4, cos( t * 0.47 ) ) * 1.1 + fly * vec3( sin( t * 1.9 ), sin( t * 1.3 + 2.0 ) * 0.7, cos( t * 1.6 ) ) * 0.8 );
  p = wrapped( p, box );
  // What lives by the light of the ground stays near it.
  p.y = mix( p.y, uAir.y - 2.4 + fract( aSeed.y + 0.5 ) * 4.2, mote );
  vec4 mv = viewMatrix * vec4( p, 1.0 );
  float near = - mv.z, size = ember * ( 0.018 + 0.02 * r ) + mote * mix( 0.016 + 0.012 * r, 0.05, fly ), w = max( size, near * 0.0012 );
  mv.xy += position.xy * w;
  gl_Position = projectionMatrix * mv;
  float blink = mix( 0.35 + 0.3 * sin( t * 1.3 ), pow( max( 0.0, sin( t * 1.4 + r * 9.0 ) ), 2.0 ) * 1.5, fly ), fade = smoothstep( 0.8, 2.6, near ) * ( 1.0 - smoothstep( box * 0.34, box * 0.5, distance( p, uAir ) ) ) * ( size / w );
  vCol = vec4( ember * mix( vec3( 1.0, 0.30, 0.06 ), vec3( 1.0, 0.62, 0.22 ), 0.5 + 0.5 * sin( t * 6.0 ) ) + mote * mix( vec3( 1.0, 0.94, 0.70 ) * 0.7, vec3( 0.72, 1.0, 0.30 ), fly ), on * fade * mix( blink, 1.0, ember ) );
  vP = position.xy;
}`;
const GLOW_FRAG = /* glsl */`
varying vec4 vCol;
varying vec2 vP;
void main() {
  float r = length( vP ), a = ( 1.0 - smoothstep( 0.30, 1.0, r ) ) * vCol.a;
  if ( a < 0.01 ) discard;
  gl_FragColor = vec4( vCol.rgb, a );
  #include <colorspace_fragment>
}`;

// Sunlight through holes in the roof of a wood: long thin sheets that turn towards the eye about the sun's own direction.
const BEAM_TILE = 110;
const BEAM_VERT = /* glsl */`
attribute vec4 aSeed; // x, z on the tile, width, phase
uniform sampler2D uPatchH;
uniform mediump sampler2DArray uPatchK;
uniform vec4 uPatchAt;
uniform vec3 uSunDir, uAir;
uniform float uTime, uBeams;
varying vec2 vP;
varying float vA;
void main() {
  vec2 b = aSeed.xy; b += floor( ( uAir.xz - b ) / ${BEAM_TILE.toFixed(1)} + 0.5 ) * ${BEAM_TILE.toFixed(1)};
  vec2 q = ( b - uPatchAt.xy ) * uPatchAt.w;
  float in_ = step( 0.0, min( q.x, q.y ) ) * step( max( q.x, q.y ), 1.0 ), wood = texture( uPatchK, vec3( ( q * ${(COARSE - 1).toFixed(1)} + 0.5 ) / ${COARSE.toFixed(1)}, WOOD_LAYER ) ).a;
  vec3 foot = vec3( b.x, texelFetch( uPatchH, ivec2( clamp( q, 0.0, 1.0 ) * ${(FINE - 1).toFixed(1)} ), 0 ).r, b.y );
  float tall = 26.0 + 12.0 * aSeed.z, d = distance( uAir.xz, b );
  vec3 at = foot + uSunDir * ( position.y * tall / max( uSunDir.y, 0.35 ) ), side = normalize( cross( uSunDir, uAir - at ) );
  float on = in_ * smoothstep( 0.02, 0.12, wood ) * uBeams;
  vA = on * smoothstep( 5.0, 16.0, d ) * ( 1.0 - smoothstep( 38.0, 54.0, d ) ) * ( 0.65 + 0.35 * sin( uTime * 0.23 + aSeed.w * 6.283 ) );
  gl_Position = projectionMatrix * viewMatrix * vec4( at + side * position.x * ( 0.5 + 1.4 * aSeed.z ) * step( 0.001, on ), 1.0 );
  vP = position.xy;
}`;
const BEAM_FRAG = /* glsl */`
uniform vec3 uSunCol;
varying vec2 vP;
varying float vA;
void main() {
  float edge = 1.0 - vP.x * vP.x, a = edge * edge * smoothstep( 0.0, 0.16, vP.y ) * ( 1.0 - smoothstep( 0.45, 1.0, vP.y ) ) * vA;
  if ( a < 0.004 ) discard;
  gl_FragColor = vec4( uSunCol, a );
  #include <colorspace_fragment>
}`;

/** A quad for each speck in a box round the eye. */
const cloudOf = (n: number, make: () => readonly [number, number, number, number], y0 = -1): THREE.InstancedBufferGeometry => {
  const g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) a.set(make(), i * 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, y0, 0, 1, y0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  return g;
};
/** What falls, wherever it falls: the continent and Briarvale have the same rain. */
export interface Falling { readonly mesh: THREE.Mesh; /** Shares of rain, snow, ash and sand, and how dark it is. Once a frame. */ set(eye: THREE.Vector3, wind: number, rain: number, snow: number, ash: number, sand: number, night: number): void; dispose(): void }
export interface Blowing { readonly gust: { value: number }; readonly blown: { value: number }; at: number }
/** How far the wind has carried things since the beginning. */
export const newBlowing = (): Blowing => ({ gust: { value: 1 }, blown: { value: 0 }, at: 0 });
export function blow(w: Blowing, wind: number): void { const t = worldUniforms.uTime.value; w.blown.value += wind * Math.min(0.25, Math.max(0, t - w.at)); w.at = t; w.gust.value = wind; }
export function createFalling(r: () => number, wind = newBlowing(), air = { value: new THREE.Vector3() }): Falling {
  // Dice in order: whoever draws the first half draws every kind's share of it.
  const n = PAINTED ? 5600 : 1500; let k = 0;
  const mat = new THREE.ShaderMaterial({ name: 'continent-falling', vertexShader: FALL_VERT, fragmentShader: FALL_FRAG, transparent: true, depthWrite: false, uniforms: { uTime: worldUniforms.uTime, uGust: wind.gust, uBlown: wind.blown, uAir: air, uFall: { value: new THREE.Vector4() }, uLit: { value: 1 }, ...roofUniforms } });
  const mesh = new THREE.Mesh(cloudOf(n, () => [r() - 0.5, r() - 0.5, r() - 0.5, (k++ + 0.5) / n]), mat), u = mat.uniforms;
  mesh.name = 'falling'; mesh.frustumCulled = false; mesh.renderOrder = 12; mesh.matrixAutoUpdate = false;
  return {
    mesh,
    set(eye, much, rain, snow, ash, sand, night) {
      air.value.copy(eye); blow(wind, much);
      // Falling things take turns: together they are never more than there are specks.
      const sum = Math.max(1, rain + snow + ash + sand); (u.uFall!.value as THREE.Vector4).set(rain / sum, snow / sum, ash / sum, sand / sum); u.uLit!.value = 1 - 0.72 * night;
      mesh.visible = rain + snow + ash + sand > 0.02;
    },
    dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); mat.dispose(); },
  };
}

export interface Weather { readonly object: THREE.Group; update(eye: THREE.Vector3, m: MoodNow, ground: number, sunlit: number): void; dispose(): void }

export function createWeather(): Weather {
  const object = new THREE.Group(), r = mulberry32(4242), air = { value: new THREE.Vector3() };
  object.name = 'drift';
  const GLOW = 420, BEAMS = 90, wind = newBlowing(), falls = createFalling(r, wind, air), falling = falls.mesh;
  let q = 0;
  const glowing = new THREE.Mesh(cloudOf(GLOW, () => [r() - 0.5, r() - 0.5, r() - 0.5, (q++ + 0.5) / GLOW]), new THREE.ShaderMaterial({ name: 'continent-glowing', vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: worldUniforms.uTime, uGust: wind.gust, uBlown: wind.blown, uAir: air, uGlowMix: { value: new THREE.Vector3() }, uNight: lightUniforms.uNight } }));
  const beams = new THREE.Mesh(cloudOf(BEAMS, () => [(r() - 0.5) * BEAM_TILE, (r() - 0.5) * BEAM_TILE, r(), r()], 0), new THREE.ShaderMaterial({ name: 'continent-beams', vertexShader: BEAM_VERT.replace('WOOD_LAYER', (COVERS.indexOf('litter') * 3).toFixed(1)), fragmentShader: BEAM_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...patchUniforms, uTime: worldUniforms.uTime, uAir: air, uSunDir: lightUniforms.uSunDir, uSunCol: lightUniforms.uSunCol, uBeams: { value: 0 } } }));
  for (const [i, m] of [beams, falling, glowing].entries()) { m.frustumCulled = false; m.renderOrder = 11 + i; m.matrixAutoUpdate = false; object.add(m); }
  const uG = glowing.material.uniforms, uB = beams.material.uniforms;
  return {
    object,
    update(eye, m, ground, sunlit) {
      const high = eye.y - ground;
      const under = over.indoors ? 0.12 : 1, wet = surfaceUniforms.uRained.value;
      falls.set(eye, m.wind, m.rain, m.snow, m.ember * 0.4, high < 14 ? m.sand * 0.5 : 0, lightUniforms.uNight.value);
      // Where it always rains, everything is always wet; stone and trodden earth shine.
      if (PAINTED) { surfaceUniforms.uWet.value = 0.6 + 0.9 * Math.max(m.rain, wet.x * 0.6); wet.set(Math.max(wet.x, Math.min(1, m.rain * 1.3) * under), Math.max(wet.y, m.rain * under)); }
      (uG.uGlowMix!.value as THREE.Vector3).set(m.ember * 0.55, high < 14 ? m.motes * 0.42 : 0, 0);
      glowing.visible = m.ember + m.motes > 0.02;
      uB.uBeams!.value = m.beams * sunlit * 0.30;
      // Where the light of the sun is really seen in the air, nobody has to paint it.
      beams.visible = !light.on && m.beams * sunlit > 0.03 && high < 40;
    },
    dispose() { if (PAINTED) surfaceUniforms.uWet.value = 0.6; object.removeFromParent(); falls.dispose(); for (const m of [glowing, beams]) { m.geometry.dispose(); m.material.dispose(); } },
  };
}
