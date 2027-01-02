import { mulberry32 } from '@frontier/shared';
import { block, clump, join, loft, rock, tube, xf, type Facet, type Poly, type V3 } from '../../materials/geo/index.ts';
import { part, type Prop } from '../../env/kit/prop.ts';
import { OAK_TIPS } from './oakTips.ts';

const ASHLAR = ['#7f7b74', '#736f6a', '#8c877d', '#686561'], BONE = '#b9ab8a', BONE_DARK = '#8d7d5f', COPPER = ['#8f3d1c', '#a8541f', '#b87a26', '#7a2d18', '#c08a30'];
/** One antler of the giant stag: the beam goes out, back and up, and from it seven tines. `k`: how large; 1 is thirteen metres high. Grows from nought, for the left side; the right one is mirrored. */
function antler(k: number, r: () => number, broken = 9): Poly {
  const beam: V3[] = [[0, 0, 0], [2.2, 1.0, -0.6], [5.0, 2.9, -1.4], [7.4, 5.8, -1.7], [8.5, 9.0, -1.1], [8.3, 11.6, 0.1], [7.2, 13.8, 1.2]], list: Poly[] = [], up = (p: V3): V3 => [p[0] * k, p[1] * k, p[2] * k];
  list.push(tube(beam.slice(0, broken).map(up), [0.74, 0.66, 0.60, 0.54, 0.46, 0.33, 0.07].slice(0, broken).map((v) => v * k), 8));
  for (const [i, tip, th] of [[1, [2.9, 2.4, 3.6], 0.36], [2, [5.4, 6.6, 2.0], 0.38], [3, [6.0, 10.2, 0.9], 0.36], [3, [10.9, 8.2, 0.3], 0.34], [4, [11.7, 12.4, 0.2], 0.32], [5, [10.3, 14.9, 0.9], 0.26], [5, [5.6, 15.1, 0.2], 0.24]] as const) {
    if (i >= broken - 1) continue; const a = beam[i]!, t = tip as V3, m: V3 = [(a[0] * 0.5 + t[0] * 0.5) + (t[0] - a[0]) * 0.14, a[1] * 0.56 + t[1] * 0.44, (a[2] + t[2]) / 2 - 0.35 + (r() - 0.5) * 0.3]; list.push(tube([a, m, t].map(up as (p: readonly [number, number, number]) => V3), [th * k, th * k * 0.72, 0.05 * k], 7));
  }
  return join(...list);
}
/** The skull between them, seven metres from crown to nose, looking down on whoever comes. */
function skull(k: number): Prop {
  const s = (v: number): number => v * k, head = loft([{ y: s(-5.0), rx: s(0.55), rz: s(0.5), sq: 0.3, z: s(1.5) }, { y: s(-4.2), rx: s(0.86), rz: s(0.66), sq: 0.35, z: s(1.25) }, { y: s(-2.4), rx: s(0.88), rz: s(0.84), sq: 0.3, z: s(0.75) }, { y: s(-0.9), rx: s(1.34), rz: s(1.12), sq: 0.3, z: s(0.3) }, { y: s(0.5), rx: s(1.56), rz: s(1.25), sq: 0.25 }, { y: s(1.6), rx: s(1.05), rz: s(0.95), sq: 0.2, z: s(-0.25) }, { y: s(1.95), rx: s(0.3), rz: s(0.3), z: s(-0.3) }], { n: 14 }), r = mulberry32(5), hole = (x: number, y: number, z: number, a: number, b: number): Poly => xf(rock(r, 1, { detail: 1, cuts: 0, rough: 0.05, squash: [s(a), s(b), s(0.55)] }), { p: [s(x), s(y), s(z)] });
  return [part(head, { c: (f: Facet) => (f.g % 4 === 0 ? BONE_DARK : BONE), v: 0.07, top: 0.12, surf: 'bone', crease: 50 }), part(join(hole(-0.98, -0.5, 1.0, 0.5, 0.62), hole(0.98, -0.5, 1.0, 0.5, 0.62), hole(-0.32, -4.0, 1.75, 0.22, 0.6), hole(0.32, -4.0, 1.75, 0.22, 0.6)), { c: '#1d1712', v: 0.02, top: 0 })];
}
const mirrored = (p: Poly): Poly => { const q = xf(p, { s: [-1, 1, 1] }); return q; };
export function stagHead(k: number, broken = 9): Prop { const r = mulberry32(Math.round(k * 50) + broken); return [...skull(k * 0.72), part(join(xf(antler(k, r), { p: [0.7 * k, 1.0 * k, -0.2 * k] }), xf(mirrored(antler(k, r, broken)), { p: [-0.7 * k, 1.0 * k, -0.2 * k] })), { c: (f: Facet) => (f.ny > 0.3 ? '#a99a7a' : f.g % 5 === 1 ? '#6f5f47' : '#8f7f61'), v: 0.08, top: 0.16, surf: 'bone', crease: 50 })]; }

