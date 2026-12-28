import type { SoundDef } from './bank.ts';
import * as R from './recipes/abbey.ts';

/**
 * What is only heard in the Drowned Abbey. In a file of its own and not beside where it is played (abbeyValley.ts): the helper that makes the sounds
 * reads this one, and with the other it would carry the whole world along.
 */
const bed = (make: SoundDef['make'], len: number, peak: number, loop: number): SoundDef => ({ make, len, peak, prio: 2, takes: 1, loop, bus: 'ambience', late: true });
const call = (make: SoundDef['make'], len: number, peak: number, reach: number, takes = 2): SoundDef => ({ make, len, peak, prio: 1, takes, reach, bus: 'ambience', late: true });
export const ABBEY_BANK = {
  river_over: bed(R.riverOver, 13, -24, 1.4), fall_near: bed(R.fallNear, 9, -22, 1), fall_far: bed(R.fallFar, 11, -25, 1.4), choir_near: bed(R.choirNear, R.CHANT_S, -27.5, 0.4), choir_far: bed(R.choirFar, R.CHANT_S, -27, 0.4), wet_wind: bed(R.wetWind, 12, -27, 1.5),
  murmur: bed(R.murmur, 14, -31, 1.2), press_run: bed(R.pressRun, 10, -23, 0.8),
  bell_under: { ...call(R.bellUnder, 7, -13, 60, 1), prio: 5 }, rope_run: { ...call(R.ropeRun, 3.9, -24, 60, 1), prio: 3 }, keel: call(R.keel, 7.2, -20, 34, 2), snip: call(R.snip, 0.16, -25, 22, 4), knock: call(R.knock, 1.3, -20, 26, 2), shutter: call(R.shutter, 1.2, -24, 24, 2), shop_bell: call(R.shopBell, 1.1, -30, 24, 1),
  page_stir: call(R.pageStir, 1.3, -27, 16, 3), slide_under: { ...call(R.slideUnder, 3.6, -17, 22, 1), prio: 4 },
  choir_line: { ...call(R.choirLine, R.LAST_S, -21, 60, 1), prio: 5 }, choir_whole: { ...call(R.choirWhole, R.WHOLE_S, -19, 60, 1), prio: 5 }, plate_drop: call(R.plateDrop, 0.8, -19, 34, 3), swallow: call(R.swallow, 0.75, -31, 40, 3),
  step_wood: { make: R.stepWood, len: 0.16, peak: -23, prio: 0, takes: 6, reach: 7 },
} as const satisfies Record<string, SoundDef>;
