import * as THREE from 'three';
import { COMMON_VERT, HASH, LEGS, OUTPUT_BLENDED, effectUniforms, instanceBuffer, paintBlending } from './glsl.ts';

/**
 * Camera-facing cut-outs: impact stars, glints, hot cores, streaks. Shapes are drawn as exact
 * outlines in the shader, two or three flat tones each.
 */
export const Glyph = {
  /** Jagged star with uneven points: the moment of contact. */
  star: 0,
  /** Glow behind a hot core. The one soft shape in the set; used on projectiles and cast foci only. */
  halo: 1,
  /** Thin circle. */
  ring: 2,
  /** Streak along `axis`, bright at the leading end. */
  streak: 3,
  /** Four-point glint. */
  glint: 4,
  /** Vertical light shaft that narrows and breaks up toward the top. */
  shaft: 5,
} as const;
export type GlyphId = (typeof Glyph)[keyof typeof Glyph];

export interface Glyphs {
  readonly object: THREE.Mesh;
  /** `add` 0 paints over the background, 1 only adds light. */
  put(kind: GlyphId, x: number, y: number, z: number, w: number, h: number, rot: number, ramp: number, stage: number, erode: number, alpha: number, add: number, seed: number): void;
  /** Streaks and shafts: from (x,y,z) along (ax,ay,az), `width` wide. */
  line(kind: GlyphId, x: number, y: number, z: number, ax: number, ay: number, az: number, width: number, ramp: number, stage: number, erode: number, alpha: number, add: number, seed: number): void;
  flush(): void;
  readonly count: number;
  dispose(): void;
}
const CAPACITY = 180;

