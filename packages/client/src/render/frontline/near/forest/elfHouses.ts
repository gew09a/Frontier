import { along, block, finely, join, lantern, loft, many, part, pole, rnd, tone, xf, type Level, type Paint, type Poly, type Prop, type V3 } from '../../capes/tools.ts';

/** What the elves build: round houses with a roof like a bell that is drawn up into a point, a gold tip on it and warm windows under the eaves; lamps on bent stalks. Metres; the door looks to +z; `l`: 0 close by, 1 across a clearing, 2 from afar. */
const WALL = tone('plaster', '#c9b68f', '#b9a47b', '#d4c39f'), FRAME = tone('timber', '#6b4a30', '#5a3d27', '#7b583a'), DECK = tone('timber', '#9a7850', '#876642', '#ad8a5e'), GOLD: Paint = { c: '#d9a944', surf: 'metal' }, PANE: Paint = { c: (f) => (f.g % 2 ? '#b9783a' : '#a86a31'), glow: 0.34, surf: 'none' }, LIT: Paint = { c: '#e8a552', glow: 0.7, surf: 'none' }, DARK: Paint = { c: '#3b2a1e', surf: 'timber' };
/** Teal, violet and copper: the same all over the village, and no two beside each other alike. */
const ROOFS = [['#2c7f72', '#1f6460', '#3b9484'], ['#6a4aa6', '#513686', '#7e5dba'], ['#b0632f', '#8d4a24', '#c67a40']] as const;
export const ROOF_COLOURS = ROOFS;
const roofOf = (k: number): Paint => { const [a, b, c] = ROOFS[k % 3]!; return { c: (f) => (f.g % 5 === 0 ? c : f.g % 2 ? a : b), surf: 'slate', v: 0.06, top: 0.04 }; };
/** A roof over `r` metres of wall from `y` on: it swings out over the wall, comes in steeply and ends in a point. */
const bell = (r: number, y: number, high: number, n: number, rows: number): Poly => loft([{ y: y - 0.42, r: r * 1.42 }, { y: y - 0.3, r: r * 1.47 }, ...many(rows, (i) => { const t = (i + 1) / (rows + 1); return { y: y + high * t, r: r * (0.05 + 1.26 * (1 - t) ** 1.75) }; }), { y: y + high, r: 0.07 }], { n });
function storey(out: Prop, r: number, y: number, h: number, roof: number, colour: number, l: Level, seed: number, door: boolean): void {
  const n = l === 0 ? 14 : l === 1 ? 9 : 6, d = rnd(seed); out.push(part(loft([{ y, r: r * 1.02 }, { y: y + h * 0.5, r }, { y: y + h + 0.3, r: r * 0.97 }], { n }), WALL), part(bell(r, y + h, roof, l === 0 ? 16 : l === 1 ? 10 : 6, l === 0 ? 8 : l === 1 ? 5 : 3), roofOf(colour)));
  if (l === 2) { out.push(part(xf(block(r * 1.3, 1, r * 2.1), { p: [0, y + h * 0.42, 0] }), PANE)); return; }
  out.push(part(loft([{ y: y + h + roof - 0.3, r: 0.13 }, { y: y + h + roof + 0.1, r: 0.26 }, { y: y + h + roof + 0.5, r: 0.1 }, { y: y + h + roof + 1.5, r: 0.02 }], { n: 6 }), GOLD));
  const at = (a: number, q: number, yy: number): V3 => [Math.sin(a) * q, yy, Math.cos(a) * q], posts: Poly[] = [], panes: Poly[] = []; const K = 7, hoop = (yy: number, q: number, w: number): Poly => finely('plain', () => along((t) => at(t * 6.2832, q, yy), w, l ? 10 : 20, 4)); posts.push(hoop(y + 0.25, r * 1.03, 0.16), hoop(y + h * 0.9, r * 1.0, 0.14)); if (l === 0) posts.push(hoop(y + h * 0.24, r * 1.02, 0.07)); for (let i = 0; i < K; i++) { const a = (i + 0.5) / K * 6.2832 + 0.01; posts.push(pole(at(a, r * 1.03, y - 0.1), at(a, r * 1.01, y + h + 0.1), 0.14, 0.11, l ? 4 : 5)); { const b = ((i + 1) / K) * 6.2832; if (door && i === K - 1) continue; panes.push(xf(block(0.62, 1.1, 0.16, { bev: l ? 0 : 0.03, tx: 0.72 }), { p: at(b, r * 0.985, y + h * 0.54), r: [0, b, 0] })); if (l === 0) posts.push(xf(block(1.05, 0.16, 0.3), { p: at(b, r, y + h * 0.52 - 0.66), r: [0, b, 0] }), xf(block(0.06, 1.1, 0.24), { p: at(b, r, y + h * 0.54), r: [0, b, 0] }), xf(block(0.62, 0.06, 0.24), { p: at(b, r, y + h * 0.62), r: [0, b, 0] }), ...[-1, 1].map((e) => xf(block(0.1, 1.25, 0.28), { p: at(b + (e * 0.36) / r, r, y + h * 0.54), r: [0, b, e * 0.07] }))); } }
  out.push(part(join(...posts), FRAME), part(join(...panes), PANE));
  // Ribs of the roof, turned up at their ends.
  if (l === 0) out.push(part(join(...many(8, (i) => { const a = (i / 8) * 6.2832 + d() * 0.02; return finely('plain', () => along((t) => { const u = 1 - t; const q = t < 0.1 ? 1.53 - t * 2.4 : 0.07 + 1.28 * (1 - (t - 0.04) / 0.96) ** 1.75; return [Math.sin(a) * r * q, y + h - 0.35 + (t < 0.1 ? 0.28 * (1 - t / 0.1) : 0) + (roof + 0.3) * t, Math.cos(a) * r * q] as V3; void u; }, 0.07, 9, 4)); })), FRAME));
}
export function elfHouse(kind: number, colour: number, seed: number, l: Level): Prop {
  const out: Prop = [], r = kind === 2 ? 4.4 : 2.9, h = kind === 2 ? 3.1 : 2.7, n = l === 0 ? 16 : l === 1 ? 10 : 6; out.push(part(loft([{ y: -1.6, r: r * 1.24 }, { y: 0.16, r: r * 1.24 }, { y: 0.3, r: r * 1.19 }], { n }), DECK));
  if (kind === 1) { storey(out, r, 0.25, h, 2.2, colour, l, seed, true); storey(out, r * 0.68, h + 0.55, 2.9, 7.6, colour, l, seed + 3, false); } else storey(out, r, 0.25, h, kind === 2 ? 9.6 : 7.8, colour, l, seed, true);
  if (l === 2) return out;
  // The door under its own small roof, and a step before it.
  const z = r * 1.0; out.push(part(xf(block(1.15, 2.1, 0.22, { bev: l ? 0 : 0.05, tx: 0.86 }), { p: [0, 1.3, z] }), DARK), part(join(pole([-0.85, 0, z + 0.9], [-0.8, 2.35, z + 0.8], 0.1, 0.09, 5), pole([0.85, 0, z + 0.9], [0.8, 2.35, z + 0.8], 0.1, 0.09, 5), xf(block(1.9, 0.34, 1.3), { p: [0, -0.02, z + 0.75] })), FRAME), part(xf(loft([{ y: 0, r: 1.5 }, { y: 0.5, r: 0.8 }, { y: 1.5, r: 0.05 }], { n: l ? 6 : 8 }), { p: [0, 2.3, z + 0.5] }), roofOf(colour)));
  if (l === 0) for (const s of [-1, 1]) out.push(...lantern(0.8, l).map((q) => ({ poly: xf(q.poly, { p: [s * 0.85, 2.2, z + 0.95] }), paint: q.paint }))); return out;
}
/** A lamp on a stalk that bends over, as a flower does. Looks to +z. */
export function stalkLamp(l: Level): Prop {
  const line = (t: number): V3 => (t < 0.62 ? [0, 2.9 * (t / 0.62), 0.12 * (t / 0.62) ** 2] : ((): V3 => { const a = ((t - 0.62) / 0.38) * 2.7; return [0, 2.9 + 0.5 * Math.sin(a), 0.12 + 0.5 * (1 - Math.cos(a))]; })());
  const end = line(1); return [part(along(line, l ? 0.08 : 0.065, l === 2 ? 3 : l ? 6 : 12, l ? 3 : 5), FRAME), part(xf(loft([{ y: -0.42, r: 0.05 }, { y: -0.2, r: 0.24 }, { y: 0.06, r: 0.26 }, { y: 0.26, r: 0.08 }], { n: l ? 5 : 8 }), { p: [end[0], end[1] - 0.22, end[2]] }), LIT)];
}
