import { BELL, bell, GLASS, glide, perc, plate, swell, type Track } from '../dsp.ts';

/** Spells. Each school has its own texture: fire crackles, frost rings, arcane bends, light sings. */
const crackle = (t: Track, n: number, from: number, to: number, amp: number): void =>
  t.scatter(n, from, to, (at) => t.noise({ at, dur: 0.012, f: t.vary(2400, 0.6), q: 1.6, amp: (x) => amp * (0.3 + 0.7 * t.rng()) * perc(0.0003, 0.007)(x) }));

export const fireCast = (t: Track): void => {
  const d = 2.4;
  t.noise({ dur: d, type: 'lp', f: (x) => 420 + 90 * Math.sin(x * 7.1) + 60 * Math.sin(x * 11.3), q: 0.7, amp: (x) => 0.55 + 0.14 * Math.sin(x * 9.2) + 0.1 * Math.sin(x * 14.9) });
  t.noise({ dur: d, f: 1500, q: 0.6, amp: (x) => 0.12 + 0.05 * Math.sin(x * 12.7) });
  crackle(t, 70, 0, d, 0.5);
};
export const fireRelease = (t: Track): void => {
  t.noise({ dur: 0.5, f: (x) => 260 + 1500 * bell(0.5, 0.22, 1.2)(x), q: 0.9, amp: bell(0.5, 0.18, 1.7) });
  t.tone({ dur: 0.36, f: glide(150, 58, 0.16), amp: (x) => 0.85 * perc(0.012, 0.24)(x) });
  crackle(t, 16, 0.05, 0.42, 0.4);
  t.drive(1.6);
};
export const fireHit = (t: Track): void => {
  t.noise({ dur: 0.02, type: 'hp', f: 1500, amp: (x) => 0.6 * perc(0.0005, 0.014)(x) });
  t.tone({ dur: 0.6, f: glide(128, 36, 0.15), amp: (x) => 0.85 * perc(0.002, 0.3)(x) });
  t.noise({ dur: 0.55, type: 'lp', f: glide(3600, 420, 0.36), q: 0.8, amp: (x) => 2.0 * perc(0.003, 0.34)(x) });
  crackle(t, 30, 0.04, 0.6, 0.9);
  t.drive(2);
};

/** Pitch falls through the floor in 150 ms: the ear reads it as distance collapsing. */
export const arcaneRelease = (t: Track): void => {
  t.tone({ dur: 0.24, f: glide(t.vary(1750, 0.05), 210, 0.15), amp: (x) => 0.7 * perc(0.002, 0.18)(x), fm: { ratio: 1.41, depth: (x) => 0.55 * perc(0.001, 0.12)(x) } });
  t.tone({ dur: 0.3, f: glide(210, 70, 0.1), amp: (x) => 0.7 * perc(0.002, 0.2)(x) });
  t.modes(plate(t, t.vary(1500, 0.06), 0.22, GLASS.slice(0, 4), 0.6), { amp: 0.18, at: 0.01 });
  t.noise({ dur: 0.18, f: glide(4200, 1100, 0.14), q: 1.8, amp: (x) => 0.35 * perc(0.002, 0.12)(x) });
  t.drive(1.6);
};
/** Blink: a breath drawn in, nothing for an instant, and the crack of air closing somewhere else. */
export const blink = (t: Track): void => {
  t.noise({ dur: 0.11, f: glide(700, 4600, 0.11), q: 1.8, amp: (x) => 0.8 * swell(0.11, 3)(x) });
  t.tone({ dur: 0.11, f: glide(240, 1500, 0.11), amp: (x) => 0.45 * swell(0.11, 3)(x), fm: { ratio: 1.41, depth: 0.35 } });
  t.noise({ at: 0.14, dur: 0.06, type: 'hp', f: 1500, amp: (x) => 0.8 * perc(0.0005, 0.03)(x) });
  t.tone({ at: 0.14, dur: 0.3, f: glide(t.vary(620, 0.05), 90, 0.12), amp: (x) => 0.8 * perc(0.001, 0.18)(x), fm: { ratio: 1.41, depth: (x) => 0.5 * perc(0.001, 0.1)(x) } });
  t.modes(plate(t, t.vary(1900, 0.06), 0.3, GLASS.slice(0, 4), 0.6), { at: 0.15, amp: 0.2 });
  t.drive(1.5);
};
/** 115 ms of everything being pulled in. Stops dead; the hit supplies the other half. */
export const arcaneSuck = (t: Track): void => {
  const d = 0.115;
  t.noise({ dur: d, f: glide(500, 3800, d), q: 2, amp: (x) => 0.8 * swell(d, 3.5)(x) });
  t.tone({ dur: d, f: glide(180, 1150, d), amp: (x) => 0.5 * swell(d, 3)(x), fm: { ratio: 1.41, depth: 0.3 } });
};
export const arcaneHit = (t: Track): void => {
  t.noise({ dur: 0.03, type: 'hp', f: 1600, amp: (x) => 0.9 * perc(0.0004, 0.02)(x) });
  t.tone({ dur: 0.7, f: glide(165, 36, 0.2), amp: (x) => 1.0 * perc(0.0015, 0.36)(x) });
  t.tone({ dur: 0.4, f: glide(t.vary(980, 0.05), 120, 0.2), amp: (x) => 0.55 * perc(0.001, 0.25)(x), fm: { ratio: 1.73, depth: (x) => 0.9 * perc(0.001, 0.2)(x) } });
  t.modes(plate(t, t.vary(1180, 0.05), 0.55, GLASS, 0.74), { amp: 0.42, at: 0.006 });
  t.noise({ dur: 0.35, type: 'lp', f: glide(4600, 480, 0.24), amp: (x) => 1.4 * perc(0.0015, 0.24)(x) });
  t.drive(2);
};
/** The mage's wand tap: a small, dry version of the same family. */
export const arcaneTap = (t: Track): void => {
  t.tone({ dur: 0.12, f: glide(t.vary(1250, 0.08), 420, 0.07), amp: (x) => 0.6 * perc(0.002, 0.09)(x), fm: { ratio: 1.41, depth: (x) => 0.35 * perc(0.001, 0.07)(x) } });
  t.noise({ dur: 0.08, f: 2600, q: 1.8, amp: (x) => 0.25 * perc(0.001, 0.05)(x) });
};
export const arcaneTapHit = (t: Track): void => {
  t.tone({ dur: 0.16, f: glide(230, 96, 0.05), amp: (x) => 0.6 * perc(0.001, 0.09)(x) });
  t.modes(plate(t, t.vary(1250, 0.08), 0.16, GLASS.slice(0, 3), 0.6), { amp: 0.5 });
  t.noise({ dur: 0.08, f: 1300, q: 0.8, amp: (x) => 1.1 * perc(0.001, 0.05)(x) });
};

