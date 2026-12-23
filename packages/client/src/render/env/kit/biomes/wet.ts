import { mulberry32, type Rng } from '@frontier/shared';
import { vine } from '../curve.ts';
import type { Leaves } from '../trees.ts';
import { palm } from './dry.ts';
import { TAU, above, add, along, arc, blot, bole, card, cards, crown, evenly, join, leaves, loft, mix, moved, part, polar, pole, puff, ridges, rock, roots, strip, tube, xf, type Girth, type Poly, type Prop, type V3 } from './shapes.ts';
import { bark, bones, clothe, drape, leafy, wood, type Bones } from './timber.ts';
import type { Level, WildEntry } from './types.ts';

/** What stands in water, and what stands in rain. */
const three = (build: WildEntry['build']): WildEntry => ({ variants: 3, build });

/** Mangrove: it does not stand in the mud, it stands over it, on a cage of its own roots. */
export function mangrove(v: number, l: Level): Prop {
  const r = mulberry32(6000 + v * 13), H = 2.5 + v * 0.3, leaf: Leaves = v === 1 ? ['#3c4a22', '#6c8034', '#a8b04c'] : ['#2c4424', '#4e7436', '#8ca84c'];
  const top = moved(leafy({
    h: 8.6, girth: 0.34, from: 0.3, top: 0.56, limbs: 8, reach: 0.42, rise: [0.3, 1], crook: 1.1, sub: 1, cone: 0.15, flare: 0.2, leaf, bark: bark('#5f5444', '#7b6e5a'), card: 'bough', clump: 1.5, flat: 0.6, n: 16, size: 1.4, heart: 0.36, fill: 3, sway: 0.02,
  }, 6010 + v * 17, l), [0, H, 0]);
  if (l === 2) return [...top, part(tube([[-1.1, 0, 0.3], [0, H, 0], [1.1, 0, -0.3]], [0.12, 0.3, 0.12], 3), { c: '#5a4e40', surf: 'none' })];
  const legs: Poly[] = [], n = l ? 7 : 15;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r() * 0.35, y = H * (0.45 + r() * 0.65), d = 1.25 + r() * 0.95, w = 0.075 + r() * 0.06, p: V3[] = [polar(a, 0.12, y), polar(a, d * 0.45, y * 0.96 + 0.1), polar(a + 0.12, d * 0.85, y * 0.55), polar(a + 0.16, d, -0.5)];
    legs.push(l ? tube(p, [w * 1.2, w, w, w * 0.8], 3) : vine(p, [w * 1.3, w, w * 0.92, w * 0.8], 5, 2));
    // Some fork before they reach the ground.
    if (!l && i % 3 === 0) legs.push(tube([p[1]!, polar(a - 0.3, d * 0.8, y * 0.5), polar(a - 0.42, d * 0.92, -0.4)], [w * 0.8, w * 0.7, w * 0.6], 4));
  }
  if (!l) for (let i = 0; i < 5; i++) { const a = i * 1.3 + r(), d = 1.9 + r() * 1.5; legs.push(tube([polar(a, d, H + 2.6), polar(a + 0.05, d + 0.1, 1.4), polar(a, d, 0.8 + r())], [0.03, 0.022, 0.006], 3)); }
  // The tide has painted them.
  return [...top, part(join(...legs), { c: (f) => (f.y < 0.55 ? '#3b382c' : f.g % 5 === 1 ? '#7a6a54' : '#61533f'), v: 0.07, surf: 'bark' })];
}

