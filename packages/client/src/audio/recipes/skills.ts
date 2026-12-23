import { BELL, bell, GLASS, glide, perc, plate, SHIELD, swell, type Track } from '../dsp.ts';

/** What the later abilities add to the families in melee, magic and bow: throats of heroes, wards, traps, weather in a bottle, dogs. */

const O = [[520, 5, 1], [900, 6, 0.65], [2450, 7, 0.28]] as const;
const crackle = (t: Track, n: number, from: number, to: number, amp: number): void =>
  t.scatter(n, from, to, (at) => t.noise({ at, dur: 0.012, f: t.vary(2400, 0.6), q: 1.6, amp: (x) => amp * (0.3 + 0.7 * t.rng()) * perc(0.0003, 0.007)(x) }));
/** Small hard things falling. */
const bits = (t: Track, n: number, from: number, to: number, f: number, amp: number, ratios: readonly number[] = GLASS): void =>
  t.scatter(n, from, to, (at) => t.modes(plate(t, t.vary(f, 0.4), t.vary(0.09, 0.4), ratios.slice(0, 3), 0.6), { at, amp: amp * (0.4 + 0.6 * t.rng()) }));

/** Rouse, Red Work, Blood Up: two throats, short, meant for friends. */
export const warCry = (t: Track): void => {
  const d = 0.72;
  t.voice({ dur: d, f: (x) => 156 * (1 + 0.3 * bell(d, 0.22, 1)(x)), amp: bell(d, 0.14, 0.7), formants: [[700, 5, 1], [1150, 6, 0.7], [2600, 7, 0.32]], rough: 0.55, breath: 0.12 });
  t.voice({ at: 0.03, dur: d - 0.05, f: (x) => 104 * (1 + 0.24 * bell(d, 0.3, 1)(x)), amp: (x) => 0.7 * bell(d, 0.25, 0.8)(x), formants: O, rough: 0.7 });
  t.tone({ dur: 0.35, f: glide(130, 50, 0.14), amp: (x) => 0.8 * perc(0.004, 0.22)(x) });
  t.drive(2);
};
/** Teeth, breath through the nose, leather pulled tight. */
export const brace = (t: Track): void => {
  t.noise({ dur: 0.2, f: glide(900, 2600, 0.18), q: 1.4, amp: (x) => 0.5 * bell(0.2, 0.7, 1.6)(x) });
  t.modes(plate(t, t.vary(620, 0.05), 0.4, SHIELD.slice(0, 7), 0.6), { at: 0.12, amp: 0.5 });
  t.tone({ at: 0.12, dur: 0.22, f: glide(170, 78, 0.08), amp: (x) => 0.8 * perc(0.002, 0.14)(x) });
  t.drive(1.4);
};
/** Something very old standing up. */
export const stoneRise = (t: Track): void => {
  const d = 1.1;
  t.noise({ dur: d, type: 'lp', f: (x) => 180 + 420 * bell(d, 0.4, 1)(x), q: 0.8, amp: (x) => 1.5 * bell(d, 0.35, 1.2)(x) * (0.8 + 0.2 * Math.sin(x * 60)) });
  t.tone({ at: 0.42, dur: 0.6, f: glide(82, 34, 0.2), amp: (x) => 1.1 * perc(0.004, 0.42)(x) });
  t.scatter(26, 0.1, 0.9, (at) => t.noise({ at, dur: 0.05, f: t.vary(700, 0.6), q: 2, amp: (x) => 0.5 * perc(0.001, 0.03)(x) }));
  t.modes(plate(t, 240, 0.5, SHIELD.slice(0, 5), 0.45), { at: 0.42, amp: 0.4 });
  t.drive(2);
};
/** The storm: air cut to ribbons. One turn; it plays again with every beat. */
export const whirl = (t: Track): void => {
  const d = t.vary(0.46, 0.05), f = t.vary(1, 0.08);
  t.noise({ dur: d, f: (x) => f * (320 + 1500 * bell(d, 0.45, 1)(x)), q: 1.4, amp: bell(d, 0.45, 1.6) });
  t.noise({ dur: d, f: (x) => f * (1700 + 2100 * bell(d, 0.5, 1)(x)), q: 1.6, amp: (x) => 0.4 * bell(d, 0.5, 2.4)(x) });
  t.modes(plate(t, 1450, 0.16, SHIELD.slice(0, 4), 0.5), { at: d * 0.45, amp: 0.1 });
};
/** A cut that keeps going. */
export const ripOpen = (t: Track): void => {
  t.noise({ dur: 0.02, type: 'hp', f: 1400, amp: (x) => 0.8 * perc(0.0004, 0.014)(x) });
  t.noise({ dur: 0.42, f: (x) => 900 + 1300 * bell(0.42, 0.3, 1)(x), q: 1.1, amp: (x) => 1.1 * bell(0.42, 0.16, 1.1)(x) * (0.6 + 0.4 * Math.sin(x * 190)) });
  t.tone({ dur: 0.4, f: glide(150, 42, 0.14), amp: (x) => 1.0 * perc(0.002, 0.26)(x) });
  t.noise({ at: 0.05, dur: 0.5, type: 'lp', f: glide(1800, 300, 0.3), amp: (x) => 0.9 * perc(0.004, 0.34)(x) });
  t.drive(1.9);
};

