import { BELL, bell, glide, perc, plate, type Curve, type Track } from '../dsp.ts';

/**
 * Throats, jaws and joints of Briarvale. Heard hundreds of times in an evening, so: short, low,
 * dry, and a different take each time. Nothing here sings except the wolf, and it only does so
 * when it calls the pack.
 */
export type Formants = readonly (readonly [number, number, number])[];
const MAW: Formants = [[470, 4, 1], [1080, 5, 0.6], [2250, 6, 0.22]], SNOUT: Formants = [[360, 4, 1], [880, 5, 0.7], [1900, 5, 0.3]], POUCH: Formants = [[560, 6, 1], [1180, 8, 0.6], [2100, 8, 0.12]];
const SMALL: Formants = [[880, 5, 1], [1850, 6, 0.6], [3100, 7, 0.25]], MAN: Formants = [[660, 5, 1], [1100, 6, 0.65], [2500, 7, 0.28]], TOMB: Formants = [[390, 5, 1], [760, 6, 0.5], [2100, 7, 0.1]];
const env = (c: Curve, x: number): number => (typeof c === 'number' ? c : c(x));
/** A slow flutter on the breath, from deep in the chest: what makes a growl of a hum. */
export const growl = (t: Track, o: { at?: number; dur: number; f: Curve; amp: Curve; formants: Formants; flutter: number; depth?: number; breath?: number }): void => {
  const k = o.depth ?? 0.6, ph = t.rng() * 6;
  t.voice({ at: o.at ?? 0, dur: o.dur, f: o.f, formants: o.formants, rough: 1, breath: o.breath ?? 0.35, amp: (x) => env(o.amp, x) * (1 - k * (0.5 + 0.5 * Math.sin(x * o.flutter * 6.283 + ph))) });
};
export const teeth = (t: Track, at: number, amp: number): void => {
  t.noise({ at, dur: 0.03, f: t.vary(2500, 0.12), q: 1.4, amp: (x) => amp * perc(0.0004, 0.014)(x) });
  t.modes([{ f: t.vary(1350, 0.08), decay: 0.024, amp: 1 }, { f: t.vary(2650, 0.08), decay: 0.014, amp: 0.6 }], { at, amp: amp * 0.7 });
};
/** Dry bones knocking together. */
export const knock = (t: Track, at: number, amp: number, pitch = 1): void => t.modes([{ f: t.vary(620 * pitch, 0.18), decay: 0.034, amp: 1 }, { f: t.vary(1420 * pitch, 0.15), decay: 0.02, amp: 0.7 }, { f: t.vary(2750 * pitch, 0.12), decay: 0.011, amp: 0.35 }], { at, amp });
/** Chitin: clicks too fast to count. */
export const clicks = (t: Track, n: number, from: number, to: number, f: number, amp: number): void => {
  for (let i = 0; i < n; i++) { const u = i / n, at = from + (to - from) * (u + (t.rng() - 0.5) * 0.35 / n); t.modes([{ f: t.vary(f, 0.12), decay: 0.013, amp: 1 }, { f: t.vary(f * 1.63, 0.1), decay: 0.008, amp: 0.5 }], { at: Math.max(0, at), amp: amp * (0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, u * 1.2 + 0.1))) }); }
};