/** Swamp cypress: feet like a cathedral, a flat ragged top, and grey beards that nobody has ever combed. */
export function bogcypress(v: number, l: Level): Prop {
  const seed = 6100 + v * 19, h = 27, o = { h, girth: 0.6, from: 0.4, top: v === 2 ? 0.8 : 0.92, limbs: 13, reach: 0.21, rise: [0.05, 0.35] as const, crook: 0.7, sub: 1, cone: 0.35, bare: v === 2 ? 0.35 : 0.12, flare: 0.1, droop: 0.14 }, b = bones(o, seed), r = mulberry32(seed + 1), c = crown(), leaf: Leaves = v === 1 ? ['#5a3c20', '#96602c', '#c08a44'] : ['#3a4826', '#667a38', '#98a254'], round: V3 = [b.mid[0], b.mid[1] - 4, b.mid[2]], skin = bark('#5e5448', '#7a6e5e', '#5a6638', 4);
  const foot: Girth[] = ([[-0.6, 1.62, 0.55], [0.3, 1.3, 0.5], [1.5, 1.0, 0.42], [3.2, 0.72, 0.3], [5.4, 0.58, 0.14], [8, 0.52, 0]] as const).map(([y, q, k]) => ({ p: [0, y, 0], r: q, k }));
  if (l === 2) { for (let i = 0; i < 7; i++) { const t = i / 6, a = i * 2.4 + r(), q = 5.6 - Math.abs(t - 0.6) * 3; card('needles', [0, mix(12, 23, t), 0], [Math.sin(a), 0.02, Math.cos(a)], [(r() - 0.5) * 0.9, 1, (r() - 0.5) * 0.9], q * 1.6, q, i > 3 ? c.light : c.mid); } return [pole(23, 0.62, '#5e5448'), ...leaves(c, leaf, { round })]; }
  for (const t of b.tips) if (!t.dead) puff(c, r, add(t.at, [0, 0.15, 0]), [1.9, 0.5, 1.9], { card: 'needles', n: l ? 4 : 14, size: l ? 2.8 : 1.65, lay: 'flat', deep: 0.1 });
  const beard = cards();
  if (!l) drape(b, r, 'hanging', 30, 4.4, 1.5, 5.6, beard, card); else for (const q of b.limbs.filter((_, i) => i % 4 === 0)) card('hanging', q.p[Math.min(3, q.p.length - 1)]!, [0, -1, 0], polar(q.a + 1.57, 1), 2.4, 3.4, beard);
  const shafts = wood({ ...b, trunk: [{ p: [0, 7, 0], r: 0.56 }, ...b.trunk.filter((g) => g.p[1] > 7.2)] }, 0, undefined, l ? 6 : 8).slice(0, 1), limbs = wood(b, l).slice(1);
  return [
    part(join(bole(foot, l ? evenly(8) : ridges(r, 9, 0.3)), ...shafts, ...limbs), { c: (f) => (f.y < 0.7 ? '#403a2c' : skin instanceof Function ? skin(f) : skin), v: 0.07, top: 0.1, fade: [0, 5, 0.68], surf: 'bark' }),
    ...leaves(c, leaf, { round, sway: above(9, 0.009) }), part(beard, { c: '#8b9478', v: 0.14, top: 0, round, sway: (_x, y) => Math.max(0, 16 - y) * 0.018 }),
  ];
}

/** Sea palm: leans out over the water to see what is coming. */
export const shorepalm = (v: number, l: Level): Prop => palm({ h: 12.5 - v * 0.8, girth: 0.25, lean: [2.6, 4.2, -1.2][v]!, bow: 0.42, fronds: 19, reach: 3.9, leaf: v === 1 ? ['#46602c', '#7c9838', '#b8bc54'] : ['#2f5a30', '#548a3c', '#94ac4c'], skirt: 3, seed: 6200 + v * 7, fruit: '#6d6a34', rings: 10 }, l);

