import type { PlaceStructureKind } from '@frontier/shared';
import { card } from '../../../materials/geo/index.ts';
import type { Leaves } from '../trees.ts';
import { above, bole, cards, crown, evenly, leaves, mix, polar, puff, ridges, roots, type Girth, type Ridges } from '../biomes/shapes.ts';
import { bones, clothe, wood } from '../biomes/timber.ts';
import { rope, type Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';
import type { KitEntry } from '../structures.ts';
import { TAU, add, block, circle, join, loft, rnd, rock, tube, xf, type Paint, type Poly, type V3 } from './masonry.ts';

/**
 * The people under the great trees. They have never felled one of them, and will tell you so,
 * at length, before you have put your bag down.
 */
const LEAF: Leaves = ['#33491f', '#5f7a32', '#9aa64a'], BARK: Paint = { c: (f) => (f.ny > 0.35 || (f.y < 3 && f.nx < -0.35) ? '#596a33' : f.g % 5 === 2 ? '#6c563f' : '#574532'), v: 0.07, top: 0.1, surf: 'bark' };
const WOOD: Paint = { c: (f) => (f.g % 6 === 1 ? '#8e7552' : f.g % 6 === 4 ? '#6b563c' : '#7c6446'), v: 0.08, top: 0.12, surf: 'timber' }, DARK: Paint = { c: '#4c3a28', v: 0.06, top: 0.1, surf: 'timber' }, WARM: Paint = { c: '#ffcf80', glow: 0.92, v: 0, top: 0, surf: 'none' }, ROPE: Paint = { c: '#a08c60', v: 0.08, surf: 'none' }, MOTH: Paint = { c: '#a6ecc4', glow: 0.95, v: 0, top: 0, surf: 'none' };
/** Shingles of bark, moss where the sun does not come. */
const SHINGLE = (up: string): Paint => ({ c: (f) => (f.ny < -0.2 ? '#3b3022' : f.g % 7 === 2 ? up : f.nx < -0.2 && f.g % 3 ? '#5c6b36' : f.g % 5 === 1 ? '#77603f' : '#654f36'), v: 0.1, top: 0.12, surf: 'thatch' });
/** A roof like a hat somebody has sat on: rings of shingles, each hanging over the one below it. */
function hat(at: V3, r0: number, r1: number, h: number, n: number, rows: number, wave: number, spin: number, tilt = 0): Poly {
  const out: Poly[] = [];
  for (let j = 0; j < rows; j++) {
    const a = j / rows, b = (j + 1) / rows, q = (t: number): number => mix(r0, r1, t ** 0.78), p = loft([{ y: h * a - 0.16, r: q(a) + 0.1 }, { y: h * a + 0.02, r: q(a) + 0.03 }, { y: h * b, r: q(b) - 0.02 }], { n, capTop: j === rows - 1 && r1 < 0.6, capBot: false });
    for (let i = 0; i < n * 2; i++) p.p[i * 3 + 1]! += Math.sin((i % n) * 2.4 + j * 1.7) * wave;
    out.push(p);
  }
  // Seen from below: the same again, turned inside out.
  const under = loft([{ y: -0.12, r: r0 + 0.06 }, { y: h * 0.4, r: mix(r0, r1, 0.45) }], { n, capTop: false, capBot: false }); under.f = under.f.flatMap((_, i, f) => (i % 3 ? [] : [f[i]!, f[i + 2]!, f[i + 1]!])); out.push(under);
  return xf(join(...out), { p: at, r: [tilt, spin, tilt * 0.6] });
}
/** A lantern of bent twigs with something alive in it. It is let out in the morning; it comes back. */
function glowbug(p: V3, s: number, d: Detail, paint: Paint = MOTH): Prop {
  const out: Prop = [part(xf(rock(() => 0.5, 0.13, { detail: d ? 0 : 1, cuts: 0, rough: 0 }), { p, s: [s, s * 1.15, s] }), paint)]; if (d) return out;
  return [...out, part(join(...[0, 1, 2].map((i) => { const a = i * (Math.PI / 3); return tube(Array.from({ length: 9 }, (_, k): V3 => { const b = (k / 8) * TAU; return [p[0] + Math.sin(a) * Math.sin(b) * 0.17 * s, p[1] + Math.cos(b) * 0.21 * s, p[2] + Math.cos(a) * Math.sin(b) * 0.17 * s]; }), [0.013 * s], 3); }), xf(loft([{ y: 0, r: 0.07 }, { y: 0.05, r: 0.02 }], { n: 5 }), { p: add(p, [0, 0.2 * s, 0]), s })), DARK)];
}
/** Round window with a cross in it, looking along `yaw`. */
const eye = (p: V3, r: number, yaw: number, d: Detail): Prop => { const to = (q: Poly): Poly => xf(q, { p, r: [0, yaw, 0] }), disc = (k: number, z: number, h: number): Poly => xf(loft([{ y: 0, r: k }, { y: h, r: k }], { n: d ? 6 : 10 }), { r: [Math.PI / 2, 0, 0], p: [0, 0, z] }); return [part(to(disc(r, 0.03, 0.05)), WARM), ...(d ? [] : [part(join(to(tube(circle(11, r + 0.03, [0, 0, 0]).map(([x, y, z]): V3 => [x, y, z + 0.08]).concat([[0, r + 0.03, 0.08]]), [0.055], 5)), to(xf(block(0.045, r * 2, 0.04), { p: [0, 0, 0.1] })), to(xf(block(r * 2, 0.045, 0.04), { p: [0, 0, 0.1] }))), DARK)])]; };
/** A door with a round head, of boards that were a branch once. */
function roundDoor(w: number, h: number, p: V3, yaw: number, d: Detail): Prop {
  const to = (q: Poly): Poly => xf(q, { p, r: [0, yaw, 0] }), R = w / 2, ys = h - R, line = (k: number, z: number): V3[] => [[-R - k, -0.1, z], [-R - k, ys, z], ...[1, 2, 3, 4, 5].map((i): V3 => { const a = Math.PI - (i / 6) * Math.PI; return [Math.cos(a) * (R + k), ys + Math.sin(a) * (R + k), z]; }), [R + k, ys, z], [R + k, -0.1, z]];
  const n = d ? 3 : 6, boards = Array.from({ length: n }, (_, i) => { const x = -R + ((i + 0.5) * w) / n; return xf(block(w / n - 0.012, ys + Math.sqrt(Math.max(0, R * R - x * x)), 0.09, { y0: 0 }), { p: [x, 0, 0.02] }); });
  return [part(join(...boards.map(to)), { ...WOOD, c: (f) => (f.g % 4 === 1 ? '#3f6a5e' : '#4c7c6c') }), part(to(tube(line(0.04, 0.05), [0.1], d ? 4 : 6)), DARK), ...(d ? [] : [part(to(xf(rock(() => 0.5, 0.05, { detail: 0, cuts: 0, rough: 0 }), { p: [R * 0.6, h * 0.45, 0.1] })), { c: '#c8a050', surf: 'metal', top: 0.2 })])];
}

/** Twenty-six steps up, no rail for the first ten. Guests are thinned out that way. */
function treeHouse(v: number, d: Detail): Prop {
  const seed = 801 + v * 7, r = rnd(seed), deckY = 7.2, out: Prop = [], b = bones({ h: 31, girth: 1.5, from: 0.55, top: 0.8, limbs: 10, reach: 0.27, rise: [0.4, 1.1], crook: 0.45, sub: 2, cone: 0.25, flare: 0.75, droop: 0.05 }, seed), c = crown(), round: V3 = [b.mid[0], b.mid[1] - b.half[1] * 0.7, b.mid[2]];
  const mid = (y: number): V3 => { let i = 0; while (i < b.trunk.length - 2 && b.trunk[i + 1]!.p[1] < y) i++; const p = b.trunk[i]!, q = b.trunk[i + 1]!, t = Math.max(0, Math.min(1, (y - p.p[1]) / (q.p[1] - p.p[1]))); return [mix(p.p[0], q.p[0], t), y, mix(p.p[2], q.p[2], t)]; };
  clothe(c, r, b, { card: 'bough', clump: 2.7, flat: 0.55, n: 13, size: 1.9, heart: d ? 0 : 0.42, fill: d ? 1 : 5, inner: 0.4 }, d);
  out.push(part(join(...wood(b, d, d ? undefined : ridges(r, 6, 0.3)), ...(d ? [] : roots(r, 7, 1.45, 1.3, 0.34, 0.6))), { ...BARK, fade: [0, 7, 0.66], sway: above(16, 0.003) }), ...leaves(c, LEAF, { round, sway: above(16, 0.008) }));
  // The deck: boards like the spokes of a wheel, with a gap where the stairs come through.
  const at = mid(deckY), R0 = 1.15, R1 = 4.1, gapA = 0.6, n = d ? 9 : 34, planks: Poly[] = [], struts: Poly[] = [], open = 0.42, off = (a: number): number => Math.abs(((a - gapA + Math.PI * 3) % TAU) - Math.PI);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, w0 = (TAU / n) * (d ? 1.05 : 0.94), out1 = R1 + (d ? 0 : (r() - 0.5) * 0.3); if (off(a) < open) continue; const s = Math.sin(a), k = Math.cos(a), quad = (q: number, w: number, y: number): V3[] => [[at[0] + s * q - k * w, y, at[2] + k * q + s * w], [at[0] + s * q + k * w, y, at[2] + k * q - s * w]], [p0, p1] = quad(R0, (R0 * w0) / 2, deckY), [p2, p3] = quad(out1, (out1 * w0) / 2, deckY), low = deckY - 0.12, [q0, q1] = quad(R0, (R0 * w0) / 2, low), [q2, q3] = quad(out1, (out1 * w0) / 2, low); planks.push({ p: [...p0!, ...p1!, ...p3!, ...p2!, ...q0!, ...q1!, ...q3!, ...q2!], f: [0, 3, 2, 0, 2, 1, 4, 5, 6, 4, 6, 7, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5], g: [0, 0, 1, 1, 2, 2, 3, 3, 4, 4] }); }
  const m = d ? 4 : 8; for (let i = 0; i < m; i++) { const a = gapA + 0.62 + (i / (m - 0.1)) * (TAU - 1.0); struts.push(tube([add(mid(4.9), polar(a, 1.0)), add([at[0], 6.35, at[2]], polar(a, 2.5, 0)), add([at[0], deckY - 0.12, at[2]], polar(a, 3.75, 0))], [0.17, 0.13, 0.1], d ? 3 : 6), tube([add([at[0], deckY - 0.2, at[2]], polar(a, 1.0, 0)), add([at[0], deckY - 0.2, at[2]], polar(a, 4.0, 0))], [0.1], d ? 3 : 5)); }
  out.push(part(join(...planks), WOOD), part(join(...struts), DARK));
  // The house itself is a ring round the trunk; the roof goes up it like a sleeve.
  const HR = 2.72, wh = 2.15, front = v === 1 ? -0.9 : v === 2 ? 2.9 : -2.2; out.push(part(xf(loft([{ y: 0, r: HR }, { y: wh + 0.3, r: HR * 0.95 }], { n: d ? 9 : 18, capTop: false, capBot: false }), { p: at }), { c: (f) => (f.g % 3 === 1 ? '#8b7a58' : f.g % 6 === 2 ? '#79694b' : '#9a8963'), v: 0.07, fade: [deckY, deckY + 1.6, 0.7], surf: 'timber' }), part(hat([at[0], deckY + wh, at[2]], 3.72, 1.02, 3.0, d ? 9 : 18, d ? 1 : 5, d ? 0 : 0.05, v), SHINGLE('#8a6a3e')));
  const wallAt = (a: number, y: number): V3 => add([at[0], deckY + y, at[2]], polar(a, HR * 0.985));
  out.push(...roundDoor(0.95, 1.9, wallAt(front, 0), front, d), ...[1.05, 2.3, -1.3, -2.4].slice(0, d ? 2 : 4).flatMap((a, i) => eye(wallAt(front + a, 1.3), i % 2 ? 0.26 : 0.34, front + a, d)));
  if (v !== 1) { const y = deckY + 6.9, p = mid(y), q = add(p, polar(front + 1.4, 1.0)); out.push(part(xf(loft([{ y: -0.5, r: 0.25 }, { y: 0, r: 1.0 }, { y: 1.5, r: 1.05 }], { n: d ? 7 : 12 }), { p: q }), { ...WOOD, surf: 'timber' }), part(hat(add(q, [0, 1.45, 0]), 1.45, 0.1, 1.5, d ? 7 : 12, d ? 1 : 3, 0.03, 1), SHINGLE('#8a6a3e')), ...eye(add(q, polar(front + 1.4, 1.0, 0.85)), 0.26, front + 1.4, d)); }
  // Steps, driven into the trunk one by one, round and up to the gap.
  const N = d ? 10 : 27, turns = 1.32, steps: Poly[] = [], ends: V3[] = []; for (let i = 0; i < N; i++) { const t = (i + 0.7) / N, y = t * deckY, a = gapA - (1 - t) * turns * TAU, p = mid(y), q = 1.05 + (1 - t) * 0.35, w = d ? 0.9 : 0.36; steps.push(xf(block(w, 0.1, 1.5, { tx: 1 }), { p: add(p, polar(a, q + 0.62, y - p[1])), r: [0, a, (r() - 0.5) * 0.05] })); ends.push(add(p, polar(a, q + 1.32, y - p[1]))); }
  out.push(part(join(...steps), WOOD)); if (d) return out;
  const up = ends.slice(10); out.push(part(join(rope(up.map((p) => add(p, [0, 0.95, 0])), 0.028), ...up.filter((_, i) => i % 2 === 0).map((p) => tube([p, add(p, [0, 1.0, 0])], [0.03], 4))), ROPE));
  const rail: V3[] = Array.from({ length: 21 }, (_, i) => add([at[0], deckY, at[2]], polar(gapA + open + 0.1 + (i / 20) * (TAU - 2 * open - 0.2), R1 - 0.16))); out.push(part(join(...rail.filter((_, i) => i % 2 === 0).map((p) => tube([add(p, [0, -0.1, 0]), add(p, [0, 1.02, 0])], [0.06, 0.05], 5))), DARK), part(join(rope(rail.map((p, i) => add(p, [0, i % 2 ? 0.9 : 1.0, 0])), 0.032), rope(rail.map((p, i) => add(p, [0, i % 2 ? 0.48 : 0.56, 0])), 0.024)), ROPE));
  const hang = (a: number, q: number, l: number): Prop => { const p = add([at[0], deckY - 0.1, at[2]], polar(a, q)); return [part(rope([p, add(p, [0, -l, 0])], 0.012), ROPE), ...glowbug(add(p, [0, -l - 0.18, 0]), 1.15, d, WARM)]; };
  out.push(...hang(front + 0.7, 3.8, 0.8), ...hang(front - 1.0, 3.6, 1.3), ...hang(front + 2.6, 3.9, 0.6));
  // Ferns on the roof, moss off the deck, washing that has been wet since spring.
  const moss = cards(), fern = cards(); for (let i = 0; i < 13; i++) { const a = r() * TAU; if (off(a) > open) card('hanging', add([at[0], deckY + 0.02, at[2]], polar(a, R1 - 0.05)), [0, -1, 0], polar(a, 1), 1.0 + r() * 0.7, 0.9 + r() * 1.3, moss); }
  for (let i = 0; i < 9; i++) { const a = r() * TAU, t = 0.15 + r() * 0.5, p = add([at[0], deckY + wh + 3.0 * t, at[2]], polar(a, mix(3.72, 1.02, t ** 0.78))); for (let k = 0; k < 3; k++) card('tussock', p, [Math.sin(a + k * 2) * 0.7, 1, Math.cos(a + k * 2) * 0.7], polar(a + k * 2 + 1.5, 1), 0.7, 0.6, fern); }
  return [...out, part(moss, { c: '#6f7f3a', v: 0.18, top: 0, round: [at[0], deckY + 1, at[2]], sway: (_x, y) => Math.max(0, deckY - y) * 0.03 }), part(fern, { c: '#6f8f3c', v: 0.16, top: 0, round: [at[0], deckY, at[2]], sway: () => 0.02 })];
}

