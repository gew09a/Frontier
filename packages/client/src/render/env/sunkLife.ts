import * as THREE from 'three';
import { mulberry32, type Beneath, type WaterAt } from '@frontier/shared';
import { createWorldMaterial } from '../materials/index.ts';
import { join, loft, rock, tube, xf, type Poly, type V3 } from '../materials/geo/index.ts';
import { part, propGeometry } from './kit/prop.ts';

/**
 * What is in the water besides whoever swims there: shafts of light, motes, bubbles, weed on the bed, small fish. All of it
 * belongs to the lens and is made round it, and none of it is moved or drawn while that is dry.
 */
export interface SunkLife { readonly object: THREE.Group; update(dt: number, time: number, eye: THREE.Vector3, level: number, kind: WaterAt['kind'], day: number, sunDir: THREE.Vector3, colour: THREE.Color, ground: Beneath, who: THREE.Vector3): void; dispose(): void }

// ── Bubbles ─────────────────────────────────────────────────────────────────────

/** Whoever breathes out says so here: from anywhere, whether somebody is looking or not. What nobody sees is forgotten. */
interface Breath { x: number; y: number; z: number; n: number; wide: number }
const breaths: Breath[] = [];
export function bubble(x: number, y: number, z: number, n = 4, wide = 0.12): void { if (breaths.length < 24) breaths.push({ x, y, z, n, wide }); }

const BUBBLES = 140;
const BUBBLE_VERT = /* glsl */`
attribute vec4 aAt;
varying vec2 vUv;
void main() { vUv = uv * 2.0 - 1.0; vec4 v = viewMatrix * vec4( aAt.xyz, 1.0 ); v.xy += position.xy * aAt.w; gl_Position = projectionMatrix * v; }`;
const BUBBLE_FRAG = /* glsl */`
varying vec2 vUv;
uniform vec3 uTint;
void main() {
  float r = length( vUv ); if ( r > 1.0 ) discard;
  // A ring, thin below and bright above, and one glint.
  float ring = smoothstep( 0.62, 0.92, r ) * ( 0.45 + 0.55 * smoothstep( -0.6, 0.9, vUv.y ) ), glint = 1.0 - smoothstep( 0.10, 0.24, length( vUv - vec2( -0.34, 0.40 ) ) );
  gl_FragColor = vec4( mix( uTint, vec3( 1.0 ), 0.55 ), max( ring * 0.75, glint * 0.95 ) + 0.10 );
  #include <colorspace_fragment>
}`;

// ── Light and motes ─────────────────────────────────────────────────────────────

