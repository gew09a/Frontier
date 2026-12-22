import { bell, glide, GLASS, perc, plate, SHIELD, swell, type Track } from '../dsp.ts';
import { bubbles, knock } from './throats.ts';

/** What Briarvale's creatures throw, spit and break. Weight in the low mids, dirt on top, very little shine. */
const boom = (t: Track, at: number, k: number, f0 = 104, f1 = 31): void => t.tone({ at, dur: 0.95, f: glide(f0, f1, 0.24), amp: (x) => k * perc(0.003, 0.55)(x) });
const wet = (t: Track, at: number, amp: number, f = 1300): void => {
  t.noise({ at, dur: 0.16, f: glide(f, f * 0.4, 0.1), q: 0.8, amp: (x) => amp * perc(0.0015, 0.09)(x) });
  t.tone({ at, dur: 0.1, f: glide(240, 95, 0.05), amp: (x) => 0.7 * amp * perc(0.002, 0.06)(x) });
};
const grit = (t: Track, n: number, from: number, to: number, f: number, amp: number): void => t.scatter(n, from, to, (at) => t.noise({ at, dur: 0.016, f: t.vary(f, 0.4), q: 1.5, amp: (x) => amp * (0.3 + 0.7 * t.rng()) * perc(0.0005, 0.01)(x) }));

// ── Beasts ──
/** Hoof through earth, twice, and a snort. */
export const hoofScrape = (t: Track): void => {
  for (const at of [0.02, 0.36]) { t.noise({ at, dur: 0.24, f: glide(500, 1150, 0.22), q: 0.9, amp: (x) => 0.9 * bell(0.24, 0.6, 1.3)(x) }); grit(t, 7, at + 0.05, at + 0.26, 1900, 0.35); }
  t.noise({ at: 0.6, dur: 0.14, f: 820, q: 1.1, amp: (x) => bell(0.14, 0.2, 1)(x) });
};
export const charge = (t: Track): void => {
  for (let i = 0; i < 7; i++) t.tone({ at: i * 0.058, dur: 0.07, f: glide(t.vary(112, 0.1), 58, 0.03), amp: (x) => (0.5 + i * 0.09) * perc(0.002, 0.045)(x) });
  t.noise({ dur: 0.46, f: (x) => 340 + 700 * (x / 0.46), q: 0.9, amp: (x) => 0.7 * bell(0.46, 0.7, 1.2)(x) }); grit(t, 12, 0, 0.42, 1700, 0.3);
  t.drive(1.6);
};
export const pounce = (t: Track): void => {
  t.voice({ dur: 0.26, f: glide(130, 215, 0.2), amp: bell(0.26, 0.4, 1), formants: [[470, 4, 1], [1080, 5, 0.6], [2250, 6, 0.2]], rough: 1, breath: 0.6 });
  t.noise({ dur: 0.42, f: (x) => 300 + 1000 * bell(0.42, 0.45, 1)(x), q: 1.1, amp: (x) => 0.9 * bell(0.42, 0.4, 1.4)(x) }); t.drive(1.4);
};
/** Claws, and the weight right behind them: see e_pounce in the effects. */
export const pounceLand = (t: Track): void => {
  for (const at of [0, 0.022, 0.05]) t.noise({ at, dur: 0.13, f: glide(2300, 900, 0.1), q: 1.4, amp: (x) => 0.8 * perc(0.0015, 0.07)(x) });
  t.tone({ dur: 0.2, f: glide(150, 70, 0.06), amp: (x) => 0.9 * perc(0.002, 0.12)(x) });
  boom(t, 0.04, 1.1); t.noise({ at: 0.04, dur: 0.4, type: 'lp', f: glide(2100, 260, 0.26), amp: (x) => 1.4 * perc(0.002, 0.24)(x) }); grit(t, 14, 0.06, 0.52, 1500, 0.3);
  t.drive(1.9);
};
export const maul = (t: Track): void => {
  t.noise({ dur: 0.36, f: (x) => 260 + 900 * bell(0.36, 0.3, 1)(x), q: 1, amp: (x) => 1.2 * bell(0.36, 0.22, 1.2)(x) });
  for (const at of [0.03, 0.055, 0.08]) t.noise({ at, dur: 0.16, f: glide(2100, 800, 0.13), q: 1.5, amp: (x) => 0.6 * perc(0.002, 0.09)(x) });
  boom(t, 0.02, 1.2, 112, 34); t.noise({ dur: 0.5, type: 'lp', f: glide(2500, 260, 0.3), amp: (x) => 1.3 * perc(0.002, 0.3)(x) }); grit(t, 16, 0.08, 0.7, 1400, 0.35);
  t.drive(2.1);
};
/** Cloth, then what is under it. */
export const tear = (t: Track): void => {
  t.noise({ dur: 0.02, f: 1700, q: 0.9, amp: (x) => 1.2 * perc(0.0004, 0.012)(x) });
  t.scatter(12, 0.005, 0.12, (at) => t.noise({ at, dur: 0.014, f: t.vary(2300, 0.25), q: 1.2, amp: (x) => 0.55 * perc(0.0006, 0.009)(x) })); wet(t, 0.004, 0.9, 950); t.drive(1.5);
};

