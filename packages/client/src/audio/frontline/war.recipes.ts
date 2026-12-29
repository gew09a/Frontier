import { SR, bell, glide, perc, type Track } from '../dsp.ts';
import { knock } from '../recipes/throats.ts';

/** The war for the crossing by ear: what is blown, rung, beaten and torn. Rendered like everything else, and only where that war is. */
const TAU = Math.PI * 2;
type Formants = readonly (readonly [number, number, number])[];

// ── Tools ───────────────────────────────────────────────────────────────────────
/** What a valley gives back: the same, later, duller and quieter. `back`: seconds, level, cutoff. */
export function valley(t: Track, back: readonly (readonly [at: number, level: number, hz: number])[]): void {
  const dry = t.data.slice();
  for (const [at, level, hz] of back) {
    const off = Math.round(at * SR), k = 1 - Math.exp((-TAU * hz) / SR); let a = 0, b = 0;
    for (let i = off; i < t.data.length; i++) { a += (dry[i - off]! - a) * k; b += (a - b) * k; t.data[i] = t.data[i]! + b * level; }
  }
}
/** The end of a take, let go instead of cut. */
export function letGo(t: Track, from: number): void { const a = Math.round(from * SR), n = t.data.length - a; for (let i = 0; i < n; i++) t.data[a + i] = t.data[a + i]! * (0.5 + 0.5 * Math.cos((Math.PI * i) / n)); }
/** For what goes on: a piece that swells and goes, so that the next one can be laid over its second half. One pays nothing for the seam, and where it comes from is asked anew each time. */
export function piece(t: Track): void { const n = t.data.length; for (let i = 0; i < n; i++) t.data[i] = t.data[i]! * Math.sin((Math.PI * i) / n) ** 2; }

/** Notes of a horn without valves: [from second, Hz]. Between two of them the lip slides. */
type Notes = readonly (readonly [at: number, hz: number])[];
interface Blown { at?: number; dur: number; notes: Notes; amp: number; /** How hard he blows: brass in the sound. */ hard: number; /** Seconds until it speaks, and over which it dies away. */ in?: number; out?: number; /** How loud he begins, against how loud he gets. */ from?: number; formants?: Formants; rough?: number; breath?: number }
function blow(t: Track, o: Blown): void {
  const { dur, notes } = o, rise = o.in ?? 0.07, fall = o.out ?? 0.45, SLIDE = 0.055, wob = t.rng() * 6;
  const f = (x: number): number => {
    let hz = notes[0]![1];
    for (let i = 1; i < notes.length; i++) { const u = Math.min(1, Math.max(0, (x - notes[i]![0]) / SLIDE)); hz *= (notes[i]![1] / notes[i - 1]![1]) ** (u * u * (3 - 2 * u)); }
    // He finds the note from below, holds it as well as a man can, and loses it when his breath goes.
    return hz * (1 - 0.05 * Math.exp(-x / 0.03)) * (1 + 0.004 * Math.sin(x * 31 + wob) * Math.min(1, x)) * (1 - 0.05 * Math.max(0, (x - dur + fall) / fall) ** 2);
  };
  // Every new note is tongued: a short dip, and a little more after it.
  const tongue = (x: number): number => { let k = 1; for (let i = 1; i < notes.length; i++) { const d = x - notes[i]![0]; k *= 1 - 0.55 * Math.exp(-((d / 0.03) ** 2)) + (d > 0 ? 0.18 * Math.exp(-d / 0.16) : 0); } return k; };
  const a = (x: number): number => Math.min(1, x / rise) * tongue(x) * (x > dur - fall ? Math.max(0, (dur - x) / fall) ** 1.4 : 1) * ((o.from ?? 0.78) + (1 - (o.from ?? 0.78)) * Math.min(1, x / (dur * 0.62)));
  t.tone({ at: o.at, dur, f, amp: (x) => 0.62 * o.amp * a(x), fm: { ratio: 1, depth: (x) => (0.14 + 0.62 * o.hard * a(x) ** 1.5) } });
  t.voice({ at: o.at, dur, f, amp: (x) => 0.75 * o.amp * a(x), formants: o.formants ?? [[330, 2.6, 1], [760, 3.5, 0.75], [1500, 4.5, 0.36 * o.hard]], rough: o.rough ?? 0.14, breath: o.breath ?? 0.05 });
  t.noise({ at: o.at, dur: 0.11, f: 620, q: 1.1, amp: (x) => 0.3 * o.amp * perc(0.006, 0.07)(x) });
}
/** Several throats, none of them on time. */
export function crowd(t: Track, o: { n: number; at: number; spread: number; dur: number; f: number; wide: number; amp: number; up?: number; formants: Formants; rough: number }): void {
  for (let i = 0; i < o.n; i++) {
    const at = o.at + o.spread * t.rng(), d = t.vary(o.dur, 0.2), f0 = t.vary(o.f, o.wide), up = o.up ?? 0.2, fm = o.formants.map(([f, q, g]) => [t.vary(f, 0.1), q, g] as const);
    t.voice({ at, dur: d, f: (x) => f0 * (1 + up * bell(d, 0.3, 0.8)(x) - 0.12 * (x / d)), amp: (x) => o.amp * (0.6 + 0.4 * t.rng()) * bell(d, 0.18, 0.75)(x), formants: fm, rough: o.rough, breath: 0.28 });
  }
}
export const AH: Formants = [[640, 4, 1], [1080, 5, 0.75], [2450, 6, 0.28]], OH: Formants = [[470, 4.5, 1], [820, 5, 0.7], [2350, 7, 0.16]], GROWL: Formants = [[420, 3.5, 1], [980, 4, 0.7], [1900, 5, 0.3]];

