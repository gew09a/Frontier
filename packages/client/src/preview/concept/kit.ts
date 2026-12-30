import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import { createMeshBuilder } from '../../render/materials/geo/index.ts';
import { createWorldMaterial, HAZE_GLSL, structureDepthMaterial, worldUniforms } from '../../render/materials/index.ts';
import { surfaceId, type Surface } from '../../render/materials/surfaces.ts';
import { hourAt, newHour } from '../../render/env/continent/day.ts';
import { coverProp } from '../../render/env/kit/biomes/index.ts';
import type { CoverId } from '../../render/env/kit/biomes/types.ts';
import { propGeometry, stamp, type Prop } from '../../render/env/kit/prop.ts';
import { KIT, type KitId } from '../../render/env/kit/structures.ts';

/**
 * For concept pictures of zones that are not built yet: large, simple forms put on a piece of real land, in the light and the material of the game. Whatever is good here
 * is the first draft of the real thing; nothing of it runs in the game.
 */
const cell = (x: number, y: number, z: number): number => { let h = Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x2c1b3c6d) ^ Math.imul(z, 0x85ebca77); h = Math.imul(h ^ (h >>> 15), 0x297a2d39); h = Math.imul(h ^ (h >>> 12), 0x2c1b3c6d); return ((h ^ (h >>> 15)) >>> 0) / 2147483648 - 1; };
const ease = (t: number): number => t * t * (3 - 2 * t);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number): number => ease(Math.min(1, Math.max(0, (v - a) / (b - a))));
/** Soft noise, -1 to 1. */
export function soft(x: number, y: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = ease(x - i), v = ease(y - j), w = ease(z - k), row = (b: number, c: number): number => mix(cell(i, b, c), cell(i + 1, b, c), u);
  return mix(mix(row(j, k), row(j + 1, k), v), mix(row(j, k + 1), row(j + 1, k + 1), v), w);
}
/** Several sizes of it, one over the other. */
export function fbm(x: number, y: number, z: number, octaves = 4): number { let s = 0, a = 0.5, f = 1; for (let o = 0; o < octaves; o++) { s += a * soft(x * f, y * f + o * 7.3, z * f); a *= 0.5; f *= 2.03; } return s; }
/** Crests: 0 in the valleys, about 1 along an edge. */
export function crest(x: number, y: number, z: number, octaves = 4): number { let s = 0, a = 0.56, f = 1; for (let o = 0; o < octaves; o++) { const q = 1 - Math.abs(soft(x * f, y * f + o * 7.3, z * f)); s += a * q * q; a *= 0.5; f *= 2.1; } return s; }
export const dice = (seed: number): (() => number) => mulberry32(seed);