const RAYS = 16, RAY_LONG = 17;
const RAY_VERT = /* glsl */`
attribute vec4 aSeed;
uniform float uTime, uLevel;
uniform vec3 uEye, uDown;
varying vec2 vRay; varying float vK;
void main() {
  // One shaft every nine metres or so, wherever the lens goes; each wanders a little and comes and goes.
  vec2 cell = vec2( 34.0 ), at = mod( aSeed.xy * cell + vec2( sin( uTime * 0.05 + aSeed.z * 6.0 ), cos( uTime * 0.043 + aSeed.w * 6.0 ) ) * 1.6 - uEye.xz, cell ) - cell * 0.5 + uEye.xz;
  float along = 0.5 - position.y, wide = 0.35 + 1.3 * aSeed.z;
  vec3 p = vec3( at.x, uLevel, at.y ) + uDown * along * ${RAY_LONG.toFixed(1)};
  vec3 side = normalize( cross( uDown, p - uEye ) );
  p += side * position.x * wide * ( 1.0 + along * 0.9 );
  vRay = vec2( position.x * 2.0, along );
  float d = length( p - uEye );
  vK = ( 0.35 + 0.65 * sin( uTime * ( 0.21 + 0.17 * aSeed.w ) + aSeed.z * 40.0 ) ) * smoothstep( 1.2, 4.5, d ) * ( 1.0 - smoothstep( 11.0, 17.0, d ) );
  gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
}`;
const RAY_FRAG = /* glsl */`
varying vec2 vRay; varying float vK;
uniform vec3 uTint; uniform float uDay;
void main() {
  float a = ( 1.0 - vRay.x * vRay.x ); a *= a;
  a *= smoothstep( 0.0, 0.06, vRay.y ) * pow( 1.0 - vRay.y, 1.4 ) * max( vK, 0.0 ) * uDay * 0.20;
  gl_FragColor = vec4( uTint, a );
  #include <colorspace_fragment>
}`;
const MOTES = 240;
const MOTE_VERT = /* glsl */`
attribute vec3 aSeed;
uniform float uTime, uLevel, uPx;
uniform vec3 uEye;
varying float vK;
void main() {
  vec3 box = vec3( 22.0, 13.0, 22.0 ), way = vec3( sin( uTime * 0.11 + aSeed.y * 9.0 ) * 0.7 + uTime * 0.09, sin( uTime * 0.17 + aSeed.x * 11.0 ) * 0.4 - uTime * 0.05, cos( uTime * 0.13 + aSeed.z * 7.0 ) * 0.7 );
  vec3 p = mod( aSeed * box + way - uEye, box ) - box * 0.5 + uEye;
  vec4 v = viewMatrix * vec4( p, 1.0 );
  vK = p.y > uLevel - 0.1 ? 0.0 : ( 1.0 - smoothstep( 5.0, 10.5, length( p - uEye ) ) ) * smoothstep( 0.4, 1.4, - v.z );
  gl_Position = projectionMatrix * v;
  gl_PointSize = clamp( uPx * ( 0.010 + 0.018 * fract( aSeed.x * 37.0 ) ) / max( 0.4, - v.z ), 1.0, 9.0 );
}`;
const MOTE_FRAG = /* glsl */`
varying float vK;
uniform vec3 uTint;
void main() {
  float r = length( gl_PointCoord - 0.5 ) * 2.0; if ( r > 1.0 || vK <= 0.0 ) discard;
  gl_FragColor = vec4( mix( uTint, vec3( 1.0 ), 0.25 ), ( 1.0 - r * r ) * vK * 0.5 );
  #include <colorspace_fragment>
}`;

// ── Weed ────────────────────────────────────────────────────────────────────────

