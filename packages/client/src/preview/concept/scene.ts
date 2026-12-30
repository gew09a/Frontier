import * as THREE from 'three';
import { SURFACES, createWorldMaterial, type Surface } from '../../render/materials/index.ts';
import type { Card } from '../../render/materials/surfaces.ts';
import { card } from '../../render/materials/geo/foliage.ts';
import { createMeshBuilder } from '../../render/materials/geo/index.ts';
import type { Stage } from './index.ts';
import { halos, type Puff } from './air.ts';
import { dice, fbm, limb, mix, shining, smooth, soft, type P3 } from './kit.ts';
import { join, mass, open, skin, type Mass, type Wear } from './mass.ts';
import { many, type Spot } from './stuff.ts';

/**
 * In here: `country` (a land of one's own to the horizon, for a concept with `empty: true`), `field` (what grows on it, dense near the eye), `beast` (a body out of limbs that run into
 * each other), `Bricks` (boxes, roofs, windows: houses by the hundred), `tallHouse`, `archBridge`, `crowd`, `smoke`, `bolt` (lightning), `sprig` (a plant out of cards).
 */
export type Height = (x: number, z: number) => number;
/** Fine at one's feet and coarse at the edge of the world: a fan in front of the eye, from `near` to `far` metres, `wide` degrees to both sides. */
export function country(h: Height, wear: Wear, o: { eye?: readonly [number, number]; yaw?: number; near?: number; far?: number; wide?: number; rings?: number; rays?: number; tex?: number } = {}): THREE.Mesh {
  const [ex, ez] = o.eye ?? [0, 0], y0 = ((o.yaw ?? 0) * Math.PI) / 180, W = ((o.wide ?? 75) * Math.PI) / 180, A = o.rays ?? 340, K = o.rings ?? 460, near = o.near ?? 1.2, far = o.far ?? 14000, at: number[] = [], idx: number[] = [];
  for (let k = 0; k <= K; k++) { const d = k === 0 ? -6 : near * (far / near) ** (k / K); for (let i = 0; i <= A; i++) { const a = y0 + mix(-W, W, i / A), x = ex + Math.sin(a) * d, z = ez + Math.cos(a) * d; at.push(x, h(x, z), z); } }
  for (let k = 0; k < K; k++) for (let i = 0; i < A; i++) { const a = k * (A + 1) + i, b = a + 1, c = a + A + 1; if (k === 0) continue; idx.push(a, c, b, b, c, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx); g.computeVertexNormals(); const n = g.getAttribute('normal'); if (n.getY(Math.floor(n.count / 2)) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]!; idx[i + 1] = idx[i + 2]!; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); } const m = skin(g, wear, { tex: o.tex ?? 2 }); m.frustumCulled = false; return m;
}
/** Places in front of the eye, many near and few far, `power` says how fast they thin out. `keep`: how likely something stands there. */
export function field(h: Height, n: number, o: { eye?: readonly [number, number]; yaw?: number; wide?: number; from?: number; to: number; seed?: number; s?: readonly [number, number]; grow?: number; power?: number; keep?: (x: number, z: number) => number; tints?: readonly string[]; sink?: number }): Spot[] {
  const r = dice((o.seed ?? 1) * 97 + 5), [ex, ez] = o.eye ?? [0, 0], y0 = ((o.yaw ?? 0) * Math.PI) / 180, W = ((o.wide ?? 48) * Math.PI) / 180, out: Spot[] = [], [s0, s1] = o.s ?? [0.8, 1.2], f = o.from ?? 2; for (let i = 0; i < n; i++) { const d = mix(f ** (1 / (o.power ?? 1)), o.to ** (1 / (o.power ?? 1)), r()) ** (o.power ?? 1), a = y0 + mix(-W, W, r()), x = ex + Math.sin(a) * d, z = ez + Math.cos(a) * d, yaw = r() * 6.28, s = mix(s0, s1, r()) * (1 + (o.grow ?? 0) * d / o.to), t = o.tints?.[Math.floor(r() * o.tints.length)], q = r(); if (o.keep && q > o.keep(x, z)) continue; out.push({ at: [x, h(x, z) - (o.sink ?? 0.05), z], yaw, s, look: i, tint: t }); } return out;
}
/** A plant out of `n` flat pictures, `w` wide and `t` high. */
export function sprig(kind: Card, colours: readonly string[], n: number, w: number, t: number, o: { bloom?: string; glow?: number; lean?: number; seed?: number } = {}): THREE.BufferGeometry { const mb = createMeshBuilder(false), r = dice((o.seed ?? 1) * 11 + 1); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI + r() * 0.5, l = o.lean ?? 0.2; mb.add(card(kind, [(r() - 0.5) * w * 0.6, -0.04, (r() - 0.5) * w * 0.6], [(r() - 0.5) * l, 1, (r() - 0.5) * l], [Math.sin(a), 0, Math.cos(a)], w * (0.8 + 0.4 * r()), t * (0.75 + 0.5 * r())), { c: colours[i % colours.length]!, flatUp: true, v: 0.12, sway: () => 0, ...(o.bloom ? { bloom: o.bloom } : {}), ...(o.glow ? { glow: o.glow } : {}) }); } return mb.build(false); }