const VERT = /* glsl */`
attribute vec4 iPos;
attribute vec4 iAxis;
attribute vec4 iSize;
attribute vec4 iLook;
varying vec2 vUv;
flat varying vec4 vLook;
flat varying float vKind;
varying vec3 vAt;
flat varying vec3 vHot;
flat varying vec3 vMid;
flat varying vec3 vLow;
#include <fog_pars_vertex>
${COMMON_VERT}
void main() {
  vec3 centre = iPos.xyz, p;
  vec2 c = position.xy;
  if ( dot( iAxis.xyz, iAxis.xyz ) > 1e-6 ) {
    // Stretched along an axis, turned about it to face the eye.
    vec3 mid = centre + iAxis.xyz * 0.5;
    vec3 side = normalize( cross( iAxis.xyz, cameraPosition - mid ) + vec3( 1e-5, 0.0, 0.0 ) );
    p = centre + iAxis.xyz * ( c.y + 0.5 ) + side * c.x * iSize.x;
  } else {
    float s = sin( iAxis.w ), k = cos( iAxis.w );
    vec2 r = vec2( c.x * k - c.y * s, c.x * s + c.y * k ) * iSize.xy;
    vec3 right = vec3( viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0] ), up = vec3( viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1] );
    p = centre + right * r.x + up * r.y;
    // Slightly toward the eye, so a star on a chest is not half inside the breastplate.
    // Rings come further, or the ground would cut them into domes.
    bool ring = iSize.z > 1.5 && iSize.z < 2.5;
    p += normalize( cameraPosition - centre ) * min( iSize.y * 0.35, ring ? 1.9 : 0.45 );
  }
  vUv = c * 2.0;
  vLook = vec4( iLook.w, iLook.y, iLook.z, iSize.w );
  vKind = iSize.z;
  vHot = rampAt( iPos.w, iLook.x ); vMid = rampAt( iPos.w, iLook.x + 1.0 ); vLow = rampAt( iPos.w, iLook.x + 2.0 );
  vAt = p;
  vec4 mvPosition = viewMatrix * vec4( p, 1.0 );
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */`
varying vec2 vUv;
flat varying vec4 vLook;
flat varying float vKind;
varying vec3 vAt;
flat varying vec3 vHot;
flat varying vec3 vMid;
flat varying vec3 vLow;
#include <common>
#include <fog_pars_fragment>
${HASH}
${LEGS}
/** Star outline radius at an angle: straight-sided spikes of uneven length. */
float starEdge( float ang, float seed, float inner ) {
  float n = 9.0, k = ang / 6.2831853 * n;
  float i = floor( k ), f = fract( k ), s = floor( seed ) * 3.0;
  float a = 0.52 + 0.48 * hash1( mod( i, n ) + s ), b = 0.52 + 0.48 * hash1( mod( i + 1.0, n ) + s );
  // Linear in 1/r is a straight line in the plane, which keeps the spikes crisp instead of petal-like.
  return 1.0 / mix( 1.0 / inner, 1.0 / ( f < 0.5 ? a : b ), abs( f - 0.5 ) * 2.0 );
}
void main() {
  vec2 p = vUv;
  float add = vLook.x, erode = vLook.y, a = vLook.z, seed = vLook.w, kind = vKind;
  vec3 col = vHot;
  float r = length( p ), aa = fwidth( r ) * 1.3;
  if ( kind < 0.5 ) {
    // Leaving, the body collapses first and the spikes thin to needles that let go of the centre.
    float d = r / starEdge( atan( p.y, p.x ) + 3.14159265, seed, mix( 0.32, 0.05, sqrt( erode ) ) );
    // Not fwidth of d: the angle jumps at the seam and between spikes.
    float w = aa * mix( 2.2, 5.0, erode );
    a *= 1.0 - smoothstep( 1.0 - w, 1.0, d );
    float hole = erode * erode * 0.9;
    a *= smoothstep( hole - aa, hole + aa, r + ( erode > 0.0 ? 0.0 : 1.0 ) );
    col = d < 0.50 ? vHot : ( d < 0.78 ? vMid : vLow );
  } else if ( kind < 1.5 ) {
    // Light only, falling off fast: it lifts the core off the background without a visible edge.
    float g = max( 1.0 - r, 0.0 );
    a *= g * g;
    col = mix( vMid, vHot, g * g );
    add = 1.0;
  } else if ( kind < 2.5 ) {
    float w = 0.055 * ( 1.0 - erode ) + aa;
    a *= smoothstep( 1.0 - w - aa, 1.0 - w, r ) * ( 1.0 - smoothstep( 1.0 - aa, 1.0, r ) );
  } else if ( kind < 3.5 ) {
    // vUv.y = +1 is the head end.
    float t = p.y * 0.5 + 0.5, w2 = pow( max( t, 0.0 ), 0.8 ) * ( 1.0 - smoothstep( 0.94, 1.0, t ) * 0.6 );
    float x = abs( p.x ), w = fwidth( p.x ) * 1.2;
    a *= 1.0 - smoothstep( w2 - w, w2 + 0.001, x );
    a *= step( erode, t + ( hash1( floor( p.x * 3.0 ) + seed ) - 0.5 ) * 0.3 * erode );
    col = x < w2 * 0.42 && t > 0.35 ? vHot : ( t > 0.2 ? vMid : vLow );
  } else if ( kind < 4.5 ) {
    vec2 q = abs( p );
    // An astroid with waisted arms: all length, hardly any body.
    float d = pow( q.x, 0.40 ) + pow( q.y, 0.40 );
    a *= 1.0 - smoothstep( 0.95, 1.0, d );
    a *= step( erode * 0.9, d );
    col = d < 0.84 ? vHot : vMid;
  } else {
    float t = p.y * 0.5 + 0.5, w2 = mix( 1.0, 0.35, t );
    float x = abs( p.x ), w = fwidth( p.x ) * 1.2;
    a *= 1.0 - smoothstep( w2 - w, w2, x );
    // Slats: the shaft is made of hard bands, and dissolves upward in steps.
    float lane = floor( ( p.x / w2 + 1.0 ) * 2.5 );
    float top = 1.0 - erode - 0.42 * hash1( lane + seed );
    a *= 1.0 - smoothstep( top - 0.02, top, t );
    a *= x < w2 * 0.4 ? 1.0 : 0.55;
    a *= mix( 1.0, 0.35, t ) * smoothstep( 0.0, 0.05, t );
    col = x < w2 * 0.4 ? vHot : vMid;
  }
  a *= mix( 0.1, 1.0, clearOfLegs( vAt, 0.0 ) );
  if ( a < 0.01 ) discard;
  ${OUTPUT_BLENDED}
}`;

export function createGlyphs(): Glyphs {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const buf = instanceBuffer(geo, CAPACITY, [['iPos', 4], ['iAxis', 4], ['iSize', 4], ['iLook', 4]]);
  const mat = paintBlending(new THREE.ShaderMaterial({ name: 'vfx-glyph', vertexShader: VERT, fragmentShader: FRAG, uniforms: effectUniforms(), fog: true, side: THREE.DoubleSide }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'vfx-glyphs';
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.visible = false;
  mesh.renderOrder = 7;
  let drawn = 0;
  const write = (kind: number, x: number, y: number, z: number, ax: number, ay: number, az: number, w: number, h: number, rot: number, ramp: number, stage: number, erode: number, alpha: number, add: number, seed: number) => {
    const o = buf.next();
    if (o < 0) return;
    const d = buf.data;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = ramp;
    d[o + 4] = ax; d[o + 5] = ay; d[o + 6] = az; d[o + 7] = rot;
    d[o + 8] = w; d[o + 9] = h; d[o + 10] = kind; d[o + 11] = seed;
    d[o + 12] = stage; d[o + 13] = erode; d[o + 14] = alpha; d[o + 15] = add;
  };
  return {
    object: mesh,
    put(kind, x, y, z, w, h, rot, ramp, stage, erode, alpha, add, seed) { write(kind, x, y, z, 0, 0, 0, w, h, rot, ramp, stage, erode, alpha, add, seed); },
    line(kind, x, y, z, ax, ay, az, width, ramp, stage, erode, alpha, add, seed) { write(kind, x, y, z, ax, ay, az, width, 0, 0, ramp, stage, erode, alpha, add, seed); },
    flush() { drawn = buf.count; buf.flush(mesh); },
    get count() { return drawn; },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
}