// ── Water and mud ──
export const splashLeap = (t: Track): void => {
  wet(t, 0, 1, 1700);
  bubbles(t, 7, 0.02, 0.24, 420, 0.3);
  t.noise({ at: 0.05, dur: 0.3, f: (x) => 420 + 700 * bell(0.3, 0.5, 1)(x), q: 1.2, amp: (x) => 0.45 * bell(0.3, 0.45, 1.5)(x) });
};
export const splat = (t: Track): void => {
  t.noise({ dur: 0.02, f: 1500, q: 0.7, amp: (x) => 1.1 * perc(0.0004, 0.012)(x) });
  wet(t, 0, 1.1, 1100);
  wet(t, 0.05, 0.5, 700);
  bubbles(t, 5, 0.05, 0.2, 380, 0.25);
  t.drive(1.4);
};
export const brineCast = (t: Track): void => {
  const d = 2.4;
  bubbles(t, 74, 0, d - 0.1, 260, 0.6);
  t.noise({ dur: d, f: (x) => 520 + 160 * Math.sin(x * 5.236), q: 1.6, amp: 0.35 });
  t.tone({ dur: d, f: 98, amp: (x) => 0.25 * (0.7 + 0.3 * Math.sin(x * 15.7)), shape: 1 });
  t.filter('lp', 2000);
};
export const brineRelease = (t: Track): void => {
  wet(t, 0, 0.9, 2000);
  t.noise({ dur: 0.34, f: glide(1700, 480, 0.28), q: 1, amp: (x) => 0.8 * bell(0.34, 0.12, 1.4)(x) });
  bubbles(t, 6, 0.02, 0.24, 500, 0.35);
  t.drive(1.3);
};
export const brineHit = (t: Track): void => {
  t.noise({ dur: 0.02, f: 1800, q: 0.7, amp: (x) => 1.1 * perc(0.0004, 0.012)(x) });
  wet(t, 0, 1.3, 1500);
  t.noise({ at: 0.02, dur: 0.4, f: glide(2300, 700, 0.35), q: 0.7, amp: (x) => 0.45 * perc(0.01, 0.28)(x) });
  t.modes(plate(t, 740, 0.24, GLASS, 0.6), { amp: 0.2 });
  bubbles(t, 8, 0.05, 0.36, 330, 0.3);
  t.drive(1.6);
};
export const geyser = (t: Track): void => {
  boom(t, 0, 1, 96, 38);
  t.noise({ dur: 1.0, type: 'lp', f: (x) => 500 + 3400 * bell(1.0, 0.16, 1)(x), amp: (x) => 1.5 * bell(1.0, 0.1, 1.3)(x) }); t.noise({ dur: 0.9, f: glide(900, 2600, 0.35), q: 0.9, amp: (x) => 0.8 * bell(0.9, 0.2, 1.4)(x) });
  t.scatter(26, 0.3, 1.15, (at) => wet(t, at, 0.16 + 0.14 * t.rng(), 1500 + 900 * t.rng())); t.drive(1.9);
};
export const mudwave = (t: Track): void => {
  boom(t, 0, 1.4, 92, 28); t.noise({ dur: 0.03, f: 900, q: 0.6, amp: (x) => 1.3 * perc(0.0006, 0.02)(x) });
  t.noise({ dur: 1.1, type: 'lp', f: (x) => 260 + 1500 * bell(1.1, 0.2, 1)(x), q: 0.9, amp: (x) => 2 * bell(1.1, 0.14, 1.1)(x) });
  t.scatter(24, 0.1, 1.1, (at) => wet(t, at, 0.3 * (0.4 + 0.6 * t.rng()), 600 + 700 * t.rng())); bubbles(t, 12, 0.3, 1.2, 170, 0.4); t.drive(2.2);
};

