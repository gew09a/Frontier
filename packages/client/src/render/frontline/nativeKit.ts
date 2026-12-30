import { mulberry32, type Rng } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../materials/geo/index.ts';
import { vine } from '../env/kit/curve.ts';
import type { Detail } from '../env/kit/carpentry.ts';
import { part, type Prop } from '../env/kit/prop.ts';
import { banner, mask } from './empireKit.ts';

/**
 * What the Vhar build. They follow herds, and everything they own was an animal or a tree: whole trunks that cross over the ridge and are never
 * sawn off, hides laced over them, tusks at every door, and paint of three colours: the red of dried blood, chalk and soot. No white wall, no chimney, no straight edge.
 */
const TAU = Math.PI * 2;
const BARK: Paint = { c: (f) => (f.g % 5 === 2 ? '#4c3c2e' : f.g % 7 === 3 ? '#2c231c' : '#3b2f25'), v: 0.1, top: 0.12, fade: [-0.2, 1.6, 0.7], surf: 'bark' };
const POLE: Paint = { c: (f) => (f.g % 5 === 1 ? '#5b4837' : '#46382b'), v: 0.1, top: 0.12, surf: 'bark' };
const IVORY: Paint = { c: (f) => (f.y < 0.7 ? '#93866a' : '#cfc3a2'), v: 0.07, top: 0.1, surf: 'bone' }, BONE: Paint = { c: '#c6ba9a', v: 0.08, top: 0.12, surf: 'bone' };
const OCHRE: Paint = { c: '#76180f', glow: 0.06, v: 0.12, top: 0.05, surf: 'none' }, CHALK: Paint = { c: '#b9ad92', v: 0.09, top: 0.05, surf: 'none' }, SOOT: Paint = { c: '#241f1c', v: 0.06, top: 0, surf: 'none' }, DARK: Paint = { c: '#120e0b', v: 0, top: 0, surf: 'none' }, /** Boards in the shade of a roof: dark, and still boards. */ SHADE: Paint = { c: (f) => (f.g % 3 ? '#4b3a2a' : '#3f3023'), v: 0.12, top: 0.2, fade: [0, 9, 0.8], surf: 'timber' };
const LASH: Paint = { c: '#93794f', v: 0.12, surf: 'none' }, MUDDY: Paint = { c: (f) => (f.g % 4 === 1 ? '#5a4a38' : '#4b3e30'), v: 0.08, top: 0.08, surf: 'earth' }, SOD: Paint = { c: (f) => (f.g % 4 === 1 ? '#6c6a40' : '#575a38'), v: 0.08, top: 0.1, surf: 'turf' };
const EMBER: Paint = { c: '#ff9a3c', glow: 0.9, v: 0, top: 0, surf: 'none' }, COAL: Paint = { c: '#d8601e', glow: 0.75, v: 0.1, top: 0, surf: 'none' };
/** Hides come off different beasts: light, middling, dark, and one that has been painted. */
const HIDES: readonly Paint[] = ['#7d6548', '#63492f', '#46352a', '#6e1f15'].map((c): Paint => ({ c: (f) => (f.g % 6 === 2 ? shade(c, 0.86) : f.g % 9 === 4 ? shade(c, 1.1) : c), v: 0.07, top: 0.08, fade: [0, 1.4, 0.72], surf: 'cloth' }));
function shade(c: string, k: number): string { return `#${[1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('')}`; }

/** A sheet over any form, turned away from `inside`. */
function grid(at: (u: number, v: number) => V3, nu: number, nv: number, inside: V3): Poly {
  const p: number[] = [], f: number[] = [], g: number[] = []; for (let i = 0; i <= nu; i++) for (let k = 0; k <= nv; k++) p.push(...at(i / nu, k / nv));
  const P = (i: number): V3 => [p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!], m = (Math.floor(nu / 2) * (nv + 1)) + Math.floor(nv / 2), A = P(m), B = P(m + nv + 1), C = P(m + 1), e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], h = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [e[1]! * h[2]! - e[2]! * h[1]!, e[2]! * h[0]! - e[0]! * h[2]!, e[0]! * h[1]! - e[1]! * h[0]!], out = n[0]! * (A[0] - inside[0]) + n[1]! * (A[1] - inside[1]) + n[2]! * (A[2] - inside[2]) > 0; let id = 0;
  for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) { const a = i * (nv + 1) + k, b = a + nv + 1; if (out) f.push(a, b, b + 1, a, b + 1, a + 1); else f.push(a, b + 1, b, a, a + 1, b + 1); g.push(id, id); id++; } return { p, f, g, crease: 60 };
}
/** Hides laced over a frame: each a sheet of its own, the upper ones over the lower ones, every hem somewhere else. `at(u, v, off)`: along, from the hem up, so far off the frame. */
function hides(r: Rng, across: number, tiers: number, at: (u: number, v: number, off: number) => V3, inside: V3, d: Detail, /** Pieces of a hide each way: walls that hang straight need fewer. */ fine = 4): Prop {
  const by: Poly[][] = [[], [], [], []];
  for (let t = 0; t < tiers; t++) for (let i = 0; i < across; i++) {
    const u0 = i / across - (d ? 0 : 0.012), u1 = (i + 1) / across + (d ? 0 : 0.012), v0 = Math.max(0, t / tiers - (t ? 0.1 + r() * 0.06 : 0)), v1 = (t + 1) / tiers, off = t * 0.07 + (i % 2) * 0.035, a = r() * 6, q = r(), k = q < 0.3 ? 0 : q < 0.68 ? 1 : q < 0.92 ? 2 : 3;
    by[k]!.push(grid((u, v) => { const hem = v < 0.01 ? 0.035 * Math.sin(u * 7 + a) + 0.03 * Math.sin(u * 15 + a * 2) : 0, sag = d ? 0 : 0.11 * Math.sin(u * Math.PI) * Math.sin(Math.min(1, v) * Math.PI); return at(u0 + (u1 - u0) * u, Math.max(0, v0 + hem + (v1 - v0) * v), off - sag + (v < 0.01 ? 0.05 : 0)); }, d ? 1 : fine, d ? 1 : fine, inside));
  }
  return by.flatMap((l, k) => (l.length ? [part(join(...l), HIDES[k]!)] : []));
}
/** Thin and round, hung or laid: from `a` to `b`. */
const pole = (a: V3, b: V3, w: number, w1 = w * 0.6, n = 7): Poly => tube([a, [(a[0] + b[0]) / 2 + w * 0.35, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - w * 0.3], b], [w, (w + w1) / 2, w1], n);
const tusk = (line: readonly V3[], w: number, d: Detail): Poly => { const k = line.length - 1, rs = line.map((_, i) => w * (1 - (i / k) ** 1.7 * 0.94)); return d ? tube(line, rs, 5) : vine(line, rs, 9, 4); };
/** The skull of an ox, or of what oxen were made after. Looks along +z; `s`: its width from horn to horn is about 2.6 times that. */
function skull(at: V3, s: number, d: Detail, o: { tilt?: number; yaw?: number } = {}): Prop {
  const to = (p: Poly): Poly => xf(p, { s, p: at, r: [o.tilt ?? 0.18, o.yaw ?? 0, 0] });
  const head = loft([{ y: -0.98, rx: 0.17, rz: 0.13, z: 0.2 }, { y: -0.78, rx: 0.23, rz: 0.19, z: 0.17 }, { y: -0.36, rx: 0.24, rz: 0.24, z: 0.1 }, { y: 0.02, rx: 0.43, rz: 0.31, z: 0 }, { y: 0.28, rx: 0.36, rz: 0.24, z: -0.06 }], { n: d ? 6 : 12 }), horns = [-1, 1].map((q) => tusk([[q * 0.34, 0.14, -0.02], [q * 0.82, 0.12, 0.06], [q * 1.2, 0.46, 0.12], [q * 1.24, 0.98, 0.1]], 0.15, d));
  const out: Prop = [part(to(join(head, ...horns)), BONE)]; if (!d) out.push(part(to(join(...[-1, 1].flatMap((q) => [xf(rock(mulberry32(3), 0.115, { detail: 1, cuts: 0, squash: [1, 0.8, 0.6] }), { p: [q * 0.25, -0.1, 0.27] }), xf(block(0.05, 0.17, 0.05), { p: [q * 0.08, -0.78, 0.33], r: [0, 0, q * 0.2] })]))), DARK)); return out;
}
/** A way into the light: drawn as a sheet, because a block that shines is a window to whoever carves. Wider below. */
const mouth = (at: V3, w: number, h: number, back = 0): Poly => grid((u, v) => { const k = 1 - 0.34 * v ** 1.6; return [at[0] + (u * 2 - 1) * (w / 2) * k, at[1] + v * h * (1 - 0.12 * Math.abs(u * 2 - 1) ** 2), at[2] - v * h * back]; }, 6, 4, [at[0], at[1] + h / 2, at[2] - 4]);
/** Cut into strips below, and it stirs. */
const rag = (at: V3, w: number, l: number, yaw: number, paint: Paint, d: Detail, k = 0.05): Prop[number] => part(xf(cloth({ w0: w, w1: w * 0.72, len: l, cols: d ? 1 : 4, rows: d ? 2 : 6, thick: 0.02, hem: (u) => 0.22 * l * Math.abs(Math.sin(u * 5.4 + at[1])) }), { p: at, r: [0, yaw, 0] }), { ...paint, fade: undefined, sway: (_x, y) => Math.max(0, at[1] - y) * k } as Paint);
/** Wound round a pole. */
const ring = (p: V3, w: number, h: number, n: number, r?: V3): Poly => xf(loft([{ y: -h / 2, r: w }, { y: h / 2, r: w }], { n, capTop: false, capBot: false }), { p, ...(r ? { r } : {}) });

