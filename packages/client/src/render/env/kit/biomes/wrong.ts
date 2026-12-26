import { mulberry32, type Rng } from '@frontier/shared';
import type { Leaves } from '../trees.ts';
import { above, add, along, blot, bole, card, cards, crown, evenly, join, leaves, loft, mix, part, polar, pole, puff, ridges, roots, stone, tube, xf, type Girth, type Paint, type Poly, type Prop, type V3 } from './shapes.ts';
import { bark, bones, drape, wood } from './timber.ts';
import type { Level, WildEntry } from './types.ts';

/** What grows where something is wrong, and what is left of things that grew there before. */
const three = (build: WildEntry['build']): WildEntry => ({ variants: 3, build });

/** Shelves of fungus climbing a trunk: `at(t)` gives its middle and radius. Lit from below by themselves. */
function shelves(r: Rng, n: number, at: (t: number) => { p: V3; r: number }, y0: number, y1: number, z: number, c: string, glow: number, sides = 7): Prop {
  const tops: Poly[] = []; let a = r() * 6;
  for (let i = 0; i < n; i++) { const t = mix(y0, y1, (i + r() * 0.5) / n), q = at(t), w = z * (0.5 + r() * 0.8) * (1.1 - 0.5 * (i / n)); a += 0.35 + r() * 0.75; tops.push(xf(loft([{ y: -0.05 * w, rx: w * 0.55, rz: w * 0.42 }, { y: 0.08 * w, rx: w * 0.98, rz: w * 0.8 }, { y: 0.17 * w, rx: w, rz: w * 0.82 }, { y: 0.34 * w, rx: w * 0.55, rz: w * 0.42 }], { n: sides }), { p: add(q.p, polar(a, q.r * 0.96 + w * 0.12)), r: [0.12, a, 0] })); }
  return [part(join(...tops), { c, v: 0.12, top: 0, surf: 'none', glow: (f) => (f.ny < 0.25 ? glow : glow * 0.35) })];
}

/** Tree of the Gloam: black, bare, as if it had tried to get out of the ground and been called back. */
export function gloamtree(v: number, l: Level): Prop {
  const seed = 7000 + v * 31, h = 27, o = { h, girth: 0.92, from: 0.32, top: 0.74, limbs: 11, reach: 0.34, rise: [0.35, 1.15] as const, crook: 1.7, sub: 2, cone: 0.2, flare: 1.15, droop: 0.2 }, b = bones(o, seed), r = mulberry32(seed + 1), skin: Paint = { c: (f) => (f.ny > 0.6 ? '#3a4058' : f.g % 5 === 1 ? '#2f2e3e' : '#22212d'), v: 0.08, top: 0.22, surf: 'bark' }, hue = ['#4fd6dc', '#9a7cf4', '#54b4f0'][v]!;
  const at = (t: number): { p: V3; r: number } => { const i = Math.min(b.trunk.length - 2, Math.floor(t * (b.trunk.length - 1))), k = t * (b.trunk.length - 1) - i, p = b.trunk[i]!, q = b.trunk[i + 1]!; return { p: [mix(p.p[0], q.p[0], k), mix(p.p[1], q.p[1], k), mix(p.p[2], q.p[2], k)], r: mix(p.r, q.r, k) }; };
  if (l === 2) {
    const arms = b.limbs.filter((q) => !q.side).filter((_, i) => i % 4 === 1 || i === 10).map((q) => tube([q.p[0]!, q.p[2]!, q.p[4]!], [0.34, 0.2, 0.05], 3));
    return [part(join(tube([[0, -0.5, 0], b.trunk[4]!.p, b.trunk[7]!.p], [1.4, 0.8, 0.25], 3), ...arms), { c: '#262534', v: 0.05, surf: 'none' }), ...shelves(r, 1, at, 0.35, 0.5, 1.7, hue, 0.8, 4)];
  }
  const claws: Poly[] = [], rags = cards();
  if (!l) {
    // Every limb ends in fingers.
    for (const t of b.tips) for (let k = 0; k < 2; k++) { const a = t.a + (k ? 0.6 : -0.5) + r() * 0.3, L = 1.0 + r() * 1.2; claws.push(tube([t.at, add(t.at, polar(a, L * 0.6, L * 0.25)), add(t.at, polar(a + 0.4, L, -L * 0.1))], [0.05, 0.03, 0.004], 3)); }
    drape(b, r, 'hanging', 16, 5, 1.1, 5.6, rags, card);
  }
  const out: Prop = [part(join(...wood(b, l, ridges(mulberry32(seed + 3), 6, 0.3)), ...claws, ...(l ? [] : roots(r, 8, 1.0, 2.6, 0.34, 0.9))), skin), ...shelves(r, l ? 5 : 13, at, 0.13, 0.62, 0.62, hue, 0.85, l ? 5 : 8)];
  if (!l) out.push(part(rags, { c: '#39405a', v: 0.12, top: 0, surf: 'none', sway: (_x, y) => Math.max(0, 14 - y) * 0.016 }));
  return out;
}

