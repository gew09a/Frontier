import { mulberry32 } from '@frontier/shared';
import { SPIN_ORBIT } from '../../../materials/toon.ts';
import { add, card, cards, join, loft, mix, part, polar, stone, tube, xf, type Paint, type Poly, type Prop, type V3 } from './shapes.ts';
import { pillar, slab } from './rocks.ts';
import type { Level, WildEntry } from './types.ts';

/** Ice, salt, fire, glass, and what lies under the sea. */
const three = (build: WildEntry['build']): WildEntry => ({ variants: 3, build });
/** A little light of its own is what makes ice look as if light went through it. */
const ICE = (l: Level, y = 2): Paint => ({ c: (f) => (f.ny > 0.62 ? '#d8eaf4' : f.g % 5 === 1 ? '#6fb0d0' : f.g % 5 === 3 ? '#a8d6e8' : '#88c2dc'), v: 0.07, top: 0.1, fade: [0, y, 0.78], glow: 0.13, surf: 'ice' });

export function iceblock(v: number, l: Level): Prop {
  const r = mulberry32(9000 + v * 11), out = [slab(r, [0, 1.35, 0], [1.35, 1.6, 1.2], [0.12 * (v - 1), v, 0.16], l === 2 ? 0 : 1)];
  if (l !== 2) out.push(slab(r, polar(1 + v, 1.15, 0.5), [0.8, 0.85, 0.7], [0.3, 1 + v, -0.3], l ? 0 : 1)); if (!l) for (let i = 0; i < 5; i++) { const z = 0.16 + r() * 0.34; out.push(slab(r, polar(i * 1.4 + r(), 1.6 + r() * 0.5, z * 0.4), [z, z * 0.8, z], [r(), r() * 6, r()], 0)); }
  return [part(join(...out), ICE(l)), ...(l === 2 ? [] : [part(xf(loft([{ y: -0.3, rx: 1.9, rz: 1.6 }, { y: 0.2, rx: 1.4, rz: 1.1 }, { y: 0.42, rx: 0.7, rz: 0.6 }], { n: l ? 7 : 12 }), { p: polar(4 + v, 0.5) }), { c: '#e4edf5', v: 0.02, top: 0.05, surf: 'snow' })])];
}
/** Breaks the top of a block off in steps. */
function serrated(p: Poly, from: number, r: () => number): Poly { const out = p.p.slice(), a = r() * 6; for (let i = 0; i < out.length; i += 3) if (out[i + 1]! > from) out[i + 1]! -= (out[i + 1]! - from) * (0.32 + 0.3 * Math.sin(out[i]! * 2.6 + a) + 0.2 * Math.sin(out[i + 2]! * 4.1 + a * 2)); return { ...p, p: out }; }
/** Where the glacier goes over an edge it breaks, and stands for a while. */
export function serac(v: number, l: Level): Prop {
  const r = mulberry32(9100 + v * 13), out: Poly[] = [], caps: Poly[] = [], n = l === 2 ? 2 : l ? 3 : 6;
  for (let i = 0; i < n; i++) { const a = i * 2.2 + v, d = i ? 1.1 + r() * 0.7 : 0, H = [11, 8.6, 10][v]! * (i ? 0.3 + r() * 0.5 : 1), w = i ? 0.9 + r() * 0.35 : 1.7, tilt = 0.12 + (r() - 0.35) * 0.42; out.push(serrated(slab(r, polar(a, d, H * 0.42), [w, H * 0.56, w * 0.62], [tilt * 0.6, a + 0.6, tilt], l === 2 ? 0 : 1), H * 0.55, r)); if (l !== 2 && i) caps.push(xf(loft([{ y: -0.4, rx: w * 1.5, rz: w * 1.1 }, { y: 0.25, rx: w * 1.0, rz: w * 0.7 }, { y: 0.6, rx: w * 0.4, rz: w * 0.3 }], { n: l ? 6 : 10 }), { p: polar(a, d + 0.5) })); }
  return [part(join(...out), ICE(l, 5)), ...(caps.length ? [part(join(...caps), { c: '#e6eef6', v: 0.02, top: 0.05, surf: 'snow' })] : [])];
}
/** Salt builds: a brine that comes up a crack, and dries, ten thousand times. */
export function saltpillar(v: number, l: Level): Prop {
  const r = mulberry32(9200 + v * 17), out: Poly[] = [], n = l === 2 ? 1 : 3 + v;
  for (let i = 0; i < n; i++) { const p = i ? polar(i * 2.3 + v, 0.62 + r() * 0.3) : [0, 0, 0] as V3, H = [3.1, 2.3, 1.6][v]! * (i ? 0.3 + r() * 0.35 : 1), w = i ? 0.4 : 0.66, m = l ? 3 : 6, rings: { y: number; rx: number; rz: number }[] = [{ y: -0.3, rx: w * 1.6, rz: w * 1.5 }]; for (let k = 0; k < m; k++) { const t = k / m, q = w * (1 - 0.35 * t) * (0.86 + r() * 0.3); rings.push({ y: H * (t + 0.02), rx: q * 0.9, rz: q * 0.84 }, { y: H * (t + (0.35 + r() * 0.4) / m), rx: q * (1.0 + r() * 0.14), rz: q * (0.92 + r() * 0.16) }); } rings.push({ y: H, rx: w * 0.42, rz: w * 0.4 }); out.push(xf(loft(rings, { n: l === 2 ? 5 : l ? 6 : 11, phase: r() * 6 }), { p, r: [(r() - 0.5) * 0.1, 0, (r() - 0.5) * 0.1] })); }
  if (!l) for (let i = 0; i < 7; i++) out.push(slab(r, polar(i * 0.9 + r(), 1.0 + r() * 0.5, 0.05), [0.3 + r() * 0.25, 0.05, 0.28], [(r() - 0.5) * 0.5, r() * 6, 0.12 + r() * 0.4], 0));
  return [part(join(...out), { c: (f) => (f.ny < -0.1 ? '#b89a8c' : f.g % 6 === 1 ? '#e8d2c4' : '#efe8dc'), v: 0.05, top: 0.1, fade: [0, 1, 0.8], surf: 'salt' })];
}