/** Leaves the size of a man, sprouting from bark and stone. */
export function perched(r: Rng, at: V3, a: number, z: number, into: Poly, kind: 'bigleaf' | 'frond' = 'bigleaf'): void {
  if (kind === 'frond') { for (let i = 0; i < 4; i++) strip('frond', arc(at, a + (i - 1.5) * 0.7, z * (0.8 + r() * 0.4), 0.5, 1, 2), z * 0.42, 0, into); return; }
  for (let i = 0; i < 2; i++) { const b = a + (i ? 0.6 : -0.4); card('bigleaf', at, [Math.sin(b) * 0.7, 0.8, Math.cos(b) * 0.7], [-Math.sin(b), 0.6, -Math.cos(b)], z, z, into); }
}
/** The roof of the jungle. Its buttresses are walls one can lose somebody behind. */
export function junglegiant(v: number, l: Level): Prop {
  const seed = 6300 + v * 23, h = 46, o = { h, girth: 1.0, from: 0.52, top: 0.76, limbs: 10, reach: 0.27, rise: [0.35, 1.05] as const, crook: 0.5, sub: 1, cone: 0.15, flare: 0.05 }, b = bones(o, seed), r = mulberry32(seed + 1), c = crown(), leaf: Leaves = v === 1 ? ['#33501e', '#5f8a2e', '#a4b844'] : v === 2 ? ['#2c4a30', '#4c7c48', '#86aa58'] : ['#28481f', '#48782e', '#8aa843'], round: V3 = [b.mid[0], b.mid[1] - 6, b.mid[2]];
  if (l === 2) { blot(c, r, 'bough', b.mid, b.half[0] + 3, b.half[1] + 2.2, 9); return [pole(b.mid[1], 1.1, '#7e7666'), ...leaves(c, leaf, { round })]; }
  clothe(c, r, b, { card: 'bough', clump: 3.7, flat: 0.52, n: 17, size: 3.1, heart: 0.36, fill: 5 }, l);
  const fins: Girth[] = ([[-0.6, 1.25, 1.35], [0.4, 1.18, 1.05], [1.6, 1.12, 0.72], [3.4, 1.06, 0.42], [6, 1.0, 0.2], [10, 0.95, 0.05]] as const).map(([y, q, k]) => ({ p: [0, y, 0], r: q, k })), shaft = wood({ ...b, trunk: [{ p: [0, 9.5, 0], r: 0.96 }, ...b.trunk.filter((g) => g.p[1] > 10)] }, 0, undefined, l ? 6 : 9)[0]!;
  const out: Prop = [part(join(bole(fins, l ? ridges(mulberry32(seed + 2), 5, 0.12) : ridges(mulberry32(seed + 2), 6, 0.12)), shaft, ...wood(b, l).slice(1)), { c: (f) => (f.y < 7 && f.nx - f.nz * 0.6 < -0.5 ? '#5e7038' : f.g % 6 === 1 ? '#6d6656' : '#8d8573'), v: 0.06, top: 0.1, fade: [0, 9, 0.62], surf: 'bark' }), ...leaves(c, leaf, { round, sway: above(24, 0.006) })];
  if (l) return out;
  // Creepers: ropes down to the ground, and curtains that end over one's head.
  const ropes: Poly[] = [], curtain = cards(), plants = cards();
  for (let i = 0; i < 6; i++) { const q = b.limbs[i * 2]!, s = along(q.p, 0.35 + r() * 0.4), e = polar(q.a + (r() - 0.5) * 0.9, 1.9 + r() * 1.1); ropes.push(vine([s, [mix(s[0], e[0], 0.35) + r() - 0.5, s[1] * 0.62, mix(s[2], e[2], 0.35) + r() - 0.5], [e[0] * 1.15, 7, e[2] * 1.15], [e[0], -0.2, e[2]]], [0.07, 0.085, 0.075, 0.1], 4, 3)); }
  for (let i = 0; i < 2; i++) { const a = i * 2.8 + v; ropes.push(vine(Array.from({ length: 6 }, (_, k): V3 => polar(a + k * 0.75, 1.62 - k * 0.1, 0.3 + k * 3.6)), [0.15, 0.13, 0.12, 0.1, 0.08, 0.03], 5, 3)); }
  drape(b, r, 'hanging', 22, 9, 2.0, 8, curtain, card);
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, y = 5.8 + i * 1.9 + r(); perched(r, polar(a, 1.0, y), a, 1.5 + r() * 0.9, plants, i % 3 ? 'frond' : 'bigleaf'); }
  out.push(part(join(...ropes), { c: (f) => (f.g % 4 === 1 ? '#5a6034' : '#5a4a36'), v: 0.08, surf: 'bark', sway: (_x, y) => Math.max(0, Math.min(y - 3, 26 - y)) * 0.004 }), part(curtain, { c: '#557838', v: 0.18, top: 0, round, sway: (_x, y) => Math.max(0, 24 - y) * 0.012 }), part(plants, { c: '#4f8238', v: 0.2, top: 0, round: [0, 8, 0], sway: above(0, 0.002) }));
  return out;
}

