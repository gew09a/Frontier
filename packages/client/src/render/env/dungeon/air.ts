import * as THREE from 'three';
import { mulberry32, type DungeonDef, type DungeonGround } from '@frontier/shared';
import { worldUniforms } from '../../materials/index.ts';
import { boxOf } from './flat.ts';
import type { Lamp } from './light.ts';
import { roofOver, type Roof } from './roofs.ts';

/**
 * What hangs in the air: daylight in shafts, a halo round every flame, rain where the roof is gone, dust.
 * All of it is added to a finished picture, so the colours here are as they appear, not light.
 */
const FOG_PARS = 'uniform float uFogNear, uFogFar;\nvarying float vDepth;\nfloat clear() { return 1.0 - smoothstep( uFogNear, uFogFar, vDepth ); }\n';

const SHAFT_VERT = /* glsl */`
attribute vec3 aHue;
varying vec3 vN, vEye, vHue, vAt;
varying float vT, vDepth;
void main() {
  vec4 w = modelMatrix * instanceMatrix * vec4( position, 1.0 );
  vN = normalize( mat3( instanceMatrix ) * normal ); vEye = normalize( cameraPosition - w.xyz ); vHue = aHue; vAt = w.xyz; vT = position.y;
  vec4 v = viewMatrix * w; vDepth = -v.z;
  gl_Position = projectionMatrix * v;
}`;
const SHAFT_FRAG = /* glsl */`
uniform float uTime;
varying vec3 vN, vEye, vHue, vAt;
varying float vT;
${FOG_PARS}
void main() {
  // Thick where one looks through its middle, nothing at its edge.
  vec3 n = normalize( vN ), e = normalize( vEye );
  float side = abs( dot( normalize( n.xz + 1e-5 ), normalize( e.xz + 1e-5 ) ) );
  float body = pow( side, 2.6 );
  float dust = 0.72 + 0.28 * sin( vAt.x * 1.7 + vAt.y * 0.6 + uTime * 0.21 ) * sin( vAt.z * 1.9 - vAt.y * 0.4 + uTime * 0.17 );
  float a = body * dust * smoothstep( 0.0, 0.10, vT ) * mix( 1.0, 0.62, vT ) * smoothstep( 1.0, 0.78, vT ) * smoothstep( 0.6, 3.0, vDepth ) * clear();
  gl_FragColor = vec4( vHue * a, 1.0 );
}`;
const HALO_VERT = /* glsl */`
attribute vec4 aAt;
attribute vec3 aHue;
uniform float uTime;
varying vec2 vUv;
varying vec3 vHue;
varying float vDepth;
void main() {
  vUv = uv * 2.0 - 1.0;
  float gutter = 1.0 + 0.10 * sin( uTime * 9.1 + aAt.x * 3.0 ) + 0.07 * sin( uTime * 14.3 + aAt.z * 5.0 );
  vHue = aHue * gutter;
  vec4 v = viewMatrix * vec4( aAt.xyz, 1.0 );
  v.xy += position.xy * aAt.w * ( 0.94 + 0.06 * gutter ); v.z += 0.3;
  vDepth = -v.z;
  gl_Position = projectionMatrix * v;
}`;
const HALO_FRAG = /* glsl */`
varying vec2 vUv;
varying vec3 vHue;
${FOG_PARS}
void main() {
  float d = length( vUv ), a = pow( max( 1.0 - d, 0.0 ), 2.6 ) * smoothstep( 0.4, 1.6, vDepth ) * ( 0.35 + 0.65 * clear() );
  gl_FragColor = vec4( vHue * a, 1.0 );
}`;
const RAIN_VERT = /* glsl */`
attribute vec4 aAt;
attribute vec2 aFall;
uniform float uTime;
varying float vDepth, vA;
void main() {
  float t = fract( uTime * aFall.y + aAt.w ), y = aAt.y + aFall.x * ( 1.0 - t );
  vec3 at = vec3( aAt.x + ( 1.0 - t ) * 0.35, y, aAt.z );
  vec3 right = normalize( vec3( viewMatrix[0][0], 0.0, viewMatrix[2][0] ) );
  vec3 w = at + right * position.x * 0.011 + vec3( 0.03, 1.0, 0.0 ) * position.y * 0.62;
  vec4 v = viewMatrix * vec4( w, 1.0 );
  vDepth = -v.z; vA = ( 1.0 - position.y ) * smoothstep( 0.0, 0.06, t );
  gl_Position = projectionMatrix * v;
}`;
const RAIN_FRAG = /* glsl */`
uniform vec3 uHue;
varying float vA;
${FOG_PARS}
void main() { gl_FragColor = vec4( uHue * vA * smoothstep( 0.5, 2.0, vDepth ) * clear(), 1.0 );
}`;
const DUST_VERT = /* glsl */`
attribute vec4 aAt;
uniform float uTime, uPx;
uniform vec3 uMid;
varying float vDepth, vA;
void main() {
  vec3 p = aAt.xyz * 16.0 + vec3( sin( uTime * 0.13 + aAt.w * 40.0 ) * 0.9, uTime * ( 0.03 + 0.03 * aAt.w ), cos( uTime * 0.11 + aAt.w * 50.0 ) * 0.9 );
  p = mod( p - uMid + 8.0, 16.0 ) - 8.0 + uMid;
  vec4 v = viewMatrix * vec4( p, 1.0 );
  vDepth = -v.z;
  vA = ( 0.4 + 0.6 * sin( uTime * 0.9 + aAt.w * 90.0 ) ) * ( 1.0 - smoothstep( 5.0, 8.0, distance( p.xz, uMid.xz ) ) );
  gl_PointSize = min( uPx * ( 0.012 + 0.014 * aAt.w ) / max( vDepth, 0.3 ), 7.0 );
  gl_Position = projectionMatrix * v;
}`;
const DUST_FRAG = /* glsl */`
uniform vec3 uHue;
varying float vDepth, vA;
void main() { float d = length( gl_PointCoord - 0.5 ) * 2.0; gl_FragColor = vec4( uHue * max( 1.0 - d, 0.0 ) * max( vA, 0.0 ) * smoothstep( 0.6, 2.0, vDepth ), 1.0 );
}`;