/** For whatever else is built in their way (wargateKit.ts). */
export { BARK, BONE, CHALK, COAL, DARK, EMBER, HIDES, IVORY, LASH, OCHRE, POLE, SOOT, hides, pole, rag, ring, skull, tusk };

// ── Where they live ─────────────────────────────────────────────────────────────
/** A long hall. The hides sag between the poles; what one sees from the road are the poles, crossed, with whatever its people killed last on their ends. Front to +z. */
export function hall(v: number, d: Detail): Prop {
  const r = mulberry32(v * 17 + 401), L = 9.6, W = 3.35, H = [6.2, 5.7, 6.6][v]!, out: Prop = [], high = (z: number): number => H + 1.0 * (Math.abs(z) / (L / 2)) ** 2.2, bays = 5;
  for (const s of [-1, 1]) out.push(...hides(r, bays, 2, (u, t, off) => { const z = (u - 0.5) * (L + 0.7), k = 1 - t; return [s * (W * k + 0.06 + off * 0.8), 0.25 + (high(z) - 0.25) * t ** 1.3 + off * 0.5, z]; }, [0, 1, 0], d));
  // Dark behind every gap; and the ends, a step back under the eaves.
  const end = (s: number, off: number): Poly => grid((u, t) => { const x = (u * 2 - 1) * W * 0.95; return [x, Math.max(0.02, (high(L / 2) - 0.5) * (1 - Math.abs(x) / W) ** 1.3) * t, s * (L / 2 - 0.45 + off)]; }, d ? 2 : 10, d ? 1 : 3, [0, 1, 0]);
  out.push(part(end(1, 0), HIDES[1]!), part(end(-1, 0), HIDES[2]!), part(block(W * 1.98, 0.75, L - 0.3, { y0: -0.5, tx: 0.95, tz: 0.98 }), MUDDY));
  const poles: Poly[] = [], ends: V3[] = []; for (let i = 0; i <= bays; i++) { const z = (i / bays - 0.5) * (L + 0.5), h = high(z); for (const s of [-1, 1]) { const up = 1.5 + r() * 1.3 + (i === 0 || i === bays ? 0.9 : 0), k = up / h, tip: V3 = [-s * W * k * 0.95, h + up, z + s * 0.12 + (r() - 0.5) * 0.3]; if (d && i % 2) continue; poles.push(pole([s * (W + 0.42), -0.3, z + s * 0.1], tip, 0.135, 0.075, d ? 4 : 7)); ends.push(tip); } }
  poles.push(pole([0, high(-L / 2) + 0.05, -L / 2 - 0.7], [0, high(L / 2) + 0.05, L / 2 + 0.9], 0.13, 0.13, d ? 4 : 7)); out.push(part(join(...poles), POLE));
  // The door: tusks as tall as the house, a skull, a way in that is never quite dark.
  const f = L / 2 - 0.38; out.push(part(join(...[-1, 1].map((s) => tusk([[s * 1.75, -0.4, f + 0.75], [s * 2.35, 2.0, f + 1.15], [s * 1.75, 4.3, f + 1.05], [s * 0.45, 5.9, f + 0.7]], 0.3, d))), IVORY), part(xf(block(1.66, 2.45, 0.12, { y0: 0, tx: 0.7 }), { p: [0, 0, f] }), DARK), ...skull([0, 3.5, f + 0.35], 0.86, d));
  if (d) return out;
  out.push(part(mouth([0.2, 0.04, f + 0.08], 1.1, 1.7), { c: (q) => (q.y > 1.2 ? '#5a2c14' : q.y > 0.7 ? '#a24c18' : '#d8731f'), glow: (q) => (q.y > 1.2 ? 0.2 : 0.5), v: 0.1, top: 0, surf: 'none' }), rag([-0.52, 2.35, f + 0.16], 0.72, 2.1, 0.12, HIDES[0]!, d, 0.02));
  // Paint: a band of teeth over the door, and a stripe for every winter.
  const face = (x: number, y: number, w: number, h: number, a: number): Poly => xf(block(w, h, 0.05), { p: [x, y, f + 0.03], r: [0, 0, a] }); out.push(part(join(...[-2, -1, 0, 1, 2].flatMap((i) => [face(i * 0.52 - 0.13, 2.85, 0.1, 0.42, 0.55), face(i * 0.52 + 0.13, 2.85, 0.1, 0.42, -0.55)]), ...[-1, 1].flatMap((s) => [face(s * 1.3, 1.3, 0.13, 1.5, s * 0.04)])), OCHRE), part(join(...[-1, 1].flatMap((s) => [face(s * 1.56, 1.1, 0.09, 1.1, s * 0.05), face(s * 1.8, 0.9, 0.09, 0.8, s * 0.05), face(s * 0.62, 4.2, 0.09, 0.7, s * 0.5)])), CHALK));
  out.push(part(join(...[-1, 1].flatMap((s) => Array.from({ length: bays + 1 }, (_, i) => { const z = (i / bays - 0.5) * (L + 0.5); return ring([s * 0.12, high(z) + 0.02, z], 0.21, 0.28, 8, [0, 0, s * 0.45]); }))), LASH));
  // On the ends of the poles; stones and bones along the foot.
  const front = ends.filter((q) => q[2] > L / 2 - 0.3); out.push(...skull([front[0]![0], front[0]![1] + 0.1, front[0]![2]], 0.4, d), rag([ends[2]![0], ends[2]![1] - 0.15, ends[2]![2]], 0.4, 1.1, 0.6, HIDES[3]!, d, 0.14), rag([ends[5]![0], ends[5]![1] - 0.15, ends[5]![2]], 0.34, 0.9, -0.4, HIDES[2]!, d, 0.14));
  out.push(part(join(...Array.from({ length: 16 }, (_, i) => { const s = i % 2 ? 1 : -1, z = (Math.floor(i / 2) / 7 - 0.5) * L; return xf(rock(r, 0.26 + r() * 0.16, { detail: 1, cuts: 4 }), { p: [s * (W + 0.05 + r() * 0.12), 0.08, z + r() * 0.4], r: [0, r() * 6, 0] }); })), { c: '#6d6a63', v: 0.1, top: 0.12, surf: 'stone' }));
  return out;
}