/** Tree fern: older than flowers, and the only thing down here that lets light through. */
export function treefern(v: number, l: Level): Prop {
  const r = mulberry32(6400 + v * 11), H = 4.3 + v * 0.35, lean = (v - 1) * 0.5, top: V3 = [lean, H, 0.1], light = cards(), dark = cards(), dead = cards(), round: V3 = [lean, H - 1.6, 0], n = l === 2 ? 6 : l ? 8 : 17, reach = 2.9;
  for (let i = 0; i < n; i++) { const t = i / n; strip('frond', arc(top, i * 2.39996 + r() * 0.3, reach * (0.85 + r() * 0.3), mix(0.95, 0.35, t), 0.72 + r() * 0.2, l === 2 ? 1 : l ? 2 : 4), reach * (l ? 0.46 : 0.36), l ? 0 : 0.25, i % 3 ? dark : light, 0.9); }
  if (!l) for (let i = 0; i < 7; i++) strip('frond', arc(add(top, [0, -0.15, 0]), i * 0.95 + r(), 1.5, -0.35, 1.1, 2), 0.6, 0, dead);
  const stem = tube([[0, -0.3, 0], [0.05, 0.3, 0], [lean * 0.4 + 0.1, H * 0.5, 0.05], top], [0.36, 0.24, 0.2, 0.26], l === 2 ? 3 : l ? 5 : 8), curls: Poly[] = [];
  // Young fronds, still rolled up.
  if (!l) for (let i = 0; i < 4; i++) { const a = i * 1.7, s = add(top, polar(a, 0.1, 0.05)); curls.push(vine([s, add(s, polar(a, 0.16, 0.62)), add(s, polar(a, 0.34, 0.86)), add(s, polar(a, 0.42, 0.68)), add(s, polar(a, 0.3, 0.64))], [0.035, 0.03, 0.03, 0.026, 0.02], 4, 2)); }
  const sway = above(H * 0.5, 0.03), out: Prop = [part(stem, { c: (f) => (f.g % 3 ? '#4d3c2b' : '#5f4c36'), v: 0.12, fade: [0, 2, 0.7], surf: l === 2 ? 'none' : 'thatch' }), part(dark, { c: v === 2 ? '#5c7a34' : '#467030', v: 0.12, top: 0, round, sway }), part(light, { c: v === 2 ? '#94a044' : '#7a9c40', v: 0.12, top: 0, round, sway })];
  if (dead.f.length) out.push(part(dead, { c: '#7c5a34', v: 0.12, top: 0, round, sway }));
  if (curls.length) out.push(part(join(...curls), { c: '#8a8a40', v: 0.06, surf: 'none', sway }));
  return out;
}

/** Bamboo: a wall that whispers. */
export function bamboo(v: number, l: Level): Prop {
  const r = mulberry32(6500 + v * 7), n = l === 2 ? 4 : l ? 8 : 17, canes: Poly[] = [], rings: Poly[] = [], c = crown(), leaf: Leaves = v === 1 ? ['#5c6a28', '#90a03c', '#c0c25c'] : ['#3e5a28', '#6c8c38', '#a4b454'], round: V3 = [0, 5, 0];
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + v, d = 0.95 * Math.sqrt((i + 0.4) / n), H = (l === 2 ? 11.5 : 9 + r() * 4), out = 0.9 + r() * 1.6, p0 = polar(a, d, -0.2), at = (t: number): V3 => [p0[0] * (1 + 0.2 * t) + Math.sin(a) * out * t ** 3, -0.2 + H * (t - 0.06 * t ** 4), p0[2] * (1 + 0.2 * t) + Math.cos(a) * out * t ** 3], w = 0.055 + r() * 0.035;
    canes.push(tube(l === 2 ? [at(0), at(1)] : l ? [at(0), at(0.5), at(1)] : [0, 0.25, 0.5, 0.75, 1].map(at), l === 2 ? [0.12, 0.03] : [w, w, w * 0.8, w * 0.5, 0.008], l ? 3 : 6));
    if (!l) for (let k = 1; k < 7; k++) { const q = at(k * 0.105); rings.push(xf(loft([{ y: -0.025, r: w * 1.02 }, { y: 0, r: w * 1.3 }, { y: 0.025, r: w * 1.02 }], { n: 6, capTop: false, capBot: false }), { p: q })); }
    const N = l === 2 ? 2 : l ? 2 : 6;
    for (let k = 0; k < N; k++) { const t = l ? 0.6 + k * 0.3 : 0.44 + (0.56 * k) / (N - 1), q = at(t), z = l === 2 ? 4.4 : l ? 3 : 1.75 + r() * 0.6, b = r() * 6.28; card('bamboo', add(q, [0, -z * 0.35, 0]), [Math.sin(a) * 0.35, 1, Math.cos(a) * 0.35], polar(b, 1), z, z, k % 3 === 2 ? c.light : k % 3 ? c.mid : c.dark); }
  }
  const out: Prop = [part(join(...canes), { c: (f) => (f.g % 11 === 5 ? '#b0a050' : v === 1 ? '#a09a44' : '#7f9444'), v: 0.12, fade: [0, 3, 0.62], surf: 'none', sway: above(2, 0.022) }), ...leaves(c, leaf, { round, sway: above(2, 0.026) })];
  if (rings.length) out.push(part(join(...rings), { c: '#5e6a34', v: 0.08, surf: 'none', sway: above(2, 0.022) }));
  return out;
}