/** Turns the trunk so that a furrow looks towards +z: that is where the door goes. */
const furrowed = (o: Ridges): Ridges => ({ a: o.a.map((a) => a - o.a[3]!), k: o.k });
/** It was the biggest of them once. A storm took the top; the rest got a door. */
function rootHouse(v: number, d: Detail): Prop {
  const r = rnd(831 + v), out: Prop = [], n = d ? undefined : furrowed(ridges(r, 8, 0.32)), top = 3.0 + v * 0.25, rows: Girth[] = ([[-0.4, 3.1, 0.55], [0.35, 2.62, 0.42], [1.1, 2.36, 0.24], [2.0, 2.22, 0.12], [top, 2.18, 0.06], [top + 0.45, 2.22, 0.02]] as const).map(([y, q, k], i) => ({ p: [Math.sin(y * 0.4 + v) * 0.06 * i, y, 0], r: q, k }));
  const trunk = bole(d ? rows.filter((_, i) => i % 2 === 0 || i === 5) : rows, n ?? evenly(9), true);
  if (!d) { const m = (n ?? evenly(9)).a.length, last = (rows.length - 1) * m; for (let i = 0; i < m; i++) trunk.p[(last + i) * 3 + 1]! += Math.sin(i * 1.9 + v) * 0.35 + (i % 3 === 0 ? 0.3 : 0); }
  out.push(part(join(trunk, ...roots(r, d ? 5 : 9, 2.3, 1.1, 0.42, 0.75, d ? 3 : 6)), { ...BARK, fade: [0, 2.6, 0.7] }));
  // Roof: a lean cap of shingles over the break, with a crooked chimney through it.
  const tilt = v === 1 ? -0.1 : 0.08; out.push(part(hat([0.05, top + 0.18, 0], 2.95, 0.12, 2.0 + v * 0.2, d ? 9 : 18, d ? 1 : 5, d ? 0 : 0.06, v * 2, tilt), SHINGLE('#8a6a3e')));
  const cx = v === 1 ? -1.25 : 1.25, chimneyTop: V3 = [cx + 0.12, top + 2.15, -0.75]; out.push(part(tube([[cx, top + 0.3, -0.75], [cx - 0.05, top + 1.2, -0.78], chimneyTop], [0.3, 0.26, 0.24], d ? 5 : 8), { c: (f) => (f.g % 3 ? '#7e7a6c' : '#66644f'), v: 0.1, surf: 'cobble' }));
  const z = 2.52; out.push(...roundDoor(1.05, 1.95, [0, 0.12, z], 0, d), ...eye([-1.32, 1.65, 1.86], 0.27, -0.62, d), ...eye([1.32, 1.5, 1.86], 0.31, 0.62, d)); if (d) return out;
  // The wood swells round the door like a lip. There is a step, a scraper, a bench for whoever is not let in.
  out.push(part(join(tube([[-0.95, -0.3, z - 0.1], [-0.82, 1.2, z + 0.02], [-0.5, 2.0, z - 0.02], [0, 2.32, z - 0.02], [0.5, 2.05, z - 0.02], [0.84, 1.2, z + 0.02], [1.05, -0.3, z - 0.1]], [0.32, 0.24, 0.2, 0.2, 0.2, 0.24, 0.32], 7), tube([[1.9, 2.3, 0.9], [2.4, 2.9, 1.2], [2.6, 3.5, 1.1], [3.0, 3.9, 1.4]], [0.3, 0.2, 0.12, 0.02], 6), tube([[2.45, 2.95, 1.2], [2.8, 3.0, 1.7], [2.95, 2.9, 2.1]], [0.12, 0.08, 0.02], 5)), { ...BARK, fade: undefined }));
  out.push(part(join(xf(loft([{ y: 0, rx: 0.8, rz: 0.42 }, { y: 0.16, rx: 0.76, rz: 0.4 }], { n: 9 }), { p: [0, -0.04, z + 0.5] }), xf(loft([{ y: 0, rx: 0.5, rz: 0.36 }, { y: 0.1, rx: 0.46, rz: 0.33 }], { n: 8 }), { p: [0.3, -0.04, z + 1.2] })), { c: '#87806c', v: 0.08, surf: 'stone' }), ...glowbug([2.95, 2.55, 2.1], 1.1, d, WARM), part(rope([[2.95, 2.9, 2.1], [2.95, 2.78, 2.1]], 0.012), ROPE));
  const caps: Poly[] = [], stems: Poly[] = []; for (let i = 0; i < 9; i++) { const a = 1.2 + i * 0.36 + (i > 4 ? 1.6 : 0), y = 0.6 + (i % 4) * 0.42, s = 0.28 + r() * 0.2, q = polar(a, 2.42 - y * 0.06, y); caps.push(xf(loft([{ y: -0.05, r: s }, { y: 0.03, r: s * 0.96 }, { y: 0.12, r: s * 0.5 }, { y: 0.15, r: 0.02 }], { n: 9 }), { p: q })); stems.push(xf(loft([{ y: -0.1, r: s * 0.4 }, { y: -0.05, r: s * 0.95 }], { n: 9 }), { p: q })); }
  out.push(part(join(...caps), { c: (f) => (f.g % 3 ? '#b0683a' : '#c98a4e'), v: 0.1, top: 0.15, surf: 'none' }), part(join(...stems), { c: '#dcc79a', v: 0.05, surf: 'none', glow: 0.12 }));
  const fern = cards(), moss = cards(); for (let i = 0; i < 12; i++) { const a = 0.75 + (i / 12) * (TAU - 1.5), p = polar(a, 2.75 + r() * 0.4, -0.05); for (let k = 0; k < 4; k++) card('tussock', p, [Math.sin(a + k * 1.6) * 0.8, 1, Math.cos(a + k * 1.6) * 0.8], polar(a + k * 1.6 + 1.5, 1), 0.85, 0.75, fern); }
  for (let i = 0; i < 7; i++) { const a = r() * TAU, t = 0.1 + r() * 0.5, p = polar(a, mix(2.95, 0.2, t ** 0.78), top + 0.2 + 2 * t); for (let k = 0; k < 3; k++) card('tussock', p, [Math.sin(a + k * 2) * 0.7, 1, Math.cos(a + k * 2) * 0.7], polar(a + k * 2 + 1.5, 1), 0.65, 0.55, fern); } for (let i = 0; i < 11; i++) { const a = 0.8 + (i / 11) * (TAU - 1.6); card('hanging', polar(a, 2.85, top + 0.15), [0, -1, 0], polar(a, 1), 1.1, 0.7 + r() * 0.8, moss); }
  return [...out, part(fern, { c: '#688a3a', v: 0.16, top: 0, round: [0, -1, 0], sway: (_x, y) => Math.max(0, y) * 0.02 }), part(moss, { c: '#6f7f3a', v: 0.18, top: 0, round: [0, 1, 0], sway: () => 0.02 })];
}