// ── Horns ───────────────────────────────────────────────────────────────────────
/** G and its overtones: what a horn as long as a man can play, and nothing else. */
const G = 49, LOW = G * 2, FIFTH = G * 3, HIGH = G * 4;
/** The horn of the crossing: long and low, the fifth in passing, and up. Held until his breath is gone. */
export const warHorn = (t: Track): void => {
  blow(t, { dur: 3.0, notes: [[0, LOW], [0.86, FIFTH], [1.12, HIGH]], amp: 1, hard: 1.1, in: 0.12, out: 0.5, from: 0.42 });
  // The body of the thing itself, an octave down.
  t.tone({ dur: 3.0, f: (x) => (x < 1.12 ? LOW / 2 : LOW) * (1 + 0.003 * Math.sin(x * 19)), shape: 1, amp: (x) => 0.3 * Math.min(1, 0.4 + x / 1.4) * Math.min(1, x / 0.16) * (x > 2.4 ? Math.max(0, (3 - x) / 0.6) ** 1.5 : 1) });
  t.drive(1.25);
  valley(t, [[0.29, 0.22, 1500], [0.63, 0.13, 900]]);
  letGo(t, 3.1);
};
/** From the garrison: two of them, a hill away. The same notes the other way round: we have heard, we are coming. */
export const hornAnswer = (t: Track): void => {
  blow(t, { dur: 2.5, notes: [[0, HIGH], [0.5, FIFTH], [1.3, LOW]], amp: 0.8, hard: 0.7, in: 0.12, out: 0.8 });
  blow(t, { at: 0.17, dur: 2.5, notes: [[0, FIFTH * 1.004], [0.5, LOW * 1.004], [1.3, LOW * 1.004]], amp: 0.5, hard: 0.5, in: 0.14, out: 0.9 });
  t.filter('lp', 1100);
  valley(t, [[0.41, 0.42, 700], [0.86, 0.26, 520], [1.37, 0.15, 420]]);
  letGo(t, 3.4);
};
/** Theirs. Two horns that were never tuned to each other, and nobody minds. */
export const theirHorn = (t: Track): void => {
  const F: Formants = [[260, 2.4, 1], [610, 3, 0.8], [1240, 4, 0.5]];
  blow(t, { dur: 2.2, notes: [[0, 87], [0.34, 82]], amp: 1, hard: 1.35, in: 0.16, out: 0.7, formants: F, rough: 0.5, breath: 0.16 });
  blow(t, { at: 0.12, dur: 2.1, notes: [[0, 123], [0.34, 116.5]], amp: 0.62, hard: 1.2, in: 0.2, out: 0.8, formants: F, rough: 0.55, breath: 0.16 });
  t.drive(1.7);
  valley(t, [[0.36, 0.24, 900], [0.8, 0.12, 600]]);
  letGo(t, 2.4);
};