// ── Wax, rock and powder ──
export const waxHit = (t: Track): void => {
  wet(t, 0, 0.9, 1000);
  t.noise({ at: 0.01, dur: 0.42, f: 2500, q: 0.8, amp: (x) => 0.45 * perc(0.006, 0.3)(x) * (0.7 + 0.3 * t.rng()) });
  grit(t, 12, 0.02, 0.4, 2900, 0.3);
};
export const rockHit = (t: Track): void => {
  t.modes([{ f: t.vary(410, 0.1), decay: 0.06, amp: 1 }, { f: t.vary(980, 0.1), decay: 0.035, amp: 0.7 }, { f: t.vary(1900, 0.1), decay: 0.018, amp: 0.4 }], { amp: 0.9 });
  t.noise({ dur: 0.03, f: 1500, q: 0.7, amp: (x) => 1.1 * perc(0.0004, 0.018)(x) });
  t.tone({ dur: 0.14, f: glide(170, 74, 0.04), amp: (x) => 0.8 * perc(0.001, 0.08)(x) });
  grit(t, 5, 0.03, 0.2, 1700, 0.3);
  t.drive(1.5);
};
/** The fuse has been lit. Nothing else in the vale hisses like this: learn it. */
export const fuse = (t: Track): void => {
  const d = 2.0;
  t.noise({ dur: d, f: 3100, q: 0.9, amp: (x) => 0.5 + 0.14 * Math.sin(x * 25.13) });
  t.scatter(70, 0, d - 0.05, (at) => t.noise({ at, dur: 0.01, f: t.vary(2300, 0.4), q: 1.6, amp: (x) => (0.4 + 0.9 * t.rng()) * perc(0.0003, 0.006)(x) }));
  t.noise({ dur: d, f: 700, q: 1, amp: 0.2 });
};
/** End over end: the hiss comes and goes as the lid turns. */
export const fuseAir = (t: Track): void => {
  const d = 0.46;
  t.noise({ dur: d, f: 2700, q: 1, amp: (x) => 0.55 * (0.5 + 0.5 * Math.sin(x * 57)) * (0.5 + 0.5 * (x / d)) });
  t.noise({ dur: d, f: (x) => 260 + 380 * (x / d) ** 2, q: 1.2, amp: (x) => 1.1 * swell(d, 2.4)(x) * (0.6 + 0.4 * Math.sin(x * 57)) });
  t.tone({ dur: d, f: glide(330, 190, d), amp: (x) => 0.25 * swell(d, 2)(x), shape: 1 });
};
export const kegBlast = (t: Track): void => {
  t.noise({ dur: 0.03, f: 1500, q: 0.5, amp: (x) => 2.2 * perc(0.0004, 0.02)(x) });
  boom(t, 0, 1.5, 128, 27); t.tone({ at: 0.03, dur: 0.5, f: glide(70, 36, 0.2), amp: (x) => 0.8 * perc(0.004, 0.35)(x), shape: 1 });
  t.noise({ dur: 0.95, type: 'lp', f: glide(5200, 230, 0.5), q: 0.7, amp: (x) => 2.4 * perc(0.0015, 0.5)(x) });
  // Staves coming down again.
  t.scatter(11, 0.35, 1.25, (at) => t.modes([{ f: 380 + 420 * t.rng(), decay: 0.05, amp: 1 }, { f: 900 + 700 * t.rng(), decay: 0.03, amp: 0.5 }], { at, amp: 0.26 * (0.4 + 0.6 * t.rng()) }));
  grit(t, 20, 0.1, 1.0, 2100, 0.4);
  t.drive(2.6);
};

