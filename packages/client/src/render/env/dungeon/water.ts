import { OTHER } from '../../materials/way.ts';
import * as THREE from 'three';
import { poolLevel, type DungeonDef, type DungeonGround, type WirePool } from '@frontier/shared';
import { worldUniforms } from '../../materials/index.ts';
import { boxOf, overlap } from './flat.ts';
import type { LightAt } from './light.ts';
import { lampUniforms, LAMPS } from './material.ts';
import { drift } from './mesh.ts';

/**
 * Standing water: nearly black, and every flame in it. It knows how much light falls on it from the same
 * painted light as the walls; the lamps close by are mirrored for real, drawn long by the ripples.
 */
interface Look { deep: string; shallow: string; alpha: number; /** How lively. */ ripple: number; /** Shines from below. */ glow: string | null; /** Meal, ash or dust: nothing is mirrored in it, it lies in drifts, and this is what it does when it is about to go up. */ dry?: string }
const LOOKS: Readonly<Record<string, Look>> = {
  river: { deep: '#1c2a28', shallow: '#3d5249', alpha: 0.80, ripple: 1, glow: null },
  dark: { deep: '#0c1416', shallow: '#26383a', alpha: 0.86, ripple: 0.6, glow: null },
  wine: { deep: '#1c0d10', shallow: '#4b2529', alpha: 0.84, ripple: 0.5, glow: null },
  bell: { deep: '#0d2a2d', shallow: '#2f6f6b', alpha: 0.78, ripple: 1.1, glow: '#39c9bb' },
  flour: { deep: '#857c67', shallow: '#c4baa1', alpha: 0.97, ripple: 0, glow: null, dry: '#ff7a24' },
  // Not water, and not flour: the one hardly moves, the other lies there until something beats its wings.
  resin: { deep: '#6b3506', shallow: '#d98a1f', alpha: 0.93, ripple: 0.12, glow: '#ff9d22' },
  dust: { deep: '#5c4a30', shallow: '#8d744c', alpha: 0.94, ripple: 0, glow: null, dry: '#d9b26a' },
  sump: { deep: '#12181a', shallow: '#3a4648', alpha: 0.88, ripple: 0.9, glow: null },
  // What there is where it does not sing: low, yellow, and only to look at.
  gas: { deep: '#6f6a2c', shallow: '#c3b558', alpha: 0.5, ripple: 0, glow: '#8f8430', dry: '#e8dc7a' },
  film: { deep: '#10181b', shallow: '#26343a', alpha: 0.42, ripple: 0.35, glow: null },
};
const VERT = /* glsl */`
attribute vec3 aLit;
attribute float aWet;
varying vec3 vLit;
varying vec3 vAt;
varying float vWet;
varying float vDepth;
void main() {
  vLit = aLit; vWet = aWet;
  vec4 w = modelMatrix * vec4( position, 1.0 );
  vAt = w.xyz;
  vec4 v = viewMatrix * w;
  vDepth = -v.z;
  gl_Position = projectionMatrix * v;
}`;
const FRAG = /* glsl */`
varying vec3 vLit;
varying vec3 vAt;
varying float vWet;
varying float vDepth;
uniform float uTime;
uniform vec3 uDeep, uShallow, uGlow, uFog, uAlarmHue;
uniform float uAlpha, uRipple, uShine, uDry, uAlarm, uRise, uFogNear, uFogFar;
uniform vec4 uLampAt[${LAMPS}];
uniform vec4 uLampHue[${LAMPS}];
vec2 slope( vec2 p, float t ) {
  vec2 s = vec2( 0.0 );
  s += vec2( 0.8, 0.6 ) * cos( dot( p, vec2( 0.8, 0.6 ) ) * 2.1 + t * 1.1 ) * 0.030;
  s += vec2( -0.5, 0.86 ) * cos( dot( p, vec2( -0.5, 0.86 ) ) * 3.7 - t * 1.4 + sin( p.x * 0.7 ) ) * 0.034;
  s += vec2( 0.96, -0.28 ) * cos( dot( p, vec2( 0.96, -0.28 ) ) * 6.3 + t * 2.1 + sin( p.y * 1.3 ) * 1.4 ) * 0.030;
  s += vec2( 0.2, 0.98 ) * cos( dot( p, vec2( 0.2, 0.98 ) ) * 11.0 + t * 2.9 + sin( p.x * 2.3 ) ) * 0.022;
  return s;
}
void main() {
  if ( vWet < 0.02 ) discard;
  float rough = uRipple * ( 1.0 + uAlarm * 2.4 + uRise * 1.6 );
  vec2 s = slope( vAt.xz, uTime * ( 1.0 + uRise ) ) * rough;
  vec3 n = normalize( vec3( -s.x, 1.0, -s.y ) ), eye = normalize( cameraPosition - vAt );
  float up = max( dot( n, eye ), 0.0 ), rim = pow( 1.0 - up, 4.0 );
  float film = smoothstep( 0.25, 0.75, sin( vAt.x * 0.9 + sin( vAt.z * 0.6 ) * 2.0 + uTime * 0.05 ) * 0.5 + 0.5 + s.x * 4.0 );
  vec3 c = mix( uDeep, uShallow, ${OTHER ? '0.40 + 0.5' : '0.24 + 0.4'} * film ) * ( vLit * ${OTHER ? '1.55' : '1.15'} );
  // The far wall and the vault, as a dark mirror would have them.
  c += mix( uFog * 1.3, vLit * vec3( 0.26 ), 0.5 ) * rim * ${OTHER ? '1.5' : '0.85'};
  vec3 r = reflect( -eye, n );
  for ( int i = 0; i < ${LAMPS}; i ++ ) {
    vec3 to = uLampAt[ i ].xyz - vAt;
    float d = length( to ), near = max( 1.0 - d / ( uLampAt[ i ].w * 1.7 ), 0.0 );
    if ( near <= 0.0 ) continue;
    float k = max( dot( r, to / d ), 0.0 );
    c += uLampHue[ i ].rgb * ( 1.0 + uLampHue[ i ].w * 2.0 ) * ( pow( k, 260.0 ) * 1.5 + pow( k, 26.0 ) * 0.10 ) * near;
  }
  // Something down there gives light of its own.
  if ( uDry > 0.5 ) {
    // Drifts, finer the closer one looks, and what is about to catch glows along their edges.
    float heap = 0.5 + 0.5 * sin( vAt.x * 0.9 + sin( vAt.z * 1.3 ) * 1.7 ), grain = 0.5 + 0.5 * sin( vAt.x * 5.1 + sin( vAt.z * 4.3 ) * 2.2 ) * sin( vAt.z * 3.7 );
    c = mix( uDeep, uShallow, 0.25 + 0.5 * heap + 0.25 * grain ) * vLit * 1.25;
  }
  float web = pow( 0.5 + 0.5 * sin( vAt.x * 1.7 + sin( vAt.z * 1.9 + uTime * 0.7 ) * 1.6 + uTime * 0.4 ), 3.0 ) * pow( 0.5 + 0.5 * sin( vAt.z * 1.5 - sin( vAt.x * 1.3 - uTime * 0.5 ) * 1.8 ), 2.0 );
  c += uGlow * uShine * ( 0.10 + 0.5 * web ) * ( 0.4 + 0.6 * up );
  float pulse = 0.55 + 0.45 * sin( uTime * 11.0 );
  c += uAlarmHue * uAlarm * ( 0.16 + 0.75 * web + 0.14 * pulse );
  float a = uDry > 0.5 ? uAlpha * vWet : clamp( uAlpha * mix( 0.72, 1.15, 1.0 - up ) + uAlarm * 0.2, 0.0, 0.97 ) * vWet;
  float fog = smoothstep( uFogNear, uFogFar, vDepth );
  gl_FragColor = vec4( mix( c, uFog, fog ), a );
  #include <colorspace_fragment>
}`;