/** Glass, rung with a wet finger, then standing. */
export const wardUp = (t: Track): void => {
  const f = t.vary(880, 0.02);
  t.tone({ dur: 0.7, f: (x) => f * (1 + 0.004 * Math.sin(x * 38)), amp: (x) => 0.4 * bell(0.7, 0.35, 0.9)(x) });
  t.tone({ at: 0.05, dur: 0.7, f: f * 1.5, amp: (x) => 0.26 * bell(0.7, 0.4, 0.9)(x) });
  t.modes(plate(t, f * 2, 0.7, GLASS, 0.6), { at: 0.1, amp: 0.24 });
  t.noise({ dur: 0.3, f: glide(1500, 4200, 0.25), q: 2, amp: (x) => 0.2 * bell(0.3, 0.6, 1.5)(x) });
};
export const wardBreak = (t: Track): void => {
  t.noise({ dur: 0.03, type: 'hp', f: 2200, amp: (x) => 1.0 * perc(0.0004, 0.018)(x) });
  t.modes(plate(t, t.vary(1500, 0.08), 0.3, GLASS, 0.75), { amp: 0.6 });
  bits(t, 16, 0.02, 0.5, 2600, 0.3);
  t.tone({ dur: 0.2, f: glide(300, 110, 0.08), amp: (x) => 0.4 * perc(0.001, 0.12)(x) });
};
/** A finger on the lips, and the word goes back in. */
export const hush = (t: Track): void => {
  t.noise({ dur: 0.22, f: glide(5200, 1500, 0.2), q: 1.3, amp: (x) => 0.7 * bell(0.22, 0.25, 1.4)(x) });
  t.tone({ at: 0.02, dur: 0.2, f: glide(900, 190, 0.14), amp: (x) => 0.55 * perc(0.004, 0.14)(x), fm: { ratio: 1.41, depth: 0.4 } });
  t.tone({ at: 0.15, dur: 0.16, f: glide(120, 62, 0.06), amp: (x) => 0.7 * perc(0.002, 0.1)(x) });
};
/** Three notes going down, and nobody finishes the fourth. */
export const lullaby = (t: Track): void => {
  for (const [i, f] of [784, 659, 587].entries()) {
    t.tone({ at: i * 0.2, dur: 0.7, f: f * (1 + 0.002 * i), amp: (x) => 0.36 * perc(0.02, 0.55)(x) });
    t.modes(plate(t, f * 2, 0.6, BELL.slice(1, 4), 0.4), { at: i * 0.2, amp: 0.1 });
  }
  t.noise({ dur: 1.1, f: 900, q: 0.8, amp: (x) => 0.05 * bell(1.1, 0.4, 1)(x) });
};
/** Head clear, room quiet. */
export const clearMind = (t: Track): void => {
  t.tone({ dur: 1.0, f: 294, amp: (x) => 0.35 * bell(1.0, 0.3, 0.8)(x) });
  t.tone({ dur: 1.0, f: 441, amp: (x) => 0.28 * bell(1.0, 0.4, 0.8)(x) });
  t.modes(plate(t, 1176, 1.0, BELL.slice(1), 0.45), { at: 0.12, amp: 0.2 });
};
/** A whole lungful of fire. */
export const flameBreath = (t: Track): void => {
  const d = 0.8;
  t.noise({ dur: d, f: (x) => 240 + 1900 * bell(d, 0.2, 1.1)(x), q: 0.7, amp: (x) => 1.6 * bell(d, 0.18, 1.3)(x) });
  t.noise({ dur: d, type: 'lp', f: glide(2600, 300, 0.6), amp: (x) => 1.2 * bell(d, 0.22, 1.2)(x) });
  t.tone({ dur: 0.5, f: glide(140, 44, 0.24), amp: (x) => 0.9 * perc(0.01, 0.34)(x) });
  crackle(t, 34, 0.08, 0.76, 0.6);
  t.drive(1.9);
};
/** Coals stirred: a hiss, a glow. */
export const stoke = (t: Track): void => {
  t.noise({ dur: 0.18, f: glide(3200, 900, 0.16), q: 1, amp: (x) => 0.5 * perc(0.004, 0.12)(x) });
  t.noise({ at: 0.12, dur: 0.6, f: (x) => 320 + 900 * bell(0.6, 0.35, 1)(x), q: 0.8, amp: (x) => 1.1 * bell(0.6, 0.35, 1.2)(x) });
  crackle(t, 24, 0.1, 0.7, 0.7);
  t.tone({ at: 0.12, dur: 0.5, f: glide(90, 140, 0.4), amp: (x) => 0.6 * bell(0.5, 0.4, 1)(x) });
  t.drive(1.4);
};
/** Winter arriving on a small piece of ground. */
export const frostFall = (t: Track): void => {
  t.noise({ dur: 1.2, f: (x) => 1700 + 900 * Math.sin(x * 5), q: 0.9, amp: (x) => 0.55 * bell(1.2, 0.25, 0.9)(x) });
  bits(t, 26, 0.05, 1.1, 2900, 0.26);
  t.tone({ dur: 0.4, f: glide(210, 70, 0.16), amp: (x) => 0.7 * perc(0.004, 0.26)(x) });
  t.modes(plate(t, 1040, 0.7, GLASS, 0.6), { at: 0.03, amp: 0.3 });
};
/** Freezes solid: a crack that runs inward. */
export const freeze = (t: Track): void => {
  t.noise({ dur: 0.13, f: glide(900, 5200, 0.13), q: 2, amp: (x) => 0.8 * swell(0.13, 3)(x) });
  t.noise({ at: 0.13, dur: 0.05, type: 'hp', f: 1600, amp: (x) => 1.0 * perc(0.0004, 0.03)(x) });
  t.modes(plate(t, 720, 0.7, GLASS, 0.72), { at: 0.13, amp: 0.55 });
  t.tone({ at: 0.13, dur: 0.4, f: glide(180, 46, 0.12), amp: (x) => 0.9 * perc(0.002, 0.26)(x) });
  bits(t, 9, 0.18, 0.6, 3000, 0.16);
  t.drive(1.4);
};
/** A hole opens overhead: everything slides toward one note. */
export const starOpen = (t: Track): void => {
  const d = 1.1;
  t.tone({ dur: d, f: glide(420, 55, 0.9), amp: (x) => 0.6 * bell(d, 0.4, 0.9)(x), fm: { ratio: 1.5, depth: (x) => 0.9 * bell(d, 0.5, 1)(x) } });
  t.tone({ dur: d, f: glide(61, 48, 0.8), amp: (x) => 0.9 * bell(d, 0.45, 0.8)(x) });
  t.noise({ dur: d, f: glide(4200, 380, 0.9), q: 1.6, amp: (x) => 0.55 * bell(d, 0.35, 1)(x) });
  t.drive(1.5);
};
/** And closes. */
export const starClose = (t: Track): void => {
  t.noise({ dur: 0.16, f: glide(600, 5000, 0.16), q: 1.8, amp: (x) => 0.7 * swell(0.16, 3)(x) });
  t.noise({ at: 0.16, dur: 0.04, type: 'hp', f: 1300, amp: (x) => 1.0 * perc(0.0004, 0.025)(x) });
  t.tone({ at: 0.16, dur: 1.0, f: glide(150, 30, 0.3), amp: (x) => 1.2 * perc(0.002, 0.6)(x) });
  t.noise({ at: 0.16, dur: 0.8, type: 'lp', f: glide(4800, 260, 0.5), amp: (x) => 1.6 * perc(0.002, 0.5)(x) });
  t.modes(plate(t, 640, 0.9, GLASS, 0.75), { at: 0.17, amp: 0.45 });
  bits(t, 12, 0.3, 1.1, 1900, 0.18);
  t.drive(2.2);
};
/** Lantern set down, wick turned up. */
export const lantern = (t: Track): void => {
  t.modes(plate(t, 380, 0.25, SHIELD.slice(0, 5), 0.5), { amp: 0.3 });
  for (const [i, f] of [392, 494, 587, 784].entries()) t.tone({ at: 0.08 + i * 0.07, dur: 1.2, f, amp: (x) => 0.26 * bell(1.2, 0.2, 0.7)(x) });
  t.modes(plate(t, 1568, 1.1, BELL.slice(1), 0.45), { at: 0.2, amp: 0.18 });
  t.noise({ at: 0.05, dur: 0.4, f: 700, q: 0.8, amp: (x) => 0.2 * bell(0.4, 0.3, 1.2)(x) });
};

