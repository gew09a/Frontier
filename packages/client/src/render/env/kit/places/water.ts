import { PLACE_SPAN, type PlaceStructureKind } from '@frontier/shared';
import { cloth, card } from '../../../materials/geo/index.ts';
import { door, gableRoof, iron, plank, rope, timber, windowAt, type Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';
import type { KitEntry } from '../structures.ts';
import { TAU, add, archStones, block, join, loft, rnd, rock, tube, wall, xf, type Paint, type Poly, type V3 } from './masonry.ts';

/** On legs, over water that comes and goes; and the ways people have found of not getting wet. */
const PILE: Paint = { c: (f) => (f.y < 0.7 ? '#3c3a2a' : f.g % 5 === 1 ? '#7a6850' : '#655540'), v: 0.09, surf: 'timber' }, REED: Paint = { c: (f) => (f.g % 5 === 1 ? '#a08c56' : '#87754a'), v: 0.08, top: 0.08, surf: 'thatch' };
const piles = (r: () => number, xs: readonly number[], zs: readonly number[], top: number, d: Detail, w = 0.11): Poly[] => xs.flatMap((x) => zs.map((z) => tube([[x + (r() - 0.5) * 0.3, -1.4, z + (r() - 0.5) * 0.3], [x, top, z]], [w * 1.15, w], d ? 4 : 7)));
/** Boards across, laid by somebody who had to use what there was. */
const deck = (r: () => number, x0: number, x1: number, z0: number, z1: number, y: number, d: Detail, gap = 0.3): Poly[] => { const n = d ? 1 : Math.max(2, Math.round((z1 - z0) / gap)); return Array.from({ length: n }, (_, i) => { const w = (z1 - z0) / n; return xf(block(x1 - x0 + (d ? 0 : (r() - 0.5) * 0.24), 0.08, w * (d ? 1 : 0.93)), { p: [(x0 + x1) / 2 + (d ? 0 : (r() - 0.5) * 0.08), y + (d ? 0 : (r() - 0.5) * 0.03), z0 + (i + 0.5) * w], r: [0, d ? 0 : (r() - 0.5) * 0.04, 0] }); }); };
const lantern = (p: V3): Prop => [part(xf(join(block(0.2, 0.05, 0.2, { y0: 0.26 }), block(0.2, 0.05, 0.2, { y0: -0.03 }), ...[-1, 1].flatMap((s) => [-1, 1].map((q) => xf(block(0.025, 0.28, 0.025, { y0: 0 }), { p: [s * 0.08, 0, q * 0.08] })))), { p }), iron), part(xf(block(0.13, 0.22, 0.13, { y0: 0.02 }), { p }), { c: '#ffd27a', glow: 0.95, v: 0, surf: 'none' })];

function fenHouse(big: boolean, v: number, d: Detail): Prop {
  const r = rnd(501 + v + (big ? 0 : 9)), W = big ? 5.6 : 3.7, D = big ? 5.0 : 3.7, y = 1.45, w = big ? 4.2 : 2.7, dd = big ? 3.2 : 2.4, zc = -(D - dd) / 2 + 0.15, eave = y + (big ? 2.2 : 1.9), out: Prop = [];
  out.push(part(join(...piles(r, big ? [-2.6, 0, 2.6] : [-1.65, 1.65], big ? [-2.3, 0.1, 2.3] : [-1.6, 1.6], y, d, 0.13), ...(d ? [] : [[-W / 2 + 0.2, 0.25, D / 2 - 0.2, W / 2 - 0.2, 1.2, D / 2 - 0.2], [W / 2 - 0.2, 0.3, D / 2 - 0.3, W / 2 - 0.2, 1.2, -D / 2 + 0.3]].map(([a, b, c, e, f, g]) => tube([[a!, b!, c!], [e!, f!, g!]], [0.06], 5)))), PILE), part(join(...deck(r, -W / 2, W / 2, -D / 2, D / 2, y, d)), plank));
  // Walls of woven reed between posts; the roof hangs over like a hat in the rain.
  out.push(part(xf(block(w, eave - y, dd, { y0: 0 }), { p: [0, y, zc] }), { ...REED, c: (f) => (f.g % 3 === 1 ? '#8d7c52' : '#a39163'), fade: [y, y + 1.4, 0.66] }), ...gableRoof({ len: w, span: dd, eave, rise: big ? 2.0 : 1.6, kind: 'thatch', color: '#6a5a3c', over: 0.75, ends: 0.6 }, d).map((q) => part(xf(q.poly, { p: [0, 0, zc] }), q.paint)));
  out.push(part(join(...[-1, 1].map((s) => xf({ p: [-0.01, eave - 0.05, -dd / 2, -0.01, eave - 0.05, dd / 2, -0.01, eave + (big ? 1.95 : 1.55), 0, 0.01, eave - 0.05, -dd / 2, 0.01, eave - 0.05, dd / 2, 0.01, eave + (big ? 1.95 : 1.55), 0], f: [0, 1, 2, 3, 5, 4], g: [0, 1] }, { p: [(s * w) / 2, 0, zc] }))), { ...REED, c: '#7c6b45' }));
  if (d) return [...out, part(xf(block(0.95, 1.8, 0.1, { y0: 0 }), { p: [big ? -0.9 : 0, y, zc + dd / 2 + 0.03] }), { c: '#33281e', surf: 'timber' })];
  out.push(...door(0.95, 1.75, [big ? -0.9 : 0, y + 0.05, zc + dd / 2]), ...windowAt(0.55, 0.6, [big ? 1.0 : 0.95, y + 1.25, zc + dd / 2 + 0.03], 0, d, null));
  // Ladder, rail, nets, a lantern so that somebody finds home.
  const lx = big ? 1.5 : 0, z = D / 2; out.push(part(join(...[-0.24, 0.24].map((x) => tube([[lx + x, -0.3, z + 0.75], [lx + x, y + 0.9, z + 0.02]], [0.045], 5)), ...[0, 1, 2, 3].map((i) => tube([[lx - 0.28, 0.12 + i * 0.4, z + 0.62 - i * 0.18], [lx + 0.28, 0.12 + i * 0.4, z + 0.62 - i * 0.18]], [0.035], 4)), ...(big ? [[-W / 2, lx - 0.4], [lx + 0.4, W / 2]] : [[-W / 2, lx - 0.4]]).flatMap(([a, b]) => [tube([[a!, y + 0.85, z - 0.06], [b!, y + 0.8, z - 0.06]], [0.04], 5), ...[a! + 0.05, b!].map((x) => tube([[x, y, z - 0.06], [x, y + 0.92, z - 0.06]], [0.045], 5))])), PILE), part(xf(cloth({ w0: 1.3, w1: 1.0, len: 0.85, cols: 6, rows: 4, thick: 0.02, belly: 0.12, hem: (u) => 0.2 * Math.sin(u * 5) }), { p: [big ? -1.7 : -1.2, y + 0.85, z + 0.0] }), { c: '#6e6a50', v: 0.14, surf: 'cloth', sway: (_x, yy) => Math.max(0, y + 0.85 - yy) * 0.07 }), ...lantern([W / 2 - 0.15, y + 1.4, z - 0.15]), part(tube([[W / 2 - 0.15, y, z - 0.15], [W / 2 - 0.15, y + 1.95, z - 0.15]], [0.045], 5), PILE));
  return out;
}
function netRack(v: number, d: Detail): Prop {
  const r = rnd(521 + v), out: Prop = [part(join(...[-1.45, 0, 1.45].flatMap((x) => [tube([[x - 0.08, -0.4, 0.25], [x + 0.03, 1.95, -0.04]], [0.05, 0.04], d ? 3 : 6), tube([[x + 0.08, -0.4, -0.25], [x - 0.03, 1.95, 0.04]], [0.05, 0.04], d ? 3 : 6)]), tube([[-1.7, 1.82, 0], [1.7, 1.85, 0]], [0.04], d ? 3 : 6)), PILE), part(xf(cloth({ w0: 2.6, w1: 2.2, len: 1.35, cols: d ? 3 : 10, rows: d ? 2 : 6, thick: 0.015, belly: 0.1, hem: (u) => 0.18 * Math.sin(u * 7 + v) }), { p: [0, 1.8, 0.03] }), { c: '#7a7658', v: 0.14, surf: 'cloth', sway: (_x, y) => Math.max(0, 1.8 - y) * 0.05 })]; if (d) return out;
  return [...out, part(join(...Array.from({ length: 7 }, (_, i) => xf(rock(r, 0.07, { detail: 0, cuts: 0 }), { p: [-1.1 + i * 0.37, 0.52 + (i % 2) * 0.08, 0.06] }))), { c: '#b8a478', surf: 'none' }), part(xf(loft([{ y: 0, r: 0.24 }, { y: 0.35, r: 0.27 }, { y: 0.7, r: 0.12 }], { n: 9 }), { p: [1.1, 0, 0.12] }), REED)];
}
/** It burns blue-green: something in the oil, or something in the marsh. */
function marshLantern(v: number, d: Detail): Prop {
  const lean = [0.1, -0.14, 0.05][v]!, top: V3 = [lean * 2.4, 2.45, 0], hang: V3 = add(top, [0.42, -0.35, 0]);
  const out: Prop = [part(join(tube([[0, -0.6, 0], [lean * 1.2, 1.3, 0.03], top], [0.085, 0.07, 0.055], d ? 4 : 7), tube([top, add(top, [0.25, 0.08, 0]), add(top, [0.45, -0.02, 0])], [0.045, 0.035, 0.02], d ? 3 : 5)), PILE), part(xf(block(0.15, 0.24, 0.15, { y0: -0.24 }), { p: hang }), { c: '#9af0c0', glow: 0.95, v: 0, surf: 'none' })]; if (d) return out;
  return [...out, ...lantern(add(hang, [0, -0.25, 0])).slice(0, 1), part(rope([add(top, [0.45, -0.02, 0]), hang], 0.012), { c: '#4a4234', surf: 'none' }), part(join(rope([[lean * 0.9 - 0.07, 0.85, 0.05], [lean + 0.08, 0.95, 0.06], [lean, 0.9, -0.08], [lean * 0.9 - 0.07, 0.85, 0.05]], 0.025)), { c: '#8a7850', surf: 'none' })];
}
function walk(v: number, d: Detail): Prop {
  const s = PLACE_SPAN.plank_walk, r = rnd(531 + v), w = s.wide / 2; return [part(join(...piles(r, [-w + 0.08, w - 0.08], [-s.long / 2 + 0.3, s.long / 2 - 0.3], 0.02, d, 0.08), ...[-1, 1].map((q) => xf(block(0.12, 0.12, s.long), { p: [q * (w - 0.2), -0.08, 0] }))), PILE), part(join(...deck(r, -w, w, -s.long / 2, s.long / 2, 0.02, d).filter((_, i) => d || i !== 4 + v)), plank)];
}
/** Trestles, a deck with a hump to it, and a rail worn bright on the side one leans over. */
function woodBridge(v: number, d: Detail): Prop {
  const s = PLACE_SPAN.wood_bridge, r = rnd(541 + v), w = s.wide / 2 + 0.2, L = s.long / 2, y = (z: number): number => s.rise * (1 - (z / L) ** 2), n = d ? 5 : 30, out: Prop = [];
  out.push(part(join(...Array.from({ length: n }, (_, i) => { const z = -L + ((i + 0.5) * s.long) / n; return xf(block(w * 2 + (d ? 0 : (r() - 0.5) * 0.2), 0.1, (s.long / n) * 0.94), { p: [(r() - 0.5) * 0.05, y(z) - 0.02, z], r: [Math.atan((2 * s.rise * z) / (L * L)), 0, 0] }); })), plank));
  const beam = (x: number, dy: number, q: number): Poly => tube([-1, -0.5, 0, 0.5, 1].map((t): V3 => [x, y(t * L) + dy, t * L]), [q], d ? 4 : 6), posts = [-0.92, -0.46, 0, 0.46, 0.92];
  out.push(part(join(beam(-w + 0.35, -0.25, 0.17), beam(w - 0.35, -0.25, 0.17), beam(-w, 1.05, 0.065), beam(w, 1.05, 0.065), ...(d ? [] : [beam(-w, 0.55, 0.045), beam(w, 0.55, 0.045)]), ...posts.flatMap((t) => [-1, 1].map((q) => xf(block(0.14, 1.25, 0.14, { y0: 0 }), { p: [q * w, y(t * L) - 0.08, t * L] }))), ...[-0.45, 0.45].flatMap((t) => [...[-1, 1].map((q) => tube([[q * (w + 0.25), -3.4, t * L], [q * (w - 0.4), y(t * L) - 0.3, t * L]], [0.16, 0.14], d ? 4 : 7)), ...(d ? [] : [tube([[-w - 0.1, -2.6, t * L], [w - 0.4, -0.7, t * L]], [0.07], 5), tube([[w + 0.1, -2.6, t * L], [-w + 0.4, -0.7, t * L]], [0.07], 5)])])), PILE));
  return d ? out : [...out, ...lantern([w, y(0.92 * L) + 1.2, 0.92 * L])];
}
/** Three arches, and a little room for whoever is coming the other way. */
function stoneBridge(v: number, d: Detail): Prop {
  const s = PLACE_SPAN.stone_bridge, w = s.wide / 2 + 0.45, L = s.long / 2, G: Paint = { c: (f) => (f.y < -1.6 ? '#4e5542' : f.g % 5 === 1 ? '#989282' : '#827c6d'), v: 0.06, top: 0.12, fade: [-3.5, 0, 0.7], surf: 'brick' }, y = (x: number): number => s.rise * (1 - (x / L) ** 2), span = 4.4, arch = (x: number): number => { const k = Math.abs(x) < span / 2 ? x : 99; return Math.abs(k) < span / 2 ? -2.6 + Math.sqrt(Math.max(0, (span / 2) ** 2 - k * k)) * 1.12 : -4; }, turn = (p: Poly): Poly => xf(p, { r: [0, Math.PI / 2, 0] }), n = d ? 14 : 36;
  const both = (x: number): number => Math.max(arch(x), arch(x - 5.2), arch(x + 5.2)), out: Prop = [part(join(turn(wall(-L - 0.6, L + 0.6, n, both, y, -w, w))), G), part(join(turn(wall(-L - 0.6, L + 0.6, d ? 6 : 14, (x) => y(x) - 0.2, (x) => y(x) + 0.95, w - 0.32, w)), turn(wall(-L - 0.6, L + 0.6, d ? 6 : 14, (x) => y(x) - 0.2, (x) => y(x) + 0.95, -w, -w + 0.32))), G)];
  out.push(part(join(...[-2.6, 2.6].flatMap((z) => [-1, 1].map((q) => xf(loft([{ y: -4, r: 0.95 }, { y: -0.4, r: 0.8 }, { y: 0.4, r: 0.12 }], { n: 5 }), { p: [q * w, 0, z] })))), G)); if (d) return out;
  out.push(part(turn(wall(-L - 0.6, L + 0.6, 16, (x) => y(x) - 0.05, (x) => y(x) + 0.03, -w + 0.34, w - 0.34)), { c: '#7c7464', v: 0.08, surf: 'cobble' }), part(join(...[-1, 1].flatMap((q) => [-5.2, 0, 5.2].flatMap((c) => archStones(span, -2.55, 0, 0.32, 0.2, 7).map((p) => xf(xf(p, { s: [1, 0.72, 1], p: [0, -0.7, 0] }), { r: [0, Math.PI / 2, 0], p: [q * (w + 0.02), 0, -c] }))))).p.length > 0 ? join(...[-1, 1].flatMap((q) => [-7.1, 7.1].map((z) => xf(block(0.6, 1.7, 0.6, { bev: 0.05, y0: -0.2 }), { p: [q * (w - 0.16), 0, z] })))) : block(0.1, 0.1, 0.1), { ...G, surf: 'stone' }), ...(v ? lantern([w - 0.16, 1.5, 7.1]) : []));
  const moss: Poly = { p: [], f: [], g: [], uv: [], crease: 0 }; for (let i = 0; i < 7; i++) card('hanging', [w + 0.03, y(-6 + i * 2) - 0.2, 6 - i * 2], [0.05, -1, 0], [1, 0, 0], 1.3, 1.2 + (i % 3) * 0.5, moss);
  return [...out, part(moss, { c: '#5c6c38', v: 0.16, top: 0, round: [-6, 0, 0] })];
}
/** Three ropes and a prayer. */
function ropeBridge(v: number, d: Detail): Prop {
  const s = PLACE_SPAN.rope_bridge, r = rnd(561 + v), L = s.long / 2, w = s.wide / 2, y = (z: number): number => s.rise * (1 - (z / L) ** 2), n = d ? 8 : 42, line = (x: number, up: number, q: number): Poly => tube([-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((t): V3 => [x, y(t * L) + up, t * L]), [q], d ? 3 : 5), sway = (_x: number, _y: number, z: number): number => 0.05 * (1 - (z / L) ** 2);
  const out: Prop = [part(join(...Array.from({ length: n }, (_, i) => { const z = -L + ((i + 0.5) * s.long) / n; return !d && r() < 0.06 ? null : xf(block(w * 2 * (0.94 + r() * 0.12), 0.06, (s.long / n) * 0.8), { p: [(r() - 0.5) * 0.08, y(z), z], r: [Math.atan((2 * s.rise * z) / (L * L)), (r() - 0.5) * 0.08, 0] }); }).filter((p): p is Poly => p !== null)), { ...plank, sway }), part(join(line(-w, 0, 0.045), line(w, 0, 0.045), line(-w - 0.12, 1.0, 0.04), line(w + 0.12, 1.0, 0.04), ...(d ? [] : Array.from({ length: 15 }, (_, i) => { const z = -L + 0.6 + (i * (s.long - 1.2)) / 14; return join(...[-1, 1].map((q) => tube([[q * w, y(z), z], [q * (w + 0.12), y(z) + 1.0, z + 0.25]], [0.018], 3))); }))), { c: '#9a8458', v: 0.1, surf: 'none', sway })];
  out.push(part(join(...[-1, 1].flatMap((q) => [-1, 1].map((e) => tube([[q * (w + 0.14), -1.2, e * (L + 0.12)], [q * (w + 0.14), 1.6, e * (L + 0.2)]], [0.15, 0.12], d ? 4 : 8)))), PILE));
  return out;
}
function pier(v: number, d: Detail): Prop {
  const s = PLACE_SPAN.long_pier, r = rnd(571 + v), w = s.wide / 2, L = s.long / 2, zs = [-6.4, -3.2, 0, 3.2, 6.4], out: Prop = [part(join(...piles(r, [-w + 0.1, w - 0.1], zs, 0.05, d, 0.15), ...[-1, 1].map((q) => xf(block(0.18, 0.2, s.long), { p: [q * (w - 0.35), -0.16, 0] })), ...zs.filter((_, i) => i % 2 === 0).map((z) => tube([[w - 0.1, 0, z], [w - 0.06, 0.95, z]], [0.15, 0.13], d ? 4 : 8))), PILE), part(join(...deck(r, -w, w, -L, L, 0.02, d, 0.34)), plank)]; if (d) return out;
  return [...out, part(join(...[0, 1, 2].map((k) => tube(Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * TAU; return [-0.7 + Math.sin(a) * (0.3 - k * 0.02), 0.1 + k * 0.07, 4.2 + Math.cos(a) * (0.3 - k * 0.02)]; }), [0.04], 5)), rope([[w - 0.06, 0.7, -6.4], [w + 0.05, 0.35, -4.8], [w - 0.06, 0.7, -3.2]].map((p): V3 => [p[0]!, p[1]!, p[2]!]), 0.03)), { c: '#a08c5c', v: 0.08, surf: 'none' }), part(join(xf(loft([{ y: 0, r: 0.3 }, { y: 0.4, r: 0.36 }, { y: 0.8, r: 0.3 }], { n: 12 }), { p: [-0.75, 0.06, -5.6] }), xf(block(0.7, 0.55, 0.7, { y0: 0 }), { p: [0.55, 0.06, -5.8], r: [0, 0.4, 0] })), timber), ...lantern([w - 0.06, 1.0, 6.4])];
}
/**
 * What a lane goes over where a brook crosses it, in lengths of `long_pier` and as wide: 0 boards on trestles with a rail on both sides; 1 where wood would
 * burn or rot, slabs from pier to pier, laid by people who had stone and time. Nothing stands on it. Its boards lie at y = 0.
 */
