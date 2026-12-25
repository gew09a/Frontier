import { bell, glide, perc, type Track } from '../dsp.ts';
import { bubbles } from './throats.ts';

/** The continent when nobody is fighting: water, sand, things that sing in the grass. Every loop holds whole cycles, so its end meets its beginning. */
const TAU = Math.PI * 2;

/** Three waves in twelve seconds, none the size of the one before. Each draws back with a hiss of small stones. */
export const surf = (t: Track): void => {
  const d = 12, size = [1, 0.7, 0.85];
  t.noise({ dur: d, type: 'lp', f: 260, amp: (x) => 0.35 + 0.1 * Math.sin((x / d) * TAU) });
  for (let i = 0; i < 3; i++) {
    const at = i * 4 + 0.3, a = size[i]!;
    t.noise({ at, dur: 2.6, type: 'lp', f: glide(380, 1500, 1.1), amp: (x) => a * bell(2.6, 0.42, 1.5)(x) });
    t.noise({ at: at + 1.3, dur: 2.3, f: (x) => 2300 - 320 * x, q: 0.7, amp: (x) => 0.4 * a * bell(2.3, 0.2, 1.1)(x) });
  }
  t.filter('lp', 3800);
};
/** A river: the body of it low, the talk of it higher, and stones that turn over now and then. */
export const stream = (t: Track): void => {
  const d = 9;
  t.noise({ dur: d, f: (x) => 520 + 60 * Math.sin((x / d) * TAU * 3), q: 0.7, amp: (x) => 0.55 + 0.08 * Math.sin((x / d) * TAU * 4 + 1) });
  t.noise({ dur: d, f: (x) => 1650 + 240 * Math.sin((x / d) * TAU * 5 + 2), q: 0.9, amp: (x) => 0.2 + 0.07 * Math.sin((x / d) * TAU * 7) });
  t.scatter(60, 0.1, d - 0.4, (at) => bubbles(t, 2, at, at + 0.14, t.vary(420, 0.3), 0.2));
  t.filter('lp', 3000);
};
/** Dry wind with grit in it. What it carries is higher than what carries it. */
export const sandWind = (t: Track): void => {
  const d = 11, gust = (x: number): number => 0.5 + 0.32 * Math.sin((x / d) * TAU * 2) + 0.18 * Math.sin((x / d) * TAU * 5 + 1);
  t.noise({ dur: d, type: 'lp', f: (x) => 240 + 90 * gust(x), amp: (x) => 0.5 + 0.4 * gust(x) });
  t.noise({ dur: d, f: (x) => 3100 + 700 * gust(x), q: 0.8, amp: (x) => 0.05 + 0.2 * gust(x) ** 2 });
  t.noise({ dur: d, f: (x) => 540 + 160 * gust(x), q: 4, amp: (x) => 0.22 * gust(x) });
};
/** Crickets. Five of them, each with a beat and a pitch of its own, none of them close. */
export const insects = (t: Track): void => {
  const d = 8;
  for (let i = 0; i < 5; i++) {
    const f = 3300 + 330 * i + 90 * t.rng(), beats = 9 + 2 * i, on = 0.5 + 0.12 * t.rng(), a = 0.3 - 0.03 * i, from = t.rng();
    t.tone({ dur: d, f, amp: (x) => { const p = ((x / d) * beats + from) % 1; return p < on ? a * Math.sin((p / on) * Math.PI) * (0.55 + 0.45 * Math.sin(x * TAU * 31)) : 0; } });
  }
  t.noise({ dur: d, f: 4200, q: 1.2, amp: 0.05 });
};

/** A hive: many small wings that never quite agree on a note, a deep one under them, and now and then somebody who goes past one's ear. */
export const bees = (t: Track): void => {
  const d = 10;
  for (let i = 0; i < 9; i++) {
    // Whole cycles of everything, or the seam would be heard.
    const f = 168 + 11 * i + 9 * t.rng(), slow = 1 + (i % 4), from = t.rng() * TAU, a = 0.22 - 0.012 * i;
    t.tone({ dur: d, shape: 3, f: (x) => f * (1 + 0.012 * Math.sin((x / d) * TAU * (3 + i) + from)), amp: (x) => a * (0.72 + 0.28 * Math.sin((x / d) * TAU * slow + from)) });
  }
  t.noise({ dur: d, f: 420, q: 1.4, amp: (x) => 0.1 + 0.03 * Math.sin((x / d) * TAU * 2) });
  for (const [at, up] of [[1.4, 1], [4.9, 1.12], [7.3, 0.92]] as const) t.tone({ at, dur: 1.5, shape: 3, f: glide(262 * up, 214 * up, 1.2), amp: (x) => 0.42 * bell(1.5, 0.45, 1.6)(x) });
  t.filter('lp', 2100);
};