/** Squares of this size are planted at once, so many of them each way round the lens. */
const TILE = 8, TILES = 4, PER_TILE = 26;
const WEEDS = (TILES * 2 + 1) ** 2 * PER_TILE;
/** One blade: a flat ribbon that tapers, `h` high, leaning out to `lean`. */
function ribbon(h: number, w: number, lean: number, turn: number): Poly {
  const p: number[] = [], f: number[] = [], g: number[] = [], n = 6, c = Math.cos(turn), s = Math.sin(turn);
  for (let i = 0; i <= n; i++) {
    const t = i / n, half = (w / 2) * (i === n ? 0.08 : (0.65 + 0.6 * t) * (1 - t * t * 0.55)), out = lean * t * t, y = h * t - 0.08;
    for (const e of [-1, 1]) { const x = e * half, z = out + e * 0.02 * Math.sin(t * 7); p.push(x * c + z * s, y, -x * s + z * c); }
  }
  for (let i = 0; i < n; i++) { const a = i * 2; f.push(a, a + 1, a + 3, a, a + 3, a + 2); f.push(a, a + 3, a + 1, a, a + 2, a + 3); g.push(i, i, i, i); }
  return { p, f, g };
}
const KINDS: readonly { geometry(): THREE.BufferGeometry; share: number; low: number; high: number; /** Does not sway. */ still?: true }[] = [
  // Pondweed: long ribbons that stand up towards the light.
  { share: 0.4, low: 0.7, high: 1.5, geometry: () => propGeometry([part(join(...[0, 1, 2, 3, 4, 5, 6].map((i) => ribbon(1.2 + ((i * 7) % 5) * 0.27, 0.085, 0.22 + (i % 3) * 0.17, i * 0.93))), { c: (q) => (q.y > 1.4 ? '#8d9a4c' : q.y > 0.7 ? '#6f8443' : '#56703c'), v: 0.09, top: 0.1, line: 0 })]) },
  // Grass on the bed.
  { share: 0.44, low: 0.6, high: 1.25, geometry: () => propGeometry([part(join(...Array.from({ length: 9 }, (_, i) => xf(ribbon(0.5 + ((i * 5) % 4) * 0.13, 0.07, 0.2 + (i % 4) * 0.07, i * 2.4), { p: [Math.sin(i * 2.4) * 0.13, 0, Math.cos(i * 2.4) * 0.13] }))), { c: (q) => (q.y > 0.35 ? '#6d8146' : '#47603a'), v: 0.1, top: 0.12, line: 0 })]) },
  // Something with fleshy fingers, dull red: where everything is green one is glad of it.
  { share: 0.16, low: 0.6, high: 1.2, geometry: () => propGeometry([part(join(...Array.from({ length: 6 }, (_, i) => { const a = i * 1.05, l = 0.45 + (i % 3) * 0.14; return tube([[0, -0.05, 0], [Math.sin(a) * 0.12, l * 0.45, Math.cos(a) * 0.12], [Math.sin(a) * 0.3, l, Math.cos(a) * 0.3]] as V3[], [0.05, 0.045, 0.03], 5); })), { c: (q) => (q.y > 0.4 ? '#a5654f' : '#6f4240'), v: 0.08, top: 0.12 })]) },
  // What the ice has left, half in the sand.
  { share: 0.1, low: 0.5, high: 1.9, still: true, geometry: () => propGeometry([part(join(xf(rock(mulberry32(21), 0.42, { detail: 1, cuts: 3, rough: 0.14, squash: [1.25, 0.62, 1] }), { p: [0, 0.08, 0] }), xf(rock(mulberry32(8), 0.2, { detail: 1, cuts: 2, rough: 0.12, squash: [1, 0.7, 1.2] }), { p: [0.46, 0.02, 0.24] })), { c: (q) => (q.ny > 0.45 ? '#77806a' : q.g % 4 === 0 ? '#565e58' : '#676e66'), v: 0.09, top: 0.2 })]) },
];
const WHO = { value: new THREE.Vector3() };
const weedMaterial = (sways: boolean): THREE.MeshToonMaterial => createWorldMaterial({
  key: sways ? 'weed' : 'bedstone', surfaced: false,
  // Not wind: a slow swell that runs up every stem and leans all of them the same way for a while.
  // Before the lens, and between it and whoever it looks at, it ducks; far off it grows out of the bed little by little, so that none of it is ever suddenly there.
  patch: (s) => { s.uniforms.uWho = WHO; s.vertexShader = s.vertexShader.replace('void main() {', 'uniform vec3 uWho;\nvoid main() {').replace('#include <project_vertex>', `{ vec4 root = instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ); float up = max( 0.0, position.y ), ph = root.x * 0.35 + root.z * 0.27;
    vec2 ab = uWho.xz - cameraPosition.xz, ap = root.xz - cameraPosition.xz; float d = length( ap ), off = length( ap - ab * clamp( dot( ap, ab ) / max( dot( ab, ab ), 0.01 ), 0.0, 1.0 ) );
    float grown = smoothstep( 1.2, 3.6, d ) * mix( 0.22, 1.0, smoothstep( 0.6, 1.9, off ) ) * ( 1.0 - smoothstep( 24.0, 31.0, d ) ); transformed *= vec3( 0.5 + 0.5 * grown, grown, 0.5 + 0.5 * grown );
    ${sways ? '' : 'up = 0.0;'}
    transformed.x += ( sin( uTime * 0.75 + ph + up * 0.8 ) * 0.13 + sin( uTime * 0.31 + ph * 0.4 ) * 0.10 ) * up; transformed.z += cos( uTime * 0.62 + ph * 1.3 + up * 0.7 ) * 0.11 * up; }\n#include <project_vertex>`); },
});
/** Thin leaves let the light through: all of them are lit as if they looked up, or every second one would be black. */
function lit(g: THREE.BufferGeometry): THREE.BufferGeometry { const n = g.attributes.normal!; for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.25, 1, n.getZ(i) * 0.25); g.normalizeNormals(); return g; }
const hash = (x: number, z: number, k: number): number => { const h = Math.imul(Math.floor(x) * 374761393 + Math.floor(z) * 668265263 + k * 2147483647, 1274126177); const q = Math.imul(h ^ (h >>> 13), 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };

// ── Fish ────────────────────────────────────────────────────────────────────────

const SCHOOLS = 4, SCHOOL = 13;
const fishGeometry = (): THREE.BufferGeometry => propGeometry([
  part(xf(loft([{ y: -0.17, rx: 0.008, rz: 0.03 }, { y: -0.08, rx: 0.02, rz: 0.042 }, { y: 0.03, rx: 0.028, rz: 0.06 }, { y: 0.12, rx: 0.022, rz: 0.045 }, { y: 0.17, rx: 0.006, rz: 0.012 }], { n: 7 }), { r: [Math.PI / 2, 0, 0] }), { c: (q) => (q.ny > 0.25 ? '#4c6560' : q.ny < -0.25 ? '#e4e2cd' : '#a9b6a6'), v: 0.05, top: 0.05, line: 0 }),
  part(xf(loft([{ y: 0, rx: 0.004, rz: 0.012 }, { y: 0.09, rx: 0.003, rz: 0.07 }], { n: 4 }), { p: [0, 0, -0.16], r: [-Math.PI / 2, 0, 0] }), { c: '#6d7f72', line: 0 }),
]);
const fishMaterial = (): THREE.MeshToonMaterial => createWorldMaterial({
  key: 'minnow', surfaced: false,
  patch: (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'transformed.x += sin( uTime * 13.0 + instanceMatrix[3].x * 3.0 + instanceMatrix[3].z * 5.0 - position.z * 14.0 ) * 0.045 * smoothstep( 0.10, - 0.2, position.z );\n#include <project_vertex>'); },
});
interface School { x: number; y: number; z: number; tx: number; ty: number; tz: number; size: number; until: number; there: boolean }