export const barkBoar = (t: Track): void => {
  const f = t.vary(88, 0.1);
  for (const [at, d, a] of [[0, 0.13, 0.8], [0.15, 0.2, 1]] as const) growl(t, { at, dur: d, f: glide(f * 1.25, f * 0.8, d), amp: (x) => a * bell(d, 0.2, 0.9)(x), formants: SNOUT, flutter: 31, breath: 0.7 });
  t.voice({ at: 0.2, dur: 0.16, f: glide(430, 610, 0.12), amp: (x) => 0.35 * bell(0.16, 0.4, 1.5)(x), formants: SMALL, rough: 0.8, breath: 0.5 });
  t.drive(1.7);
};
export const barkWolf = (t: Track): void => {
  const f = t.vary(92, 0.1), d = 0.44;
  growl(t, { dur: d, f: (x) => f * (1 + 0.5 * (x / d)), amp: bell(d, 0.7, 0.9), formants: MAW, flutter: 27 });
  t.voice({ at: d - 0.06, dur: 0.11, f: glide(330, 190, 0.09), amp: (x) => 1.2 * perc(0.006, 0.08)(x), formants: MAW, rough: 0.9, breath: 0.4 });
  teeth(t, d + 0.03, 0.25);
  t.drive(1.7);
};
/** The one long note in the vale. It breaks at the top and sinks. */
const howlNote = (t: Track, at: number, d: number, base: number, amp: number): void => {
  const f = (x: number): number => base * (0.62 + 0.38 * Math.min(1, x / (d * 0.22)) - 0.26 * Math.max(0, (x - d * 0.62) / (d * 0.38)) ** 1.6) * (1 + 0.012 * Math.sin(x * 34) * Math.min(1, x * 2));
  const a = (x: number): number => Math.min(1, x / (d * 0.18)) * (x > d * 0.6 ? Math.max(0, 1 - (x - d * 0.6) / (d * 0.4)) ** 1.2 : 1);
  t.voice({ at, dur: d, f, amp: (x) => amp * a(x), formants: [[520, 6, 1], [980, 7, 0.45], [2500, 8, 0.08]], rough: 0.12, breath: 0.16 });
  t.tone({ at, dur: d, f, amp: (x) => amp * 0.35 * a(x) });
};
export const howl = (t: Track): void => { howlNote(t, 0, 1.34, 470, 1); growl(t, { dur: 0.22, f: 110, amp: bell(0.22, 0.4, 1), formants: MAW, flutter: 24 }); };
/** The answer, from the trees. */
export const howlAnswer = (t: Track): void => {
  howlNote(t, 0, 1.5, t.vary(415, 0.03), 0.7);
  howlNote(t, 0.28, 1.4, t.vary(530, 0.03), 0.55);
  howlNote(t, 0.5, 1.3, t.vary(350, 0.03), 0.5);
  t.filter('lp', 1100);
};
export const barkBear = (t: Track): void => {
  const d = 0.9, f = t.vary(66, 0.06);
  growl(t, { dur: d, f: (x) => f * (1 + 0.55 * bell(d, 0.35, 1)(x)), amp: bell(d, 0.3, 0.8), formants: [[430, 4, 1], [860, 5, 0.65], [2000, 6, 0.2]], flutter: 21, depth: 0.45, breath: 0.4 });
  t.voice({ dur: d, f: (x) => f * 1.98 * (1 + 0.5 * bell(d, 0.35, 1)(x)), amp: (x) => 0.45 * bell(d, 0.32, 1)(x), formants: MAW, rough: 1, breath: 0.5 });
  t.noise({ dur: d, f: 520, q: 1, amp: (x) => 0.25 * bell(d, 0.35, 1.2)(x) });
  t.drive(2.1);
};
/** Breath drawn in while the arm goes up. Ends with the bar. */
export const bearWind = (t: Track): void => {
  const d = 1.4;
  growl(t, { dur: d, f: (x) => 58 + 40 * (x / d) ** 1.5, amp: (x) => 0.25 + 0.75 * (x / d) ** 1.4, formants: MAW, flutter: 19, breath: 0.55 });
  t.noise({ dur: d, f: (x) => 320 + 420 * (x / d) ** 2, q: 1.4, amp: (x) => 0.35 * (x / d) ** 1.5 });
  t.drive(1.6);
};
export const croak = (t: Track, at: number, d: number, f: number, rate: number, amp: number): void => {
  let p = 0;
  // A pouch lets the air go in gulps; the gulps slow down as it empties.
  t.voice({ at, dur: d, f: (x) => f * (1 + 0.18 * bell(d, 0.3, 1)(x)), formants: POUCH, rough: 0.35, breath: 0.12, amp: (x) => { p += (rate * (1 - 0.4 * (x / d))) / 44100; const g = p - Math.floor(p); return amp * bell(d, 0.25, 0.7)(x) * (g < 0.5 ? Math.sin(Math.PI * g * 2) ** 0.7 : 0); } });
};
export const barkBogling = (t: Track): void => {
  croak(t, 0, t.vary(0.34, 0.15), t.vary(168, 0.12), 34, 1);
  t.tone({ dur: 0.08, f: glide(210, 120, 0.05), amp: (x) => 0.25 * perc(0.004, 0.05)(x) });
  t.drive(1.5);
};
export const barkMudwallow = (t: Track): void => {
  croak(t, 0, 0.95, 84, 21, 1);
  croak(t, 0.03, 0.9, 112, 21, 0.45);
  t.tone({ dur: 0.8, f: 78, amp: (x) => 0.1 * bell(0.8, 0.3, 1)(x) });
  t.drive(2);
};
/** The throat sac fills: ends with the bar. */
export const mudGather = (t: Track): void => {
  const d = 1.6;
  croak(t, 0, d, 62, 15, 0.9);
  t.noise({ dur: d, type: 'lp', f: (x) => 260 + 520 * (x / d) ** 2, amp: (x) => 0.9 * (x / d) ** 1.6 });
  bubbles(t, 22, 0.1, d - 0.1, 190, 0.5);
  t.drive(1.6);
};
/** Air through water: short rising whistles, low ones slower. */
export const bubbles = (t: Track, n: number, from: number, to: number, f: number, amp: number): void =>
  t.scatter(n, from, to, (at) => { const g = f * (0.7 + 1.6 * t.rng()), d = Math.min(0.09, 16 / g); t.tone({ at, dur: d, f: glide(g, g * 1.75, d), amp: (x) => amp * (0.4 + 0.6 * t.rng()) * bell(d, 0.3, 1)(x) }); });

