import { BELL, bell, glide, perc, plate, type Track } from '../dsp.ts';
import { bubbles } from './throats.ts';

/** The valley under the river: what lies over it, what falls into it, who sings, and what the bell is to somebody who hears it through all that water. Every loop holds whole cycles. */
const TAU = Math.PI * 2;

/** The river, from below: not a brook but a weight. It leans on one's ears, moves on, and now and then a stone goes along its bed a long way up. */
export const riverOver = (t: Track): void => {
  const d = 13, w = TAU / d;
  t.noise({ dur: d, type: 'lp', f: (x) => 170 + 50 * Math.sin(x * w * 2), amp: (x) => 0.9 + 0.22 * Math.sin(x * w * 3 + 1) });
  t.noise({ dur: d, f: (x) => 330 + 90 * Math.sin(x * w * 3 + 2), q: 2.2, amp: (x) => 0.36 + 0.16 * Math.sin(x * w * 2) });
  t.noise({ dur: d, f: (x) => 900 + 200 * Math.sin(x * w * 5), q: 1, amp: (x) => 0.07 + 0.04 * Math.sin(x * w * 4 + 1) });
  t.tone({ dur: d, f: (x) => 48 + 1.4 * Math.sin(x * w), amp: (x) => 0.2 + 0.1 * Math.sin(x * w * 2 + 0.7) });
  t.scatter(7, 0.4, d - 1.8, (at) => t.modes([{ f: t.vary(240, 0.3), decay: 0.16, amp: 1 }, { f: t.vary(410, 0.2), decay: 0.09, amp: 0.5 }], { at, amp: 0.1 }));
  t.scatter(5, 0.5, d - 1.6, (at) => bubbles(t, 4, at, at + 0.5, 230, 0.2));
  t.filter('lp', 1500);
};
/** Sixty-five metres of river coming down in one piece, from beside it. */
export const fallNear = (t: Track): void => {
  const d = 9, w = TAU / d;
  t.noise({ dur: d, type: 'lp', f: (x) => 420 + 60 * Math.sin(x * w * 3), amp: (x) => 1 + 0.12 * Math.sin(x * w * 5) });
  t.noise({ dur: d, f: (x) => 1500 + 260 * Math.sin(x * w * 4 + 1), q: 0.6, amp: (x) => 0.55 + 0.08 * Math.sin(x * w * 7) });
  t.noise({ dur: d, type: 'hp', f: 3600, amp: (x) => 0.1 + 0.03 * Math.sin(x * w * 6 + 2) });
  t.tone({ dur: d, f: (x) => 38 + 2 * Math.sin(x * w * 2), amp: (x) => 0.5 + 0.12 * Math.sin(x * w * 9) });
  for (let i = 0; i < 9; i++) t.noise({ at: i * 0.93 + 0.2 * t.rng(), dur: 0.8, type: 'lp', f: glide(620, 180, 0.6), amp: (x) => 0.4 * perc(0.05, 0.6)(x) });
  t.drive(1.2);
};
/** The same over the roofs, two hundred metres off. */
export const fallFar = (t: Track): void => {
  const d = 11, w = TAU / d;
  t.noise({ dur: d, type: 'lp', f: (x) => 260 + 40 * Math.sin(x * w * 2), amp: (x) => 0.9 + 0.14 * Math.sin(x * w * 3) });
  t.noise({ dur: d, f: (x) => 620 + 80 * Math.sin(x * w * 3 + 1), q: 0.8, amp: (x) => 0.2 + 0.06 * Math.sin(x * w * 4) });
  t.filter('lp', 1100);
};

