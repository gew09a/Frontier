import { BELL, bell, glide, perc, plate, type Track } from '../dsp.ts';
import { bubbles, knock } from './throats.ts';

/** Briarvale itself: weather, birds nobody likes, one warm room, and what people do with their hands. */
const note = (semi: number, base = 440): number => base * 2 ** (semi / 12);

/** Lower and colder than the frontier's wind, with a moan in it that comes round every few seconds. */
export const coldWind = (t: Track): void => {
  const d = 12;
  t.noise({ dur: d, type: 'lp', f: (x) => 210 + 70 * Math.sin(x * 0.524), amp: (x) => 0.9 + 0.3 * Math.sin(x * 0.524 + 1) });
  t.noise({ dur: d, f: (x) => 310 + 120 * Math.sin(x * 0.524 + 2) + 50 * Math.sin(x * 1.571), q: 3.4, amp: (x) => 0.7 + 0.5 * Math.sin(x * 1.047 + 0.6) });
  t.noise({ dur: d, f: (x) => 760 + 210 * Math.sin(x * 1.047 + 1), q: 5, amp: (x) => 0.16 + 0.14 * Math.sin(x * 1.047 + 2.4) });
};
/** Leaves and needles rubbing: only under trees. */
export const treeWind = (t: Track): void => {
  const d = 9;
  t.noise({ dur: d, f: (x) => 1500 + 300 * Math.sin(x * 0.698), q: 0.6, amp: (x) => 0.4 + 0.3 * Math.sin(x * 0.698 + 1) + 0.1 * Math.sin(x * 2.094) });
  t.noise({ dur: d, type: 'lp', f: 300, amp: 0.4 });
  t.scatter(5, 0.5, 7, (at) => t.noise({ at, dur: 0.5, f: glide(210, 260, 0.4), q: 9, amp: (x) => 0.9 * bell(0.5, 0.5, 1.2)(x) }));
};
/** Behind the inn's shutters: a fire, a crowd of six, somebody putting a mug down. */
export const hearth = (t: Track): void => {
  const d = 10;
  t.noise({ dur: d, type: 'lp', f: (x) => 330 + 60 * Math.sin(x * 2.513), amp: (x) => 0.55 + 0.12 * Math.sin(x * 3.77) });
  t.scatter(110, 0, d - 0.05, (at) => t.noise({ at, dur: 0.012, f: t.vary(1500, 0.5), q: 1.4, amp: (x) => 1.1 * t.rng() ** 2 * perc(0.0004, 0.007)(x) }));
  t.scatter(26, 0.2, d - 0.7, (at) => { const f = 88 + 90 * t.rng(), n = 0.16 + 0.24 * t.rng(); t.voice({ at, dur: n, f: glide(f * 1.08, f * 0.94, n), amp: (x) => (0.12 + 0.2 * t.rng()) * bell(n, 0.35, 1)(x), formants: t.rng() < 0.5 ? [[430, 5, 1], [820, 6, 0.4]] : [[580, 5, 1], [1050, 6, 0.4]], rough: 0.2, breath: 0.1 }); });
  t.scatter(4, 1, d - 0.6, (at) => t.modes([{ f: 520, decay: 0.05, amp: 1 }, { f: 1210, decay: 0.03, amp: 0.4 }], { at, amp: 0.3 }));
  t.filter('lp', 1900);
};
export const lakeLap = (t: Track): void => {
  const d = 9;
  t.noise({ dur: d, f: (x) => 420 + 130 * Math.sin(x * 2.094), q: 0.8, amp: (x) => 0.3 + 0.28 * Math.max(0, Math.sin(x * 2.094)) ** 2 });
  t.scatter(16, 0.2, d - 0.6, (at) => bubbles(t, 3, at, at + 0.25, 230, 0.25));
  t.filter('lp', 1300);
};

