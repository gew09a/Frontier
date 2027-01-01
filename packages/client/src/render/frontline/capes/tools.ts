import { KIT, type KitId } from '../../env/kit/structures.ts';
import { restyle, type Style } from '../../env/kit/city/culture.ts';
import { part, type Prop } from '../../env/kit/prop.ts';
import { add, block, both, box, join, loft, many, pole, rnd, rope, tone, tube, warp, xf, finely, type Detail, type Paint, type Poly, type V3 } from '../../env/kit/wonders/tools.ts';
import type { Level } from './stage.ts';

/** What the large things of the two capes are put together from, beside the tools of the wonders. */
export { add, block, both, box, join, loft, many, part, pole, rnd, rope, tone, tube, warp, xf, finely };
export type { Detail, Paint, Poly, Prop, V3, Level };
export const detailOf = (l: Level): Detail => (l === 0 ? 0 : 1);

/** Whitewash under red tiles: the villages of the Southwest Cape. */
export const WHITE: Style = { wall: ['#e6decd', '#d9cdb6', '#c9bda4'], wallSurf: 'plaster', thatch: ['#b4472f', '#8f3524'], thatchSurf: 'slate', roof: ['#a83a28', '#bb4a31', '#96331f'], roofSurf: 'slate', stone: ['#c9bfa8', '#a3977f'], timber: ['#6a5340', '#46362a'], cloth: ['#2f6f9c', '#b03327'] };
const known = new Map<string, Prop>();
/** A house of the kit in other clothes. Made once: a village has three of each. */
export function house(kind: KitId, seed: number, d: Detail, style: Style): Prop { const e = KIT[kind], v = seed % e.variants, key = `${kind} ${v} ${d} ${style.wall[0]}`; let p = known.get(key); if (!p) { p = restyle(e.build(v, d), style); if (known.size > 90) known.clear(); known.set(key, p); } return p; }
/** The same as a shape in the distance: walls, a roof, a chimney. `h`: to the ridge. */
export function distant(w: number, h: number, dd: number, wall: string, roof: string, clear = 0.35): Prop {
  const e = h * 0.56, y = h * 1.02, x = w / 2 + 0.5, z = dd / 2 + 0.5, slope: Poly = { p: [-x, e - 0.5, -z, 0, y, -z, 0, y, z, -x, e - 0.5, z, x, e - 0.5, -z, x, e - 0.5, z], f: [0, 3, 2, 0, 2, 1, 1, 2, 5, 1, 5, 4], g: [0, 0, 1, 1] }, gable: Poly = { p: [-w / 2, e - 0.6, dd / 2, w / 2, e - 0.6, dd / 2, 0, y - 0.5, dd / 2, -w / 2, e - 0.6, -dd / 2, w / 2, e - 0.6, -dd / 2, 0, y - 0.5, -dd / 2], f: [0, 1, 2, 4, 3, 5], g: [0, 1] };
  return [part(join(box(w, e, dd, [0, 0, 0]), gable), { c: wall, surf: 'plaster', clear }), part(slope, { c: roof, surf: 'slate', clear, top: 0.05 }), part(box(0.8, 1.8, 0.8, [w * 0.2, y - 0.9, dd * 0.22]), { c: wall, surf: 'plaster', clear })];
}
export const clearly = (p: Prop, clear = 0.35): Prop => p.map((q) => ({ poly: q.poly, paint: { ...q.paint, clear } }));
/** A row of corners as a sheet that is seen from both sides. */
export const leaf = (a: V3, b: V3, c: V3, e?: V3): Poly => (e ? { p: [...a, ...b, ...c, ...e], f: [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2], g: [0, 0, 1, 1] } : { p: [...a, ...b, ...c], f: [0, 1, 2, 0, 2, 1], g: [0, 1] });
/** What hangs on a line: small flags in turns of these colours. `line(t)`: where the line runs. */
export const FLAGS = ['#b8342a', '#e3ddcc', '#2c6f9e', '#d8a13a'] as const;
export function pennants(line: (t: number) => V3, n: number, size: number, seed: number, sway = 1, colours: readonly string[] = FLAGS): Prop {
  const by: Poly[][] = colours.map(() => []); for (let i = 0; i < n; i++) { const a = line((i + 0.18) / n), b = line((i + 0.82) / n), m: V3 = [(a[0] + b[0]) / 2 + ((seed + i * 7) % 5 - 2) * 0.05 * size, Math.min(a[1], b[1]) - size * (0.9 + ((seed * 3 + i * 5) % 4) * 0.08), (a[2] + b[2]) / 2 + ((seed + i * 3) % 5 - 2) * 0.06 * size]; by[(i + seed) % colours.length]!.push(leaf(a, b, m)); }
  return by.flatMap((l, k) => (l.length ? [part(join(...l), { c: colours[k]!, surf: 'cloth', v: 0.06, top: 0.02, sway: (_x: number, _y: number, _z: number) => 0.12 * sway })] : []));
}
/** Hanging from here to there. */
export const slung = (a: V3, b: V3, sag: number) => (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
export const along = (line: (t: number) => V3, r: number, n: number, sides = 4): Poly => finely('plain', () => tube(many(n + 1, (i) => line(i / n)), many(n + 1, () => r), sides));
/** A lantern of iron and glass that burns, its top at 0. */
export const lantern = (size = 1, l: Level = 0): Prop => (l === 2 ? [part(xf(block(0.5 * size, 0.7 * size, 0.5 * size), { p: [0, -0.5 * size, 0] }), { c: '#ffc46a', glow: 1, surf: 'none' })] : [part(join(xf(block(0.4 * size, 0.08 * size, 0.4 * size, { tx: 0.3, tz: 0.3 }), { p: [0, -0.1 * size, 0] }), xf(block(0.34 * size, 0.05 * size, 0.34 * size), { p: [0, -0.66 * size, 0] }), ...(l ? [] : [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => xf(block(0.035 * size, 0.52 * size, 0.035 * size), { p: [x! * 0.14 * size, -0.4 * size, z! * 0.14 * size] })))), { c: '#3a3330', surf: 'metal' }), part(xf(block(0.22 * size, 0.46 * size, 0.22 * size), { p: [0, -0.4 * size, 0] }), { c: '#ffc46a', glow: 1, surf: 'none' })]);
/** Cheap waves without a picture: between -1 and 1, the same for the same place. */
export const waves = (x: number, y: number, z: number, k = 0): number => (Math.sin(x * 1.3 + k) + Math.sin(z * 1.7 + k * 2.1 + y * 0.6) + Math.sin(y * 1.1 + x * 0.7 + k * 1.3)) / 3;