/** What the house sings: Dorian, on D, slow, a step at a time. Notes and beats; null: they breathe. */
type Sung = readonly (readonly [note: number | null, beats: number])[];
const LINE: Sung = [
  [0, 2], [0, 1], [3, 1], [5, 2], [3, 1], [2, 1], [0, 2], [null, 1],
  [3, 1], [5, 1], [7, 2], [5, 1], [3, 1], [5, 1], [3, 1], [2, 2], [null, 1],
  [0, 1], [2, 1], [3, 2], [null, 2], [0, 1], [-2, 1], [0, 3], [null, 1],
];
const BEAT = 0.86;
/** The last line by itself; and how it goes on when nobody leaves anything out. */
const LAST: Sung = LINE.slice(-8), ONE: Sung = [[5, 1], [3, 1]], ON: Sung = [[0, 1], [-2, 1], [0, 2], [null, 1], [3, 1], [5, 1], [7, 2], [9, 1], [10, 2], [9, 1], [7, 2], [null, 0.5], [5, 1], [3, 1], [2, 1], [0, 4]];
const beats = (l: Sung): number => l.reduce((n, [, b]) => n + b, 0);
export const LAST_S = beats(LAST) * BEAT + 1.2, WHOLE_S = (beats(ONE) + beats(ON)) * BEAT + 2.4;
export const CHANT_S = LINE.reduce((n, [, b]) => n + b, 0) * BEAT;
/** Six old men and one old woman in unison, as nearly as they still can. */
function chant(t: Track, soft: boolean, line: Sung = LINE, from = 0, alone = false): void {
  const singers = alone ? 1 : soft ? 3 : 5;
  for (let s = 0; s < singers; s++) {
    const high = alone || s === singers - 1, base = 146.83 * (high ? 2 : 1), late = 0.05 * t.rng(), off = 1 + 0.009 * (t.rng() - 0.5), wob = 4.4 + t.rng(), ph = t.rng() * TAU, a = alone ? 0.8 : high ? 0.35 : 0.55 + 0.3 * t.rng();
    const form = high ? [[620, 6, 1], [1080, 7, 0.5], [2700, 8, 0.2]] as const : [[430 + 60 * t.rng(), 5, 1], [820 + 90 * t.rng(), 6, 0.6], [2350, 8, 0.16]] as const;
    // One breath from rest to rest: the voice slides from note to note and is never set down in between.
    let at = from; for (let i = 0; i < line.length;) {
      if (line[i]![0] === null) { at += line[i]![1] * BEAT; i++; continue; }
      const notes: { from: number; f: number }[] = []; let len = 0;
      for (; i < line.length && line[i]![0] !== null; i++) { notes.push({ from: len, f: base * 2 ** (line[i]![0]! / 12) * off }); len += line[i]![1] * BEAT; }
      const f = (x: number): number => { let k = notes.length - 1; while (k > 0 && notes[k]!.from > x) k--; const n = notes[k]!, was = notes[k - 1]?.f ?? n.f * 0.97, g = Math.min(1, (x - n.from) / 0.11); return (was + (n.f - was) * g) * (1 + 0.0045 * Math.sin(x * TAU * wob + ph)); };
      t.voice({ at: Math.max(0, at + late), dur: len + 0.1, f, formants: form, rough: 0.12, breath: 0.1, amp: (x) => a * Math.min(1, x / 0.22) * (x > len - 0.35 ? Math.max(0, (len + 0.1 - x) / 0.45) ** 1.4 : 1) * (0.86 + 0.14 * Math.sin(x * 1.7 + ph)) });
      at += len;
    }
  }
}
export const choirNear = (t: Track): void => {
  chant(t, false);
  // The church gives everything back, a little later and a little darker.
  const dry = t.data.slice(), n = dry.length; for (const [s, k] of [[0.071, 0.34], [0.127, 0.3], [0.233, 0.26], [0.391, 0.2], [0.61, 0.14], [0.97, 0.09]] as const) { const m = Math.round(s * 44_100); let low = 0; for (let i = 0; i < n; i++) { low += (dry[(i - m + n) % n]! - low) * 0.28; t.data[i] = t.data[i]! + low * k; } }
};
/** The church, for something that is sung once and has an end. */
const inChurch = (t: Track): void => { const dry = t.data.slice(), n = dry.length; for (const [s, k] of [[0.071, 0.34], [0.127, 0.3], [0.233, 0.26], [0.391, 0.2], [0.61, 0.15], [0.97, 0.11]] as const) { const m = Math.round(s * 44_100); let low = 0; for (let i = m; i < n; i++) { low += (dry[i - m]! - low) * 0.28; t.data[i] = t.data[i]! + low * k; } } };
export const choirLine = (t: Track): void => { chant(t, false, LAST); inChurch(t); };
/** One voice, dry and young, for two beats; then all of them, and to the end. */
export const choirWhole = (t: Track): void => { chant(t, false, ONE, 0, true); chant(t, false, ON, beats(ONE) * BEAT); inChurch(t); };
/** A plate of lead, from very high, into water or on to wet stone. */
export const plateDrop = (t: Track): void => { t.modes(plate(t, 210 + 90 * t.rng(), 0.35, BELL, 0.4), { amp: 0.5, attack: 0.002 }); t.tone({ dur: 0.3, f: glide(150, 52, 0.16), amp: (x) => 0.9 * perc(0.004, 0.2)(x) }); t.noise({ at: 0.02, dur: 0.7, f: glide(1500, 420, 0.4), q: 0.7, amp: (x) => 0.55 * perc(0.02, 0.38)(x) }); };
/** Swallows: a string of thin notes, gone before one has looked up. */
export const swallow = (t: Track): void => { const n = 4 + Math.floor(3 * t.rng()); for (let i = 0; i < n; i++) { const f = 3900 + 1500 * t.rng(); t.tone({ at: i * 0.085 + 0.02 * t.rng(), dur: 0.07, f: glide(f, f * (0.72 + 0.4 * t.rng()), 0.05), amp: (x) => 0.4 * perc(0.008, 0.045)(x) }); } };
/** Through two walls and a great deal of air: only that somebody sings, and that it does not stop. */
export const choirFar = (t: Track): void => {
  chant(t, true);
  const dry = t.data.slice(), n = dry.length; for (const [s, k] of [[0.19, 0.5], [0.37, 0.4], [0.66, 0.3], [1.1, 0.2]] as const) { const m = Math.round(s * 44_100); let low = 0; for (let i = 0; i < n; i++) { low += (dry[(i - m + n) % n]! - low) * 0.12; t.data[i] = t.data[i]! + low * k; } }
  t.filter('lp', 620); t.filter('lp', 800);
};
/** Wind that is water: it comes along the terraces in long pushes and has no edge to it. */
export const wetWind = (t: Track): void => {
  const d = 12, w = TAU / d, gust = (x: number): number => 0.5 + 0.32 * Math.sin(x * w * 2) + 0.18 * Math.sin(x * w * 5 + 1);
  t.noise({ dur: d, type: 'lp', f: (x) => 300 + 260 * gust(x), amp: (x) => 0.35 + 0.6 * gust(x) });
  t.noise({ dur: d, f: (x) => 700 + 340 * gust(x), q: 1.6, amp: (x) => 0.22 * gust(x) ** 2 });
  // Dead leaves on dead vines.
  t.scatter(70, 0.1, d - 0.2, (at) => { if (t.rng() < gust(at)) t.noise({ at, dur: 0.05, f: t.vary(2300, 0.4), q: 1.5, amp: (x) => 0.09 * t.rng() * perc(0.002, 0.035)(x) }); });
  t.filter('lp', 3200);
};
/** Behind forty shutters people go on talking. One never gets a word. */
export const murmur = (t: Track): void => {
  const d = 14;
  for (let s = 0; s < 6; s++) {
    const base = s < 4 ? 98 + 17 * s : 176 + 18 * s; let at = 0.2 + t.rng();
    while (at < d - 1.6) {
      const dur = 0.5 + 0.9 * t.rng(), f0 = t.vary(base, 0.08), syl = 3.6 + 1.6 * t.rng(), ph = t.rng() * TAU;
      t.voice({ at, dur, f: (x) => f0 * (1.05 - 0.14 * (x / dur) + 0.05 * Math.sin(x * syl * 3)), amp: (x) => 0.5 * bell(dur, 0.3, 0.6)(x) * (0.35 + 0.65 * Math.max(0, Math.sin(x * TAU * syl / 2 + ph)) ** 0.7), formants: [[t.vary(420, 0.25), 4, 1], [t.vary(1050, 0.25), 5, 0.4]], rough: 0.25, breath: 0.2 });
      at += dur + 0.5 + 2.4 * t.rng();
    }
  }
  t.noise({ dur: d, type: 'lp', f: 240, amp: 0.05 });
  t.filter('lp', 760); t.filter('lp', 900);
};
/** The Press at work: the oak beam, the wet screw, and what runs out of it. */
export const pressRun = (t: Track): void => {
  const d = 10, w = TAU / d;
  t.noise({ dur: d, f: (x) => 620 + 90 * Math.sin(x * w * 4), q: 0.8, amp: (x) => 0.2 + 0.05 * Math.sin(x * w * 6) });
  t.scatter(38, 0.1, d - 0.5, (at) => bubbles(t, 2, at, at + 0.15, t.vary(330, 0.3), 0.22));
  for (const at of [0.8, 5.6]) for (let i = 0; i < 9; i++) { const s = at + i * 0.17 + 0.04 * t.rng(); t.noise({ at: s, dur: 0.14, f: glide(t.vary(210, 0.1), 330 + 14 * i, 0.12), q: 9, amp: (x) => 0.9 * bell(0.14, 0.4, 0.8)(x) }); }
  t.modes([{ f: 86, decay: 0.7, amp: 1 }, { f: 171, decay: 0.4, amp: 0.5 }], { at: 2.6, amp: 0.7, attack: 0.01 }); t.modes([{ f: 79, decay: 0.7, amp: 1 }, { f: 158, decay: 0.4, amp: 0.5 }], { at: 7.4, amp: 0.7, attack: 0.01 });
  t.filter('lp', 2200);
};