const caw = (t: Track, at: number, f: number, d: number, amp: number): void => t.voice({ at, dur: d, f: (x) => f * (1 + 0.16 * bell(d, 0.25, 1)(x)), amp: (x) => amp * bell(d, 0.18, 0.8)(x), formants: [[1050, 5, 1], [1650, 6, 0.8], [2900, 7, 0.3]], rough: 1, breath: 0.75 });
export const crow = (t: Track): void => {
  const f = t.vary(330, 0.14), n = 1 + Math.floor(t.rng() * 3);
  let at = 0;
  for (let i = 0; i < n; i++) { const d = t.vary(0.27, 0.2); caw(t, at, f, d, 1 - i * 0.18); at += d + 0.14 + 0.1 * t.rng(); }
  t.filter('lp', 2600);
};
/** One syllable, and all of it a complaint. */
export const honk = (t: Track): void => {
  const f = t.vary(415, 0.06), d = t.vary(0.26, 0.15);
  caw(t, 0, f, d, 1); caw(t, 0.02, f * 1.52, d * 0.7, 0.45);
  if (t.rng() < 0.45) caw(t, d + 0.07, f * 1.08, d * 0.7, 0.8);
  t.filter('hp', 420); t.filter('lp', 2500);
};
export const owl = (t: Track): void => {
  const f = t.vary(350, 0.06);
  for (const [at, d, a] of [[0, 0.16, 0.7], [0.36, 0.1, 0.5], [0.52, 0.42, 1]] as const) t.tone({ at, dur: d, f: (x) => f * (1 + 0.03 * bell(d, 0.4, 1)(x)), amp: (x) => a * bell(d, 0.35, 1.1)(x) });
  t.noise({ dur: 1, f: 380, q: 5, amp: 0.05 });
};
/** Wood that has carried too much for too long. */
export const creak = (t: Track): void => {
  const d = 0.9;
  let at = 0.02;
  while (at < d) { t.noise({ at, dur: 0.03, f: t.vary(520, 0.08), q: 7, amp: (x) => 1.4 * perc(0.0008, 0.018)(x) }); at += 0.018 + 0.03 * (at / d) + 0.012 * t.rng(); }
  t.filter('lp', 1700);
};
export const farBell = (t: Track): void => { t.modes(plate(t, 164.8, 3.4, BELL, 0.62), { amp: 0.8, attack: 0.012 }); t.filter('lp', 900); };
export const farFrog = (t: Track): void => {
  for (const at of [0, 0.42 + 0.1 * t.rng()]) { let p = 0; t.voice({ at, dur: 0.28, f: t.vary(120, 0.06), formants: [[520, 6, 1], [1100, 8, 0.5]], rough: 0.3, amp: (x) => { p += 27 / 44100; const g = p - Math.floor(p); return bell(0.28, 0.3, 0.8)(x) * (g < 0.5 ? Math.sin(Math.PI * g * 2) : 0); } }); }
  t.filter('lp', 1400);
};
/** Nobody is there. */
export const whisper = (t: Track): void => {
  const d = 1.6;
  for (let i = 0; i < 5; i++) { const at = 0.28 * i + 0.08 * t.rng(), n = 0.2 + 0.14 * t.rng(); t.voice({ at, dur: n, f: 74, amp: bell(n, 0.35, 1), formants: [[t.vary(520, 0.25), 6, 1], [t.vary(1500, 0.2), 7, 0.7], [2600, 7, 0.4]], breath: 5 }); }
  t.noise({ dur: d, f: 420, q: 2, amp: (x) => 0.2 * bell(d, 0.4, 1)(x) });
};
export const drip = (t: Track): void => {
  t.tone({ dur: 0.09, f: glide(900, 1500, 0.05), amp: (x) => perc(0.001, 0.06)(x) });
  t.tone({ at: 0.13, dur: 0.09, f: glide(700, 1200, 0.05), amp: (x) => 0.35 * perc(0.001, 0.06)(x) });
  t.noise({ dur: 0.35, f: 1100, q: 4, amp: (x) => 0.1 * perc(0.002, 0.3)(x) });
};