export function laneBridge(v: number, d: Detail): Prop {
  const s = PLACE_SPAN.long_pier, r = rnd(577 + v), w = s.wide / 2, L = s.long / 2, at = [-1, -0.5, 0, 0.5, 1].map((t) => t * (L - 0.7)), n = d ? 4 : 7;
  if (v % 2 === 0) {
    const rail = (x: number, y: number, q: number): Poly => tube([-1, -0.34, 0.33, 1].map((t): V3 => [x, y + (t === -0.34 ? -0.03 : 0), t * L]), [q], d ? 4 : 6);
    return [part(join(...piles(r, [-w + 0.12, w - 0.12], at, 0, d, 0.13), ...(d ? [] : at.map((z) => tube([[-w + 0.1, -1.1, z], [w - 0.1, -0.2, z]], [0.06], 5))), ...[-0.62, 0.62].map((x) => xf(block(0.2, 0.22, s.long), { p: [x, -0.17, 0] })), ...at.flatMap((z) => [-1, 1].map((q) => xf(block(0.13, 1.2, 0.13, { y0: -0.2 }), { p: [q * (w + 0.04), 0, z] }))), ...[-1, 1].flatMap((q) => [rail(q * (w + 0.04), 0.96, 0.055), ...(d ? [] : [rail(q * (w + 0.04), 0.52, 0.04)])])), PILE), part(join(...deck(r, -w, w, -L, L, 0, d, 0.32)), plank)];
  }
  const G: Paint = { c: (f) => (f.g % 4 === 1 ? '#7d776b' : f.g % 3 === 2 ? '#665f55' : '#716a5f'), v: 0.07, top: 0.1, fade: [-2.2, 0, 0.6], surf: 'stone' }, one = s.long / 4;
  return [part(join(...at.map((z) => xf(block(s.wide * 0.86, 2.6, 0.92, { y0: -2.75, tx: 0.9, bev: d ? 0 : 0.06 }), { p: [0, 0, z], r: [0, (r() - 0.5) * 0.08, 0] })),
    // Four lengths, two slabs beside each other, none quite level with its neighbour.
    ...[0, 1, 2, 3].flatMap((i) => [-1, 1].map((q) => xf(block(w * 0.98, 0.26, one * 0.985, { y0: -0.26, bev: d ? 0 : 0.035 }), { p: [q * w * 0.5, (r() - 0.6) * 0.03, -L + (i + 0.5) * one], r: [0, (r() - 0.5) * 0.012, 0] }))),
    ...[-1, 1].flatMap((q) => Array.from({ length: n }, (_, i) => xf(block(0.26, 0.4 + r() * 0.08, (s.long / n) * 0.93, { y0: -0.1, bev: d ? 0 : 0.03 }), { p: [q * (w - 0.02), 0, -L + ((i + 0.5) * s.long) / n] })))), G)];
}
const many = (variants: number, build: KitEntry['build'], plume?: KitEntry['plume']): KitEntry => ({ variants, build, ...(plume ? { plume } : {}) });
export const WATERSIDE = {
  stilt_house: many(3, (v, d) => fenHouse(true, v, d), () => ({ at: [1.2, 6, -0.7], size: 0.3, soot: 0.2 })), stilt_hut: many(3, (v, d) => fenHouse(false, v, d)), net_rack: many(2, netRack), marsh_lantern: many(3, marshLantern), plank_walk: many(3, walk),
  wood_bridge: many(2, woodBridge), stone_bridge: many(2, stoneBridge), rope_bridge: many(2, ropeBridge), long_pier: many(2, pier),
} satisfies Partial<Record<PlaceStructureKind, KitEntry>>;