/** Frost Nova: the ground cracks outward (accelerating splits), rings once, and stands. */
export const iceNova = (t: Track): void => {
  t.tone({ dur: 0.5, f: glide(118, 42, 0.14), amp: (x) => 0.75 * perc(0.002, 0.28)(x) });
  for (let i = 0; i < 9; i++) {
    const at = 0.16 * (i / 9) ** 1.4;
    t.noise({ at, dur: 0.05, f: t.vary(1900 + i * 210, 0.12), q: 1.4, amp: (x) => (1.6 - i * 0.08) * perc(0.0004, 0.026)(x) });
    t.modes([{ f: t.vary(620 + i * 90, 0.08), decay: 0.05, amp: 0.5 }], { at });
  }
  t.modes(plate(t, t.vary(1560, 0.03), 0.85, GLASS, 0.7), { at: 0.07, amp: 0.34 });
  t.modes(plate(t, t.vary(2090, 0.03), 0.65, GLASS.slice(0, 4), 0.66), { at: 0.1, amp: 0.22 });
  t.noise({ at: 0.02, dur: 0.5, f: glide(5200, 1500, 0.4), q: 0.9, amp: (x) => 0.32 * perc(0.01, 0.32)(x) });
  t.drive(1.7);
};
export const iceShatter = (t: Track): void => {
  t.noise({ dur: 0.1, type: 'hp', f: 2200, amp: (x) => 0.4 * perc(0.001, 0.06)(x) });
  t.scatter(26, 0, 0.5, (at) => t.modes([{ f: 1700 + 3600 * t.rng(), decay: 0.09 + 0.12 * t.rng(), amp: 0.25 + 0.4 * t.rng() }], { at, amp: 0.5 * (1 - at) }));
};
export const iceHit = (t: Track): void => {
  t.noise({ dur: 0.05, f: 2600, q: 1.2, amp: (x) => 0.7 * perc(0.0005, 0.03)(x) });
  t.modes(plate(t, t.vary(1850, 0.1), 0.2, GLASS.slice(0, 4), 0.6), { amp: 0.32 });
  t.tone({ dur: 0.15, f: glide(170, 70, 0.05), amp: (x) => 0.7 * perc(0.001, 0.09)(x) });
};