export type Tint = string | THREE.Color;
export type Painter = (p: THREE.Vector3, n: THREE.Vector3, out: THREE.Color) => void;
const col = (c: Tint): THREE.Color => (typeof c === 'string' ? new THREE.Color(c) : c);
/** A colour that drifts between two, lighter above and darker below, a little broken up: nothing in this world is of one flat colour. */
export function paint(a: Tint, b: Tint = a, o: { size?: number; up?: Tint; from?: number; dark?: number } = {}): Painter {
  const A = col(a), B = col(b), U = o.up ? col(o.up) : null, s = o.size ?? 12;
  return (p, n, out) => {
    out.copy(A).lerp(B, smooth(-0.35, 0.35, fbm(p.x / s, p.y / s, p.z / s)));
    if (U) out.lerp(U, smooth(o.from ?? 0.55, (o.from ?? 0.55) + 0.25, n.y + 0.25 * soft(p.x / (s * 0.4), p.y / (s * 0.4), p.z / (s * 0.4))));
    out.multiplyScalar(1 - (o.dark ?? 0.28) * smooth(0.2, -0.9, n.y) + 0.07 * soft(p.x / (s * 0.17), p.y / (s * 0.17), p.z / (s * 0.17)));
  };
}
let stuff: THREE.Material | null = null, glow: THREE.Material | null = null;
const material = (): THREE.Material => { if (!stuff) { stuff = createWorldMaterial({ key: 'concept', fogBase: 0.15 }); } return stuff; };
/** Any geometry in the material of the world. `bump`: metres it is pushed in and out along its normals, and how large the lumps are. */
export function solid(g: THREE.BufferGeometry, painter: Painter, o: { bump?: readonly [number, number]; crests?: boolean; flat?: boolean; seed?: number; /** What it is made of (materials/surfaces.ts), and how many times larger than life its pattern is: 1 beside a man, 4 to 10 on a cliff. */ surf?: Surface; coarse?: number; /** It shines by itself, 0..1; 3.03 a pane with a lamp behind it, 5 a lamp at night. */ glow?: number; both?: boolean } = {}): THREE.Mesh {
  let geo = g; if (!geo.getAttribute('normal')) geo.computeVertexNormals();
  const p = geo.getAttribute('position') as THREE.BufferAttribute, n = geo.getAttribute('normal') as THREE.BufferAttribute, P = new THREE.Vector3(), V = new THREE.Vector3(), c = new THREE.Color(), s = (o.seed ?? 0) * 17.3;
  if (o.bump) { const [much, size] = o.bump; for (let i = 0; i < p.count; i++) { P.fromBufferAttribute(p, i); V.fromBufferAttribute(n, i); const k = o.crests ? crest(P.x / size + s, P.y / size, P.z / size) - 0.45 : fbm(P.x / size + s, P.y / size, P.z / size); P.addScaledVector(V, k * much * 2); p.setXYZ(i, P.x, P.y, P.z); } }
  if (o.flat) geo = geo.toNonIndexed();
  geo.computeVertexNormals(); const q = geo.getAttribute('position'), m = geo.getAttribute('normal'), paints = new Float32Array(q.count * 3);
  for (let i = 0; i < q.count; i++) { painter(P.fromBufferAttribute(q, i), V.fromBufferAttribute(m, i), c); paints[i * 3] = c.r; paints[i * 3 + 1] = c.g; paints[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(paints, 3)); geo.deleteAttribute('uv'); geo.computeBoundingSphere(); wear(geo, o.surf ?? 'none', o.coarse ?? 1, o.glow ?? 0);
  const mesh = new THREE.Mesh(geo, o.both ? twoSided() : material()); mesh.castShadow = mesh.receiveShadow = true; return mesh;
}
let twice: THREE.Material | null = null;
const twoSided = (): THREE.Material => { if (!twice) { twice = createWorldMaterial({ key: 'concept', fogBase: 0.15 }); twice.side = THREE.DoubleSide; } return twice; };
/** The surface of a thing whose corners are in metres: the pictures of the world, laid on from three sides. */
function wear(g: THREE.BufferGeometry, surf: Surface, coarse: number, glow: number): void {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), N = p.count, tex = new Float32Array(N * 3), dir = new Int8Array(N * 4), fx = new Float32Array(N * 3), layer = surfaceId(surf);
  for (let i = 0; i < N; i++) { tex[i * 3] = p.getX(i) / coarse; tex[i * 3 + 1] = p.getY(i) / coarse; tex[i * 3 + 2] = p.getZ(i) / coarse; dir[i * 4] = n.getX(i) * 127; dir[i * 4 + 1] = n.getY(i) * 127; dir[i * 4 + 2] = n.getZ(i) * 127; dir[i * 4 + 3] = layer; fx[i * 3] = glow; }
  g.setAttribute('aTex', new THREE.BufferAttribute(tex, 3)); g.setAttribute('aTexN', new THREE.BufferAttribute(dir, 4)); g.setAttribute('aFx', new THREE.BufferAttribute(fx, 3));
}
/** Several things of `solid` as one, each where one says: a house of a dozen parts is one call, and can stand in a hundred places (`many`). */
export function fuse(parts: readonly THREE.Mesh[]): THREE.Mesh {
  const names = [['position', 3], ['normal', 3], ['color', 3], ['aTex', 3], ['aFx', 3]] as const, gs = parts.map((m) => { m.updateMatrix(); const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.applyMatrix4(m.matrix); return g; }), N = gs.reduce((s, g) => s + g.getAttribute('position').count, 0), out = new THREE.BufferGeometry();
  for (const [name, k] of names) { const a = new Float32Array(N * k); let at = 0; for (const g of gs) { const q = g.getAttribute(name); if (q) a.set(q.array as Float32Array, at * k); at += g.getAttribute('position').count; } out.setAttribute(name, new THREE.BufferAttribute(a, k)); }
  { const a = new Int8Array(N * 4); let at = 0; for (const g of gs) { const q = g.getAttribute('aTexN'), c = g.getAttribute('position').count; if (q) a.set(q.array as Int8Array, at * 4); at += c; } out.setAttribute('aTexN', new THREE.BufferAttribute(a, 4)); }
  out.computeBoundingSphere(); const m = new THREE.Mesh(out, twoSided()); m.castShadow = m.receiveShadow = true; return m;
}
export interface Stand { at: P3; yaw?: number; s?: number; tall?: number; tilt?: readonly [number, number]; tint?: Tint }
/** One thing in many places. */
export function many(m: THREE.Mesh, list: readonly Stand[], depth?: THREE.Material): THREE.InstancedMesh {
  const o = new THREE.InstancedMesh(m.geometry, m.material as THREE.Material, Math.max(1, list.length)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3(), c = new THREE.Color(), dyed = list.some((l) => l.tint);
  list.forEach((l, i) => { const s = l.s ?? 1; M.compose(P.set(...l.at), Q.setFromEuler(E.set(l.tilt?.[0] ?? 0, l.yaw ?? 0, l.tilt?.[1] ?? 0, 'YXZ')), S.set(s, s * (l.tall ?? 1), s)); o.setMatrixAt(i, M); if (dyed) o.setColorAt(i, l.tint ? c.copy(col(l.tint)) : c.set(1, 1, 1)); });
  o.count = list.length; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (depth) o.customDepthMaterial = depth; return o;
}
let kitStuff: THREE.Material | null = null;
const kitMaterial = (): THREE.Material => (kitStuff ??= createWorldMaterial({ key: 'concept-kit' })), props = new Map<string, THREE.BufferGeometry>();
export interface Plant extends Stand { kind: KitId; look?: number }
/** Trees, rocks, houses of the KIT by the hundred: one call for every kind and look. `far`: the simpler model. `tint` multiplies its colours. */
export function grove(list: readonly Plant[], far = false): THREE.Group {
  const by = new Map<string, Plant[]>(), g = new THREE.Group(); for (const p of list) { const k = `${p.kind}:${(p.look ?? 0) % KIT[p.kind].variants}:${far ? 1 : 0}`; by.set(k, [...(by.get(k) ?? []), p]); }
  for (const [k, l] of by) { const [kind, look, d] = k.split(':') as [KitId, string, string]; let geo = props.get(k); if (!geo) props.set(k, geo = propGeometry(KIT[kind].build(Number(look), Number(d) as 0 | 1))); g.add(many(new THREE.Mesh(geo, kitMaterial()), l, structureDepthMaterial())); }
  return g;
}
/** Tufts of grass, flowers, ferns, reeds (biomes/cover.ts). They are white where they are green: `tint` gives them their green, `bloom` the petals. */
export function tufts(kind: CoverId, bloom: string, list: readonly Stand[], far = false): THREE.InstancedMesh { const o = many(new THREE.Mesh(propGeometry(coverProp(kind, bloom, far)), leafy()), list, structureDepthMaterial()); o.castShadow = false; return o; }
let leafStuff: THREE.Material | null = null; const leafy = (): THREE.Material => { if (!leafStuff) { leafStuff = createWorldMaterial({ key: 'concept-leafy', leafy: true }); leafStuff.side = THREE.DoubleSide; } return leafStuff; };

/** Where the sun stands at an hour, seen from a stage that is turned by `yaw` degrees: x left, y up, z ahead. */
export function sunAt(t: number, yaw = 0): THREE.Vector3 { const d = hourAt(t, newHour()).light.clone(); return d.applyAxisAngle(new THREE.Vector3(0, 1, 0), (-yaw * Math.PI) / 180); }
const AIR_VERT = /* glsl */`
vWay = ( vec4( mvPosition.xyz, 0.0 ) * viewMatrix ).xyz;
{ float d = - mvPosition.z; if ( d > 300.0 ) { float z0 = ( - projectionMatrix[2][2] * 300.0 + projectionMatrix[3][2] ) / 300.0; gl_Position.z = gl_Position.w * ( z0 + ( 0.99999 - z0 ) * min( 1.0, log( d / 300.0 ) / 4.1 ) ); } }`;
const airUniforms = { uHaze: worldUniforms.uHaze, uHazeSun: worldUniforms.uHazeSun, uHazeDir: worldUniforms.uHazeDir, uTime: worldUniforms.uTime };
/** The materials of three.js in the haze of this world, and with its depth beyond 300 m (toon.ts): without that a fall half a mile away lies behind its own cliff. */
export function aired<T extends THREE.Material>(m: T, key: string, more?: (s: THREE.WebGLProgramParametersWithUniforms) => void): T {
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, airUniforms); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWay;').replace('#include <project_vertex>', `#include <project_vertex>\n${AIR_VERT}`); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWay;\n${HAZE_GLSL}`).replace('#include <fog_fragment>', '#ifdef USE_FOG\ngl_FragColor.rgb = mix( gl_FragColor.rgb, hazeColour( fogColor, vWay ), hazeOf( vWay, cameraPosition.y ) );\n#endif'); more?.(s); };
  m.customProgramCacheKey = () => `concept-${key}`; return m;
}
/** Something that shines by itself: lamps, lava, crystal, water that glows. */
export function shining(g: THREE.BufferGeometry, c: Tint, much = 1): THREE.Mesh {
  glow ??= aired(new THREE.MeshBasicMaterial({ vertexColors: true, fog: true }), 'shining'); const n = g.getAttribute('position').count, a = new Float32Array(n * 3), k = col(c); for (let i = 0; i < n; i++) { a[i * 3] = k.r * much; a[i * 3 + 1] = k.g * much; a[i * 3 + 2] = k.b * much; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return new THREE.Mesh(g, glow);
}
/** Water, ice, mist, glass: one sees through it. */
export function clear(g: THREE.BufferGeometry, c: Tint, opacity: number): THREE.Mesh { const m = new THREE.Mesh(g, aired(new THREE.MeshLambertMaterial({ color: col(c), transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: true }), 'clear')); m.renderOrder = 2; return m; }
export type P3 = readonly [number, number, number];
/** Along a line, as thick as one says at each of its points: roots, arches, necks, legs, tails, ropes, bridges. */
export function limb(points: readonly P3[], radii: readonly number[], round = 12, per = 6): THREE.BufferGeometry {
  const line = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), N = (points.length - 1) * per, f = line.computeFrenetFrames(N, false), at: number[] = [], idx: number[] = [], c = new THREE.Vector3();
  for (let i = 0; i <= N; i++) { const t = i / N; line.getPoint(t, c); const w = t * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(w)), r = radii.length < 2 ? radii[0]! : mix(radii[k]!, radii[k + 1]!, ease(w - k)); for (let j = 0; j < round; j++) { const a = (j / round) * Math.PI * 2, u = Math.cos(a) * r, v = Math.sin(a) * r, n = f.normals[i]!, b = f.binormals[i]!; at.push(c.x + n.x * u + b.x * v, c.y + n.y * u + b.y * v, c.z + n.z * u + b.z * v); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < round; j++) { const a = i * round + j, b = i * round + ((j + 1) % round); idx.push(a, b, a + round, b, b + round, a + round); }
  for (const [ring, turn] of [[0, 1], [N, -1]] as const) { const m = at.length / 3; line.getPoint(ring / N, c); at.push(c.x, c.y, c.z); for (let j = 0; j < round; j++) { const a = ring * round + j, b = ring * round + ((j + 1) % round); if (turn > 0) idx.push(m, b, a); else idx.push(m, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** An island in the air: a shelf above, a torn root below, a mountain on it if `peak`. Middle of the shelf at 0. */
export function island(r: number, seed: number, o: { peak?: number; deep?: number; grass?: Tint; rock?: Tint; rock2?: Tint; snow?: number } = {}): THREE.Mesh {
  const A = 96, K = 34, s = seed * 9.7, at: number[] = [], paints: number[] = [], idx: number[] = [], c = new THREE.Color(), G = col(o.grass ?? '#6f8a45'), R = col(o.rock ?? '#8a7f78'), D = col(o.rock2 ?? '#5d5458'), W = new THREE.Color('#e9ecef');
  const rim = (a: number): number => r * (1 + 0.24 * soft(Math.sin(a) * 1.4 + s, 3, Math.cos(a) * 1.4) + 0.12 * soft(Math.sin(a) * 4 + s, 9, Math.cos(a) * 4) + 0.04 * soft(Math.sin(a) * 13, 5 + s, Math.cos(a) * 13));
  for (const up of [true, false]) { const first = at.length / 3;
    for (let k = 0; k <= K; k++) for (let i = 0; i < A; i++) { const t = k / K, inw = up ? t : t ** 1.3, a = (i / A) * Math.PI * 2, out = 1 - inw, x = Math.sin(a) * rim(a) * out, z = Math.cos(a) * rim(a) * out, q = crest(x / (r * 0.5) + s, up ? 1 : out, z / (r * 0.5)); let y: number;
      if (up) { const d = Math.hypot(x + r * 0.16, z - r * 0.1) / r, p = (o.peak ?? 0) * Math.max(0, 1 - d * 1.35) ** 1.3 * (0.5 + 0.8 * q); y = r * 0.035 * Math.sin(Math.min(1, inw * 8) * Math.PI / 2) + r * 0.03 * soft(x / (r * 0.2), 2 + s, z / (r * 0.2)) * smooth(0, 0.15, inw) + p; c.copy(G).multiplyScalar(0.9 + 0.2 * soft(x / (r * 0.12), 4, z / (r * 0.12))).lerp(R, smooth(r * 0.12, r * 0.3, p + r * 0.05 * soft(x / (r * 0.1), 6, z / (r * 0.1)))); if (o.snow !== undefined) c.lerp(W, smooth(o.snow, o.snow + r * 0.12, y)); }
      else { const deep = (o.deep ?? 1.25) * r; y = -(0.12 * deep * smooth(0, 0.05, inw) + deep * 0.9 * inw ** 0.8 * (0.35 + 0.85 * q) * (0.75 + 0.25 * soft(x / (r * 0.3), 11 + s, z / (r * 0.3)))); c.copy(R).lerp(D, 0.2 + 0.6 * (1 - q) + 0.2 * soft(x / 20, y / 7, z / 20)).multiplyScalar(1 - 0.25 * inw); }
      at.push(x, y, z); paints.push(c.r, c.g, c.b); }
    for (let k = 0; k < K; k++) for (let i = 0; i < A; i++) { const j = (i + 1) % A, a = first + k * A + i, b = first + k * A + j; if (up) idx.push(a, b, a + A, b, b + A, a + A); else idx.push(a, a + A, b, b, a + A, b + A); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(paints, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, material()); m.castShadow = m.receiveShadow = true; return m;
}
export interface Put { kind: KitId; at: P3; yaw?: number; s?: number; look?: number; tilt?: readonly [number, number] }
/** Houses, trees, towers, ships, walls of the game (every kind of KIT), anywhere, on anything, upside down if need be: all of them in one mesh. */
export function placed(list: readonly Put[]): THREE.Mesh {
  const mb = createMeshBuilder(false), made = new Map<string, Prop>();
  for (const p of list) { const e = KIT[p.kind], v = (p.look ?? 0) % e.variants, k = `${p.kind}:${v}`; let m = made.get(k); if (!m) made.set(k, m = e.build(v, 0)); stamp(mb, m, { p: [...p.at], yaw: p.yaw ?? 0, scale: p.s ?? 1, ...(p.tilt ? { tilt: p.tilt } : {}) }); }
  const m = new THREE.Mesh(mb.build(false), createWorldMaterial({ key: 'concept-kit' })); m.castShadow = m.receiveShadow = true; return m;
}
export const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, yaw = 0, s = 1): T => { o.position.set(x, y, z); o.rotation.y = yaw; o.scale.setScalar(s); return o; };