/** Planted by somebody's grandmother, tied together every spring, and very nearly finished. */
function livingArch(v: number, d: Detail): Prop {
  const r = rnd(851 + v), W = 2.3, H = 4.9, strands: Poly[] = [], out: Prop = [], line = (t: number): V3 => { const a = Math.PI * (1 - t), k = 0.62; return [Math.cos(a) * W * (0.86 + 0.14 * Math.abs(Math.cos(a))), Math.sin(a) ** k * H, 0]; }, m = d ? 9 : 26;
  for (let j = 0; j < (d ? 1 : 4); j++) { const w = d ? 0.36 : 0.17 + j * 0.02; strands.push(tube(Array.from({ length: m }, (_, i): V3 => { const t = i / (m - 1), p = line(t), a = j * (TAU / 4) + t * 13 * (j % 2 ? 1 : -1) + v, q = d ? 0 : 0.2 * (1 + 0.9 * (2 * t - 1) ** 4); return [p[0] + Math.cos(a) * q, p[1] + (i === 0 || i === m - 1 ? -0.4 : Math.sin(a) * q * 0.5), Math.sin(a) * q]; }), Array.from({ length: m }, (_, i) => w * (1 + 0.5 * (2 * (i / (m - 1)) - 1) ** 6)), d ? 5 : 6)); }
  if (!d) strands.push(...[-1, 1].flatMap((s) => roots(r, 5, 0.3, 0.7, 0.16, 0.35).map((p) => xf(p, { p: [s * W, 0, 0] }))), ...[0.3, 0.42, 0.6, 0.72].map((t, i) => { const p = line(t), a = (i % 2 ? 1 : -1) * 0.7; return tube([p, add(p, [(t - 0.5) * 2, 0.4, a]), add(p, [(t - 0.5) * 3.4, 0.62, a * 1.8])], [0.12, 0.07, 0.015], 5); }));
  out.push(part(join(...strands), { ...BARK, fade: [0, 2, 0.75] })); const c = crown(), round: V3 = [0, 3.6, 0];
  for (const [i, t] of (d ? [0.3, 0.5, 0.7] : [0.24, 0.34, 0.44, 0.52, 0.62, 0.71, 0.79]).entries()) { const p = line(t); puff(c, r, [p[0] * 1.08, p[1] + 0.55, (i % 2 ? 0.25 : -0.25)], [1.15, 0.6, 1.0], { card: 'bough', n: d ? 3 : 9, size: d ? 2.0 : 1.15, from: -0.3, heart: d ? 0 : 0.26, bloom: ['blossom', v ? 0.4 : 0.18] }); }
  out.push(...leaves(c, LEAF, { round, sway: above(3.6, 0.02), bloom: ['#efe6cc', '#e8c3cf', '#cfd8f0'][v]! })); if (d) return out;
  const hang = cards(); for (let i = 0; i < 9; i++) { const t = 0.25 + (i / 8) * 0.5, p = line(t); card('hanging', add(p, [0, -0.1, (r() - 0.5) * 0.3]), [0, -1, 0], [0, 0, i % 2 ? 1 : -1], 0.7, Math.min(1.1, p[1] - 3.4) * (0.6 + r() * 0.4), hang); }
  const bugs = [0.38, 0.5, 0.64].flatMap((t, i): Prop => { const p = line(t), l = 0.7 + (i % 2) * 0.35; return [part(rope([p, add(p, [0, -l, 0])], 0.01), ROPE), ...glowbug(add(p, [0, -l - 0.15, 0]), 0.9 + (i % 2) * 0.2, d, v === 1 ? WARM : MOTH)]; });
  return [...out, part(hang, { c: '#7d8c3e', v: 0.18, top: 0, round, sway: (_x, y) => Math.max(0, 4.6 - y) * 0.03 }), ...bugs, part(join(...[0.12, 0.88].map((t) => { const p = line(t); return tube(circle(9, 0.36, [0, 0, 0]).concat([[0, 0.36, 0]]).map(([x, y]): V3 => [p[0] + x, p[1], y]), [0.05], 5); })), { c: '#9a4a3a', v: 0.12, surf: 'cloth' })];
}

