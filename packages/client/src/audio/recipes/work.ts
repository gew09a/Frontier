import { bell, glide, perc, type Track } from '../dsp.ts';
import { knock } from './throats.ts';

/** What one hears of a town before one sees it: iron, wood, a broom, and later on the inn. */

/** Hammer on hot iron on an anvil: the blow is short, the anvil is not. */
export const anvil = (t: Track): void => {
  const f = t.vary(1180, 0.03);
  t.noise({ dur: 0.02, f: 3200, q: 0.8, amp: (x) => 0.9 * perc(0.0004, 0.012)(x) });
  t.modes([{ f, decay: 0.55, amp: 1 }, { f: f * 2.32, decay: 0.34, amp: 0.6 }, { f: f * 3.87, decay: 0.2, amp: 0.4 }, { f: f * 0.52, decay: 0.12, amp: 0.7 }, { f: f * 5.3, decay: 0.09, amp: 0.25 }], { amp: 0.9 });
  t.tone({ dur: 0.09, f: glide(210, 90, 0.03), amp: (x) => 0.8 * perc(0.001, 0.05)(x) });
  // The hammer is let bounce once, as smiths do.
  t.modes([{ f: f * 1.01, decay: 0.16, amp: 0.3 }, { f: f * 2.35, decay: 0.09, amp: 0.2 }], { at: 0.24, amp: 0.5 });
};
/** An axe goes in, and the log thinks about it. */
export const axe = (t: Track): void => {
  t.noise({ dur: 0.03, f: 1500, q: 0.9, amp: (x) => 1.1 * perc(0.0005, 0.016)(x) });
  t.modes([{ f: t.vary(310, 0.08), decay: 0.08, amp: 1 }, { f: t.vary(720, 0.08), decay: 0.05, amp: 0.7 }, { f: t.vary(1340, 0.08), decay: 0.03, amp: 0.4 }], { amp: 1 });
  t.tone({ dur: 0.08, f: glide(170, 80, 0.03), amp: (x) => 0.8 * perc(0.001, 0.05)(x) });
  for (let i = 0; i < 3; i++) knock(t, 0.16 + i * 0.05 + 0.02 * t.rng(), 0.16, 1.1 + 0.3 * t.rng());
};
/** Birch twigs on stone: there, and the lighter way back. */
export const broom = (t: Track): void => {
  t.noise({ dur: 0.38, f: glide(2300, 3300, 0.3), q: 0.7, amp: (x) => bell(0.38, 0.35, 1.3)(x) * (0.75 + 0.25 * Math.sin(x * 210)) });
  t.scatter(8, 0.03, 0.3, (at) => t.noise({ at, dur: 0.01, f: t.vary(4200, 0.3), q: 1.6, amp: (x) => 0.35 * perc(0.0005, 0.006)(x) }));
};

/**
 * The inn after dark, through a wall and a shut door. Eight bars that everybody knows, three voices of which one is sure
 * of the tune, and mugs on the table where the drum would be. [eighths above the low D, how many of them] per bar of six.
 */