interface Pool { id: string; mesh: THREE.Mesh; mat: THREE.ShaderMaterial; rooms: Set<string>; still: number; wire: WirePool | null }
export interface Water {
  readonly object: THREE.Group;
  set(pools: Readonly<Record<string, WirePool>>): void;
  update(dt: number, now: number, fog: THREE.Color, near: number, far: number): void;
  refresh(rooms: ReadonlySet<string>): void;
  /** Height of the surface over a place, or null where there is none. */
  level(id: string): number | null;
  dispose(): void;
}
const CELL = 1.5;
const watery = (look: Look): THREE.ShaderMaterial => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...lampUniforms, uTime: worldUniforms.uTime, uDeep: { value: new THREE.Color(look.deep) }, uShallow: { value: new THREE.Color(look.shallow) }, uGlow: { value: new THREE.Color(look.glow ?? '#000000') }, uFog: { value: new THREE.Color() }, uAlpha: { value: look.alpha }, uRipple: { value: look.ripple }, uShine: { value: look.glow ? 1 : 0 }, uDry: { value: look.dry ? 1 : 0 }, uAlarmHue: { value: look.dry ? new THREE.Color(look.dry) : new THREE.Color(0.45, 0.95, 0.88) }, uAlarm: { value: 0 }, uRise: { value: 0 }, uFogNear: { value: 10 }, uFogFar: { value: 60 } } });

const haze = (u: Record<string, THREE.IUniform>, fog: THREE.Color, near: number, far: number): void => { (u.uFog!.value as THREE.Color).copy(fog); u.uFogNear!.value = near; u.uFogFar!.value = far; };