// ── Silk and venom ──
export const webSpin = (t: Track): void => {
  const d = 1.5;
  t.scatter(46, 0, d - 0.06, (at, i) => t.pluck({ at, f: 620 + 900 * (at / d) + 90 * (i % 3), dur: 0.05, amp: 0.16 + 0.3 * (at / d), damp: 0.9 }));
  t.noise({ dur: d, f: (x) => 900 + 1500 * (x / d), q: 2, amp: (x) => 0.3 * (0.2 + 0.8 * (x / d)) });
};
export const webShot = (t: Track): void => {
  t.noise({ dur: 0.05, f: 1100, q: 0.8, amp: (x) => 1.1 * perc(0.0008, 0.03)(x) });
  t.noise({ dur: 0.3, f: glide(2600, 900, 0.26), q: 1.6, amp: (x) => 0.7 * bell(0.3, 0.12, 1.4)(x) });
  for (let i = 0; i < 5; i++) t.pluck({ at: 0.02 + i * 0.025, f: 760 - i * 90, dur: 0.12, amp: 0.3, damp: 0.75 });
};
export const webHit = (t: Track): void => {
  wet(t, 0, 0.8, 1200);
  for (let i = 0; i < 9; i++) t.pluck({ at: i * 0.017 + 0.006 * t.rng(), f: t.vary(330 + 40 * i, 0.08), dur: 0.16, amp: 0.34, damp: 0.8 });
  t.noise({ dur: 0.24, f: glide(1900, 700, 0.2), q: 1.2, amp: (x) => 0.5 * perc(0.004, 0.16)(x) });
};
export const venomHit = (t: Track): void => {
  t.noise({ dur: 0.02, f: 2000, q: 0.8, amp: (x) => 0.9 * perc(0.0004, 0.012)(x) });
  wet(t, 0, 1, 900);
  t.noise({ at: 0.03, dur: 0.38, f: 2300, q: 1, amp: (x) => 0.32 * perc(0.01, 0.28)(x) });
  bubbles(t, 10, 0.04, 0.36, 520, 0.3);
  t.drive(1.4);
};
export const venomSpray = (t: Track): void => {
  t.noise({ dur: 0.9, f: (x) => 800 + 2100 * bell(0.9, 0.16, 1)(x), q: 0.8, amp: (x) => 1.3 * bell(0.9, 0.12, 1)(x) });
  t.noise({ dur: 0.5, type: 'lp', f: glide(1500, 300, 0.3), amp: (x) => 1.3 * perc(0.004, 0.32)(x) });
  boom(t, 0, 0.7, 118, 44);
  t.scatter(20, 0.2, 1.0, (at) => wet(t, at, 0.2 * (0.4 + 0.6 * t.rng()), 900 + 900 * t.rng())); t.noise({ at: 0.35, dur: 0.8, type: 'hp', f: 2600, amp: (x) => 0.14 * perc(0.05, 0.7)(x) }); t.drive(1.8);
};

// ── Steel ──
export const pierce = (t: Track): void => {
  t.pluck({ f: 92, dur: 0.4, amp: 1, damp: 0.5 });
  t.noise({ dur: 0.03, f: 1800, q: 0.7, amp: (x) => 1.2 * perc(0.0004, 0.016)(x) });
  t.noise({ dur: 0.5, f: glide(3000, 900, 0.42), q: 2.2, amp: (x) => 1.1 * bell(0.5, 0.1, 1.2)(x) });
  boom(t, 0.01, 0.7, 150, 52);
  t.noise({ at: 0.06, dur: 0.5, type: 'lp', f: glide(1300, 240, 0.4), amp: (x) => 0.8 * perc(0.02, 0.36)(x) });
  t.drive(1.8);
};
export const sabreDraw = (t: Track): void => {
  const d = 1.3;
  t.modes(plate(t, 880, 1.1, [1, 1.52, 2.41, 3.36], 0.7), { at: 0.04, amp: 0.2, attack: 0.05 });
  t.noise({ dur: 0.34, f: glide(1500, 3400, 0.3), q: 2.6, amp: (x) => 0.8 * bell(0.34, 0.5, 1.2)(x) });
  t.noise({ at: 0.4, dur: d - 0.4, f: (x) => 320 + 700 * (x / 0.9) ** 2, q: 1.2, amp: (x) => 0.6 * (x / 0.9) ** 1.8 });
};
export const sabreRush = (t: Track): void => {
  t.noise({ dur: 0.5, f: (x) => 500 + 2300 * bell(0.5, 0.18, 1)(x), q: 1.2, amp: (x) => 1.3 * bell(0.5, 0.15, 1.3)(x) });
  boom(t, 0, 0.8, 130, 44);
  t.modes(plate(t, 640, 0.8, SHIELD.slice(0, 7), 0.75), { amp: 0.35 });
  t.noise({ at: 0.24, dur: 0.24, f: glide(2600, 1100, 0.2), q: 1.6, amp: (x) => 0.8 * bell(0.24, 0.2, 1.4)(x) });
  t.drive(1.9);
};
/** Two fingers in the mouth. Everybody in the hold knows it. */
export const whistle = (t: Track): void => {
  const f = (x: number): number => (x < 0.16 ? 1050 + 3000 * x : 1530 - 1400 * Math.max(0, x - 0.34));
  t.tone({ dur: 0.62, f, amp: (x) => 0.7 * bell(0.62, 0.3, 0.5)(x) });
  t.noise({ dur: 0.62, f, q: 6, amp: (x) => 0.9 * bell(0.62, 0.3, 0.6)(x) });
  for (const at of [0.7, 0.86]) t.voice({ at, dur: 0.16, f: glide(150, 118, 0.14), amp: bell(0.16, 0.2, 0.9), formants: [[660, 5, 1], [1100, 6, 0.65], [2500, 7, 0.28]], rough: 0.6, breath: 0.2 });
};