/** The great bell, as it comes through a hill and a river: no clapper, only that everything has been struck. */
export const bellUnder = (t: Track): void => {
  t.modes(plate(t, 65.4, 6.4, BELL, 0.66), { amp: 1, attack: 0.05 });
  t.modes(plate(t, 66.6, 5.2, BELL, 0.5), { amp: 0.5, attack: 0.08 });
  t.tone({ dur: 2.2, f: glide(52, 37, 0.8), amp: (x) => 0.7 * perc(0.03, 1.8)(x) });
  // And after it the shiver that runs out through the sky.
  t.noise({ at: 0.4, dur: 4.8, f: glide(260, 760, 3.6), q: 1.1, amp: (x) => 0.2 * bell(4.8, 0.3, 1.3)(x) });
  t.filter('lp', 1300);
};
/** A rope as thick as an arm runs through a block somewhere: four seconds, then it is taut. */
export const ropeRun = (t: Track): void => {
  const d = 3.8;
  t.noise({ dur: d, f: (x) => 380 + 120 * (x / d) + 40 * Math.sin(x * 40), q: 3, amp: (x) => 0.5 * bell(d, 0.75, 1.3)(x) * (0.6 + 0.4 * Math.sin(x * 52)) });
  for (let i = 0; i < 7; i++) t.noise({ at: 0.3 + i * 0.46 + 0.05 * t.rng(), dur: 0.22, f: glide(170 + 10 * i, 290 + 16 * i, 0.2), q: 11, amp: (x) => 0.8 * bell(0.22, 0.5, 0.8)(x) });
  t.modes([{ f: 104, decay: 0.3, amp: 1 }, { f: 236, decay: 0.16, amp: 0.4 }], { at: d - 0.32, amp: 0.8, attack: 0.004 });
  t.filter('lp', 1800);
};
/** Somebody rows over us: the tholes, the blades, and the water the hull puts aside. He has no idea. */
export const keel = (t: Track): void => {
  const d = 7.2;
  t.noise({ dur: d, type: 'lp', f: (x) => 240 + 160 * bell(d, 0.5, 1)(x), amp: bell(d, 0.5, 1.1) });
  for (let i = 0; i < 4; i++) { const at = 0.7 + i * 1.55, a = bell(d, 0.5, 0.7)(at + 0.3); t.modes([{ f: t.vary(168, 0.06), decay: 0.12, amp: 1 }, { f: t.vary(392, 0.06), decay: 0.06, amp: 0.5 }], { at, amp: 0.8 * a }); t.noise({ at: at + 0.12, dur: 0.7, f: glide(420, 250, 0.6), q: 1.2, amp: (x) => 0.6 * a * bell(0.7, 0.25, 1)(x) }); bubbles(t, 3, at + 0.3, at + 0.9, 300, 0.16 * a); }
  t.filter('lp', 1000);
};
/** Shears through a vine that has been dead for two years. */
export const snip = (t: Track): void => {
  t.noise({ dur: 0.03, f: 2900, q: 1.4, amp: (x) => 0.7 * perc(0.0006, 0.02)(x) });
  t.modes([{ f: 2350, decay: 0.06, amp: 1 }, { f: 3480, decay: 0.05, amp: 0.6 }], { at: 0.05, amp: 0.3 });
  t.noise({ at: 0.06, dur: 0.05, type: 'lp', f: 1500, amp: (x) => 0.9 * perc(0.0006, 0.03)(x) });
};
/** Two, and then one, on a door nobody opens. */
export const knock = (t: Track): void => {
  for (const [at, a] of [[0, 1], [0.3, 0.8], [0.95, 0.9]] as const) { t.modes([{ f: t.vary(176, 0.04), decay: 0.1, amp: 1 }, { f: 344, decay: 0.07, amp: 0.7 }, { f: 760, decay: 0.03, amp: 0.4 }], { at, amp: a }); t.noise({ at, dur: 0.03, type: 'lp', f: 1700, amp: (x) => 0.4 * a * perc(0.0006, 0.015)(x) }); }
};
export const shutter = (t: Track): void => {
  for (let i = 0; i < 5; i++) t.noise({ at: i * 0.12 + 0.03 * t.rng(), dur: 0.11, f: glide(t.vary(520, 0.12), 760 + 30 * i, 0.1), q: 12, amp: (x) => 0.7 * bell(0.11, 0.4, 0.8)(x) });
  t.modes([{ f: 260, decay: 0.08, amp: 1 }, { f: 590, decay: 0.05, amp: 0.6 }], { at: 0.78, amp: 1 }); t.modes([{ f: 250, decay: 0.07, amp: 1 }, { f: 570, decay: 0.05, amp: 0.6 }], { at: 0.95, amp: 0.5 });
};
/** The bell over a shop door, with water in it. */
export const shopBell = (t: Track): void => { for (const [at, a] of [[0, 1], [0.13, 0.6], [0.31, 0.4]] as const) t.modes(plate(t, 1180, 0.7, [1, 2.1, 2.9], 0.5), { at, amp: a }); t.filter('lp', 2600); };
/** Pages on a line, when something has gone by. */
export const pageStir = (t: Track): void => { t.scatter(15, 0, 1.1, (at) => t.noise({ at, dur: 0.09, f: t.vary(2600, 0.35), q: 1.1, amp: (x) => (0.25 + 0.6 * t.rng()) * bell(1.2, 0.35, 0.8)(at) * bell(0.09, 0.3, 1)(x) })); t.noise({ dur: 1.2, f: 1400, q: 0.8, amp: (x) => 0.12 * bell(1.2, 0.4, 1.2)(x) }); };
/** A board is tipped: cloth on polished stone, for as long as the gutter is, and then the mere. */
export const slideUnder = (t: Track): void => {
  t.modes([{ f: 210, decay: 0.12, amp: 1 }, { f: 470, decay: 0.07, amp: 0.5 }], { amp: 0.6 });
  t.noise({ at: 0.15, dur: 1.5, f: glide(520, 1250, 1.3), q: 1, amp: (x) => 0.55 * bell(1.5, 0.75, 1.2)(x) });
  t.noise({ at: 1.68, dur: 0.05, f: 1100, q: 0.6, amp: (x) => 0.9 * perc(0.001, 0.03)(x) }); t.tone({ at: 1.68, dur: 0.5, f: glide(120, 46, 0.3), amp: (x) => 0.9 * perc(0.004, 0.32)(x) });
  t.noise({ at: 1.7, dur: 0.8, type: 'lp', f: glide(1900, 320, 0.5), amp: (x) => 0.6 * bell(0.8, 0.14, 0.9)(x) }); bubbles(t, 12, 1.9, 3.2, 260, 0.28);
};
/** A boot on planks with nothing under them. */
export const stepWood = (t: Track): void => { t.modes([{ f: t.vary(142, 0.1), decay: 0.09, amp: 1 }, { f: t.vary(318, 0.1), decay: 0.05, amp: 0.5 }], { amp: 0.9, attack: 0.002 }); t.noise({ dur: 0.04, type: 'lp', f: 1300, amp: (x) => 0.5 * perc(0.001, 0.022)(x) }); };
