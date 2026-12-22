import { bell, glide, perc, GLASS, type Track } from '../dsp.ts';

/** Putting things on. Quiet and close: the hands of somebody who has done it a thousand times. */
const pat = (t: Track, at: number, f: number, amp: number): void => t.tone({ at, dur: 0.09, f: glide(t.vary(f, 0.1), f * 0.55, 0.04), amp: (x) => amp * perc(0.003, 0.05)(x) });

/** Cloth: two strokes of air, no edge anywhere. */
export const wearCloth = (t: Track): void => {
  for (const [at, d, a] of [[0, 0.22, 0.8], [0.17, 0.26, 1]] as const) t.noise({ at, dur: d, amp: (x) => a * bell(d, 0.4, 1.7)(x), f: (x) => t.vary(1, 0.02) * (900 + 1700 * bell(d, 0.45, 1)(x)), q: 0.8 });
  pat(t, 0.33, 150, 0.35);
};
/** Leather: a creak that catches, then a strap pulled tight. */
export const wearLeather = (t: Track): void => {
  for (let i = 0; i < 9; i++) t.noise({ at: 0.018 * i + 0.006 * t.rng(), dur: 0.02, f: t.vary(520 + 40 * i, 0.12), q: 5, amp: (x) => (0.35 + 0.06 * i) * perc(0.001, 0.012)(x) });
  t.noise({ at: 0.2, dur: 0.16, amp: (x) => 0.7 * bell(0.16, 0.3, 2)(x), f: (x) => 700 + 1200 * bell(0.16, 0.4, 1)(x), q: 1.2 });
  pat(t, 0.31, 190, 0.8);
  t.noise({ at: 0.31, dur: 0.05, type: 'hp', f: 1800, amp: (x) => 0.4 * perc(0.0006, 0.018)(x) });
};
/** Mail: a handful of rings running down over each other, and the weight settling. */
export const wearMail = (t: Track): void => {
  for (let i = 0; i < 22; i++) {
    const at = 0.013 * i + 0.012 * t.rng(), f = 2100 + 2300 * t.rng();
    t.modes([{ f, decay: 0.045, amp: 1 }, { f: f * 1.62, decay: 0.03, amp: 0.5 }], { at, amp: 0.34 * bell(0.32, 0.35, 1)(at) + 0.05 });
  }
  t.noise({ dur: 0.3, amp: (x) => 0.35 * bell(0.3, 0.4, 1.6)(x), f: 2600, q: 0.7 });
  pat(t, 0.29, 120, 1);
  t.modes([{ f: 610, decay: 0.09, amp: 1 }, { f: 1130, decay: 0.06, amp: 0.6 }], { at: 0.29, amp: 0.35 });
};
/** Steel leaving its sheath, as far as one needs to see that it is sharp. */
export const wearBlade = (t: Track): void => {
  t.noise({ dur: 0.3, amp: (x) => 0.7 * bell(0.3, 0.62, 1.8)(x), f: (x) => 1500 + 4200 * (x / 0.3), q: 2.6 });
  t.modes([{ f: t.vary(2350, 0.04), decay: 0.32, amp: 1 }, { f: 3790, decay: 0.24, amp: 0.55 }, { f: 5480, decay: 0.16, amp: 0.3 }], { at: 0.24, amp: 0.4 });
};
/** Wood into the palm: staves, bows, clubs. */
export const wearWood = (t: Track): void => {
  t.modes([{ f: t.vary(390, 0.08), decay: 0.07, amp: 1 }, { f: 820, decay: 0.045, amp: 0.6 }, { f: 1490, decay: 0.025, amp: 0.3 }], { at: 0.05, amp: 0.9 });
  t.noise({ dur: 0.1, amp: (x) => 0.35 * bell(0.1, 0.5, 2)(x), f: 1300, q: 0.9 });
  pat(t, 0.055, 170, 0.6);
};
/** A ring or a chain: small, and the only one of them that is pretty. */
export const wearJewel = (t: Track): void => {
  for (const [at, f, a] of [[0, 3150, 0.7], [0.07, 4210, 1]] as const) t.modes(GLASS.slice(0, 2).map((r, i) => ({ f: f * r, decay: 0.26 / (i + 1), amp: 1 / (i + 1) })), { at, amp: a * 0.6 });
};
/** Off again: the same cloth the other way, and something put into a bag. */
export const wearOff = (t: Track): void => {
  t.noise({ dur: 0.2, amp: (x) => 0.8 * bell(0.2, 0.35, 1.8)(x), f: (x) => 1900 - 1100 * (x / 0.2), q: 0.9 });
  pat(t, 0.17, 130, 0.6);
};