// ── Bell, banner, a place ───────────────────────────────────────────────────────
/** One stroke of a village's bell, cast by somebody who had only heard of bells: heavy, dry, and a little flat of itself. */
export const villageBell = (t: Track): void => {
  const f = t.vary(311, 0.004);
  t.modes([[0.5, 3, 0.5], [1, 2.5, 1], [1.183, 2.0, 0.72], [1.506, 1.5, 0.45], [2.03, 1.2, 0.6], [2.71, 0.8, 0.42], [3.9, 0.45, 0.3], [5.3, 0.25, 0.2]].map(([r, d, a]) => ({ f: f * r!, decay: d!, amp: a! * t.vary(1, 0.14) })), { amp: 0.8, attack: 0.0015 });
  // Beside each note another that nearly hits it: it shivers.
  t.modes([{ f: f * 1.012, decay: 2.2, amp: 0.45 }, { f: f * 1.197, decay: 1.6, amp: 0.3 }], { amp: 0.8, attack: 0.002 });
  t.noise({ dur: 0.04, f: 1900, q: 1, amp: (x) => 0.55 * perc(0.0006, 0.018)(x) });
  t.tone({ dur: 0.16, f: glide(150, 96, 0.05), amp: (x) => 0.4 * perc(0.001, 0.1)(x) });
  t.drive(1.6); letGo(t, 1.7);
};
export const cloth = (t: Track, at: number, d: number, amp: number): void => {
  t.noise({ at, dur: d, type: 'lp', f: (x) => 320 + 1500 * bell(d, 0.22, 1.3)(x), amp: (x) => amp * bell(d, 0.2, 1.2)(x) });
  t.noise({ at: at + d * 0.16, dur: 0.05, f: 1500, q: 0.8, amp: (x) => 0.8 * amp * perc(0.001, 0.028)(x) });
};
/** The pole goes in, the rope runs, the cloth takes the wind, and whoever is there lets it be known. */
export const bannerUp = (t: Track): void => {
  t.tone({ dur: 0.3, f: glide(140, 66, 0.06), amp: (x) => 0.55 * perc(0.002, 0.2)(x) });
  t.noise({ dur: 0.16, type: 'lp', f: 1100, amp: (x) => 0.7 * perc(0.001, 0.08)(x) }); knock(t, 0, 0.6, 0.42);
  for (let i = 0; i < 9; i++) t.noise({ at: 0.3 + i * 0.062, dur: 0.05, f: 720 + 46 * i, q: 4.5, amp: (x) => 0.9 * bell(0.05, 0.4, 1)(x) });
  for (const [at, d, a] of [[0.92, 0.3, 1], [1.26, 0.22, 0.75], [1.5, 0.34, 0.95], [1.92, 0.2, 0.5], [2.2, 0.28, 0.45]] as const) cloth(t, at, d, a);
  crowd(t, { n: 7, at: 1.02, spread: 0.12, dur: 0.72, f: 158, wide: 0.24, amp: 0.5, up: 0.34, formants: AH, rough: 0.35 });
  t.drive(1.9); letGo(t, 2.35);
};
/** It leans, it breaks, it lies in the dirt. They like that. */
export const bannerDown = (t: Track): void => {
  let at = 0.02; while (at < 0.5) { t.noise({ at, dur: 0.03, f: t.vary(430, 0.08), q: 6, amp: (x) => 1.3 * perc(0.0008, 0.018)(x) }); at += 0.05 - 0.06 * at; }
  t.noise({ at: 0.5, dur: 0.06, f: 1300, q: 0.8, amp: (x) => 1.3 * perc(0.0005, 0.03)(x) }); knock(t, 0.5, 1.2, 0.5);
  cloth(t, 0.58, 0.5, 0.8);
  t.tone({ at: 0.98, dur: 0.4, f: glide(120, 58, 0.08), amp: (x) => 0.7 * perc(0.002, 0.28)(x) }); t.noise({ at: 0.98, dur: 0.24, type: 'lp', f: 620, amp: (x) => 0.9 * perc(0.002, 0.12)(x) });
  crowd(t, { n: 6, at: 1.2, spread: 0.2, dur: 0.8, f: 104, wide: 0.2, amp: 0.55, up: 0.25, formants: GROWL, rough: 0.85 });
  t.drive(2); letGo(t, 1.95);
};
/** Ours now. Two horns that agree for once, a drum, and everybody who is still on his feet. */
export const placeTaken = (t: Track): void => {
  blow(t, { dur: 3.3, notes: [[0, FIFTH], [0.24, HIGH]], amp: 0.8, hard: 0.95, in: 0.04, out: 1.1 });
  blow(t, { at: 0.02, dur: 3.3, notes: [[0, LOW], [0.24, FIFTH], [1.1, G * 5]], amp: 0.6, hard: 0.8, in: 0.05, out: 1.1 });
  blow(t, { at: 0.24, dur: 3.0, notes: [[0, LOW]], amp: 0.5, hard: 0.6, in: 0.05, out: 1.2 });
  for (const at of [0.24, 1.1]) { t.tone({ at, dur: 0.6, f: glide(112, 55, 0.07), amp: (x) => 0.9 * perc(0.002, 0.42)(x) }); t.noise({ at, dur: 0.1, type: 'lp', f: 900, amp: (x) => 0.4 * perc(0.002, 0.05)(x) }); }
  crowd(t, { n: 9, at: 0.5, spread: 0.35, dur: 1.5, f: 165, wide: 0.26, amp: 0.2, up: 0.3, formants: AH, rough: 0.3 });
  t.drive(1.2);
  valley(t, [[0.33, 0.2, 1200], [0.74, 0.12, 800]]); letGo(t, 3.0);
};
/** Lost. The horn begins what it always begins, and does not get up there. */
export const placeLost = (t: Track): void => {
  blow(t, { dur: 3.2, notes: [[0, LOW], [0.7, FIFTH], [1.15, FIFTH * 0.944], [1.75, LOW * 0.944]], amp: 0.9, hard: 0.6, in: 0.12, out: 1.3, breath: 0.12, rough: 0.25 });
  for (const [at, a] of [[0, 1], [1.75, 0.8]] as const) t.modes([{ f: 73.4, decay: 1.7, amp: 0.7 }, { f: 146.2, decay: 1.4, amp: 1 }, { f: 174.6, decay: 1.1, amp: 0.6 }, { f: 221, decay: 0.8, amp: 0.35 }, { f: 396, decay: 0.4, amp: 0.2 }], { at, amp: 0.42 * a, attack: 0.004 });
  t.filter('lp', 1500); valley(t, [[0.45, 0.3, 700], [1.0, 0.17, 480]]); letGo(t, 3.1);
};
/** A camp of theirs goes over: poles, hides, and somebody who has pulled at the right rope. */
export const campDown = (t: Track): void => {
  for (const at of [0, 0.17, 0.4]) { knock(t, at, 1, 0.45 + 0.2 * t.rng()); t.noise({ at, dur: 0.09, f: t.vary(900, 0.3), q: 0.8, amp: (x) => 0.8 * perc(0.0008, 0.05)(x) }); }
  cloth(t, 0.22, 0.55, 0.9); t.tone({ at: 0.62, dur: 0.35, f: glide(130, 62, 0.07), amp: (x) => 0.55 * perc(0.002, 0.24)(x) }); t.scatter(8, 0.6, 1.0, (at) => { knock(t, at, 0.5, 0.4 + 0.5 * t.rng()); }); t.noise({ at: 0.62, dur: 0.5, type: 'lp', f: 700, amp: (x) => 0.7 * perc(0.004, 0.3)(x) });
  t.drive(1.9); letGo(t, 1.05);
};

