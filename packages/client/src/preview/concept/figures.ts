import * as THREE from 'three';
import type { Surface } from '../../render/materials/index.ts';
import { crest, dice, fbm, fuse, limb, mix, paint, smooth, soft, solid, type P3, type Plant, type Tint } from './kit.ts';
import { cut, join, mass, open, skin, type Mass, type Wear } from './mass.ts';

/** Giants of stone, trolls, great beasts, grown out of limbs that run into each other; and the wide country they stand in. */
export type Height = (x: number, z: number) => number;
/** Fine at one's feet and coarse at the edge of the world: a fan in front of the eye, from `near` to `far` metres, `wide` degrees to both sides. */
export function country(h: Height, wear: Wear, o: { eye?: readonly [number, number]; yaw?: number; near?: number; far?: number; wide?: number; rings?: number; rays?: number; tex?: number } = {}): THREE.Mesh {
  const [ex, ez] = o.eye ?? [0, 0], y0 = ((o.yaw ?? 0) * Math.PI) / 180, W = ((o.wide ?? 75) * Math.PI) / 180, A = o.rays ?? 340, K = o.rings ?? 460, near = o.near ?? 1.2, far = o.far ?? 14000, at: number[] = [], idx: number[] = [];
  for (let k = 0; k <= K; k++) { const d = k === 0 ? -6 : near * (far / near) ** (k / K); for (let i = 0; i <= A; i++) { const a = y0 + mix(-W, W, i / A), x = ex + Math.sin(a) * d, z = ez + Math.cos(a) * d; at.push(x, h(x, z), z); } }
  for (let k = 0; k < K; k++) for (let i = 0; i < A; i++) { const a = k * (A + 1) + i, b = a + 1, c = a + A + 1; if (k === 0) continue; idx.push(a, c, b, b, c, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx); g.computeVertexNormals(); const n = g.getAttribute('normal'); if (n.getY(Math.floor(n.count / 2)) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]!; idx[i + 1] = idx[i + 2]!; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); } const m = skin(g, wear, { tex: o.tex ?? 2 }); m.frustumCulled = false; return m;
}
export type Bone = readonly [a: P3, b: P3, ra: number, rb: number];
/** A body: thick lines that grow into each other. `k`: how softly they do, metres. `rough`: folds of the hide, how deep and how large. */
export function beast(bones: readonly Bone[], step: number, o: { k?: number; rough?: readonly [number, number]; flat?: (x: number, y: number, z: number, v: number) => number } = {}): Mass {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], k = o.k ?? step * 3; for (const [a, b, ra, rb] of bones) for (const [p, r] of [[a, ra], [b, rb]] as const) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i]!, p[i]! - r - k); hi[i] = Math.max(hi[i]!, p[i]! + r + k); }
  const B = bones.map(([a, b, ra, rb]) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const; return { a, d, l: Math.max(1e-6, d[0] ** 2 + d[1] ** 2 + d[2] ** 2), ra, rb }; });
  return mass([lo[0]!, lo[1]!, lo[2]!], [hi[0]!, hi[1]!, hi[2]!], step, (x, y, z) => { let v = -1e9; for (const b of B) { const px = x - b.a[0], py = y - b.a[1], pz = z - b.a[2], t = Math.min(1, Math.max(0, (px * b.d[0] + py * b.d[1] + pz * b.d[2]) / b.l)), q = mix(b.ra, b.rb, t) - Math.hypot(px - b.d[0] * t, py - b.d[1] * t, pz - b.d[2] * t); v = v < -1e8 ? q : join(v, q, k); } if (o.rough && Math.abs(v) < o.rough[0] * 4) v += o.rough[0] * fbm(x / o.rough[1], y / o.rough[1], z / o.rough[1], 3) * 2; return o.flat ? o.flat(x, y, z, v) : v; }, 1.4);
}
/** Paint for a hide: back, flank, belly, broken up; darker where little light gets. */
export const hide = (m: Mass, back: string, flank: string, belly: string, o: { size?: number; from?: number; to?: number; surf?: Surface; far?: number } = {}): Wear => { const a = new THREE.Color(back), b = new THREE.Color(flank), c = new THREE.Color(belly), s = o.size ?? 2; return (p, n, out) => { const f = fbm(p.x / s, p.y / s, p.z / s, 3), u = n.y * 0.6 + 0.4 * (o.to !== undefined ? smooth(o.from ?? 0, o.to, p.y) * 2 - 1 : n.y) + 0.35 * f; out.copy(c).lerp(b, smooth(-0.65, -0.1, u)).lerp(a, smooth(0.05, 0.65, u)).multiplyScalar((0.45 + 0.55 * open(m, p, n, o.far ?? s * 1.5)) * (1 + 0.22 * soft(p.x / (s * 0.3), p.y / (s * 0.3), p.z / (s * 0.3)))); return o.surf ?? 'none'; }; };