/** Iron opened, a click. */
export const trapSet = (t: Track): void => {
  for (const at of [0, 0.09, 0.17]) t.modes(plate(t, t.vary(1350, 0.1), 0.07, SHIELD.slice(0, 4), 0.6), { at, amp: at === 0.17 ? 0.7 : 0.35 });
  t.noise({ dur: 0.2, f: 420, q: 1, amp: (x) => 0.4 * bell(0.2, 0.3, 1.2)(x) });
};
export const trapSnap = (t: Track): void => {
  t.noise({ dur: 0.02, type: 'hp', f: 1500, amp: (x) => 1.0 * perc(0.0003, 0.012)(x) });
  t.modes(plate(t, t.vary(860, 0.05), 0.32, SHIELD, 0.75), { amp: 0.7 });
  t.tone({ dur: 0.24, f: glide(230, 70, 0.07), amp: (x) => 1.0 * perc(0.001, 0.15)(x) });
  t.modes(plate(t, 1220, 0.14, SHIELD.slice(0, 5), 0.6), { at: 0.045, amp: 0.4 });
  t.drive(1.7);
};
/** A cork, a hiss, and then only smoke. */
export const smoke = (t: Track): void => {
  t.tone({ dur: 0.07, f: glide(300, 900, 0.05), amp: (x) => 0.7 * perc(0.002, 0.05)(x) });
  t.noise({ at: 0.04, dur: 0.95, f: (x) => 3000 - 2100 * Math.min(1, x / 0.7), q: 0.6, amp: (x) => 0.9 * bell(0.95, 0.12, 0.8)(x) });
  t.noise({ at: 0.04, dur: 0.7, type: 'lp', f: 420, amp: (x) => 0.9 * bell(0.7, 0.2, 1)(x) });
};
/** In, and held. */
export const breathIn = (t: Track): void => {
  t.noise({ dur: 0.44, f: glide(800, 2300, 0.42), q: 1.2, amp: (x) => 0.7 * bell(0.44, 0.7, 1.4)(x) });
  t.tone({ at: 0.44, dur: 0.12, f: glide(72, 55, 0.08), amp: (x) => 0.9 * perc(0.004, 0.09)(x) });
  t.tone({ at: 0.6, dur: 0.12, f: glide(68, 52, 0.08), amp: (x) => 0.6 * perc(0.004, 0.09)(x) });
};
/** An arrow that does not stop. */
export const throughShot = (t: Track): void => {
  t.noise({ dur: 0.015, type: 'hp', f: 1700, amp: (x) => 1.0 * perc(0.0003, 0.01)(x) });
  t.tone({ dur: 0.45, f: glide(210, 44, 0.12), amp: (x) => 1.1 * perc(0.0015, 0.28)(x) });
  t.noise({ dur: 0.7, f: glide(3800, 620, 0.5), q: 1.7, amp: (x) => 1.1 * perc(0.004, 0.42)(x) });
  t.modes(plate(t, 330, 0.3, [1, 1.9, 2.8, 3.7], 0.5), { amp: 0.4 });
  t.noise({ at: 0.1, dur: 0.6, type: 'lp', f: glide(1400, 260, 0.4), amp: (x) => 0.7 * perc(0.02, 0.4)(x) });
  t.drive(1.9);
};
/** Small and quick. */
export const knife = (t: Track): void => {
  const d = t.vary(0.13, 0.12), f = t.vary(1, 0.1);
  t.noise({ dur: d, f: (x) => f * (1500 + 3000 * bell(d, 0.5, 1)(x)), q: 1.8, amp: bell(d, 0.4, 2) });
  t.modes(plate(t, f * 2300, 0.12, SHIELD.slice(0, 4), 0.6), { at: 0.03, amp: 0.1 });
};
/** Things growing far too fast. */
export const grow = (t: Track): void => {
  t.noise({ dur: 0.8, type: 'lp', f: (x) => 300 + 500 * bell(0.8, 0.3, 1)(x), amp: (x) => 1.0 * bell(0.8, 0.25, 1)(x) });
  t.scatter(34, 0.02, 0.75, (at) => t.noise({ at, dur: 0.03, f: t.vary(1500, 0.5), q: 3, amp: (x) => 0.7 * (0.3 + 0.7 * t.rng()) * perc(0.0006, 0.018)(x) }));
  t.tone({ dur: 0.35, f: glide(140, 60, 0.12), amp: (x) => 0.6 * perc(0.004, 0.2)(x) });
};
/** Two fingers in the mouth: up, and away. */
export const callDog = (t: Track): void => {
  const f = (x: number): number => (x < 0.12 ? 1500 + 5200 * x : x < 0.2 ? 2120 : 2120 + 2600 * (x - 0.2));
  t.tone({ dur: 0.38, f, amp: (x) => 0.75 * bell(0.38, 0.45, 0.6)(x) });
  t.noise({ dur: 0.38, f, q: 7, amp: (x) => 0.8 * bell(0.38, 0.45, 0.7)(x) });
};
/** One bark. Ours. */
export const hound = (t: Track): void => {
  const d = t.vary(0.19, 0.08), k = t.vary(1, 0.07);
  t.voice({ dur: d, f: (x) => k * (250 + 190 * bell(d, 0.25, 1)(x)), amp: bell(d, 0.16, 0.9), formants: [[620, 4, 1], [1350, 5, 0.75], [2700, 6, 0.35]], rough: 0.65, breath: 0.18 });
  t.tone({ dur: 0.1, f: glide(210, 90, 0.05), amp: (x) => 0.6 * perc(0.002, 0.07)(x) });
  t.drive(1.6);
};
/** Those who went before: the same, from very far away. */
export const paleHounds = (t: Track): void => {
  for (const [at, f] of [[0, 392], [0.22, 466], [0.46, 330]] as const) {
    t.tone({ at, dur: 1.2, f: (x) => f * (1 + 0.18 * bell(1.2, 0.35, 1)(x)), amp: (x) => 0.36 * bell(1.2, 0.35, 0.9)(x) });
    t.noise({ at, dur: 1.2, f: (x) => f * 2 * (1 + 0.18 * bell(1.2, 0.35, 1)(x)), q: 8, amp: (x) => 0.5 * bell(1.2, 0.35, 0.9)(x) });
  }
  t.filter('lp', 2600);
};