/** A tree with the blight in it. It has swollen, it has burst, and it is still trying to put out leaves. */
export function blighttree(v: number, l: Level): Prop {
  const seed = 7100 + v * 37, h = 14, o = { h, girth: 0.62, from: 0.36, top: 0.66, limbs: 9, reach: 0.36, rise: [0.25, 0.9] as const, crook: 1.5, sub: 1, cone: 0.15, flare: 1.2, droop: 0.34, bare: 0.3 }, b = bones(o, seed), r = mulberry32(seed + 1), c = crown(), leaf: Leaves = v === 1 ? ['#5a4030', '#8c5a3a', '#b07c44'] : ['#5c5630', '#918a42', '#bcb05c'], round: V3 = [b.mid[0], b.mid[1] - 2, b.mid[2]], sores: Poly[] = [], pods: Poly[] = [];
  if (l === 2) { blot(c, r, 'twigs', b.mid, b.half[0], b.half[1] + 0.6, 6, 0.9); return [pole(b.mid[1] + 1, 0.7, '#574a42'), ...leaves(c, leaf, { round })]; }
  for (const t of b.tips) if (!t.dead) puff(c, r, add(t.at, [0, -0.2, 0]), [1.1, 0.8, 1.1], { card: 'twigs', n: l ? 2 : 10, size: l ? 2.3 : 1.25, deep: 0.1 });
  for (let i = 0; i < (l ? 3 : 10); i++) { const y = 0.4 + r() * 4.6, a = r() * 6.28, z = 0.2 + r() * 0.34; const j = b.trunk.findIndex((g) => g.p[1] > y), q = b.trunk[Math.max(1, j) - 1]!, u = b.trunk[Math.max(1, j)]!, t = (y - q.p[1]) / Math.max(0.01, u.p[1] - q.p[1]); sores.push(stone(r, add([mix(q.p[0], u.p[0], t), y, mix(q.p[2], u.p[2], t)], polar(a, mix(q.r, u.r, t) * 0.92)), [z, z * 1.15, z * 0.8], { detail: l ? 0 : 1, cuts: 0, rough: 0.12, yaw: a })); }
  // Sacs on the undersides of the limbs, ripe ones low.
  for (let i = 0; i < (l ? 3 : 12); i++) { const q = b.limbs[Math.floor(r() * b.limbs.length)]!, p = along(q.p, 0.35 + r() * 0.6), z = 0.12 + r() * 0.17; if (p[1] > 3.4) pods.push(xf(loft([{ y: 0.1, r: 0.03 }, { y: -z, r: z * 0.7 }, { y: -z * 2.2, r: z }, { y: -z * 3.1, r: z * 0.5 }], { n: l ? 4 : 6, phase: r() }), { p })); }
  return [
    part(join(...wood(b, l, ridges(mulberry32(seed + 2), 5, 0.35)), ...(l ? [] : roots(r, 6, 0.7, 1.7, 0.2, 0.45))), { c: bark('#5b4d44', '#746456', '#6d6a3c', 1.2), v: 0.08, top: 0.12, fade: [0, 4, 0.7], surf: 'bark' }),
    part(join(...sores), { c: (f) => (f.ny > 0.5 ? '#b08a56' : f.g % 3 ? '#8f4c36' : '#a4643e'), v: 0.12, top: 0.1, surf: 'moss' }), part(join(...pods), { c: (f) => (f.g % 2 ? '#c8b43c' : '#a8a03a'), v: 0.12, top: 0, glow: 0.24, surf: 'none', sway: above(3, 0.02) }),
    ...leaves(c, leaf, { round, sway: above(4, 0.02), v: 0.16 }),
  ];
}