/** Strangler fig: it was a seed on somebody's temple. Now it is the only thing holding the temple up. */
export function figruin(v: number, l: Level): Prop {
  const seed = 6600 + v * 29, r = mulberry32(seed), stones: Poly[] = [], S = 1.55, H = 4.2 + v * 0.4;
  const block3 = (x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0): Poly => xf(loft([{ y: 0, rx: w * 0.47, rz: d * 0.47, sq: 0.94 }, { y: h * 0.08, rx: w * 0.5, rz: d * 0.5, sq: 0.94 }, { y: h * 0.92, rx: w * 0.5, rz: d * 0.5, sq: 0.94 }, { y: h, rx: w * 0.47, rz: d * 0.47, sq: 0.94 }], { n: 8 }), { p: [x, y, z], r: [(r() - 0.5) * 0.03, yaw + (r() - 0.5) * 0.05, (r() - 0.5) * 0.03] });
  if (l === 2) stones.push(block3(0, -0.3, 0, S * 2.2, H, S * 2.2)); else {
    // A shrine of large blocks, one corner fallen out, a step round its foot and a cornice on top.
    stones.push(block3(0, -0.4, 0, S * 2.9, 0.75, S * 2.9)); const rows = 4, rh = (H - 1) / rows;
    for (let k = 0; k < rows; k++) for (let i = 0; i < 4; i++) { if (k === rows - 1 && i === v) continue; const sx = i % 2 ? 1 : -1, sz = i < 2 ? 1 : -1, long = (k + i) % 2; stones.push(block3(sx * S * (long ? 0.42 : 0.56), 0.35 + k * rh, sz * S * (long ? 0.56 : 0.42), S * (long ? 1.16 : 0.88), rh * 0.985, S * (long ? 0.88 : 1.16))); }
    if (v !== 1) stones.push(block3(0.1, 0.35 + (rows - 1) * rh + rh, 0, S * 2.3, 0.42, S * 2.2, 0.04));
    if (!l) { stones.push(block3(2.1, -0.15, 1.5, 1.1, 0.7, 0.8, 0.7), block3(-1.7, -0.25, -2.0, 0.9, 0.6, 1.2, 0.3)); for (const s of [-1, 1]) stones.push(xf(rock(r, 1, { detail: 1, cuts: 2, rough: 0.04 }), { p: [s * 0.62, H * 0.56, S * 1.06], s: [0.34, 0.46, 0.2] })); }
  }
  const o = { h: 14.6, girth: 0.72, from: 0.3, top: 0.52, limbs: 9, reach: 0.42, rise: [0.3, 1] as const, crook: 0.9, sub: 1, cone: 0.15, flare: 0.5 }, b0 = bones(o, seed), up: V3 = [0.2, H, 0], shift = (p: V3): V3 => add(p, up), b: Bones = { trunk: b0.trunk.map((g) => ({ ...g, p: shift(g.p) })), limbs: b0.limbs.map((q) => ({ ...q, p: q.p.map(shift) })), tips: b0.tips.map((t) => ({ ...t, at: shift(t.at) })), mid: shift(b0.mid), half: b0.half }, c = crown(), leaf: Leaves = ['#2c4a22', '#4e7a30', '#8caa46'], round: V3 = [b.mid[0], b.mid[1] - 3, b.mid[2]], masonry = part(join(...stones), { c: (f) => (f.ny > 0.5 ? '#6b7a48' : f.nx < -0.6 ? '#6d7058' : '#8f8a76'), v: 0.08, fade: [0, 3, 0.7], surf: l === 2 ? 'none' : 'stone', crease: 30 });
  if (l === 2) { blot(c, r, 'bough', b.mid, b.half[0] + 1.6, b.half[1] + 1.2, 8); return [masonry, pole(b.mid[1], 0.8, '#7d7260'), ...leaves(c, leaf, { round })]; }
  clothe(c, r, b, { card: 'bough', clump: 2.2, flat: 0.55, n: 15, size: 2.0, heart: 0.36, fill: 4 }, l);
  const grip: Poly[] = [], n = l ? 8 : 20;
  // Roots over the edge and down the walls, melting into each other where they meet.
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (r() - 0.5) * 0.25, q = 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), e = S * Math.min(q, 1.3) * 1.04, w = 0.1 + r() * 0.13, b2 = a + (r() - 0.5) * 0.5, q2 = S * Math.min(1 / Math.max(Math.abs(Math.sin(b2)), Math.abs(Math.cos(b2))), 1.3) * 1.05; const p: V3[] = [add(up, polar(a, 0.4, 0.9)), polar(a, e * 0.72, H + 0.24), polar(a, e + 0.06, H - 0.35), polar((a + b2) / 2, (e + q2) / 2 + 0.07, H * 0.5), polar(b2, q2 + 0.1, 0.5), polar(b2, q2 + 0.75 + r() * 0.7, -0.2)]; grip.push(l ? tube([p[0]!, p[2]!, p[4]!, p[5]!], [w * 1.5, w * 1.1, w, w * 0.6], 3) : vine(p, [w * 1.7, w * 1.35, w * 1.15, w, w * 1.15, w * 0.5], 5, 2)); }
  const hang = cards(); if (!l) drape(b, r, 'hanging', 16, 5, 1.5, 5.2, hang, card);
  return [masonry, part(join(...wood(b, l, l ? undefined : ridges(r, 6, 0.3)), ...grip, ...(l ? [] : roots(r, 5, 2.3, 1.2, 0.16, 0.2, 4))), { c: bark('#7d7260', '#948872', '#66763c', 0), v: 0.06, top: 0.1, fade: [0, 4, 0.7], surf: 'bark' }), ...leaves(c, leaf, { round, sway: above(9, 0.012) }), ...(l ? [] : [part(hang, { c: '#5f7c3c', v: 0.16, top: 0, round, sway: (_x, y) => Math.max(0, 14 - y) * 0.014 })])];
}