/** What one sees of a village before one sees the village: a pine, peeled and painted, with everything on it that they are proud of. */
export function mast(v: number, d: Detail): Prop {
  const H = [12.5, 11, 13.5][v]!, n = d ? 6 : 12, w = (y: number): number => 0.33 - (0.19 * y) / H, out: Prop = [part(loft([{ y: -0.8, r: 0.4 }, { y: 0, r: 0.35 }, { y: H * 0.5, r: w(H * 0.5), x: 0.07 }, { y: H, r: w(H) }], { n }), POLE)], r = mulberry32(v + 77);
  // In bands, from the height of a man up to where nobody can reach any more.
  const bands = (paint: Paint, list: readonly (readonly [number, number])[]): void => { out.push(part(join(...list.map(([y, h]) => ring([0.035 * Math.min(1, y / (H * 0.5)), y, 0], w(y) + 0.02, h, n))), paint)); };
  bands(OCHRE, [[1.7, 0.9], [4.2, 0.6], [H - 2.3, 0.7]]); bands(CHALK, [[2.4, 0.24], [3.6, 0.2], [H - 3.1, 0.3]]); if (!d) bands(LASH, [[H * 0.62, 0.34], [H - 1.35, 0.3]]);
  // Two yards, never quite level; hides from the one, the heads from the other.
  const y1 = H * 0.62, y2 = H - 1.35; out.push(part(join(pole([-1.75, y1 - 0.12, 0.3], [1.8, y1 + 0.16, 0.3], 0.1, 0.08, d ? 4 : 7), pole([-1.15, y2 + 0.1, 0.24], [1.2, y2 - 0.06, 0.24], 0.085, 0.07, d ? 4 : 7)), POLE));
  out.push(rag([-1.1, y1 - 0.12, 0.34], 1.05, 2.7, 0, HIDES[v === 1 ? 0 : 3]!, d), rag([1.05, y1 + 0.08, 0.34], 0.95, 2.1, 0, HIDES[v === 1 ? 3 : 1]!, d), ...skull([0, y2 + 0.1, 0.42], 0.8, d));
  out.push(part(join(...[-1, 1].flatMap((s) => [tusk([[s * 0.1, H - 0.4, 0], [s * 0.8, H - 0.1, 0], [s * 1.25, H + 0.75, 0], [s * 1.0, H + 1.7, 0]], 0.15, d)]), tusk([[0, H - 0.3, -0.05], [0.05, H + 0.7, -0.2], [0, H + 1.5, 0.05]], 0.12, d)), BONE)); if (d) return out;
  // The painted sign on the large hide: horns over a mountain.
  out.push(part(xf(join(xf(block(0.09, 0.62, 0.02), { p: [-0.2, 0, 0], r: [0, 0, 0.55] }), xf(block(0.09, 0.62, 0.02), { p: [0.2, 0, 0], r: [0, 0, -0.55] }), xf(block(0.62, 0.08, 0.02), { p: [0, -0.42, 0] })), { p: [-1.1, y1 - 1.2, 0.42] }), { ...CHALK, sway: () => 0.06 }));
  // Bones on strings; a heap about its foot that somebody keeps in order; stones to hold it.
  out.push(part(join(...[-1.6, -0.35, 0.4, 1.55].map((x, i) => tube([[x, y1 - 0.05, 0.3], [x + 0.02, y1 - 0.9 - (i % 2) * 0.4, 0.31]], [0.014], 3))), LASH), part(join(...[-1.6, -0.35, 0.4, 1.55].map((x, i) => xf(loft([{ y: -0.22, r: 0.05 }, { y: -0.16, r: 0.028 }, { y: 0.16, r: 0.026 }, { y: 0.22, r: 0.05 }], { n: 6 }), { p: [x + 0.02, y1 - 1.1 - (i % 2) * 0.4, 0.31], r: [0, 0, 0.12 * (i - 1.5)] }))), { ...BONE, sway: () => 0.1 }));
  out.push(part(join(...Array.from({ length: 8 }, (_, i) => xf(rock(r, 0.3 + r() * 0.14, { detail: 1, cuts: 4 }), { p: [Math.sin(i * 0.785) * 0.62, 0.1, Math.cos(i * 0.785) * 0.62], r: [r(), r() * 6, 0] }))), { c: '#6d6a63', v: 0.1, top: 0.12, surf: 'stone' }), ...[0.6, 2.5, 4.4].flatMap((a) => skull([Math.sin(a) * 0.72, 0.62, Math.cos(a) * 0.72], 0.34, d, { yaw: a, tilt: -0.2 })));
  return out;
}

/** By the road and before doors: a post of one and a half men or two, painted, with one thing on top. */
export function painted(v: number, d: Detail): Prop {
  const H = [4.6, 3.7, 5.2, 4.1][v]!, n = d ? 5 : 10, lean: V3 = [0, 0, [0.05, -0.07, 0.03, 0.08][v]!], out: Prop = [], up = (p: Prop): void => { out.push(...p.map((q) => part(xf(q.poly, { r: lean }), q.paint))); };
  up([part(loft([{ y: -0.7, r: 0.27 }, { y: 0.1, r: 0.24 }, { y: H * 0.5, r: 0.2, x: 0.04 }, { y: H, r: 0.15 }], { n }), POLE), part(join(...[[H * 0.34, 0.75], [H * 0.8, 0.42]].map(([y, h]) => ring([0.03, y!, 0], 0.235 - y! * 0.014, h!, n))), v % 2 ? CHALK : OCHRE), part(join(...[[H * 0.52, 0.16], [H * 0.6, 0.12]].map(([y, h]) => ring([0.03, y!, 0], 0.235 - y! * 0.014, h!, n))), v % 2 ? OCHRE : CHALK)]);
  if (v === 0 || v === 3) up(skull([0, H + 0.1, 0.12], 0.62, d)); else up([part(join(...[-1, 1].map((s) => tusk([[s * 0.06, H - 0.2, 0], [s * 0.5, H + 0.05, 0], [s * 0.72, H + 0.7, 0.05]], 0.1, d))), BONE)]);
  up([rag([0, H * 0.78, 0.24], 0.5, H * 0.34, 0, HIDES[[3, 1, 0, 2][v]!]!, d, 0.08)]); if (d) return out;
  up([part(join(...[0, 1, 2].map((i) => xf(loft([{ y: -0.2, r: 0.045 }, { y: -0.14, r: 0.025 }, { y: 0.14, r: 0.024 }, { y: 0.2, r: 0.045 }], { n: 5 }), { p: [0.2 + i * 0.05, H * 0.74 - 0.5 - i * 0.3, 0.12 - i * 0.12], r: [0, 0, 0.2 * i] }))), { ...BONE, sway: () => 0.07 })]); const r = mulberry32(v + 5);
  out.push(part(join(...[0, 1, 2, 3].map((i) => xf(rock(r, 0.22 + r() * 0.1, { detail: 1, cuts: 4 }), { p: [Math.sin(i * 1.7) * 0.4, 0.06, Math.cos(i * 1.7) * 0.4], r: [r(), r() * 6, 0] }))), { c: '#6d6a63', v: 0.1, top: 0.12, surf: 'stone' })); return out;
}

/** Between two houses: whatever stakes there were, bound with withies, a hide over the worst gap. No two alike in height, and no beast gets through. */
export function fence(v: number, d: Detail): Prop {
  const r = mulberry32(v + 510), n = d ? 6 : 12, up: Poly[] = [], tips: Poly[] = []; let best = 0, at = 0;
  for (let i = 0; i < n; i++) { const x = -2 + ((i + 0.5) * 4) / n, H = 1.25 + r() * 0.85 + (i === 0 || i === n - 1 ? 0.35 : 0), w = 0.075 + r() * 0.035, q: V3 = [(r() - 0.5) * 0.16, 0, (r() - 0.5) * 0.22]; if (H > best) { best = H; at = x; } up.push(xf(loft([{ y: -0.45, r: w }, { y: H - 0.24, r: w * 0.86 }], { n: d ? 4 : 7, capTop: false }), { p: [x, 0, (r() - 0.5) * 0.09], r: q })); tips.push(xf(loft([{ y: H - 0.24, r: w * 0.86 }, { y: H, r: 0.012 }], { n: d ? 4 : 7, capBot: false }), { p: [x, 0, 0], r: q })); }
  const out: Prop = [part(join(...up), BARK), part(join(...tips), v === 1 ? { ...OCHRE, surf: 'timber' } : { c: '#8d7452', v: 0.1, surf: 'timber' }), part(join(...[0.5, 1.02].map((y, i) => tube([[-2.1, y, 0.1], [-0.7, y + 0.06, -0.1], [0.7, y - 0.04, 0.1], [2.1, y + 0.03, -0.08]], [0.045, 0.05, 0.045], d ? 3 : 6))), POLE)];
  if (v < 2) out.push(part(grid((u, w) => [(v ? 0.8 : -0.75) + (u - 0.5) * (1.35 - 0.25 * w) + 0.04 * Math.sin(w * 9), 0.22 + w * (1.0 + 0.07 * Math.sin(u * 5)) - 0.05 * Math.sin(u * 11) * (1 - w), 0.2 - 0.07 * Math.sin(u * 3.1) * Math.sin(w * 3.1)], d ? 1 : 5, d ? 1 : 5, [0, 0.7, -2]), HIDES[v ? 0 : 1]!)); if (!d && v !== 1) out.push(...skull([at, best + 0.02, 0.06], 0.3, d)); return out;
}