export type Bone = readonly [a: P3, b: P3, ra: number, rb: number];
/** A body: thick lines that grow into each other. `k`: how softly they do, metres. `rough`: folds of the hide, how deep and how large. */
export function beast(bones: readonly Bone[], step: number, o: { k?: number; rough?: readonly [number, number]; flat?: (x: number, y: number, z: number, v: number) => number } = {}): Mass {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], k = o.k ?? step * 3; for (const [a, b, ra, rb] of bones) for (const [p, r] of [[a, ra], [b, rb]] as const) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i]!, p[i]! - r - k); hi[i] = Math.max(hi[i]!, p[i]! + r + k); }
  const B = bones.map(([a, b, ra, rb]) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const; return { a, d, l: Math.max(1e-6, d[0] ** 2 + d[1] ** 2 + d[2] ** 2), ra, rb }; });
  return mass([lo[0]!, lo[1]!, lo[2]!], [hi[0]!, hi[1]!, hi[2]!], step, (x, y, z) => { let v = -1e9; for (const b of B) { const px = x - b.a[0], py = y - b.a[1], pz = z - b.a[2], t = Math.min(1, Math.max(0, (px * b.d[0] + py * b.d[1] + pz * b.d[2]) / b.l)), q = mix(b.ra, b.rb, t) - Math.hypot(px - b.d[0] * t, py - b.d[1] * t, pz - b.d[2] * t); v = v < -1e8 ? q : join(v, q, k); } if (o.rough && Math.abs(v) < o.rough[0] * 4) v += o.rough[0] * fbm(x / o.rough[1], y / o.rough[1], z / o.rough[1], 3) * 2; return o.flat ? o.flat(x, y, z, v) : v; }, 1.4);
}
/** Paint for a hide: back, flank, belly, broken up; darker where little light gets. */
export const hide = (m: Mass, back: string, flank: string, belly: string, o: { size?: number; from?: number; to?: number; surf?: Surface; far?: number } = {}): Wear => { const a = new THREE.Color(back), b = new THREE.Color(flank), c = new THREE.Color(belly), s = o.size ?? 2; return (p, n, out) => { const f = fbm(p.x / s, p.y / s, p.z / s, 3), u = n.y * 0.6 + 0.4 * (o.to !== undefined ? smooth(o.from ?? 0, o.to, p.y) * 2 - 1 : n.y) + 0.35 * f; out.copy(c).lerp(b, smooth(-0.65, -0.1, u)).lerp(a, smooth(0.05, 0.65, u)).multiplyScalar((0.45 + 0.55 * open(m, p, n, o.far ?? s * 1.5)) * (1 + 0.22 * soft(p.x / (s * 0.3), p.y / (s * 0.3), p.z / (s * 0.3)))); return o.surf ?? 'none'; }; };