/** So that one finds the path. Or so that it finds you; the old people are not clear about that. */
function glowPost(v: number, d: Detail): Prop {
  const s = v === 1 ? -1 : 1, h = 2.35 + v * 0.12, path: V3[] = [[0, -0.5, 0], [0.05 * s, 0.7, 0.03], [-0.06 * s, 1.5, 0], [0.02 * s, h - 0.25, 0.02], [0.26 * s, h, 0.02], [0.52 * s, h - 0.12, 0], [0.56 * s, h - 0.32, 0]], at: V3 = [0.56 * s, h - 0.68, 0], out: Prop = [part(tube(path, [0.1, 0.075, 0.07, 0.06, 0.05, 0.035, 0.012], d ? 4 : 7), { ...BARK, fade: [0, 1, 0.75] }), ...glowbug(at, 1.25, d, v === 2 ? WARM : MOTH)]; if (d) return out;
  const r = rnd(871 + v), leaf = cards(); for (let i = 0; i < 6; i++) { const a = r() * TAU, y = 1.3 + r() * 0.95; card('bough', [0.02 * s, y, 0], [Math.sin(a), 0.5, Math.cos(a)], [Math.cos(a), 0.6, -Math.sin(a)], 0.42, 0.42, leaf); }
  return [...out, part(rope([path[6]!, add(at, [0, 0.24, 0])], 0.01), ROPE), part(leaf, { c: '#6c8a38', v: 0.16, top: 0, round: [0, 1.4, 0], sway: () => 0.015 }), part(join(...Array.from({ length: 5 }, (_, i) => xf(rock(r, 0.13 + r() * 0.07, { detail: 1, cuts: 4 }), { p: polar(i * 1.25, 0.2, 0.02) }))), { c: '#7c7866', v: 0.1, surf: 'stone' }), part(tube(circle(7, 0.095, [0, 1.12, 0]).concat([[0, 1.12, 0.095]]).map(([x, , z], i): V3 => [x, 1.12 + (i % 2) * 0.02, z]), [0.03], 4), { c: '#9a4a3a', surf: 'cloth' })];
}

const many = (variants: number, build: KitEntry['build'], plume?: KitEntry['plume']): KitEntry => ({ variants, build, ...(plume ? { plume } : {}) });
export const ELDER = {
  tree_house: many(3, treeHouse), root_house: many(3, rootHouse, (v) => ({ at: [(v === 1 ? -1.25 : 1.25) + 0.12, 5.4 + v * 0.25, -0.75], size: 0.3, soot: 0.15 })), living_arch: many(3, livingArch), glow_post: many(3, glowPost),
} satisfies Partial<Record<PlaceStructureKind, KitEntry>>;
