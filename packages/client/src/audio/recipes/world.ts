import { BELL, bell, glide, perc, plate, type Track } from '../dsp.ts';

/** Feet, weather, rewards and buttons. */
const note = (semi: number, base = 523.25): number => base * 2 ** (semi / 12);
const pling = (t: Track, f: number, at: number, amp: number, decay: number, attack = 0.002): void =>
  t.modes([{ f, decay, amp: 1 }, { f: f * 2.005, decay: decay * 0.55, amp: 0.36 }, { f: f * 3.99, decay: decay * 0.25, amp: 0.14 }], { at, amp, attack });

export const stepGrass = (t: Track): void => {
  t.noise({ dur: 0.12, f: t.vary(1500, 0.25), q: 0.7, amp: (x) => 0.5 * bell(0.12, 0.3, 1.3)(x) });
  t.tone({ dur: 0.08, f: glide(t.vary(105, 0.12), 60, 0.04), amp: (x) => 0.7 * perc(0.003, 0.05)(x) });
  t.scatter(3, 0.02, 0.09, (at) => t.noise({ at, dur: 0.02, f: 3200, q: 1, amp: (x) => 0.16 * perc(0.002, 0.012)(x) }));
};
export const stepAsh = (t: Track): void => {
  // Cinders: grit under the sole, a drier knock.
  t.tone({ dur: 0.08, f: glide(t.vary(122, 0.12), 66, 0.035), amp: (x) => 0.7 * perc(0.002, 0.045)(x) });
  t.scatter(9, 0, 0.1, (at) => t.noise({ at, dur: 0.012, f: t.vary(2100, 0.4), q: 1.8, amp: (x) => 0.42 * (0.4 + 0.6 * t.rng()) * perc(0.0005, 0.007)(x) }));
  t.noise({ dur: 0.1, f: 800, q: 0.8, amp: (x) => 0.35 * bell(0.1, 0.25, 1.4)(x) });
};
export const stepStone = (t: Track): void => {
  // Paving: a hard heel, then the toe a moment later. No rustle at all.
  t.tone({ dur: 0.05, f: glide(t.vary(212, 0.1), 128, 0.02), amp: (x) => 0.62 * perc(0.0008, 0.022)(x) });
  t.noise({ dur: 0.03, f: t.vary(2350, 0.18), q: 1.5, amp: (x) => 0.6 * perc(0.0005, 0.009)(x) });
  t.noise({ at: t.vary(0.048, 0.2), dur: 0.025, f: t.vary(3100, 0.2), q: 1.7, amp: (x) => 0.24 * perc(0.0005, 0.007)(x) });
  t.noise({ dur: 0.09, type: 'lp', f: 620, amp: (x) => 0.24 * perc(0.002, 0.045)(x) });
};
export const stepDirt = (t: Track): void => {
  // Packed earth: a dull thud with a little loose grit on top.
  t.tone({ dur: 0.09, f: glide(t.vary(92, 0.12), 52, 0.04), amp: (x) => 0.85 * perc(0.003, 0.055)(x) });
  t.noise({ dur: 0.1, f: t.vary(980, 0.15), q: 0.7, amp: (x) => 0.75 * perc(0.004, 0.05)(x) });
  t.scatter(4, 0.01, 0.09, (at) => t.noise({ at, dur: 0.012, f: t.vary(2500, 0.3), q: 1.4, amp: (x) => 0.13 * perc(0.0006, 0.008)(x) }));
};
export const stepHeavy = (t: Track): void => {
  t.tone({ dur: 0.26, f: glide(t.vary(74, 0.08), 36, 0.08), amp: (x) => 1.2 * perc(0.004, 0.17)(x) });
  t.noise({ dur: 0.14, type: 'lp', f: 700, amp: (x) => 0.5 * perc(0.004, 0.09)(x) });
  t.scatter(5, 0.02, 0.14, (at) => t.noise({ at, dur: 0.015, f: t.vary(1500, 0.4), q: 1.6, amp: (x) => 0.2 * perc(0.0006, 0.01)(x) }));
};
export const jump = (t: Track): void => {
  t.noise({ dur: 0.16, f: glide(700, 1900, 0.13), q: 1, amp: (x) => 0.5 * bell(0.16, 0.35, 1.5)(x) });
  t.tone({ dur: 0.09, f: glide(95, 140, 0.07), amp: (x) => 0.4 * perc(0.004, 0.06)(x) });
};
export const land = (t: Track): void => {
  t.tone({ dur: 0.18, f: glide(120, 48, 0.06), amp: (x) => 1.0 * perc(0.002, 0.12)(x) });
  t.noise({ dur: 0.16, type: 'lp', f: glide(1900, 500, 0.12), amp: (x) => 0.6 * perc(0.003, 0.1)(x) });
};
export const dash = (t: Track): void => {
  t.noise({ dur: 0.44, f: (x) => 420 + 1900 * bell(0.44, 0.28, 1)(x), q: 1.2, amp: bell(0.44, 0.2, 1.7) });
  t.noise({ dur: 0.1, type: 'lp', f: 900, amp: (x) => 0.7 * perc(0.002, 0.07)(x) });
  t.tone({ dur: 0.16, f: glide(130, 62, 0.06), amp: (x) => 0.7 * perc(0.002, 0.1)(x) });
};

