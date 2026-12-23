import { boot, fist } from '../../parts.ts';
import { block, bellyForm, chestForm, cuff, fur, hipsForm, join, limbForm, loft, tube, xf, type Paint, type Poly, type V3 } from '../kit.ts';
import { cloth_, hide_, type Palette } from '../palettes.ts';
import type { Tailor } from '../types.ts';

/** Leather, by the part. Drawn for the lean frame. */

/** Jerkin: belly and chest in one stuff. */
export function jerkin(b: Tailor, g: number, belly: Paint, chest: Paint, o: { n?: number; sq?: number; wide?: number; top?: number } = {}): void { b.part('spine', bellyForm(b.home, g, { n: o.n }), belly); b.part('chest', chestForm(b.home, g, { n: o.n ?? 11, sq: o.sq, wide: o.wide, top: o.top ?? 0.96 }), chest); }
export function arms(b: Tailor, upper: Paint, lower: Paint | null, g = 0.004): void { const f = b.home; b.both('arm', limbForm(f.rig.upperArm, f.arm + g, f.arm * 0.86 + g), upper); if (lower) b.both('fore', limbForm(f.rig.foreArm, f.fore + g, f.fore * 0.86 + g), lower); }
export function trousers(b: Tailor, thigh: Paint, shin: Paint, g = 0.004): void { const f = b.home; b.part('hips', hipsForm(f, g + 0.006), thigh); b.both('leg', limbForm(f.rig.thigh, f.thigh + g, f.thigh * 0.74 + g), thigh); b.both('shin', limbForm(f.rig.shin, f.shin + g, f.shin * 0.8 + g), shin); }
/** Tall boot: shaft up to `top` (0 is the knee), folded over if `fold`. */
export function tall(b: Tailor, o: { leg: Paint; sole: Paint; foot?: Paint; toe?: Paint; cuff?: Paint; top?: number; fold?: Paint; wide?: number; toeUp?: number }): void {
  const { w, len, ankle } = b.home.foot, r = b.home.shin, L = b.home.rig.shin, t = o.top ?? -0.04, k = o.wide ?? 1;
  b.sides((_s, n) => boot(b, n, { ankle, w, len, upper: o.foot ?? o.leg, sole: o.sole, ...(o.toe ? { toe: o.toe } : {}), ...(o.cuff ? { cuff: o.cuff } : {}), toeUp: o.toeUp ?? 0.04 }));
  b.both('shin', cuff([{ y: -L * 0.93, r: r * 0.94 * k }, { y: -L * 0.55, r: r * 1.1 * k }, { y: t, r: r * 1.2 * k, tz: 0.12 }], { n: 8 }), o.leg);
  if (o.fold) b.both('shin', cuff([{ y: t - 0.075, r: r * 1.36 * k, tz: 0.12 }, { y: t + 0.006, r: r * 1.27 * k, tz: 0.12 }], { n: 8 }), o.fold);
}
export const bracer = (b: Tailor, g: number, o: { from?: number; to?: number; flare?: number; n?: number } = {}): Poly => { const r = b.home.fore, a = o.from ?? -0.25, c = o.to ?? -0.03; return cuff([{ y: a, r: r * 0.94 + g }, { y: a + (c - a) * 0.55, r: r * 1.12 + g }, { y: c, r: r * 1.24 + g + (o.flare ?? 0.008) }], { n: o.n ?? 7 }); };
export const gloves = (b: Tailor, skin: Paint, back: Paint, k = 1): void => b.sides((s, n) => fist(b, s, n, b.home.fist * k, skin, back));
/** Crossed lacing up the front of a limb or a chest: `at(y)` gives the surface. */
export const lacing = (y0: number, y1: number, n: number, w: number, at: (y: number) => number, r = 0.007): Poly => join(...Array.from({ length: n }, (_, i) => { const a = y0 + ((y1 - y0) * i) / n, c = y0 + ((y1 - y0) * (i + 1)) / n; return join(tube([[-w, a, at(a)], [w, c, at(c)]], [r, r], 3), tube([[w, a, at(a) + 0.003], [-w, c, at(c) + 0.003]], [r, r], 3)); }));
/** Straps with a buckle round a limb. */
export const strap = (y: number, r: number, h = 0.026, tilt = 0): Poly => cuff([{ y: y - h / 2, r, tx: tilt }, { y: y + h / 2, r: r * 1.02, tx: tilt }], { n: 7 });
/** Fur along the edge of something round, hanging down. */
export const pelt = (pts: readonly V3[], len: number, r: number, o: { lie?: number; seed?: number; cx?: number; cz?: number; up?: boolean } = {}): Poly => fur(pts, { len, r, seed: o.seed, out: (_i, p) => { const a = Math.atan2(p[0] - (o.cx ?? 0), p[2] - (o.cz ?? 0)); return [Math.PI * (o.up ? 0 : 1) - (o.lie ?? 0.5), a, 0]; } });
export const pouch = (w: number, h: number, d: number): { bag: Poly; flap: Poly } => ({ bag: block(w, h, d, { bev: d * 0.3, tx: 0.86 }), flap: xf(block(w * 0.94, h * 0.45, d * 1.16, { bev: 0.008 }), { p: [0, h * 0.32, 0.002] }) });
export const skin_ = (p: Palette, dark = false): Paint => hide_(dark ? p.dark : p.main, { v: 0.075 });
export const strapping = (p: Palette): Paint => hide_(p.hideDark);
export { cloth_, hide_ };