export function createSunkLife(): SunkLife {
  const object = new THREE.Group(), rng = mulberry32(90210), shared = { uTime: { value: 0 }, uLevel: { value: 0 }, uEye: { value: new THREE.Vector3() }, uDown: { value: new THREE.Vector3(0, -1, 0) }, uTint: { value: new THREE.Color() }, uDay: { value: 1 }, uPx: { value: 700 } };
  const four = (n: number): Float32Array => Float32Array.from({ length: n * 4 }, () => rng());

  const rays = new THREE.InstancedBufferGeometry(); { const q = new THREE.PlaneGeometry(1, 1, 1, 4); rays.index = q.index; rays.setAttribute('position', q.attributes.position!); rays.setAttribute('aSeed', new THREE.InstancedBufferAttribute(four(RAYS), 4)); rays.instanceCount = RAYS; }
  const light = new THREE.Mesh(rays, new THREE.ShaderMaterial({ name: 'sunk-rays', vertexShader: RAY_VERT, fragmentShader: RAY_FRAG, uniforms: shared, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  const dust = new THREE.BufferGeometry(); dust.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3)); dust.setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from({ length: MOTES * 3 }, () => rng()), 3));
  const motes = new THREE.Points(dust, new THREE.ShaderMaterial({ name: 'sunk-motes', vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG, uniforms: shared, transparent: true, depthWrite: false }));
  const air = new THREE.InstancedBufferGeometry(), at = new THREE.InstancedBufferAttribute(new Float32Array(BUBBLES * 4), 4).setUsage(THREE.DynamicDrawUsage); { const q = new THREE.PlaneGeometry(2, 2); air.index = q.index; air.setAttribute('position', q.attributes.position!); air.setAttribute('uv', q.attributes.uv!); air.setAttribute('aAt', at); air.instanceCount = 0; }
  const bubbles = new THREE.Mesh(air, new THREE.ShaderMaterial({ name: 'sunk-bubbles', vertexShader: BUBBLE_VERT, fragmentShader: BUBBLE_FRAG, uniforms: shared, transparent: true, depthWrite: false }));
  const weed = weedMaterial(true), stone = weedMaterial(false), plants = KINDS.map((k) => { const m = new THREE.InstancedMesh(k.still ? k.geometry() : lit(k.geometry()), k.still ? stone : weed, Math.ceil(WEEDS * k.share * 1.35)); m.count = 0; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3).fill(1), 3); return m; });
  const minnow = new THREE.InstancedMesh(fishGeometry(), fishMaterial(), SCHOOLS * SCHOOL);
  for (const [m, order] of [[light, 6], [motes, 7], [bubbles, 8]] as const) m.renderOrder = order;
  for (const m of [light, motes, bubbles, ...plants, minnow]) { m.frustumCulled = false; object.add(m); }

  /** x, y, z, size, age, sway. */
  const pool: number[][] = [];
  const schools: School[] = Array.from({ length: SCHOOLS }, () => ({ x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, size: 1, until: 0, there: false }));
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), pos = new THREE.Vector3(), size = new THREE.Vector3(), e = new THREE.Euler(0, 0, 0, 'YXZ'), tone = new THREE.Color();
  let plantedX = NaN, plantedZ = NaN;

  /** Deterministic, by place: whoever comes back finds the same weed. About three thousand looks at the bed, once every few metres. */
  const plant = (eye: THREE.Vector3, ground: Beneath): void => {
    const cx = Math.floor(eye.x / TILE), cz = Math.floor(eye.z / TILE), n = plants.map(() => 0);
    plantedX = cx; plantedZ = cz;
    for (let tx = cx - TILES; tx <= cx + TILES; tx++) for (let tz = cz - TILES; tz <= cz + TILES; tz++) for (let i = 0; i < PER_TILE; i++) {
      const x = (tx + hash(tx, tz, i * 3 + 1)) * TILE, z = (tz + hash(tx, tz, i * 3 + 2)) * TILE, roll = hash(tx, tz, i * 3 + 3);
      // Meadows with sand and stones between them, so that one sees where one is going. Their rims are low; what is tall stands in their middle.
      const lush = Math.sin(x * 0.13 + 1.3) * Math.cos(z * 0.115 - 0.6) + 0.35 * Math.sin(x * 0.41 - z * 0.33), bare = lush < 0.3 + roll * 0.35;
      if (bare && roll > 0.09) continue;
      const w = ground.water(x, z); if (w === null || w.kind === 'lava' || w.depth < 1.1) continue;
      const { depth, level } = w, bed = ground.height(x, z), kind = bare ? 3 : roll < 0.4 ? (depth > 2.6 && lush > 0.72 ? 0 : 1) : roll < 0.88 ? 1 : 2, k = KINDS[kind]!, mesh = plants[kind]!;
      if (n[kind]! >= mesh.instanceMatrix.count) continue;
      const r = hash(x * 7, z * 7, 5), s = Math.min(k.low + (k.high - k.low) * r, (depth - 0.4) / 2.6 + (kind === 0 ? 0 : 1)) * (kind === 0 && depth > 6 ? 1.2 : 1);
      mesh.setMatrixAt(n[kind]!, m4.compose(pos.set(x, Math.min(bed, level), z), q4.setFromEuler(e.set(0, r * 6.28, 0)), size.set(s, s * (0.85 + 0.4 * roll), s)));
      mesh.setColorAt(n[kind]!, tone.setRGB(0.82 + 0.3 * r, 0.86 + 0.24 * roll, 0.78 + 0.2 * r)); n[kind]!++;
    }
    plants.forEach((p, i) => { p.count = n[i]!; p.instanceMatrix.needsUpdate = true; p.instanceColor!.needsUpdate = true; });
  };

  const swimSchools = (dt: number, time: number, eye: THREE.Vector3, level: number, ground: Beneath): void => {
    let i = 0;
    for (const s of schools) {
      const far = Math.hypot(s.x - eye.x, s.z - eye.z);
      if (!s.there || far > 30 || time > s.until) {
        // Somewhere new to go: near the lens, off the bed, below the surface. If there is no water there they stay away for a while.
        const a = rng() * 6.28, d = s.there && far < 30 ? 4 + rng() * 8 : 9 + rng() * 9, x = (s.there && far < 30 ? s.x : eye.x) + Math.sin(a) * d, z = (s.there && far < 30 ? s.z : eye.z) + Math.cos(a) * d, w = ground.water(x, z);
        s.until = time + 3 + rng() * 5;
        if (w && w.depth > 2 && w.kind !== 'lava') { s.tx = x; s.tz = z; s.ty = level - w.depth + 0.7 + rng() * Math.max(0.2, w.depth - 1.6); if (!s.there || far > 30) { s.x = x; s.y = s.ty; s.z = z; s.size = 0.8 + rng() * 0.9; s.there = true; } } else if (far > 30) s.there = false;
      }
      const near = Math.hypot(s.x - eye.x, s.y - eye.y, s.z - eye.z), k = 1 - Math.exp(-dt * (near < 3.5 ? 1.8 : 0.42));
      if (near < 3.5) { s.tx = s.x + (s.x - eye.x) * 2.2; s.tz = s.z + (s.z - eye.z) * 2.2; s.until = time + 2; }
      s.x += (s.tx - s.x) * k; s.y += (s.ty - s.y) * k; s.z += (s.tz - s.z) * k;
      for (let f = 0; f < SCHOOL; f++, i++) {
        if (!s.there) { minnow.setMatrixAt(i, m4.makeScale(0, 0, 0)); continue; }
        // Each goes round in the crowd on an eight of its own, all at the same beat; the nose points along it.
        const p = f * 2.39996, r = 0.35 + (f / SCHOOL) * 1.25, w = 0.55 + 0.08 * (f % 3), t = time * w + p, x = Math.sin(t) * r, z = Math.sin(t * 2) * r * 0.45 + Math.cos(p) * r * 0.5, y = Math.sin(t * 0.7 + p) * 0.35 * r, vx = Math.cos(t) * r * w + (s.tx - s.x) * 0.42, vz = Math.cos(t * 2) * r * 0.9 * w + (s.tz - s.z) * 0.42, vy = Math.cos(t * 0.7 + p) * 0.25 * r * w + (s.ty - s.y) * 0.42;
        pos.set(s.x + x, Math.min(level - 0.25, s.y + y), s.z + z); const scale = s.size * (0.8 + 0.4 * ((f * 7) % 5) / 5);
        minnow.setMatrixAt(i, m4.compose(pos, q4.setFromEuler(e.set(-Math.atan2(vy, Math.hypot(vx, vz)), Math.atan2(vx, vz), 0)), size.setScalar(scale)));
      }
    }
    minnow.instanceMatrix.needsUpdate = true;
  };

  return {
    object,
    update(dt, time, eye, level, kind, day, sunDir, colour, ground, who) {
      const step = Math.min(dt, 0.1);
      WHO.value.copy(who);
      shared.uTime.value = time; shared.uLevel.value = level; shared.uEye.value.copy(eye); shared.uDay.value = kind === 'swamp' ? day * 0.35 : day;
      // Light bends when it goes in: however low the sun stands, it comes down here steeply.
      shared.uDown.value.set(-sunDir.x * 0.5, -1, -sunDir.z * 0.5).normalize();
      shared.uTint.value.copy(colour).lerp(WHITE, 0.45); shared.uPx.value = globalThis.innerHeight ?? 700;
      if (Math.floor(eye.x / TILE) !== plantedX || Math.floor(eye.z / TILE) !== plantedZ) plant(eye, ground);
      swimSchools(step, time, eye, level, ground);
      for (const b of breaths.splice(0)) for (let i = 0; i < b.n && pool.length < BUBBLES; i++) pool.push([b.x + (rng() - 0.5) * b.wide * 2, b.y + (rng() - 0.5) * b.wide, b.z + (rng() - 0.5) * b.wide * 2, 0.018 + rng() * rng() * 0.07, -i * 0.05, rng() * 6.28]);
      const a = at.array as Float32Array; let n = 0;
      for (let i = pool.length - 1; i >= 0; i--) {
        const b = pool[i]!; b[4]! += step;
        if (b[4]! > 0) { b[1]! += step * (0.75 + b[3]! * 11); b[0]! += Math.sin(b[4]! * 5 + b[5]!) * step * 0.22; b[2]! += Math.cos(b[4]! * 4.3 + b[5]!) * step * 0.22; b[3]! *= 1 + step * 0.09; }
        if (b[1]! > level - 0.03 || b[4]! > 14) { pool[i] = pool[pool.length - 1]!; pool.pop(); continue; }
        if (b[4]! <= 0) continue;
        a[n * 4] = b[0]!; a[n * 4 + 1] = b[1]!; a[n * 4 + 2] = b[2]!; a[n * 4 + 3] = b[3]!; n++;
      }
      air.instanceCount = n; bubbles.visible = n > 0; at.needsUpdate = n > 0;
    },
    dispose() {
      object.removeFromParent();
      for (const m of [light, motes, bubbles]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
      for (const p of plants) { p.geometry.dispose(); p.dispose(); } minnow.geometry.dispose(); (minnow.material as THREE.Material).dispose(); minnow.dispose(); weed.dispose(); stone.dispose();
    },
  };
}
const WHITE = new THREE.Color('#ffffff');
