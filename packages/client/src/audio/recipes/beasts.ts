import { bell, BELL, glide, GLASS, perc, plate, swell, type Curve, type Track } from '../dsp.ts';
import { bubbles, knock } from './throats.ts';

/**
 * Voices of the bestiary from level 8 up: the dead, the shades of the Gloam, dragons, great birds.
 * Every family has one thing nobody else does. The dead breathe in where others breathe out; shades
 * run backward; dragons have two throats a fifth apart; birds are all edge and no chest.
 */
type Formants = readonly (readonly [number, number, number])[];
const HOLLOW: Formants = [[410, 5, 1], [820, 6, 0.5], [2200, 7, 0.14]], GULLET: Formants = [[300, 4, 1], [690, 5, 0.65], [1700, 5, 0.25]], SCREAM: Formants = [[980, 5, 0.8], [1900, 6, 1], [3300, 7, 0.45]], AH: Formants = [[690, 7, 1], [1120, 8, 0.6], [2600, 9, 0.2]], OO: Formants = [[350, 8, 1], [720, 9, 0.4], [2300, 9, 0.08]];
const env = (c: Curve, x: number): number => (typeof c === 'number' ? c : c(x));
const flutter = (t: Track, o: { at?: number; dur: number; f: Curve; amp: Curve; formants: Formants; rate: number; depth?: number; breath?: number; rough?: number }): void => {
  const k = o.depth ?? 0.6, ph = t.rng() * 6;
  t.voice({ at: o.at ?? 0, dur: o.dur, f: o.f, formants: o.formants, rough: o.rough ?? 1, breath: o.breath ?? 0.35, amp: (x) => env(o.amp, x) * (1 - k * (0.5 + 0.5 * Math.sin(x * o.rate * 6.283 + ph))) });
};
const thud = (t: Track, at: number, k: number, f = 90): void => {
  t.tone({ at, dur: 0.6, f: glide(f, f * 0.4, 0.14), amp: (x) => k * perc(0.003, 0.32)(x) });
  t.noise({ at, dur: 0.4, type: 'lp', f: glide(1700, 280, 0.25), amp: (x) => 0.9 * k * perc(0.003, 0.24)(x) });
};