/** Burnt through and still standing. The fire has gone in, not out. */
export function burnttree(v: number, l: Level, hot = false): Prop {
  const seed = 7200 + v * 41, h = 15, o = { h, girth: 0.46, from: 0.36, top: [0.8, 0.62, 0.9][v]!, limbs: 9, reach: 0.2, rise: [0.3, 1] as const, crook: 0.8, sub: 1, cone: 0.3, flare: 1.2, bare: 1 }, b = bones(o, seed), r = mulberry32(seed + 1), end = b.trunk[b.trunk.length - 1]!, coals: Poly[] = [], spikes: Poly[] = [];
  if (l === 2) return [part(join(tube([[0, -0.5, 0], b.trunk[4]!.p, end.p], [0.7, 0.42, 0.1], 3), ...b.limbs.filter((q, i) => !q.side && i % 3 === 0).map((q) => tube([q.p[0]!, q.p[2]!, q.p[4]!], [0.17, 0.1, 0.02], 3))), { c: '#2c2726', v: 0.05, surf: 'none' })];
  // Snapped, not sawn.
  for (let i = 0; i < 4; i++) spikes.push(tube([add(end.p, polar(i * 1.6, 0.07, -0.3)), add(end.p, polar(i * 1.6 + r(), 0.1, 0.4 + r() * 0.8))], [0.09, 0.006], 3));
  const limbs = b.limbs.filter((_, i) => Math.floor(i / 2) % 3 !== 1).map((q) => ({ ...q, p: q.p.slice(0, q.side ? 3 : 4), w: q.w.map((w, i) => (i === (q.side ? 2 : 3) ? Math.max(0.03, w) : w)) }));
  if (!l) for (const q of limbs) if (r() < 0.55) { const p = q.p[q.p.length - 1]!; coals.push(stone(r, p, [0.055, 0.055, 0.055], { detail: 0, cuts: 0 })); }
  const trunk = bole(l ? b.trunk.filter((_, i) => i % 2 === 0 || i === 7) : b.trunk, l ? evenly(6) : ridges(mulberry32(seed + 2), 4, 0.34)), arms = limbs.map((q) => tube(q.p, q.w.slice(0, q.p.length), l ? 3 : 5));
  return [
    // The trunk is char, cracked like a hearth; beside lava there are still coals under it. Elsewhere one in three has a spark left.
    part(trunk, { c: (f) => (f.ny > 0.3 ? '#6b6462' : f.g % 5 === 1 ? '#3a3230' : '#2b2523'), v: 0.08, top: 0.2, surf: 'lava', glow: hot ? 0.052 : 0 }),
    part(join(...arms, ...spikes, ...(l ? [] : roots(r, 6, 0.5, 1.4, 0.16, 0.35))), { c: (f) => (f.ny > 0.6 ? '#77706c' : '#2f2927'), v: 0.08, top: 0.2, surf: 'bark' }), ...(coals.length && (hot || v === 1) ? [part(join(...(hot ? coals : coals.slice(0, 1))), { c: '#d8501a', glow: hot ? 0.55 : 0.4, v: 0.1, surf: 'none' })] : []),
  ];
}