/** A hide as large as a door for a barn, laced into a frame to dry; somebody has begun to paint it. */
export function stretcher(v: number, d: Detail): Prop {
  const n = d ? 4 : 7, out: Prop = [part(join(pole([-1.45, -0.4, 0], [-1.3, 3.1, 0], 0.09, 0.07, n), pole([1.45, -0.4, 0], [1.32, 3.25, 0], 0.09, 0.07, n), pole([-1.75, 2.8, 0.03], [1.75, 2.9, 0.03], 0.075, 0.065, n), pole([-1.65, 0.45, 0.03], [1.65, 0.4, 0.03], 0.075, 0.065, n), ...(d ? [] : [pole([-1.35, 2.2, 0], [-1.5, -0.2, -0.95], 0.06, 0.055, 6), pole([1.35, 2.2, 0], [1.5, -0.2, -0.95], 0.06, 0.055, 6)])), POLE)];
  // Pulled out at the legs, in at the flanks.
  const edge = (a: number): number => 1 + 0.16 * Math.cos(4 * a + 0.78 * 4) - 0.05 * Math.cos(2 * a), skin = (z: number): Poly => { const m = d ? 8 : 20, p = [0, 1.62, z], f: number[] = [], g: number[] = []; for (let i = 0; i < m; i++) { const a = (i / m) * TAU, e = edge(a); p.push(Math.sin(a) * 1.02 * e, 1.62 + Math.cos(a) * 1.0 * e, z); } for (let i = 0; i < m; i++) { const a = 1 + i, b = 1 + ((i + 1) % m); if (z > 0) f.push(0, b, a); else f.push(0, a, b); g.push(0); } return { p, f, g }; };
  out.push(part(join(skin(0.05), skin(0.01)), { ...HIDES[v ? 1 : 0]!, fade: undefined } as Paint)); if (d) return out;
  out.push(part(join(...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU + 0.26, e = edge(a), x = Math.sin(a) * 1.02 * e, y = 1.62 + Math.cos(a) * e, q = Math.abs(Math.sin(a)) > 0.7 ? [Math.sign(x) * 1.36, y + 0.05] : [x * 1.1, y > 1.6 ? 2.84 : 0.43]; return tube([[x * 0.95, 1.62 + (y - 1.62) * 0.95, 0.04], [q[0]!, q[1]!, 0.04]], [0.014], 3); })), LASH));
  out.push(part(xf(join(xf(block(0.09, 0.66, 0.02), { p: [-0.24, 0.1, 0], r: [0, 0, 0.6] }), xf(block(0.09, 0.66, 0.02), { p: [0.24, 0.1, 0], r: [0, 0, -0.6] }), ...(v ? [xf(block(0.7, 0.09, 0.02), { p: [0, -0.34, 0] })] : [])), { p: [0, 1.68, 0.07] }), v ? CHALK : OCHRE), ...(v ? [] : skull([-1.32, 3.2, 0.06], 0.32, d))); return out;
}

/** Iron: a chimney of clay as high as two men, bellows of whole oxen, and a roof of hides that has caught fire before. */
export function furnace(_v: number, d: Detail): Prop {
  const r = mulberry32(91), n = d ? 7 : 14, clay: Paint = { c: (f) => (f.y > 4.6 ? '#2c2420' : f.y > 3.5 ? '#503b2e' : f.g % 5 === 1 ? '#8a6447' : '#74533b'), v: 0.09, top: 0.1, fade: [0, 1.6, 0.68], surf: 'earth' }, out: Prop = [];
  const stack = (x: number, z: number, k: number, h: number): Poly => xf(warp(loft([{ y: -0.5, r: 1.55 * k }, { y: 0.5, r: 1.48 * k }, { y: 1.7, r: 1.12 * k }, { y: h * 0.72, r: 0.72 * k }, { y: h, r: 0.62 * k }], { n }), (a, y, b) => { const w = 1 + 0.05 * Math.sin(y * 2.1 + a * 2 + b); return [a * w, y, b * w]; }), { p: [x, 0, z], r: [0, 0.3, 0.02] });
  out.push(part(join(stack(-1.5, -0.7, 1, 5.7), stack(1.35, -1.15, 0.74, 4.5)), clay), part(join(...[[-1.5, 5.62, -0.7, 0.5], [1.35, 4.42, -1.15, 0.36]].map(([x, y, z, k]) => xf(loft([{ y: 0, r: k! }, { y: 0.12, r: k! }], { n: 9 }), { p: [x!, y!, z!] }))), EMBER));
  // The mouths, and what runs out of them.
  out.push(part(join(mouth([-1.42, 0.02, 0.84], 0.95, 1.05, 0.14), mouth([1.35, 0.02, 0.02], 0.7, 0.8, 0.14)), EMBER)); if (!d) out.push(part(join(tube([[-1.42, 0.02, 0.8], [-1.3, 0.03, 1.5], [-1.15, 0.03, 2.05], [-0.75, 0.02, 2.5]], [0.13, 0.12, 0.13, 0.2], 6, 0.35)), COAL));
  // A half roof against the rain, on four poles.
  const top = (x: number, z: number): number => 3.5 + (z + 2.4) * 0.05 + Math.abs(x) * 0.02; out.push(...hides(r, 3, 1, (u, t, off) => { const x = -3.4 + u * 6.8, z = 2.4 - t * 2.0; return [x, top(x, z) + 0.4 * t + off * 0.6 - 0.16 * Math.sin(u * Math.PI * 3) ** 2, z]; }, [0, 0, 0], d));
  out.push(part(join(...[[-3.3, 2.35], [0, 2.5], [3.3, 2.35], [-3.2, 0.3], [3.2, 0.3]].map(([x, z], i) => pole([x! * 1.02, -0.4, z! * 1.04], [x!, 4.2 + (i % 3) * 0.5 + (z! < 1 ? 0.5 : 0), z!], 0.12, 0.08, d ? 4 : 7)), pole([-3.6, 3.62, 2.36], [3.6, 3.66, 2.4], 0.09, 0.08, d ? 4 : 7)), POLE)); if (d) return out;
  // Bellows: two hides, a board, a stone on it.
  for (const s of [-1, 1]) out.push(part(xf(loft([{ y: 0, rx: 0.42, rz: 0.62 }, { y: 0.25, rx: 0.52, rz: 0.74 }, { y: 0.55, rx: 0.48, rz: 0.7 }, { y: 0.78, rx: 0.3, rz: 0.5 }], { n: 12 }), { p: [-3.15 + (s + 1) * 0.12, 0.05, -1.0 + s * 0.85], r: [0, 0.3, 0.14 * s] }), HIDES[2]!), part(tube([[-2.9, 0.4, -1.0 + s * 0.7], [-2.3, 0.45, -0.75 + s * 0.2]], [0.11, 0.07], 7), BONE));
  out.push(part(join(...Array.from({ length: 11 }, (_, i) => xf(rock(r, 0.2 + r() * 0.2, { detail: 1, cuts: 5 }), { p: [2.4 + (r() - 0.5) * 1.3, 0.12 + (i % 3) * 0.12, 1.3 + (r() - 0.5) * 1.1], r: [r() * 3, r() * 6, 0] }))), { c: (f) => (f.g % 3 ? '#3b3330' : '#5d3a2c'), v: 0.1, surf: 'stone' }), ...skull([0, 4.55, 2.5], 0.6, d)); return out;
}