// ── The dead ──
/** Air going the wrong way through a throat that is not all there. */
export const barkGhoul = (t: Track): void => {
  const d = 0.5, f = t.vary(210, 0.12);
  t.noise({ dur: 0.2, f: glide(900, 2100, 0.2), q: 2.2, amp: (x) => 0.6 * swell(0.2, 4)(x) });
  flutter(t, { at: 0.16, dur: d, f: (x) => f * (1 + 0.55 * bell(d, 0.25, 1)(x)), amp: bell(d, 0.2, 0.9), formants: SCREAM, rate: 34, breath: 0.8 });
  t.voice({ at: 0.17, dur: d, f: (x) => f * 0.5 * (1 + 0.4 * bell(d, 0.3, 1)(x)), amp: (x) => 0.7 * bell(d, 0.3, 1)(x), formants: HOLLOW, rough: 1, breath: 0.3 });
  t.drive(1.9);
};
export const painGhoul = (t: Track): void => { const d = 0.17; t.voice({ dur: d, f: glide(t.vary(330, 0.15), 200, d), amp: bell(d, 0.15, 1), formants: SCREAM, rough: 1, breath: 0.7 }); t.drive(1.6); };
export const deathGhoul = (t: Track): void => {
  flutter(t, { dur: 0.55, f: glide(t.vary(360, 0.1), 95, 0.5), amp: bell(0.55, 0.1, 1), formants: SCREAM, rate: 26, breath: 0.9 });
  t.noise({ at: 0.4, dur: 0.6, f: glide(1500, 500, 0.5), q: 1.6, amp: (x) => 0.4 * bell(0.6, 0.15, 1.4)(x) });
  thud(t, 0.42, 0.8); for (let i = 0; i < 4; i++) knock(t, 0.46 + i * 0.06 * (1 + t.rng()), 0.3, 0.8);
  t.drive(1.6);
};
/** There is a good deal of water in the way. */
export const barkDrowned = (t: Track): void => {
  const d = 0.85, f = t.vary(86, 0.08);
  flutter(t, { dur: d, f: (x) => f * (1 + 0.3 * bell(d, 0.35, 1)(x)), amp: bell(d, 0.35, 0.9), formants: GULLET, rate: 13, depth: 0.85, breath: 0.4 });
  bubbles(t, 16, 0.05, d, 210, 0.55);
  t.noise({ dur: d, type: 'lp', f: (x) => 420 + 380 * bell(d, 0.4, 1)(x), amp: (x) => 0.45 * bell(d, 0.4, 1.1)(x) });
  t.drive(1.7);
};
export const painDrowned = (t: Track): void => { const d = 0.22; flutter(t, { dur: d, f: glide(130, 82, d), amp: bell(d, 0.2, 1), formants: GULLET, rate: 22, breath: 0.5 }); bubbles(t, 5, 0, d, 320, 0.5); t.drive(1.5); };
export const deathDrowned = (t: Track): void => {
  flutter(t, { dur: 0.8, f: glide(112, 48, 0.8), amp: bell(0.8, 0.12, 1), formants: GULLET, rate: 11, depth: 0.9, breath: 0.5 });
  thud(t, 0.5, 1); t.noise({ at: 0.5, dur: 0.5, type: 'lp', f: glide(2600, 500, 0.35), amp: (x) => 0.9 * perc(0.004, 0.32)(x) });
  bubbles(t, 20, 0.45, 1.25, 260, 0.5); t.drive(1.6);
};
/** Two men and most of a third, one breath between them. */
export const barkHulk = (t: Track): void => {
  const d = 1.15;
  for (const [f, at, a, m] of [[54, 0, 1, GULLET], [83, 0.07, 0.7, HOLLOW], [168, 0.22, 0.35, AH]] as const) flutter(t, { at, dur: d - at, f: (x) => f * (1 + 0.35 * bell(d, 0.3, 1)(x)), amp: (x) => a * bell(d - at, 0.3, 0.9)(x), formants: m, rate: 9 + f / 20, depth: 0.5, breath: 0.35 });
  t.noise({ dur: d, f: 380, q: 1, amp: (x) => 0.3 * bell(d, 0.3, 1.2)(x) }); t.drive(2.1);
};
/** Under a helm, and a long way under. */
export const barkRevenant = (t: Track): void => {
  const d = 0.95;
  t.voice({ dur: d, f: (x) => 88 * (1 + 0.14 * bell(d, 0.2, 1)(x)), amp: bell(d, 0.2, 0.9), formants: HOLLOW, rough: 0.6, breath: 0.8 });
  t.modes(plate(t, 196, 0.8, [1, 1.51, 2.02, 2.9, 4.1], 0.6), { amp: 0.32, attack: 0.02 });
  t.noise({ dur: d, f: (x) => 900 + 700 * bell(d, 0.4, 1)(x), q: 4, amp: (x) => 0.35 * bell(d, 0.45, 1.3)(x) }); t.drive(1.7);
};
export const deathRevenant = (t: Track): void => {
  t.voice({ dur: 1.0, f: glide(104, 40, 1), amp: bell(1, 0.1, 1), formants: HOLLOW, rough: 0.7, breath: 1.3 });
  for (const [at, f, a] of [[0.42, 180, 1], [0.6, 266, 0.7], [0.72, 340, 0.5], [0.95, 420, 0.35]] as const) t.modes(plate(t, t.vary(f, 0.06), 0.5, [1, 1.51, 2.41, 3.36, 4.93], 0.62), { at, amp: 0.55 * a });
  thud(t, 0.42, 1.1, 100); t.noise({ at: 0.9, dur: 0.7, f: glide(700, 2400, 0.7), q: 3, amp: (x) => 0.3 * bell(0.7, 0.3, 1.4)(x) }); t.drive(1.8);
};
/** A sentence passed on somebody, in a very cold room. */
export const barkRegent = (t: Track): void => {
  const d = 1.5;
  for (const [f, at, a] of [[73.4, 0, 1], [110, 0.05, 0.6], [77.8, 0.12, 0.5]] as const) t.voice({ at, dur: d - at, f: (x) => f * (1 + 0.1 * bell(d, 0.22, 1)(x)), amp: (x) => a * bell(d - at, 0.2, 0.8)(x), formants: OO, rough: 0.35, breath: 0.7 });
  t.modes(plate(t, 740, 1.5, GLASS, 0.72), { amp: 0.24, at: 0.02, attack: 0.03 }); t.modes(plate(t, 1108, 1.2, GLASS, 0.7), { amp: 0.14, at: 0.24, attack: 0.02 });
  t.noise({ dur: d, f: (x) => 2600 + 900 * Math.sin(x * 5), q: 2, amp: (x) => 0.16 * bell(d, 0.5, 1)(x) }); t.drive(1.6);
};
export const deathRegent = (t: Track): void => {
  const d = 2.0;
  for (const [f, a] of [[92.5, 1], [138.6, 0.6], [55, 0.8]] as const) t.voice({ dur: d, f: glide(f, f * 0.45, d), amp: (x) => a * bell(d, 0.1, 0.9)(x), formants: HOLLOW, rough: 0.6, breath: 0.8 });
  t.scatter(34, 0.5, 2.1, (at, i) => t.modes(plate(t, 900 + 2600 * t.rng(), 0.35, GLASS, 0.6), { at, amp: 0.3 * (1 - i / 44) })); thud(t, 0.8, 1.1, 88); t.drive(1.7);
};

