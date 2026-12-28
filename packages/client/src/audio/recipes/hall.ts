import { BELL, bell, glide, perc, plate, type Track } from '../dsp.ts';
import { bubbles } from './throats.ts';

/** Under the abbey's roof: air that has not moved for two winters, water that has, iron, stone, and the bell. */

/** A big wet room with nothing in it. Mostly low, breathing slowly. */
export const hallAir = (t: Track): void => {
  const d = 12;
  t.noise({ dur: d, type: 'lp', f: (x) => 150 + 40 * Math.sin(x * 0.524), amp: (x) => 0.8 + 0.25 * Math.sin(x * 0.524 + 1) });
  t.noise({ dur: d, f: (x) => 240 + 30 * Math.sin(x * 1.047), q: 7, amp: (x) => 0.34 + 0.2 * Math.sin(x * 0.524 + 2) });
  for (const [f, a] of [[55, 0.2], [82.6, 0.12], [110.4, 0.06]] as const) t.tone({ dur: d, f: (x) => f * (1 + 0.002 * Math.sin(x * 1.571)), amp: (x) => a * (0.7 + 0.3 * Math.sin(x * 0.524 + f)) });
};
/** Rain that falls in through a roof, on stone and into water. */
export const rainIn = (t: Track): void => {
  const d = 9;
  t.noise({ dur: d, type: 'hp', f: 2600, amp: (x) => 0.16 + 0.03 * Math.sin(x * 2.094) });
  t.noise({ dur: d, f: 900, q: 0.6, amp: 0.22 });
  t.scatter(240, 0, d - 0.03, (at) => t.noise({ at, dur: 0.02, f: t.vary(3200, 0.5), q: 2, amp: (x) => (0.2 + 0.5 * t.rng() ** 3) * perc(0.0004, 0.012)(x) }));
  t.scatter(46, 0.1, d - 0.2, (at) => { const f = 700 + 900 * t.rng(); t.tone({ at, dur: 0.05, f: glide(f, f * 1.5, 0.03), amp: (x) => 0.16 * t.rng() * perc(0.001, 0.03)(x) }); });
};
/** Water against pillars, close and slow. */
export const waterIn = (t: Track): void => {
  const d = 10;
  t.noise({ dur: d, f: (x) => 300 + 90 * Math.sin(x * 1.257), q: 1.2, amp: (x) => 0.2 + 0.22 * Math.max(0, Math.sin(x * 1.257)) ** 2 });
  t.scatter(22, 0.2, d - 0.6, (at) => bubbles(t, 2, at, at + 0.2, 190, 0.3));
  t.scatter(9, 0.3, d - 0.5, (at) => { const f = 820 + 700 * t.rng(); t.tone({ at, dur: 0.1, f: glide(f, f * 1.6, 0.05), amp: (x) => 0.3 * perc(0.001, 0.06)(x) }); });
  t.filter('lp', 1900);
};
/** While somebody with a name is fighting: two notes that do not like each other, and a slow drum. */
export const dread = (t: Track): void => {
  const d = 10;
  for (const [f, a] of [[43.65, 0.5], [46.25, 0.36], [87.3, 0.22], [130.8, 0.08]] as const) t.tone({ dur: d, f: (x) => f * (1 + 0.0025 * Math.sin(x * 1.885 + f)), shape: 1, amp: (x) => a * (0.72 + 0.28 * Math.sin(x * 0.628 + f)) });
  for (let i = 0; i < 8; i++) { const at = i * 1.25; t.tone({ at, dur: 0.7, f: glide(i % 4 === 3 ? 84 : 68, 40, 0.16), amp: (x) => (i % 2 ? 0.55 : 1) * perc(0.002, 0.5)(x) }); t.noise({ at, dur: 0.12, type: 'lp', f: 420, amp: (x) => 0.35 * perc(0.001, 0.07)(x) }); if (i % 4 === 3) t.tone({ at: at + 0.42, dur: 0.5, f: glide(74, 42, 0.14), amp: (x) => 0.45 * perc(0.002, 0.36)(x) }); }
  t.noise({ dur: d, f: (x) => 520 + 160 * Math.sin(x * 0.628), q: 9, amp: (x) => 0.12 + 0.1 * Math.sin(x * 1.257) });
  t.drive(1.3);
};
/** Eleven hundredweight, cracked. */
export const toll = (t: Track): void => {
  t.modes(plate(t, 98, 4.6, BELL, 0.8), { amp: 1, attack: 0.004 });
  t.modes(plate(t, 101.4, 3.2, BELL, 0.5), { amp: 0.4, attack: 0.006 });
  t.noise({ dur: 0.2, f: 1500, q: 1.2, amp: (x) => 0.6 * perc(0.0006, 0.08)(x) });
  t.tone({ dur: 1.2, f: glide(62, 44, 0.3), amp: (x) => 0.8 * perc(0.003, 0.9)(x) });
  t.noise({ dur: 2.6, f: 390, q: 16, amp: (x) => 0.2 * perc(0.02, 2.2)(x) });
};
/** An ox horn, blown by somebody in a hurry: he catches the low note, throws it up a fifth and holds it until his breath gives out. As long as it takes to stop him. */
export const hornCall = (t: Track): void => {
  const d = 2.5, UP = 0.42, OUT = 2.05, f = (x: number): number => 146.8 * (1 + 0.498 * Math.max(0, Math.min(1, (x - UP) / 0.07))) * (1 + 0.005 * Math.sin(x * 33) * Math.min(1, x)) * (1 - 0.14 * Math.max(0, (x - OUT) / (d - OUT)) ** 2);
  const a = (x: number): number => Math.min(1, x / 0.06) * (1 - 0.45 * Math.exp(-(((x - UP) / 0.05) ** 2))) * (x < UP ? 0.7 : 0.85 + 0.15 * Math.min(1, (x - UP) / 0.8)) * (x > OUT ? Math.max(0, 1 - (x - OUT) / (d - OUT)) ** 1.3 : 1);
  // The harder he blows, the more brass there is in it.
  t.tone({ dur: d, f, amp: (x) => 0.75 * a(x), fm: { ratio: 1, depth: (x) => 0.25 + 0.85 * a(x) } });
  t.voice({ dur: d, f, amp: (x) => 0.8 * a(x), formants: [[440, 3, 1], [930, 4, 0.75], [1850, 5, 0.3]], rough: 0.3, breath: 0.1 });
  t.noise({ dur: 0.09, f: 700, q: 1.2, amp: (x) => 0.35 * perc(0.004, 0.05)(x) });
  t.drive(1.35);
};
/** A bell on a rope that somebody tears at with both hands: no count and no peal, only haste. */
export const alarmBell = (t: Track): void => {
  for (let i = 0, at = 0; at < 2.55; i++, at += t.vary(i % 2 ? 0.23 : 0.29, 0.12)) {
    t.modes(plate(t, i % 2 ? 592 : 587, 1.1, BELL, 0.72), { at, amp: (i % 2 ? 0.55 : 0.8) * t.vary(1, 0.1), attack: 0.002 });
    t.noise({ at, dur: 0.03, f: 2300, q: 1.1, amp: (x) => 0.45 * perc(0.0005, 0.014)(x) });
  }
  t.filter('hp', 260); t.drive(1.3);
};
/** A man who calls the others: a short one to be heard at all, and a long one from the bottom of his chest. */
export const manCalls = (t: Track): void => {
  t.voice({ dur: 0.26, f: glide(172, 214, 0.16), amp: bell(0.26, 0.3, 0.8), formants: [[560, 5, 1], [1720, 7, 0.6], [2550, 8, 0.3]], rough: 0.45, breath: 0.2 });
  const d = 1.12, f = t.vary(196, 0.04);
  t.voice({ at: 0.36, dur: d, f: (x) => f * (1 + 0.3 * Math.min(1, x / 0.14) - 0.34 * Math.max(0, (x - 0.7) / (d - 0.7)) ** 1.5) * (1 + 0.01 * Math.sin(x * 36)), amp: (x) => 1.1 * Math.min(1, x / 0.05) * (x > 0.62 ? Math.max(0, 1 - (x - 0.62) / (d - 0.62)) ** 1.3 : 1), formants: [[610, 5, 1], [1010, 6, 0.8], [2500, 7, 0.3]], rough: 0.5, breath: 0.22 });
  t.drive(1.8);
};
/** A portcullis coming down, or being let up: chain, then weight. */
export const gateIron = (t: Track): void => {
  for (let i = 0; i < 12; i++) { const at = 0.045 * i + 0.012 * t.rng(), f = 900 + 700 * t.rng(); t.modes([{ f, decay: 0.05, amp: 1 }, { f: f * 1.63, decay: 0.04, amp: 0.6 }, { f: f * 2.4, decay: 0.03, amp: 0.3 }], { at, amp: 0.32 }); }
  t.modes([{ f: 118, decay: 0.5, amp: 1 }, { f: 262, decay: 0.4, amp: 0.6 }, { f: 587, decay: 0.24, amp: 0.4 }, { f: 1130, decay: 0.12, amp: 0.3 }], { at: 0.6, amp: 1 });
  t.noise({ at: 0.6, dur: 0.3, type: 'lp', f: 700, amp: (x) => perc(0.001, 0.16)(x) });
  t.drive(1.5);
};
/** Stone on stone, or a door that weighs as much as a cart. */
export const gateStone = (t: Track): void => {
  const d = 1.9;
  t.noise({ dur: d, type: 'lp', f: (x) => 260 + 80 * Math.sin(x * 21), amp: (x) => 0.9 * bell(d, 0.4, 0.8)(x) * (0.7 + 0.3 * Math.sin(x * 47)) });
  t.scatter(40, 0.05, d - 0.2, (at) => t.noise({ at, dur: 0.03, f: t.vary(1100, 0.5), q: 1.4, amp: (x) => 0.4 * t.rng() * perc(0.0005, 0.018)(x) }));
  t.tone({ at: d - 0.35, dur: 0.4, f: glide(70, 42, 0.1), amp: (x) => 1.1 * perc(0.002, 0.3)(x) });
  t.drive(1.4);
};
export const leverThrow = (t: Track): void => {
  t.modes([{ f: 430, decay: 0.07, amp: 1 }, { f: 980, decay: 0.05, amp: 0.7 }, { f: 2100, decay: 0.03, amp: 0.4 }], { amp: 0.7 });
  t.noise({ at: 0.12, dur: 0.22, f: glide(300, 620, 0.2), q: 5, amp: (x) => 0.5 * bell(0.22, 0.5, 1)(x) });
  t.modes([{ f: 190, decay: 0.18, amp: 1 }, { f: 520, decay: 0.09, amp: 0.6 }], { at: 0.36, amp: 1 });
  t.noise({ at: 0.36, dur: 0.1, type: 'lp', f: 900, amp: (x) => 0.7 * perc(0.0008, 0.06)(x) });
};
/** A great weight of water has somewhere to go. */
export const waterRush = (t: Track): void => {
  const d = 4.4;
  t.noise({ dur: d, type: 'lp', f: (x) => 300 + 900 * bell(d, 0.3, 1.2)(x), amp: (x) => bell(d, 0.28, 1)(x) });
  t.noise({ dur: d, f: (x) => 1500 + 500 * Math.sin(x * 5), q: 0.8, amp: (x) => 0.42 * bell(d, 0.34, 1.3)(x) });
  t.scatter(30, 0.2, d - 0.8, (at) => bubbles(t, 3, at, at + 0.2, 210, 0.4));
  t.tone({ dur: d, f: (x) => 48 + 5 * Math.sin(x * 9), amp: (x) => 0.5 * bell(d, 0.3, 1.2)(x) });
};
/** Pressure, through a gap the width of a hand. */
export const jetHiss = (t: Track): void => {
  t.noise({ dur: 0.95, type: 'hp', f: glide(900, 2400, 0.2), amp: (x) => 0.6 * bell(0.95, 0.2, 0.9)(x) });
  t.noise({ dur: 0.95, f: 620, q: 0.8, amp: (x) => 0.7 * bell(0.95, 0.25, 0.9)(x) });
};
/** It is over: the bell, at last, struck properly. */
export const bellRest = (t: Track): void => {
  for (const [at, f, a] of [[0, 196, 0.7], [0.5, 246.9, 0.55], [1.0, 293.7, 0.6], [1.7, 392, 0.75]] as const) t.modes(plate(t, f, 3.4, BELL, 0.5), { at, amp: a, attack: 0.006 });
  t.noise({ dur: 5, f: 520, q: 9, amp: (x) => 0.05 * bell(5, 0.3, 1)(x) });
};
/** A full barrel, coming closer. */
export const barrelRoll = (t: Track): void => {
  const d = 1.7;
  for (let at = 0; at < d - 0.15; at += 0.085 + 0.02 * t.rng()) t.noise({ at, dur: 0.12, type: 'lp', f: t.vary(340, 0.3), amp: (x) => 0.8 * bell(d, 0.5, 0.7)(at) * perc(0.002, 0.08)(x) });
  t.tone({ dur: d, f: (x) => 62 + 7 * Math.sin(x * 38), amp: (x) => 0.45 * bell(d, 0.5, 0.8)(x) });
};