const chatter = (t: Track, f: number, list: readonly (readonly [number, number, number])[], formants: Formants): void => {
  for (const [at, d, up] of list) t.voice({ at, dur: d, f: glide(t.vary(f * up, 0.06), t.vary(f, 0.06), d), amp: bell(d, 0.25, 0.9), formants, rough: 0.55, breath: 0.3 });
};
export const barkBurrowkin = (t: Track): void => {
  chatter(t, 260, [[0, 0.09, 1.3], [0.1, 0.08, 0.9], [0.2, 0.15, 1.5]], SMALL);
  t.noise({ at: 0.02, dur: 0.25, f: 3000, q: 1.2, amp: (x) => 0.1 * bell(0.25, 0.4, 1)(x) });
  t.drive(1.5);
};
export const barkTallowick = (t: Track): void => {
  chatter(t, 138, [[0, 0.16, 1.2], [0.19, 0.13, 0.95], [0.35, 0.42, 1.45]], [[640, 5, 1], [1300, 6, 0.6], [2600, 7, 0.22]]);
  t.tone({ at: 0.35, dur: 0.4, f: 69, amp: (x) => 0.25 * bell(0.4, 0.2, 1)(x) });
  t.drive(1.9);
};
export const barkSpider = (t: Track): void => {
  clicks(t, 13, 0, t.vary(0.3, 0.15), t.vary(2100, 0.1), 0.8);
  t.noise({ dur: 0.34, f: glide(1500, 2600, 0.3), q: 1.3, amp: (x) => 0.4 * bell(0.34, 0.6, 1.4)(x) });
};
export const barkSilkmother = (t: Track): void => {
  const d = 0.95;
  clicks(t, 24, 0, 0.7, 1150, 0.9);
  t.noise({ dur: d, f: (x) => 900 + 1300 * bell(d, 0.45, 1)(x), q: 1.5, amp: (x) => 0.9 * bell(d, 0.45, 1.1)(x) });
  growl(t, { dur: d, f: 71, amp: (x) => 0.9 * bell(d, 0.4, 1)(x), formants: MAW, flutter: 38, depth: 0.8, breath: 0.8 });
  t.drive(1.7);
};
/** Up on the hind legs, everything open. Ends with the bar. */
export const spiderRear = (t: Track): void => {
  const d = 1.5;
  t.noise({ dur: d, f: (x) => 700 + 1900 * (x / d) ** 1.8, q: 1.7, amp: (x) => 0.2 + 0.8 * (x / d) ** 1.6 });
  growl(t, { dur: d, f: (x) => 64 + 34 * (x / d), amp: (x) => 0.7 * (0.3 + 0.7 * x / d), formants: MAW, flutter: 33, depth: 0.85, breath: 0.6 });
  clicks(t, 34, 0.1, d - 0.05, 1350, 0.45);
  t.drive(1.4);
};
/** Dozens, small, all at once. */
export const brood = (t: Track): void => {
  t.noise({ dur: 0.3, type: 'lp', f: glide(2100, 500, 0.25), amp: (x) => 0.9 * perc(0.004, 0.2)(x) });
  for (let i = 0; i < 7; i++) clicks(t, 9, 0.1 + i * 0.11 * t.rng() + i * 0.07, 0.34 + i * 0.13, 2300 + 260 * i, 0.4);
  t.noise({ at: 0.1, dur: 0.9, f: 2700, q: 1.2, amp: (x) => 0.24 * bell(0.9, 0.3, 1.2)(x) });
};
export const barkBandit = (t: Track): void => {
  const f = t.vary(128, 0.12), d = t.vary(0.26, 0.2);
  t.voice({ dur: d, f: (x) => f * (1 + 0.4 * bell(d, 0.3, 1)(x)), amp: bell(d, 0.16, 0.8), formants: t.rng() < 0.5 ? MAN : [[470, 5, 1], [1750, 6, 0.5], [2500, 7, 0.3]], rough: 0.55, breath: 0.2 });
  t.drive(1.5);
};
/** "Ha." Twice. He has done this before. */
export const barkRusk = (t: Track): void => {
  for (const [at, f, a] of [[0, 132, 0.8], [0.2, 118, 1], [0.42, 98, 0.9]] as const) t.voice({ at, dur: 0.19, f: glide(f * 1.2, f * 0.85, 0.17), amp: (x) => a * bell(0.19, 0.18, 0.8)(x), formants: MAN, rough: 0.5, breath: 0.35 });
  t.drive(1.6);
};
export const barkSkeleton = (t: Track): void => {
  let at = 0;
  for (let i = 0; i < 9; i++) { knock(t, at, 0.5 + 0.5 * Math.sin((Math.PI * (i + 1)) / 9), 0.9 + 0.3 * t.rng()); at += 0.028 + 0.03 * t.rng(); }
  t.noise({ dur: 0.45, f: 620, q: 1.8, amp: (x) => 0.35 * bell(0.45, 0.5, 1.2)(x) });
};
export const barkWight = (t: Track): void => {
  const d = 0.85;
  t.voice({ dur: d, f: glide(t.vary(98, 0.05), 62, d), amp: bell(d, 0.4, 1), formants: TOMB, rough: 0.6, breath: 1.4 });
  t.noise({ dur: d, f: (x) => 700 + 500 * bell(d, 0.5, 1)(x), q: 3, amp: (x) => 0.5 * bell(d, 0.5, 1.2)(x) });
  t.modes(plate(t, 233, 0.7, [1, 1.06, 2.02], 0.6), { at: 0.1, amp: 0.1, attack: 0.05 });
};
/** Three voices that are not together, and an empty suit of armour around them. */
export const barkKing = (t: Track): void => {
  const d = 1.35;
  for (const [f, at, a] of [[58, 0, 1], [87.5, 0.05, 0.6], [61.5, 0.11, 0.6]] as const) t.voice({ at, dur: d - 0.12, f: (x) => f * (1 + 0.16 * bell(d, 0.25, 1)(x)), amp: (x) => a * bell(d - 0.12, 0.22, 0.8)(x), formants: TOMB, rough: 0.55, breath: 0.45 });
  t.modes(plate(t, 110, 1.4, BELL, 0.7), { amp: 0.22, attack: 0.01 });
  t.noise({ dur: d, f: 420, q: 1, amp: (x) => 0.3 * bell(d, 0.3, 1)(x) });
  for (let i = 0; i < 5; i++) knock(t, 0.7 + i * 0.07 + 0.03 * t.rng(), 0.22, 0.7);
  t.drive(1.9);
};