/** A lump of lava gone cold long ago; `hot`: beside the stream it came from, and the skin is an inch thick. */
export function lavarock(v: number, l: Level, hot = false): Prop {
  const r = mulberry32(9300 + v * 19), out = [stone(r, [0, [1.1, 0.8, 1.2][v]!, 0], [1.8, [1.6, 1.15, 1.95][v]!, 1.6], { detail: l === 2 ? 0 : l ? 1 : 2, cuts: 5, rough: 0.1, yaw: v })];
  if (l !== 2) out.push(stone(r, polar(1.3 + v, 1.3, 0.35), [0.85, 0.7, 0.75], { detail: 1, rough: 0.1 })); if (!l) for (let i = 0; i < 5; i++) { const z = 0.18 + r() * 0.3; out.push(stone(r, polar(r() * 6.28, 1.8 + r() * 0.5, z * 0.3), [z, z * 0.75, z], { detail: 0 })); }
  return [part(join(...out), { c: (f) => (f.ny > 0.6 ? '#4c4544' : '#322c2e'), v: 0.08, top: 0.14, surf: 'lava', glow: l === 2 || !hot ? 0 : (f) => (f.y < 1.1 ? 0.1 : 0.05) })];
}
/** A chimney the lava built for itself, spatter on spatter. `hot`: it still breathes. */
export function lavaspire(v: number, l: Level, hot = false): Prop {
  const r = mulberry32(9400 + v * 23), H = [9, 6.4, 7.6][v]!, lean = (v - 1) * 0.06, n = l === 2 ? 6 : l ? 8 : 14, body = pillar(r, { h: H, levels: l === 2 ? 3 : l ? 5 : 11, n, ledge: 0.08, lumps: 0.14, at: (t) => ({ x: lean * H * t, z: 0, r: mix(1.75, 0.62, t ** 0.62) }) }), top: V3 = [lean * H, H, 0], out: Prop = [part(body, { c: (f) => (f.ny > 0.5 ? '#5a4e4c' : f.g % 6 === 1 ? '#453b3c' : '#302a2c'), v: 0.08, top: 0.14, fade: [0, 2, 0.8], surf: 'lava', glow: l === 2 ? 0 : (f) => mix(0.08, 0.24, f.y / H) })];
  // The mouth, and what has run out of it.
  out.push(part(xf(loft([{ y: -0.1, r: 0.6 }, { y: 0.1, r: 0.52 }, { y: 0.14, r: 0.2 }], { n: l ? 5 : 9 }), { p: top }), { c: (f) => (hot ? (f.ny > 0.7 ? '#ffb050' : '#e8601c') : '#191618'), glow: hot ? 0.8 : 0, v: 0, surf: 'none' }));
  if (!l) out.push(part(join(...[0, 1, 2].map((i) => { const a = i * 2.2 + v, L = H * (0.35 + r() * 0.35), at = (u: number): V3 => { const y = H - L * u, t = y / H; return add([lean * y, y, 0], polar(a + 0.35 * Math.sin(u * 7 + i * 2), mix(1.75, 0.62, Math.max(0, t) ** 0.62) * 1.03)); }; return tube([0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map(at), [0.13, 0.08, 0.1, 0.06, 0.09, 0.055, 0.1, 0.02], 5, 0.5); })), { c: hot ? '#e0561a' : '#3b3233', glow: hot ? 0.6 : 0, v: 0.12, surf: hot ? 'none' : 'stone' }));
  if (l !== 2) out.push(part(join(stone(r, polar(2 + v, 1.7, 0.2), [0.75, 0.6, 0.7]), stone(r, polar(4.6 + v, 1.7, 0.1), [0.6, 0.45, 0.55])), { c: '#332c2e', v: 0.08, surf: 'lava', glow: hot ? 0.09 : 0 }));
  return out;
}

const GLASS: readonly (readonly [string, string, string])[] = [['#7a5cc8', '#b89af2', '#e4d4ff'], ['#2f9aa0', '#76dcd8', '#d4fbf4'], ['#c07a34', '#f0b860', '#ffeec0']];
/** Six-sided, pointed, and a little lighter inside than it has any right to be. */
function splinter(h: number, w: number, at: V3, tilt: V3, n = 6): Poly { return xf(loft([{ y: -0.25 * h, r: w * 0.8 }, { y: h * 0.06, r: w }, { y: h * 0.72, r: w * 0.9 }, { y: h, r: w * 0.04 }], { n }), { p: at, r: tilt }); }
export function crystal(v: number, l: Level): Prop {
  const r = mulberry32(9500 + v * 29), [deep, mid, pale] = GLASS[v]!, out: Poly[] = [], n = l === 2 ? 3 : l ? 5 : 12;
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + v, d = i ? 0.28 + 0.62 * Math.sqrt(i / n) : 0, H = i ? 4.4 * (0.75 - 0.5 * (i / n)) * (0.7 + r() * 0.45) : 4.6, lean = i ? 0.16 + d * 0.5 : 0.05; out.push(splinter(H, i ? 0.17 + r() * 0.2 : 0.44, polar(a, d * 0.8), [Math.cos(a) * lean, 0, -Math.sin(a) * lean], l === 2 ? 4 : 6)); }
  const base = l === 2 ? [] : [part(join(...Array.from({ length: l ? 2 : 5 }, (_, i) => stone(r, polar(i * 1.3 + v, 0.85, 0.05), [0.5 + r() * 0.2, 0.36, 0.5]))), { c: '#4c4658', v: 0.08, top: 0.14, surf: 'stone' as const })];
  return [part({ ...join(...out), crease: 18 }, { c: (f) => (f.ny > 0.25 ? pale : f.g % 3 === 1 ? mid : deep), v: 0.1, top: 0.12, fade: [-0.3, 2.4, 0.62], glow: 0.26, surf: 'ice' }), ...base];
}