export const WET: Readonly<Record<'mangrove' | 'bogcypress' | 'shorepalm' | 'junglegiant' | 'treefern' | 'bamboo' | 'figruin', WildEntry>> = {
  mangrove: three(mangrove), bogcypress: three(bogcypress), shorepalm: three(shorepalm), junglegiant: three(junglegiant), treefern: three(treefern), bamboo: three(bamboo), figruin: three(figruin),
};
/** Pine of the cliffs: grew up with the west wind leaning on it, and has learnt to use it. */
export const seapine = (v: number, l: Level): Prop => {
  const seed = 6700 + v * 13, h = 12, o = { h, girth: 0.42, from: 0.52, top: 0.78, limbs: 9, reach: 0.34, rise: [0.12, 0.6] as const, crook: 0.7, sub: 1, lean: [0.42 + v * 0.06, 0.03] as const, cone: 0.1, flare: 1.1, bare: v === 2 ? 0.25 : 0.08 }, b = bones(o, seed), r = mulberry32(seed + 1), c = crown(), leaf: Leaves = ['#26382a', '#44603a', '#7c9254'], round: V3 = [b.mid[0], b.mid[1] - 2, b.mid[2]];
  for (const t of b.tips) if (!t.dead) puff(c, r, add(t.at, [0.2, 0.15, 0]), [1.7, 0.42, 1.25], { card: 'needles', n: l === 2 ? 2 : l ? 4 : 17, size: l ? 2.4 : 1.35, lay: 'flat', deep: 0.15, ...(l === 2 ? {} : { heart: 0.24 }) });
  if (l === 2) return [part(tube([[0, -0.4, 0], [o.lean[0] * h * 0.25, h * 0.4, 0], [b.mid[0], b.mid[1], 0]], [0.6, 0.42, 0.2], 3), { c: '#5a4a3e', surf: 'none' }), ...leaves(c, leaf, { round })];
  return [part(join(...wood(b, l), ...(l ? [] : roots(r, 6, 0.46, 1.3, 0.16, 0.3))), { c: bark('#5c4a3e', '#80685a'), v: 0.07, top: 0.12, fade: [0, 4, 0.7], surf: 'bark' }), ...leaves(c, leaf, { round, sway: above(3, 0.016) })];
};
