import { mulberry32 } from '@frontier/shared';
import { skin } from '../carpentry.ts';
import { vine } from '../curve.ts';
import { earth } from '../trees.ts';
import { bole, card, cards, evenly, join, loft, mix, part, polar, stone, tube, xf, type Paint, type Poly, type Prop, type V3 } from './shapes.ts';
import type { Level, WildEntry } from './types.ts';

/** What is left of the dead: dragons, mammoths, giants, and the wood that fell among them. */
const three = (build: WildEntry['build']): WildEntry => ({ variants: 3, build });
export const BONE = (l: Level, y = 1.2): Paint => ({ c: (f) => (f.y < 0.3 ? '#8a7356' : f.g % 6 === 1 ? '#b8a888' : f.g % 11 === 4 ? '#9a8566' : '#d2c5a6'), v: 0.06, top: 0.14, fade: [0, y, 0.66], surf: 'bone' });

/** One rib of a dragon. It stands in the ground and bends over whoever looks from its front (+z). */
export function dragonrib(v: number, l: Level): Prop {
  const r = mulberry32(9900 + v * 7), H = 8.6, w = 0.36, snapped = v === 2, path: V3[] = ([[0, -0.9], [-0.28, 1.4], [-0.3, 3.4], [0.35, 5.6], [1.7, 7.4], [3.4, H]] as const).slice(0, snapped ? 4 : 6).map(([z, y], i) => [(r() - 0.5) * 0.14, y, z + i * 0.02]), radii = [w * 1.05, w, w * 0.92, w * 0.78, w * 0.58, 0.08].slice(0, path.length);
  const out: Poly[] = [xf(l === 2 ? tube([path[0]!, path[2]!, path[path.length - 1]!], [w, w * 0.9, 0.12], 3) : l ? tube(path, radii, 5) : vine(path, radii, 8, 3), { s: [1, 1, 1] })];
  // Snapped off: it lies where it fell.
  if (snapped && l !== 2) out.push(tube([[0.7, 0.18, 0.9], [0.9, 0.2, 2.2], [0.6, 0.26, 3.4]], [0.22, 0.2, 0.05], l ? 4 : 7));
  if (!l) { out.push(stone(r, [0, 3.4, -0.28], [0.36, 0.5, 0.42], { detail: 1, cuts: 0, rough: 0.05 }), stone(r, [0, 0.1, 0], [0.5, 0.3, 0.48], { detail: 1, cuts: 0, rough: 0.08 })); }
  return [part(join(...out), BONE(l, 2.4)), ...(l ? [] : [part(xf(loft([{ y: -0.3, r: 1.1 }, { y: 0.12, r: 0.72 }, { y: 0.24, r: 0.36 }], { n: 9 }), {}), { c: '#8c6a50', v: 0.06, top: 0.1, surf: 'earth' })])];
}
/** A skull one can sit in. It looks along +z. */
export function dragonskull(v: number, l: Level): Prop {
  const r = mulberry32(9950 + v * 11), n = l === 2 ? 5 : l ? 8 : 14, bone: Poly[] = [], teeth: Poly[] = [], open = [0.24, 0.1, 0.34][v]!;
  // From the back of the head to the nose, lying on its lower jaw.
  const head = xf(loft([{ y: -1.9, rx: 0.7, rz: 0.55, z: 0.1 }, { y: -1.35, rx: 1.25, rz: 0.95, z: 0.05 }, { y: -0.5, rx: 1.35, rz: 1.05, z: 0.1 }, { y: 0.35, rx: 1.0, rz: 0.82, z: 0.02 }, { y: 1.3, rx: 0.68, rz: 0.55, z: -0.12 }, { y: 2.3, rx: 0.58, rz: 0.46, z: -0.14 }, { y: 2.75, rx: 0.36, rz: 0.28, z: -0.18 }].filter((_, i) => l < 2 || i % 2 === 0), { n }), { r: [Math.PI / 2, 0, 0], p: [0, 0, 0] });
  const tilt: V3 = [-open * 0.4, 0, 0], lift: V3 = [0, 1.75, 0]; bone.push(xf(head, { r: tilt, p: lift }));
  bone.push(xf(loft([{ y: -1.3, rx: 1.0, rz: 0.24 }, { y: 0, rx: 0.86, rz: 0.26 }, { y: 1.4, rx: 0.52, rz: 0.22 }, { y: 2.5, rx: 0.3, rz: 0.18 }], { n: l === 2 ? 4 : l ? 6 : 10 }), { r: [Math.PI / 2 + open * 0.3, 0, 0], p: [0, 0.42, 0] }));
  for (const s of [-1, 1]) {
    // Horns sweep back; brow and cheek stand out.
    bone.push((l ? tube : (p: V3[], w: number[], k: number) => vine(p, w, k, 3))([[s * 0.75, 2.3, -1.1], [s * 1.35, 3.0, -2.0], [s * 1.75, 3.35, -3.1], [s * 1.6, 3.9, -4.2]], [0.34, 0.27, 0.17, 0.02], l === 2 ? 3 : l ? 4 : 8));
    if (l) continue;
    bone.push(vine([[s * 1.05, 1.5, -1.3], [s * 1.65, 1.3, -2.0], [s * 1.95, 1.5, -2.7]], [0.2, 0.13, 0.02], 6, 2), stone(r, [s * 0.82, 2.45, 0.15], [0.34, 0.2, 0.62], { detail: 1, cuts: 0 }), stone(r, [s * 1.15, 1.35, -0.4], [0.24, 0.36, 0.62], { detail: 1, cuts: 0 }));
    for (let i = 0; i < 7; i++) { const z = 2.5 - i * 0.36, x = s * mix(0.3, 0.82, i / 6), h = (i === 1 ? 0.62 : 0.34) * (0.8 + r() * 0.4); teeth.push(tube([[x, 1.36 + open * z * 0.35, z], [x * 1.05, 1.36 + open * z * 0.35 - h, z + 0.03]], [0.085, 0.006], 5)); if (i % 2) teeth.push(tube([[x * 0.9, 0.5, z], [x * 0.95, 0.5 + h * 0.8, z]], [0.07, 0.006], 5)); }
  }
  const holes = l === 2 ? [] : [part(join(...[-1, 1].flatMap((s) => [stone(r, [s * 1.0, 2.0, 0.12], [0.24, 0.32, 0.4], { detail: 1, cuts: 0, rough: 0.03 }), ...(l ? [] : [stone(r, [s * 0.26, 2.12, 2.2], [0.1, 0.1, 0.2], { detail: 0, cuts: 0 })])])), { c: '#2c231d', v: 0, top: 0, surf: 'none' as const })];
  return [part(join(...bone), { ...BONE(l), crease: 55 }), ...holes, ...(teeth.length ? [part(join(...teeth), { c: '#e4d8b8', v: 0.06, surf: 'bone' as const })] : [])];
}
/** A joint of its back, long axis along z. */
export function vertebra(v: number, l: Level): Prop {
  const r = mulberry32(9980 + v * 13), out: Poly[] = [xf(loft([{ y: -0.6, r: 0.62 }, { y: -0.45, r: 0.66 }, { y: 0, r: 0.46 }, { y: 0.45, r: 0.66 }, { y: 0.6, r: 0.6 }], { n: l === 2 ? 5 : l ? 7 : 12 }), { r: [Math.PI / 2, 0, 0], p: [0, 0.55, 0] }), xf(loft([{ y: 0, rx: 0.2, rz: 0.42 }, { y: 0.8, rx: 0.13, rz: 0.3, z: -0.28 }, { y: 1.15 + v * 0.12, rx: 0.05, rz: 0.12, z: -0.46 }], { n: l ? 4 : 7 }), { p: [0, 0.85, 0] })];
  if (l !== 2) for (const s of [-1, 1]) out.push(tube([[s * 0.35, 0.75, 0], [s * 0.85, 0.85, -0.12], [s * 1.12, 0.7 + r() * 0.2, -0.3]], [0.2, 0.15, 0.06], l ? 4 : 6));
  return [part(xf(join(...out), { r: [0, 0, [0, 0.5, -0.35][v]!] }), BONE(l, 0.8))];
}
/** Mammoth ivory, still standing where the beast lay down. */
export function tusk(v: number, l: Level): Prop {
  const s = v === 1 ? -1 : 1, path: V3[] = [[0, -0.6, 0], [s * 0.18, 0.7, 0.1], [s * 0.2, 1.9, 0.55], [s * -0.15, 2.9, 1.25], [s * -0.7, 3.5, 1.6]], w = [0.27, 0.27, 0.22, 0.15, 0.02], ring = 11, n = v === 2 ? 4 : 5;
  const out: Poly[] = [l === 2 ? tube([path[0]!, path[2]!, path[n - 1]!], [0.27, 0.22, 0.05], 3) : l ? tube(path.slice(0, n), w.slice(0, n), 5) : vine(path.slice(0, n), w.slice(0, n), 9, 4)];
  if (!l) out.push(xf(loft([{ y: 0, r: 0.3 }, { y: 0.1, r: 0.33 }, { y: 0.2, r: 0.29 }], { n: ring }), { p: [s * 0.08, 0.25, 0.03] }));
  return [part(join(...out), { c: (f) => (f.y < 0.5 ? '#80694a' : f.g % 9 === 3 ? '#a89470' : '#dccfae'), v: 0.05, top: 0.12, fade: [0, 1.6, 0.68], surf: 'bone' })];
}