// ── Hands ──
export const coinClink = (t: Track): void => {
  for (let i = 0; i < 5; i++) { const at = i * 0.043 + 0.02 * t.rng(), f = 1850 + 700 * t.rng(); t.modes([{ f, decay: 0.12, amp: 1 }, { f: f * 1.47, decay: 0.08, amp: 0.7 }, { f: f * 2.3, decay: 0.05, amp: 0.35 }], { at, amp: 0.7 - 0.09 * i }); }
  t.noise({ dur: 0.1, type: 'lp', f: 800, amp: (x) => 0.3 * perc(0.002, 0.05)(x) });
};
export const goodsTake = (t: Track): void => {
  t.noise({ dur: 0.16, f: glide(700, 1500, 0.12), q: 0.8, amp: (x) => 0.7 * bell(0.16, 0.35, 1.3)(x) });
  t.tone({ at: 0.09, dur: 0.1, f: glide(180, 96, 0.04), amp: (x) => 0.8 * perc(0.002, 0.06)(x) });
  t.noise({ at: 0.09, dur: 0.06, type: 'lp', f: 900, amp: (x) => 0.5 * perc(0.002, 0.035)(x) });
};
/** Three bites of something baked last week. */
export const eat = (t: Track): void => {
  for (const [at, a] of [[0, 1], [0.34, 0.8], [0.66, 0.7]] as const) { t.scatter(12, at, at + 0.13, (s) => t.noise({ at: s, dur: 0.014, f: t.vary(1500, 0.35), q: 1.2, amp: (x) => a * (0.4 + 0.6 * t.rng()) * perc(0.0005, 0.009)(x) })); t.noise({ at, dur: 0.12, type: 'lp', f: 620, amp: (x) => 0.7 * a * bell(0.12, 0.3, 1)(x) }); }
};
export const drink = (t: Track): void => {
  t.modes([{ f: 430, decay: 0.07, amp: 1 }, { f: 1130, decay: 0.03, amp: 0.5 }], { amp: 0.7 });
  t.noise({ dur: 0.03, f: 1500, q: 0.8, amp: (x) => 0.8 * perc(0.0008, 0.02)(x) });
  for (const at of [0.14, 0.33, 0.52]) { t.tone({ at, dur: 0.12, f: glide(170, 330, 0.09), amp: (x) => 0.9 * bell(0.12, 0.35, 1)(x) }); t.noise({ at, dur: 0.1, f: 700, q: 1.6, amp: (x) => 0.35 * bell(0.1, 0.4, 1)(x) }); }
};
/** Proud, and private: a low chord that opens, not a fanfare. */
export const learned = (t: Track): void => {
  t.noise({ dur: 0.5, f: glide(500, 1900, 0.45), q: 1.4, amp: (x) => 0.3 * bell(0.5, 0.85, 1.8)(x) });
  for (const [s, at, a] of [[-12, 0.5, 0.5], [-5, 0.5, 0.4], [0, 0.56, 0.42], [4, 0.66, 0.36], [7, 0.76, 0.3]] as const) { const f = note(s, 293.66); t.tone({ at, dur: 1.3, f, amp: (x) => a * Math.min(1, x / 0.03) * Math.exp(-2.6 * x), shape: 1 }); t.modes([{ f: f * 2, decay: 0.7, amp: 0.3 }, { f: f * 3.01, decay: 0.4, amp: 0.12 }], { at, amp: a }); }
  t.tone({ at: 0.5, dur: 0.5, f: glide(105, 58, 0.1), amp: (x) => 0.35 * perc(0.004, 0.34)(x) });
};
/** A new place: an open fifth, far off, and gone. */
export const discovered = (t: Track): void => {
  for (const [s, at, a] of [[-12, 0, 0.5], [-5, 0.18, 0.4], [2, 0.44, 0.26]] as const) t.voice({ at, dur: 1.9 - at, f: note(s, 220), amp: (x) => a * bell(1.9 - at, 0.3, 1.1)(x), formants: [[420, 5, 1], [880, 6, 0.5], [2300, 8, 0.1]], breath: 0.4, rough: 0.05 });
  t.modes(plate(t, 220, 2.2, BELL, 0.6), { amp: 0.12, attack: 0.02 });
};
export const talePaid = (t: Track): void => {
  for (const [s, at, d] of [[-5, 0, 0.5], [0, 0.13, 0.6], [4, 0.26, 0.9], [7, 0.26, 0.9]] as const) { const f = note(s, 293.66); t.pluck({ at, f, dur: d, amp: 0.7, damp: 0.25 }); t.tone({ at, dur: d, f, amp: (x) => 0.3 * perc(0.004, d)(x), shape: 1 }); }
  t.tone({ at: 0.26, dur: 0.4, f: glide(120, 73, 0.08), amp: (x) => 0.6 * perc(0.003, 0.26)(x) });
};

