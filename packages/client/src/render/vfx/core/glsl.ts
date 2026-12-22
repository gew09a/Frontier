import * as THREE from 'three';
import { RAMP_COUNT, RAMP_STEPS, rampUniform } from './ramps.ts';
import { SUN_DIR } from '../../env/lights.ts';

/** The player's own feet, in the world; w = 0 while there are none to protect. */
export const legs = { value: new THREE.Vector4(0, 0, 0, 0) };

/**
 * Nothing an effect draws may cover the player's own legs: where I stand is what decides whether
 * the next blow hits me. 1 = leave it alone, 0 = it is right in front of them, seen from the camera.
 */
export const LEGS = /* glsl */`
uniform vec4 uLegs;
float clearOfLegs( vec3 at, float size ) {
  if ( uLegs.w < 0.5 ) return 1.0;
  vec3 ray = uLegs.xyz + vec3( 0.0, 0.28, 0.0 ) - cameraPosition, to = at - cameraPosition;
  float len = length( ray ), along = dot( to, ray ) / len, zoom = len / max( along, 0.3 );
  float off = ( length( to - ray * ( along / len ) ) - size * 0.5 ) * zoom;
  return max( smoothstep( 0.24, 0.58, off ), smoothstep( len - 0.35, len + 0.1, along ) );
}
`;

/** Snippets and uniforms shared by the effect materials. */
export const COMMON_VERT = /* glsl */`
uniform vec3 uRamp[ ${RAMP_COUNT * RAMP_STEPS} ];
/** One flat tone. Fractional stages round, so cooling happens in visible steps. */
vec3 rampAt( float id, float stage ) {
  int i = int( clamp( floor( stage + 0.5 ), 0.0, ${(RAMP_STEPS - 1).toFixed(1)} ) );
  return uRamp[ int( id + 0.5 ) * ${RAMP_STEPS} + i ];
}
vec3 qrot( vec4 q, vec3 v ) { return v + 2.0 * cross( q.xyz, cross( q.xyz, v ) + q.w * v ); }
`;

export const HASH = /* glsl */`
float hash1( float n ) { return fract( sin( n * 127.1 + 311.7 ) * 43758.5453 ); }
float hash2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
/** Value noise with linear corners: chunky, a little angular, cheap. */
float vnoise( vec2 p ) {
  vec2 i = floor( p ), f = fract( p );
  return mix( mix( hash2( i ), hash2( i + vec2( 1.0, 0.0 ) ), f.x ), mix( hash2( i + vec2( 0.0, 1.0 ) ), hash2( i + 1.0 ), f.x ), f.y );
}
`;

/** Tail of every fragment shader: same output transform as the painted world. */
export const OUTPUT = /* glsl */`
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
`;

export function effectUniforms(extra: Record<string, THREE.IUniform> = {}): Record<string, THREE.IUniform> {
  return { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uRamp: rampUniform, uLegs: legs, uSun: { value: SUN_DIR }, ...extra };
}

/** Premultiplied "over", so one draw can mix solid paint (alpha 1) and light (alpha 0). */
export function paintBlending(m: THREE.ShaderMaterial): THREE.ShaderMaterial {
  m.transparent = true;
  m.depthWrite = false;
  m.blending = THREE.CustomBlending;
  m.blendEquation = THREE.AddEquation;
  m.blendSrc = THREE.OneFactor;
  m.blendDst = THREE.OneMinusSrcAlphaFactor;
  return m;
}

/**
 * Tail for blended materials. Expects `col` (linear), `a` (coverage) and `add` (0 paint, 1 light).
 * Colour is graded before it is premultiplied, or half-covered edges would come out dark.
 */
export const OUTPUT_BLENDED = /* glsl */`
gl_FragColor = vec4( col, 1.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
gl_FragColor = vec4( gl_FragColor.rgb * a, a * ( 1.0 - add ) );
`;

/** Growable-looking, fixed-size instance storage: write `count` records per frame, upload just those. */
export interface InstanceBuffer {
  readonly data: Float32Array;
  readonly stride: number;
  readonly capacity: number;
  count: number;
  /** Next free record offset, or -1 when full. Dropping the newest detail beats stalling. */
  next(): number;
  flush(mesh: THREE.Mesh): void;
}

export function instanceBuffer(geo: THREE.InstancedBufferGeometry, capacity: number, layout: readonly (readonly [string, number])[]): InstanceBuffer {
  const stride = layout.reduce((a, [, n]) => a + n, 0);
  const data = new Float32Array(capacity * stride);
  const buf = new THREE.InstancedInterleavedBuffer(data, stride, 1);
  buf.setUsage(THREE.DynamicDrawUsage);
  let o = 0;
  for (const [name, n] of layout) { geo.setAttribute(name, new THREE.InterleavedBufferAttribute(buf, n, o)); o += n; }
  geo.instanceCount = 0;
  const self: InstanceBuffer = {
    data, stride, capacity, count: 0,
    next() { return self.count < capacity ? self.count++ * stride : -1; },
    flush(mesh) {
      geo.instanceCount = self.count;
      mesh.visible = self.count > 0;
      if (self.count > 0) { buf.clearUpdateRanges(); buf.addUpdateRange(0, self.count * stride); buf.needsUpdate = true; }
      self.count = 0;
    },
  };
  return self;
}
