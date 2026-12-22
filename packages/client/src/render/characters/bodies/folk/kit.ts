import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { chain, toGrip, type Body, type CharacterDefinition } from '../../body.ts';
import type { AnimSet } from '../../animator.ts';
import type { PoseSpec } from '../../channels.ts';
import type { Clip } from '../../clip.ts';
import { folkAnims } from '../../clips/folk.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { folk, FOLK_RIG, FRIEND, type FolkLook } from '../npcs.ts';

/** How a person of Briarvale is put together: the townsfolk's frame, one trade, one thing worn out, one colour left. */
export interface Person {
  look: FolkLook;
  /** Bearing at rest; the right hand holds the tool. */
  relax?: PoseSpec;
  gait?: Partial<AnimSet['gait']>;
  /** Little jobs, and how often. */
  fidgets: ((s: RigSpec) => Clip)[]; every?: number;
  rig?: Partial<RigSpec>; bones?: readonly ExtraBone[];
  height?: number; muzzle?: V3;
  dress(b: Body): void;
}
export function person(o: Person): CharacterDefinition {
  const rig: RigSpec = { ...FOLK_RIG, ...o.rig, extras: [...FOLK_RIG.extras!, ...(o.bones ?? [])] }, set = folkAnims(rig, { hdRx: 0.05, spRx: 0.05, ...o.relax }, {}, { stride: 0.92, ...o.gait });
  return {
    ...FRIEND, rig, height: o.height ?? 1.98, muzzle: { bone: 'handR', at: o.muzzle ?? [0, 0, 0.6] },
    anim: { ...set, fidgets: { clips: o.fidgets.map((f) => f(rig)), every: o.every ?? 7 } },
    build(b) { folk(b, o.look); o.dress(b); },
  };
}

/** Long skirt hung from the belt, swinging with the thighs. */
export function gown(b: Body, len: number, w: number, paint: Paint): void {
  const F = b.bone('skirtF'), K = b.bone('skirtB'), h = b.bone('hips');
  b.part('hips', loft([{ y: 0.1, rx: 0.195, rz: 0.165 }, { y: 0.0, rx: 0.225, rz: 0.2 }, { y: -len * 0.45, rx: w * 0.86, rz: w * 0.82 }, { y: -len, rx: w, rz: w * 0.96 }].reverse(), { n: 13, capTop: false }), paint, (_x, y, z) => {
    const t = Math.min(1, Math.max(0, (0.02 - y) / 0.3)), f = Math.min(1, Math.max(0, 0.5 + z * 3.2));
    return [[h, 1 - t], [F, t * f], [K, t * (1 - f)]];
  });
}
/** Apron from the breast down, tied behind. */
export function apron(b: Body, c: string, o: { len?: number; bib?: boolean; w?: number; z?: number } = {}): void {
  const p: Paint = { c, v: 0.09, line: 0.8 }, len = o.len ?? 0.5, w = o.w ?? 0.34, z = o.z ?? 0;
  const sheet: Poly = loft([{ y: -len, rx: w * 0.62, rz: 0.12, z: 0.075 + z }, { y: -len * 0.5, rx: w * 0.6, rz: 0.115, z: 0.06 + z }, { y: 0.04, rx: w * 0.55, rz: 0.115, z: 0.04 + z }], { n: 6, arc: [-1.15, 1.15], thick: 0.018 });
  b.part('skirtF', sheet, p);
  if (o.bib !== false) b.part('chest', loft([{ y: -0.12, rx: 0.225, rz: 0.19, z: 0.012 + z }, { y: 0.06, rx: 0.235, rz: 0.19, z: 0.02 + z * 0.7 }, { y: 0.19, rx: 0.2, rz: 0.165, z: 0.022 }], { n: 6, arc: [-0.72, 0.72], thick: 0.016 }), p);
}
/** Cloth tied over the hair, knot at the nape. */
export function headscarf(b: Body, c: string): void {
  b.part('head', loft([{ y: 0.05, rx: 0.13, rz: 0.1, z: -0.085 }, { y: 0.17, rx: 0.168, rz: 0.15, z: -0.04 }, { y: 0.27, rx: 0.166, rz: 0.172, z: -0.008, tz: 0.12 }, { y: 0.36, rx: 0.1, rz: 0.115, z: -0.02 }, { y: 0.385, rx: 0.04, rz: 0.05, z: -0.02 }], { n: 10 }), { c, v: 0.09, top: 0.16 });
  b.part('head', join(xf(rock(mulberry32(3), 0.036, { detail: 0, cuts: 0 }), { p: [0, 0.05, -0.2] }), tube([[0, 0.05, -0.2], [0.05, -0.03, -0.23], [0.06, -0.12, -0.22]], [0.024, 0.032, 0.006], 4, 0.4), tube([[0, 0.05, -0.2], [-0.04, -0.04, -0.23], [-0.03, -0.14, -0.23]], [0.024, 0.032, 0.006], 4, 0.4)), { c, v: 0.09 });
}
export const bun = (y: number, z: number, r = 0.075): Poly => xf(rock(mulberry32(9), r, { detail: 1, cuts: 0, rough: 0.08, squash: [1, 0.85, 0.9] }), { p: [0, y, z] });
/** Short cloak on the two cape bones. */
export const capeChain = (b: Body, a = 0.42, c = 0.44) => chain([b.bone('cape0'), b.bone('cape1')], [a, c]);
export const wood: Paint = { c: PAL.woodDark, v: 0.1 }, iron: Paint = { c: PAL.steelDark, v: 0.08, top: 0.24 }, brass: Paint = { c: PAL.brass, v: 0.06, top: 0.24 }, hide: Paint = { c: PAL.leather, v: 0.08 }, hideDark: Paint = { c: PAL.leatherDark, v: 0.08 };
/** Plain shaft in the right hand from heel to head. */
export const shaft = (b: Body, from: number, to: number, r = 0.022, paint: Paint = wood): void => b.part('handR', toGrip(tube([[0, from, 0], [0.008, (from * 2 + to) / 3, 0], [-0.008, (from + to * 2) / 3, 0], [0, to, 0]], [r, r * 1.1, r * 1.1, r], 5)), paint);
/** Lantern hanging on the `lamp` bone; light colour decides whose it is. */
export function lantern(b: Body, light: string, p: V3 = [0, 0, 0], k = 1): void {
  const at = { p, s: k };
  b.part('lamp', xf(join(tube([[-0.05, -0.07, 0], [0, 0, 0], [0.05, -0.07, 0]], [0.008, 0.01, 0.008], 4), loft([{ y: -0.13, r: 0.08 }, { y: -0.06, r: 0.022 }], { n: 6 }), loft([{ y: -0.32, r: 0.072 }, { y: -0.28, r: 0.076 }], { n: 6 }), ...[0, 1, 2, 3].map((i) => xf(block(0.012, 0.17, 0.012), { p: [Math.sin(i * 1.571 + 0.78) * 0.066, -0.2, Math.cos(i * 1.571 + 0.78) * 0.066] }))), at), { c: '#4b4348', v: 0.08, top: 0.24 });
  b.part('lamp', xf(rock(mulberry32(2), 0.05, { detail: 0, cuts: 0, squash: [0.9, 1.3, 0.9] }), { p: [p[0], p[1] - 0.2 * k, p[2]], s: k }), { c: light, glow: 1, line: 0, v: 0 });
}
export { block, join, loft, rock, tube, xf, PAL, toGrip, mulberry32 };
export type { Body, Paint, Poly, V3 };