/** Where the roots of a stump leave it: six, none of them where one would draw it. */
const ROOTS = [0.1, 1.02, 2.2, 3.05, 4.3, 5.35] as const;
/** What a storm or an axe has left of a giant. Wide enough to fight on. */
export function stump(v: number, l: Level): Prop {
  const r = mulberry32(9850 + v * 17), H = [1.5, 2.3, 1.1][v]!, n = l === 2 ? 6 : l ? 8 : 26, torn = v === 1, whole = Math.PI * 2;
  // Sawn off level, or torn: then it stands higher on the side it did not fall to, in splinters.
  const rim = Array.from({ length: n }, (_, i) => (torn ? 0.2 + 0.75 * Math.max(0, Math.sin((i / n) * whole + 0.6)) + (i % 2 ? 0.34 : 0) * r() : 0.03 * r()));
  const swell = (a: number, y: number): number => { const low = Math.max(0, 1 - Math.max(0, y) / 1.15); let k = 1 + 0.035 * Math.sin(a * 2 + 0.7) + 0.02 * Math.sin(a * 5); for (const at of ROOTS) { const o = Math.abs(((a - at + Math.PI * 7) % whole) - Math.PI); k += low * low * (0.36 * Math.exp(-((o / 0.3) ** 2)) - 0.07); } return k; };
  const rows = l ? [[-0.6, 1.95], [0.1, 1.66], [H, 1.4]] as const : [[-1.1, 1.9], [0, 1.78], [0.3, 1.62], [0.75, 1.5], [H * 0.8, 1.43], [H - 0.05, 1.41], [H, 1.37], [H - 0.03, 1.29]] as const;
  const body = skin(n, rows.length - 1, (i, j) => { const a = ((i % n) / n) * whole, [y, q] = rows[j]!, k = q * swell(a, y), up = j > rows.length - (l ? 2 : 4) ? rim[i % n]! : 0; return [Math.sin(a) * k, y + up, Math.cos(a) * k]; }, 60);
  // It was cut level, whatever the hill does.
  const foot = (_x: number, y: number): number => { const t = Math.min(1, Math.max(0, y / (H * 0.85))); return 1 - t * t * (3 - 2 * t); };
  // The wood: rings one can count, a crack that runs from the heart outwards, and rot where the rain stands.
  const heart = skin(n, l ? 2 : 6, (i, j) => { const a = ((i % n) / n) * whole, t = 1 - j / (l ? 2 : 6), q = 1.33 * t * (1 + 0.03 * Math.sin(a * 2 + 0.7)); return [Math.sin(a) * q, H - 0.05 + (torn ? rim[i % n]! * t * t * 0.9 - 0.3 * (1 - t) : -0.05 * (1 - t)) + (l ? 0 : (j % 2) * 0.012), Math.cos(a) * q]; }, 40);
  const out: Prop = [part(body, { c: (f) => (f.ny > 0.25 || (f.y < 0.7 && f.g % 3) ? '#5c6c34' : f.g % 5 === 1 ? '#5a4332' : '#4a372a'), v: 0.08, fade: [0, 1.2, 0.68], surf: 'bark', foot }), part(heart, { c: (f) => (f.x * f.x + f.z * f.z < 0.12 ? '#5a4128' : f.g % (l ? 2 : 6) % 2 ? '#8a6844' : f.g % 11 === 3 ? '#6c7a3c' : '#765838'), v: 0.1, surf: 'timber', foot: 0 })];
  if (l) return out;
  // Something has always started over, on top.
  const green = cards(); for (let i = 0; i < 9; i++) { const a = i * 0.7, d = i < 5 ? 0.6 + r() * 0.5 : 1.75, y = i < 5 ? H + 0.05 : 0.05; card('frond', polar(a, d, y), [Math.sin(a) * 0.8, 0.75, Math.cos(a) * 0.8], [-Math.sin(a) * 0.7, 0.8, -Math.cos(a) * 0.7], 0.55, 1.05, green); }
  out.push(part(green, { c: '#4c7030', v: 0.18, top: 0, round: [0, 0, 0], sway: (_x, y) => Math.max(0, y) * 0.02, foot }), part(join(...ROOTS.map((a, i) => { const k = 1.7 + 0.3 * ((i * 5) % 3), b = a + (i % 2 ? 0.3 : -0.34); return vine([polar(a, 0.9, 0.62), polar(a, 1.62, 0.3), polar((a * 2 + b) / 3, 1.62 + k * 0.4, 0.06), polar((a + b * 2) / 3, 1.6 + k * 0.75, i % 3 ? -0.1 : 0.08), polar(b, 1.6 + k * 1.1, -0.34)], [0.4, 0.33, 0.21, 0.14, 0.03], 7, 2); })), { c: (f) => (f.ny > 0.5 && f.g % 4 ? '#5c6340' : '#4a372a'), v: 0.06, top: 0.1, surf: 'bark' }),
    ...earth(1.12, ROOTS.map((a) => [a, 1] as const), false, 0.7));
  return out;
}
/** A length of trunk lying across the way, with moss on its back. */
export function log(v: number, l: Level): Prop {
  const r = mulberry32(9870 + v * 19), L = 1.75, q = [0.66, 0.55, 0.74][v]!, n = l === 2 ? 5 : l ? 7 : 13, lay = { r: [0, v * 0.2, Math.PI / 2 + 0.05] as V3, p: [0, q * 0.72, 0] as V3 }, trunk = xf(loft([{ y: -L, r: q * 1.04 }, { y: -L * 0.4, r: q * 0.98, x: 0.03 }, { y: L * 0.4, r: q * 0.94, x: -0.03 }, { y: L, r: q * 0.88 }], { n, capTop: false, capBot: false }), lay), ends = join(...[-1, 1].map((s) => xf(loft([{ y: -0.02, r: q * 0.98 }, { y: 0.03, r: q * 0.7 }, { y: -0.12, r: q * 0.34 }], { n, capBot: false }), { r: [0, v * 0.2, s < 0 ? Math.PI / 2 : -Math.PI / 2], p: [s < 0 ? -L : L, q * 0.72 + (s < 0 ? -0.08 : 0.08), s < 0 ? L * Math.sin(v * 0.2) : -L * Math.sin(v * 0.2)] })));
  const out: Prop = [part(trunk, { c: (f) => (f.ny > 0.35 ? (f.g % 3 ? '#66783a' : '#7b8a44') : f.g % 5 === 1 ? '#5c4838' : '#4b3a2d'), v: 0.08, top: 0.1, surf: l === 2 ? 'none' : v === 1 ? 'moss' : 'bark' }), part(ends, { c: (f) => (f.g % 3 === 1 ? '#4a3626' : '#8a6a48'), v: 0.08, surf: 'timber' })];
  if (l) return out;
  const stubs = [0, 1, 2].map((i) => { const x = -1 + i * 0.9, a = 0.6 + i * 0.7; return tube([[x, q * 0.9, 0], [x + 0.15, q * 0.9 + Math.sin(a) * 0.6, Math.cos(a) * 0.6], [x + 0.35, q * 0.9 + Math.sin(a) * 1.0, Math.cos(a) * 0.95]], [0.14, 0.09, 0.03], 5); });
  // Brackets of fungus along the shaded side.
  const shelf = Array.from({ length: 6 }, (_, i) => xf(loft([{ y: 0, rx: 0.05, rz: 0.04 }, { y: 0.03, rx: 0.17, rz: 0.14 }, { y: 0.08, rx: 0.08, rz: 0.06 }], { n: 7 }), { p: [-1.2 + i * 0.42 + r() * 0.2, 0.35 + r() * 0.35, q * 0.94] }));
  out.push(part(join(...stubs), { c: '#54422f', v: 0.08, surf: 'bark' }), part(join(...shelf), { c: '#c89a5c', v: 0.14, top: 0.2, surf: 'none' }));
  return out;
}
export const BONES: Readonly<Record<'dragonrib' | 'dragonskull' | 'vertebra' | 'tusk' | 'stump' | 'log', WildEntry>> = { dragonrib: three(dragonrib), dragonskull: three(dragonskull), vertebra: three(vertebra), tusk: three(tusk), stump: three(stump), log: three(log) };