// ── They are coming ─────────────────────────────────────────────────────────────
/** A skin as wide as a man is tall, and a bone to beat it with. Heard in the stomach, but also from a small speaker: there is wood in it. */
export const warDrum = (t: Track): void => {
  const f = t.vary(74, 0.03);
  t.tone({ dur: 1.1, f: glide(f * 1.7, f, 0.05), amp: (x) => 0.62 * perc(0.002, 0.7)(x) });
  t.modes([{ f: f * 1.59, decay: 0.62, amp: 0.55 }, { f: f * 2.14, decay: 0.5, amp: 0.62 }, { f: f * 2.9, decay: 0.34, amp: 0.55 }, { f: f * 3.6, decay: 0.26, amp: 0.5 }, { f: f * 5.1, decay: 0.16, amp: 0.4 }, { f: f * 8.3, decay: 0.08, amp: 0.3 }], { amp: 1, attack: 0.0012 });
  t.noise({ dur: 0.11, f: 560, q: 0.6, amp: (x) => 1.1 * perc(0.0008, 0.05)(x) });
  t.drive(2.2); valley(t, [[0.27, 0.16, 500]]); letGo(t, 0.95);
};
/** The smaller one that answers it, with something loose on it that rattles. */
export const warRattle = (t: Track): void => {
  const f = t.vary(134, 0.04);
  t.tone({ dur: 0.3, f: glide(f * 1.5, f, 0.03), amp: (x) => 0.9 * perc(0.0015, 0.2)(x) }); t.modes([{ f: f * 2.3, decay: 0.13, amp: 0.5 }, { f: f * 4.1, decay: 0.07, amp: 0.35 }], { amp: 0.8 });
  t.scatter(7, 0.01, 0.17, (at) => t.modes([{ f: t.vary(1500, 0.3), decay: 0.02, amp: 0.4 }, { f: t.vary(2600, 0.3), decay: 0.012, amp: 0.25 }], { at, amp: 0.4 }));
  t.drive(1.3);
};
/** All of them at once, when they see the banner. */
export const warShout = (t: Track): void => {
  crowd(t, { n: 9, at: 0, spread: 0.16, dur: 1.15, f: 112, wide: 0.3, amp: 0.42, up: 0.42, formants: GROWL, rough: 0.8 });
  crowd(t, { n: 3, at: 0.05, spread: 0.3, dur: 0.8, f: 215, wide: 0.2, amp: 0.24, up: 0.5, formants: AH, rough: 0.6 });
  t.drive(1.6); valley(t, [[0.31, 0.2, 900]]); letGo(t, 1.3);
};
/** A dozen pairs of feet that have marched together for a week, and what hangs on them. `STEP_S` from one to the next. */
export const STEP_S = 0.56;
export const march = (t: Track): void => {
  for (let i = 0; i < 6; i++) {
    const at = i * STEP_S, heavy = i % 2 ? 0.86 : 1;
    t.scatter(9, at, at + 0.085, (s) => t.noise({ at: s, dur: 0.1, type: 'lp', f: t.vary(620, 0.35), amp: (x) => heavy * (0.5 + 0.5 * t.rng()) * perc(0.003, 0.06)(x) }));
    t.tone({ at: at + 0.03, dur: 0.12, f: glide(92, 58, 0.04), amp: (x) => 0.35 * heavy * perc(0.004, 0.08)(x) });
    t.scatter(5, at + 0.05, at + 0.3, (s) => t.modes([{ f: t.vary(1900, 0.35), decay: 0.035, amp: 0.4 }, { f: t.vary(3300, 0.3), decay: 0.02, amp: 0.2 }], { at: s, amp: 0.34 * (0.4 + 0.6 * t.rng()) }));
    t.noise({ at: at + 0.02, dur: 0.3, f: 900, q: 0.6, amp: (x) => 0.24 * bell(0.24, 0.3, 1.2)(x) });
  }
  t.drive(2.4); piece(t);
};
export const MARCH_S = STEP_S * 6;