export const heartbeat = (t: Track): void => {
  for (const [at, a] of [[0, 1], [0.21, 0.72]] as const) {
    t.tone({ at, dur: 0.24, f: glide(68, 40, 0.09), amp: (x) => a * perc(0.008, 0.16)(x) });
    t.noise({ at, dur: 0.08, type: 'lp', f: 180, amp: (x) => 0.35 * a * perc(0.006, 0.05)(x) });
  }
};
export const deathPlayer = (t: Track): void => {
  t.tone({ dur: 0.6, f: glide(96, 34, 0.18), amp: (x) => 1.3 * perc(0.003, 0.4)(x) });
  t.noise({ dur: 0.4, type: 'lp', f: glide(1400, 260, 0.3), amp: (x) => 0.7 * perc(0.004, 0.28)(x) });
  // A low bell, minor: the fight goes on without you.
  t.modes(plate(t, 146.83, 2.4, BELL, 0.72), { at: 0.12, amp: 0.4, attack: 0.004 });
  t.modes(plate(t, 174.61, 1.9, BELL, 0.68), { at: 0.42, amp: 0.26, attack: 0.004 });
};
export const respawn = (t: Track): void => {
  t.noise({ dur: 1.1, f: glide(500, 4200, 0.9), q: 1.3, amp: (x) => 0.35 * bell(1.1, 0.7, 1.6)(x) });
  [-12, -5, 0, 7].forEach((s, i) => t.tone({ dur: 1.6, f: note(s), amp: (x) => 0.2 * bell(1.6, 0.45, 1.3)(x) * (0.9 + 0.1 * Math.sin(x * 9 + i)) }));
  [12, 16, 19].forEach((s, i) => pling(t, note(s), 0.62 + i * 0.07, 0.22, 0.9, 0.006));
};

/** Horn stab: additive brass whose brightness follows its loudness, like lips on a mouthpiece. */
const horn = (t: Track, f: number, at: number, dur: number, amp: number): void => {
  const e = (x: number) => Math.min(1, x / 0.035) * (x > dur - 0.12 ? Math.max(0, (dur - x) / 0.12) : 1) * (0.72 + 0.28 * Math.exp(-x * 5));
  for (let h = 1; h <= 9; h++) t.tone({ at, dur, f: (x) => f * h * (1 + 0.003 * Math.sin(x * 33) * Math.min(1, x * 3)), amp: (x) => (amp / h ** 0.9) * e(x) ** (1 + h * 0.22) });
};
export const levelUp = (t: Track): void => {
  for (const [s, at, d, a] of [[-12, 0, 0.16, 0.36], [-5, 0.15, 0.16, 0.36], [0, 0.3, 0.16, 0.38], [4, 0.45, 1.0, 0.34], [0, 0.45, 1.0, 0.26], [7, 0.45, 1.0, 0.3], [-12, 0.45, 1.0, 0.32]] as const) horn(t, note(s, 392), at, d, a);
  t.tone({ at: 0.45, dur: 0.6, f: glide(110, 49, 0.12), amp: (x) => 0.9 * perc(0.003, 0.4)(x) });
  t.noise({ at: 0.45, dur: 1.2, type: 'hp', f: 4200, amp: (x) => 0.12 * perc(0.002, 0.9)(x) });
  [12, 16, 19, 24].forEach((s, i) => pling(t, note(s, 392), 0.62 + i * 0.075, 0.15, 0.8));
  t.drive(1.3);
};