// ── What they hold ──────────────────────────────────────────────────────────────
const trunk = (r: Rng, x: number, z: number, h: number, w: number, n: number, lean = 0): Poly => xf(loft([{ y: -1.4, r: w * 1.05 }, { y: h - 0.75, r: w * 0.94 }, { y: h, r: 0.05 }], { n, straight: true, phase: r() * 3 }), { p: [x, 0, z], r: [lean + (r() - 0.5) * 0.05, 0, (r() - 0.5) * 0.06] });
/** Round a town: a bank of earth, trunks in it, and tusks between them that point at whoever comes. Outside is +z. */
export function rampart(v: number, d: Detail): Prop {
  const r = mulberry32(v + 640), n = d ? 5 : 9, out: Prop = [], logs = Array.from({ length: n }, (_, i) => trunk(r, -2.5 + ((i + 0.5) * 5) / n, -0.1 + (r() - 0.5) * 0.12, 4.5 + r() * 1.0 + (i % 4 === v ? 0.5 : 0), (2.62 / n) * (0.98 + r() * 0.12), d ? 5 : 8));
  out.push(part(join(...logs), { ...BARK, c: (f) => (f.y > 4.4 ? '#8d7452' : f.g % 5 === 2 ? '#5f4e3e' : f.g % 7 === 3 ? '#3b3028' : '#4d3f32') }), part(join(loft([{ y: -1.4, rx: 2.62, rz: 1.5, sq: 1 }, { y: 0.4, rx: 2.62, rz: 1.12, sq: 1 }, { y: 1.35, rx: 2.62, rz: 0.55, sq: 1 }, { y: 1.55, rx: 2.62, rz: 0.2, sq: 1 }], { n: d ? 8 : 16 })), v === 1 ? MUDDY : SOD));
  out.push(part(join(...[-1.25, 1.25].map((x, i) => tusk([[x + v * 0.3 - 0.3, 0.4, 0.5], [x + v * 0.3 - 0.3, 1.35, 1.35], [x + v * 0.3 - 0.25, 2.7, 1.55], [x + v * 0.3 - 0.2, 3.7 + i * 0.3, 1.1]], 0.2, d))), IVORY), part(join(pole([-2.62, 3.25, 0.24], [2.62, 3.32, 0.24], 0.12, 0.12, d ? 4 : 7)), POLE)); if (d) return out;
  // Shields, hides and heads on the outside; inside, planks for whoever keeps watch.
  const shield = (x: number, y: number, c: Paint): Prop => [part(xf(loft([{ y: 0, r: 0.52 }, { y: 0.07, r: 0.47 }, { y: 0.13, r: 0.14 }, { y: 0.2, r: 0.1 }], { n: 14 }), { r: [Math.PI / 2, 0, 0], p: [x, y, 0.33] }), c), part(join(xf(block(0.1, 0.85, 0.03), { p: [x - 0.14, y, 0.42], r: [0, 0, 0.5] }), xf(block(0.1, 0.85, 0.03), { p: [x + 0.14, y, 0.42], r: [0, 0, -0.5] })), CHALK)];
  if (v === 0) out.push(...shield(-0.2, 2.75, { ...OCHRE, surf: 'timber' }), ...shield(1.6, 2.65, { ...SOOT, c: '#3a302a', surf: 'timber' })); if (v === 1) out.push(rag([0.3, 3.3, 0.38], 1.5, 1.7, 0, HIDES[3]!, d, 0.02), ...skull([-1.7, 3.5, 0.42], 0.6, d)); if (v === 2) out.push(...skull([0.9, 3.55, 0.42], 0.7, d), rag([-1.1, 3.3, 0.38], 1.0, 1.35, 0, HIDES[1]!, d, 0.02));
  out.push(part(join(xf(block(5.0, 0.1, 0.95), { p: [0, 2.75, -0.78] }), ...[-2, 0, 2].map((x) => pole([x, -0.3, -1.2], [x, 2.75, -1.12], 0.1, 0.09, 6))), { c: '#6f5a43', v: 0.1, surf: 'timber' }), part(join(...[-1.9, -0.6, 0.7, 1.95].map((x) => ring([x, 3.28, 0.24], 0.17, 0.2, 7, [0, 0, Math.PI / 2]))), LASH)); return out;
}

/** The way in: the tusks of two beasts nobody has met alive, crossed over the road. Clear width 6.8 m, clear height more than five. */
export function maw(_v: number, d: Detail): Prop {
  const r = mulberry32(23), n = d ? 5 : 8, out: Prop = [], logs: Poly[] = [];
  for (const s of [-1, 1]) { for (const [x, z, h, w] of [[3.95, 1.05, 7.2, 0.42], [3.95, -1.05, 6.6, 0.42], [4.75, 0.55, 8.2, 0.44], [4.75, -0.55, 7.5, 0.42], [5.35, 0, 6.2, 0.4]] as const) logs.push(trunk(r, s * x, z, h, w, n)); out.push(part(tusk([[s * 4.5, -0.8, 1.7], [s * 5.9, 3.0, 2.0], [s * 5.3, 7.2, 1.7], [s * 2.6, 10.4, 1.2], [-s * 0.9, 11.6, 0.8]], 0.62, d), IVORY)); }
  out.push(part(join(...logs), { ...BARK, c: (f) => (f.y > 5.9 ? '#8d7452' : f.g % 5 === 2 ? '#5f4e3e' : '#4d3f32') }), part(join(pole([-5.2, 6.05, 0.75], [5.2, 6.2, 0.75], 0.26, 0.24, n), pole([-5.2, 6.15, -0.75], [5.2, 6.0, -0.75], 0.24, 0.24, n)), POLE), ...skull([0, 7.0, 1.0], 1.75, d, { tilt: 0.12 }));
  for (const [x, w, l, k] of [[-2.5, 1.3, 1.1, 3], [2.4, 1.2, 1.25, 1], [-3.6, 0.8, 0.9, 0], [3.5, 0.7, 0.8, 3]] as const) out.push(rag([x, 6.05, 0.95], w, l, 0, HIDES[k]!, d, 0.04)); if (d) return out;
  // Bands of paint as high as an arm reaches, fire on both sides, and the heads of those who did not ask.
  for (const s of [-1, 1]) { out.push(part(join(ring([s * 3.95, 1.9, 1.05], 0.45, 1.1, 10), ring([s * 3.95, 4.3, 1.05], 0.44, 0.5, 10)), OCHRE), part(join(ring([s * 3.95, 2.75, 1.05], 0.455, 0.2, 10), ring([s * 3.95, 3.75, 1.05], 0.45, 0.2, 10)), CHALK), part(join(ring([s * 4.4, 6.08, 0.75], 0.36, 0.5, 9, [0, 0, Math.PI / 2]), ring([s * 4.4, 6.08, -0.75], 0.34, 0.5, 9, [0, 0, Math.PI / 2])), LASH), ...skull([s * 4.3, 5.1, 1.5], 0.62, d, { yaw: s * 0.2 })); }
  out.push(part(join(...Array.from({ length: 9 }, (_, i) => { const x = -2 + i * 0.5; return xf(loft([{ y: -0.26, r: 0.05 }, { y: -0.18, r: 0.028 }, { y: 0.18, r: 0.026 }, { y: 0.26, r: 0.05 }], { n: 5 }), { p: [x, 5.45 - (i % 3) * 0.14, 0.75], r: [0, 0, (i % 2 ? 1 : -1) * 0.12] }); })), { ...BONE, sway: () => 0.07 })); return out;
}