const AGATE: readonly (readonly [string, string, string, string])[] = [['#b8795c', '#d9b48a', '#8a4a44', '#e6d6bc'], ['#a88c78', '#cdb79c', '#6d5a64', '#d8c8b4'], ['#9a6c58', '#c89a70', '#5e4a58', '#d4b896']];
/** A tree that has been stone for longer than there have been people to wonder at it. */
export function petrified(v: number, l: Level): Prop {
  const r = mulberry32(7300 + v * 43), H = [5.6, 7, 3.6][v]!, tilt = (r() - 0.5) * 0.12, col = AGATE[v]!, rings: Girth[] = [[-0.4, 1.2, 0.4], [0.2, 0.98, 0.3], [1.2, 0.82, 0.16], [H * 0.5, 0.72, 0.12], [H * 0.86, 0.66, 0.1], [H, 0.6, 0.06]].map(([y, q, k]) => ({ p: [y! * tilt, y!, y! * tilt * 0.4], r: q!, k: k! })), shape = l === 2 ? evenly(5) : l ? evenly(7) : ridges(r, 5, 0.32), drums: Poly[] = [], faces: Poly[] = [], arms: Poly[] = [];
  // Its rings, grown over with agate: dark rim, bright bands, a red heart.
  const slice = (c: V3, q: number, tip: V3): void => { (l === 2 ? [1] : [1, 0.78, 0.5, 0.22]).forEach((k, i) => faces.push(xf(loft([{ y: -0.02, r: q * k }, { y: 0.012 + i * 0.012, r: q * k * 0.98 }], { n: l ? 6 : 12, capBot: false }), { p: c, r: tip }))); };
  const top = rings[rings.length - 1]!;
  slice(add(top.p, [0, 0.0, 0]), top.r * 0.97, [0, 0, 0]);
  if (l !== 2) for (let i = 0; i < 2 + (l ? 0 : 1); i++) { const a = 1 + i * 2.2 + r(), d = 1.2 + r() * 0.25, q = 0.34 + r() * 0.1, L = 0.5 + r() * 0.3, yaw = r() * 6.28; drums.push(xf(loft([{ y: 0, r: q }, { y: L * 0.5, r: q * 1.05 }, { y: L, r: q * 0.97 }], { n: l ? 6 : 10 }), { p: polar(a, d, q * 0.8), r: [Math.PI / 2, yaw, 0] })); const e: V3 = add(polar(a, d, q * 0.8), [Math.sin(yaw) * L, 0, Math.cos(yaw) * L]); if (!l) slice(e, q * 0.95, [Math.PI / 2, yaw, 0]); }
  if (!l && v < 2) for (let i = 0; i < 3; i++) { const a = i * 2.3 + v, y = H * (0.5 + i * 0.14); arms.push(tube([polar(a, 0.4, y), polar(a, 1.05, y + 0.35), polar(a + 0.1, 1.25 + r() * 0.4, y + 0.6)], [0.24, 0.19, 0.16], 6)); }
  const body: Paint = { c: (f) => (f.g % 7 === 2 ? col[1] : f.g % 5 === 1 ? col[2] : col[0]), v: 0.08, top: 0.14, fade: [0, 2.4, 0.72], surf: l === 2 ? 'none' : 'bark' };
  return [part(join(bole(rings, shape), ...drums, ...arms), body), part(join(...faces), { c: (f) => col[[2, 3, 1, 2][Math.floor(f.g / (l ? 7 : 13)) % 4] as 0]!, v: 0.05, top: 0.12, surf: l === 2 ? 'none' : 'stone', crease: 20 })];
}