/** Four or five notes, no two birds alike. */
export const songbird = (t: Track): void => {
  const base = t.vary(2500, 0.18), n = 4 + Math.floor(t.rng() * 2);
  let at = 0.01;
  for (let i = 0; i < n; i++) {
    const d = 0.07 + 0.09 * t.rng(), f = base * (1 + 0.22 * (t.rng() - 0.4)), up = t.rng() < 0.5 ? 1.18 : 0.84;
    t.tone({ at, dur: d, f: glide(f, f * up, d), amp: bell(d, 0.3, 1.2) });
    at += d + 0.05 + 0.07 * t.rng();
  }
};
export const gullFar = (t: Track): void => {
  let at = 0.01;
  for (let i = 0; i < 3; i++) { const d = 0.36 - 0.06 * i, f = t.vary(980, 0.05); t.voice({ at, dur: d, f: (x) => f * (1.12 - 0.34 * (x / d)), amp: (x) => (1 - 0.2 * i) * bell(d, 0.2, 0.9)(x), formants: [[1500, 5, 1], [2600, 6, 0.6]], rough: 0.15 }); at += d + 0.12; }
  t.filter('lp', 3600);
};
/** One long cry coming down. Whatever it hunts has heard it too. */
export const hawk = (t: Track): void => {
  const d = 1.1;
  t.tone({ at: 0.01, dur: d, shape: 2, f: (x) => 2350 - 620 * (x / d) + 22 * Math.sin(x * 190), amp: bell(d, 0.12, 0.7) });
  t.noise({ at: 0.01, dur: d, f: (x) => 2600 - 600 * (x / d), q: 5, amp: (x) => 0.3 * bell(d, 0.12, 0.8)(x) });
  t.filter('lp', 4200);
};
export const bleat = (t: Track): void => {
  const d = 0.75, f = t.vary(265, 0.12);
  t.voice({ at: 0.01, dur: d, f: (x) => f * (1 + 0.045 * Math.sin(x * TAU * 9)), amp: (x) => bell(d, 0.22, 0.8)(x) * (0.75 + 0.25 * Math.sin(x * TAU * 9)), formants: [[640, 5, 1], [1500, 7, 0.7], [2500, 8, 0.25]], rough: 0.2 });
  t.filter('lp', 2700);
};
export const thunderFar = (t: Track): void => {
  const d = 3.8;
  t.noise({ dur: d, type: 'lp', f: (x) => 210 - 32 * x, amp: (x) => 1.1 * bell(d, 0.16, 1.2)(x) });
  for (const [at, a] of [[0.35, 0.7], [0.95, 1], [1.7, 0.5]] as const) t.noise({ at, dur: 0.9, type: 'lp', f: glide(300, 120, 0.7), amp: (x) => a * perc(0.05, 0.8)(x) });
};
/** Ice settling, some way off: one knock and the long note it leaves in the sheet. */
export const iceCrack = (t: Track): void => {
  t.noise({ dur: 0.05, f: 1700, q: 1.5, amp: perc(0.001, 0.03) });
  t.tone({ dur: 1.1, f: glide(1250, 310, 0.5), amp: (x) => 0.5 * perc(0.004, 0.9)(x) });
  t.tone({ at: 0.05, dur: 0.9, f: glide(820, 190, 0.45), amp: (x) => 0.35 * perc(0.004, 0.8)(x) });
};
/** A herd at full gallop: the ground first, then too many feet to count. */
export const hooves = (t: Track): void => {
  const d = 2.6;
  t.noise({ dur: d, type: 'lp', f: 120, amp: bell(d, 0.45, 1.1) });
  t.scatter(46, 0.08, d - 0.25, (at) => { const a = 0.35 + 0.65 * bell(d, 0.45, 1.3)(at); t.noise({ at, dur: 0.11, type: 'lp', f: t.vary(210, 0.35), amp: (x) => a * perc(0.004, 0.08)(x) }); });
  t.filter('lp', 900);
};
/** The Host's drum on the march: one for each foot, and the second a little tired. */
export const marchDrum = (t: Track): void => {
  for (const [at, a, f] of [[0, 1, 92], [0.62, 0.72, 84]] as const) { t.tone({ at, dur: 0.42, f: glide(f * 1.5, f, 0.05), amp: (x) => a * perc(0.003, 0.3)(x) }); t.noise({ at, dur: 0.07, type: 'lp', f: 900, amp: (x) => 0.35 * a * perc(0.002, 0.04)(x) }); }
};