/** Four trunks that lean on each other, hides down to a man's height against arrows, and a fire on top that the next place can see. */
export function perch(v: number, d: Detail): Prop {
  const n = d ? 4 : 8, legs: Poly[] = [], out: Prop = [], r = mulberry32(v + 60), Y = 8.2;
  for (const [i, sx] of [-1, 1].entries()) for (const sz of [-1, 1]) legs.push(tube([[sx * 2.0, -1.2, sz * 2.0], [sx * 1.5, 4.2, sz * 1.5], [sx * 1.15, Y, sz * 1.15], [sx * 1.0 - 0.1 * i, Y + 3.5, sz * 1.0]], [0.3, 0.26, 0.22, 0.12], n)); legs.push(...[[-1, 1], [1, 1], [1, -1], [-1, -1]].flatMap(([x, z], i, l) => { const [a, b] = l[(i + 1) % 4]!; return d ? [] : [pole([x! * 1.75, 1.6, z! * 1.75], [a! * 1.45, 4.9, b! * 1.45], 0.09, 0.08, 6)]; }));
  out.push(part(join(...legs), BARK), part(join(xf(block(3.5, 0.2, 3.5), { p: [0, Y, 0], r: [0, 0.05, 0] }), ...[-1, 1].flatMap((s) => [xf(block(3.7, 0.16, 0.2), { p: [0, Y - 0.2, s * 1.35] }), xf(block(3.4, 0.12, 0.12), { p: [0, Y + 1.0, s * 1.6] }), xf(block(0.12, 0.12, 3.4), { p: [s * 1.6, Y + 1.0, 0] })])), { c: '#6f5a43', v: 0.1, surf: 'timber' }));
  // Its feet stand in a bank with stakes in it: nobody walks through under a tower, and nobody saws at a leg.
  out.push(part(loft([{ y: -1.4, r: 2.75 }, { y: 0.15, r: 2.45 }, { y: 0.62, r: 2.05 }, { y: 0.78, r: 1.4 }], { n: d ? 8 : 16 }), MUDDY)); const m = d ? 7 : 15; out.push(part(join(...Array.from({ length: m }, (_, i) => { const a = (i / m) * TAU + r() * 0.12, h = 1.35 + r() * 0.6; return xf(loft([{ y: -0.4, r: 0.1 }, { y: 0.7, r: 0.09 }, { y: h - 0.22, r: 0.08 }, { y: h, r: 0.012 }], { n: d ? 4 : 6 }), { p: [Math.sin(a) * 1.98, 0.35, Math.cos(a) * 1.98], r: [Math.cos(a) * 0.34, 0, -Math.sin(a) * 0.34] }); })), BARK));
  // Skirts of hide between the legs, and a roof on the same four poles.
  const side = (k: number, y0: number, y1: number, w0: number, w1: number): Prop => hides(r, 2, 1, (u, t, off) => { const w = w0 + (w1 - w0) * t, x = (u * 2 - 1) * w, z = w + 0.08 + off, y = y0 + (y1 - y0) * t, c = Math.cos(k * 1.5708), s = Math.sin(k * 1.5708); return [x * c + z * s, y, z * c - x * s]; }, [0, (y0 + y1) / 2, 0], d);
  for (let k = 0; k < 4; k++) { if (k !== 2) out.push(...side(k, 3.6, 7.7, 1.62, 1.22)); out.push(...side(k, Y + 0.12, Y + 1.0, 1.62, 1.6)); }
  out.push(...hides(r, 6, 1, (u, t, off) => { const a = u * TAU, w = 2.35 * (1 - t) ** 0.8 + 0.1; return [Math.sin(a) * w, Y + 2.7 + 2.0 * t ** 1.25 + off, Math.cos(a) * w]; }, [0, Y + 2, 0], d), part(join(...[0, 1, 2, 3].map((i) => tusk([[Math.sin(i * 1.571 + 0.785) * 1.5, Y - 0.1, Math.cos(i * 1.571 + 0.785) * 1.5], [Math.sin(i * 1.571 + 0.785) * 2.7, Y + 0.6, Math.cos(i * 1.571 + 0.785) * 2.7], [Math.sin(i * 1.571 + 0.785) * 2.9, Y + 2.2, Math.cos(i * 1.571 + 0.785) * 2.9]], 0.2, d))), IVORY));
  out.push(part(xf(rock(r, 0.42, { detail: d ? 0 : 1, cuts: 3, squash: [1, 0.6, 1] }), { p: [0, Y + 0.55, 0] }), COAL)); if (!d) out.push(...skull([0, Y - 0.5, 1.75], 0.7, d)); return out;
}

/** Where whoever has the last word sits: three storeys of hide on whole pines, on a mound, inside a ring of tusks. One sees it from the gate, and is meant to. Door to +z. */
export function seat(v: number, d: Detail): Prop {
  const r = mulberry32(v + 870), out: Prop = [], n = d ? 8 : 12, tier = (y0: number, y1: number, w0: number, w1: number, m: number, rows: number, p = 1.35): Prop => hides(r, m, rows, (u, t, off) => { const a = u * TAU, w = w1 + (w0 - w1) * (1 - t) ** p, q = 1 + 0.035 * Math.cos(n * a); return [Math.sin(a) * (w * q + off), y0 + (y1 - y0) * t + off * 0.3, Math.cos(a) * (w * q + off)]; }, [0, (y0 + y1) / 2 - 1, 0], d);
  out.push(part(loft([{ y: -1.8, rx: 7.2, rz: 6.7 }, { y: 0.2, rx: 6.6, rz: 6.1 }, { y: 1.0, rx: 6.0, rz: 5.6 }, { y: 1.25, rx: 5.2, rz: 4.9 }], { n: d ? 9 : 22 }), SOD), ...tier(1.0, 7.6, 5.7, 2.9, d ? 7 : 12, 2), ...tier(6.9, 12.4, 4.0, 1.7, d ? 6 : 9, 2), ...tier(11.8, 16.6, 2.6, 0.22, d ? 5 : 7, 1));
  // The pines, from the ground to where they cross, and a good way on.
  out.push(part(join(...Array.from({ length: d ? 6 : 10 }, (_, i) => { const a = (i / (d ? 6 : 10)) * TAU + 0.31, up = 19.5 + r() * 3, s = Math.sin(a), c = Math.cos(a); return tube([[s * 6.0, 0.4, c * 5.6], [s * 3.5, 7.4, c * 3.4], [s * 1.35, 13.6, c * 1.35], [-s * 0.95, up, -c * 0.95]], [0.27, 0.23, 0.18, 0.09], d ? 4 : 7); })), POLE));
  out.push(part(join(...[0.62, 1.35, 2.2, 3.1, 4.05, 4.95, 5.7].map((a, i) => { const s = Math.sin(a), c = Math.cos(a), h = 6 + (i % 3) * 0.9; return tusk([[s * 6.1, -0.5, c * 5.8], [s * 7.1, h * 0.35, c * 6.7], [s * 6.7, h * 0.75, c * 6.3], [s * 5.3, h * 1.05, c * 5.0]], 0.36, d); })), IVORY));
  // The mouth: a fire far inside, tusks, the largest head there is; steps of split logs.
  out.push(part(xf(block(2.7, 3.7, 0.5, { y0: 0, tx: 0.66 }), { p: [0, 1.15, 5.15], r: [-0.14, 0, 0] }), DARK), part(mouth([0, 1.2, 5.47], 2.0, 2.9, 0.14), { c: (q) => (q.y > 3 ? '#5a2c14' : q.y > 2.2 ? '#a24c18' : '#e0802a'), glow: (q) => (q.y > 3 ? 0.25 : 0.65), v: 0.1, top: 0, surf: 'none' }), part(join(...[-1, 1].map((s) => tusk([[s * 2.0, 0.2, 5.9], [s * 2.9, 3.0, 6.3], [s * 2.2, 5.8, 5.9], [s * 0.5, 7.6, 5.0]], 0.46, d))), IVORY), ...skull([0, 6.1, 4.85], 1.6, d), part(join(...[0, 1, 2].map((i) => xf(loft([{ y: -1.7, r: 0.24 }, { y: 1.7, r: 0.24 }], { n: d ? 5 : 9 }), { r: [0, 0, Math.PI / 2], p: [0, 0.18 + i * 0.36, 6.55 - i * 0.42] }))), BARK)); if (d) return out;
  for (const [a, y, w, l, k] of [[0.42, 6.7, 1.3, 3.0, 3], [-0.42, 6.7, 1.3, 3.0, 3], [1.9, 6.6, 1.1, 2.4, 0], [-1.9, 6.6, 1.1, 2.4, 1]] as const) out.push(rag([Math.sin(a) * 4.35, y, Math.cos(a) * 4.35], w, l, a, HIDES[k]!, d, 0.03));
  const t2 = 9.4; out.push(...skull([Math.sin(0.02) * 3, t2 + 1.9, 2.75], 0.8, d), part(join(...Array.from({ length: 14 }, (_, i) => { const a = -0.62 + (i % 7) * 0.2, up = i < 7; return xf(block(0.12, 0.6, 0.05), { p: [Math.sin(a) * 4.02, 7.75, Math.cos(a) * 4.02], r: [0, a, up ? 0.5 : -0.5] }); })), CHALK)); return out;
}

