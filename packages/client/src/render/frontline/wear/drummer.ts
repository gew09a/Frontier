import { clip, type Key } from '../../characters/clip.ts';
import { fitFor, fitKeys } from '../../characters/fit.ts';
import { withPosture } from '../../characters/clips/folk.ts';
import { stillAnims } from '../../characters/clips/folk.ts';
import type { AnimSet } from '../../characters/animator.ts';
import type { CharacterDefinition } from '../../characters/body.ts';
import { personRig } from '../../characters/bodies/peoples/kit.ts';
import { toGrip, type Body } from '../../characters/body.ts';
import { join, loft, tube, xf } from '../../materials/geo/index.ts';
import { warDrum } from '../wargateKit.ts';
import { huesOf } from './hues.ts';
import * as W from './pieces.ts';

/** A war drum of a gate and whoever beats it, as one body: the drum stands where the body stands, and he behind it, with a club in each hand. */
const RIG = personRig(), BEHIND = 1.62, H = huesOf('shore');
/** One bar, as long as the smoke in the gate jumps (wargates.ts): a great blow, two small ones. */
const BAR_MS = 1200;
const up = { R: { rx: -0.42, ry: 0.56, rz: 0.12, rh: -0.1, rp: -1.7, rr: 0, re: 0.75 }, L: { lx: 0.42, ly: 0.56, lz: 0.12, lh: 0.1, lp: -1.7, lr: 0, le: 0.75 } }, on = { R: { rx: -0.22, ry: 0.24, rz: 0.5, rh: 0.05, rp: -0.35, rr: 0, re: 0.4 }, L: { lx: 0.22, ly: 0.24, lz: 0.5, lh: -0.05, lp: -0.35, lr: 0, le: 0.4 } }, back = { R: { rx: -0.32, ry: 0.36, rz: 0.36, rh: 0, rp: -0.9, rr: 0, re: 0.5 }, L: { lx: 0.32, ly: 0.36, lz: 0.36, lh: 0, lp: -0.9, lr: 0, le: 0.5 } };
const BAR: readonly Key[] = [
  { t: 0, ...back.R, ...back.L, spRx: 0.04, chRy: 0, hdRx: 0.02, hipY: -0.02 },
  { t: 0.16, e: 'out', ...up.R, ...up.L, spRx: -0.12, chRy: 0, hdRx: -0.14, hipY: 0 }, { t: 0.27, e: 'in3', ...on.R, ...on.L, spRx: 0.24, chRy: 0, hdRx: 0.2, hipY: -0.09 },
  { t: 0.42, e: 'out', ...up.R, ...back.L, spRx: 0.06, chRy: -0.2, hdRx: 0.04, hipY: -0.03 }, { t: 0.52, e: 'in3', ...on.R, ...back.L, spRx: 0.16, chRy: 0.14, hdRx: 0.12, hipY: -0.05 },
  { t: 0.66, e: 'out', ...back.R, ...up.L, spRx: 0.06, chRy: 0.2, hdRx: 0.04, hipY: -0.03 }, { t: 0.77, e: 'in3', ...back.R, ...on.L, spRx: 0.16, chRy: -0.14, hdRx: 0.12, hipY: -0.05 },
  { t: 1, ...back.R, ...back.L, spRx: 0.04, chRy: 0, hdRx: 0.02, hipY: -0.02 },
];
function anims(): AnimSet {
  const base = withPosture(RIG, stillAnims(RIG, 700), { ...back.R, ...back.L, spRx: 0.04, hipY: -0.02 }), stand = (p: Float32Array): Float32Array => { const q = p.slice(); q[2] = -BEHIND; return q; };
  return { ...base, relax: stand(base.relax), ready: stand(base.ready), fidgets: { clips: [clip(BAR_MS, fitKeys(fitFor(RIG), BAR), { out: 1 })], every: 0.001 } };
}
const beater = (b: Body, bone: 'handR' | 'handL'): void => { const at = (p: Parameters<typeof toGrip>[0]): ReturnType<typeof toGrip> => toGrip(p); b.part(bone, at(tube([[0, -0.16, 0], [0.01, 0.2, 0], [0, 0.56, 0]], [0.024, 0.026, 0.022], 6)), W.WOOD); b.part(bone, at(join(xf(loft([{ y: 0, r: 0.05 }, { y: 0.09, r: 0.1 }, { y: 0.2, r: 0.1 }, { y: 0.28, r: 0.04 }], { n: 8 }), { p: [0, 0.48, 0] }))), W.lightOf(H)); };
export const drummer: CharacterDefinition = {
  rig: RIG, anim: anims(), rim: '#ffd9a8', rimStrength: 0.7, muzzle: { bone: 'root', at: [0, 1.7, BEHIND + 0.9] }, glows: [], height: 3.3, radius: 1.4,
  build(b) {
    for (const { poly, paint: { sway: _sway, ...paint } } of warDrum()) b.part('root', xf(poly, { p: [0, 0, BEHIND] }), paint);
    W.person(b, H, { tunic: H.hide, legs: H.dark, long: 0.24, paint: 2 }); W.armPaint(b, H); W.wraps(b, H.fur, 2); W.mane(b, H.hair, 0.36); W.teeth(b, H, 8, 1.1); W.strips(b, W.hideOf(H), { n: 6, len: 0.32 });
    beater(b, 'handR'); beater(b, 'handL');
  },
};
