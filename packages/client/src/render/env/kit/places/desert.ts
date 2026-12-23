import type { PlaceStructureKind } from '@frontier/shared';
import { cloth, card } from '../../../materials/geo/index.ts';
import { extrude, type Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';
import type { KitEntry } from '../structures.ts';
import { add, block, drift, fallen, join, lidLines, loft, ragged, rnd, rock, tube, visage, wall, xf, type Paint, type Poly, type V3, type Visage } from './masonry.ts';

/**
 * The buried kings built everything leaning inwards, so that it would still stand when nobody came to
 * mend it. It does. Their colours have gone everywhere but under the cornices. The villages are mud,
 * and younger by three thousand years.
 */
const sandstone = (h: number, more: Partial<Paint> = {}): Paint => ({ c: (f) => (f.g % 6 === 1 ? '#c9a878' : f.ny > 0.6 ? '#d0b488' : f.g % 6 === 4 ? '#a98658' : '#ba9766'), v: 0.05, top: 0.12, fade: [-0.3, h * 0.25, 0.76], surf: 'brick', ...more });
/** Worked stone: smooth, and darker where it looks down. */
const carved = (h: number): Paint => ({ c: (f) => (f.ny < -0.42 ? '#96774c' : f.ny > 0.7 ? '#dcc194' : f.g % 9 === 4 ? '#c0a070' : '#c9aa78'), v: 0.035, top: 0.08, fade: [-0.3, h * 0.4, 0.78], surf: 'bone' });
const SAND: Paint = { c: '#cfa96c', v: 0.02, top: 0.04, surf: 'sand' };
const mud = (h: number, c = '#b08a5e'): Paint => ({ c: (f) => (f.g % 7 === 2 ? '#9c7850' : c), v: 0.05, top: 0.1, fade: [0, h * 0.5, 0.74], surf: 'earth' });
const pole: Paint = { c: '#6e5238', v: 0.08, surf: 'timber' }, DYES = ['#8e3b2e', '#2f6a68', '#b98a3a'] as const;
/** Four straight sides leaning in: the shape of everything they made. */
const battered = (w: number, h: number, dd: number, lean = 0.1, y0 = -0.5): Poly => loft([{ y: y0, rx: w / 2, rz: dd / 2, sq: 1 }, { y: h, rx: w / 2 - h * lean, rz: dd / 2 - h * lean, sq: 1 }], { n: 4, phase: Math.PI / 4 });
/** loft()'s square is a little smaller than asked for; put that right. */
/** A loft of four sides falls this much short at its corners. */
const SQ = 1.0594;
const mass = (w: number, h: number, dd: number, lean = 0.1, y0 = -0.5): Poly => xf(battered(w, h, dd, lean, y0), { s: [SQ, 1, SQ] });
/** The hollow moulding along the top of every wall. */
const cornice = (w: number, dd: number, y: number): Poly => xf(loft([{ y: 0, rx: w / 2, rz: dd / 2, sq: 1 }, { y: 0.16, rx: w / 2 + 0.02, rz: dd / 2 + 0.02, sq: 1 }, { y: 0.5, rx: w / 2 + 0.24, rz: dd / 2 + 0.24, sq: 1 }, { y: 0.66, rx: w / 2 + 0.26, rz: dd / 2 + 0.26, sq: 1 }], { n: 4, phase: Math.PI / 4 }), { p: [0, y, 0], s: [SQ, 1, SQ] });
/** Signs in columns, cut into a face that looks along +z. */
function signs(r: () => number, x0: number, x1: number, y0: number, y1: number, z: number, slope: number, step = 0.42): Poly[] {
  const out: Poly[] = [];
  for (let x = x0; x <= x1 + 1e-6; x += step) for (let y = y0; y < y1; y += step * (0.8 + r() * 0.5)) { const k = step * 0.42, m = Math.floor(r() * 5), p: V3 = [x, y, z - y * slope]; if (r() < 0.12) continue; out.push(m === 0 ? xf(block(k, k * 0.3, 0.05), { p }) : m === 1 ? xf(block(k * 0.3, k * 1.3, 0.05), { p }) : m === 2 ? xf(loft([{ y: -0.02, r: k * 0.45 }, { y: 0.02, r: k * 0.45 }], { n: 7 }), { r: [Math.PI / 2, 0, 0], p }) : m === 3 ? join(xf(block(k, k * 0.22, 0.05), { p: add(p, [0, k * 0.4, 0]) }), xf(block(k, k * 0.22, 0.05), { p: add(p, [0, -k * 0.3, 0]) })) : xf(block(k * 0.8, k * 0.8, 0.05), { p, r: [0, 0, 0.78] })); }
  return out;
}
const CUT: Paint = { c: '#7c5c3c', v: 0.05, surf: 'none' };

/** Two leaning towers and a door between them that was never meant to be shut. */
function gate(v: number, d: Detail): Prop {
  const r = rnd(141 + v), H = 10, w = 3.7, cx = 3.75, lean = 0.055, out: Prop = [], stone: Poly[] = [], trim: Poly[] = [], paint: Poly[] = [];
  for (const s of [-1, 1]) { const h = v === 1 && s > 0 ? 7.4 : H; stone.push(xf(mass(w, h, 3.5, lean), { p: [s * cx, 0, 0] })); if (h === H) { trim.push(xf(cornice(w - H * lean * 2, 3.5 - H * lean * 2, H - 0.05), { p: [s * cx, 0, 0] })); paint.push(xf(block(w - H * lean * 2 + 0.1, 0.2, 3.5 - H * lean * 2 + 0.1), { p: [s * cx, H - 0.25, 0] })); } else if (!d) for (let i = 0; i < 6; i++) stone.push(xf(block(0.9, 0.5 + r() * 0.5, 0.8, { bev: 0.05 }), { p: [s * cx + (r() - 0.5) * 2.2, h + 0.1, (r() - 0.5) * 1.8], r: [0, r(), (r() - 0.5) * 0.3] })); }
  // Lintel, and over it the eye with reeds for wings that they cut above every door.
  trim.push(xf(block(4.6, 1.2, 2.0), { p: [0, 5.9, 0] }), cornice(4.5, 2.0, 6.45));
  const eye = xf(join(loft([{ y: -0.1, r: 0.46 }, { y: 0.1, r: 0.4 }], { n: d ? 8 : 16 }), ...[-1, 1].flatMap((s) => Array.from({ length: d ? 2 : 6 }, (_, i) => xf(block(d ? 1.2 : 0.95 - i * 0.05, 0.09, 0.07), { p: [s * (0.95 + i * 0.07), 0, 0.28 - i * 0.12], r: [0, s * (0.1 + i * 0.09), 0] })))), { r: [Math.PI / 2, 0, 0], p: [0, 5.95, 1.03] });
  out.push(part(join(...stone), sandstone(H)), part(join(...trim), sandstone(H, { fade: undefined })), part(eye, { c: '#c79a3e', v: 0.08, top: 0.1, surf: 'metal' }));
  if (paint.length) out.push(part(join(...paint), { c: DYES[1], v: 0.1, surf: 'plaster' }));
  if (d) return out;
  for (const s of [-1, 1]) out.push(part(join(...signs(r, s * cx - 1.0, s * cx + 1.0, 1.6, v === 1 && s > 0 ? 6.4 : 8.6, 1.78, lean, 0.5)), CUT));
  // Masts in their slots, and what is left of the cloth.
  out.push(part(join(...[-1, 1].map((s) => tube([[s * 2.2, 0, 1.95], [s * 2.2, 12.2, 1.5]], [0.13, 0.07], 7))), pole), ...[-1, 1].map((s, i) => part(xf(cloth({ w0: 0.7, w1: 0.45, len: 2.6 - i * 0.8, cols: 3, rows: 6, thick: 0.03, hem: (u) => 0.4 * Math.sin(u * 8) }), { p: [s * 2.2 + 0.4, 12, 1.55] }), { c: DYES[i]!, v: 0.08, surf: 'cloth', sway: (_x, y) => Math.max(0, 12 - y) * 0.09 })));
  out.push(part(join(drift(r, [-4.6, -0.2, 1.9], [2.2, 0.9, 1.3]), drift(r, [5.0, -0.2, 1.7], [1.7, 0.7, 1.1])), SAND));
  return out;
}
/** Steps for a king to climb out by. The top is a room; nobody has said what is in it. */
function steps(v: number, d: Detail): Prop {
  const r = rnd(151 + v), out: Prop = [], tiers: Poly[] = [], n = 5, top: V3 = [0, 7.2, 0];
  for (let i = 0; i < n; i++) { const w = 12.6 - i * 2.25, y = i * 1.45; if (d) { tiers.push(xf(mass(w, 1.45, w, 0.16, 0), { p: [0, y - (i ? 0 : 0.3), 0] })); continue; } tiers.push(xf(mass(w, 1.45, w, 0.16, 0), { p: [0, y - (i ? 0.02 : 0.02), 0], r: [0, 0, 0] })); }
  out.push(part(join(...tiers, block(12.9, 0.5, 12.9, { y0: -0.45 })), sandstone(8)));
  const stair = extrude([[1.4, 7.1], [6.7, 0], [1.4, 0]], -1.1, 1.1), cheeks = [-1, 1].map((s) => extrude([[1.5, 7.5], [7.0, 0.35], [7.0, 0], [1.5, 0]], s * 1.25 - 0.18, s * 1.25 + 0.18));
  out.push(part(join(stair, ...cheeks, ...(d ? [] : Array.from({ length: 16 }, (_, i) => xf(block(2.2, 0.2, 0.42), { p: [0, 0.32 + i * 0.44, 6.42 - i * 0.33] })))), sandstone(8, { c: (f) => (f.ny > 0.5 ? '#d6bc90' : '#b08c5c') })));
  out.push(part(join(xf(mass(2.6, 1.9, 2.6, 0.08, 0), { p: top }), xf(cornice(2.35, 2.35, 1.85), { p: top })), sandstone(3, { fade: undefined })), part(xf(block(0.95, 1.4, 0.1), { p: [0, 7.9, 1.27], r: [-0.08, 0, 0] }), { c: '#120d0a', v: 0, surf: 'none' }));
  if (d) return out;
  // One corner has gone, and lies about below.
  const rubble = fallen(r, 16, [5.6, 5.6], 0.9, 4.4).filter((p) => p.p[0]! > 1.8);
  out.push(part(join(...rubble), sandstone(1)), part(join(...[1, 2, 3].map((i) => xf(block(12.6 - i * 2.25 - 0.5, 0.14, 0.05), { p: [0, i * 1.45 + 1.2, (12.6 - i * 2.25) / 2 - 0.17] }))), { c: DYES[v % 3]!, v: 0.12, surf: 'plaster' }), part(join(drift(r, [-4.4, -0.3, 5.4], [3, 1.1, 1.8]), drift(r, [5.6, -0.3, -3.6], [1.7, 1.3, 3.4])), SAND));
  return out;
}
function longWall(v: number, d: Detail): Prop {
  const r = rnd(161 + v), H = 4.1, broken = v === 1, top = ragged(7, 1.8, 0.5), body = broken ? wall(-3.02, 3.02, d ? 7 : 16, () => -0.5, (x) => H - Math.max(0, top(x) + x * 0.3), -0.7, 0.7) : mass(6.04, H, 1.6, 0.04), out: Prop = [part(body, sandstone(H))];
  if (!broken) out.push(part(cornice(6.0 - 0.3, 1.24, H - 0.06), sandstone(H, { fade: undefined })), part(xf(block(5.8, 0.22, 1.36), { p: [0, H - 0.4, 0] }), { c: DYES[v % 3]!, v: 0.12, surf: 'plaster' }));
  if (d) return out;
  out.push(part(join(...signs(r, -2.5, 2.5, 1.1, broken ? 2.2 : 3.2, 0.76, broken ? 0 : 0.04, 0.46)), CUT), part(drift(r, [v === 2 ? 1.2 : -1.4, -0.25, 0.8], [2.3, 0.8, 1.0]), SAND));
  if (broken) out.push(part(join(...fallen(r, 7, [2.8, 1.7], 0.7, 0.9)), sandstone(1)));
  return out;
}
/** Reeds bound together, in stone, with the paint still on where the sun does not reach. */
function column(v: number, d: Detail): Prop {
  const h = [7, 4.4, 6.2][v]!, n = d ? 8 : 16, r = rnd(171 + v), whole = v !== 1, body = loft([{ y: -0.4, r: 1.05 }, { y: 0.2, r: 1.05 }, { y: 0.24, r: 0.72 }, { y: 1.1, r: 0.86 }, { y: h * (whole ? 0.72 : 1), r: 0.7 }], { n }), out: Prop = [part(whole ? body : join(body, xf(loft([{ y: 0, r: 0.72 }, { y: 1.5, r: 0.7 }], { n }), { r: [Math.PI / 2 - 0.12, 0.7, 0], p: [0.5, -0.42, 0.4] })), sandstone(h))];
  if (whole) out.push(part(join(loft([{ y: h * 0.72, r: 0.72 }, { y: h * 0.78, r: 0.76 }, { y: h * 0.9, r: 1.12 }, { y: h * 0.93, r: 1.14 }], { n }), block(1.7, 0.5, 1.7, { y0: h * 0.93 })), sandstone(h, { fade: undefined, c: (f) => (f.y < h * 0.9 && f.g % 2 ? '#5f8a72' : f.y < h * 0.9 ? '#c08a4a' : '#c4a274') })));
  if (d) return out;
  out.push(part(join(...[0.3, 0.5, 0.66].slice(0, whole ? 3 : 1).map((t) => xf(loft([{ y: 0, r: 0.87 - t * 0.2 }, { y: 0.34, r: 0.865 - t * 0.2 }], { n: 16, capTop: false, capBot: false }), { p: [0, h * t, 0] }))), { c: DYES[(v + 1) % 3]!, v: 0.12, surf: 'plaster' }), part(drift(r, [0.5, -0.2, 0.6], [1.5, 0.55, 1.3]), SAND));
  if (!whole) out.push(part(join(...fallen(r, 5, [1.3, 1.4], 0.42, 0.8)), sandstone(1)));
  return out;
}
function obelisk(v: number, d: Detail): Prop {
  const r = rnd(181 + v), H = 11, tilt: V3 = [0, 0, v ? 0.07 : 0], body = xf(join(mass(1.5, H, 1.5, 0.026)), { r: tilt }), out: Prop = [part(join(body, block(2.3, 0.7, 2.3, { y0: -0.35, bev: d ? 0 : 0.06 })), sandstone(H))];
  out.push(part(xf(loft([{ y: 0, rx: 0.46 * SQ, rz: 0.46 * SQ, sq: 1 }, { y: 1.05, r: 0.02 }], { n: 4, phase: Math.PI / 4 }), { p: [-Math.sin(tilt[2]) * H, H * Math.cos(tilt[2]), 0], r: tilt }), v ? sandstone(3, { fade: undefined }) : { c: '#d2a040', v: 0.06, top: 0.2, glow: 0.1, surf: 'metal' }));
  if (!d) { for (const turn of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) out.push(part(xf(xf(join(...signs(r, 0, 0.01, 1.2, H - 0.8, 0.77, 0.026, 0.62)), { r: [0, turn, 0] }), { r: tilt }), CUT)); out.push(part(drift(r, [-0.6, -0.2, 0.7], [1.7, 0.6, 1.3]), SAND)); }
  return out;
}
/** Body of a lion, cloth of a king, and a face the sand has taken back. */
function guardian(v: number, d: Detail): Prop {
  const n = d ? 7 : 16, r = rnd(191 + v), P = carved(3), out: Poly[] = [], who = { w: 0.5, d: 0.5, h: 1.15, far: d > 0 }, up: V3 = [0, 2.1, 1.0];
  out.push(xf(loft([{ y: -2.6, rx: 0.62, rz: 0.6 }, { y: -1.9, rx: 0.98, rz: 0.92 }, { y: -0.4, rx: 0.82, rz: 0.78 }, { y: 1.0, rx: 0.86, rz: 0.92 }, { y: 1.7, rx: 0.7, rz: 0.9 }], { n }), { r: [Math.PI / 2, 0, 0], p: [0, 1.35, -0.2] }));
  for (const s of [-1, 1]) { out.push(xf(loft([{ y: 0, rx: 0.26, rz: 0.24, sq: 0.5 }, { y: 2.0, rx: 0.24, rz: 0.2, sq: 0.5 }, { y: 2.3, rx: 0.28, rz: 0.2, sq: 0.4 }], { n: d ? 5 : 9 }), { r: [Math.PI / 2, 0, 0], p: [s * 0.55, 0.72, 0.75] }), xf(rock(r, 1, { detail: d ? 0 : 1, cuts: 0, rough: 0.05 }), { p: [s * 0.82, 1.1, -1.9], s: [0.42, 0.66, 0.86] })); }
  out.push(tube([[0.3, 1.0, -2.8], [1.1, 0.75, -2.7], [1.22, 0.72, -1.6], [1.15, 0.78, -1.0]], [0.13, 0.12, 0.11, 0.13], d ? 4 : 6));
  // Chest and mane, haunches, toes; then the king's own face, or the place where it was.
  out.push(xf(loft([{ y: 0, rx: 0.8, rz: 0.62 }, { y: 0.7, rx: 0.78, rz: 0.6 }, { y: 1.25, rx: 0.46, rz: 0.42 }], { n }), { p: [0, 0.95, 0.72] }));
  if (!d) for (const s of [-1, 1]) for (const k of [-1, 0, 1]) out.push(xf(rock(r, 1, { detail: 1, cuts: 0, rough: 0 }), { p: [s * 0.55 + k * 0.17, 0.62, 3.05], s: [0.1, 0.14, 0.2] }));
  const prop: Prop = [part(block(2.7, 0.9, 6.6, { y0: -0.4, bev: d ? 0 : 0.06 }), sandstone(3))];
  if (v !== 1) { out.push(xf(visage(who), { p: up })); prop.push(...headcloth(who, up, [0, 0, 0], DYES[1], d)); if (!d) prop.push(part(join(...lidLines(who, 0.012).map((p) => xf(p, { p: up }))), CUT)); }
  else out.push(...fallen(r, 4, [1.1, 0.9], 0.45).map((p) => xf(p, { p: [0.2, 2.0, 0.6], s: 0.7 })));
  prop.push(part(join(...out), P));
  if (d) return prop;
  prop.push(part(join(drift(r, [-1.0, -0.2, 2.3], [1.2, 0.55, 1.6]), drift(r, [1.0, -0.2, -2.2], [1.3, 0.7, 1.7])), SAND));
  return prop;
}
/** The striped cloth a king wears, down to the shoulders on both sides, and the snake over his brow. */
function headcloth(o: Visage, at: V3, turn: V3, dye: string, d: Detail, snake = true): Prop {
  const { w, h } = o, D = o.d, put = (p: Poly): Poly => xf(p, { p: at, r: turn }), keys: readonly (readonly [number, number, number, number])[] = [[-0.3, 1.36, 0.42, -0.35], [0, 1.56, 0.5, -0.3], [0.35, 1.5, 0.62, -0.22], [0.62, 1.24, 0.86, -0.12], [0.75, 1.1, 1.1, 0.02], [0.9, 1.08, 1.08, 0], [1.03, 0.82, 0.82, 0], [1.1, 0.3, 0.3, 0]];
  const ring = (t: number): { y: number; rx: number; rz: number; z: number } => { let i = 0; while (i < keys.length - 2 && keys[i + 1]![0] < t) i++; const a = keys[i]!, b = keys[i + 1]!, k = (t - a[0]) / (b[0] - a[0]), m = (q: 1 | 2 | 3): number => a[q] + (b[q] - a[q]) * k; return { y: t * h, rx: m(1) * w, rz: m(2) * D, z: m(3) * D }; };
  const n = d ? 9 : 20, bands = d ? 7 : 15, light: Poly[] = [], dark: Poly[] = [];
  for (let i = 0; i < bands; i++) { const a = ring(-0.3 + (1.4 * i) / bands), b = ring(-0.3 + (1.4 * (i + 1)) / bands); (i % 2 ? dark : light).push(put(loft([a, b], { n, capBot: i === 0, capTop: i === bands - 1 }))); }
  for (const s of [-1, 1]) for (let i = 0; i < (d ? 1 : 5); i++) { const k = d ? 5 : 1, y = 0.12 - (i + k) * 0.13; (i % 2 ? dark : light).push(put(xf(block(w * (0.62 - i * 0.03), h * 0.13 * k, D * 0.34, { y0: 0 }), { p: [s * w * (0.98 - i * 0.03), y * h, D * (0.42 + i * 0.03)] }))); }
  const gold: Poly[] = d ? [] : [put(xf(loft([{ y: 0, rx: 1.13 * w, rz: 1.13 * D, z: 0.02 * D }, { y: 0.045 * h, rx: 1.12 * w, rz: 1.12 * D, z: 0.02 * D }], { n }), { p: [0, 0.745 * h, 0] }))];
  if (snake && !d) gold.push(put(tube([[0, 0.78 * h, 1.1 * D], [0, 0.86 * h, 1.3 * D], [0, 0.94 * h, 1.2 * D], [0, 1.0 * h, 1.34 * D]], [0.05 * w, 0.08 * w, 0.16 * w, 0.05 * w], 6)));
  return [part(join(...light), { ...carved(9), fade: undefined }), part(join(...dark), { c: dye, v: 0.14, top: 0.1, surf: 'bone' }), ...(gold.length ? [part(join(...gold), { c: '#b98a3a', v: 0.1, top: 0.12, surf: 'none' })] : [])];
}
/** Only the head is above ground. Nobody has dug, because everybody has thought about how big the rest must be. */
function head(v: number, d: Detail): Prop {
  const r = rnd(201 + v), turn: V3 = [-0.2, 0.1, v ? -0.34 : 0.17], at: V3 = [v ? -0.4 : 0.2, -0.45, 0.1], who = { w: 1.32, d: 1.3, h: 3.6, nose: v ? 0.25 : 1, far: d > 0 }, to = (p: Poly): Poly => xf(p, { p: at, r: turn });
  const out: Prop = [part(to(visage(who)), carved(2)), ...headcloth(who, at, turn, DYES[v ? 0 : 1], d, v === 0), part(join(drift(r, [-0.6, -0.3, 1.0], [2.2, 0.9, 1.6]), drift(r, [0.9, -0.3, -0.7], [2.0, 1.3, 1.8])), SAND)];
  if (!d) out.push(part(join(...lidLines(who, 0.024).map(to)), CUT));
  return out;
}

/** Mud houses: rooms on rooms, a roof one sleeps on, and one small blue door. */
function mudHouse(v: number, d: Detail): Prop {
  const r = rnd(211 + v), out: Prop = [], c = ['#b8946a', '#a98460', '#c4a27a'][v]!, box = (w: number, h: number, dd: number, p: V3): Poly => xf(mass(w, h, dd, 0.03), { p }), H = 3.0, up = ([[-1.2, 0, -0.7], [1.3, 0, -0.6], [0, 0, 0]] as const)[v]!, walls = [box(6, H, 5.2, [0, 0, 0])], rim = (w: number, dd: number, p: V3): Poly[] => [-1, 1].flatMap((s) => [xf(block(w, 0.42, 0.24, { bev: 0.07 }), { p: add(p, [0, 0.18, (s * dd) / 2]) }), xf(block(0.24, 0.42, dd, { bev: 0.07 }), { p: add(p, [(s * w) / 2, 0.18, 0]) })]);
  walls.push(...rim(5.7, 4.9, [0, H, 0])); if (v < 2) walls.push(xf(mass(3.1, 2.2, 3.0, 0.03, 0), { p: add(up, [0, H, 0]) }), ...rim(2.9, 2.8, add(up, [0, H + 2.2, 0])));
  out.push(part(join(...walls), mud(3, c)));
  const doors: Poly[] = [xf(block(1.05, 2.0, 0.16, { y0: 0 }), { p: [v === 1 ? -1.3 : 1.2, 0.02, 2.56] })], dark: Poly[] = [xf(block(0.5, 0.55, 0.1), { p: [v === 1 ? 1.2 : -1.2, 1.9, 2.53] })];
  out.push(part(join(...doors), { c: '#3a6f86', v: 0.12, surf: 'timber' }), part(join(...dark), { c: '#1c1410', v: 0, surf: 'none' }));
  if (d) return out;
  // Beam ends, a ladder, jars, a strip of shade over the door.
  const beams = [-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map((x) => tube([[x, H - 0.35, 2.3], [x + (r() - 0.5) * 0.08, H - 0.35, 2.95]], [0.09, 0.08], 6)), lx = v === 1 ? 2.2 : -2.3;
  beams.push(...[-0.2, 0.2].map((x) => tube([[lx + x, 0, 3.3], [lx + x, H + 0.7, 2.5]], [0.05, 0.045], 5)), ...Array.from({ length: 7 }, (_, i) => tube([[lx - 0.26, 0.45 + i * 0.45, 3.2 - i * 0.1], [lx + 0.26, 0.45 + i * 0.45, 3.2 - i * 0.1]], [0.035], 4)));
  out.push(part(join(...beams), pole), part(join(...[0, 1, 2].map((i) => xf(loft([{ y: 0, r: 0.14 }, { y: 0.2, r: 0.25 }, { y: 0.45, r: 0.22 }, { y: 0.58, r: 0.12 }, { y: 0.66, r: 0.15 }], { n: 10 }), { p: [(v === 1 ? 0.3 : -0.4) + i * 0.42, 0, 2.95 + (i % 2) * 0.25], s: 0.8 + r() * 0.5 }))), { c: '#9a5a38', v: 0.1, surf: 'plaster' }), part(xf(cloth({ w0: 1.7, w1: 1.7, len: 1.5, cols: 5, rows: 4, thick: 0.03, hem: (u) => 0.1 * Math.sin(u * 9) }), { r: [-1.2, 0, 0], p: [v === 1 ? -1.3 : 1.2, 2.55, 2.6] }), { c: (f) => (f.g % 5 < 3 ? DYES[v % 3]! : '#cbb48c'), v: 0.08, surf: 'cloth', sway: (_x, y) => Math.max(0, 2.5 - y) * 0.06 }), part(join(...[[-0.8, 0.9], [0.6, -0.4]].map(([x, z]) => xf(block(1.3, 0.05, 0.8), { p: v === 2 ? [x!, H + 0.06, z!] : [x! + (v ? -1.4 : 1.6), H + 0.06, z! + 0.9], r: [0, x!, 0] }))), { c: DYES[(v + 1) % 3]!, v: 0.12, surf: 'cloth' }));
  return out;
}
/** Catches what wind there is and sends it downstairs. */
function windTower(v: number, d: Detail): Prop {
  const H = 8.2, out: Prop = [part(join(mass(2.9, H, 2.9, 0.03), xf(cornice(2.35, 2.35, H - 0.1), {})), mud(5, v ? '#a98460' : '#b8946a'))], slits: Poly[] = [], ribs: Poly[] = [];
  for (const a of [0, 1, 2, 3]) for (let i = 0; i < (d ? 1 : 4); i++) { const x = d ? 0 : -0.66 + i * 0.44, turn = (p: Poly): Poly => xf(p, { r: [0, (a * Math.PI) / 2, 0] }); slits.push(turn(xf(block(d ? 1.5 : 0.24, 2.0, 0.12), { p: [x, H - 1.6, 1.24] }))); if (!d) ribs.push(turn(xf(block(0.12, 2.3, 0.18), { p: [x + 0.22, H - 1.6, 1.26] }))); }
  out.push(part(join(...slits), { c: '#17110d', v: 0, surf: 'none' }));
  if (!d) out.push(part(join(...ribs), mud(1)), part(join(...[H - 3.2, H - 0.5].flatMap((y) => [-0.7, 0.1, 0.8].flatMap((x) => [tube([[x, y, -1.75], [x, y + 0.02, 1.75]], [0.055], 5), tube([[-1.75, y + 0.12, x], [1.75, y + 0.12, x]], [0.055], 5)]))), pole));
  return out;
}
/** Shade, for sale: four poles, two colours, whatever is under it. */
function awning(v: number, d: Detail): Prop {
  const h = 2.3, r = rnd(221 + v), sheet = cloth({ w0: 3.6, w1: 3.6, len: 3.1, cols: d ? 4 : 9, rows: d ? 2 : 6, thick: 0.03, belly: 0.25 }), out: Prop = [part(join(...[[-1.7, -1.4], [1.7, -1.4], [-1.7, 1.4], [1.7, 1.4]].map(([x, z]) => tube([[x!, -0.2, z!], [x! * 0.98, h + (z! < 0 ? 0.45 : 0), z!]], [0.06, 0.045], d ? 4 : 6))), pole)];
  out.push(part(xf(sheet, { r: [-Math.PI / 2 + 0.15, 0, 0], p: [0, h + 0.5, -1.5] }), { c: (f) => (Math.floor((f.x + 1.8) / 0.52) % 2 ? DYES[v % 3]! : '#d2bc94'), v: 0.06, surf: 'cloth', sway: (x, _y, z) => (1.9 - Math.abs(x)) * (1.5 - Math.abs(z)) * 0.02 + 0.001 }));
  if (d) return out;
  out.push(part(join(xf(block(2.6, 0.7, 0.8, { y0: 0 }), { p: [0, 0, 0.5] }), xf(block(0.6, 0.45, 0.6, { y0: 0 }), { p: [-1.2, 0, -0.7], r: [0, 0.3, 0] })), pole), part(xf(block(2.8, 0.05, 1.6), { p: [0, 0.03, -0.6] }), { c: DYES[(v + 2) % 3]!, v: 0.1, surf: 'cloth' }), part(join(...Array.from({ length: 11 }, (_, i) => xf(rock(r, 0.1 + r() * 0.05, { detail: 1, cuts: 0, rough: 0.04 }), { p: [-1.1 + i * 0.22, 0.78, 0.36 + (i % 3) * 0.14] }))), { c: (f) => (f.x > 0.2 ? '#c8742c' : f.x > -0.5 ? '#8a9a3c' : '#8c2f34'), v: 0.12, surf: 'none' }));
  return out;
}
/** Where the village meets, because it has to. */
function cistern(v: number, d: Detail): Prop {
  const n = d ? 9 : 18, out: Prop = [part(join(loft([{ y: -0.4, r: 1.42 }, { y: 0.75, r: 1.36 }, { y: 0.85, r: 1.42 }, { y: 0.98, r: 1.4 }, { y: 0.98, r: 1.08 }, { y: 0.55, r: 1.05 }], { n, capTop: false }), loft([{ y: -0.2, r: 1.95 }, { y: 0.12, r: 1.9 }], { n })), sandstone(1.2)), part(loft([{ y: 0.5, r: 1.06 }, { y: 0.56, r: 1.06 }], { n }), { c: '#1f4c4e', v: 0.03, surf: 'none' })];
  out.push(part(join(...[0, 1, 2].map((i) => { const a = i * 2.094 + 0.5; return tube([[Math.sin(a) * 1.25, 0.6, Math.cos(a) * 1.25], [0, 3.0, 0]], [0.07, 0.055], d ? 4 : 6); })), pole));
  if (d) return out;
  out.push(part(join(tube([[0, 2.9, 0], [0, 1.35, 0]], [0.02], 4), xf(loft([{ y: 0, r: 0.13 }, { y: 0.3, r: 0.19 }], { n: 9 }), { p: [0, 1.05, 0] })), { c: '#7d6244', v: 0.08, surf: 'timber' }));
  const green: Poly = { p: [], f: [], g: [], uv: [], crease: 0 }; for (let i = 0; i < 4; i++) { const a = i * 1.6 + v; card('tussock', [Math.sin(a) * 1.7, 0, Math.cos(a) * 1.7], [Math.sin(a) * 0.3, 1, Math.cos(a) * 0.3], [Math.cos(a), 0, -Math.sin(a)], 0.7, 0.6, green); }
  return [...out, part(green, { c: '#7f9444', v: 0.12, top: 0, flatUp: true })];
}
const many = (variants: number, build: KitEntry['build']): KitEntry => ({ variants, build });
export const DESERT = {
  tomb_gate: many(2, gate), tomb_steps: many(2, steps), tomb_wall: many(3, longWall), tomb_column: many(3, column), obelisk: many(2, obelisk), tomb_guardian: many(2, guardian), colossus_head: many(2, head),
  mud_house: many(3, mudHouse), wind_tower: many(2, windTower), awning: many(3, awning), cistern: many(2, cistern),
} satisfies Partial<Record<PlaceStructureKind, KitEntry>>;