const TUNE: readonly (readonly (readonly [semitone: number, eighths: number])[])[] = [
  [[0, 2], [3, 1], [5, 3]], [[7, 2], [5, 1], [3, 3]], [[2, 2], [3, 1], [5, 2], [2, 1]], [[0, 5], [-2, 1]],
  [[7, 2], [7, 1], [10, 3]], [[7, 2], [5, 1], [3, 3]], [[2, 2], [0, 1], [-2, 2], [2, 1]], [[0, 6]],
];
const EIGHTH = 0.29;
export const INN_SONG_S = TUNE.length * 6 * EIGHTH;
export const innSong = (t: Track): void => {
  const D = 146.83, hz = (s: number): number => D * 2 ** (s / 12);
  let at = 0;
  for (const bar of TUNE) {
    for (const beat of [0, 3]) knock(t, at + beat * EIGHTH + 0.012 * t.rng(), beat ? 0.35 : 0.6, 0.55);
    let b = at;
    for (const [s, n] of bar) {
      const dur = n * EIGHTH * 1.08, vowel: readonly (readonly [number, number, number])[] = n > 2 ? [[620, 5, 1], [1080, 6, 0.5], [2500, 8, 0.12]] : [[430, 5, 1], [860, 6, 0.55], [2350, 8, 0.1]];
      t.voice({ at: b, dur, f: (x) => hz(s) * (1 + 0.006 * Math.sin(x * 33)), amp: (x) => 0.8 * bell(dur, 0.22, 0.7)(x), formants: vowel, breath: 0.3, rough: 0.12 });
      // One sings below it, a little late; the third found the octave and is proud of it.
      t.voice({ at: b + 0.035, dur, f: hz(s - (s === 3 || s === 10 ? 3 : 5)) * 0.997, amp: (x) => 0.5 * bell(dur, 0.25, 0.7)(x), formants: vowel, breath: 0.4, rough: 0.2 });
      t.voice({ at: b + 0.02, dur, f: hz(s - 12) * 1.004, amp: (x) => 0.55 * bell(dur, 0.2, 0.7)(x), formants: vowel, breath: 0.3, rough: 0.3 });
      b += n * EIGHTH;
    }
    at += 6 * EIGHTH;
  }
  t.filter('lp', 1150);
};