/** Ground that has not come down again since it was torn out. The pieces go round, slowly. */
export function riftrock(v: number, l: Level): Prop {
  const r = mulberry32(9600 + v * 31), base: Poly[] = [], up: Poly[] = [], glow = ['#a47af0', '#54d8dc', '#f08a4a'][v]!, H = [11, 8.6, 12.4][v]!, orbit = (): number => SPIN_ORBIT, sod: Poly[] = [], light: Poly[] = [];
  for (let i = 0; i < (l === 2 ? 1 : l ? 3 : 7); i++) { const a = i * 2.4 + v, h = i ? 1 + r() * 1.7 : 3.1; base.push(slab(r, polar(a, i ? 1.05 : 0, h * 0.36), [i ? 0.5 : 1.0, h * 0.62, i ? 0.42 : 0.85], [Math.cos(a) * 0.3 * (i ? 1 : 0.2), a, -Math.sin(a) * 0.3 * (i ? 1 : 0.2)], l === 2 ? -1 : 1)); }
  // Each floating piece is a clod: flat on top with something still growing there, and a root of rock below.
  const n = l === 2 ? 2 : l ? 3 : 6;
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1), y = mix(4.4, H, t), a = i * 2.1 + v, d = i === n - 1 ? 0.2 : 0.7 + r() * 1.1, w = mix(0.7, 1.7, i === n - 1 ? 1 : r() * 0.6), p = polar(a, d, y);
    up.push(xf(loft([{ y: -w * 1.5, r: w * 0.08 }, { y: -w * 0.85, rx: w * 0.45, rz: w * 0.4 }, { y: -w * 0.3, rx: w * 0.9, rz: w * 0.78 }, { y: 0, rx: w, rz: w * 0.88 }, { y: 0.08, rx: w * 0.9, rz: w * 0.8 }], { n: l === 2 ? 4 : l ? 6 : 9, phase: r() * 6 }), { p, r: [(r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3] }));
    if (l !== 2 && w > 0.9) sod.push(xf(loft([{ y: 0.02, rx: w * 0.94, rz: w * 0.83 }, { y: 0.2, rx: w * 0.72, rz: w * 0.62 }], { n: l ? 6 : 9 }), { p }));
    if (!l) light.push(xf(splinter(0.5, 0.09, [0, 0, 0], [Math.PI, 0, 0], 4), { p: add(p, [0, -w * 1.2, 0]) }));
  }
  const rockc: Paint = { c: (f) => (f.ny > 0.6 ? '#7d7288' : f.g % 5 === 1 ? '#6a5f78' : '#4e4660'), v: 0.09, top: 0.16, surf: 'stone' };
  const out: Prop = [part(join(...base), { ...rockc, fade: [0, 1.4, 0.68] }), part(join(...up), { ...rockc, sway: orbit })];
  if (sod.length) out.push(part(join(...sod), { c: '#3f8c84', v: 0.08, top: 0.1, surf: 'turf', sway: orbit }));
  if (light.length) out.push(part(join(...light), { c: glow, glow: 0.8, v: 0.05, surf: 'none', sway: orbit }), part(join(...[0, 1, 2, 3].map((i) => splinter(0.7 + r() * 0.8, 0.1, polar(i * 1.6 + v, 0.75, 0.2), [Math.cos(i * 1.6 + v) * 0.5, 0, -Math.sin(i * 1.6 + v) * 0.5], 5))), { c: glow, glow: 0.6, v: 0.08, surf: 'none' }));
  return out;
}