/** Cap, gills and stalk of a mushroom one could live under. */
export function toadstool(r: Rng, o: { p: V3; h: number; cap: number; /** Height of the cap as a share of its width. */ dome: number; lean: number; a: number; skin: string; spots?: string; gills: string; glow: number; stalk: string }, l: Level): Prop {
  const top: V3 = add(o.p, [Math.sin(o.a) * o.lean, o.h, Math.cos(o.a) * o.lean]), n = l === 2 ? 6 : l ? 9 : 18, w = o.cap, d = o.dome * w, q = w * 0.17, tip: V3 = [Math.cos(o.a) * o.lean * 0.06, 0, -Math.sin(o.a) * o.lean * 0.06], place = { p: top, r: tip };
  const stem = tube([add(o.p, [0, -0.3, 0]), add(o.p, [0, o.h * 0.08, 0]), add(o.p, [Math.sin(o.a) * o.lean * 0.35 - 0.06 * o.h * Math.cos(o.a), o.h * 0.5, Math.cos(o.a) * o.lean * 0.35]), top], [q * 1.75, q * 1.3, q * 0.95, q * 0.9], l === 2 ? 4 : l ? 6 : 10);
  const cap = xf(loft([{ y: -0.16 * d, r: w * 0.97 }, { y: 0, r: w }, { y: d * 0.34, r: w * 0.86 }, { y: d * 0.68, r: w * 0.58 }, { y: d * 0.92, r: w * 0.26 }, { y: d, r: w * 0.04 }], { n, capBot: false }), place), out: Prop = [part(stem, { c: o.stalk, v: 0.05, fade: [0, o.h * 0.4, 0.66], surf: l === 2 ? 'none' : 'bark' }), part(cap, { c: o.skin, v: 0.07, top: 0.16, surf: l === 2 ? 'none' : 'cloth' })];
  // The underside is what lights the ground.
  const gills = xf(loft([{ y: -0.02 * d, r: q * 0.95 }, { y: -0.17 * d, r: w * 0.965 }], { n: l ? n : 36, capTop: false, capBot: false }), place);
  out.push(part(gills, { c: (f) => (f.g % 2 ? o.gills : o.stalk), v: 0.05, top: 0, glow: (f) => (f.g % 2 ? o.glow : o.glow * 0.45), surf: 'none', crease: 0 }));
  if (l) return out;
  // A torn veil round the stalk.
  const ring = add(top, [0, -o.h * 0.2, 0]); out.push(part(xf(loft([{ y: 0.1, r: q * 0.9 }, { y: 0, r: q * 1.9 }, { y: -0.16, r: q * 2.2 }], { n: 10, capTop: false, capBot: false, arc: [0, 6.2], thick: 0.03 }), { p: ring }), { c: o.stalk, v: 0.08, surf: 'cloth' }));
  if (o.spots) out.push(part(join(...Array.from({ length: 15 }, (_, i) => { const t = 0.22 + 0.68 * Math.sqrt((i + 0.5) / 15), a = i * 2.4, y = d * (1 - t ** 2.1) * 0.98; return xf(stone(r, [0, 0, 0], [w * 0.085, w * 0.03, w * 0.085], { detail: 0, cuts: 0 }), { p: add(top, polar(a, w * t * 0.97, y)), r: [0, a, 0] }); })), { c: o.spots, v: 0.08, glow: o.glow * 0.6, surf: 'none', crease: 80 }));
  return out;
}
const CAPS: readonly (readonly [string, string, string, string])[] = [['#3d4a78', '#7fe6e2', '#4fd0d8', '#8890a4'], ['#6a3f7c', '#dba8f4', '#a87cf2', '#8f869c'], ['#7c5a44', '#e0cf98', '#c8c060', '#a0957e']];
export function giantcap(v: number, l: Level): Prop {
  const r = mulberry32(7400 + v * 47), [skin, spots, gills, stalk] = CAPS[v]!, big = { p: [0, 0, 0] as V3, h: [8, 7.2, 6.2][v]!, cap: [3.7, 3.2, 4.0][v]!, dome: [0.42, 0.72, 0.26][v]!, lean: 0.7, a: v * 2, skin, spots, gills, glow: 0.62, stalk };
  return [...toadstool(r, big, l), ...(l === 2 ? [] : [...toadstool(r, { ...big, p: polar(2.2 + v, 0.85), h: big.h * 0.36, cap: big.cap * 0.3, lean: 0.35, a: 2.2 + v }, l), ...toadstool(r, { ...big, p: polar(4.4 + v, 0.75), h: big.h * 0.12, cap: big.cap * 0.13, lean: 0.1, a: 4.4 + v }, l)])];
}
/** Lantern caps: thin stalks as high as a house door and higher, each with a light on it. */
export function glowcap(v: number, l: Level): Prop {
  const r = mulberry32(7500 + v * 53), hue = ['#5fe0e4', '#a88af6', '#66bcf6'][v]!, stems: Poly[] = [], bells: Poly[] = [], n = l === 2 ? 2 : l ? 4 : 6;
  for (let i = 0; i < n; i++) {
    const a = i * 2.1 + r(), H = 5 * (i ? 0.35 + r() * 0.5 : 1), d = i ? 0.2 + r() * 0.26 : 0, out = i ? 0.5 + r() * 0.7 : 0.25, s = polar(a, d, -0.1), e: V3 = add(polar(a, d + out), [0, H, 0]), w = 0.34 + 0.2 * (H / 5);
    // The stalk bows under its own light.
    stems.push(tube([s, polar(a, d + out * 0.2, H * 0.55), polar(a, d + out * 0.62, H * 0.95), e], [0.11 * w * 2, 0.075 * w * 2, 0.06 * w * 2, 0.05], l ? 3 : 6));
    bells.push(xf(loft(l === 2 ? [{ y: -w * 0.9, r: w * 0.95 }, { y: -w * 0.1, r: w * 0.7 }, { y: w * 0.3, r: w * 0.06 }] : [{ y: -w * 0.95, r: w * 0.86 }, { y: -w * 0.75, r: w * 0.95 }, { y: -w * 0.2, r: w * 0.72 }, { y: w * 0.16, r: w * 0.36 }, { y: w * 0.3, r: w * 0.06 }], { n: l === 2 ? 4 : l ? 6 : 10, phase: r() }), { p: e, r: [Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3] }));
  }
  return [part(join(...stems), { c: '#6d7690', v: 0.06, glow: 0.12, surf: 'none', sway: above(0.6, 0.02) }), part(join(...bells), { c: hue, v: 0.08, top: 0, surf: 'none', sway: above(0.6, 0.02), glow: (f) => (f.ny < -0.3 ? 0.95 : 0.5) })];
}
export const WRONG: Readonly<Record<'gloamtree' | 'blighttree' | 'burnttree' | 'petrified' | 'giantcap' | 'glowcap', WildEntry>> = { gloamtree: three(gloamtree), blighttree: three(blighttree), burnttree: three(burnttree), petrified: three(petrified), giantcap: three(giantcap), glowcap: three(glowcap) };
