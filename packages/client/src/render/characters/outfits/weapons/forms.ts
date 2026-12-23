import { blade, isBladeEdge, type BladeStation } from '../../../materials/geo/index.ts';
import { toGrip } from '../../body.ts';
import { block, dome, fin, join, loft, tube, xf, type Facet, type Paint, type Poly, type V3 } from '../kit.ts';
import { glyphs } from '../cloth/forms.ts';
import { cloth_, hide_, mix, plate_, rune_, trim_, type Palette } from '../palettes.ts';
import type { Tailor } from '../types.ts';

/**
 * Weapons, by the part. Drawn standing up: the hand holds them at the origin, the point is up the
 * y axis, the flat of a blade faces ±z and the edge that strikes is on the -x side. `right`/`left`
 * put them into a fist.
 */
export const right = (b: Tailor, p: Poly, paint: Paint): void => b.part('handR', toGrip(p), paint);
export const left = (b: Tailor, p: Poly, paint: Paint): void => b.part('handL', toGrip(p), paint);
export type Put = typeof right;

/** Bright edges on a darker flat. */
export const edged = (p: Palette, o: { flat?: string; edge?: string } = {}): Paint => { const flat = o.flat ?? p.metal, edge = o.edge ?? mix(p.metal, '#f4eee0', 0.5); return { c: (f: Facet) => (isBladeEdge(f.g) ? edge : flat), v: 0.035, top: 0.06 }; };
/** Stations of an ordinary blade: from `y0`, `len` long, half as wide as `w`, `tip` of it running out to the point. */
export const straight = (y0: number, len: number, w: number, o: { tip?: number; belly?: number; t?: number; waist?: number } = {}): BladeStation[] => {
  const t = o.t ?? 0.02, tip = o.tip ?? 0.16, wa = o.waist ?? 1, be = o.belly ?? 1;
  return [{ y: y0, l: w, r: w, t: t * 1.1 }, { y: y0 + len * 0.42, l: w * wa, r: w * wa, t }, { y: y0 + len * (1 - tip), l: w * be, r: w * be, t: t * 0.9 }, { y: y0 + len * (1 - tip * 0.35), l: w * be * 0.56, r: w * be * 0.56, t: t * 0.6 }, { y: y0 + len, l: 0.003, r: 0.003, t: 0.002 }];
};
export { blade };
/** Something let into both flats of a blade: a fuller, a line of runes. */
export const inlay = (y0: number, len: number, w: number, z: number, tx = 0.6): Poly => join(xf(block(w, len, 0.006, { y0, tx }), { p: [0, 0, z] }), xf(block(w, len, 0.006, { y0, tx }), { p: [0, 0, -z] }));
export const letters = (y0: number, y1: number, n: number, z: number, k = 1): Poly => join(...Array.from({ length: n }, (_, i) => { const y = y0 + ((y1 - y0) * i) / Math.max(1, n - 1), g = glyphs(1, () => ({ p: [0, 0, 0], r: [0, 0, 0] }), k, i); return join(xf(g, { p: [0, y, z] }), xf(g, { p: [0, y, -z], r: [0, Math.PI, 0] })); }));

/** Grip with its wrapping. */
export function grip(b: Tailor, put: Put, y0: number, y1: number, r: number, paint: Paint, wrap?: Paint): void {
  put(b, loft([{ y: y0, r: r * 0.92 }, { y: (y0 + y1) / 2, r: r * 1.06 }, { y: y1, r }], { n: 6 }), paint);
  if (!wrap) return;
  const n = Math.max(3, Math.round((y1 - y0) / 0.05));
  b.fine(() => put(b, join(...Array.from({ length: n }, (_, i) => { const y = y0 + ((i + 0.5) / n) * (y1 - y0); return loft([{ y: y - 0.006, r: r * 1.14, tx: 0.35 }, { y: y + 0.006, r: r * 1.14, tx: 0.35 }], { n: 6 }); })), wrap));
}
export const pommel = (y: number, r: number): Poly => loft([{ y: y - r, r: r * 0.55 }, { y: y - r * 0.45, r }, { y: y + r * 0.4, r: r * 0.9 }, { y: y + r * 0.9, r: r * 0.5 }], { n: 7 });
/** Cross guard; `sweep` bends the arms toward the blade, `drop` toward the hand. */
export const guard = (w: number, h: number, d: number, o: { y?: number; sweep?: number; tip?: number } = {}): Poly => { const y = o.y ?? 0.085, s = o.sweep ?? 0; return join(block(h * 1.5, h * 1.5, d * 1.15, { bev: h * 0.3, y0: y - h * 0.75 }), ...[-1, 1].map((k) => tube([[0, y, 0], [k * w * 0.5, y + s * 0.35, 0], [k * w, y + s, 0]], [h * 0.62, h * 0.55, h * (o.tip ?? 0.7)], 5, d / h))); };
export const shaft = (y0: number, y1: number, r: number, o: { bow?: number; n?: number } = {}): Poly => { const k = o.bow ?? 0.006, L = y1 - y0; return tube([[0, y0, 0], [k, y0 + L * 0.3, k * 0.5], [-k, y0 + L * 0.66, 0], [0, y1, 0]], [r * 0.9, r * 1.06, r, r * 0.95], o.n ?? 6); };
export const ring = (y: number, r: number, h: number, n = 7): Poly => loft([{ y: y - h / 2, r }, { y: y + h / 2, r }], { n });

type P2 = readonly [number, number];
/** Flat thing between two lines, thick at the first and thin at the second: axe blades, flanges, wings. */
export const strip = (inner: readonly P2[], outer: readonly P2[], t0: number, t1: number): Poly => xf(fin(inner.map(([x, y]): V3 => [0, y, x]), outer.map(([x, y]): V3 => [0, y, x]), t0, t1), { r: [0, Math.PI / 2, 0] });
export const mirrored = (l: readonly P2[]): P2[] => l.map(([x, y]) => [-x, y] as const);
/** Flat plate with a bevel all round, both sides alike. */
export const slab = (outline: readonly P2[], t: number, s = 0.8): Poly => join(dome(outline, [{ s: 1, z: 0 }, { s, z: t }], 0), xf(dome(outline, [{ s: 1, z: 0 }, { s, z: t }], 0), { r: [0, Math.PI, 0], s: [1, 1, 1] }));
/** The burning rim of an axe: a thin wire along its edge. */
export const wire = (l: readonly P2[], r: number): Poly => tube(l.map(([x, y]): V3 => [x, y, 0]), l.map((_, i) => (i === 0 || i === l.length - 1 ? r * 0.4 : r)), 4);

export const oak = (p: Palette, k = 0.35): string => mix(mix('#7a5233', p.main, k), '#33231a', 0.12);
export const wood_ = (p: Palette, k?: number): Paint => ({ c: oak(p, k), v: 0.09 });
export const iron_ = (p: Palette): Paint => plate_(p.metalDark);
export const steel_ = (p: Palette): Paint => plate_(p.metal);
export const gold_ = (p: Palette): Paint => trim_(p.trim);
export const wrap_ = (p: Palette): Paint => hide_(p.hideDark);
export const cord_ = (p: Palette): Paint => cloth_(mix(p.hide, '#c2ab7e', 0.55), { v: 0.12 });
export const light_ = (p: Palette, glow = 1): Paint => rune_(p, glow);
/** For the makes above `ornate`: there is a light in them whether or not their colours have one. */
export const blaze_ = (p: Palette, glow = 1): Paint => ({ c: p.gem, glow, v: 0.04, line: 0, top: 0 });