// ── Figures ──
type Two = readonly [left: P3, right: P3];
/** Where the joints of somebody are, for one about 100 high who looks to +z; left is +x. */
export interface Joints { pelvis: P3; chest: P3; neck: P3; head: P3; /** Radians: to its left, up, over to a side. */ look?: readonly [yaw: number, pitch: number, roll: number]; shoulder: Two; elbow: Two; hand: Two; /** Where the fingers go from there, and how far they are bent (0 flat, 1 fist). */ fingers?: Two; bend?: readonly [number, number]; hip: Two; knee: Two; ankle: Two; toe?: Two; tail?: readonly P3[] }
/** Stone breaks along joints: how deep in a seam one is (0 on it, up to 1), and which block it is, 0..1. */
export function joints(x: number, y: number, z: number): { seam: number; block: number } { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = 9, b = 9, id = 0; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (let w = -1; w <= 1; w++) { const cx = i + u, cy = j + v, cz = k + w, h = (n: number): number => { const q = Math.sin(cx * 127.1 + cy * 311.7 + cz * 74.7 + n) * 43758.5453; return q - Math.floor(q); }, d = Math.hypot(cx + 0.2 + 0.6 * h(0) - x, cy + 0.2 + 0.6 * h(1.7) - y, cz + 0.2 + 0.6 * h(3.1) - z); if (d < a) { b = a; a = d; id = h(5.3); } else if (d < b) b = d; } return { seam: b - a, block: id }; }
export interface Build { /** Blocks it is broken into: how deep the steps between them are, and how large they are. */ blocks?: readonly [number, number]; /** Half as thick as usual: 0.5; a bear: 1.5. */ thick?: number; belly?: number; arm?: number; leg?: number; hand?: number; step?: number; rough?: readonly [number, number]; beds?: number; k?: number; extra?: readonly Bone[]; noLegs?: boolean; seed?: number }
const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a: P3): number => Math.hypot(...a) || 1, unit = (a: P3): P3 => { const l = len(a); return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const lerp3 = (a: P3, b: P3, t: number): P3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** A hand with four fingers and a thumb: from the wrist along `d`. `side`: which way the thumb is. `s` its size. */
export function handBones(w: P3, d: P3, side: P3, s: number, bend: number): Bone[] {
  const D = unit(d), S0 = unit(side), n = unit(cross(D, S0)), S = unit(cross(n, D)), down: P3 = n[1] > 0 ? [-n[0], -n[1], -n[2]] : n, palm = add(w, D, s * 0.55), out: Bone[] = [[w, add(palm, S, s * 0.18), s * 0.42, s * 0.46], [w, add(palm, S, -s * 0.22), s * 0.4, s * 0.42]];
  for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 0.31 * s, a = add(add(w, D, s * 0.9), S, -u), l = s * [0.62, 0.72, 0.68, 0.5][i]!, d1 = unit(add(add(D, S, -u / s * 0.35), down, bend * 0.8)), b = add(a, d1, l), d2 = unit(add(D, down, 0.25 + bend * 2.2)), c = add(b, d2, l * 0.8); out.push([a, b, s * 0.19, s * 0.17], [b, c, s * 0.17, s * 0.13]); }
  const t = add(add(w, D, s * 0.35), S, s * 0.42), t2 = add(add(t, S, s * 0.42), D, s * 0.35), t3 = add(add(t2, D, s * 0.45), down, s * 0.2 * (1 + bend)); out.push([t, t2, s * 0.22, s * 0.19], [t2, t3, s * 0.19, s * 0.15]); return out;
}
/** The body of somebody without his head. */
export function figure(j: Joints, o: Build = {}): Mass {
  const fine: Bone[] = [], w = o.thick ?? 1, aw = w * (o.arm ?? 1), lw = w * (o.leg ?? 1), hs = 9.5 * (o.hand ?? 1), b: Bone[] = [[j.pelvis, lerp3(j.pelvis, j.chest, 0.55), 15 * w, 15.5 * w], [lerp3(j.pelvis, j.chest, 0.5), j.chest, 15.5 * w, 17 * w], [j.chest, j.neck, 15 * w, 8.5 * w], [j.neck, j.head, 8.5 * w, 9 * w], [add(j.shoulder[0], [-3, -2, 0]), add(j.shoulder[1], [3, -2, 0]), 9.5 * w, 9.5 * w]];
  if (o.belly) b.push([add(lerp3(j.pelvis, j.chest, 0.2), [0, 0, 5 * w]), add(lerp3(j.pelvis, j.chest, 0.45), [0, 0, 6 * w]), 15 * w * o.belly, 13 * w * o.belly]);
  for (const s of [0, 1] as const) {
    const sh = j.shoulder[s], el = j.elbow[s], ha = j.hand[s], d = sub(ha, el), f = j.fingers?.[s] ?? d, m = lerp3(sh, el, 0.45), q = lerp3(el, ha, 0.35);
    b.push([sh, m, 9.2 * aw, 8.2 * aw], [m, el, 8.2 * aw, 6.2 * aw], [el, q, 6.4 * aw, 7.8 * aw], [q, ha, 7.8 * aw, 5.0 * aw]); fine.push(...handBones(ha, f, [s ? 1 : -1, 0.2, 0.6], hs, j.bend?.[s] ?? 0.3));
    if (o.noLegs) continue; const hi = j.hip[s], kn = j.knee[s], an = j.ankle[s], calf = lerp3(kn, an, 0.4), toe = j.toe?.[s] ?? add(an, [s ? -3 : 3, -1.5, 15]);
    b.push([hi, kn, 11.5 * lw, 8.2 * lw], [kn, calf, 8 * lw, 8.6 * lw], [calf, an, 8.6 * lw, 5.6 * lw], [an, lerp3(an, toe, 0.7), 6 * lw, 5.6 * lw]);
    for (const k of [-1, 0, 1]) { const dir = unit(sub(toe, an)), sd = unit(cross(dir, [0, 1, 0])); b.push([add(lerp3(an, toe, 0.6), sd, k * 4.2 * lw), add(add(toe, sd, k * 5.4 * lw), dir, k === 0 ? 2 : 0), 3.6 * lw, 2.7 * lw]); }
  }
  if (j.tail) for (let i = 0; i < j.tail.length - 1; i++) b.push([j.tail[i]!, j.tail[i + 1]!, mix(6, 1.6, i / (j.tail.length - 1)) * w, mix(6, 1.6, (i + 1) / (j.tail.length - 1)) * w]);
  b.push(...(o.extra ?? [])); const [much, size] = o.rough ?? [0.9, 13], beds = o.beds ?? 0, sd = (o.seed ?? 1) * 7.3;
  const [deep, wide] = o.blocks ?? [0, 14], K = o.k ?? 5, lines = (l: readonly Bone[]) => l.map(([p, q, ra, rb]) => { const d = sub(q, p); return { p, d, l: Math.max(1e-6, d[0] ** 2 + d[1] ** 2 + d[2] ** 2), ra, rb }; }), A = lines(b), F = lines(fine), near = (l: ReturnType<typeof lines>, x: number, y: number, z: number, k: number): number => { let v = -1e9; for (const n of l) { const px = x - n.p[0], py = y - n.p[1], pz = z - n.p[2], t = Math.min(1, Math.max(0, (px * n.d[0] + py * n.d[1] + pz * n.d[2]) / n.l)), q = mix(n.ra, n.rb, t) - Math.hypot(px - n.d[0] * t, py - n.d[1] * t, pz - n.d[2] * t); v = v < -1e8 ? q : join(v, q, k); } return v; };
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const [p, q, ra, rb] of [...b, ...fine]) for (const [c, rr] of [[p, ra], [q, rb]] as const) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i]!, c[i]! - rr - 6); hi[i] = Math.max(hi[i]!, c[i]! + rr + 6); }
  return mass([lo[0]!, lo[1]!, lo[2]!], [hi[0]!, hi[1]!, hi[2]!], o.step ?? 1, (x, y, z) => {
    let v = near(A, x, y, z, K); if (F.length && v < 6) { const h = near(F, x, y, z, 0.8); v = join(v, h, 1.6); if (h > -3) return v + 0.25 * soft(x / 3, y / 3 + sd, z / 3); } if (Math.abs(v) > much * 5 + deep * 2) return v;
    v += much * (crest(x / size + sd, y / size, z / size, 4) - 0.55) * 2.6 + (beds ? beds * soft(x / 60, y / 3.1 + 0.4 * soft(x / 22, sd, z / 22), z / 60) : 0);
    if (deep) { const q = joints(x / wide + 0.35 * soft(x / wide, sd, z / wide), y / (wide * 0.72) + 0.3 * soft(x / wide, y / wide, sd), z / wide); v += deep * ((q.block - 0.5) * 1.1 - 1.5 * smooth(0.16, 0.0, q.seam)); } return v; }, 1.4);
}
const ell = (x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): number => (1 - Math.hypot((x - cx) / rx, (y - cy) / ry, (z - cz) / rz)) * Math.min(rx, ry, rz);
const cap = (x: number, y: number, z: number, a: P3, b: P3, ra: number, rb = ra): number => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz))); return mix(ra, rb, t) - Math.hypot(px - dx * t, py - dy * t, pz - dz * t); };
/** The head of a troll, about 2 high: a brow like a ledge, a nose like a root, ears, two teeth. Looks to +z. `open` 0..1: its eyes; `jaw`: its mouth. */
export function trollHead(o: { step?: number; open?: number; jaw?: number; seed?: number; nose?: number } = {}): { mass: Mass; eyes: P3[]; teeth: [P3, P3, P3][] } {
  const jw = (o.jaw ?? 0.2) * 0.35, N = o.nose ?? 1, sd = (o.seed ?? 1) * 3.7, lid = 1 - 0.62 * (o.open ?? 1);
  const m = mass([-2.0, -1.75, -1.3], [2.0, 1.45, 2.25], o.step ?? 0.05, (x, y, z) => {
    const s = Math.abs(x); let v = ell(x, y, z, 0, 0.18, -0.08, 0.92, 0.92, 0.95);
    v = join(v, ell(x, y, z, 0, -0.35, 0.28, 0.9, 0.6, 0.74), 0.4); v = join(v, cap(s, y, z, [0, 0.42, 0.82], [0.66, 0.36, 0.60], 0.21, 0.23), 0.16);
    v = join(v, cap(s, y, z, [0.6, -0.14, 0.62], [0.42, -0.24, 0.80], 0.27, 0.22), 0.22); v = join(v, cap(s, y + jw, z, [0, -0.86, 0.78], [0.42, -0.80, 0.66], 0.25, 0.27), 0.3);
    v = join(v, cap(x, y, z, [0, 0.30, 0.86], [0, -0.06, 1.25 * (0.6 + 0.4 * N)], 0.17, 0.26), 0.14); v = join(v, cap(x, y, z, [0, -0.06, 1.25 * (0.6 + 0.4 * N)], [0, -0.42, 1.38 * (0.6 + 0.4 * N)], 0.26, 0.33), 0.12); v = join(v, cap(s, y, z, [0.18, -0.34, 1.14], [0.30, -0.36, 1.12], 0.16, 0.17), 0.1);
    // Ears: broad leaves, hollow in front, torn at the edge.
    { const ex = s - 0.88, a = cap(s, y, z, [0.82, 0.12, 0.02], [1.72, 0.46, -0.42], 0.34, 0.05), thin = 0.12 - Math.abs((z + 0.02) + ex * 0.42); v = join(v, Math.min(a, thin + 0.02), 0.14); }
    v = cut(v, -ell(s, y, z, 0.37, 0.10, 0.93, 0.235, 0.17 , 0.3), 0.06); const my = y + 0.60 + jw * 0.4 - 0.14 * s * s; v = cut(v, -(Math.min(0.045 + jw * 0.5 - Math.abs(my), 0.72 - s, z - 0.5)), 0.07);
    v = join(v, cap(s, y, z, [0.18, 0.10 + 0.20 * (1 - lid), 0.80], [0.56, 0.08 + 0.18 * (1 - lid), 0.72], 0.085 + 0.13 * lid, 0.08 + 0.12 * lid), 0.05);
    return v + 0.055 * (crest(x * 2.1 + sd, y * 2.1, z * 2.1, 4) - 0.55) * 1.6 + 0.012 * soft(x * 9, y * 9 + sd, z * 9);
  }, 1.5);
  return { mass: m, eyes: [[0.37, 0.09, 0.745], [-0.37, 0.09, 0.745]], teeth: [[[0.40, -0.66 - jw, 0.92], [0.44, -0.42, 1.04], [0.40, -0.22, 1.05]], [[-0.36, -0.66 - jw, 0.93], [-0.42, -0.48, 1.05], [-0.39, -0.32, 1.06]]] };
}
/** The head of one of the Sitters, 2 high without its crown: long, closed, worn by the weather, with a crown of standing stones. */
export function sitterHead(o: { step?: number; seed?: number; crown?: number; worn?: number } = {}): Mass {
  const sd = (o.seed ?? 1) * 5.1, bl = 0.022, n = o.crown ?? 7, r = dice(sd * 9), stones = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, h = r() < 0.24 ? 0.05 : 0.28 + 0.42 * r(), w = 0.13 + 0.045 * r(); return { a: [Math.sin(a) * 0.55, 0.62, Math.cos(a) * 0.62 - 0.05] as P3, b: [Math.sin(a) * 0.62 + 0.06 * (r() - 0.5), 0.95 + h, Math.cos(a) * 0.70 - 0.05] as P3, w }; });
  return mass([-1.1, -1.35, -1.1], [1.1, 2.05, 1.35], o.step ?? 0.045, (x, y, z) => {
    const s = Math.abs(x); let v = ell(x, y, z, 0, 0, 0, 0.74, 1.05, 0.80); v = join(v, ell(x, y, z, 0, -0.62, 0.30, 0.46, 0.44, 0.44), 0.25);
    v = join(v, cap(s, y, z, [0, 0.34, 0.74], [0.52, 0.27, 0.52], 0.15, 0.15), 0.10); v = join(v, cap(x, y, z, [0, 0.34, 0.78], [0, -0.22, 0.98], 0.10, 0.17), 0.10); v = join(v, cap(s, y, z, [0.40, -0.16, 0.56], [0.24, -0.5, 0.60], 0.17, 0.13), 0.2);
    v = cut(v, -cap(s, y, z, [0.18, 0.12, 0.80], [0.44, 0.10, 0.66], 0.115, 0.10), 0.06); v = cut(v, -(Math.min(0.03 - Math.abs(y + 0.55 + 0.05 * s), 0.30 - s, z - 0.4)), 0.04); v = join(v, cap(s, y, z, [0.74, 0.14, -0.02], [0.72, -0.24, 0.04], 0.13, 0.09), 0.06);
    for (const q of stones) { const u = (y - q.a[1]) / (q.b[1] - q.a[1]), cx = mix(q.a[0], q.b[0], u), cz = mix(q.a[2], q.b[2], u), l = Math.hypot(cx, cz) || 1, ux = cx / l, uz = cz / l, px = x - cx, pz = z - cz, w = q.w * (1.5 - 0.35 * Math.max(0, u)), c = Math.min(w * 0.62 - Math.abs(px * ux + pz * uz), w - Math.abs(px * uz - pz * ux), q.b[1] - 0.25 * q.w - y + 0.5 * (px * uz - pz * ux) * (q.w > 0.145 ? 1 : -1), y - q.a[1] + 0.3); if (c > -0.4) v = join(v, c, 0.04); }
    if (Math.abs(v) < 0.3) { const q = joints(x * 2.0 + sd, y * 2.7, z * 2.0); v += bl * ((q.block - 0.5) * 0.9 - 1.0 * smooth(0.14, 0, q.seam)); }
    return v + (o.worn ?? 1) * (0.030 * (crest(x * 1.7 + sd, y * 1.7, z * 1.7, 4) - 0.55) + 0.014 * soft(x * 0.6, y * 9.5 + 0.7 * soft(x * 2, sd, z * 2), z * 0.6));
  }, 1.4);
}