// ── Wagons ──────────────────────────────────────────────────────────────────────
/** A turn of the great wheel takes so long at the pace of an ox; a piece is two turns, so that the axle always complains in time. */
export const TURN_S = 1.9;
/** Iron tyres on a road that is none, a dry axle, eight hooves, and a load that was lashed in a hurry. */
export const wagonRoll = (t: Track): void => {
  const d = TURN_S * 2, dry = t.vary(610, 0.05);
  t.noise({ dur: d, type: 'lp', f: (x) => 150 + 40 * Math.sin((x * TAU) / TURN_S), amp: (x) => 0.8 + 0.2 * Math.sin((x * TAU * 2) / TURN_S) });
  t.noise({ dur: d, f: 540, q: 0.7, amp: (x) => 0.34 + 0.1 * Math.sin((x * TAU * 3) / TURN_S) });
  // Stones under the iron.
  t.scatter(90, 0, d - 0.06, (at) => t.noise({ at, dur: 0.03, f: t.vary(1450, 0.45), q: 1.2, amp: (x) => 0.9 * t.rng() ** 2 * perc(0.0006, 0.016)(x) }));
  t.scatter(5, 0.1, d - 0.4, (at) => { t.tone({ at, dur: 0.14, f: glide(130, 80, 0.05), amp: (x) => 0.4 * perc(0.003, 0.09)(x) }); knock(t, at + 0.02, 0.35, 0.5); knock(t, at + 0.09, 0.2, 0.7); });
  // The axle: one long complaint and one short in every turn.
  for (let k = 0; k < 2; k++) for (const [o, l, a, up] of [[0.12, 0.62, 0.55, 1.16], [1.12, 0.3, 0.34, 0.9]] as const) {
    const at = k * TURN_S + o; t.noise({ at, dur: l, f: (x) => dry * (1 + (up - 1) * (x / l)) * (1 + 0.012 * Math.sin(x * 160)), q: 22, amp: (x) => 17 * a * bell(l, 0.4, 0.8)(x) * (0.7 + 0.3 * Math.sin(x * 118)) });
  }
  // Two oxen, never in step.
  for (let i = 0; i < 9; i++) { const at = i * (d / 9) + 0.05 * t.rng(); t.noise({ at, dur: 0.12, type: 'lp', f: t.vary(300, 0.2), amp: (x) => 0.5 * perc(0.004, 0.07)(x) }); }
  t.drive(2.2); piece(t);
};
/** An ox has an opinion, and it is always the same one. */
export const oxLow = (t: Track): void => {
  const d = t.vary(1.5, 0.12), f = t.vary(104, 0.1);
  t.voice({ dur: d, f: (x) => f * (0.86 + 0.34 * bell(d, 0.45, 0.8)(x)) * (1 + 0.01 * Math.sin(x * 27)), amp: (x) => bell(d, 0.4, 0.7)(x), formants: [[t.vary(270, 0.08), 4, 1], [t.vary(690, 0.08), 5, 0.55], [1500, 5, 0.14]], rough: 0.3, breath: 0.2 });
  t.noise({ at: d * 0.75, dur: 0.3, f: 520, q: 0.8, amp: (x) => 0.16 * bell(0.3, 0.3, 1)(x) });
  t.filter('lp', 1700); valley(t, [[0.21, 0.12, 700]]); letGo(t, 1.55);
};
/** Whoever walks beside them: a click of the tongue, and a word oxen understand. */
export const driverCall = (t: Track): void => {
  const f = t.vary(150, 0.14), two = t.rng() < 0.6;
  for (const at of [0, 0.13]) t.modes([{ f: t.vary(1450, 0.08), decay: 0.02, amp: 1 }, { f: 2700, decay: 0.01, amp: 0.4 }], { at, amp: 0.5 });
  t.voice({ at: 0.34, dur: 0.2, f: glide(f * 1.1, f * 1.35, 0.14), amp: bell(0.2, 0.25, 0.8), formants: OH, rough: 0.35, breath: 0.25 });
  if (two) t.voice({ at: 0.6, dur: 0.5, f: (x) => f * (1.45 - 0.5 * (x / 0.5)), amp: (x) => 0.95 * bell(0.5, 0.2, 0.8)(x), formants: AH, rough: 0.35, breath: 0.25 });
  t.drive(1.2);
};
/** One wheel, then the bed, then everything that was on it. */
export const wagonBreak = (t: Track): void => {
  t.noise({ dur: 0.08, f: 1300, q: 0.7, amp: (x) => 1.3 * perc(0.0006, 0.04)(x) }); knock(t, 0, 1.4, 0.45); knock(t, 0.03, 1, 0.62);
  let at = 0.08; while (at < 0.42) { t.noise({ at, dur: 0.03, f: t.vary(480, 0.1), q: 6, amp: (x) => 1.2 * perc(0.0008, 0.018)(x) }); at += 0.026; }
  t.tone({ at: 0.44, dur: 0.5, f: glide(150, 62, 0.08), amp: (x) => 0.8 * perc(0.002, 0.34)(x) }); t.noise({ at: 0.44, dur: 0.4, type: 'lp', f: 1100, amp: (x) => 1.1 * perc(0.001, 0.2)(x) });
  t.scatter(12, 0.46, 1.25, (s, i) => { knock(t, s, 1.3 * (1 - i * 0.05), 0.5 + 0.5 * t.rng()); });
  for (let i = 0; i < 7; i++) t.tone({ at: 0.95 + i * 0.11 - i * i * 0.005, dur: 0.07, f: glide(210, 150, 0.03), amp: (x) => 0.4 * (1 - i * 0.11) * perc(0.001, 0.05)(x) });
  t.drive(2.2); letGo(t, 1.6);
};
/** They have it on their backs and run. One of them finds it funny. */
export const thievesOff = (t: Track): void => {
  const d = 2.7, away = (at: number): number => 1 - 0.78 * (at / d) ** 0.8;
  for (let m = 0; m < 3; m++) { const pace = t.vary(0.182, 0.06); for (let at = 0.03 + 0.07 * m; at < d - 0.15; at += t.vary(pace, 0.07)) { const a = away(at); t.noise({ at, dur: 0.08, type: 'lp', f: t.vary(620, 0.25), amp: (x) => 0.8 * a * perc(0.002, 0.045)(x) }); if (t.rng() < 0.45) t.modes([{ f: t.vary(1700, 0.3), decay: 0.04, amp: 0.5 }, { f: t.vary(3000, 0.3), decay: 0.02, amp: 0.25 }], { at: at + 0.03, amp: 0.4 * a }); } }
  for (const [at, f] of [[0.5, 205], [0.66, 188], [0.82, 176], [0.99, 160]] as const) t.voice({ at, dur: 0.12, f: glide(f * 1.15, f * 0.9, 0.11), amp: (x) => 0.75 * away(at) * bell(0.12, 0.2, 0.8)(x), formants: GROWL, rough: 0.6, breath: 0.45 });
  t.filter('hp', 90); letGo(t, 2.1);
};
