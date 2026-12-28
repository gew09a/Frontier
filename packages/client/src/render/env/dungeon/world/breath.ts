import * as THREE from 'three';
import { PLAIN } from '../../../graphics.ts';
import { HAZE_GLSL, worldUniforms } from '../../../materials/index.ts';
import { dice, mix } from './dice.ts';

/**
 * What a place breathes: steam over something warm, smoke from a chimney, embers over a fire, drops from a roof. Each puff lives in the shader alone, by the time
 * and its own dice, and all of a place are one call.
 */
export interface BreathPlan {
  kind: 'steam' | 'smoke' | 'embers' | 'drops';
  /** Along this line, or in this one point: true metres, and how high over the ground there (`at`: in metres of the world instead). Drops begin up there and fall. */
  line: readonly (readonly [x: number, z: number])[]; up?: number; at?: number;
  /** One of them for so many metres of the line; in a single point so many at once. */ each: number; count?: number;
  /** Metres it goes up, or down. */ high: number;
  /** As one sees it on the screen, and how thick, 0..1. */ hue: string; much: number;
  /** Metres to both sides of the line. */ wide?: number;
}
const KINDS = { steam: { from: 0.22, to: 0.75, tall: 1, slow: 5.5, soft: 1, drift: 0.55 }, smoke: { from: 0.3, to: 1.9, tall: 1, slow: 9, soft: 1, drift: 1.6 }, embers: { from: 0.035, to: 0.012, tall: 1.4, slow: 3.6, soft: 0.2, drift: 0.7 }, drops: { from: 0.012, to: 0.012, tall: 16, slow: 1.15, soft: 0.3, drift: 0 } } as const;
const VERT = /* glsl */`
attribute vec4 aAt, aWay, aHue, aKind;
varying vec2 vUv; varying vec4 vHue; varying vec3 vAt; varying float vSoft;
uniform float uTime;
void main() {
  // aWay: how far up (or down), size at the beginning and the end, seconds. aKind: how tall, how soft, how it drifts, whether it falls.
  float life = fract( uTime / aWay.w + aAt.w ), round_ = floor( uTime / aWay.w + aAt.w ), a = fract( sin( round_ * 12.9 + aAt.w * 78.2 ) * 437.5 ) * 6.283;
  float way = aKind.w > 0.5 ? min( life * life * 1.9, 1.0 ) : 1.0 - pow( 1.0 - life, 1.5 ), size = mix( aWay.y, aWay.z, sqrt( life ) );
  vec3 at = aAt.xyz; at.y += aWay.x * way; at.xz += vec2( cos( a ), sin( a ) ) * aKind.z * ( 0.15 + life ) * ( 0.5 + 0.5 * sin( uTime * 0.7 + aAt.w * 40.0 ) ) + vec2( 0.35, 0.12 ) * aKind.z * life * life;
  vec3 side = vec3( viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0] ), up = aKind.x > 4.0 ? vec3( 0.0, 1.0, 0.0 ) : vec3( viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1] );
  vUv = uv * 2.0 - 1.0; vSoft = aKind.y; at += ( side * vUv.x + up * vUv.y * aKind.x ) * size; vAt = at;
  vHue = aHue; vHue.a *= aKind.w > 0.5 ? step( way, 0.999 ) : smoothstep( 0.0, 0.18, life ) * smoothstep( 1.0, 0.45, life );
  gl_Position = projectionMatrix * viewMatrix * vec4( at, 1.0 );
}`;
const FRAG = /* glsl */`
varying vec2 vUv; varying vec4 vHue; varying vec3 vAt; varying float vSoft;
uniform vec3 uFog;
${HAZE_GLSL}
void main() {
  float far = dot( vUv, vUv ), a = vHue.a * mix( step( far, 1.0 ), pow( max( 1.0 - far, 0.0 ), 1.6 ), vSoft ); vec3 way = vAt - cameraPosition; a *= smoothstep( 0.6, 2.2, length( way ) );
  if ( a < 0.004 ) discard;
  gl_FragColor = vec4( mix( vHue.rgb, hazeColour( uFog, way ), hazeOf( way, cameraPosition.y ) ), a );
}`;
export interface BreathView { readonly mesh: THREE.Mesh; update(fog: THREE.Color): void; dispose(): void }
export function createBreath(plans: readonly BreathPlan[], ground: (x: number, z: number) => number): BreathView | null {
  const at: number[] = [], way: number[] = [], hue: number[] = [], kind: number[] = [], c = new THREE.Color();
  for (const [p, q] of plans.entries()) {
    const k = KINDS[q.kind], falls = q.kind === 'drops', add = (x: number, z: number, i: number): void => {
      const w = q.wide ?? 0, px = x + (dice(p, i, 1, 41) - 0.5) * 2 * w, pz = z + (dice(p, i, 2, 41) - 0.5) * 2 * w, s = 0.75 + 0.5 * dice(p, i, 3, 41);
      at.push(px, q.at ?? ground(px, pz) + (q.up ?? 0), pz, dice(p, i, 4, 41)); way.push((falls ? -1 : 1) * q.high * (falls ? 1 : s), k.from * s, k.to * s, k.slow * (falls ? Math.sqrt(q.high / 5) * (1.5 + 4 * dice(p, i, 5, 41)) : mix(0.75, 1.3, dice(p, i, 5, 41)))); c.setStyle(q.hue, THREE.LinearSRGBColorSpace); hue.push(c.r, c.g, c.b, q.much); kind.push(k.tall, k.soft, k.drift, falls ? 1 : 0);
    };
    // On a weak machine half of them, a little thicker: what costs there is every picture point they cover.
    const thin = PLAIN ? 2 : 1; let n = 0;
    if (q.line.length === 1) for (let i = 0; i < (q.count ?? 6) / thin; i++) add(q.line[0]![0], q.line[0]![1], n++);
    else for (let i = 0; i + 1 < q.line.length; i++) { const [ax, az] = q.line[i]!, [bx, bz] = q.line[i + 1]!, l = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(l / (q.each * thin))); for (let j = 0; j < m; j++) { const t = (j + dice(p, n, 6, 41)) / m; add(ax + (bx - ax) * t, az + (bz - az) * t, n++); } }
  }
  if (!at.length) return null;
  const geo = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(2, 2), four = (a: number[]): THREE.InstancedBufferAttribute => new THREE.InstancedBufferAttribute(Float32Array.from(a), 4);
  geo.index = plane.index; geo.setAttribute('position', plane.getAttribute('position')); geo.setAttribute('uv', plane.getAttribute('uv')); geo.setAttribute('aAt', four(at)); geo.setAttribute('aWay', four(way)); geo.setAttribute('aHue', four(hue)); geo.setAttribute('aKind', four(kind)); geo.instanceCount = at.length / 4;
  const fog = { value: new THREE.Color() }, mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, uniforms: { uTime: worldUniforms.uTime, uHaze: worldUniforms.uHaze, uHazeSun: worldUniforms.uHazeSun, uHazeDir: worldUniforms.uHazeDir, uFog: fog } }), mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.name = 'breath';
  return { mesh, update(f) { fog.value.copy(f).convertLinearToSRGB(); }, dispose() { geo.dispose(); mat.dispose(); mesh.removeFromParent(); } };
}
