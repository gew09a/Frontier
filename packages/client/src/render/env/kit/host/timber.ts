import type { HostStructureKind } from '@frontier/shared';
import type { KitEntry } from '../structures.ts';
import { ASH_DARK, CANVAS, CLAY, EMBER, IRON, ROPE, SAWN, WHITE, add, block, chain, fire, handBoth, jar, join, lash, loft, mask, part, polar, rnd, splash, standard, trunk, trunkPaint, tube, xf, type Detail, type Poly, type Prop, type V3 } from './parts.ts';

/** Watches, camps and forts: whatever was growing there, cut, pointed and set on end. It is quick work and looks it. */

/** Six metres of somebody's wood. Outside is +z. */
function palisade(v: number, d: Detail): Prop {
  const r = rnd(901 + v), n = d ? 6 : 12, W = 6.1, out: Poly[] = [], prop: Prop = [];
  for (let i = 0; i < n; i++) { const w = W / n, h = 3.9 + (r() - 0.45) * 1.1 + (i === (v * 3 + 2) % 12 ? 0.8 : 0); out.push(trunk(r, [-W / 2 + (i + 0.5) * w, 0, (r() - 0.5) * 0.22], h, w * 0.56, { lean: [(r() - 0.5) * 0.2, (r() - 0.5) * 0.24], n: d ? 4 : 7, deep: 2.8 })); }
  prop.push(part(join(...out), trunkPaint(3.55))); if (d) return prop;
  // Inside: two rails, a step to stand on, struts against whoever leans on it.
  prop.push(part(join(...[1.0, 2.6].map((y) => tube([[-3, y + (r() - 0.5) * 0.2, -0.36], [3, y + (r() - 0.5) * 0.2, -0.36]], [0.11, 0.1], 6)), xf(block(5.9, 0.1, 0.7), { p: [0, 1.75, -0.78] }), ...[-2.1, 0.1, 2.2].map((x) => tube([[x, 1.7, -1.05], [x + 0.1, -0.6, -1.5]], [0.09], 5)), ...[-2.2, 2.2].map((x) => tube([[x, 2.7, -0.4], [x, -0.7, -2.1]], [0.1], 5))), SAWN), part(join(...[-2.4, -0.8, 0.9, 2.5].map((x, i) => lash([x, i % 2 ? 1.0 : 2.6, -0.2], 0.34, 0))), ROPE));
  if (v === 0) prop.push(part(xf(splash(2.2, 3), { p: [0.3, 1.15, 0.44], r: [0, 0, 0.05] }), WHITE));
  else if (v === 1) { for (const [x, y] of [[-2, 2.7], [-0.7, 2.95], [0.8, 2.75], [2.1, 2.9]] as const) prop.push(...mask([x, y, 0.36], 1.25, 0, (r() - 0.5) * 0.3)); }
  else if (v === 2) prop.push(part(join(xf(block(1.5, 1.9, 0.1), { p: [-1.6, 1.6, 0.34], r: [0, 0, 0.05] }), xf(block(1.2, 1.3, 0.1), { p: [1.7, 1.2, 0.36], r: [0, 0, -0.08] })), { ...SAWN, c: '#6a5a46' }), part(xf(splash(1.05, 5), { p: [-1.6, 1.2, 0.41] }), WHITE));
  return prop;
}
function post(v: number, d: Detail): Prop {
  const r = rnd(911 + v), out: Prop = [part(join(trunk(r, [0, 0, 0], 5.4, 0.4, { deep: 2.8, n: d ? 5 : 9 }), trunk(r, [0.42, 0, 0.3], 4.5, 0.28, { deep: 2.8, n: d ? 4 : 7 }), trunk(r, [-0.36, 0, 0.36], 4.7, 0.26, { deep: 2.8, n: d ? 4 : 7 })), trunkPaint(4.3))]; if (d) return out;
  return [...out, part(join(lash([0, 1.5, 0.16], 0.72), lash([0, 3.5, 0.16], 0.68)), ROPE), ...(v ? mask([0, 3.1, 0.72], 1.5) : [])];
}
/** The way in. Whoever built it thought about how one looks standing under it. */
function gate(v: number, d: Detail): Prop {
  const r = rnd(921 + v), logs: Poly[] = [], out: Prop = [];
  for (const s of [-1, 1]) for (const [x, z, h, w] of [[3.15, 0.35, 7.2, 0.36], [3.85, 0.05, 8.1, 0.42], [4.5, -0.3, 6.6, 0.34], [3.3, -0.55, 6.4, 0.32]] as const) if (!d || w > 0.35) logs.push(trunk(r, [s * x, 0, z], h + (r() - 0.5) * 0.5, w, { lean: [-s * (0.25 + r() * 0.2), 0], n: d ? 5 : 8, deep: 3 }));
  logs.push(tube([[-4.7, 5.0, 0.62], [0, 5.25, 0.66], [4.7, 4.95, 0.62]], [0.26, 0.3, 0.25], d ? 5 : 8), tube([[-4.3, 5.9, -0.2], [4.4, 5.8, -0.2]], [0.2], d ? 4 : 7));
  out.push(part(join(...logs), trunkPaint(5.95)), ...standard([0, 4.95, 0.98], 2.6, 1.75, d, { seed: 3 + v, torn: 0.2, stiff: 0.045 }));
  if (d) return out;
  out.push(part(join(...[-1, 1].flatMap((s) => [lash([s * 3.65, 5.0, 0.35], 0.62), lash([s * 3.7, 2.2, 0.1], 0.85)])), ROPE));
  // Leaves: folded back inside, hung on iron.
  for (const s of [-1, 1]) out.push(part(join(...Array.from({ length: 6 }, (_, i) => xf(trunk(r, [0, 0, 0], 3.7 + r() * 0.4, 0.2, { deep: 0, n: 6 }), { p: [s * 2.95, 0.12, -0.95 - i * 0.4] })), ...[0.9, 2.8].map((y) => xf(block(0.14, 0.24, 2.5), { p: [s * 2.72, y, -1.95] }))), trunkPaint(3.5)), part(join(...[0.9, 2.8].map((y) => xf(block(0.2, 0.12, 0.5), { p: [s * 2.95, y, -0.72] }))), IRON));
  // Masks of the ones who were in charge here before, and chains that serve no purpose except the noise.
  out.push(part(join(chain([-4.2, 5.0, 0.8], [-1.5, 4.95, 0.95], 0.5, 11), chain([1.5, 4.95, 0.95], [4.2, 5.0, 0.8], 0.5, 11), chain([-2.4, 5.0, 0.85], [-2.4, 3.9, 0.85], 0, 5), chain([2.4, 5.0, 0.85], [2.4, 3.7, 0.85], 0, 6)), IRON), ...mask([-2.4, 3.7, 0.88], 1.35), ...mask([2.4, 3.5, 0.88], 1.35, 0, 0.12), ...mask([-3.5, 3.1, 0.75], 1.7, -0.1), ...mask([3.5, 3.1, 0.75], 1.7, 0.1));
  return out;
}
/** Four legs, a box, a roof made out of somebody's sail. */
function tower(v: number, d: Detail): Prop {
  const r = rnd(931 + v), H = 6.5, legs: Poly[] = [], out: Prop = []; for (const s of [-1, 1]) for (const z of [-1, 1]) legs.push(tube([[s * 1.62, -2.6, z * 1.62], [s * 1.45, 1, z * 1.45], [s * 1.1, H + 2.3, z * 1.1]], [0.24, 0.21, 0.15], d ? 4 : 7));
  out.push(part(join(...legs), trunkPaint())); const deck: Poly[] = [xf(block(3.2, 0.16, 3.2), { p: [0, H, 0] })];
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; for (let k = 0; k < (d ? 1 : 7); k++) deck.push(xf(block(d ? 3 : 0.43, 1.05 + (d ? 0 : (r() - 0.5) * 0.35), 0.08, { y0: 0 }), { r: [0, a, 0], p: add(polar(a, 1.56), xf({ p: [d ? 0 : -1.35 + k * 0.45, H + 0.1, 0], f: [], g: [] }, { r: [0, a, 0] }).p as unknown as V3) })); }
  out.push(part(join(...deck), SAWN));
  // The roof sags towards the side the rain comes from.
  const top: V3 = [0.1, H + 3.5, 0.1], eave = [[-1.9, H + 2.25, -1.9], [1.9, H + 2.4, -1.9], [1.9, H + 2.2, 1.9], [-1.9, H + 2.35, 1.9]] as const, roof: Poly = { p: [...eave.flat(), ...top, ...eave.map(([x, y, z]) => [x, y - 0.12, z]).flat()], f: [], g: [] }; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; roof.f.push(i, 4, j, 5 + i, 5 + j, 4, i, j, 5 + j, i, 5 + j, 5 + i); roof.g.push(i, i + 4, i + 8, i + 8); }
  out.push(part(roof, { ...CANVAS, c: (f) => (f.g % 3 === 1 ? '#57524c' : ASH_DARK) }), ...standard([0, H - 0.05, 1.68], 1.3, 2.3, d, { seed: 8 + v }), ...fire([-0.6, H + 0.75, -0.5], 0.5, 5 + v, d));
  if (d) return out;
  const brace: Poly[] = []; for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, to = (p: V3): V3 => xf({ p: [...p], f: [], g: [] }, { r: [0, a, 0] }).p as unknown as V3; brace.push(tube([to([-1.45, 1.0, 1.45]), to([1.2, 4.6, 1.22])], [0.08], 5), tube([to([1.45, 1.0, 1.45]), to([-1.2, 4.6, 1.22])], [0.08], 5), tube([to([-1.4, 3.0, 1.34]), to([1.4, 3.0, 1.34])], [0.09], 5)); }
  brace.push(tube([[-0.28, -0.3, 2.3], [-0.28, H + 0.2, 1.62]], [0.06], 5), tube([[0.28, -0.3, 2.3], [0.28, H + 0.2, 1.62]], [0.06], 5), ...Array.from({ length: 14 }, (_, i) => { const t = (i + 0.7) / 15; return xf(block(0.62, 0.06, 0.06), { p: [0, -0.3 + t * (H + 0.5), 2.3 - t * 0.68] }); }));
  return [...out, part(join(...brace), SAWN), part(join(...[-1, 1].flatMap((s) => [-1, 1].map((z) => lash([s * 1.24, 4.62, z * 1.24], 0.22)))), ROPE), part(xf(loft([{ y: 0, r: 0.16 }, { y: 0.35, r: 0.34 }, { y: 0.42, r: 0.36 }], { n: 8 }), { p: [-0.6, H + 0.35, -0.5] }), IRON), part(join(jar([0.8, H + 0.08, 0.7], 0.5, 7), jar([0.95, H + 0.08, 0.2], 0.42, 7)), CLAY)];
}
/** Three trunks leaning on each other and a basket of iron. What they say with it can be read for ten miles. */
function beacon(v: number, d: Detail): Prop {
  const r = rnd(941 + v), H = 11.2, logs: Poly[] = [], out: Prop = [], foot = [0.2, 2.3, 4.4].map((a) => a + v * 0.5);
  for (const a of foot) logs.push(tube([polar(a, 2.35, -2.4), polar(a, 2.0, 1), polar(a, 0.75, 7.2), polar(a + Math.PI, 0.55, H + 0.7)], [0.32, 0.29, 0.22, 0.13], d ? 5 : 8));
  out.push(part(join(...logs), trunkPaint(H - 0.1)), part(join(xf(loft([{ y: 0, r: 0.35 }, { y: 0.5, r: 1.05 }, { y: 1.05, r: 1.2 }], { n: d ? 6 : 10, capTop: false }), { p: [0, H - 0.6, 0] })), IRON), ...fire([0, H + 0.4, 0], d ? 3.0 : 2.7, 17 + v, d)); if (d) return out;
  const cross: Poly[] = []; for (const [y, k] of [[2.6, 1.62], [5.2, 1.08]] as const) for (let i = 0; i < 3; i++) cross.push(tube([polar(foot[i]!, k, y), polar(foot[(i + 1) % 3]!, k, y + (r() - 0.5) * 0.3)], [0.12], 6));
  // A stair of pegs up one leg, for whoever has annoyed the keeper.
  cross.push(...Array.from({ length: 17 }, (_, i) => { const t = i / 17, y = 1 + t * 9, k = y < 7.2 ? 2.0 - ((y - 1) / 6.2) * 1.25 : 0.75 - ((y - 7.2) / 4) * 1.1; return xf(block(0.62, 0.07, 0.07), { p: polar(foot[0]!, k + 0.05, y), r: [0, foot[0]! + Math.PI / 2, 0] }); }));
  out.push(part(join(...cross), SAWN), part(lash([0, 8.7, 0], 0.62), ROPE), part(join(...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return tube([polar(a, 1.18, H + 0.4), polar(a, 1.45, H + 1.15)], [0.05, 0.02], 4); })), IRON), part(xf(loft([{ y: 0, r: 0.9 }, { y: 0.12, r: 1.0 }], { n: 9 }), { p: [0, H + 0.2, 0] }), { ...EMBER, c: '#ff7a22' }));
  out.push(part(join(...Array.from({ length: 11 }, (_, i) => { const row = i < 5 ? 0 : i < 9 ? 1 : 2, k = i - [0, 5, 9][row]!; return tube([[-1.0, 0.2 + row * 0.36, -0.9 + k * 0.42 + row * 0.2], [1.0, 0.2 + row * 0.36, -0.9 + k * 0.42 + row * 0.2]], [0.19], 6); })), trunkPaint()), ...standard(polar(foot[1]!, 1.5, 5.0), 1.1, 2.4, d, { seed: 21 + v }));
  return out;
}
function stakes(v: number, d: Detail): Prop {
  const r = rnd(951 + v), out: Poly[] = [tube([[-2.4, 0.62, 0], [0, 0.7, 0.05], [2.4, 0.6, 0]], [0.13, 0.15, 0.12], d ? 4 : 7)], n = d ? 4 : 8;
  for (let i = 0; i < n; i++) { const x = -2.1 + (i * 4.2) / (n - 1), s = i % 2 ? 1 : -1, l = 1.35 + r() * 0.3; out.push(tube([[x + (r() - 0.5) * 0.2, -0.35, -s * 0.85], [x, 0.66, 0], [x + (r() - 0.5) * 0.24, l, s * 0.8]], [0.095, 0.09, 0.01], d ? 3 : 6)); }
  return [part(join(...out), trunkPaint(1.05)), ...(d ? [] : [part(join(...[-1.4, 0.2, 1.6].map((x) => lash([x, 0.66, 0], 0.2, Math.PI / 2))), ROPE)])];
}
/** The pole is up. It comes down when they have seen what one has with one. */
function tollbar(_v: number, d: Detail): Prop {
  const out: Prop = [part(join(trunk(rnd(961), [-3.0, 0, 0], 1.35, 0.22, { tip: 'flat', deep: 1 }), trunk(rnd(962), [3.0, 0, 0], 1.3, 0.18, { tip: 'flat', deep: 1 }), tube([[-3.9, 0.45, 0.24], [-3.0, 1.15, 0.24], [-0.9, 4.6, 0.24], [-0.3, 5.6, 0.24]], [0.13, 0.12, 0.08, 0.05], d ? 4 : 7)), trunkPaint())]; if (d) return out;
  return [...out, part(xf(jar([0, 0, 0], 0.8), { p: [-3.95, -0.15, 0.24] }), CLAY), part(join(...[0.3, 0.5, 0.7, 0.9].map((t) => xf(tube([[-0.11, 0, 0], [0.11, 0, 0]], [0.14], 7), { p: [-3.0 + t * 2.4, 1.15 + t * 3.95, 0.24], r: [0, 0, 1.03] }))), WHITE), part(xf(block(0.5, 0.3, 0.05), { p: [3.0, 1.45, 0.05] }), SAWN), part(xf(handBoth(0.24, [0, -0.11, 0], 0.035), { p: [3.0, 1.45, 0.05] }), WHITE)];
}
const many = (variants: number, build: KitEntry['build'], plume?: KitEntry['plume']): KitEntry => ({ variants, build, ...(plume ? { plume } : {}) });
export const TIMBER_KIT = {
  host_palisade: many(6, palisade), host_post: many(2, post), host_gate: many(2, gate), host_tower: many(2, tower), host_beacon: many(2, beacon, () => ({ at: [0, 12.8, 0], size: 2.4, soot: 0.85, tall: 3.4 })), host_stakes: many(3, stakes), host_tollbar: many(1, tollbar),
} satisfies Partial<Record<HostStructureKind, KitEntry>>;