// ── Things ──
export const hen = (t: Track): void => {
  for (const [at, f, d] of [[0, 520, 0.07], [0.12, 540, 0.07], [0.25, 700, 0.24]] as const) t.voice({ at, dur: d, f: (x) => f * (1 + 0.5 * bell(d, 0.4, 1)(x)), amp: bell(d, 0.25, 0.9), formants: [[1100, 5, 1], [2100, 6, 0.5]], rough: 0.6, breath: 0.4 });
  t.scatter(9, 0.2, 0.55, (at) => t.noise({ at, dur: 0.05, f: 900, q: 0.8, amp: (x) => 0.5 * bell(0.05, 0.4, 1.2)(x) }));
};
export const snare = (t: Track): void => {
  for (const [at, a] of [[0, 0.5], [0.12, 0.6], [0.3, 1]] as const) t.modes([{ f: 640, decay: 0.05, amp: 1 }, { f: 1530, decay: 0.05, amp: 0.7 }, { f: 2900, decay: 0.03, amp: 0.3 }], { at, amp: a });
  t.noise({ at: 0.3, dur: 0.04, f: 1700, q: 0.9, amp: (x) => 0.8 * perc(0.0005, 0.02)(x) });
};
export const douse = (t: Track): void => {
  t.noise({ dur: 0.24, type: 'lp', f: glide(2200, 600, 0.2), amp: (x) => 1.2 * bell(0.24, 0.2, 1)(x) });
  bubbles(t, 8, 0.05, 0.3, 330, 0.4);
  t.noise({ at: 0.12, dur: 0.9, f: glide(3300, 1500, 0.8), q: 0.8, amp: (x) => 0.8 * perc(0.02, 0.7)(x) });
};
export const petal = (t: Track): void => {
  t.noise({ dur: 0.06, f: 1500, q: 1, amp: (x) => 0.4 * perc(0.001, 0.03)(x) });
  [0, 3, 10].forEach((s, i) => t.modes([{ f: note(s, 587.33), decay: 0.8, amp: 1 }, { f: note(s, 1174.66) * 1.003, decay: 0.4, amp: 0.3 }], { at: 0.03 + i * 0.09, amp: 0.45, attack: 0.006 }));
};
export const eggsBurn = (t: Track): void => {
  t.noise({ dur: 1.0, type: 'lp', f: (x) => 500 + 1500 * bell(1, 0.2, 1)(x), amp: (x) => 1.1 * bell(1, 0.15, 1.1)(x) });
  for (let i = 0; i < 9; i++) { const at = 0.12 + 0.7 * t.rng(); t.noise({ at, dur: 0.05, f: t.vary(900, 0.3), q: 1.2, amp: (x) => 1.1 * perc(0.0008, 0.03)(x) }); t.tone({ at, dur: 0.05, f: glide(420, 170, 0.03), amp: (x) => 0.6 * perc(0.001, 0.03)(x) }); }
  t.noise({ at: 0.2, dur: 0.5, f: glide(2600, 1500, 0.4), q: 3, amp: (x) => 0.35 * bell(0.5, 0.3, 1.2)(x) });
};
export const crate = (t: Track): void => {
  t.scatter(9, 0, 0.2, (at) => t.noise({ at, dur: 0.03, f: t.vary(560, 0.1), q: 6, amp: (x) => 1.1 * perc(0.0008, 0.018)(x) }));
  for (const at of [0.24, 0.31]) t.modes([{ f: t.vary(290, 0.05), decay: 0.09, amp: 1 }, { f: t.vary(690, 0.05), decay: 0.05, amp: 0.6 }], { at, amp: 1 });
  t.noise({ at: 0.24, dur: 0.06, f: 1200, q: 0.8, amp: (x) => 0.7 * perc(0.0006, 0.03)(x) });
};
/** Laid to rest. For once in the vale, a major third. */
export const graveRest = (t: Track): void => {
  const d = 1.9;
  for (const [f, at, a] of [[98, 0, 0.8], [146.8, 0.1, 0.55], [246.9, 0.5, 0.35]] as const) t.voice({ at, dur: d - at, f, amp: (x) => a * bell(d - at, 0.3, 1)(x), formants: [[430, 5, 1], [840, 6, 0.5], [2300, 8, 0.1]], breath: 0.5, rough: 0.05 });
  for (let i = 0; i < 4; i++) knock(t, 0.05 * i, 0.2, 0.7);
};