/** Puts what was made round 0 where a head is. */
export function headed(at: P3, look: readonly [number, number, number], s: number): THREE.Matrix4 { return new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(-look[1], look[0], look[2], 'YXZ')), new THREE.Vector3(s, s, s)); }
export interface Statue { group: THREE.Group; /** Its skin as one sees it, in its own metres: to plant on, to stand on. */ skins: THREE.BufferGeometry[]; eyes: P3[]; body: Mass }
export interface Hide { rock: string; rock2: string; rock3: string; moss: string; moss2: string; /** How much of it is overgrown, 0..1. */ green?: number; tex?: number; bands?: number; /** Where it has been wetted again and again, and has gone dark: places and how far round them, in its own metres. */ stain?: readonly (readonly [at: P3, r: number])[] }
const STAIN = new THREE.Color('#3a100c');
/** Paint for old stone that has things growing on it. `size`: metres of its patches. */
export function weathered(m: Mass, h: Hide, size: number, far: number): Wear {
  const A = new THREE.Color(h.rock), B = new THREE.Color(h.rock2), C = new THREE.Color(h.rock3), G = new THREE.Color(h.moss), H = new THREE.Color(h.moss2), t = new THREE.Color(), g = h.green ?? 0.5, b = h.bands ?? size * 0.6;
  return (p, n, out) => { const a = fbm(p.x / size, p.y / size, p.z / size, 3), f = soft(p.x / (size * 0.18), p.y / (size * 0.18), p.z / (size * 0.18)), sky = open(m, p, n, far), bed = soft(p.x / (size * 3), p.y / b + 0.5 * a, p.z / (size * 3)), wet = soft(p.x / (size * 0.16), p.y / (size * 2.2), p.z / (size * 0.16));
    out.copy(A).lerp(B, smooth(-0.35, 0.35, bed)).lerp(C, 0.7 * smooth(0.05, 0.5, a + 0.35 * f)).multiplyScalar((0.30 + 0.70 * sky) * (1 - 0.24 * smooth(0.1, 0.6, wet)) * (1 + 0.12 * f) * (1 - 0.2 * smooth(-0.1, -0.8, n.y)));
    if (h.stain) for (const [q, r] of h.stain) { const d = Math.hypot(p.x - q[0], (p.y - q[1]) * 0.8, p.z - q[2]) / r; if (d < 1.4) out.lerp(STAIN, 0.86 * smooth(1.25, 0.55, d + 0.35 * f - 0.25 * smooth(0.1, 0.6, wet) * smooth(0, 1, n.y < 0.5 ? 1 : 0))); } const k = (h.stain?.some(([q, r]) => Math.hypot(p.x - q[0], p.y - q[1], p.z - q[2]) < r) ? 0.15 : 1) * smooth(0.62 - 0.55 * g, 0.86 - 0.45 * g, n.y * 0.75 + 0.45 * a + 0.22 * f + 0.12); if (k > 0.02) { t.copy(G).lerp(H, smooth(-0.3, 0.4, f + a)).multiplyScalar((0.42 + 0.58 * sky) * (0.94 + 0.12 * f)); out.lerp(t, k); } return k > 0.6 ? 'moss' : 'stone'; };
}
/** Somebody of stone, whole: body, head, eyes. `s`: how many metres one of his 100 is. */
export function statue(j: Joints, head: Mass, headSize: number, hide: Hide, o: Build & { eyes?: readonly P3[]; eye?: string; eyeR?: number; teeth?: readonly [P3, P3, P3][]; ground?: Bone[] } = {}): Statue {
  const g = new THREE.Group(), b = figure(j, o), look = j.look ?? [0, 0, 0], at = headed(j.head, look, headSize), body = skin(b.geometry, weathered(b, hide, 20, 9), { tex: hide.tex ?? 5 }), h = skin(head.geometry, weathered(head, hide, 0.9, 0.5), { tex: (hide.tex ?? 5) / headSize });
  h.applyMatrix4(at); g.add(body, h); const eyes: P3[] = []; for (const e of o.eyes ?? []) { const p = new THREE.Vector3(...e).applyMatrix4(at); eyes.push([p.x, p.y, p.z]); const r = (o.eyeR ?? 0.125) * headSize, ball = solid(new THREE.SphereGeometry(r, 18, 14), (p, _n, c) => { c.set(o.eye ?? '#ff9a2a').lerp(new THREE.Color('#ffd070'), smooth(r * 0.75, r * 0.2, Math.hypot(p.x, p.y))); }, { glow: 1 }), black = solid(new THREE.SphereGeometry(r * 0.3, 12, 10).scale(0.62, 1.25, 1), paint('#2a1206')); ball.position.copy(p); black.position.copy(new THREE.Vector3(e[0] * 0.97, e[1] - 0.005, e[2] + (o.eyeR ?? 0.125) * 0.80).applyMatrix4(at)); g.add(ball, black); }
  for (const t of o.teeth ?? []) { const m = solid(limb(t, [0.085, 0.07, 0.015], 9, 5), paint('#d9cfae', '#a99c74', { size: 0.3 }), { surf: 'bone', coarse: 0.3 }); m.applyMatrix4(at); g.add(m); }
  const hs = head.geometry.clone().applyMatrix4(at); return { group: g, skins: [b.geometry, hs], eyes, body: b };
}
/** From a statue's own metres to those of the picture. */
export const stands = (at0: P3, yaw: number, s: number) => (p: P3): P3 => [at0[0] + (p[0] * Math.cos(yaw) + p[2] * Math.sin(yaw)) * s, at0[1] + p[1] * s, at0[2] + (p[2] * Math.cos(yaw) - p[0] * Math.sin(yaw)) * s];
/** Places on a skin that look up enough for something to grow there. `s`, `at`, `yaw`: how that thing stands in the picture. */
export function growing(skins: readonly THREE.BufferGeometry[], n: number, seed: number, o: { at?: P3; yaw?: number; s?: number; up?: number; tilt?: readonly [number, number]; ok?: (x: number, y: number, z: number, ny: number) => boolean } = {}): { at: P3; ny: number; k: number }[] {
  const r = dice(seed * 41 + 3), out: { at: P3; ny: number; k: number }[] = [], total = skins.reduce((a, g) => a + g.getAttribute('position').count, 0), s = o.s ?? 1, c = Math.cos(o.yaw ?? 0), d = Math.sin(o.yaw ?? 0), [ax, ay, az] = o.at ?? [0, 0, 0];
  for (let i = 0; i < n * 60 && out.length < n; i++) { let k = Math.floor(r() * total), g = skins[0]!; for (const q of skins) { const c0 = q.getAttribute('position').count; if (k < c0) { g = q; break; } k -= c0; } const p = g.getAttribute('position'), m = g.getAttribute('normal'); if (m.getY(k) < (o.up ?? 0.6)) continue; const x = p.getX(k) * s, y = p.getY(k) * s, z = p.getZ(k) * s, q: P3 = [ax + x * c + z * d, ay + y, az - x * d + z * c]; if (o.ok && !o.ok(...q, m.getY(k))) continue; out.push({ at: q, ny: m.getY(k), k: r() }); } return out;
}
/** A sheet of ground without what lies deeper than `y`: nothing under water hides the sky from what the water shows. */
export function above(m: THREE.Mesh, y: number): THREE.Mesh { const g = m.geometry as THREE.BufferGeometry, p = g.getAttribute('position'), I = g.index!, out: number[] = []; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2); if (Math.max(p.getY(a), p.getY(b), p.getY(c)) > y) out.push(a, b, c); } g.setIndex(out); return m; }
/** Where a wall is: the corner of it nearest to a height and a place along `axis`; `side` looks for the one furthest out that way. */
export function onWall(g: THREE.BufferGeometry, along: number, y: number, axis: 'x' | 'z' = 'z', room = 14): P3 { const p = g.getAttribute('position'); let best = 1e9, k = 0; for (let i = 0; i < p.count; i++) { const d = Math.hypot((axis === 'z' ? p.getZ(i) : p.getX(i)) - along, p.getY(i) - y); if (d < best) { best = d; k = i; } } void room; return [p.getX(k), p.getY(k), p.getZ(k)]; }
void fuse; export type { Plant, Tint, Surface };