/** Lightning, as it looks when it has gone into sand and stayed. */
export function fulgurite(v: number, l: Level): Prop {
  const r = mulberry32(9700 + v * 37), out: Poly[] = [], grow = (p: V3, a: number, up: number, L: number, w: number, depth: number): void => {
    let q = p, b = a, u = up; const path = [p], radii = [w], n = l ? 2 : 4;
    for (let i = 0; i < n; i++) { b += (r() - 0.5) * 1.6; u = Math.max(0.95, Math.min(1.5, u + (r() - 0.5) * 0.7)); q = add(q, [Math.sin(b) * Math.cos(u) * (L / n), Math.max(0.2, Math.sin(u)) * (L / n), Math.cos(b) * Math.cos(u) * (L / n)]); path.push(q); radii.push(w * (1 - (0.75 * (i + 1)) / n)); if (depth && (!l || i === 0) && r() < 0.85) grow(q, b + (r() < 0.5 ? 1 : -1) * (0.8 + r()), u - 0.25, L * 0.45, w * 0.55, depth - 1); }
    out.push(tube(path, radii, l === 2 ? 3 : l ? 3 : 5));
  };
  grow([0, -0.2, 0], v, 1.35, l ? 3.9 : 2.7, 0.2, l === 2 ? 0 : l ? 1 : 2); if (l !== 2) { grow([0.1, -0.2, 0], v + 2, 1.15, 1.9, 0.15, 1); grow([-0.1, -0.2, 0.1], v + 4.2, 1.2, 1.5, 0.12, l ? 0 : 1); }
  return [part({ ...join(...out), crease: 30 }, { c: (f) => (f.y < 0.4 ? '#5a6474' : f.g % 4 === 1 ? '#e2f0ff' : '#94b0d2'), v: 0.1, top: 0.1, glow: (f) => (f.y < 0.4 ? 0 : 0.22), surf: 'ice' }), ...(l === 2 ? [] : [part(xf(loft([{ y: -0.2, r: 0.85 }, { y: 0.1, r: 0.55 }, { y: 0.2, r: 0.24 }], { n: l ? 6 : 10 }), {}), { c: '#4c5058', v: 0.08, top: 0.16, surf: 'stone' })])];
}