// ── How they end ──
const drop = (t: Track, at: number, k: number): void => {
  t.tone({ at, dur: 0.4, f: glide(98, 42, 0.1), amp: (x) => k * perc(0.003, 0.24)(x) });
  t.noise({ at, dur: 0.24, type: 'lp', f: glide(1500, 320, 0.16), amp: (x) => 0.8 * k * perc(0.003, 0.15)(x) });
};
export const deathBeast = (t: Track): void => {
  t.voice({ dur: 0.34, f: glide(t.vary(310, 0.15), 130, 0.3), amp: bell(0.34, 0.12, 1), formants: MAW, rough: 0.7, breath: 0.4 });
  growl(t, { at: 0.24, dur: 0.4, f: glide(96, 58, 0.4), amp: (x) => 0.6 * bell(0.4, 0.2, 1.1)(x), formants: SNOUT, flutter: 17, breath: 0.8 });
  drop(t, 0.4, 1); t.drive(1.6);
};
export const deathFrog = (t: Track): void => {
  croak(t, 0, 0.42, t.vary(205, 0.12), 26, 0.9);
  bubbles(t, 9, 0.3, 0.8, 240, 0.4);
  drop(t, 0.34, 0.8);
  t.noise({ at: 0.34, dur: 0.14, f: 900, q: 0.8, amp: (x) => 0.7 * perc(0.002, 0.09)(x) });
  t.drive(1.5);
};
export const deathSmall = (t: Track): void => {
  t.voice({ dur: 0.32, f: glide(t.vary(520, 0.12), 210, 0.3), amp: bell(0.32, 0.12, 1), formants: SMALL, rough: 0.7, breath: 0.35 });
  drop(t, 0.32, 0.7);
  t.drive(1.4);
};
export const deathSpider = (t: Track): void => {
  t.noise({ dur: 0.4, f: glide(2900, 900, 0.36), q: 2, amp: (x) => 0.9 * bell(0.4, 0.14, 1)(x) });
  clicks(t, 14, 0.04, 0.6, 1500, 0.8);
  // Legs folding in.
  for (let i = 0; i < 5; i++) t.noise({ at: 0.34 + i * 0.05 + 0.02 * t.rng(), dur: 0.05, f: t.vary(780, 0.2), q: 1, amp: (x) => 0.9 * perc(0.0008, 0.03)(x) });
  drop(t, 0.4, 0.6); t.drive(1.4);
};
export const deathBones = (t: Track): void => {
  t.voice({ dur: 0.5, f: glide(110, 54, 0.5), amp: bell(0.5, 0.2, 1.1), formants: TOMB, rough: 0.5, breath: 1.4 });
  for (let i = 0; i < 17; i++) { const u = i / 17; knock(t, 0.16 + 0.75 * u ** 1.5 + 0.03 * t.rng(), (1 - 0.7 * u) * (0.6 + 0.5 * t.rng()), 0.7 + 0.6 * t.rng()); }
  drop(t, 0.3, 0.55);
};
export const deathKing = (t: Track): void => {
  const d = 1.8;
  for (const [f, a] of [[74, 1], [111.6, 0.6], [55.4, 0.8]] as const) t.voice({ dur: d, f: glide(f, f * 0.42, d), amp: (x) => a * bell(d, 0.12, 0.9)(x), formants: TOMB, rough: 0.8, breath: 0.7 });
  t.modes(plate(t, 73.4, 2.6, BELL, 0.74), { at: 0.86, amp: 0.7 });
  t.tone({ at: 0.86, dur: 1, f: glide(96, 34, 0.22), amp: (x) => 0.9 * perc(0.004, 0.7)(x) });
  t.noise({ at: 0.86, dur: 1.2, type: 'lp', f: glide(2300, 260, 0.7), amp: (x) => 1.1 * perc(0.003, 0.6)(x) });
  for (let i = 0; i < 20; i++) knock(t, 0.9 + 1.1 * (i / 20) ** 1.4 + 0.04 * t.rng(), 0.55 * (1 - i / 24), 0.6 + 0.5 * t.rng());
  t.drive(2);
};
/** Something that small should sound almost sorry for itself. */
export const bite = (t: Track): void => {
  t.noise({ dur: 0.12, f: glide(700, 1700, 0.1), q: 1.2, amp: (x) => 0.45 * bell(0.12, 0.7, 1.5)(x) });
  teeth(t, 0.085, 1); teeth(t, 0.1, 0.5);
  t.tone({ at: 0.085, dur: 0.06, f: glide(260, 120, 0.03), amp: (x) => 0.5 * perc(0.001, 0.035)(x) });
};
