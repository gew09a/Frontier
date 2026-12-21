import * as THREE from 'three';
import type { ClientEntity } from '../contracts.ts';

/** Pickable body: feet position, height and radius. */
export interface PickBody { id: number; x: number; y: number; z: number; height: number; radius: number }

const lineDir = new THREE.Vector3();
const toFeet = new THREE.Vector3();

/**
 * Closest approach between a ray and a vertical capsule axis. Returns the gap in metres (0 = dead
 * centre) and writes the ray distance to `hit.t`, or Infinity when the body is behind the ray.
 */
export function rayToBody(origin: THREE.Vector3, dir: THREE.Vector3, b: PickBody, hit: { t: number }): number {
  const y0 = b.y + b.radius, len = Math.max(0.01, b.height - 2 * b.radius);
  toFeet.set(origin.x - b.x, origin.y - y0, origin.z - b.z);
  // Ray: o + t*d. Axis: feet + s*Y, s in [0, len].
  const dv = dir.y;
  const dw = dir.dot(toFeet), vw = toFeet.y;
  const den = 1 - dv * dv;
  let s = den < 1e-6 ? 0 : (vw - dv * dw) / den;
  s = Math.max(0, Math.min(len, s));
  const t = dv * s - dw;
  if (t <= 0) return Infinity;
  hit.t = t;
  lineDir.copy(dir).multiplyScalar(t).add(toFeet);
  lineDir.y -= s;
  return lineDir.length();
}

const hit = { t: 0 };

/** Forgiving pick: bodies are fatter than they look, and the one nearest the cursor's centre wins. */
export function pickBody(origin: THREE.Vector3, dir: THREE.Vector3, bodies: Iterable<PickBody>): number | null {
  let best: number | null = null;
  let bestScore = Infinity;
  for (const b of bodies) {
    // A constant on-screen margin: distant targets get proportionally more help.
    const gap = rayToBody(origin, dir, b, hit);
    if (gap === Infinity) continue;
    const generous = b.radius * 1.35 + 0.18 + hit.t * 0.012;
    if (gap > generous) continue;
    const score = hit.t + (gap / generous) * 3;
    if (score < bestScore) { bestScore = score; best = b.id; }
  }
  return best;
}

export const RING_COLORS = { hostile: 0xff3b2e, friendly: 0x58e06a, neutral: 0xffd24a } as const;

export function ringColor(e: ClientEntity): number {
  if (e.lootable || e.kind === 'object') return RING_COLORS.neutral;
  return e.hostile ? RING_COLORS.hostile : RING_COLORS.friendly;
}

const SEGMENTS = 72;
const BANDS = [0.8, 1, 1.24];
/** Above the grass blades' roots but below anyone's ankles. */
const LIFT = 0.07;

const VERT = /* glsl */`
attribute vec2 aRing;
varying vec2 vRing;
#include <fog_pars_vertex>
void main() {
  vRing = aRing;
  vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */`
uniform vec3 uColor;
uniform float uTime;
uniform float uPop;
uniform float uOpacity;
varying vec2 vRing;
#include <common>
#include <fog_pars_fragment>
void main() {
  float a = vRing.x, r = vRing.y;
  float w = fwidth( r ) * 1.2;
  // A crisp main band, a thin inner line, and four arrowheads that turn slowly.
  float band = smoothstep( 0.90 - w, 0.90, r ) * ( 1.0 - smoothstep( 1.0, 1.0 + w, r ) );
  float inner = smoothstep( 0.83 - w, 0.83, r ) * ( 1.0 - smoothstep( 0.855, 0.855 + w, r ) );
  float q = fract( a * 4.0 + uTime * 0.12 );
  float tri = abs( q - 0.5 ) * 2.0;
  float head = step( r, 1.24 ) * smoothstep( 1.0 - w, 1.0, r ) * step( tri, ( 1.24 - r ) * 0.75 );
  float gapped = 1.0 - smoothstep( 0.86, 0.9, tri ) * 0.85;
  float m = max( max( band * gapped, inner * 0.55 ), head );
  float glow = exp( -abs( r - 0.95 ) * 14.0 ) * 0.22;
  float alpha = clamp( m + glow, 0.0, 1.0 ) * uOpacity;
  if ( alpha < 0.01 ) discard;
  gl_FragColor = vec4( uColor * ( 1.0 + uPop * 0.8 ), alpha );
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export interface TargetRing {
  readonly object: THREE.Object3D;
  /** Follow an entity, or hide with null. */
  update(dt: number, target: ClientEntity | null, radius: number, color: number): void;
  dispose(): void;
}

/** Ground ring whose vertices sit on the terrain, so it never dips into a slope. */
export function createTargetRing(height: (x: number, z: number) => number): TargetRing {
  const cols = SEGMENTS + 1;
  const pos = new Float32Array(cols * BANDS.length * 3);
  const ring = new Float32Array(cols * BANDS.length * 2);
  const index: number[] = [];
  const dirs = new Float32Array(cols * 2);
  for (let i = 0; i < cols; i++) {
    const a = (i / SEGMENTS) * Math.PI * 2;
    dirs[i * 2] = Math.sin(a);
    dirs[i * 2 + 1] = Math.cos(a);
    for (let b = 0; b < BANDS.length; b++) {
      const v = i * BANDS.length + b;
      ring[v * 2] = i / SEGMENTS;
      ring[v * 2 + 1] = BANDS[b]!;
      if (i < SEGMENTS && b < BANDS.length - 1) index.push(v, v + 1, v + BANDS.length, v + 1, v + BANDS.length + 1, v + BANDS.length);
    }
  }
  const geo = new THREE.BufferGeometry();
  const attr = new THREE.BufferAttribute(pos, 3);
  attr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', attr);
  geo.setAttribute('aRing', new THREE.BufferAttribute(ring, 2));
  geo.setIndex(index);

  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uColor: { value: new THREE.Color() }, uTime: { value: 0 }, uPop: { value: 0 }, uOpacity: { value: 1 },
  }]);
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, uniforms, fog: true, transparent: true, depthWrite: false,
    side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  mesh.visible = false;
  mesh.name = 'target-ring';

  let id = -1;
  let since = 0;

  return {
    object: mesh,
    update(dt, target, radius, color) {
      if (!target) { mesh.visible = false; id = -1; return; }
      if (target.id !== id) { id = target.id; since = 0; }
      since += dt;
      mesh.visible = true;
      // Lands on the target with a quick squeeze, so a Tab press is felt and not just seen.
      const pop = Math.exp(-since * 14);
      const r = radius * (1 + pop * 0.7);
      const cx = target.x, cz = target.z;
      const base = height(cx, cz);
      for (let i = 0; i < cols; i++) {
        const sx = dirs[i * 2]!, sz = dirs[i * 2 + 1]!;
        for (let b = 0; b < BANDS.length; b++) {
          const v = (i * BANDS.length + b) * 3;
          const dx = sx * BANDS[b]! * r, dz = sz * BANDS[b]! * r;
          pos[v] = dx;
          pos[v + 1] = height(cx + dx, cz + dz) - base + LIFT;
          pos[v + 2] = dz;
        }
      }
      attr.needsUpdate = true;
      mesh.position.set(cx, base, cz);
      uniforms.uColor!.value.setHex(color);
      uniforms.uTime!.value += dt;
      uniforms.uPop!.value = pop;
      uniforms.uOpacity!.value = target.state === 'dead' ? 0.45 : 0.95;
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}