/** A wall of hewn stone from a to b, in pieces of three metres, each as high as `high` says there; where `window` says so there is a tall opening in it. */
function wall(out: { stone: Poly[]; trim: Poly[] }, r: () => number, a: readonly [number, number], b: readonly [number, number], thick: number, high: (t: number) => number, window: (i: number) => boolean): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 2.6), w = l / n, yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, h = high(t) + (r() - 0.5) * 1.3, at = (p: Poly, y: number, dx = 0): Poly => xf(p, { p: [x + Math.cos(yaw) * dx, y, z - Math.sin(yaw) * dx], r: [0, yaw, 0] });
    if (window(i) && h > 9) { out.stone.push(at(block(w + 0.06, 8.2, thick, { y0: -5 }), 0)); for (const s of [-1, 1]) out.stone.push(at(block(0.62, h - 3.2, thick, { y0: 0 }), 3.2, s * (w / 2 - 0.31))); out.stone.push(at(block(w + 0.04, h - 8.6, thick, { y0: 0 }), 8.6)); out.trim.push(at(block(w * 0.62, 0.34, thick + 0.5), 3.3), at(xf(block(0.42, 2.0, thick + 0.3), { r: [0, 0, 0.62] }), 8.1, -0.52), at(xf(block(0.42, 2.0, thick + 0.3), { r: [0, 0, -0.62] }), 8.1, 0.52)); }
    else { out.stone.push(at(block(w + 0.06, h + 5, thick, { y0: -5 }), 0)); if (r() < 0.6) out.stone.push(at(block(w * (0.3 + r() * 0.4), 0.9 + r() * 0.9, thick * 0.92, { y0: 0 }), h - 0.1, (r() - 0.5) * w * 0.5)); }
    if (i % 3 === 0) out.stone.push(at(block(1.3, Math.min(h, 9.5) * 0.86 + 5, thick + 1.9, { y0: -5, tz: 0.55 }), 0));
    if (r() < 0.55) for (let q = 0; q < 2; q++) out.stone.push(xf(rock(r, 0.5 + r() * 0.8, { detail: 0, cuts: 6, depth: 0.6, squash: [1.2, 0.8, 1] }), { p: [x + (r() - 0.5) * 5, 0.2 + (r() - 0.5) * 0.6, z + (r() - 0.5) * 7], r: [r(), r() * 6, 0] }));
  }
}
/** What is left of the kings' lodge: a hall sixty metres long without a roof, its frames black from fire, creeper red on its walls, and the gate. Its length is x, the gate looks to +z; the ground is y = 0 at its middle. `lie`: how much higher or lower the ground is at a spot. */
export function lodge(lie: (x: number, z: number) => number): Prop {
  const r = mulberry32(4021), at = { stone: [] as Poly[], trim: [] as Poly[] }, H = 13, dip = (t: number, c: number, w: number, d: number): number => d * Math.exp(-(((t - c) / w) ** 2)), HX = 31, HZ = 11.5, T = 2.2;
  const edge = (a: readonly [number, number], b: readonly [number, number]) => (t: number): number => Math.min(0, lie(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t));
  wall(at, r, [-HX, -HZ], [HX, -HZ], T, (t) => H - dip(t, 0.68, 0.10, 9) - dip(t, 0.30, 0.05, 4), (i) => i % 3 === 1); wall(at, r, [-HX, HZ], [-5.4, HZ], T, (t) => H - dip(t, 0.12, 0.14, 6), (i) => i % 3 === 1); wall(at, r, [5.4, HZ], [HX, HZ], T, (t) => H - dip(t, 0.62, 0.13, 8.5), (i) => i % 3 === 2);
  const gable = (whole: number) => (t: number): number => H + Math.max(0, 1 - Math.abs(t - 0.5) * 2) * 12.5 - Math.max(0, (t - whole) * 46); wall(at, r, [-HX, HZ], [-HX, -HZ], T, gable(1), (i) => i === 2 || i === 4 || i === 6); wall(at, r, [HX, -HZ], [HX, HZ], T, gable(0.56), (i) => i === 2 || i === 4); void edge;
  // The gate: two piers as thick as houses and a beam of stone from one to the other.
  for (const s of [-1, 1]) { at.stone.push(xf(block(5.4, 20.5, 6.2, { y0: -5, tx: 0.94, tz: 0.94 }), { p: [s * 7.2, 0, 15.5] }), xf(block(6.1, 1.0, 6.9), { p: [s * 7.2, 15.6, 15.5] }), xf(block(6.0, 7.0, 6.8, { y0: -5 }), { p: [s * 7.2, 0, 15.5] })); for (let i = 0; i < 4; i++) at.stone.push(xf(block(1.2, 1.2 + r(), 1.4, { y0: 0 }), { p: [s * 7.2 + (i % 2 ? 2 : -2), 16, 15.5 + (i > 1 ? 2.2 : -2.2)] })); }
  at.stone.push(xf(block(10.4, 3.0, 4.4), { p: [0, 14.2, 15.9], r: [0, 0, 0.012] })); at.trim.push(xf(block(20.6, 0.8, 5.2), { p: [0, 16.0, 15.9] }));
  const beams: Poly[] = [], burnt: Poly[] = []; // crucks, from wall to wall; the middle ones have come down
  for (let i = 0; i < 9; i++) { const x = -25 + i * 6.2, whole = i < 4 || i === 8, list = whole ? beams : burnt; for (const s of [-1, 1]) if (whole || r() < 0.65) { const end = whole ? 1 : 0.3 + r() * 0.4, line: V3[] = [[x, 3.0, s * 10.1], [x, H - 0.5, s * 9.3], [x, H + 6.2, s * 4.9], [x, H + 11.6, 0]]; list.push(tube(whole ? line : line.slice(0, 3).map((p, k): V3 => (k === 2 ? [p[0], p[1] * (0.7 + end * 0.3), p[2] * 1.2] : p)), [0.62, 0.58, 0.5, 0.42], 6)); } if (whole) list.push(tube([[x, H + 4.6, -6.0], [x, H + 4.9, 0], [x, H + 4.6, 6.0]], [0.4, 0.42, 0.4], 6)); }
  beams.push(tube([[-30.5, H + 11.5, 0], [-18, H + 11.3, 0], [-5.5, H + 11.1, 0.2]], [0.46, 0.44, 0.38], 6)); for (const s of [-1, 1]) for (const k of [0.3, 0.62]) beams.push(tube([[-30.5, H + 11.6 * k, s * (9.6 - 9.4 * k)], [-6.5 + k * 3, H + 11.5 * k, s * (9.5 - 9.4 * k)]], [0.32, 0.28], 5)); burnt.push(tube([[2, 0.5, -3], [9, 3.4, 2.5], [14, 6.8, 7.5]], [0.5, 0.48, 0.4], 6), tube([[6, 0.4, 6], [13, 1.6, -2], [20, 1.0, -7]], [0.46, 0.42, 0.34], 6));
  // Creeper: where the wind does not reach, as red as the wood round it.
  const ivy: Poly = { p: [], f: [], g: [], uv: [], crease: 0 }; for (let i = 0; i < 40; i++) { const back = i % 2 === 0, x = -29 + r() * 58; if (!back && Math.abs(x) < 11) continue; const y = 1 + r() * 9.5, s = 1.5 + r() * 1.7; clump(r, 'bigleaf', [x, y, (back ? -HZ - 1.1 : HZ + 1.1)], [s * 1.2, s * 1.3, 0.8], 9, 2.3, ivy); } for (const s of [-1, 1]) for (let i = 0; i < 6; i++) clump(r, 'bigleaf', [s * (7.2 + (r() - 0.5) * 5), 2 + i * 2.4, 18.6], [1.8, 1.9, 0.7], 9, 2.3, ivy);
  const heads = (p: Prop, t: { p: V3; r?: V3 }): Prop => p.map((q) => part(xf(q.poly, t), q.paint));
  return [
    part(join(...at.stone), { c: (f: Facet) => ASHLAR[(f.g * 7 + Math.floor(f.y / 1.3)) % 4]!, v: 0.10, top: 0.14, surf: 'brick', fade: [-1, 2.5, 0.72] }), part(join(...at.trim), { c: '#97917f', v: 0.08, top: 0.16, surf: 'stone' }), part(join(...beams), { c: '#4a3a2c', v: 0.12, top: 0.12, surf: 'timber' }), part(join(...burnt), { c: '#231d1a', v: 0.12, top: 0.06, surf: 'timber' }),
    part(ivy, { c: (f: Facet) => COPPER[f.g % 4]!, v: 0.14, top: 0.1, sway: () => 0.25 }), ...heads(stagHead(1.5), { p: [0, 20.5, 18.4], r: [0.10, 0, 0] }), ...heads(stagHead(0.72, 4), { p: [-32.4, H + 12.5, 0], r: [0, -Math.PI / 2, 0] }),
  ];
}
/** The leaves of the oak that is a bridge: round the ends of her boughs, gold in the middle and red outside. `v`: one of three heaps, so that what is behind one is not drawn. */
export function oakLeaves(v: number): Prop {
  const r = mulberry32(90 + v), out: Prop = [], tips = [...OAK_TIPS].sort((a, b) => a[0] - b[0]), n = Math.ceil(tips.length / 3);
  for (const [x, y, z, s] of tips.slice(v * n, v * n + n)) { const c = COPPER[Math.floor(r() * 5)]!; for (let k = 0; k < 4; k++) { const q: V3 = [x + (r() - 0.5) * s * 1.1, y + (r() - 0.3) * s * 0.7, z + (r() - 0.5) * s * 1.1], m = s * (0.46 + r() * 0.22); out.push(part(clump(r, k === 2 ? 'canopy' : 'broadleaf', q, [m, m * 0.62, m], 46, s * 0.33), { c: k === 1 ? COPPER[Math.floor(r() * 5)]! : c, v: 0.16, top: 0.22, round: [q[0], q[1] - m * 0.5, q[2]], sway: () => 0.16 })); } }
  return out;
}