// ── One's own hands ─────────────────────────────────────────────────────────────
/** A pick into rock: the point rings, the rock cracks, and something runs down. */
export const pick = (t: Track): void => {
  const f = t.vary(1720, 0.05);
  t.noise({ dur: 0.03, f: 2600, q: 0.8, amp: (x) => 1.2 * perc(0.0004, 0.014)(x) });
  t.modes([{ f, decay: 0.16, amp: 0.8 }, { f: f * 2.13, decay: 0.09, amp: 0.45 }, { f: f * 0.41, decay: 0.05, amp: 0.8 }], { amp: 0.6 });
  t.tone({ dur: 0.1, f: glide(190, 74, 0.035), amp: (x) => 1 * perc(0.001, 0.07)(x) });
  t.scatter(6, 0.05, 0.3, (at, i) => t.modes([{ f: t.vary(1500, 0.35), decay: 0.02, amp: 0.4 }, { f: t.vary(820, 0.3), decay: 0.03, amp: 0.4 }], { at, amp: 0.34 * (1 - i * 0.1) }));
};
/** The one that brings it down. */
export const pickLast = (t: Track): void => {
  pick(t);
  t.noise({ at: 0.03, dur: 0.5, f: glide(1500, 420, 0.4), q: 0.6, amp: (x) => 0.55 * perc(0.02, 0.34)(x) });
  t.scatter(14, 0.08, 0.62, (at, i) => t.modes([{ f: t.vary(980, 0.45), decay: 0.035, amp: 0.5 }, { f: t.vary(420, 0.3), decay: 0.05, amp: 0.6 }], { at, amp: 0.5 * (1 - i * 0.05) }));
};
/** The length comes off, and falls. */
export const axeLast = (t: Track): void => {
  axe(t);
  t.scatter(5, 0.05, 0.16, (at) => t.noise({ at, dur: 0.018, f: t.vary(1900, 0.3), q: 1.2, amp: (x) => 0.7 * perc(0.0004, 0.01)(x) }));
  knock(t, 0.34, 0.8, 0.5); knock(t, 0.46, 0.42, 0.62);
};
/** A hook through green stems: a hiss, and each one snaps a little after the other. */
export const reap = (t: Track): void => {
  t.noise({ dur: 0.24, type: 'hp', f: glide(1900, 5200, 0.16), amp: (x) => 0.7 * bell(0.24, 0.4, 1.6)(x) });
  t.scatter(9, 0.05, 0.2, (at) => t.noise({ at, dur: 0.014, f: t.vary(2700, 0.3), q: 1.4, amp: (x) => 0.9 * perc(0.0005, 0.008)(x) }));
  t.noise({ at: 0.2, dur: 0.2, f: 900, q: 0.6, amp: (x) => 0.28 * bell(0.2, 0.3, 1.5)(x) });
};
/** A short knife under a hide. Dry, and no more of it than there has to be. */
export const flay = (t: Track): void => {
  t.noise({ dur: 0.26, f: glide(820, 1700, 0.22), q: 0.9, amp: (x) => bell(0.26, 0.6, 1.4)(x) * (0.55 + 0.45 * Math.sin(x * 160)) });
  t.scatter(7, 0.04, 0.24, (at) => t.noise({ at, dur: 0.012, f: t.vary(1300, 0.3), q: 1.5, amp: (x) => 0.45 * perc(0.0006, 0.008)(x) }));
};
/** The smith's own anvil, close by: more of the blow, and the iron sings longer. */
export const forge = (t: Track): void => {
  const f = t.vary(1040, 0.02);
  t.noise({ dur: 0.025, f: 3000, q: 0.7, amp: (x) => 1.1 * perc(0.0004, 0.014)(x) });
  t.modes([{ f, decay: 0.7, amp: 1 }, { f: f * 2.32, decay: 0.46, amp: 0.6 }, { f: f * 3.87, decay: 0.26, amp: 0.36 }, { f: f * 0.52, decay: 0.16, amp: 0.8 }], { amp: 0.8 });
  t.tone({ dur: 0.12, f: glide(230, 70, 0.04), amp: (x) => 1.1 * perc(0.001, 0.08)(x) });
  t.scatter(9, 0.02, 0.36, (at, i) => t.noise({ at, dur: 0.02, type: 'hp', f: 6200, amp: (x) => 0.12 * (1 - i * 0.08) * perc(0.0005, 0.012)(x) }));
};
/** An awl goes through, and the thread after it. */
export const stitch = (t: Track): void => {
  t.modes([{ f: t.vary(240, 0.06), decay: 0.05, amp: 1 }, { f: t.vary(610, 0.08), decay: 0.03, amp: 0.4 }], { amp: 0.8 });
  t.noise({ at: 0.1, dur: 0.3, f: glide(700, 2100, 0.28), q: 1.6, amp: (x) => 0.75 * bell(0.3, 0.72, 1.6)(x) * (0.6 + 0.4 * Math.sin(x * 260)) });
};
/** It is done: into the water with it, and it answers. */
export const quench = (t: Track): void => {
  t.noise({ dur: 0.85, type: 'hp', f: glide(5200, 2400, 0.7), amp: (x) => 0.5 * perc(0.012, 0.8)(x) * (0.8 + 0.2 * Math.sin(x * 90)) });
  t.noise({ at: 0.02, dur: 0.5, f: glide(640, 300, 0.4), q: 0.8, amp: (x) => 0.35 * bell(0.5, 0.2, 1.4)(x) });
  [0, 7, 12].forEach((s, i) => t.modes([{ f: 392 * 2 ** (s / 12), decay: 0.9, amp: 1 }, { f: 392 * 2.76 * 2 ** (s / 12), decay: 0.4, amp: 0.22 }], { at: 0.16 + i * 0.1, amp: 0.34 }));
};
/** The hand has become better: the same, and one step further up. */
export const mastered = (t: Track): void => { [0, 5, 9, 12, 17].forEach((s, i) => t.modes([{ f: 294 * 2 ** (s / 12), decay: 1.2, amp: 1 }, { f: 294 * 2.76 * 2 ** (s / 12), decay: 0.5, amp: 0.2 }, { f: 294 * 0.5 * 2 ** (s / 12), decay: 0.8, amp: 0.3 }], { at: i * 0.11, amp: 0.4 })); };