export interface Air { readonly object: THREE.Group; /** `day`: how much of the daylight there is, for shafts of it. */ refresh(rooms: ReadonlySet<string>, day?: number): void; update(x: number, y: number, z: number, fog: THREE.Color, near: number, far: number, room: string): void; dispose(): void }

export function createAir(def: Pick<DungeonDef, 'props' | 'rooms' | 'floors'>, g: Pick<DungeonGround, 'height' | 'roomAt' | 'inside'>, roofs: readonly Roof[], lamps: readonly Lamp[]): Air {
  const object = new THREE.Group(), fogNear = { value: 10 }, fogFar = { value: 60 }, mats: THREE.ShaderMaterial[] = [], geos: THREE.BufferGeometry[] = [];
  object.name = 'air';
  const material = (v: string, f: string, more: Record<string, THREE.IUniform> = {}): THREE.ShaderMaterial => { const m = new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: f, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: worldUniforms.uTime, uFogNear: fogNear, uFogFar: fogFar, ...more } }); mats.push(m); return m; };

  // ── Shafts: under holes in the roof, and slanting in from the windows ──
  const shafts: { m: THREE.Matrix4; hue: THREE.Color; room: string }[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  const shaft = (top: THREE.Vector3, foot: THREE.Vector3, r: number, hue: THREE.Color, room: string): void => { dir.subVectors(top, foot); const l = dir.length(); shafts.push({ m: new THREE.Matrix4().compose(foot, q.setFromUnitVectors(up, dir.divideScalar(l)), new THREE.Vector3(r, l, r)), hue, room }); };
  for (const p of def.props) {
    const room = g.roomAt(p.x, p.z)?.id;
    if (!room) continue;
    if (p.kind === 'ray') {
      const s = p.s ?? 1, y = g.height(p.x, p.z), high = Math.min(22, (roofOver(roofs, p.x, p.z)?.height(p.x, p.z) ?? def.rooms.find((r) => r.id === room)!.top) + 1.5), lean = (high - y) * 0.16;
      shaft(a.set(p.x + Math.sin((p.yaw ?? 0) + 2) * lean, high, p.z + Math.cos((p.yaw ?? 0) + 2) * lean), b.set(p.x, y - 0.1, p.z), 1.25 * s, new THREE.Color(0.30, 0.38, 0.43).multiplyScalar(0.55), room);
      shaft(a.clone().add(new THREE.Vector3(0.5 * s, 0, 0.3 * s)), b.clone().add(new THREE.Vector3(0.7 * s, 0, 0.2 * s)), 0.6 * s, new THREE.Color(0.34, 0.42, 0.46).multiplyScalar(0.4), room);
    } else if (p.kind === 'window' || p.kind === 'rose_window') {
      const yaw = p.yaw ?? 0, y = g.height(p.x, p.z), h = y + (p.lift ?? 0), nx = Math.sin(yaw), nz = Math.cos(yaw), rose = p.kind === 'rose_window', far = Math.min((h - y) * 0.85, 9);
      shaft(a.set(p.x + nx * 0.1, h + (rose ? 0 : 0.5), p.z + nz * 0.1), b.set(p.x + nx * far, y, p.z + nz * far), rose ? 1.9 : 0.85, (rose ? new THREE.Color(0.34, 0.26, 0.38) : new THREE.Color(0.26, 0.34, 0.39)).multiplyScalar(rose ? 0.5 : 0.36), room);
    }
  }
  const cyl = new THREE.CylinderGeometry(0.8, 1, 1, 18, 1, true).translate(0, 0.5, 0), hues = new THREE.InstancedBufferAttribute(new Float32Array(shafts.length * 3), 3), beams = new THREE.InstancedMesh(cyl, material(SHAFT_VERT, SHAFT_FRAG), shafts.length);
  cyl.setAttribute('aHue', hues); geos.push(cyl);
  beams.name = 'shafts'; beams.frustumCulled = false; beams.renderOrder = 5;

  // ── Halos ──
  const flames = lamps.filter((l) => l.flame > 0), quad = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(2, 2);
  quad.index = plane.index; quad.setAttribute('position', plane.getAttribute('position')); quad.setAttribute('uv', plane.getAttribute('uv'));
  const at = new THREE.InstancedBufferAttribute(new Float32Array(flames.length * 4), 4), hue = new THREE.InstancedBufferAttribute(new Float32Array(flames.length * 3), 3);
  quad.setAttribute('aAt', at); quad.setAttribute('aHue', hue); geos.push(quad);
  const halos = new THREE.Mesh(quad, material(HALO_VERT, HALO_FRAG));
  halos.name = 'halos'; halos.frustumCulled = false; halos.renderOrder = 6;

  // ── Rain ──
  const rnd = mulberry32(77), drops: number[] = [], falls: number[] = [];
  const drop = (x: number, z: number, top: number): void => { const y = g.height(x, z); drops.push(x, y, z, rnd()); falls.push(top - y, 11 / Math.max(3, top - y)); };
  for (const r of roofs) if (r.room.roof === 'broken' && r.room.sound !== 'draught') { const s = boxOf(r.shape), n = Math.round((s.x1 - s.x0) * (s.z1 - s.z0) * 1.1); for (let i = 0; i < n; i++) { const x = s.x0 + rnd() * (s.x1 - s.x0), z = s.z0 + rnd() * (s.z1 - s.z0); if (r.gone(x, z) && g.inside(x, z)) drop(x, z, r.height(x, z)); } }
  for (const f of def.floors) if (!f.steps || f.paving === 'mud') { const room = def.rooms.find((r) => r.id === f.room)!; if (room.roof !== 'open' || room.sound !== 'rain') continue; const s = boxOf(f.shape), n = Math.round((s.x1 - s.x0) * (s.z1 - s.z0) * 0.9); for (let i = 0; i < n; i++) { const x = s.x0 + rnd() * (s.x1 - s.x0), z = s.z0 + rnd() * (s.z1 - s.z0); if (g.inside(x, z)) drop(x, z, room.top + 1); } }
  const streak = new THREE.InstancedBufferGeometry();
  streak.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); streak.setIndex([0, 1, 2, 0, 2, 3]);
  streak.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(drops), 4)); streak.setAttribute('aFall', new THREE.InstancedBufferAttribute(new Float32Array(falls), 2)); geos.push(streak);
  const rain = new THREE.Mesh(streak, material(RAIN_VERT, RAIN_FRAG, { uHue: { value: new THREE.Color(0.12, 0.145, 0.16) } }));
  rain.name = 'rain'; rain.frustumCulled = false; rain.renderOrder = 7;

  // ── Dust, wherever one is ──
  const DUST = 130, specks = new THREE.BufferGeometry(), mid = new THREE.Vector3(), dustHue = new THREE.Color();
  specks.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(DUST * 3), 3)); specks.setAttribute('aAt', new THREE.Float32BufferAttribute(Array.from({ length: DUST * 4 }, () => rnd()), 4)); geos.push(specks);
  const dust = new THREE.Points(specks, material(DUST_VERT, DUST_FRAG, { uMid: { value: mid }, uPx: { value: 900 }, uHue: { value: dustHue } }));
  dust.frustumCulled = false; dust.renderOrder = 7;
  object.add(beams, halos, rain, dust);
  plane.dispose();
  return {
    object,
    refresh(rooms, day = 1) {
      let n = 0;
      for (const s of shafts) if (rooms.has(s.room)) { beams.setMatrixAt(n, s.m); hues.setXYZ(n, s.hue.r * day, s.hue.g * day, s.hue.b * day); n++; }
      beams.count = n; beams.instanceMatrix.needsUpdate = true; hues.needsUpdate = true;
      n = 0;
      for (const l of flames) if (rooms.has(l.room)) { at.setXYZW(n, l.x, l.y + 0.05, l.z, 0.62 + 0.75 * l.flame); const k = 0.13 + 0.12 * l.flame; hue.setXYZ(n, l.r * k, l.g * k * 0.92, l.b * k * 0.8); n++; }
      quad.instanceCount = n; at.needsUpdate = true; hue.needsUpdate = true;
      rain.visible = [...rooms].some((r) => { const d = def.rooms.find((q2) => q2.id === r); return (d?.roof === 'broken' && d.sound !== 'draught') || (d?.roof === 'open' && d.sound === 'rain'); });
    },
    update(x, y, z, fog, near, far, room) { mid.set(x, y + 2, z); fogNear.value = near; fogFar.value = far; dustHue.copy(fog).multiplyScalar(1.6).addScalar(room ? 0.05 : 0); },
    dispose() { beams.dispose(); for (const q2 of geos) q2.dispose(); for (const m of mats) m.dispose(); },
  };
}