// ── The Gloam ──
/** Heard twice: a whisper that has already ended, and then the breath before it. */
export const barkShade = (t: Track): void => {
  const d = 0.8;
  t.noise({ dur: d, f: (x) => 700 + 1500 * (x / d) ** 2, q: 2.6, amp: (x) => 0.9 * swell(d, 3.4)(x) });
  t.voice({ dur: d, f: (x) => 150 + 60 * (x / d), amp: (x) => 0.8 * swell(d, 3)(x) * (0.7 + 0.3 * Math.sin(x * 58)), formants: OO, rough: 0.3, breath: 1.5 });
  t.tone({ dur: d, f: (x) => 233 - 14 * (x / d), amp: (x) => 0.18 * swell(d, 2.6)(x) });
};
export const painShade = (t: Track): void => { const d = 0.24; t.noise({ dur: d, f: glide(2600, 900, d), q: 3, amp: (x) => 0.8 * bell(d, 0.2, 1.2)(x) }); t.voice({ dur: d, f: glide(420, 250, d), amp: (x) => 0.6 * bell(d, 0.2, 1)(x), formants: OO, rough: 0.2, breath: 1.4 }); };
export const deathShade = (t: Track): void => {
  const d = 1.2;
  t.voice({ dur: d, f: glide(260, 88, d), amp: bell(d, 0.12, 1.1), formants: AH, rough: 0.2, breath: 1.6 });
  t.noise({ dur: d, f: glide(3000, 380, d), q: 1.8, amp: (x) => 0.8 * bell(d, 0.25, 1.2)(x) }); t.scatter(12, 0.3, 1.1, (at) => t.modes(plate(t, 1200 + 1800 * t.rng(), 0.16, GLASS, 0.6), { at, amp: 0.16 }));
};
/** No throat: just the click of far too many teeth, then a purr that gets closer without moving. */
export const barkStalker = (t: Track): void => {
  const d = 0.7;
  for (let i = 0; i < 9; i++) t.modes([{ f: t.vary(2300, 0.15), decay: 0.012, amp: 1 }, { f: t.vary(3900, 0.12), decay: 0.007, amp: 0.5 }], { at: 0.02 * i * (1 + 0.4 * t.rng()), amp: 0.5 });
  flutter(t, { at: 0.12, dur: d, f: (x) => 64 + 40 * (x / d), amp: (x) => 0.3 + 0.9 * swell(d, 2.6)(x) - 0.3 * (x / d), formants: HOLLOW, rate: 24, depth: 0.8, breath: 0.9 });
  t.noise({ at: 0.12, dur: d, f: (x) => 800 + 1700 * (x / d) ** 2, q: 1.8, amp: (x) => 0.5 * swell(d, 3)(x) }); t.drive(1.5);
};
/** Everybody it has eaten the light of, humming. */
export const barkEater = (t: Track): void => {
  const d = 1.1;
  flutter(t, { dur: d, f: (x) => 58 * (1 + 0.5 * bell(d, 0.4, 1)(x)), amp: bell(d, 0.35, 0.9), formants: GULLET, rate: 16, depth: 0.7, breath: 0.6 });
  for (const [f, at] of [[659, 0.2], [880, 0.34], [987, 0.5]] as const) t.modes(plate(t, f, 0.5, BELL, 0.6), { at, amp: 0.09 }); t.noise({ dur: d, f: 520, q: 1.4, amp: (x) => 0.35 * bell(d, 0.45, 1.2)(x) }); t.drive(1.8);
};
/** The last chord of an evening hymn, everybody a little off and nobody breathing. */
const chord = (t: Track, d: number, list: readonly number[], amp: number, bend: number): void => { for (const [i, f] of list.entries()) t.voice({ at: 0.015 * i, dur: d, f: (x) => f * (1 + bend * (x / d) + 0.006 * Math.sin(x * (28 + i * 3) + i)), amp: (x) => amp * bell(d, 0.3 + 0.03 * i, 0.8)(x) / Math.sqrt(list.length), formants: i % 2 ? AH : OO, rough: 0.06, breath: 0.25 }); };
export const barkChoir = (t: Track): void => { chord(t, 1.4, [146.8, 220, 233.1, 293.7, 349.2, 370], 1, 0.03); };
export const painChoir = (t: Track): void => { chord(t, 0.32, [311, 329.6, 440, 466], 0.9, -0.12); };
export const deathChoir = (t: Track): void => { chord(t, 1.9, [440, 415.3, 329.6, 311.1, 233.1, 146.8], 1, -0.5); t.noise({ at: 0.9, dur: 1, f: glide(1400, 300, 1), q: 1.4, amp: (x) => 0.3 * bell(1, 0.2, 1.3)(x) }); };
/** The sky, being shut. */
export const barkEclipse = (t: Track): void => {
  const d = 2.0;
  for (const [f, a] of [[41.2, 1], [43.7, 0.9], [82.4, 0.4], [87.3, 0.35]] as const) t.tone({ dur: d, f: (x) => f * (1 - 0.12 * (x / d)), amp: (x) => a * bell(d, 0.4, 1)(x), shape: 2 });
  chord(t, d, [164.8, 174.6, 246.9, 261.6], 0.8, -0.1); t.modes(plate(t, 98, 2.0, BELL, 0.74), { at: 0.0, amp: 0.4, attack: 0.02 }); t.noise({ dur: d, f: (x) => 300 + 1700 * (x / d) ** 2, q: 1.5, amp: (x) => 0.5 * swell(d, 2.6)(x) }); t.drive(1.7);
};
export const deathEclipse = (t: Track): void => {
  const d = 2.6;
  for (const f of [55, 58.3, 116.5]) t.tone({ dur: d, f: glide(f * 1.5, f * 0.5, d), amp: (x) => 0.8 * bell(d, 0.15, 0.9)(x), shape: 2 });
  chord(t, d, [329.6, 349.2, 493.9, 523.3], 0.7, -0.6); t.scatter(40, 0.7, 2.6, (at, i) => t.modes(plate(t, 700 + 2400 * t.rng(), 0.4, GLASS, 0.62), { at, amp: 0.3 * (1 - i / 50) })); thud(t, 1.1, 1.4, 80); t.drive(1.8);
};

