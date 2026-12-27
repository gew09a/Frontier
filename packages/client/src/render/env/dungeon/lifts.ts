import * as THREE from 'three';
import { liftHeight, liftMiddle, mulberry32, type DungeonDef, type DungeonGround, type WireDungeon, type WireLift } from '@frontier/shared';
import { worldUniforms } from '../../materials/index.ts';
import { block, join, loft, tube, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { part, propGeometry, type Prop } from '../kit/prop.ts';
import type { LightAt } from './light.ts';
import { thingMaterial } from './material.ts';
import { paintLight } from './things.ts';

/**
 * Floors that go up and down, and wind that comes up out of the floor. A cage is a deck, a gate's height of rail on the two closed
 * sides, four posts and the chain it hangs on; it is where the people on it stand (shared/src/dungeons/lifts.ts), to the millimetre.
 */
export interface Lifts { readonly object: THREE.Group; set(state: WireDungeon['lifts']): void; update(now: number, fog: THREE.Color, near: number, far: number): void; refresh(rooms: ReadonlySet<string>): void; dispose(): void }

const deck: Paint = { c: (f) => (f.g % 4 === 0 ? '#8a6a45' : f.g % 3 ? '#745739' : '#7e6040'), v: 0.1, top: 0.12, surf: 'timber' }, iron: Paint = { c: (f) => (f.g % 6 === 0 ? '#6a4d3a' : '#4c4b4c'), v: 0.08, top: 0.22, surf: 'metal' }, brass: Paint = { c: '#b08a48', v: 0.05, top: 0.28, surf: 'metal' };
/** How far down from its edge one sees the under side of it. */
const SKIRT_M = 0.5, POST_M = 3.5;

function cage(w: number, d: number): Prop {
  const n = Math.round(w / 0.42), rail = (x: number, y: number): Poly => xf(block(0.07, 0.09, d - 0.3), { p: [x, y, 0] }), X = w / 2 - 0.16, Z = d / 2 - 0.16;
  const chain = (x0: number, z0: number, y0: number, x1: number, z1: number, y1: number): Poly => { const m = Math.max(4, Math.round(Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 0.34)); return join(...Array.from({ length: m }, (_, i) => { const t = (i + 0.5) / m; return xf(block(i % 2 ? 0.05 : 0.13, 0.36, i % 2 ? 0.13 : 0.05), { p: [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t], r: [Math.atan2(z1 - z0, y1 - y0) * 0.98, 0, -Math.atan2(x1 - x0, y1 - y0)] }); })); };
  return [
    part(join(...Array.from({ length: n }, (_, i) => xf(block(w / n - 0.025, 0.09, d - 0.1), { p: [-w / 2 + ((i + 0.5) * w) / n, -0.045, 0] }))), deck),
    part(join(...[-1, 1].flatMap((s) => [xf(block(w, SKIRT_M * 0.5, 0.16), { p: [0, -SKIRT_M * 0.3, s * (d / 2 - 0.08)] }), xf(block(0.16, SKIRT_M * 0.5, d), { p: [s * (w / 2 - 0.08), -SKIRT_M * 0.3, 0] })]), ...[-0.33, 0, 0.33].map((k) => xf(block(w - 0.2, 0.2, 0.2), { p: [0, -SKIRT_M * 0.42, k * d] }))), iron),
    // Closed to the two sides where there is only rock; open where one gets in and where one gets out.
    part(join(...[-1, 1].flatMap((s) => [rail(s * X, 0.5), rail(s * X, 1.05), ...Array.from({ length: 11 }, (_, i) => xf(block(0.04, 1.05, 0.04, { y0: 0 }), { p: [s * X, 0, -Z + ((i + 0.5) * 2 * Z) / 11] })), ...[-1, 1].map((q) => xf(block(0.16, POST_M, 0.16, { y0: 0 }), { p: [s * X, 0, q * Z] })), xf(block(0.14, 0.14, d - 0.2), { p: [s * X, POST_M, 0] })]), ...[-1, 1].map((q) => xf(block(w - 0.2, 0.14, 0.14), { p: [0, POST_M, q * Z] }))), iron),
    part(join(...[-1, 1].flatMap((s) => [-1, 1].map((q) => chain(s * X, q * Z, POST_M, 0, 0, POST_M + 2.6))), chain(0, 0, POST_M + 2.6, 0, 0, POST_M + 16)), iron),
    part(join(xf(loft([{ y: 0, r: 0.2 }, { y: 0.1, r: 0.24 }, { y: 0.3, r: 0.18 }, { y: 0.38, r: 0.03 }], { n: 12 }), { p: [X - 0.02, POST_M - 0.55, -Z + 0.3] }), tube(Array.from({ length: 9 }, (_, i): V3 => [Math.sin((i / 8) * Math.PI * 2) * 0.24, POST_M + 2.6 + Math.cos((i / 8) * Math.PI * 2) * 0.24, 0]), Array.from({ length: 9 }, () => 0.06), 6)), brass),
  ];
}

const WIND_VERT = /* glsl */`
attribute vec4 aAt; attribute vec4 aHow;
uniform float uTime;
varying float vA, vDepth;
void main() {
  // aAt: foot and height of its vent; aHow: angle, how far out, when, and how large.
  float t = fract( uTime * ( 0.34 + 0.16 * aHow.w ) + aHow.z ), a = aHow.x + t * 5.0 + uTime * 0.6, r = aHow.y * ( 0.75 + 0.45 * t );
  vec3 at = aAt.xyz + vec3( sin( a ) * r, t * aAt.w, cos( a ) * r );
  vec4 v = viewMatrix * vec4( at, 1.0 );
  v.xyz += vec3( position.x * 0.03 * ( 0.7 + aHow.w ), position.y * ( 0.5 + 0.7 * aHow.w ), 0.0 );
  vDepth = -v.z; vA = sin( t * 3.1416 ) * ( 1.0 - abs( position.y ) * 0.9 );
  gl_Position = projectionMatrix * v;
}`;
const WIND_FRAG = /* glsl */`
uniform vec3 uHue; uniform float uFogNear, uFogFar;
varying float vA, vDepth;
void main() { gl_FragColor = vec4( uHue, vA * 0.62 * smoothstep( 0.7, 2.2, vDepth ) * ( 1.0 - smoothstep( uFogNear, uFogFar, vDepth ) ) ); }`;
/** Streaks for each of them. */
const STREAKS = 34;

export function createLifts(def: Pick<DungeonDef, 'lifts' | 'vents'>, g: Pick<DungeonGround, 'height' | 'roomAt'>, light: LightAt): Lifts {
  const object = new THREE.Group(), geos: THREE.BufferGeometry[] = [], mats: THREE.Material[] = [];
  object.name = 'lifts';
  const list = (def.lifts ?? []).map((l) => {
    const m = liftMiddle(l), xs = l.shape.map((p) => p[0]), zs = l.shape.map((p) => p[1]), room = g.roomAt(m.x, m.z)?.id ?? '', ys = Object.values(l.levels), y = l.levels[l.start]!;
    // It is lit as the shaft is on the mean: what flickers near it comes on top of that.
    const l3 = new Float32Array(3), mean: LightAt = (x, py, z, nx, ny, nz, r, out) => { out[0] = out[1] = out[2] = 0; for (const at of ys) { light(x, at + py - y, z, nx, ny, nz, r, l3); for (const k of [0, 1, 2]) out[k]! += l3[k]! / ys.length; } };
    const raw = propGeometry(cage(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)));
    raw.computeBoundingSphere();
    const geo = paintLight(raw, mean, new THREE.Matrix4().makeTranslation(m.x, y, m.z), room), mesh = new THREE.Mesh(geo, thingMaterial());
    geos.push(geo);
    mesh.name = `lift:${l.id}`; mesh.position.set(m.x, y + 0.03, m.z); mesh.receiveShadow = true; mesh.frustumCulled = false;
    object.add(mesh);
    return { l, mesh, room, y };
  });

  const vents = def.vents ?? [], fogNear = { value: 10 }, fogFar = { value: 60 }, at = new THREE.InstancedBufferAttribute(new Float32Array(vents.length * STREAKS * 4), 4), how = new THREE.InstancedBufferAttribute(new Float32Array(vents.length * STREAKS * 4), 4);
  let wind: THREE.Mesh | null = null;
  const near = vents.map((v) => ({ v, room: g.roomAt(v.x, v.z)?.id ?? '', y: g.height(v.x, v.z) }));
  if (vents.length > 0) {
    const geo = new THREE.InstancedBufferGeometry(), rnd = mulberry32(91);
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
    for (let i = 0; i < how.count; i++) how.setXYZW(i, rnd() * Math.PI * 2, 0.25 + Math.sqrt(rnd()) * 0.75, rnd(), rnd());
    geo.setAttribute('aAt', at); geo.setAttribute('aHow', how); geo.instanceCount = 0;
    const mat = new THREE.ShaderMaterial({ vertexShader: WIND_VERT, fragmentShader: WIND_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: worldUniforms.uTime, uHue: { value: new THREE.Color('#f4f8fb') }, uFogNear: fogNear, uFogFar: fogFar } });
    wind = new THREE.Mesh(geo, mat); wind.name = 'updraughts'; wind.frustumCulled = false; wind.renderOrder = 6;
    geos.push(geo); mats.push(mat); object.add(wind);
  }
  let state: Readonly<Record<string, WireLift>> = {};
  return {
    object,
    set(next) { state = next ?? {}; },
    update(now, _fog, n, f) { for (const q of list) { const w = state[q.l.id]; q.mesh.position.y = (w ? liftHeight(w, now) : q.y) + 0.03; } fogNear.value = n; fogFar.value = f; },
    refresh(rooms) {
      for (const q of list) q.mesh.visible = rooms.has(q.room);
      if (!wind) return;
      let i = 0;
      for (const q of near) if (rooms.has(q.room)) for (let k = 0; k < STREAKS; k++, i++) { at.setXYZW(i, q.v.x, q.y, q.v.z, q.v.high * 1.35); how.setY(i, (0.25 + 0.75 * Math.sqrt(((i * 0.618) % 1))) * q.v.r * 0.95); }
      at.needsUpdate = how.needsUpdate = true;
      (wind.geometry as THREE.InstancedBufferGeometry).instanceCount = i; wind.visible = i > 0;
    },
    dispose() { for (const q of geos) q.dispose(); for (const m of mats) m.dispose(); },
  };
}