// ── The dead ──
export const boneCreak = (t: Track): void => {
  const d = 1.2;
  for (let i = 0; i < 13; i++) knock(t, 0.05 + 1.05 * (i / 13) + 0.03 * t.rng(), 0.3 + 0.5 * (i / 13), 0.6 + 0.4 * (i / 13));
  t.noise({ dur: d, f: (x) => 340 + 460 * (x / d) ** 2, q: 2.2, amp: (x) => 0.7 * (0.2 + 0.8 * (x / d) ** 1.6) });
};
export const boneCleave = (t: Track): void => {
  t.noise({ dur: 0.36, f: (x) => 320 + 1300 * bell(0.36, 0.25, 1)(x), q: 1, amp: (x) => 1.2 * bell(0.36, 0.2, 1.3)(x) });
  boom(t, 0.01, 0.95, 120, 40);
  for (let i = 0; i < 9; i++) knock(t, 0.03 + i * 0.045 * (0.6 + 0.7 * t.rng()), 0.8 * (1 - i / 11), 0.8 + 0.4 * t.rng());
  t.noise({ dur: 0.3, type: 'lp', f: glide(2200, 300, 0.2), amp: (x) => 0.9 * perc(0.002, 0.18)(x) });
  t.drive(1.9);
};
export const graveCast = (t: Track): void => {
  const d = 2.4;
  // A minor third that never settles, under breath.
  for (const [f, a] of [[146.8, 0.3], [174.6, 0.24], [73.4, 0.14]] as const) t.tone({ dur: d, f, amp: (x) => a * (0.7 + 0.3 * Math.sin(x * 10.47 + f)), shape: 1 });
  t.noise({ dur: d, f: (x) => 620 + 240 * Math.sin(x * 5.236), q: 3.2, amp: (x) => 0.75 + 0.25 * Math.sin(x * 7.854) });
  t.filter('lp', 1500);
};
export const graveRelease = (t: Track): void => {
  t.voice({ dur: 0.42, f: glide(150, 88, 0.36), amp: bell(0.42, 0.14, 1.1), formants: [[390, 5, 1], [760, 6, 0.5], [2100, 7, 0.12]], rough: 0.4, breath: 1.2 });
  t.tone({ dur: 0.34, f: glide(196, 82, 0.16), amp: (x) => 0.7 * perc(0.005, 0.22)(x) });
  t.noise({ dur: 0.4, f: glide(1300, 420, 0.3), q: 1.6, amp: (x) => 0.7 * bell(0.4, 0.14, 1.5)(x) });
  t.drive(1.4);
};
export const graveHit = (t: Track): void => {
  t.noise({ dur: 0.02, f: 1500, q: 0.7, amp: (x) => 1 * perc(0.0004, 0.012)(x) });
  boom(t, 0, 0.8, 132, 42);
  t.modes(plate(t, t.vary(220, 0.04), 0.7, [1, 1.19, 2.02, 2.74, 4.1], 0.66), { amp: 0.5 });
  t.noise({ dur: 0.4, type: 'lp', f: glide(2300, 320, 0.28), amp: (x) => 1.2 * perc(0.002, 0.24)(x) });
  t.voice({ at: 0.04, dur: 0.44, f: glide(118, 66, 0.4), amp: (x) => 0.5 * perc(0.02, 0.34)(x), formants: [[390, 5, 1], [760, 6, 0.5]], breath: 1.4 });
  t.drive(1.8);
};
export const grasp = (t: Track): void => {
  boom(t, 0, 1, 90, 36);
  t.noise({ dur: 0.6, type: 'lp', f: glide(1500, 260, 0.45), amp: (x) => 1.5 * perc(0.004, 0.4)(x) });
  for (let i = 0; i < 15; i++) knock(t, 0.02 + 0.5 * (i / 15) + 0.02 * t.rng(), 0.6 * (1 - i / 20), 0.55 + 0.5 * t.rng());
  t.voice({ at: 0.06, dur: 0.9, f: glide(92, 70, 0.8), amp: (x) => 0.7 * bell(0.9, 0.3, 1.1)(x), formants: [[390, 5, 1], [760, 6, 0.5], [2100, 7, 0.1]], rough: 0.5, breath: 1.6 });
  grit(t, 14, 0.05, 0.7, 1300, 0.35);
  t.drive(1.8);
};
/** Two seconds in which to get out, or in. A low choir climbing, and wood under strain. */
export const kingCharge = (t: Track): void => {
  const d = 2.0, up = (x: number): number => x / d;
  for (const [f, a] of [[55, 0.7], [65.4, 0.6], [110, 0.35], [130.8, 0.3]] as const) t.voice({ dur: d, f: (x) => f * 2 ** (up(x) * 0.42), amp: (x) => a * (0.2 + 0.8 * up(x) ** 1.3), formants: [[400, 6, 1], [820, 7, 0.5], [2300, 8, 0.16]], rough: 0.2, breath: 0.55 });
  for (let i = 0; i < 26; i++) { const u = (i / 26) ** 0.7; t.noise({ at: u * (d - 0.06), dur: 0.05, f: t.vary(700 + 900 * u, 0.25), q: 3, amp: (x) => (0.2 + 0.6 * u) * perc(0.002, 0.03)(x) }); }
  t.modes(plate(t, 110, 1.6, [1, 1.19, 2.02, 2.92], 0.7), { amp: 0.35 }); t.drive(1.5);
};
export const thorns = (t: Track): void => {
  for (const [at, k] of [[0, 1.2], [0.07, 0.9], [0.14, 1]] as const) { boom(t, at, k, 108, 27); t.noise({ at, dur: 0.04, f: 1300, q: 0.6, amp: (x) => 1.3 * perc(0.0006, 0.024)(x) }); }
  t.noise({ dur: 1.1, type: 'lp', f: glide(3000, 240, 0.6), amp: (x) => 1.9 * perc(0.002, 0.6)(x) });
  // Every thorn is a branch as thick as an arm, breaking upward.
  t.scatter(30, 0, 0.4, (at) => t.noise({ at, dur: 0.05, f: t.vary(1150, 0.4), q: 2.4, amp: (x) => 0.9 * perc(0.0008, 0.025)(x) }));
  t.modes(plate(t, 98, 1.8, [1, 1.19, 1.5, 2.02, 2.74], 0.7), { amp: 0.5 });
  grit(t, 20, 0.3, 1.4, 1200, 0.35);
  t.drive(2.4);
};
export const callDead = (t: Track): void => {
  const d = 1.5;
  for (const [f, at] of [[73.4, 0], [87.3, 0.12], [110, 0.24]] as const) t.voice({ at, dur: d - at, f: (x) => f * (1 + 0.1 * bell(d, 0.3, 1)(x)), amp: bell(d - at, 0.25, 0.9), formants: [[400, 5, 1], [800, 6, 0.55], [2200, 7, 0.14]], rough: 0.4, breath: 0.7 });
  boom(t, 0.02, 0.4, 104, 41);
  t.modes(plate(t, 146.8, 2, [0.5, 1, 1.19, 1.5, 2, 2.74], 0.72), { at: 0.02, amp: 0.2 });
  for (let i = 0; i < 10; i++) knock(t, 0.5 + 0.08 * i + 0.03 * t.rng(), 0.3, 0.6 + 0.4 * t.rng());
  t.drive(1.9);
};