// ── Dragons ──
/** Two throats a fifth apart, the lower one late. `d` seconds from a chest of size `k`. */
const roar = (t: Track, d: number, k: number, up: number): void => {
  const f = 92 / k;
  flutter(t, { dur: d, f: (x) => f * (1 + up * bell(d, 0.3, 1)(x)), amp: bell(d, 0.25, 0.75), formants: [[430 / k ** 0.4, 4, 1], [940 / k ** 0.4, 5, 0.7], [2300 / k ** 0.3, 5, 0.32]], rate: 19 / k ** 0.5, depth: 0.45, breath: 0.35 });
  flutter(t, { at: 0.04 * k, dur: d - 0.04 * k, f: (x) => f * 1.5 * (1 + up * 1.2 * bell(d, 0.34, 1)(x)), amp: (x) => 0.65 * bell(d, 0.32, 0.9)(x), formants: AH, rate: 31 / k ** 0.5, depth: 0.55, breath: 0.4 });
  t.tone({ dur: d, f: (x) => (f / 2) * (1 + up * bell(d, 0.3, 1)(x)), amp: (x) => 0.4 * bell(d, 0.3, 1)(x), shape: 1 });
  t.noise({ at: d * 0.2, dur: d * 0.8, f: (x) => 700 + 900 * bell(d * 0.8, 0.4, 1)(x), q: 0.9, amp: (x) => 0.4 * bell(d * 0.8, 0.4, 1.1)(x) }); t.drive(2.2);
};
export const barkDrakeling = (t: Track): void => { const d = 0.42, f = t.vary(230, 0.1); flutter(t, { dur: d, f: (x) => f * (1 + 0.9 * bell(d, 0.4, 1)(x)), amp: bell(d, 0.3, 0.9), formants: SCREAM, rate: 38, breath: 0.4 }); flutter(t, { at: 0.03, dur: d, f: f * 0.5, amp: (x) => 0.6 * bell(d, 0.4, 1)(x), formants: AH, rate: 26 }); t.drive(1.8); };
export const barkDrake = (t: Track): void => roar(t, 0.95, 1, 0.6);
export const barkWyrm = (t: Track): void => { roar(t, 2.2, 1.9, 0.75); t.noise({ at: 0.1, dur: 2, type: 'lp', f: 210, amp: (x) => 0.7 * bell(2, 0.35, 1)(x) }); };
export const painDrake = (t: Track): void => { const d = 0.26; flutter(t, { dur: d, f: glide(t.vary(190, 0.1), 110, d), amp: bell(d, 0.15, 0.9), formants: AH, rate: 30, breath: 0.4 }); t.drive(1.8); };
export const deathDrake = (t: Track): void => { roarDown(t, 1.2, 1); thud(t, 0.85, 1.5, 84); t.noise({ at: 0.95, dur: 0.8, f: glide(900, 300, 0.7), q: 1.3, amp: (x) => 0.35 * bell(0.8, 0.2, 1.3)(x) }); t.drive(1.9); };
const roarDown = (t: Track, d: number, k: number): void => { for (const [m, a, r] of [[1, 1, 15], [1.5, 0.6, 24]] as const) flutter(t, { dur: d, f: glide((150 * m) / k, (44 * m) / k, d), amp: (x) => a * bell(d, 0.1, 0.9)(x), formants: m === 1 ? GULLET : AH, rate: r / k ** 0.5, breath: 0.6 }); };
export const deathWyrm = (t: Track): void => { roarDown(t, 2.4, 1.7); thud(t, 1.7, 2, 62); thud(t, 2.05, 1.2, 74); t.noise({ at: 1.7, dur: 1.4, type: 'lp', f: glide(1500, 180, 1), amp: (x) => 1.0 * perc(0.006, 0.9)(x) }); t.drive(2.1); };
/** Teeth as long as a hand, shutting. */
export const dragonBite = (t: Track): void => {
  t.noise({ dur: 0.2, f: glide(420, 1300, 0.17), q: 1.1, amp: (x) => 0.6 * bell(0.2, 0.75, 1.6)(x) });
  for (const [at, a] of [[0.15, 1], [0.165, 0.6], [0.185, 0.4]] as const) t.modes([{ f: t.vary(820, 0.1), decay: 0.05, amp: 1 }, { f: t.vary(1750, 0.1), decay: 0.03, amp: 0.6 }, { f: t.vary(3100, 0.1), decay: 0.014, amp: 0.3 }], { at, amp: a }); t.tone({ at: 0.15, dur: 0.16, f: glide(190, 70, 0.06), amp: (x) => 0.9 * perc(0.001, 0.09)(x) }); t.drive(1.5);
};
/** One beat of a wing of skin: the sail fills, and then all that air has to go somewhere. */
export const wingSkin = (t: Track): void => {
  const d = 0.42;
  t.noise({ dur: d, type: 'lp', f: (x) => 260 + 900 * bell(d, 0.35, 1)(x), amp: (x) => 1.2 * bell(d, 0.38, 1.5)(x) }); t.tone({ at: 0.06, dur: 0.3, f: glide(92, 48, 0.2), amp: (x) => 0.7 * bell(0.3, 0.3, 1.2)(x) });
  t.noise({ at: 0.13, dur: 0.07, f: t.vary(1500, 0.2), q: 0.9, amp: (x) => 0.35 * perc(0.004, 0.05)(x) });
};
/** The same of feathers: softer, with a rustle in it. */
export const wingFeather = (t: Track): void => { const d = 0.34; t.noise({ dur: d, f: (x) => 420 + 900 * bell(d, 0.4, 1)(x), q: 0.8, amp: (x) => 0.9 * bell(d, 0.42, 1.6)(x) }); t.scatter(9, 0.05, 0.28, (at) => t.noise({ at, dur: 0.02, f: t.vary(2600, 0.3), q: 1.4, amp: (x) => 0.22 * perc(0.001, 0.014)(x) })); };