/** Coral: three of the hundred ways it has found to be a plant without being one. */
export function coral(v: number, l: Level): Prop {
  const r = mulberry32(9800 + v * 41), [a1, b1, c1] = ([['#d8604c', '#f0a070', '#c8486c'], ['#c89a3c', '#ecca74', '#7a5cb0'], ['#a85c9c', '#e09ac8', '#4c9aa4']] as const)[v]!, fans = cards(), lumps: Poly[] = [], pipes: Poly[] = [], round: V3 = [0, 0, 0];
  for (let i = 0; i < (l === 2 ? 2 : l ? 3 : 6); i++) { const a = i * 1.9 + v, z = 1.0 + r() * 0.9; card('fan', polar(a, 0.35, -0.1), [Math.sin(a) * 0.25, 1, Math.cos(a) * 0.25], polar(a + 0.5 + r(), 1), z * 1.2, z, fans); }
  if (l !== 2) for (let i = 0; i < (l ? 1 : 4); i++) lumps.push(stone(r, polar(i * 1.7 + 0.6, 0.55, 0.12), [0.42, 0.32, 0.4], { detail: l ? 0 : 1, cuts: 0, rough: 0.06 }));
  if (!l) for (let i = 0; i < 9; i++) { const p = polar(3.4 + i * 0.32, 0.5 + r() * 0.28), H = 0.5 + r() * 0.7; pipes.push(tube([add(p, [0, -0.1, 0]), add(p, [(r() - 0.5) * 0.12, H, (r() - 0.5) * 0.12])], [0.075, 0.1], 6)); }
  return [part(fans, { c: a1, v: 0.12, top: 0, round, sway: (_x, y) => Math.max(0, y) * 0.03 }), ...(lumps.length ? [part(join(...lumps), { c: b1, v: 0.1, top: 0.12, surf: 'moss' as const })] : []), ...(pipes.length ? [part(join(...pipes), { c: (f) => (f.ny > 0.7 ? '#3a2a34' : c1), v: 0.1, surf: 'none' as const })] : [])];
}
export const STRANGE: Readonly<Record<'iceblock' | 'serac' | 'saltpillar' | 'lavarock' | 'lavaspire' | 'crystal' | 'riftrock' | 'fulgurite' | 'coral', WildEntry>> = {
  iceblock: three(iceblock), serac: three(serac), saltpillar: three(saltpillar), lavarock: three(lavarock), lavaspire: three(lavaspire), crystal: three(crystal), riftrock: three(riftrock), fulgurite: three(fulgurite), coral: three(coral),
};
export { splinter };