const note = (semi: number, base = 523.25): number => base * 2 ** (semi / 12);
/** Soft mallet on glass. Slight chorus, no hard attack: healing must never startle. */
const chime = (t: Track, f: number, at: number, amp: number, decay: number): void => {
  for (const [r, a, d] of [[1, 1, 1], [2.003, 0.28, 0.6], [3.01, 0.1, 0.35], [0.5, 0.16, 1.1]] as const) t.modes([{ f: f * r, decay: decay * d, amp: a }, { f: f * r * 1.0025, decay: decay * d, amp: a * 0.6 }], { at, amp, attack: 0.007 });
};
export const healCast = (t: Track): void => {
  const d = 2.4;
  for (const [i, s] of [-12, -5, 0, 7].entries()) t.tone({ dur: d, f: note(s, 440) * (1 + 0.0015 * i), amp: (x) => 0.2 * (0.7 + 0.3 * Math.sin(x * (1.7 + i * 0.6) + i)), shape: 0 });
  t.noise({ dur: d, f: 3600, q: 1.4, amp: (x) => 0.05 + 0.025 * Math.sin(x * 5.2) });
};
export const heal = (t: Track): void => {
  // A rising added-sixth chord: resolved, warm, never a fanfare. A few inversions keep it from becoming a jingle.
  const set = [[0, 4, 7, 9], [0, 4, 7, 12], [-5, 0, 4, 9]][Math.floor(t.rng() * 3)]!;
  set.forEach((s, i) => chime(t, note(s), i * 0.052, 0.4 - i * 0.03, 0.85));
  t.noise({ dur: 0.6, f: glide(2600, 5200, 0.5), q: 1.6, amp: (x) => 0.05 * bell(0.6, 0.3, 1.5)(x) });
};
export const renew = (t: Track): void => { [7, 12, 16].forEach((s, i) => chime(t, note(s), i * 0.07, 0.34, 0.6)); };
export const hotTick = (t: Track): void => chime(t, note([0, 4, 7, 9, 12][Math.floor(t.rng() * 5)]!), 0, 0.4, 0.42);
export const dotTick = (t: Track): void => {
  t.scatter(3, 0, 0.07, (at) => { const f = 240 + 260 * t.rng(); t.tone({ at, dur: 0.05, f: glide(f, f * 1.7, 0.035), amp: (x) => 0.5 * bell(0.05, 0.3, 1.2)(x) }); });
  t.noise({ dur: 0.09, type: 'lp', f: 900, amp: (x) => 0.25 * perc(0.004, 0.06)(x) });
};

/**
 * "You did that." Three beats in 90 ms: the crack of something breaking, the floor dropping, and
 * a clean fifth ringing up out of the debris. Nothing else in the game uses that interval.
 */
export const interrupt = (t: Track): void => {
  t.noise({ dur: 0.04, type: 'hp', f: 1500, amp: (x) => 1.0 * perc(0.0004, 0.025)(x) });
  t.tone({ dur: 0.45, f: glide(172, 50, 0.09), amp: (x) => 0.85 * perc(0.0015, 0.24)(x) });
  t.noise({ dur: 0.09, f: 1100, q: 0.7, amp: (x) => 1.1 * perc(0.0006, 0.06)(x) });
  t.scatter(15, 0.01, 0.3, (at) => t.modes([{ f: 1900 + 3000 * t.rng(), decay: 0.09 + 0.1 * t.rng(), amp: 0.32 }], { at, amp: 0.55 * (1 - at * 2) }));
  for (const [s, at, a] of [[7, 0.045, 0.55], [14, 0.105, 0.62]] as const) {
    chime(t, note(s), at, a, 0.7);
    t.modes(plate(t, note(s), 0.4, BELL, 0.62), { at, amp: 0.12 });
  }
  t.drive(1.5);
};
/** The same break, heard from someone else's fight. */
export const interruptFar = (t: Track): void => {
  t.noise({ dur: 0.04, type: 'hp', f: 1500, amp: (x) => 0.8 * perc(0.0004, 0.022)(x) });
  t.scatter(9, 0.01, 0.2, (at) => t.modes([{ f: 1900 + 2600 * t.rng(), decay: 0.1, amp: 0.3 }], { at, amp: 0.6 }));
  t.tone({ dur: 0.25, f: glide(160, 60, 0.07), amp: (x) => 0.9 * perc(0.0015, 0.15)(x) });
};
export const fizzle = (t: Track): void => {
  t.noise({ dur: 0.16, f: glide(1800, 500, 0.14), q: 1.2, amp: (x) => 0.5 * perc(0.004, 0.11)(x) });
  t.tone({ dur: 0.12, f: glide(330, 190, 0.1), amp: (x) => 0.3 * perc(0.004, 0.09)(x) });
};