const coins = (t: Track, n: number): void => t.scatter(n, 0, 0.1, (at) => t.modes([{ f: 3100 + 1800 * t.rng(), decay: 0.09, amp: 0.4 }, { f: 5200 + 1400 * t.rng(), decay: 0.05, amp: 0.2 }], { at, amp: 0.4 }));
/** Rarity is told by how far the phrase climbs, so it can be heard without looking. */
export const lootCommon = (t: Track): void => { coins(t, 3); pling(t, note(0), 0.03, 0.45, 0.4); };
export const lootUncommon = (t: Track): void => { coins(t, 3); pling(t, note(0), 0.02, 0.42, 0.4); pling(t, note(7), 0.1, 0.45, 0.6); };
export const lootRare = (t: Track): void => { coins(t, 4); [0, 7, 12].forEach((s, i) => pling(t, note(s), 0.02 + i * 0.085, 0.42, 0.7)); t.noise({ at: 0.18, dur: 0.6, type: 'hp', f: 5000, amp: (x) => 0.05 * perc(0.02, 0.5)(x) }); };
export const lootEpic = (t: Track): void => {
  coins(t, 5);
  [0, 7, 12, 16, 21, 24].forEach((s, i) => pling(t, note(s), 0.02 + i * 0.08, 0.38, 1.2));
  t.modes(plate(t, note(-12), 1.6, BELL, 0.66), { at: 0.42, amp: 0.26, attack: 0.005 });
  t.noise({ at: 0.3, dur: 1.2, type: 'hp', f: 4800, amp: (x) => 0.07 * bell(1.2, 0.3, 1.4)(x) });
};

export const uiClick = (t: Track): void => { t.modes([{ f: t.vary(1150, 0.04), decay: 0.03, amp: 1 }, { f: 2300, decay: 0.015, amp: 0.4 }], { attack: 0.0015 }); };
export const uiError = (t: Track): void => { for (const [f, at] of [[196, 0], [174.6, 0.085]] as const) t.tone({ at, dur: 0.09, f, shape: 1, amp: (x) => 0.8 * bell(0.09, 0.2, 0.8)(x) }); };
export const uiReady = (t: Track): void => { pling(t, note(12), 0, 0.5, 0.16, 0.004); pling(t, note(16), 0.045, 0.35, 0.18, 0.004); };
export const uiTarget = (t: Track): void => { t.modes([{ f: 760, decay: 0.05, amp: 1 }, { f: 1140, decay: 0.04, amp: 0.6 }], { attack: 0.002 }); };

export const windLoop = (t: Track): void => {
  const d = 9;
  t.noise({ dur: d, f: (x) => 420 + 190 * Math.sin(x * 0.698) + 90 * Math.sin(x * 2.094 + 1), q: 1.1, amp: (x) => 0.55 + 0.25 * Math.sin(x * 0.698 + 2) + 0.12 * Math.sin(x * 2.094) });
  t.noise({ dur: d, f: (x) => 1500 + 420 * Math.sin(x * 1.396), q: 2.6, amp: (x) => 0.1 + 0.08 * Math.sin(x * 1.396 + 0.7) });
  t.noise({ dur: d, type: 'lp', f: 160, amp: 0.5 });
};
export const volcanoLoop = (t: Track): void => {
  const d = 11;
  t.noise({ dur: d, type: 'lp', f: (x) => 74 + 24 * Math.sin(x * 0.571), q: 0.9, amp: (x) => 0.9 + 0.35 * Math.sin(x * 1.142 + 0.5) });
  t.noise({ dur: d, f: 190, q: 1.4, amp: (x) => 0.12 + 0.1 * Math.sin(x * 0.571 + 2) });
  t.scatter(7, 0.5, d - 1.6, (at) => t.tone({ at, dur: 1.2, f: glide(56, 30, 0.6), amp: (x) => 0.3 * bell(1.2, 0.3, 1.5)(x) }));
};