// ── Birds ──
export const barkRoc = (t: Track): void => {
  const d = 1.05, f = t.vary(620, 0.05);
  t.voice({ dur: d, f: (x) => f * (0.82 + 0.5 * bell(d, 0.16, 1)(x) - 0.16 * (x / d)) * (1 + 0.012 * Math.sin(x * 150)), amp: bell(d, 0.14, 0.8), formants: SCREAM, rough: 0.7, breath: 0.4 });
  t.voice({ at: 0.02, dur: d, f: (x) => f * 0.5 * (0.9 + 0.4 * bell(d, 0.2, 1)(x)), amp: (x) => 0.6 * bell(d, 0.2, 0.9)(x), formants: AH, rough: 1, breath: 0.4 }); t.drive(1.9);
};
export const painBird = (t: Track): void => { const d = 0.16; t.voice({ dur: d, f: glide(t.vary(980, 0.12), 620, d), amp: bell(d, 0.15, 0.9), formants: SCREAM, rough: 0.9, breath: 0.4 }); t.drive(1.5); };
export const deathBird = (t: Track): void => { const d = 0.6; t.voice({ dur: d, f: glide(t.vary(860, 0.08), 260, d), amp: bell(d, 0.1, 1), formants: SCREAM, rough: 0.9, breath: 0.5 }); t.scatter(14, 0.3, 0.95, (at) => t.noise({ at, dur: 0.05, f: t.vary(1500, 0.4), q: 1, amp: (x) => 0.4 * perc(0.003, 0.035)(x) })); thud(t, 0.5, 0.8); t.drive(1.6); };
/** Three croaks from a neck with no feathers on it. */
export const barkCarrion = (t: Track): void => { for (const [at, k] of [[0, 0.9], [0.2, 1], [0.44, 0.7]] as const) flutter(t, { at, dur: 0.17, f: glide(t.vary(250, 0.08), 170, 0.16), amp: (x) => k * bell(0.17, 0.25, 0.8)(x), formants: [[760, 5, 1], [1450, 6, 0.7], [2600, 7, 0.3]], rate: 46, depth: 0.7, breath: 0.5 }); t.drive(1.8); };
/** Nearly a word. */
export const barkHarpy = (t: Track): void => {
  const f = t.vary(430, 0.07);
  for (const [at, d, a, b, m] of [[0, 0.2, 1, 1.5, SCREAM], [0.23, 0.46, 1.65, 1.05, AH]] as const) t.voice({ at, dur: d, f: glide(f * a, f * b, d), amp: bell(d, 0.25, 0.8), formants: m, rough: 0.55, breath: 0.4 }); t.voice({ at: 0.24, dur: 0.44, f: glide(f * 1.9, f * 1.2, 0.4), amp: (x) => 0.5 * bell(0.44, 0.3, 1)(x), formants: SCREAM, rough: 0.9, breath: 0.5 }); t.drive(1.7);
};
export const barkBats = (t: Track): void => { t.scatter(17, 0, 0.6, (at) => { const f = 2900 + 1500 * t.rng(); t.tone({ at, dur: 0.045, f: glide(f * 1.25, f * 0.8, 0.04), amp: (x) => 0.45 * bell(0.045, 0.2, 1)(x), shape: 1 }); }); t.scatter(24, 0, 0.68, (at) => t.noise({ at, dur: 0.05, type: 'lp', f: t.vary(700, 0.3), amp: (x) => 0.5 * bell(0.05, 0.4, 1.2)(x) })); };
export const deathBats = (t: Track): void => { t.scatter(14, 0, 0.7, (at, i) => { const f = 3300 - 90 * i; t.tone({ at, dur: 0.06, f: glide(f, f * 0.55, 0.06), amp: (x) => 0.4 * bell(0.06, 0.15, 1)(x), shape: 1 }); }); for (let i = 0; i < 6; i++) t.noise({ at: 0.3 + 0.1 * i + 0.05 * t.rng(), dur: 0.08, type: 'lp', f: t.vary(900, 0.3), amp: (x) => 0.6 * perc(0.002, 0.05)(x) }); };
/** Powder and paper. */
export const barkMoth = (t: Track): void => { const d = 0.8; let p = 0; t.noise({ dur: d, f: 900, q: 0.8, amp: (x) => { p += 21 / 44100; const g = p - Math.floor(p); return bell(d, 0.4, 0.9)(x) * (g < 0.45 ? Math.sin((Math.PI * g) / 0.45) : 0); } }); t.tone({ dur: d, f: (x) => 1480 + 60 * Math.sin(x * 38), amp: (x) => 0.12 * bell(d, 0.5, 1.4)(x) }); };
/** An owl from in front, and what is behind the owl. */
export const barkMarchwing = (t: Track): void => {
  for (const [at, d, f] of [[0, 0.22, 300], [0.3, 0.62, 330]] as const) t.voice({ at, dur: d, f: (x) => f * (1 - 0.08 * (x / d)), amp: bell(d, 0.25, 0.8), formants: OO, rough: 0.12, breath: 0.4 });
  flutter(t, { at: 0.34, dur: 0.6, f: (x) => 78 * (1 + 0.5 * (x / 0.6)), amp: (x) => 0.8 * bell(0.6, 0.6, 1)(x), formants: GULLET, rate: 25, breath: 0.4 }); t.drive(1.6);
};