let brick: THREE.Material | null = null;
/** Walls, roofs, windows: plain solids in the materials of the world, as one mesh, or as a shape to use many times. */
export class Bricks {
  /** Laid over every corner's colour: soot, weather, what is far under water. */
  tone: ((p: P3, c: THREE.Color) => void) | null = null;
  private at: number[] = []; private nn: number[] = []; private cc: number[] = []; private tx: number[] = []; private tn: number[] = []; private fx: number[] = []; private idx: number[] = []; private c = new THREE.Color();
  /** A face with its corners in turn, seen from where they run against the clock. */
  face(ps: readonly P3[], colour: string, surf: Surface = 'plaster', glow = 0, tex = 1, shade = 1): this {
    const [a, b, d] = [ps[0]!, ps[1]!, ps[2]!], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]] as const, n: P3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, f = this.at.length / 3, layer = SURFACES.indexOf(surf as (typeof SURFACES)[number]) + 1; this.c.set(colour).multiplyScalar(shade);
    const k = new THREE.Color(); for (const p of ps) { k.copy(this.c); if (this.tone && !glow) this.tone(p, k); this.at.push(...p); this.nn.push(n[0] / l, n[1] / l, n[2] / l); this.cc.push(k.r, k.g, k.b); this.tx.push(p[0] / tex, p[1] / tex, p[2] / tex); this.tn.push((n[0] / l) * 127, (n[1] / l) * 127, (n[2] / l) * 127, layer); this.fx.push(glow, 0, 0); } for (let i = 1; i < ps.length - 1; i++) this.idx.push(f, f + i, f + i + 1); return this;
  }
  /** Middle of its foot, width, height, depth; `lean` widens its head. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, colour: string, surf: Surface = 'plaster', o: { yaw?: number; glow?: number; tex?: number; head?: number; low?: boolean } = {}): this {
    const s = Math.sin(o.yaw ?? 0), c = Math.cos(o.yaw ?? 0), k = o.head ?? 1, P = (i: number, j: number, m: number): P3 => { const q = j ? k : 1, a = i * w * 0.5 * q, b = m * d * 0.5 * q; return [x + a * c + b * s, y + (j ? h : 0), z - a * s + b * c]; }, F = (ps: P3[], sh = 1): void => { this.face(ps, colour, surf, o.glow ?? 0, o.tex ?? 1, sh); };
    F([P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1)]); F([P(1, 0, -1), P(-1, 0, -1), P(-1, 1, -1), P(1, 1, -1)]); F([P(1, 0, 1), P(1, 0, -1), P(1, 1, -1), P(1, 1, 1)]); F([P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1)]); F([P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)]); if (o.low !== false) F([P(-1, 0, -1), P(1, 0, -1), P(1, 0, 1), P(-1, 0, 1)], 0.8); return this;
  }
  /** A roof with its ridge along z, `over` the walls; gables in `wall`. `hip`: 0 a gable, 1 a point. */
  roof(x: number, y: number, z: number, w: number, h: number, d: number, colour: string, wall: string, o: { yaw?: number; over?: number; hip?: number; surf?: Surface; tex?: number } = {}): this {
    const s = Math.sin(o.yaw ?? 0), c = Math.cos(o.yaw ?? 0), v = o.over ?? 0.5, hip = o.hip ?? 0, P = (a: number, b: number, m: number): P3 => [x + a * c + m * s, y + b, z - a * s + m * c], W = w / 2 + v, D = d / 2 + v, r = (d / 2) * (1 - hip) + (hip < 1 ? v : 0), lo = -v * (h / (w / 2)) * 0.7, surf = o.surf ?? 'slate', t = o.tex ?? 1;
    this.face([P(W, lo, D), P(W, lo, -D), P(0, h, -r), P(0, h, r)], colour, surf, 0, t); this.face([P(-W, lo, -D), P(-W, lo, D), P(0, h, r), P(0, h, -r)], colour, surf, 0, t); this.face([P(W, lo, -D), P(W, lo, D), P(0, h - 0.25, r), P(0, h - 0.25, -r)], colour, 'timber', 0, t, 0.35); this.face([P(-W, lo, D), P(-W, lo, -D), P(0, h - 0.25, -r), P(0, h - 0.25, r)], colour, 'timber', 0, t, 0.35);
    if (hip > 0) { this.face([P(-W, lo, D), P(W, lo, D), P(0, h, r)], colour, surf, 0, t); this.face([P(W, lo, -D), P(-W, lo, -D), P(0, h, -r)], colour, surf, 0, t); } else { this.face([P(-w / 2, 0, d / 2), P(w / 2, 0, d / 2), P(0, h * 0.96, d / 2)], wall, 'plaster', 0, t); this.face([P(w / 2, 0, -d / 2), P(-w / 2, 0, -d / 2), P(0, h * 0.96, -d / 2)], wall, 'plaster', 0, t); } return this;
  }
  /** A round thing that stands: from radius r0 at its foot to r1 at its head, in `rows` courses. */
  drum(x: number, y: number, z: number, r0: number, r1: number, h: number, colour: string, surf: Surface = 'brick', o: { n?: number; rows?: number; tex?: number; cap?: boolean; from?: number; to?: number; shade?: number } = {}): this {
    const n = o.n ?? 14, K = o.rows ?? 1, a0 = o.from ?? 0, a1 = o.to ?? Math.PI * 2, P = (i: number, k: number): P3 => { const a = mix(a0, a1, i / n), r = mix(r0, r1, k / K); return [x + Math.sin(a) * r, y + (h * k) / K, z + Math.cos(a) * r]; };
    for (let k = 0; k < K; k++) for (let i = 0; i < n; i++) this.face([P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)], colour, surf, 0, o.tex ?? 1.6, o.shade ?? 1);
    if (o.cap !== false && r1 > 0.05) this.face(Array.from({ length: n }, (_, i) => P(i, K)), colour, surf, 0, o.tex ?? 1.6, o.shade ?? 1); return this;
  }
  /** Teeth on a round wall. */
  teeth(x: number, y: number, z: number, r: number, n: number, w: number, h: number, colour: string, tex = 1.6): this { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; this.box(x + Math.sin(a) * r, y, z + Math.cos(a) * r, w, h, w * 0.55, colour, 'brick', { yaw: a, tex }); } return this; }
  /** A pane laid on a wall: its middle, which way it looks. */
  pane(x: number, y: number, z: number, yaw: number, w: number, h: number, colour: string, glow = 0, surf: Surface = 'none'): this { const s = Math.sin(yaw), c = Math.cos(yaw), P = (u: number, v: number): P3 => [x + u * c, y + v, z - u * s]; void s; return this.face([P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h * 0.32), P(0, h / 2), P(-w / 2, h * 0.32)], colour, surf, glow); }
  get empty(): boolean { return !this.idx.length; }
  shape(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.cc, 3)); g.setAttribute('aTex', new THREE.Float32BufferAttribute(this.tx, 3)); g.setAttribute('aTexN', new THREE.Int16BufferAttribute(this.tn, 4)); g.setAttribute('aFx', new THREE.Float32BufferAttribute(this.fx, 3)); g.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array((this.at.length / 3) * 4), 4)); g.setIndex(this.idx); g.computeBoundingSphere(); return g; }
  mesh(): THREE.Mesh { const m = new THREE.Mesh(this.shape(), (brick ??= createWorldMaterial({ key: 'concept-bricks', fogBase: 0.15 }))); m.castShadow = m.receiveShadow = true; return m; }
}
export interface HouseLook { w?: number; d?: number; floors?: number; wall: string; roof: string; frame?: string; lit?: number; seed?: number; steep?: number; stone?: string; /** How far each floor stands out over the one below. */ jut?: number; hip?: number; surf?: Surface; chimney?: boolean; shutters?: string; foot?: number }
/** A house of the plain kind, for towns by the hundred: windows on all sides, some lit, a roof, a chimney. Its front looks to +z. */
export function houseShape(o: HouseLook): THREE.BufferGeometry {
  const b = new Bricks(), r = dice((o.seed ?? 1) * 71 + 13), w = o.w ?? 7, d = o.d ?? 9, F = o.floors ?? 2, H = 2.9, jut = o.jut ?? 0.25, frame = o.frame ?? '#5a4433', lit = o.lit ?? 0.25; b.box(0, -(o.foot ?? 3), 0, w, H + (o.foot ?? 3), d, o.stone ?? '#a8a198', 'brick', { tex: 1.2, low: false });
  let W = w, D = d; for (let f = 0; f < F; f++) { if (f) { W += jut * 2; D += jut * 2; b.box(0, f * H, 0, W, H, D, o.wall, o.surf ?? 'plaster', { tex: 1.5 }); b.box(0, f * H - 0.12, 0, W + 0.16, 0.26, D + 0.16, frame, 'timber'); }
    for (const [side, len, dep] of [[0, W, D], [1, D, W], [2, W, D], [3, D, W]] as const) { const n = Math.max(1, Math.round(len / 2.5)); for (let i = 0; i < n; i++) { if (f === 0 && side === 0 && i === Math.floor(n / 2)) { win(b, side, 0, 1.05, dep, 1.2, 2.1, '#4a3222', 0, frame, null); continue; } if (r() < 0.12) continue; const on = r() < lit; win(b, side, ((i + 0.5) / n - 0.5) * len * 0.92, f * H + 1.55, dep, 0.85, 1.25, on ? '#ffc46a' : '#26303c', on ? 0.95 : 0, frame, o.shutters ?? null); } } }
  const top = F * H, h = (W / 2) * (o.steep ?? 1.25); b.roof(0, top, 0, W, h, D, o.roof, o.wall, { hip: o.hip ?? 0, over: 0.55, tex: 1.4 }); if (o.chimney !== false) { b.box(W * 0.22, top + h * 0.3, -D * 0.2, 0.9, h * 0.95, 0.9, o.stone ?? '#a8a198', 'brick', { low: false }); } if (o.hip === undefined || o.hip < 1) win(b, 0, 0, top + h * 0.34, D, 0.8, 1.1, r() < lit ? '#ffc46a' : '#26303c', r() < lit ? 0.95 : 0, frame, null); return b.shape();
}
function win(b: Bricks, side: number, x: number, y: number, dep: number, w: number, h: number, c: string, glow: number, frame: string, shut: string | null): void {
  const a = (side * Math.PI) / 2, s = Math.sin(a), q = Math.cos(a), P = (u: number, v: number, o: number): P3 => { const e = dep / 2 + o; return [u * q + e * s, y + v, -u * s + e * q]; }, F = (u0: number, u1: number, v0: number, v1: number, o: number, col: string, g: number, surf: Surface): void => { b.face([P(u0, v0, o), P(u1, v0, o), P(u1, v1, o), P(u0, v1, o)], col, surf, g); };
  F(x - w / 2 - 0.12, x + w / 2 + 0.12, -h / 2 - 0.12, h / 2 + 0.12, 0.05, frame, 0, 'timber'); F(x - w / 2, x + w / 2, -h / 2, h / 2, 0.08, c, glow, 'none'); F(x - 0.04, x + 0.04, -h / 2, h / 2, 0.1, frame, 0, 'timber'); if (shut) { F(x - w / 2 - 0.55, x - w / 2 - 0.08, -h / 2, h / 2, 0.12, shut, 0, 'timber'); F(x + w / 2 + 0.08, x + w / 2 + 0.55, -h / 2, h / 2, 0.12, shut, 0, 'timber'); }
}
/** A bridge on round arches from a to b: `wide` across, `arches` of them, `high` the piers' feet lie below its deck. */
export function archBridge(b: Bricks, a: P3, z: P3, o: { wide: number; arches: number; deep: number; stone?: string; thick?: number; pier?: number; wall?: number; rise?: number; tex?: number }): void {
  const dx = z[0] - a[0], dz = z[2] - a[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, sx = uz, sz = -ux, W = o.wide / 2, c = o.stone ?? '#b9b0a2', n = o.arches, pier = o.pier ?? 0.22, th = o.thick ?? 1.4, tex = o.tex ?? 1.6, y = (t: number): number => mix(a[1], z[1], t) + (o.rise ?? 0) * 4 * t * (1 - t), P = (t: number, side: number, up: number): P3 => [a[0] + dx * t + sx * side, up, a[2] + dz * t + sz * side];
  const S = 12; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, p0 = t0 + (pier / 2) / n, p1 = t1 - (pier / 2) / n, r = ((p1 - p0) * L) / 2;
    const under: { t: number; y: number }[] = []; for (let k = 0; k <= S; k++) { const q = Math.PI * (k / S), t = mix(p0, p1, 0.5 - 0.5 * Math.cos(q)); under.push({ t, y: Math.min(y(t) - th, y((t0 + t1) / 2) - th - r + Math.sin(q) * r) }); }
    const foot = Math.min(y(t0), y(t1)) - o.deep; for (const side of [-1, 1]) { const quad = (ta: number, la: number, tb: number, lb: number): void => { const q: P3[] = [P(ta, side * W, la), P(tb, side * W, lb), P(tb, side * W, y(tb)), P(ta, side * W, y(ta))]; b.face(side > 0 ? q : q.reverse(), c, 'brick', 0, tex); }; quad(t0, foot, p0, foot); quad(p1, foot, t1, foot); for (let k = 0; k < S; k++) quad(under[k]!.t, under[k]!.y, under[k + 1]!.t, under[k + 1]!.y); }
    for (let k = 0; k < S; k++) { const u = under[k]!, v = under[k + 1]!; b.face([P(u.t, -W, u.y), P(u.t, W, u.y), P(v.t, W, v.y), P(v.t, -W, v.y)], c, 'brick', 0, tex, 0.62); } b.face([P(p0, -W, foot), P(p0, W, foot), P(p0, W, under[0]!.y), P(p0, -W, under[0]!.y)], c, 'brick', 0, tex, 0.8); b.face([P(p1, W, foot), P(p1, -W, foot), P(p1, -W, under[S]!.y), P(p1, W, under[S]!.y)], c, 'brick', 0, tex, 0.8);
    for (let k = 0; k < 4; k++) { const ta = mix(t0, t1, k / 4), tb = mix(t0, t1, (k + 1) / 4); b.face([P(ta, -W, y(ta)), P(tb, -W, y(tb)), P(tb, W, y(tb)), P(ta, W, y(ta))], '#a79a86', 'cobble', 0, 1.4); if (o.wall) for (const side of [-1, 1]) { const e = side * W, i0 = e - side * 0.45, q = (o_: number, s2: number): P3[] => { const f: P3[] = [P(ta, o_, y(ta)), P(tb, o_, y(tb)), P(tb, o_, y(tb) + o.wall!), P(ta, o_, y(ta) + o.wall!)]; return s2 > 0 ? f : f.reverse(); }; b.face(q(e, side), c, 'brick', 0, tex); b.face(q(i0, -side), c, 'brick', 0, tex); const top: P3[] = [P(ta, e, y(ta) + o.wall), P(tb, e, y(tb) + o.wall), P(tb, i0, y(tb) + o.wall), P(ta, i0, y(ta) + o.wall)]; b.face(side > 0 ? top.reverse() : top, c, 'stone', 0, 1); } }
  }
}
/** People about a place. */
export function crowd(stage: Stage, names: readonly string[], n: number, at: (i: number, r: () => number) => readonly [x: number, y: number, z: number, yaw: number] | null, seed = 1): void { const r = dice(seed * 211 + 1); for (let i = 0; i < n; i++) { const p = at(i, r); if (p) stage.put(names[Math.floor(r() * names.length)]!, p[0], p[1], p[2], p[3]); } }
export const FOLK = ['folk_farmer#walk', 'folk_farmwife#walk', 'folk_peddler#walk', 'folk_carter#walk', 'folk_grocer#idle', 'folk_priestess#walk', 'folk_monk#walk', 'folk_child#walk', 'folk_smith#idle', 'folk_innkeeper#idle', 'folk_fisher#walk', 'folk_huntress#walk', 'folk_magister#idle', 'warrior#walk', 'ranger#walk', 'mage#idle'] as const;
/** Smoke that rises and drifts off. */
export function smoke(x: number, y: number, z: number, high: number, wide: number, seed: number, drift: readonly [number, number] = [0.5, 0.1], dense = 0.6): Puff[] { const r = dice(seed * 31 + 7), out: Puff[] = [], n = Math.max(7, Math.round(high / (wide * 0.85))); for (let i = 0; i < n; i++) { const t = i / n, w = wide * (0.8 + 3.0 * t); out.push({ x: x + drift[0] * high * t * t + (r() - 0.5) * wide * t, y: y + high * t, z: z + drift[1] * high * t * t + (r() - 0.5) * wide * t, w: w * 1.25, h: w * 1.15, dense: dense * (1 - t * 0.75) }); } return out; }
/** Lightning from a cloud to the ground, with branches; and its shine. */
export function bolt(from: P3, to: P3, thick: number, seed: number, c = '#dfe6ff'): THREE.Object3D[] {
  const r = dice(seed * 7 + 1), out: THREE.Object3D[] = [], way = (a: P3, b: P3, n: number, wild: number): P3[] => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), ps: P3[] = []; for (let i = 0; i <= n; i++) { const t = i / n, k = i && i < n ? wild * L : 0; ps.push([mix(a[0], b[0], t) + (r() - 0.5) * k, mix(a[1], b[1], t) + (r() - 0.5) * k * 0.4, mix(a[2], b[2], t) + (r() - 0.5) * k * 0.6]); } return ps; }, main = way(from, to, 15, 0.13); const add = (ps: P3[], t: number): void => { for (let i = 0; i < ps.length - 1; i++) out.push(shining(limb([ps[i]!, ps[i + 1]!], [t * (1 - (i / ps.length) * 0.6), t * (1 - ((i + 1) / ps.length) * 0.6)], 6, 1), c, 1.6)); }; add(main, thick); for (let i = 2; i < 12; i += 2) { const p = main[i]!, d = Math.hypot(from[1] - to[1]) * (0.10 + 0.2 * r()), a = (r() - 0.5) * 2; add(way(p, [p[0] + Math.sin(a) * d, p[1] - d * 0.8, p[2]], 6, 0.22), thick * 0.4); }
  out.push(halos(main.map((p) => ({ at: p, r: thick * 34, k: 0.10 })), '#9db4ff')); return out;
}
/** Many of a shape, a few looks of it, on places. */
export const spread = (shapes: readonly THREE.BufferGeometry[], spots: readonly Spot[], shadow = true): THREE.Object3D[] => shapes.map((g, i) => many(g, spots.filter((_, k) => k % shapes.length === i), { shadow }));
