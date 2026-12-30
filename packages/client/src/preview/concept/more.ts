import * as THREE from 'three';
import { createWorldMaterial, structureDepthMaterial } from '../../render/materials/index.ts';
import { CARD_LAYER, surfaceId, type Surface } from '../../render/materials/surfaces.ts';
import { createMeshBuilder } from '../../render/materials/geo/index.ts';
import { stamp } from '../../render/env/kit/prop.ts';
import { KIT, type KitId } from '../../render/env/kit/structures.ts';
import { simulate, spawnUnit } from '../simulate.ts';
import { crest, dice, fbm, limb, mix, paint, smooth, soft, type P3, type Painter, type Put, type Tint } from './kit.ts';

/**
 * More tools for concept pictures (kit.ts has the first ones): rock with a surface and worn edges, cliffs, ground of one's own, cloth, statues and beasts out of rings, crowds of
 * thousands, plants by the hundred, smoke, cloud, light. Everything here keeps to the depth the world is drawn in, so that near and far cover each other as they should.
 */
const V = THREE.Vector3;
const col = (c: Tint): THREE.Color => (typeof c === 'string' ? new THREE.Color(c) : c);
export const rad = (deg: number): number => (deg * Math.PI) / 180;
export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** Depth beyond 300 m as materials/toon.ts squeezes it: whatever is not of that material has to do the same, or it stands behind the hills. */
const FAR = '{ float d_ = - mvPosition.z; if ( d_ > 300.0 ) { float z0_ = ( - projectionMatrix[2][2] * 300.0 + projectionMatrix[3][2] ) / 300.0; gl_Position.z = gl_Position.w * ( z0_ + ( 0.99999 - z0_ ) * min( 1.0, log( d_ / 300.0 ) / 4.1 ) ); } }';
export function farther<M extends THREE.Material>(m: M): M { m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n${FAR}`); }; m.customProgramCacheKey = () => `far-${m.type}`; return m; }

/** Several geometries with the same kinds of numbers in them as one. */
function mergeGeometries(list: readonly THREE.BufferGeometry[], _: false): THREE.BufferGeometry {
  const names = Object.keys(list[0]!.attributes).filter((n) => list.every((g) => g.getAttribute(n))), g = new THREE.BufferGeometry(), total = list.reduce((a, b) => a + b.getAttribute('position').count, 0), at = list.map(((n) => (b: THREE.BufferGeometry) => { const o = n; n += b.getAttribute('position').count; return o; })(0));
  for (const n of names) { const w = list[0]!.getAttribute(n).itemSize, to = new Float32Array(total * w); list.forEach((b, i) => { const a = b.getAttribute(n); if (a.array instanceof Float32Array && !(a as THREE.BufferAttribute).normalized && a.array.length === a.count * w) to.set(a.array, at[i]! * w); else for (let k = 0; k < a.count; k++) for (let e = 0; e < w; e++) to[(at[i]! + k) * w + e] = a.getComponent(k, e); }); g.setAttribute(n, new THREE.BufferAttribute(to, w)); }
  const idx = new Uint32Array(list.reduce((a, b) => a + (b.getIndex()?.count ?? b.getAttribute('position').count), 0)); let q = 0; list.forEach((b, i) => { const I = b.getIndex(); if (I) for (let k = 0; k < I.count; k++) idx[q++] = I.getX(k) + at[i]!; else for (let k = 0; k < b.getAttribute('position').count; k++) idx[q++] = k + at[i]!; }); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}
/** All that is in a group, put where it stands there and joined by what it is made of: then it can be repeated. */
export function welded(root: THREE.Object3D): THREE.Mesh[] {
  const by = new Map<string, { m: THREE.Material; g: THREE.BufferGeometry[] }>(); root.updateMatrixWorld(true); const back = root.matrixWorld.clone().invert();
  root.traverse((o) => { if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh) return; const m = o.material as THREE.Material, names = Object.keys(o.geometry.attributes).sort().join(), k = `${m.customProgramCacheKey()}|${m.side}|${names}`, g = (o.geometry as THREE.BufferGeometry).clone().applyMatrix4(back.clone().multiply(o.matrixWorld)); const had = by.get(k); if (had) had.g.push(g); else by.set(k, { m, g: [g] }); });
  return [...by.values()].map(({ m, g }) => { const r = new THREE.Mesh(mergeGeometries(g, false), m); r.geometry.computeBoundingSphere(); r.castShadow = r.receiveShadow = true; return r; });
}
/** One thing in many places: a wagon, a ship, a beast of several parts. */
export function repeated(root: THREE.Object3D | THREE.Mesh[], list: readonly Who[], o: { shadow?: boolean } = {}): THREE.Group {
  const out = new THREE.Group(), parts = Array.isArray(root) ? root : welded(root), e = new THREE.Euler(), q = new THREE.Quaternion(), M = new THREE.Matrix4();
  for (const p of parts) { const m = new THREE.InstancedMesh(p.geometry, p.material, list.length); m.castShadow = o.shadow ?? true; m.receiveShadow = true; m.frustumCulled = false; list.forEach((w, i) => { e.set(-(w.pitch ?? 0), w.yaw ?? 0, w.roll ?? 0, 'YXZ'); m.setMatrixAt(i, M.compose(new V(...w.at), q.setFromEuler(e), new V().setScalar(w.s ?? 1))); }); out.add(m); }
  return out;
}

// ── Stone and cloth ──
const stuffs = new Map<string, THREE.Material>();
/** The material of the world with a surface whose picture is as large as one says, bumps and all, and the same again finer on top of it. */
function stuff(double: boolean): THREE.Material {
  const k = `concept-more${double ? '-2' : ''}`; let m = stuffs.get(k); if (m) return m;
  m = createWorldMaterial({ key: k, fogBase: 0.15, patch: (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float aGrain;\nvarying float vGrain;\nvoid main() {\nvGrain = aGrain;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vGrain;\nvoid main() {').replace('sPos = vTex;', 'sPos = vTex * vGrain;')
      .replace('sSlope = f.slope;', '{ Surf g = surfRound( l, vTex * min( vGrain, 5.3 ) + 3.7, vTexN.xyz, 1.0 ); float near_ = vGrain > 1.6 ? 1.0 - smoothstep( 60.0, 260.0, length( vViewPosition ) ) : 0.0; diffuseColor.rgb *= mix( vec3( 1.0 ), g.tint * g.open, 0.7 * near_ ); f.slope += g.slope * 0.8 * near_; }\n  sSlope = f.slope;');
  } });
  if (double) m.side = THREE.DoubleSide; stuffs.set(k, m); return m;
}
export interface Make { /** Metres in and out along the normal, and how large the lumps are. */ bump?: readonly [number, number]; crests?: boolean; flat?: boolean; seed?: number; /** What it is made of, and how many times larger than in the game its picture is laid. */ surf?: Surface; grain?: number; /** How much darker hollows and how much paler edges are, 0..1. */ wear?: number; /** It shines by itself: how much, 0..1, and the colour goes into `out`. */ lit?: (p: THREE.Vector3, n: THREE.Vector3, out: THREE.Color) => number; double?: boolean; shadow?: boolean }
/** Any geometry as something of this world. */
export function body(g: THREE.BufferGeometry, painter: Painter, o: Make = {}): THREE.Mesh {
  let geo = g; if (!geo.getAttribute('normal')) geo.computeVertexNormals();
  const p = geo.getAttribute('position') as THREE.BufferAttribute, n = geo.getAttribute('normal') as THREE.BufferAttribute, P = new V(), N = new V(), c = new THREE.Color(), s = (o.seed ?? 0) * 17.3, count = p.count;
  if (o.bump) { const [much, size] = o.bump; for (let i = 0; i < count; i++) { P.fromBufferAttribute(p, i); N.fromBufferAttribute(n, i); P.addScaledVector(N, (o.crests ? crest(P.x / size + s, P.y / size, P.z / size) - 0.45 : fbm(P.x / size + s, P.y / size, P.z / size)) * much * 2); p.setXYZ(i, P.x, P.y, P.z); } geo.computeVertexNormals(); }
  // Hollow or edge: where the middle of its neighbours lies, seen from a corner.
  let hollow: Float32Array | null = null; const wear = o.wear ?? 0.5, idx = geo.getIndex();
  if (wear > 0 && idx) {
    const sum = new Float32Array(count * 3), many = new Uint16Array(count), I = idx.array, A = p.array as Float32Array; hollow = new Float32Array(count);
    for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = I[t + k]!, b = I[t + ((k + 1) % 3)]!; sum[a * 3]! += A[b * 3]!; sum[a * 3 + 1]! += A[b * 3 + 1]!; sum[a * 3 + 2]! += A[b * 3 + 2]!; many[a]!++; sum[b * 3]! += A[a * 3]!; sum[b * 3 + 1]! += A[a * 3 + 1]!; sum[b * 3 + 2]! += A[a * 3 + 2]!; many[b]!++; }
    const m = geo.getAttribute('normal'); for (let i = 0; i < count; i++) { const k = Math.max(1, many[i]!), x = sum[i * 3]! / k - A[i * 3]!, y = sum[i * 3 + 1]! / k - A[i * 3 + 1]!, z = sum[i * 3 + 2]! / k - A[i * 3 + 2]!, l = Math.hypot(x, y, z) + 1e-4; hollow[i] = ((x * m.getX(i) + y * m.getY(i) + z * m.getZ(i)) / l) * Math.min(1, l * 4); }
    // Twice around, so that it lies softly.
    for (let r = 0; r < 2; r++) { const h2 = new Float32Array(count), w = new Float32Array(count); for (let t = 0; t < I.length; t += 3) { const a = I[t]!, b = I[t + 1]!, d = I[t + 2]!, q = (hollow[a]! + hollow[b]! + hollow[d]!) / 3; for (const e of [a, b, d]) { h2[e]! += q; w[e]!++; } } for (let i = 0; i < count; i++) h2[i]! /= Math.max(1, w[i]!); hollow = h2; }
  }
  if (o.flat) { if (hollow && idx) { const I = idx.array, h = new Float32Array(I.length); for (let i = 0; i < I.length; i++) h[i] = hollow[I[i]!]!; hollow = h; } geo = geo.toNonIndexed(); geo.computeVertexNormals(); }
  const q = geo.getAttribute('position'), m = geo.getAttribute('normal'), C = q.count, paints = new Float32Array(C * 3), fx = new Float32Array(C * 3), tex = new Float32Array(C * 3), texN = new Float32Array(C * 4), gr = new Float32Array(C), id = surfaceId(o.surf ?? 'stone'), k = o.grain ?? 1, L = new THREE.Color();
  for (let i = 0; i < C; i++) {
    painter(P.fromBufferAttribute(q, i), N.fromBufferAttribute(m, i), c);
    if (hollow) { const h = hollow[i]!; c.multiplyScalar(h > 0 ? 1 - wear * 0.95 * clamp01(h * 1.5) : 1 + wear * 0.7 * clamp01(-h * 1.3)); }
    if (o.lit) { const much = o.lit(P, N, L); if (much > 0) { fx[i * 3] = Math.min(1, much); c.lerp(L, Math.min(1, much)); } }
    paints[i * 3] = c.r; paints[i * 3 + 1] = c.g; paints[i * 3 + 2] = c.b; tex[i * 3] = P.x / k; tex[i * 3 + 1] = P.y / k; tex[i * 3 + 2] = P.z / k; texN[i * 4] = N.x * 127; texN[i * 4 + 1] = N.y * 127; texN[i * 4 + 2] = N.z * 127; texN[i * 4 + 3] = id; gr[i] = k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(paints, 3)); geo.setAttribute('aFx', new THREE.BufferAttribute(fx, 3)); geo.setAttribute('aTex', new THREE.BufferAttribute(tex, 3)); geo.setAttribute('aTexN', new THREE.BufferAttribute(texN, 4)); geo.setAttribute('aGrain', new THREE.BufferAttribute(gr, 1)); geo.deleteAttribute('uv'); geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, stuff(!!o.double)); mesh.castShadow = o.shadow ?? true; mesh.receiveShadow = true; return mesh;
}
/** Bands of rock, one over the other, not quite level, with stains running down. */
export function strata(bands: readonly Tint[], thick: number, o: { wob?: number; size?: number; top?: Tint; from?: number; dark?: number; stain?: number; tilt?: readonly [number, number] } = {}): Painter {
  const B = bands.map(col), T = o.top ? col(o.top) : null, size = o.size ?? thick * 8, wob = o.wob ?? thick * 0.8, tilt = o.tilt ?? [0, 0];
  const pick = (k: number): THREE.Color => { let h = Math.imul(k ^ 0x5bd1e995, 0x9e3779b1); h ^= h >>> 13; return B[(h >>> 0) % B.length]!; };
  return (p, n, out) => {
    const y = (p.y + p.x * tilt[0]! + p.z * tilt[1]! + wob * 2 * fbm(p.x / size, p.y / size, p.z / size, 3)) / thick, k = Math.floor(y), f = y - k;
    out.copy(pick(k)).lerp(pick(k + 1), smooth(0.72, 1, f)); const fine = soft(p.x / size, (p.y / thick) * 5.3, p.z / size); out.multiplyScalar(1 + 0.12 * fine);
    out.multiplyScalar(1 - (o.stain ?? 0.22) * smooth(0.05, 0.5, fbm(p.x / (thick * 0.7), p.y / (thick * 9), p.z / (thick * 0.7), 3)));
    if (T) out.lerp(T, smooth(o.from ?? 0.6, (o.from ?? 0.6) + 0.22, n.y + 0.22 * soft(p.x / (thick * 0.9), p.y / thick, p.z / (thick * 0.9))));
    out.multiplyScalar(1 - (o.dark ?? 0.3) * smooth(0.1, -0.9, n.y));
  };
}

// ── Forms ──
const spline = (p: readonly P3[], closed = false): THREE.CatmullRomCurve3 => new THREE.CatmullRomCurve3(p.map((q) => new V(...q)), closed, 'centripetal');
export type P2 = readonly [number, number];
export interface Cliff { /** Height at a share of the way (0..1). */ high: (t: number) => number; /** Where its foot is. */ foot?: (x: number, z: number) => number; /** How far its foot stands out, share of the height. */ flare?: number; /** Metres its face goes in and out, and how wide those forms are. */ rough?: number; wide?: number; /** Ledges: how high each is, how deep. */ ledge?: readonly [number, number]; /** Metres of land on top of it, and how that lies. */ cap?: number; top?: (x: number, z: number) => number; per?: number; rows?: number; capRows?: number; closed?: boolean; seed?: number; ragged?: number; /** Leaning over: metres outwards at the top. */ over?: number }
/** A cliff along a line; the air is to the RIGHT of it (closed: outside, if the line runs counter-clockwise seen from above with +x left). Its land on top goes to the left. */
export function cliff(path: readonly P2[], o: Cliff): THREE.BufferGeometry {
  const line = spline(path.map(([x, z]) => [x, 0, z] as P3), o.closed), L = line.getLength(), per = o.per ?? 5, N = Math.max(8, Math.round(L / per)), M = o.rows ?? 40, cap = o.cap ?? 0, K = cap > 0 || o.closed ? (o.capRows ?? 10) : 0, W = N + 1, at = new Float32Array(W * (M + 1 + K) * 3), s = (o.seed ?? 1) * 13.7, wide = o.wide ?? 40, rough = o.rough ?? 10, p = new V(), t = new V(), mid = new V(), idx: number[] = [];
  if (o.closed) { for (let i = 0; i < 64; i++) mid.add(line.getPointAt(i / 64, p)); mid.multiplyScalar(1 / 64); }
  for (let i = 0; i <= N; i++) {
    const a = o.closed ? (i % N) / N : i / N; line.getPointAt(a, p); line.getTangentAt(a, t); const ox = -t.z, oz = t.x, H = o.high(a) * (1 + (o.ragged ?? 0.08) * 2 * fbm(p.x / (wide * 0.8) + s, 5, p.z / (wide * 0.8))), y0 = o.foot ? o.foot(p.x, p.z) : 0; let rx = 0, ry = 0, rz = 0;
    for (let j = 0; j <= M; j++) {
      const v = j / M, y = y0 + v * H, big = crest(p.x / (wide * 2.6) + s, y / (wide * 9), p.z / (wide * 2.6)) - 0.5, mids = crest(p.x / wide + s * 2, y / (wide * 3.5), p.z / wide) - 0.5, small = fbm(p.x / (wide * 0.22) + s, y / (wide * 0.3), p.z / (wide * 0.22), 3);
      let d = (o.flare ?? 0.18) * H * (1 - v) ** 1.6 + rough * (1.5 * big + 0.9 * mids + 0.35 * small) + (o.over ?? 0) * v ** 2;
      if (o.ledge) { const [lh, ld] = o.ledge, q = (y + lh * 0.7 * soft(p.x / (wide * 1.7), 3, p.z / (wide * 1.7))) / lh, k = Math.floor(q), f = q - k; d += ld * (1 - smooth(0.78, 1, f)) * (0.4 + 0.6 * Math.abs(soft(k * 3.7 + s, p.x / wide, p.z / wide))) - ld * 0.35 * smooth(0.0, 0.14, 0.14 - f); }
      if (j === M) d -= rough * 0.12;
      rx = p.x + ox * d; rz = p.z + oz * d; ry = y; const q = (i + j * W) * 3; at[q] = rx; at[q + 1] = ry; at[q + 2] = rz;
    }
    for (let k = 1; k <= K; k++) { const f = (k / K) ** 1.4, x = o.closed ? mix(rx, mid.x, f) : rx - ox * cap * f, z = o.closed ? mix(rz, mid.z, f) : rz - oz * cap * f, q = (i + (M + k) * W) * 3; at[q] = x; at[q + 1] = ry + (o.top ? o.top(x, z) * smooth(0, 0.25, f) : 0) + rough * 0.16 * fbm(x / (wide * 0.5), 2, z / (wide * 0.5)) * smooth(0, 0.1, f); at[q + 2] = z; }
  }
  for (let j = 0; j < M + K; j++) for (let i = 0; i < N; i++) { const a = i + j * W, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** A ring of points, for a closed cliff: a mesa, a pillar, a stack in the sea. Runs the way `cliff` wants it. */
export function ringOf(x: number, z: number, r: number, seed = 1, wild = 0.25, long = 1, turn = 0): P2[] { const n = 14; return Array.from({ length: n }, (_, i) => { const a = (-i / n) * Math.PI * 2, q = r * (1 + wild * 1.6 * soft(Math.sin(a) * 1.3 + seed * 7.1, seed, Math.cos(a) * 1.3)), u = Math.sin(a) * q * long, w = Math.cos(a) * q; return [x + u * Math.cos(turn) + w * Math.sin(turn), z - u * Math.sin(turn) + w * Math.cos(turn)] as P2; }); }
/** Ground, seas of sand, snow: fine where the eye stands and coarse far out. A fan from (x, z), `yaw` ahead. */
export function field(o: { x: number; z: number; yaw?: number; half?: number; near?: number; far: number; rings?: number; spokes?: number; h: (x: number, z: number) => number }): THREE.BufferGeometry {
  const R = o.rings ?? 220, S = o.spokes ?? 220, n0 = o.near ?? 1, half = rad(o.half ?? 60), yaw = rad(o.yaw ?? 0), W = S + 1, at = new Float32Array(W * (R + 1) * 3), idx: number[] = [];
  for (let r = 0; r <= R; r++) { const d = n0 * (o.far / n0) ** (r / R); for (let i = 0; i <= S; i++) { const a = yaw - half + (2 * half * i) / S, x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d, q = (i + r * W) * 3; at[q] = x; at[q + 1] = o.h(x, z); at[q + 2] = z; } }
  for (let r = 0; r < R; r++) for (let i = 0; i < S; i++) { const a = i + r * W; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export interface Ring { /** Its middle, and its two half axes; `pow` 2 is round, more is squarer. */ c: P3; u: P3; v: P3; pow?: number }
/** A skin over rings: hulls, robes, statues, beasts. */
export function loft(rings: readonly Ring[], round = 24, per = 6, open = false): THREE.BufferGeometry {
  const C = spline(rings.map((r) => r.c)), n = rings.length, N = (n - 1) * per, at: number[] = [], idx: number[] = [], c = new V(), cr = (a: number, b: number, d: number, e: number, t: number): number => 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t ** 3), g3 = (k: 'u' | 'v', i: number, t: number): V3 => { const q = (j: number): P3 => rings[Math.min(n - 1, Math.max(0, j))]![k]; return [0, 1, 2].map((e) => cr(q(i - 1)[e]!, q(i)[e]!, q(i + 1)[e]!, q(i + 2)[e]!, t)) as V3; };
  type V3 = [number, number, number];
  for (let k = 0; k <= N; k++) { const w = k / per, i = Math.min(n - 2, Math.floor(w)), t = w - i; C.getPoint(k / N, c); const u = g3('u', i, t), v = g3('v', i, t), e = 2 / mix(rings[i]!.pow ?? 2, rings[i + 1]!.pow ?? 2, t); for (let j = 0; j < round; j++) { const a = (j / round) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), p = Math.sign(x) * Math.abs(x) ** e, q = Math.sign(y) * Math.abs(y) ** e; at.push(c.x + u[0] * p + v[0] * q, c.y + u[1] * p + v[1] * q, c.z + u[2] * p + v[2] * q); } }
  const a = rings[0]!, b = rings[1]!, turn = new V(...a.u).cross(new V(...a.v)).dot(new V(...b.c).sub(new V(...a.c))) < 0;
  const tri = (x: number, y: number, z: number): void => { if (turn) idx.push(x, z, y); else idx.push(x, y, z); };
  for (let k = 0; k < N; k++) for (let j = 0; j < round; j++) { const p = k * round + j, q = k * round + ((j + 1) % round); tri(p, q, p + round); tri(q, q + round, p + round); }
  if (!open) for (const [ring, up] of [[0, false], [N, true]] as const) { const m = at.length / 3; C.getPoint(ring / N, c); at.push(c.x, c.y, c.z); for (let j = 0; j < round; j++) { const p = ring * round + j, q = ring * round + ((j + 1) % round); if (up) tri(p, q, m); else tri(q, p, m); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** A round post out of rings lying level: [height, half width, half depth, squareness?, x?, z?]. */
export const turned = (rows: readonly (readonly [y: number, rx: number, rz: number, pow?: number, x?: number, z?: number])[], round = 24, per = 5): THREE.BufferGeometry => loft(rows.map(([y, rx, rz, pow, x, z]) => ({ c: [x ?? 0, y, z ?? 0], u: [rx, 0, 0], v: [0, 0, rz], pow: pow ?? 2 })), round, per);
export const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0, n = 1): THREE.BufferGeometry => { const g = new THREE.BoxGeometry(w, h, d, Math.ceil(w / n), Math.ceil(h / n), Math.ceil(d / n)); g.translate(x, y, z); return g; };
export const ball = (r: number, x: number, y: number, z: number, sy = 1, n = 12): THREE.BufferGeometry => { const g = new THREE.SphereGeometry(r, n * 2, n); g.scale(1, sy, 1); g.translate(x, y, z); return g; };
/** A round bar along a few points. */
export const limb2 = (points: readonly P3[], r: number | readonly number[], round = 8, per = 5): THREE.BufferGeometry => limb(points, typeof r === 'number' ? [r, r] : r, round, per);
/** Several forms as one. */
export function joined(list: readonly THREE.BufferGeometry[]): THREE.BufferGeometry { const all = list.map((g) => { const q = g.getIndex() ? g : g.clone().setIndex([...Array(g.getAttribute('position').count).keys()]); const r = new THREE.BufferGeometry(); if (!q.getAttribute('normal')) q.computeVertexNormals(); r.setAttribute('position', q.getAttribute('position')); r.setAttribute('normal', q.getAttribute('normal')); r.setIndex(q.getIndex()); return r; }); return mergeGeometries(all, false)!; }
export const moved = (g: THREE.BufferGeometry, x: number, y: number, z: number, yaw = 0, s = 1, tilt = 0, roll = 0): THREE.BufferGeometry => g.applyMatrix4(new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, yaw, roll, 'YXZ')), new V(s, s, s)));
/** Cloth between four corners (top left, top right, bottom left, bottom right), blown out by `belly`. The painter is told how far across and down (x, y of `p`). */
export function cloth(c: readonly [P3, P3, P3, P3], belly: P3, paintAt: (u: number, v: number, out: THREE.Color) => void, o: { n?: number; wave?: number; seed?: number; lit?: number } = {}): THREE.Mesh {
  const n = o.n ?? 12, at: number[] = [], idx: number[] = [], uv: number[] = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / n, b = Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 1.0)) , w = (o.wave ?? 0) * Math.sin(u * 9 + v * 4 + (o.seed ?? 0)) * v; for (let k = 0; k < 3; k++) at.push(mix(mix(c[0]![k]!, c[1]![k]!, u), mix(c[2]![k]!, c[3]![k]!, u), v) + belly[k]! * b + (k === 1 ? w * 0.3 : w)); uv.push(u, v); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = i + j * (n + 1); idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx); g.computeVertexNormals(); let k = 0;
  const size = Math.max(1, Math.hypot(c[1]![0] - c[0]![0], c[1]![1] - c[0]![1], c[1]![2] - c[0]![2]) / 9);
  return body(g, (_p, _n, out) => { paintAt(uv[k * 2]!, uv[k * 2 + 1]!, out); k++; }, { surf: 'cloth', wear: 0.25, double: true, grain: size, ...(o.lit ? { lit: (_p: THREE.Vector3, _n: THREE.Vector3, out: THREE.Color) => { paintAt(uv[(k - 1) * 2]!, uv[(k - 1) * 2 + 1]!, out); return o.lit!; } } : {}) });
}
/** Ropes and chains, all in one: from, to, how far it hangs through, how thick. */
export function ropes(list: readonly (readonly [a: P3, b: P3, sag: number, r: number])[], c: Tint = '#5a4a38', o: Make = {}): THREE.Mesh {
  const at: number[] = [], idx: number[] = [], S = 12, Q = 5, a = new V(), b = new V(), d = new V(), u = new V(), v = new V(), p = new V();
  for (const [A, B, sag, r] of list) { a.set(...A); b.set(...B); d.subVectors(b, a).normalize(); u.crossVectors(d, Math.abs(d.y) > 0.9 ? new V(1, 0, 0) : new V(0, 1, 0)).normalize(); v.crossVectors(d, u); const base = at.length / 3; for (let i = 0; i <= S; i++) { const t = i / S; p.lerpVectors(a, b, t); p.y -= sag * 4 * t * (1 - t); for (let j = 0; j < Q; j++) { const w = (j / Q) * Math.PI * 2; at.push(p.x + (u.x * Math.cos(w) + v.x * Math.sin(w)) * r, p.y + (u.y * Math.cos(w) + v.y * Math.sin(w)) * r, p.z + (u.z * Math.cos(w) + v.z * Math.sin(w)) * r); } } for (let i = 0; i < S; i++) for (let j = 0; j < Q; j++) { const e = base + i * Q + j, f = base + i * Q + ((j + 1) % Q); idx.push(e, f, e + Q, f, f + Q, e + Q); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx); g.computeVertexNormals(); const k = col(c); return body(g, (_p, _n, out) => out.copy(k), { surf: 'timber', wear: 0, ...o });
}

// ── Many of one kind ──
const E = new THREE.Euler(), Q4 = new THREE.Quaternion(), M4 = new THREE.Matrix4();
const kitStuff = (): THREE.Material => { let m = stuffs.get('kit'); if (!m) stuffs.set('kit', m = createWorldMaterial({ key: 'concept-many' })); return m; };
const forms = new Map<string, THREE.BufferGeometry>();
/** Things of the game by the hundred: one draw for each kind, and leaves throw the shadow of leaves. `dye`: another colour for leaves (or for everything with `all`), as light and dark as they were. */
export function strewn(list: readonly Put[], o: { dye?: readonly Tint[]; all?: boolean; lightest?: number; far?: 0 | 1; shadow?: boolean } = {}): THREE.Group {
  const by = new Map<string, Put[]>(), out = new THREE.Group();
  for (const p of list) { const e = KIT[p.kind], dyes = o.dye?.length ?? 1, i = by.size, v = (p.look ?? 0) % e.variants, k = `${p.kind}:${v}:${o.dye ? Math.abs(Math.floor((p.at[0] * 7.13 + p.at[2] * 3.77 + i) * 1.7)) % dyes : 0}`; const l = by.get(k); if (l) l.push(p); else by.set(k, [p]); }
  for (const [k, puts] of by) {
    const [kind, v, d] = k.split(':') as [KitId, string, string], key = `${k}:${o.dye ? o.dye.map((c) => col(c).getHexString()).join() : ''}:${o.far ?? 0}:${o.all ?? ''}`; let g = forms.get(key);
    if (!g) {
      const mb = createMeshBuilder(false); stamp(mb, KIT[kind].build(Number(v), o.far ?? 0), { p: [0, 0, 0] }); g = mb.build(false); forms.set(key, g);
      if (o.dye) { const t = g.getAttribute('aTexN'), c = g.getAttribute('color') as THREE.BufferAttribute, to = col(o.dye[Number(d)]!), leaf = (i: number): boolean => !!o.all || t.getW(i) > CARD_LAYER - 0.5, lum = (i: number): number => 0.3 * c.getX(i) + 0.56 * c.getY(i) + 0.14 * c.getZ(i); let sum = 0, n = 0; for (let i = 0; i < c.count; i++) if (leaf(i)) { sum += lum(i); n++; } const mean = sum / Math.max(1, n) || 1; for (let i = 0; i < c.count; i++) if (leaf(i)) { const q = Math.min(o.lightest ?? 1.9, lum(i) / mean); c.setXYZ(i, to.r * q, to.g * q, to.b * q); } }
    }
    const m = new THREE.InstancedMesh(g, kitStuff(), puts.length); m.castShadow = o.shadow ?? true; m.receiveShadow = true; m.customDepthMaterial = structureDepthMaterial(); m.frustumCulled = false;
    puts.forEach((p, i) => { E.set(p.tilt?.[0] ?? 0, p.yaw ?? 0, p.tilt?.[1] ?? 0, 'YXZ'); m.setMatrixAt(i, M4.compose(new V(...p.at), Q4.setFromEuler(E), new V().setScalar(p.s ?? 1))); }); out.add(m);
  }
  return out;
}
const baked = new Map<string, THREE.BufferGeometry>();
/** Somebody, frozen in the middle of what he does, as plain geometry: then there can be a thousand of him. */
export function frozen(unit: string, anim = 'idle', t = 0.3): THREE.BufferGeometry {
  const key = `${unit}|${anim}|${t}`, had = baked.get(key); if (had) return had;
  const u = spawnUnit(unit, 7); simulate(u, unit, anim, t); u.object.position.set(0, 0, 0); u.object.rotation.set(0, 0, 0); u.object.updateMatrixWorld(true);
  const parts: THREE.BufferGeometry[] = [];
  u.object.traverse((o) => {
    if (!(o instanceof THREE.SkinnedMesh) || !o.visible || /outline|ink/i.test((o.material as THREE.Material).name) || (o.material as THREE.Material).side === THREE.BackSide) return;
    const g = o.geometry as THREE.BufferGeometry, p = g.getAttribute('position'), n = g.getAttribute('normal'), c = g.getAttribute('color'), f = g.getAttribute('aFx'), si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), B = o.skeleton.boneMatrices as Float32Array, C = p.count, P = new Float32Array(C * 3), N = new Float32Array(C * 3), K = new Float32Array(C * 3), F = new Float32Array(C * 3), W = o.matrixWorld, nm = new THREE.Matrix3().getNormalMatrix(W), a = new V(), b = new V();
    for (let i = 0; i < C; i++) {
      let x = 0, y = 0, z = 0, nx = 0, ny = 0, nz = 0; const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), qx = n ? n.getX(i) : 0, qy = n ? n.getY(i) : 1, qz = n ? n.getZ(i) : 0;
      for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w <= 0) continue; const e = si.getComponent(i, k) * 16; x += w * (B[e]! * px + B[e + 4]! * py + B[e + 8]! * pz + B[e + 12]!); y += w * (B[e + 1]! * px + B[e + 5]! * py + B[e + 9]! * pz + B[e + 13]!); z += w * (B[e + 2]! * px + B[e + 6]! * py + B[e + 10]! * pz + B[e + 14]!); nx += w * (B[e]! * qx + B[e + 4]! * qy + B[e + 8]! * qz); ny += w * (B[e + 1]! * qx + B[e + 5]! * qy + B[e + 9]! * qz); nz += w * (B[e + 2]! * qx + B[e + 6]! * qy + B[e + 10]! * qz); }
      a.set(x, y, z).applyMatrix4(W); b.set(nx, ny, nz).applyMatrix3(nm).normalize(); P.set([a.x, a.y, a.z], i * 3); N.set([b.x, b.y, b.z], i * 3); const glow = f ? f.getX(i) : 0; K.set([c ? c.getX(i) : 0.5, c ? c.getY(i) : 0.5, c ? c.getZ(i) : 0.5], i * 3); F[i * 3] = Math.min(1, glow);
    }
    const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('color', new THREE.BufferAttribute(K, 3)); r.setAttribute('aFx', new THREE.BufferAttribute(F, 3)); r.setIndex(g.getIndex() ? g.getIndex()!.clone() : [...Array(C).keys()]); const Z = g.drawRange; if (Z.count !== Infinity && r.getIndex()) r.setIndex([...(r.getIndex()!.array as Uint32Array).slice(Z.start, Z.start + Z.count)]); parts.push(r);
  });
  const g = parts.length === 1 ? parts[0]! : mergeGeometries(parts, false)!; if (!parts.length) throw new Error(`nobody to be seen: ${unit}`); g.computeBoundingSphere(); baked.set(key, g); u.dispose?.(); return g;
}
const folk = (): THREE.Material => { let m = stuffs.get('folk'); if (!m) stuffs.set('folk', m = createWorldMaterial({ key: 'concept-folk', surfaced: false, pall: false })); return m; };
export interface Who { at: P3; yaw?: number; s?: number; /** Nose up, leaning to a side. */ pitch?: number; roll?: number }
/** Hundreds of one kind, some doing this and some that. `tint` lies over their own colours. */
export function crowd(unit: string, anims: readonly (string | readonly [string, number])[], list: readonly Who[], o: { tint?: Tint; shadow?: boolean } = {}): THREE.Group {
  const out = new THREE.Group(), n = anims.length;
  anims.forEach((a, k) => { const mine = list.filter((_, i) => i % n === k); if (!mine.length) return; const m = new THREE.InstancedMesh(typeof a === 'string' ? frozen(unit, a) : frozen(unit, a[0], a[1]), folk(), mine.length); m.castShadow = o.shadow ?? true; m.receiveShadow = true; m.frustumCulled = false; mine.forEach((w, i) => { E.set(-(w.pitch ?? 0), w.yaw ?? 0, w.roll ?? 0, 'YXZ'); m.setMatrixAt(i, M4.compose(new V(...w.at), Q4.setFromEuler(E), new V().setScalar(w.s ?? 1))); if (o.tint) m.setColorAt(i, col(o.tint)); }); out.add(m); });
  return out;
}
export const one = (unit: string, anim: string, w: Who, t = 0.3): THREE.Group => crowd(unit, [[anim, t]], [w]);

// ── Air, smoke, light ──
export interface Puff { at: P3; w: number; h?: number; o?: number; c?: Tint }
const quads = (list: readonly Puff[], c: Tint): THREE.InstancedBufferGeometry => {
  const g = new THREE.InstancedBufferGeometry(), n = list.length, at = new Float32Array(n * 3), size = new Float32Array(n * 4), tint = new Float32Array(n * 3), k = new THREE.Color(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
  list.forEach((p, i) => { at.set(p.at, i * 3); size.set([p.w, p.h ?? p.w, p.o ?? 1, (i * 0.61803) % 1], i * 4); k.copy(col(p.c ?? c)).convertLinearToSRGB(); tint.set([k.r, k.g, k.b], i * 3); });
  g.setAttribute('iAt', new THREE.InstancedBufferAttribute(at, 3)); g.setAttribute('iSize', new THREE.InstancedBufferAttribute(size, 4)); g.setAttribute('iTint', new THREE.InstancedBufferAttribute(tint, 3)); g.instanceCount = n; return g;
};
const QUAD = `attribute vec3 iAt, iTint; attribute vec4 iSize; varying vec2 vAt; varying vec4 vMore; varying vec3 vTint_; varying float vFar_;
void main() { vAt = position.xy; vMore = iSize; vTint_ = iTint; vec4 mvPosition = modelViewMatrix * vec4( iAt, 1.0 ); vFar_ = length( mvPosition.xyz ); float s = length( modelMatrix[0].xyz ); mvPosition.xy += position.xy * iSize.xy * s; mvPosition.z += PULL * iSize.x * s; gl_Position = projectionMatrix * mvPosition; ${FAR} }`;
const NOISE = `float h_( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float n_( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h_( i ), h_( i + vec2( 1, 0 ) ), f.x ), mix( h_( i + vec2( 0, 1 ) ), h_( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float f_( vec2 p ) { return n_( p ) * 0.5 + n_( p * 2.1 + 3.1 ) * 0.27 + n_( p * 4.4 - 7.0 ) * 0.15 + n_( p * 9.1 + 1.7 ) * 0.08; }`;
/** Lamps and fires seen from afar: a soft round shine, added to what is behind it. */
/** `through`: nothing hides them, and no floor cuts them off. */
export function halos(list: readonly Puff[], c: Tint, much = 1, through = false): THREE.Mesh {
  const m = new THREE.Mesh(quads(list, c), new THREE.ShaderMaterial({ vertexShader: QUAD.replace('PULL', '0.6'), fragmentShader: `varying vec2 vAt; varying vec4 vMore; varying vec3 vTint_; varying float vFar_; void main() { float r = length( vAt ); if ( r > 1.0 ) discard; float a = pow( 1.0 - r, 2.6 ) + 0.9 * pow( max( 0.0, 1.0 - r * 5.0 ), 1.5 ); gl_FragColor = vec4( vTint_ * a * vMore.z * ${much.toFixed(3)}, 1.0 ); }`, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthWrite: false, depthTest: !through, transparent: true }));
  m.frustumCulled = false; m.renderOrder = 30; return m;
}
/** Smoke, dust, mist, cloud, spray: round soft heaps, light where the sun (a direction in the picture: right, up, towards one) reaches them. `soft` 0..1: how much they lose themselves at the rim. */
export function puffs(list: readonly Puff[], light: Tint, shade: Tint, o: { sun?: P3; soft?: number; crumbs?: number; seed?: number } = {}): THREE.Mesh {
  const L = col(light).clone().convertLinearToSRGB(), S = col(shade).clone().convertLinearToSRGB(), sun = new V(...(o.sun ?? [0.5, 0.7, 0.3])).normalize(), hex = (k: THREE.Color): string => `vec3( ${k.r.toFixed(4)}, ${k.g.toFixed(4)}, ${k.b.toFixed(4)} )`;
  const m = new THREE.Mesh(quads(list, '#ffffff'), new THREE.ShaderMaterial({ vertexShader: QUAD.replace('PULL', '0.0'), fragmentShader: `varying vec2 vAt; varying vec4 vMore; varying vec3 vTint_; varying float vFar_; ${NOISE}
void main() { float r = length( vAt ); if ( r > 1.0 ) discard; vec2 q = vAt * 1.6 + vMore.w * 91.7 + ${(o.seed ?? 0).toFixed(1)}; float k = f_( q ), k2 = f_( q * 2.3 + 11.0 ); float d = 1.0 - r + ( k - 0.5 ) * ${(o.crumbs ?? 0.9).toFixed(2)} + ( k2 - 0.5 ) * 0.25; float a = smoothstep( 0.02, ${(0.12 + 0.9 * (o.soft ?? 0.7)).toFixed(2)}, d ) * smoothstep( 1.0, 0.8, r );
vec3 n = normalize( vec3( vAt + ( vec2( k, k2 ) - 0.5 ) * 1.3, sqrt( max( 0.05, 1.0 - r * r ) ) ) ); float l = clamp( dot( n, vec3( ${sun.x.toFixed(3)}, ${sun.y.toFixed(3)}, ${sun.z.toFixed(3)} ) ) * 0.62 + 0.42 + ( k - 0.5 ) * 0.5, 0.0, 1.0 );
gl_FragColor = vec4( mix( ${hex(S)}, ${hex(L)}, l ) * vTint_, a * vMore.z ); }`, transparent: true, depthWrite: false }));
  m.frustumCulled = false; m.renderOrder = 20; m.userData.sort = list.length > 1; return m;
}
/** Those far off first. Called by the stage when the camera stands. */
export function sorted(root: THREE.Object3D, camera: THREE.Camera): void {
  root.traverse((m) => { if (!m.userData.sort || !(m instanceof THREE.Mesh)) return; const g = m.geometry as THREE.InstancedBufferGeometry, at = g.getAttribute('iAt') as THREE.InstancedBufferAttribute, n = at.count, p = new V(), d = Array.from({ length: n }, (_, i) => { p.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld); return [p.distanceTo(camera.position), i] as const; }).sort((a, b) => b[0] - a[0]);
    for (const k of ['iAt', 'iSize', 'iTint']) { const a = g.getAttribute(k) as THREE.InstancedBufferAttribute, w = a.itemSize, old = Float32Array.from(a.array as Float32Array); d.forEach(([, i], j) => { for (let e = 0; e < w; e++) a.array[j * w + e] = old[i * w + e]!; }); a.needsUpdate = true; } });
}
/** Beams of light: each from a point along a line, wider at its end. Added to what is behind it. */
export function beams(list: readonly (readonly [from: P3, to: P3, r0: number, r1: number, much: number])[], c: Tint): THREE.Mesh {
  const at: number[] = [], k: number[] = [], idx: number[] = [], a = new V(), b = new V(), d = new V(), u = new V(), w = new V(), S = 10, A = 6;
  // Leaves of light round an axis: from any side one looks through several.
  for (const [f, t, r0, r1, much] of list) { a.set(...f); b.set(...t); d.subVectors(b, a).normalize(); u.crossVectors(d, Math.abs(d.y) > 0.95 ? new V(1, 0, 0) : new V(0, 1, 0)).normalize(); w.crossVectors(d, u); for (let q = 0; q < A; q++) { const g = (q / A) * Math.PI, x = Math.cos(g), y = Math.sin(g), base = at.length / 3; for (let i = 0; i <= S; i++) { const e = i / S, r = mix(r0, r1, e); for (const s of [-1, 0, 1]) { at.push(mix(a.x, b.x, e) + (u.x * x + w.x * y) * r * s, mix(a.y, b.y, e) + (u.y * x + w.y * y) * r * s, mix(a.z, b.z, e) + (u.z * x + w.z * y) * r * s); k.push(s === 0 ? (much / A) * 2 * Math.min(1, e * 6) * (1 - e) ** 0.8 : 0); } } for (let i = 0; i < S; i++) for (const s of [0, 1]) { const e = base + i * 3 + s; idx.push(e, e + 1, e + 3, e + 1, e + 4, e + 3); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('aMuch', new THREE.Float32BufferAttribute(k, 1)); g.setIndex(idx); const q = col(c).clone().convertLinearToSRGB();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: `attribute float aMuch; varying float vMuch; void main() { vMuch = aMuch; vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * mvPosition; ${FAR} }`, fragmentShader: `varying float vMuch; void main() { gl_FragColor = vec4( vec3( ${q.r.toFixed(3)}, ${q.g.toFixed(3)}, ${q.b.toFixed(3)} ) * vMuch, 1.0 ); }`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthWrite: false, side: THREE.DoubleSide, transparent: true })); m.frustumCulled = false; m.renderOrder = 25; return m;
}
/** Falling water: a band down a line of points, white where it breaks. */
export function falling(points: readonly P3[], wide: readonly number[], o: { c?: Tint; seed?: number; o?: number; side?: P3 } = {}): THREE.Mesh {
  const line = spline(points), N = points.length * 14, S = 10, at: number[] = [], uv: number[] = [], idx: number[] = [], p = new V(), L = line.getLength(), side = new V(...(o.side ?? [1, 0, 0])).normalize();
  for (let i = 0; i <= N; i++) { const t = i / N; line.getPoint(t, p); const w = t * (wide.length - 1), k = Math.min(wide.length - 2, Math.floor(w)), r = mix(wide[k]!, wide[k + 1]!, w - k); for (let j = 0; j <= S; j++) { const u = (j / S) * 2 - 1, bow = (1 - u * u) * r * 0.35; at.push(p.x + side.x * u * r + side.z * bow, p.y, p.z + side.z * u * r - side.x * bow); uv.push(u * r, t * L); uv.push; } }
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j; idx.push(a, a + 1, a + S + 1, a + 1, a + S + 2, a + S + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const c = col(o.c ?? '#dfeaf0').clone().convertLinearToSRGB(), W = Math.max(...wide);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: `varying vec2 vUv_; void main() { vUv_ = uv; vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * mvPosition; ${FAR} }`, fragmentShader: `varying vec2 vUv_; ${NOISE} void main() { vec2 q = vec2( vUv_.x * ${(9 / W).toFixed(4)} + ${(o.seed ?? 0).toFixed(1)}, vUv_.y * ${(1.1 / W).toFixed(4)} - 3.0 ); float s = f_( q ) , e = 1.0 - abs( vUv_.x ) / ${W.toFixed(2)}, end = smoothstep( 0.0, ${(L * 0.35).toFixed(1)}, ${L.toFixed(1)} - vUv_.y ); float a = smoothstep( 0.18, 0.62, s + e * 0.35 - 0.12 ) * mix( 0.25, 1.0, end ); gl_FragColor = vec4( vec3( ${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)} ) * ( 0.80 + 0.34 * s ), a * ${(o.o ?? 0.9).toFixed(2)} ); }`, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 15; m.frustumCulled = false; return m;
}
export const lamp = (c: Tint, much: number, reach: number, x: number, y: number, z: number): THREE.PointLight => { const l = new THREE.PointLight(col(c), much, reach, 1.4); l.position.set(x, y, z); return l; };
/** Only seen in this shot (or these). */
export const inShot = <T extends THREE.Object3D>(o: T, ...shots: string[]): T => { o.userData.shots = shots; return o; };
export { dice, fbm, crest, soft, smooth, mix };
/** Small things that shine by themselves, joined with whatever they sit on when that is repeated (welded). Boxes: middle, size, colour. */
export function panes(list: readonly (readonly [x: number, y: number, z: number, w: number, h: number, d: number, c: Tint])[]): THREE.Mesh {
  const at: number[] = [], k: number[] = [], idx: number[] = [], b = new THREE.BoxGeometry(1, 1, 1).getAttribute('position'), I = new THREE.BoxGeometry(1, 1, 1).getIndex()!, c = new THREE.Color();
  for (const [x, y, z, w, h, d, tint] of list) { const o = at.length / 3; c.copy(col(tint)); for (let i = 0; i < b.count; i++) { at.push(x + b.getX(i) * w, y + b.getY(i) * h, z + b.getZ(i) * d); k.push(c.r, c.g, c.b); } for (let i = 0; i < I.count; i++) idx.push(I.getX(i) + o); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); g.setIndex(idx);
  let m = stuffs.get('panes'); if (!m) stuffs.set('panes', m = farther(new THREE.MeshBasicMaterial({ vertexColors: true, fog: true }))); return new THREE.Mesh(g, m);
}
export interface House { floors: number; r: number; high: number; /** 4 square, 8 round enough. */ sides?: number; wall: Painter; roof: Painter; pane?: Tint; /** Share of the windows with somebody at home. */ lit?: number; seed?: number; eave?: number; taper?: number; roofHigh?: number; finial?: Tint; surf?: Surface; roofSurf?: Surface; /** A roof over every so many floors. */ tiers?: number; dark?: Tint }
/** A tower or a house in storeys, with roofs like tents one over the other: small in cost, so there can be a town of them. */
export function storeys(o: House): THREE.Group {
  const g = new THREE.Group(), n = o.sides ?? 4, r = dice(o.seed ?? 1), walls: THREE.BufferGeometry[] = [], roofs: THREE.BufferGeometry[] = [], lights: [number, number, number, number, number, number, Tint][] = [], turn = Math.PI / n, eave = o.eave ?? 0.32, tiers = o.tiers ?? 1;
  const lathe = (p: readonly (readonly [number, number])[]): THREE.BufferGeometry => { const q = new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(Math.max(0.001, a), b)), n).rotateY(turn).toNonIndexed(); q.deleteAttribute('normal'); q.computeVertexNormals(); return q; };
  let y = 0, w = o.r / Math.cos(turn); const f = 1 - (o.taper ?? 0.1);
  for (let k = 0; k < o.floors; k++) {
    walls.push(lathe([[w * 1.03, y], [w, y + o.high * 0.12], [w * 0.97, y + o.high]]));
    const ap = w * Math.cos(turn), across = n === 4 ? Math.max(1, Math.round(ap / 1.5)) : 1;
    for (let s = 0; s < n; s++) { const a = (s / n) * Math.PI * 2, sx = Math.sin(a), cz = Math.cos(a); for (let i = 0; i < across; i++) { const u = ((i + 0.5) / across - 0.5) * ap * 1.75, on = r() < (o.lit ?? 0.6), hot = r(); lights.push([sx * ap * 0.985 + cz * u, y + o.high * 0.52, cz * ap * 0.985 - sx * u, Math.abs(cz) * o.high * 0.2 + 0.14, o.high * 0.46, Math.abs(sx) * o.high * 0.2 + 0.14, on ? col(o.pane ?? '#ffb14a').clone().multiplyScalar(0.5 + 0.75 * hot) : col(o.dark ?? '#17141a')]); } }
    y += o.high; if ((k + 1) % tiers === 0 && k < o.floors - 1) { roofs.push(lathe([[w * (1 + eave), y - o.high * 0.16], [w * (1 + eave * 0.9), y - o.high * 0.06], [w * f, y + o.high * 0.26]])); w *= f; }
  }
  const top = (o.roofHigh ?? 1.1) * w; roofs.push(lathe([[w * (1 + eave), y - o.high * 0.16], [w * (1 + eave * 0.85), y - o.high * 0.04], [w * 0.46, y + top * 0.42], [w * 0.09, y + top], [0, y + top * 1.04]]));
  g.add(body(joined(walls), o.wall, { surf: o.surf ?? 'stone', grain: 1.6, wear: 0 }), body(joined(roofs), o.roof, { surf: o.roofSurf ?? 'metal', grain: 2, wear: 0 }), panes(lights));
  if (o.finial) g.add(body(joined([new THREE.SphereGeometry(w * 0.12, 8, 6).translate(0, y + top * 1.06, 0), new THREE.ConeGeometry(w * 0.05, top * 0.5, 6).translate(0, y + top * 1.3, 0)]), (_p, _n, c) => { c.copy(col(o.finial!)); }, { surf: 'metal', wear: 0 }));
  return g;
}
/** A chain with links as long as `link`: along a line that hangs through. */
export function chain(a: P3, b: P3, sag: number, link: number, painter: Painter, thick = 0.16): THREE.Mesh {
  const A = new V(...a), B = new V(...b), n = Math.max(3, Math.round(A.distanceTo(B) / (link * 0.72))), g: THREE.BufferGeometry[] = [], at_ = (t: number): THREE.Vector3 => { const p = new V().lerpVectors(A, B, t); p.y -= sag * 4 * t * (1 - t); return p; };
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = at_(t), d = at_(Math.min(1, t + 0.01)).sub(at_(Math.max(0, t - 0.01))).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d).multiply(new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), (i % 2) * Math.PI / 2 + 0.4)), o = new THREE.TorusGeometry(link * 0.3, link * thick * 0.55, 6, 14); o.scale(1, 1.62, 1); o.applyMatrix4(new THREE.Matrix4().compose(p, q, new V(1, 1, 1))); g.push(o); }
  return body(joined(g), painter, { surf: 'metal', grain: Math.max(1, link / 3), wear: 0.3 });
}
/** A bridge from one point to another: a deck, a rail on each side, and ribs that carry it. */
export function span(a: P3, b: P3, wide: number, painter: Painter, o: { rise?: number; deep?: number; surf?: Surface; rail?: number; every?: number } = {}): THREE.Mesh {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), n = Math.max(6, Math.round(L / 9)), parts: THREE.BufferGeometry[] = [], rise = o.rise ?? L * 0.04, deep = o.deep ?? L * 0.09, y = (t: number): number => mix(a[1], b[1], t) + rise * 4 * t * (1 - t), rail = o.rail ?? 1.2, under = (t: number): number => y(t) - wide * 0.1 - deep * (1 - 4 * t * (1 - t)) ** 1.4;
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, z0 = t0 * L, y0 = y(t0), y1 = y(t1), l = L / n, tilt = Math.atan2(y1 - y0, l), bar = (w: number, h: number, x: number, up: number): void => { const g = new THREE.BoxGeometry(w, h, Math.hypot(l, y1 - y0) * 1.02, 1, 1, 2); g.rotateX(-tilt); g.translate(x, (y0 + y1) / 2 + up, z0 + l / 2); parts.push(g); }; bar(wide, wide * 0.12, 0, -wide * 0.06); for (const s of [-1, 1]) { bar(wide * 0.05, rail, (s * wide) / 2, rail / 2); if (i % (o.every ?? 2) === 0) parts.push(new THREE.BoxGeometry(wide * 0.1, rail * 2, wide * 0.1).translate((s * wide) / 2, y0 + rail, z0)); const g = new THREE.BoxGeometry(wide * 0.16, wide * 0.16, Math.hypot(l, under(t1) - under(t0)) * 1.05); g.rotateX(-Math.atan2(under(t1) - under(t0), l)); g.translate(s * wide * 0.36, (under(t0) + under(t1)) / 2, z0 + l / 2); parts.push(g); const h = y0 - under(t0); if (h > 1) parts.push(new THREE.BoxGeometry(wide * 0.09, h, wide * 0.09).translate(s * wide * 0.36, y0 - h / 2, z0)); } }
  const g = joined(parts); g.rotateY(yaw); g.translate(a[0], 0, a[2]); return body(g, painter, { surf: o.surf ?? 'stone', grain: Math.max(1.5, wide / 5), wear: 0 });
}
/** Everybody different, each where he is said to stand. */
export function people(list: readonly (readonly [unit: string, x: number, y: number, z: number, deg: number, anim?: string, s?: number])[], size = 1.12): THREE.Group { const g = new THREE.Group(); list.forEach(([u, x, y, z, a, anim, s], i) => g.add(crowd(u, [[anim ?? 'idle', 0.2 + (i % 5) * 0.27]], [{ at: [x, y, z], yaw: rad(a), s: s ?? size }]))); return g; }
// ── Ice, still water, salt ──
/** What lies still and smooth gives the sky back: laid over it, the more the flatter one looks. The stage lends it the sky (index.ts). `ripple`: how far it moves, `size`: metres of a wave. */
export function gloss(g: THREE.BufferGeometry, o: { least?: number; most?: number; ripple?: number; size?: number; bright?: number } = {}): THREE.Mesh { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ visible: false })); m.userData.gloss = { least: 0.06, most: 0.95, ripple: 0.05, size: 14, bright: 1, ...o }; m.renderOrder = 12; m.frustumCulled = false; return m; }
export function lendSky(root: THREE.Object3D, sky: THREE.Mesh): void {
  const from = sky.material as THREE.ShaderMaterial;
  root.traverse((o) => { const s = o.userData.gloss as { least: number; most: number; ripple: number; size: number; bright: number } | undefined; if (!s || !(o instanceof THREE.Mesh)) return; const f = (n: number): string => n.toFixed(4);
    const m = new THREE.ShaderMaterial({ vertexShader: `varying vec3 vDir, vAtW; void main() { vec4 w_ = modelMatrix * vec4( position, 1.0 ); vAtW = w_.xyz; vDir = w_.xyz - cameraPosition; vDir.y = - vDir.y; vec4 mvPosition = viewMatrix * w_; gl_Position = projectionMatrix * mvPosition; ${FAR} }`, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      fragmentShader: from.fragmentShader.replace('varying vec3 vDir;', 'varying vec3 vDir, vAtW;').replace('vec3 d = normalize( vDir );', `vec3 d = normalize( vDir ); d.y = max( d.y, 0.0 ); float flat_ = d.y, dist_ = length( vDir ); vec2 q_ = vAtW.xz / ${f(s.size)}; vec2 r_ = vec2( fbm( q_ ), fbm( q_ + 17.3 ) ) - 0.5; r_ *= ${f(s.ripple)} * ( 0.35 + 0.65 * exp( - dist_ / 600.0 ) ); d.xz += r_ * 1.2; d.y = max( 0.001, d.y + ( r_.x + r_.y ) * 1.4 ); d = normalize( d );`).replace(/\}\s*$/, `gl_FragColor.rgb *= ${f(s.bright)}; gl_FragColor.a = mix( ${f(s.least)}, ${f(s.most)}, pow( 1.0 - clamp( flat_, 0.0, 1.0 ), 4.0 ) ); }`) });
    m.uniforms = from.uniforms; o.material = m; });
}
/** Cracks and frost on ice, crusts on salt: lines between many-sided plates in two sizes, and patches of snow. All of it lies on what is below. */
export function crackle(g: THREE.BufferGeometry, o: { c?: Tint; size?: number; line?: number; fine?: number; snow?: number; drift?: number; much?: number; seed?: number } = {}): THREE.Mesh {
  const c = col(o.c ?? '#dcecf4').clone().convertLinearToSRGB(), f = (n: number): string => n.toFixed(4), size = o.size ?? 30;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `varying vec3 vAt_; varying float vD_; void main() { vAt_ = position; vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 ); vD_ = length( mvPosition.xyz ); gl_Position = projectionMatrix * mvPosition; ${FAR} }`,
    fragmentShader: `varying vec3 vAt_; varying float vD_; ${NOISE}
vec2 c_( vec2 i ) { return vec2( h_( i ), h_( i + 57.3 ) ); }
float edge_( vec2 p ) { vec2 i = floor( p ), f = fract( p ); float a = 9.0, b = 9.0; for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) { vec2 g = vec2( float( x ), float( y ) ); float d = length( g + c_( i + g ) - f ); if ( d < a ) { b = a; a = d; } else if ( d < b ) b = d; } return b - a; }
void main() { vec2 p = vAt_.xz + ${f((o.seed ?? 0) * 31.7)} + ( vec2( f_( vAt_.xz / ${f(size * 0.7)} ), f_( vAt_.zx / ${f(size * 0.7)} + 9.0 ) ) - 0.5 ) * ${f(size * 0.55)};
float e = edge_( p / ${f(size)} ) * ${f(size)}, px = fwidth( e ) + 0.001, w = ${f(o.line ?? 0.5)} * ( 0.4 + 1.2 * n_( vAt_.xz / ${f(size * 0.4)} ) ), a = ( 1.0 - smoothstep( w, w + px * 1.6, e ) ) * min( 1.0, w * 2.0 / px ) + 0.22 * ( 1.0 - smoothstep( 0.0, w * 9.0, e ) );
float e2 = edge_( p / ${f(size * 0.21)} + 3.0 ) * ${f(size * 0.21)}, px2 = fwidth( e2 ) + 0.001; a += ${f(o.fine ?? 0.4)} * ( 1.0 - smoothstep( w * 0.35, w * 0.35 + px2 * 1.6, e2 ) ) * min( 1.0, w * 0.8 / px2 ) * smoothstep( 0.35, 0.7, n_( vAt_.xz / ${f(size * 1.7)} ) );
float s = f_( vAt_.xz * vec2( 1.0, 0.42 ) / ${f(o.drift ?? size * 2)} ) + 0.16 * f_( vAt_.xz / 3.1 ); a = max( a * ${f(o.much ?? 0.8)}, smoothstep( ${f(1.02 - (o.snow ?? 0.3))}, ${f(1.12 - (o.snow ?? 0.3))}, s + 0.36 ) * 0.92 );
gl_FragColor = vec4( vec3( ${f(c.r)}, ${f(c.g)}, ${f(c.b)} ), clamp( a, 0.0, 1.0 ) * exp( - vD_ / 5200.0 ) ); }` })); m.renderOrder = 13; m.frustumCulled = false; return m;
}
// ── Ships ──
export interface Ship { long: number; hull: Painter; trim: Painter; sail?: (u: number, v: number, out: THREE.Color) => void; masts?: number; set?: boolean; seed?: number; belly?: number; lamps?: boolean; runners?: boolean; keel?: number }
/** A ship, its bow to +z, the water at 0. `set`: sails spread. */
export function ship(o: Ship): THREE.Group {
  const g = new THREE.Group(), L = o.long, W = L * 0.13, H = L * 0.13, r = dice(o.seed ?? 1), ringAt = (z: number, w: number, low: number, up: number, pow = 2.4): Ring => ({ c: [0, (low + up) / 2, z], u: [w, 0, 0], v: [0, (up - low) / 2, 0], pow }), k = o.keel ?? 0.45;
  g.add(body(loft([ringAt(-L * 0.5, W * 0.62, H * 0.35, H * 1.75, 3), ringAt(-L * 0.42, W * 0.86, -H * k * 0.5, H * 1.5, 2.8), ringAt(-L * 0.2, W, -H * k, H * 1.0), ringAt(L * 0.1, W, -H * k, H * 0.9), ringAt(L * 0.32, W * 0.72, -H * k * 0.8, H * 1.08, 2.2), ringAt(L * 0.46, W * 0.26, -H * 0.1, H * 1.36, 2), ringAt(L * 0.52, W * 0.05, H * 0.7, H * 1.5, 2)], 28, 7), (p, n, c) => { o.hull(p, n, c); const y = p.y / H; if (Math.abs(((y * 7) % 1) - 0.5) > 0.42) c.multiplyScalar(0.72); if (y > 0.72 && y < 0.8) o.trim(p, n, c); }, { surf: 'timber', grain: L / 14, wear: 0.4 }));
  const deck: THREE.BufferGeometry[] = [box(W * 1.3, H * 0.5, L * 0.13, 0, H * 1.75, -L * 0.42, L * 0.04), box(W * 0.8, H * 0.3, L * 0.1, 0, H * 1.02, -L * 0.03, L * 0.04), limb2([[0, H * 1.3, L * 0.46], [0, H * 2.1, L * 0.66]], L * 0.009)], sticks: THREE.BufferGeometry[] = [], n = o.masts ?? 3, lines: [P3, P3, number, number][] = [];
  for (let i = 0; i < n; i++) { const z = n === 1 ? L * 0.04 : L * (0.27 - (i / (n - 1)) * 0.56), h = L * (n === 1 ? 0.8 : [0.62, 0.74, 0.52][i] ?? 0.5); sticks.push(new THREE.CylinderGeometry(L * 0.006, L * 0.012, h, 8).translate(0, H * 0.8 + h / 2, z)); const tiers = n === 1 ? 1 : 2; for (let t = 0; t < tiers; t++) { const y1 = H * 0.8 + h * (tiers === 1 ? 0.92 : [0.6, 0.95][t]!), y0 = H * 0.8 + h * (tiers === 1 ? 0.2 : [0.2, 0.64][t]!), w1 = L * (0.17 - t * 0.05), w0 = L * (0.2 - t * 0.045); sticks.push(new THREE.CylinderGeometry(L * 0.005, L * 0.005, w1 * 2.15, 6).rotateZ(Math.PI / 2).translate(0, y1, z + L * 0.012)); if (o.set !== false && o.sail) g.add(cloth([[w1, y1, z + L * 0.014], [-w1, y1, z + L * 0.014], [w0, y0, z + L * 0.02], [-w0, y0, z + L * 0.02]], [0, 0, L * 0.075 * (o.belly ?? 1)], o.sail, { n: 12 })); else g.add(body(limb2([[-w1, y1 - 0.2, z], [0, y1 - L * 0.012, z], [w1, y1 - 0.2, z]], L * 0.012), paint('#b8ab92', '#8d8069'), { surf: 'cloth' })); lines.push([[w0 * 0.98, y0, z + L * 0.02], [W * 0.9, H, z - L * 0.06], 0, L * 0.0016], [[-w0 * 0.98, y0, z + L * 0.02], [-W * 0.9, H, z - L * 0.06], 0, L * 0.0016]); } for (const s of [-1, 1]) lines.push([[0, H * 0.8 + h * 0.95, z], [s * W, H * 0.9, z - L * 0.03], 0, L * 0.0018], [[0, H * 0.8 + h * 0.95, z], [s * W, H * 0.9, z + L * 0.03], 0, L * 0.0018]); if (i === 0) lines.push([[0, H * 0.8 + h * 0.95, z], [0, H * 2.05, L * 0.65], 0, L * 0.0018]); if (o.sail && r() < 0.9) g.add(cloth([[0, H * 0.8 + h + L * 0.03, z], [0.1, H * 0.8 + h + L * 0.03, z + L * 0.1], [0, H * 0.8 + h, z], [0.1, H * 0.8 + h + L * 0.012, z + L * 0.095]], [L * 0.01, 0, 0], (_u, v, c) => o.sail!(0.5, v, c), { n: 8, wave: L * 0.006 })); }
  if (o.runners) for (const s of [-1, 1]) deck.push(limb2([[s * W * 1.5, -H * 0.55, -L * 0.45], [s * W * 1.5, -H * 0.62, L * 0.3], [s * W * 1.5, -H * 0.1, L * 0.5]], L * 0.01), limb2([[s * W * 0.7, H * 0.3, -L * 0.25], [s * W * 1.5, -H * 0.55, -L * 0.25]], L * 0.012), limb2([[s * W * 0.7, H * 0.3, L * 0.2], [s * W * 1.5, -H * 0.55, L * 0.2]], L * 0.012));
  g.add(body(joined([...deck, ...sticks]), o.trim, { surf: 'timber', grain: L / 20, wear: 0 }), ropes(lines, '#3a3028'));
  const p: [number, number, number, number, number, number, string][] = []; for (let i = 0; i < 5; i++) p.push([(i - 2) * W * 0.22, H * 1.32, -L * 0.505, W * 0.12, H * 0.2, 0.2, '#ffc068']); g.add(panes(p)); return g;
}
/** Everything round one in two colours, for places without a sky: above and below. */
export function hollow(r: number, at_: P3, up: Tint, down: Tint): THREE.Mesh { const g = new THREE.SphereGeometry(r, 32, 24), p = g.getAttribute('position'), k = new Float32Array(p.count * 3), a = col(up), b = col(down), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { c.copy(b).lerp(a, smooth(-0.7, 0.5, p.getY(i) / r)); k.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(k, 3)); const m = new THREE.Mesh(g, farther(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }))); m.position.set(...at_); m.frustumCulled = false; return m; }