/** What makes one of our people's wagons one of theirs: hides over the load, tusks along the sides, a skull that looks the way it goes. The boards themselves they have from somebody else (wagon.ts, deck at 0.98). */
export function cartTrim(d: Detail): Prop {
  const r = mulberry32(77), long = 3.7, back = -1.95, out: Prop = [...hides(r, 3, 1, (u, t, off) => { const z = back + u * long, a = (t - 0.5) * 2.7, k = 1 + 0.06 * Math.sin(u * 9); return [Math.sin(a) * 0.98 * k, 1.42 + Math.cos(a) * (0.78 + 0.08 * Math.sin(u * 6.3)) * k + off * 0.5, z]; }, [0, 1.2, 0], d)];
  out.push(part(join(...[-1, 1].flatMap((s) => [-1.6, -0.5, 0.6].map((z, i) => tusk([[s * 0.86, 0.95, z], [s * 1.34, 1.12, z + 0.1], [s * 1.52, 1.66, z + 0.2], [s * 1.36, 2.1 + i * 0.05, z + 0.22]], 0.085, d)))), IVORY), ...skull([0, 2.0, 1.95], 0.36, d));
  out.push(part(join(pole([-0.96, 0.98, 1.72], [-0.9, 2.5, 1.78], 0.06, 0.045, 5), pole([0.96, 0.98, 1.72], [0.9, 2.4, 1.78], 0.06, 0.045, 5)), POLE), rag([-0.9, 2.42, 1.8], 0.34, 0.8, 0, HIDES[3]!, d, 0.1)); return out;
}