export function createHallWater(def: Pick<DungeonDef, 'pools' | 'props'>, g: Pick<DungeonGround, 'height' | 'roomAt' | 'inside'>, light: LightAt): Water {
  const object = new THREE.Group(), pools: Pool[] = [], l = new Float32Array(3);
  object.name = 'water';
  for (const p of def.pools) {
    const look = LOOKS[p.look ?? 'dark'] ?? LOOKS.dark!, film = p.look === 'film', dry = look.dry !== undefined, pos: number[] = [], lit: number[] = [], wet: number[] = [], idx: number[] = [], rooms = new Set<string>(), high = Math.max(...Object.values(p.levels)), y0 = p.levels[p.start]!;
    for (const shape of p.shapes) {
      const b = boxOf(shape);
      for (let x = Math.floor(b.x0 / CELL) * CELL; x < b.x1; x += CELL) for (let z = Math.floor(b.z0 / CELL) * CELL; z < b.z1; z += CELL) {
        const s = overlap(shape, [[x, z], [x + CELL, z], [x + CELL, z + CELL], [x, z + CELL]]);
        if (!s.length) continue;
        const mx = s.reduce((v, q) => v + q[0], 0) / s.length, mz = s.reduce((v, q) => v + q[1], 0) / s.length, room = g.roomAt(mx, mz)?.id;
        // Nothing outside the walls. A film lies on its floor and does not hang over holes in it.
        if (!room || (film && Math.abs(g.height(mx, mz) - high) > 0.1)) continue;
        rooms.add(room);
        const base = pos.length / 3;
        for (const [px, pz] of s) { pos.push(px, 0, pz); light(px, y0 + 0.05, pz, 0, 1, 0, room, l); lit.push(l[0]!, l[1]!, l[2]!); wet.push(film ? Math.max(0, Math.min(1, (drift(px * 0.8, pz * 0.8) - 0.52) * 4)) : dry ? Math.max(0.15, Math.min(1, (drift(px * 0.5, pz * 0.5) - 0.2) * 3)) : 1); }
        for (let i = 1; i + 1 < s.length; i++) idx.push(base, base + i + 1, base + i);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aLit', new THREE.Float32BufferAttribute(lit, 3)); geo.setAttribute('aWet', new THREE.Float32BufferAttribute(wet, 1));
    geo.setIndex(idx); geo.computeBoundingSphere();
    const mat = watery(look);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = `water:${p.id}`; mesh.position.y = y0; mesh.renderOrder = film ? 1 : 2;
    object.add(mesh);
    pools.push({ id: p.id, mesh, mat, rooms, still: y0, wire: null });
  }
  // Puddles: the same water, a finger deep, thinning out toward its edge.
  const wet: { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; room: string }[] = [];
  for (const q of def.props) {
    const room = g.roomAt(q.x, q.z)?.id;
    if (q.kind !== 'puddle' || !room) continue;
    const s = q.s ?? 1, yaw = q.yaw ?? 0, y = g.height(q.x, q.z) + 0.02, pos: number[] = [], lit: number[] = [], edge: number[] = [], idx: number[] = [], N = 26;
    light(q.x, y + 0.1, q.z, 0, 1, 0, room, l);
    for (const [ring, k] of [[0, 1], [0.72, 0.95], [1, 0]] as const) for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, r = s * 1.15 * ring * (1 + 0.24 * Math.sin(a * 3 + q.x) + 0.14 * Math.sin(a * 5 + q.z)), px = Math.sin(a) * r * 1.35, pz = Math.cos(a) * r * 0.85, x = q.x + px * Math.cos(yaw) + pz * Math.sin(yaw), z = q.z - px * Math.sin(yaw) + pz * Math.cos(yaw);
      pos.push(x, y, z); lit.push(l[0]!, l[1]!, l[2]!); edge.push(g.inside(x, z) ? k : 0);
    }
    for (let j = 0; j < 2; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + ((i + 1) % N); idx.push(a, b, b + N, a, b + N, a + N); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aLit', new THREE.Float32BufferAttribute(lit, 3)); geo.setAttribute('aWet', new THREE.Float32BufferAttribute(edge, 1)); geo.setIndex(idx); geo.computeBoundingSphere();
    const mat = watery({ ...LOOKS.film!, alpha: 0.72 }), mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 1; object.add(mesh); wet.push({ mesh, mat, room });
  }
  return {
    object,
    set(list) { for (const p of pools) p.wire = list[p.id] ?? null; },
    update(dt, now, fog, near, far) {
      for (const p of pools) {
        const y = p.wire ? poolLevel(p.wire, now) : p.still, u = p.mat.uniforms, before = p.mesh.position.y, speed = dt > 0 ? Math.min(1, Math.abs(y - before) / dt / 1.2) : 0;
        p.mesh.position.y = y;
        u.uRise!.value += (speed - u.uRise!.value) * Math.min(1, dt * 4);
        const a = p.wire?.alarm, warned = a && now >= a[0] && now < a[1] + 400 ? 0.35 + 0.65 * Math.min(1, (now - a[0]) / Math.max(1, a[1] - a[0])) : 0;
        u.uAlarm!.value += (warned - u.uAlarm!.value) * Math.min(1, dt * 6);
        haze(u, fog, near, far);
      }
      for (const p of wet) haze(p.mat.uniforms, fog, near, far);
    },
    refresh(rooms) { for (const p of wet) p.mesh.visible = rooms.has(p.room); for (const p of pools) p.mesh.visible = [...p.rooms].some((r) => rooms.has(r)); },
    level: (id) => pools.find((p) => p.id === id)?.mesh.position.y ?? null,
    dispose() { for (const p of [...pools, ...wet]) { p.mesh.geometry.dispose(); p.mat.dispose(); } },
  };
}