// ── Feet that are not boots ──
/** Eight of them. Never one step, always a handful. */
export const stepSkitter = (t: Track): void => {
  for (let i = 0; i < 3; i++) t.modes([{ f: t.vary(1250, 0.2), decay: 0.014, amp: 1 }, { f: t.vary(2300, 0.2), decay: 0.008, amp: 0.5 }], { at: i * 0.026 + 0.012 * t.rng(), amp: 0.6 + 0.4 * t.rng() });
  t.noise({ dur: 0.07, f: 1500, q: 0.8, amp: (x) => 0.2 * bell(0.07, 0.4, 1)(x) });
};
export const stepPaw = (t: Track): void => {
  t.tone({ dur: 0.07, f: glide(t.vary(88, 0.12), 52, 0.03), amp: (x) => 0.8 * perc(0.004, 0.045)(x) });
  t.noise({ dur: 0.09, f: t.vary(1000, 0.2), q: 0.7, amp: (x) => 0.32 * bell(0.09, 0.3, 1.2)(x) });
};
export const stepWet = (t: Track): void => {
  t.noise({ dur: 0.1, f: glide(t.vary(1100, 0.15), 480, 0.07), q: 0.9, amp: (x) => 0.7 * bell(0.1, 0.2, 1.2)(x) });
  t.tone({ at: 0.03, dur: 0.05, f: glide(260, 430, 0.04), amp: (x) => 0.35 * bell(0.05, 0.4, 1)(x) });
  t.tone({ dur: 0.07, f: glide(110, 60, 0.03), amp: (x) => 0.5 * perc(0.003, 0.04)(x) });
};
export const stepBone = (t: Track): void => {
  knock(t, 0, 0.7, t.vary(0.8, 0.1));
  knock(t, t.vary(0.05, 0.3), 0.3, 1.1);
  t.noise({ dur: 0.05, f: 900, q: 0.8, amp: (x) => 0.35 * perc(0.002, 0.03)(x) });
};
/** An iron shoe: a knock with a hollow behind it, and the weight that comes down with it. */
export const stepHoof = (t: Track): void => {
  t.tone({ dur: 0.05, f: glide(t.vary(620, 0.08), 430, 0.02), amp: (x) => 0.42 * perc(0.002, 0.018)(x) });
  t.tone({ dur: 0.09, f: glide(t.vary(118, 0.1), 62, 0.04), amp: (x) => 0.85 * perc(0.003, 0.045)(x) });
  t.noise({ dur: 0.06, f: t.vary(1500, 0.15), q: 0.8, amp: (x) => 0.3 * bell(0.06, 0.2, 1.2)(x) });
};
/** Through the nose, with loose lips. Said to mean contentment. */
export const horseSnort = (t: Track): void => {
  const d = 0.62; let p = 0;
  t.noise({ dur: d, f: (x) => 780 - 380 * (x / d), q: 1.1, amp: (x) => { p += (31 - 15 * (x / d)) / 44100; return 0.8 * bell(d, 0.16, 0.8)(x) * (0.45 + 0.55 * Math.abs(Math.sin(p * Math.PI))); } });
  t.tone({ dur: 0.3, f: glide(t.vary(96, 0.08), 70, 0.25), amp: (x) => 0.35 * bell(0.3, 0.2, 1)(x) });
};