// ── Where many of them live on little ground: a town ────────────────────────────
/** Walls of hide on a frame, four of them: from `y0` to `y1`, so far from the middle to each side. The one to +z may be left out, or its lower part. */
function walls(r: Rng, y0: number, y1: number, hx: number, hz: number, d: Detail, across: readonly [number, number], tiers = 1): Prop {
  return [0, 1, 2, 3].flatMap((k) => { const along = k % 2 ? hz : hx, out = k % 2 ? hx : hz, c = Math.cos(k * 1.5708), s = Math.sin(k * 1.5708); return hides(r, across[k % 2]!, tiers, (u, t, off) => { const x = (u * 2 - 1) * along, z = out + 0.05 + off * 0.8, y = y0 + (y1 - y0) * t; return [x * c + z * s, y, z * c - x * s]; }, [0, (y0 + y1) / 2, 0], d, 2); });
}
/** Two slopes of hide over a ridge that runs along x (`turn`: along z). */
function gable(r: Rng, y0: number, y1: number, half: number, run: number, d: Detail, across: number, turn = false): Prop {
  return [-1, 1].flatMap((s) => hides(r, across, 2, (u, t, off) => { const a = (u * 2 - 1) * run, b = s * (half * (1 - t) + 0.05 + off * 0.7), y = y0 + (y1 - y0) * t ** 1.12 + off * 0.5 + 0.3 * (Math.abs(a) / run) ** 2.4 * t; return turn ? [b, y, a] : [a, y, b]; }, [0, y0 - 1, 0], d, 3));
}
const PLANK: Paint = { c: (f) => (f.g % 5 === 2 ? '#5c4833' : f.g % 7 === 3 ? '#382b1f' : '#4a3928'), v: 0.1, top: 0.1, fade: [0, 2, 0.74], surf: 'timber' }, ROCK: Paint = { c: (f) => (f.g % 4 === 1 ? '#5f5a56' : '#4b4745'), v: 0.1, top: 0.12, surf: 'stone' };
/** Three storeys, one on the shoulders of the other and each a little wider; on top somebody sleeps in summer and shoots in war. Front to +z. */
export function towerhouse(v: number, d: Detail): Prop {
  const r = mulberry32(v * 13 + 1201), W = 2.75, T = 3.3, Y2 = 6.2, Y3 = 8.9 + (v === 1 ? 0.5 : 0), out: Prop = [], n = d ? 4 : 7;
  out.push(part(block(W * 2 + 0.5, 1.1, W * 2 + 0.5, { y0: -0.6, tx: 0.95, tz: 0.95 }), ROCK), part(block(W * 2, T, W * 2, { y0: 0.2, tx: 0.98, tz: 0.98 }), PLANK), ...walls(r, T + 0.1, Y2, W + 0.3, W + 0.3, d, [3, 3]), ...walls(r, Y2 + 0.15, Y2 + 1.15, W + 0.65, W + 0.65, d, [3, 3]));
  // Floors that stick out, on beams that stick out further.
  out.push(part(join(...[T, Y2].flatMap((y, i) => { const w = W + 0.45 + i * 0.35; return [block(w * 2, 0.2, w * 2, { y0: y - 0.1 }), ...(d ? [] : [-0.8, 0, 0.8].flatMap((k) => [xf(block(0.2, 0.22, w * 2 + 0.9), { p: [k * w, y - 0.2, 0] })]))]; })), PLANK));
  // A room up there half as wide as the floor it stands on, and the roof on its own four poles.
  out.push(part(block(W * 1.35, Y3 - Y2 + 0.6, W * 1.35, { y0: Y2 + 0.1, tx: 0.92, tz: 0.92 }), SHADE), ...hides(r, d ? 5 : 8, 1, (u, t, off) => { const a = u * TAU + 0.39, w = (W + 1.15) * (1 - t) ** 0.85 + 0.08; return [Math.sin(a) * w, Y3 - 0.2 + 3.3 * t ** 1.2 + off, Math.cos(a) * w]; }, [0, Y3, 0], d));
  out.push(part(join(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z], i) => tube([[x! * (W + 0.25), -0.4, z! * (W + 0.25)], [x! * (W + 0.5), Y2, z! * (W + 0.5)], [x! * (W + 0.2), Y3, z! * (W + 0.2)], [-x! * 0.55, Y3 + 4.1 + (i % 2) * 0.5, -z! * 0.55]], [0.2, 0.17, 0.14, 0.07], n))), POLE));
  out.push(part(join(...[-1, 1].map((s) => tusk([[s * 0.95, 0, W + 0.35], [s * 1.35, 1.4, W + 0.75], [s * 0.95, 2.6, W + 0.65], [s * 0.2, 3.2, W + 0.4]], 0.17, d))), IVORY), part(xf(block(1.25, 2.2, 0.12, { y0: 0.3, tx: 0.8 }), { p: [0, 0, W + 0.03] }), DARK)); if (v !== 1) out.push(...banner({ at: [v ? 1.5 : -1.5, Y2 + 1.1, W + 0.86], w: 1.7, l: 5.2, seed: v + 80, wind: 0.02, flat: true }, d)); if (d) return out;
  out.push(part(mouth([0.1, 0.34, W + 0.12], 0.85, 1.4), { c: (q) => (q.y > 1.2 ? '#5a2c14' : '#c8681c'), glow: 0.45, v: 0.1, top: 0, surf: 'none' }), ...(v === 2 ? mask([-0.2, T + 0.95, W + 0.62], 1.3, 0, d) : skull([0, T + 0.75, W + 0.55], 0.55, d)), rag([v ? -1.6 : 1.55, Y2 - 0.1, W + 0.78], 0.7, 1.6, 0, HIDES[v === 1 ? 3 : 2]!, d, 0.05));
  // A stair up the side, and a window under every floor.
  out.push(part(join(...Array.from({ length: 10 }, (_, i) => xf(block(0.7, 0.1, 0.42), { p: [W + 0.5, 0.35 + i * 0.32, -W + 0.4 + i * 0.5] })), pole([W + 0.84, 0, -W], [W + 0.84, 3.6, W - 0.2], 0.08, 0.08), pole([W + 0.16, 0, -W], [W + 0.16, 3.6, W - 0.2], 0.08, 0.08)), PLANK), part(join(...[-1, 1].flatMap((s) => [xf(block(0.6, 0.75, 0.06), { p: [s * 1.5, 1.9, W + 0.03] }), xf(block(0.7, 0.6, 0.06), { p: [s * 0.95, 7.7, W * 0.67] })])), EMBER));
  out.push(part(join(...Array.from({ length: 9 }, (_, i) => xf(block(0.1, 0.42, 0.05), { p: [-1.6 + i * 0.4, T + 0.42, W + 0.42], r: [0, 0, i % 2 ? 0.5 : -0.5] }))), v === 1 ? CHALK : OCHRE)); return out;
}
/** Two storeys under one long roof, eaves to the lane: three doors, three kins, one row of smoke holes. Ridge along x, front to +z. */
export function rowhouse(v: number, d: Detail): Prop {
  const r = mulberry32(v * 19 + 1307), X = 4.45, Z = 2.95, E = [4.7, 4.4, 5.1][v]!, R = E + 3.5, out: Prop = [], n = d ? 4 : 6;
  out.push(part(block(X * 2 + 0.2, 0.9, Z * 2 + 0.2, { y0: -0.6 }), ROCK), part(block(X * 2, 2.7, Z * 2, { y0: 0.2 }), PLANK), ...walls(r, 2.75, E + 0.25, X + 0.12, Z + 0.42, d, [4, 2]), part(block(X * 2 + 0.3, 0.2, Z * 2 + 0.95, { y0: 2.68 }), PLANK), ...gable(r, E, R, Z + 0.95, X + 0.35, d, 5));
  for (const s of [-1, 1]) out.push(part(grid((u, t) => [s * (X + 0.05), E - 0.1 + (R - E - 0.35) * t, (u * 2 - 1) * (Z + 0.5) * (1 - t)], d ? 2 : 6, 1, [0, E, 0]), HIDES[s > 0 ? 1 : 2]!));
  const bays = d ? 2 : 4; out.push(part(join(...Array.from({ length: bays + 1 }, (_, i) => { const x = (i / bays - 0.5) * (X * 2 + 0.4); return [-1, 1].map((s) => pole([x, E - 0.7, s * (Z + 1.05)], [x + 0.1 * s, R + 1.1 + ((i * 7) % 3) * 0.3, -s * 0.7], 0.11, 0.07, n)); }).flat(), pole([-X - 0.7, R + 0.06, 0], [X + 0.7, R + 0.06, 0], 0.12, 0.12, n)), POLE));
  const doors = [-2.9, 0, 2.9]; out.push(part(join(...doors.map((x) => xf(block(1.05, 2.0, 0.1, { y0: 0.25, tx: 0.85 }), { p: [x, 0, Z + 0.02] }))), DARK)); if (v !== 2) out.push(...banner({ at: [v ? 1.45 : -1.45, E - 0.3, Z + 1.0], w: 1.35, l: 3.1, seed: v + 90, wind: 0.03, flat: true }, d)); if (d) return out;
  out.push(part(join(...doors.flatMap((x) => [-1, 1].map((s) => tusk([[x + s * 0.72, 0, Z + 0.2], [x + s * 0.95, 1.1, Z + 0.42], [x + s * 0.62, 2.1, Z + 0.4], [x + s * 0.08, 2.5, Z + 0.2]], 0.1, 0)))), IVORY), part(join(...[-1.45, 1.45].flatMap((x) => [xf(block(0.6, 0.6, 0.05), { p: [x, 1.7, Z + 0.02] }), xf(block(0.55, 0.6, 0.05), { p: [x * 1.9, 3.75, Z + 0.5] })])), EMBER), ...skull([doors[v]!, 3.5, Z + 0.62], 0.42, d));
  out.push(rag([v === 1 ? -1.45 : 1.6, E - 0.35, Z + 0.98], 0.75, 1.3, 0, HIDES[v === 2 ? 3 : 2]!, d, 0.06), part(join(...Array.from({ length: 14 }, (_, i) => xf(block(0.09, 0.36, 0.05), { p: [-3.9 + i * 0.6, 2.98, Z + 0.5], r: [0, 0, i % 2 ? 0.5 : -0.5] }))), v === 2 ? CHALK : OCHRE)); return out;
}
/** A hall for a whole clan: the long hall again, half as large again in every direction, on a floor of stone, with a second roof on the first and a walk before its upper door. */
export function greathall(v: number, d: Detail): Prop {
  const r = mulberry32(v * 23 + 1409), k: V3 = [1.5, 1.62, 1.72], out: Prop = [part(block(11.4, 1.3, 18.2, { y0: -0.8, tx: 0.97, tz: 0.98 }), ROCK), ...hall(v, d).map((q) => part(xf(q.poly, { s: k, p: [0, 0.35, -0.2] }), q.paint))];
  // Another roof rides on the ridge, open below: there the smoke goes out, and there somebody looks out.
  out.push(...gable(r, 11.2, 14.0, 2.6, 3.6, d, 3, true), part(join(...[-3.2, 0, 3.2].flatMap((z) => [-1, 1].map((s) => pole([s * 2.5, 8.2, z], [-s * 0.9, 15.4, z], 0.16, 0.09, d ? 4 : 6))), pole([0, 14.05, -4.4], [0, 14.05, 4.6], 0.16, 0.14, d ? 4 : 6)), POLE));
  for (const s of [-1, 1]) out.push(...banner({ at: [s * 2.5, 5.45, 10.06], w: 1.7, l: 4.6, seed: v * 2 + s + 100, wind: 0.03, flat: true }, d)); if (d) return out;
  out.push(part(xf(join(block(6.4, 0.22, 2.2, { y0: 5.5 }), xf(block(6.6, 0.12, 0.12), { p: [0, 6.6, 1.05] }), ...[-3, -1, 1, 3].map((x) => xf(block(0.12, 1.1, 0.12, { y0: 5.6 }), { p: [x, 0, 1.05] }))), { p: [0, 0, 8.9] }), PLANK));
  out.push(...(v ? mask([0, 12.4, 4.1], 2.4, v, d, 0.1) : skull([0, 12.6, 4.0], 1.1, d))); return out;
}
/** Before the wall: a ditch, its earth thrown up behind it, and stakes in both that lean toward whoever comes. Outside is +z. */
export function stakes(v: number, d: Detail): Prop {
  const r = mulberry32(v + 1511), n = d ? 5 : 11, out: Prop = [part(loft([{ y: -0.8, rx: 2.62, rz: 1.5, sq: 1 }, { y: 0.18, rx: 2.62, rz: 1.05, sq: 1 }, { y: 0.62, rx: 2.62, rz: 0.4, sq: 1 }, { y: 0.72, rx: 2.62, rz: 0.12, sq: 1 }], { n: d ? 8 : 14 }), MUDDY), part(xf(block(5.2, 0.06, 2.3), { p: [0, 0.03, 2.0] }), { c: '#54422f', v: 0.1, top: 0, surf: 'earth' })];
  out.push(part(join(...Array.from({ length: n }, (_, i) => { const x = -2.45 + ((i + 0.5) * 4.9) / n, far = i % 2, h = 1.9 + r() * 0.7; return xf(loft([{ y: -0.6, r: 0.085 }, { y: h - 0.35, r: 0.075 }, { y: h, r: 0.01 }], { n: d ? 4 : 6 }), { p: [x, far ? -0.1 : 0.35, far ? 1.9 : 0.35], r: [0.72 + r() * 0.2, 0, (r() - 0.5) * 0.2] }); })), { ...BARK, c: (f) => (f.y > 1.2 ? '#9a7f5a' : '#4d3f32') })); if (!d && v === 1) out.push(...skull([0.6, 1.2, 0.7], 0.34, d)); return out;
}
