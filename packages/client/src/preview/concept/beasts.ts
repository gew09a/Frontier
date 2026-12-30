import * as THREE from 'three';
import { fuse, limb, mix, paint, smooth, soft, solid, type P3, type Tint } from './kit.ts';

/** Great beasts for concept pictures: large, simple forms in the material of the world. Each looks along +z and stands on y 0 or hangs round it. */
const C = (c: Tint): THREE.Color => (typeof c === 'string' ? new THREE.Color(c) : c.clone());
/** One feather: from `p` along `d`, broad in `s`. */
function feather(p: THREE.Vector3, d: THREE.Vector3, s: THREE.Vector3, long: number, wide: number, a: Tint, b: Tint, bars: Tint, drop = 0): THREE.Mesh {
  const N = 6, pos: number[] = [], idx: number[] = [], n = new THREE.Vector3().crossVectors(d, s).normalize(), q = new THREE.Vector3(), A = C(a), B = C(b), K = C(bars), at: number[] = []; for (let i = 0; i <= N; i++) { const t = i / N, w = wide * Math.sin(Math.PI * Math.min(1, 0.16 + 0.80 * t) ** 0.8) ** 0.6 * (i === N ? 0.25 : 1); for (const k of [-0.5, 0, 0.5]) { q.copy(p).addScaledVector(d, long * t).addScaledVector(s, w * k).addScaledVector(n, (k === 0 ? 0.09 * wide : 0) - drop * long * t * t); pos.push(q.x, q.y, q.z); at.push(t); } } for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { const u = i * 3 + k; idx.push(u, u + 1, u + 3, u + 1, u + 4, u + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); let i = 0; return solid(g, (_p, _n, out) => { const t = at[i++]!; out.copy(A).lerp(B, t); if (Math.floor(t * 6 + 0.2) % 2 === 1) out.lerp(K, 0.55); }, { both: true });
}
/** The Owl of the Crowns, gliding: 1 from wing to wing at s 1, so s is its span in metres. */
export function owl(): THREE.Mesh {
  const parts: THREE.Mesh[] = [], V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z), cream = '#fff4dc', tan = '#d9ad70', dark = '#7a4f2c';
  for (const s of [-1, 1]) {
    const bone = new THREE.CatmullRomCurve3([V(s * 0.05, 0.02, 0.05), V(s * 0.16, 0.055, 0.085), V(s * 0.30, 0.05, 0.075), V(s * 0.40, 0.035, 0.035)]);
    for (const [row, n, long, wide, lift, a, b] of [[0, 19, 0.20, 0.046, 0, tan, cream], [1, 17, 0.125, 0.044, 0.006, '#c08a50', '#f0d3a0'], [2, 15, 0.075, 0.040, 0.012, dark, '#d9ad70'], [3, 13, 0.04, 0.034, 0.016, '#6b4426', '#b98650']] as const) for (let i = 0; i < n; i++) {
      const t = i / (n - 1), p = bone.getPoint(t * 0.98 + 0.01), hand = smooth(0.5, 1, t), w = mix(0.0, 1.32, hand ** 1.3), d = V(s * Math.sin(w), -0.05 + 0.10 * hand * (row === 0 ? 1 : 0.3), -Math.cos(w)).normalize(), side = V(Math.cos(w), 0, s * Math.sin(w)).normalize(); p.y += lift; parts.push(feather(p, d, side, long * (0.82 + 0.35 * hand) * (t < 0.12 ? 0.8 : 1), wide * (row === 0 && hand > 0.6 ? 0.82 : 1), a, b, dark, row === 0 ? -0.05 * hand : 0.12)); }
    parts.push(solid(limb([[s * 0.04, 0.02, 0.05], [s * 0.16, 0.058, 0.088], [s * 0.30, 0.053, 0.078], [s * 0.41, 0.037, 0.035]], [0.035, 0.026, 0.018, 0.008], 7, 5), paint(dark, tan, { size: 0.03 })));
    // Feet drawn up under it.
    parts.push(solid(limb([[s * 0.03, -0.045, -0.05], [s * 0.034, -0.075, -0.075], [s * 0.034, -0.07, -0.11]], [0.018, 0.012, 0.006], 6, 4), paint(cream, tan, { size: 0.02 })));
  }
  const body = new THREE.SphereGeometry(1, 22, 16); body.scale(0.062, 0.058, 0.15); parts.push(solid(body, (p, n, out) => { const sc = Math.sin(p.z * 260) * Math.cos(Math.atan2(p.x, -p.y) * 9 + Math.floor(p.z * 82) * 1.57); out.set(n.y > 0.25 ? '#a87542' : cream).lerp(C(dark), smooth(0.35, 0.8, sc) * 0.6); }, { bump: [0.003, 0.02] }));
  for (let i = 0; i < 9; i++) { const w = mix(-0.55, 0.55, i / 8); parts.push(feather(V(Math.sin(w) * 0.03, 0.01 - 0.004 * Math.abs(i - 4), -0.11), V(Math.sin(w), -0.06, -Math.cos(w)).normalize(), V(Math.cos(w), 0, Math.sin(w)), 0.15, 0.042, tan, cream, dark, 0.05)); }
  const h: P3 = [0, 0.028, 0.155]; { const head = new THREE.SphereGeometry(1, 22, 16); head.scale(0.068, 0.060, 0.055); head.translate(...h); parts.push(solid(head, (p, _n, out) => { out.set('#a87542').lerp(C(dark), smooth(0, 0.5, soft(p.x * 60, p.y * 60, p.z * 60)) * 0.6); }, { bump: [0.002, 0.015] })); }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 22; i++) { const w = (i / 22) * Math.PI * 2, o = V(h[0] + s * 0.027, h[1] + 0.002, h[2] + 0.047); parts.push(feather(o.clone().add(V(Math.cos(w) * 0.010, Math.sin(w) * 0.010, 0.004)), V(Math.cos(w), Math.sin(w), -0.35).normalize(), V(-Math.sin(w), Math.cos(w), 0), 0.034, 0.014, '#fffaf0', '#e7c48c', '#fffaf0')); }
    parts.push(solid(new THREE.SphereGeometry(0.0135, 12, 10).translate(h[0] + s * 0.027, h[1] + 0.003, h[2] + 0.052), paint('#ffb52e'), { glow: 0.9 }), solid(new THREE.SphereGeometry(0.0078, 10, 8).translate(h[0] + s * 0.0275, h[1] + 0.003, h[2] + 0.0605), paint('#1a0f0a')));
    parts.push(feather(V(s * 0.040, h[1] + 0.044, h[2] + 0.012), V(s * 0.62, 0.75, -0.25).normalize(), V(0.6, -s * 0.5, 0.6).normalize(), 0.062, 0.022, dark, '#d9ad70', dark));
  }
  parts.push(solid(new THREE.ConeGeometry(0.0085, 0.028, 8).rotateX(2.5).translate(h[0], h[1] - 0.012, h[2] + 0.060), paint('#5a4632', '#2c2018', { size: 0.02 }))); return fuse(parts);
}
