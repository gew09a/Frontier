import { bell, glide, perc, plate, type Track } from '../dsp.ts';

/** Number Nine: a small, very exact bell, a winch, a pipe that knocks, and one yellow bird. */

/** The banksman's bell, so many times. One hears how many, or one is thrown. */
const strikes = (n: number) => (t: Track): void => {
  for (let i = 0; i < n; i++) {
    const at = 0.02 + i * 0.36;
    t.modes(plate(t, 740, 1.5 + n * 0.5, [1, 2.01, 2.76, 5.4, 8.9], 0.45), { at, amp: 0.9, attack: 0.001 });
    t.noise({ at, dur: 0.05, f: 4200, q: 1.4, amp: (x) => 0.4 * perc(0.0004, 0.02)(x) });
  }
};
export const bellOne = strikes(1), bellTwo = strikes(2), bellThree = strikes(3);

/** A cage on its way: the drum, the rope over the wheel, and the guides, which have been greased. It begins and ends gently. */
export const winding = (t: Track): void => {
  const d = 8.8, sway = (x: number): number => Math.min(1, x / 1.3) * Math.min(1, (d - x) / 1.5);
  t.noise({ dur: d, type: 'lp', f: (x) => 180 + 240 * sway(x), amp: (x) => 0.9 * sway(x) });
  t.tone({ dur: d, f: (x) => 46 + 18 * sway(x), amp: (x) => 0.5 * sway(x) * (0.7 + 0.3 * Math.sin(x * 21)), shape: 2 });
  for (let x = 0.3, i = 0; x < d - 0.5; x += 0.62 - 0.36 * sway(x), i++) { const f = 300 + 60 * (i % 3); t.modes([{ f, decay: 0.07, amp: 1 }, { f: f * 2.7, decay: 0.04, amp: 0.5 }], { at: x, amp: 0.16 + 0.1 * t.rng() }); }
  t.scatter(5, 0.6, d - 1.4, (at) => t.noise({ at, dur: 0.5, f: glide(620, 760, 0.4), q: 14, amp: (x) => 0.12 * bell(0.5, 0.4, 1)(x) }));
  t.modes([{ f: 104, decay: 0.4, amp: 1 }, { f: 236, decay: 0.26, amp: 0.6 }], { at: d - 0.55, amp: 0.7 });
};

/** Three, and three. Always the same gap. */
export const pipeKnock = (t: Track): void => {
  for (const at of [0, 0.42, 0.84, 1.9, 2.32, 2.74]) { t.modes([{ f: 212, decay: 0.32, amp: 1 }, { f: 508, decay: 0.2, amp: 0.6 }, { f: 1240, decay: 0.08, amp: 0.3 }], { at, amp: 0.55 }); t.noise({ at, dur: 0.04, f: 900, q: 1, amp: (x) => 0.3 * perc(0.0006, 0.02)(x) }); }
  t.filter('lp', 1500);
};

/** The one note: long, clear, and a little too large for the bird it was made for. */
export const canaryNote = (t: Track): void => {
  const d = 4.2, f = 1174.7;
  t.tone({ dur: d, f: (x) => f * (1 + 0.006 * Math.sin(x * 34) * Math.min(1, x)) * (x < 0.12 ? 0.9 + x * 0.83 : 1), amp: (x) => 0.7 * Math.min(1, x / 0.09) * bell(d, 0.3, 0.6)(x) });
  t.tone({ dur: d, f: (x) => f * 2 * (1 + 0.006 * Math.sin(x * 34)), amp: (x) => 0.16 * bell(d, 0.25, 0.8)(x) });
  t.noise({ dur: d, f, q: 20, amp: (x) => 0.16 * bell(d, 0.3, 0.8)(x) });
  for (const at of [3.3, 3.48, 3.64]) t.tone({ at, dur: 0.12, f: glide(f * 1.3, f * 1.7, 0.08), amp: (x) => 0.4 * bell(0.12, 0.4, 1)(x) });
};
/** Every lamp there is. */
export const highC = (t: Track): void => {
  const d = 1.4;
  t.tone({ dur: d, f: (x) => 2093 * (1 + 0.01 * Math.sin(x * 60)), amp: (x) => 0.5 * bell(d, 0.2, 0.7)(x) });
  t.scatter(26, 0.05, 0.8, (at) => { const f = 2600 + 3800 * t.rng(); t.modes([{ f, decay: 0.09, amp: 1 }, { f: f * 1.47, decay: 0.05, amp: 0.5 }], { at, amp: 0.2 }); });
};
/** What comes over the top. */
export const galeWall = (t: Track): void => {
  const d = 4.6;
  t.noise({ dur: d, f: (x) => 260 + 520 * bell(d, 0.45, 1.2)(x), q: 0.9, amp: (x) => bell(d, 0.45, 1.3)(x) });
  t.noise({ dur: d, f: (x) => 980 + 420 * Math.sin(x * 2.4), q: 9, amp: (x) => 0.32 * bell(d, 0.5, 1.6)(x) });
  t.noise({ dur: d, type: 'hp', f: 3400, amp: (x) => 0.14 * bell(d, 0.5, 2)(x) });
};
/** Props that give way, one after the other, and then the roof. */
export const roofFall = (t: Track): void => {
  for (const at of [0, 0.09, 0.2]) t.noise({ at, dur: 0.07, f: 1700, q: 1.2, amp: (x) => perc(0.0005, 0.03)(x) });
  t.noise({ at: 0.16, dur: 1.5, type: 'lp', f: glide(900, 160, 0.9), amp: (x) => 1.1 * perc(0.02, 0.7)(x) });
  t.scatter(16, 0.18, 1.1, (at) => t.modes([{ f: t.vary(170, 0.5), decay: 0.09, amp: 1 }, { f: t.vary(420, 0.4), decay: 0.05, amp: 0.5 }], { at, amp: 0.4 }));
  t.tone({ at: 0.18, dur: 0.8, f: glide(70, 34, 0.4), amp: (x) => 0.9 * perc(0.004, 0.5)(x) });
};
