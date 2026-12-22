import { bell, glide, perc, plate, SHIELD, GLASS, type Track } from '../dsp.ts';

/**
 * Weapons and bodies. Every hit is three layers: a transient that says "now", a body that says
 * how heavy, and a tail that says what was hit. Metal lives above 700 Hz, weight below 160 Hz,
 * and the 2-4 kHz band where ears tire is kept for the transient only.
 */
export const swingLight = (t: Track): void => {
  const d = t.vary(0.2, 0.12), f = t.vary(1, 0.12);
  t.noise({ dur: d, amp: bell(d, 0.42, 2.2), f: (x) => f * (600 + 2100 * bell(d, 0.5, 1)(x)), q: 1.6 });
  t.noise({ dur: d, amp: (x) => 0.35 * bell(d, 0.5, 3)(x), f: (x) => f * (2600 + 1800 * bell(d, 0.5, 1)(x)), q: 1.1 });
};
export const swingHeavy = (t: Track): void => {
  const d = t.vary(0.33, 0.1), f = t.vary(1, 0.1);
  t.noise({ dur: d, amp: bell(d, 0.46, 1.8), f: (x) => f * (240 + 1050 * bell(d, 0.52, 1)(x)), q: 1.5 });
  t.noise({ dur: d, amp: (x) => 0.4 * bell(d, 0.5, 2.6)(x), f: (x) => f * (1200 + 1700 * bell(d, 0.5, 1)(x)), q: 1.2 });
  t.tone({ dur: d, f: (x) => 70 + 55 * bell(d, 0.5, 1)(x), amp: (x) => 0.13 * bell(d, 0.5, 2)(x) });
};
export const swingHuge = (t: Track): void => {
  const d = t.vary(0.5, 0.08), f = t.vary(1, 0.08);
  t.noise({ dur: d, amp: bell(d, 0.5, 1.6), f: (x) => f * (130 + 620 * bell(d, 0.55, 1)(x)), q: 1.3 });
  t.noise({ dur: d, amp: (x) => 0.35 * bell(d, 0.52, 2.4)(x), f: (x) => f * (700 + 1500 * bell(d, 0.5, 1)(x)), q: 1.1 });
  t.tone({ dur: d, f: (x) => 44 + 38 * bell(d, 0.55, 1)(x), amp: (x) => 0.24 * bell(d, 0.52, 1.6)(x) });
};

const thump = (t: Track, f0: number, f1: number, time: number, amp: number, at = 0): void =>
  t.tone({ at, dur: time * 1.6, f: glide(t.vary(f0, 0.08), f1, time * 0.5), amp: (x) => amp * perc(0.002, time)(x) });
const tick = (t: Track, f: number, amp: number, at = 0, len = 0.012): void => t.noise({ at, dur: len * 2, type: 'hp', f, amp: (x) => amp * perc(0.0004, len)(x) });

/** The knock between boom and crack. This is the part a laptop speaker can actually play. */
const knock = (t: Track, f: number, amp: number, decay = 0.07, at = 0): void =>
  t.modes([{ f: t.vary(f, 0.08), decay, amp: 1 }, { f: t.vary(f * 1.83, 0.08), decay: decay * 0.7, amp: 0.6 }, { f: t.vary(f * 2.9, 0.08), decay: decay * 0.5, amp: 0.35 }], { at, amp });

export const hitArmor = (t: Track): void => {
  tick(t, 2600, 0.9);
  t.modes(plate(t, t.vary(820, 0.14), 0.24, SHIELD.slice(0, 7), 0.78), { amp: 0.62 });
  t.noise({ dur: 0.1, f: t.vary(1250, 0.15), q: 0.8, amp: (x) => 1.5 * perc(0.001, 0.07)(x) });
  knock(t, 330, 0.55);
  thump(t, 165, 70, 0.13, 0.62);
  t.drive(1.5);
};
/** Slate over muscle: the clang is there but someone has a hand on it. Short, low, no ring. */
export const hitSlate = (t: Track): void => {
  tick(t, 1700, 0.75);
  t.modes(plate(t, t.vary(410, 0.12), 0.085, SHIELD.slice(0, 5), 0.6), { amp: 0.95 });
  knock(t, 262, 0.95, 0.075);
  thump(t, 128, 54, 0.15, 0.7);
  t.noise({ dur: 0.07, f: t.vary(720, 0.15), q: 0.9, amp: (x) => 1.1 * perc(0.001, 0.045)(x) });
  t.drive(1.7);
};
export const hitFlesh = (t: Track): void => {
  tick(t, 1500, 0.5);
  thump(t, 165, 62, 0.14, 0.75);
  knock(t, 235, 0.75, 0.085);
  t.noise({ dur: 0.14, type: 'lp', f: glide(2100, 480, 0.09), q: 0.9, amp: (x) => 1.7 * perc(0.0015, 0.1)(x) });
  // A second, softer give: cloth and leather settling.
  t.noise({ at: 0.035, dur: 0.12, f: t.vary(800, 0.2), q: 0.7, amp: (x) => 0.7 * perc(0.01, 0.08)(x) });
  t.drive(1.6);
};
export const hitStone = (t: Track): void => {
  tick(t, 1900, 0.8);
  thump(t, 135, 50, 0.2, 0.85);
  knock(t, 300, 1.0, 0.08);
  t.modes([520, 910, 1430].map((f, i) => ({ f: t.vary(f, 0.1), decay: 0.06 - i * 0.008, amp: 0.7 ** i })), { amp: 0.7 });
  t.noise({ dur: 0.09, f: 1150, q: 0.7, amp: (x) => 1.2 * perc(0.0008, 0.06)(x) });
  t.scatter(7, 0.03, 0.22, (at) => t.noise({ at, dur: 0.03, f: t.vary(1500, 0.5), q: 2.2, amp: (x) => 0.5 * perc(0.0006, 0.02)(x) }));
  t.drive(1.6);
};
export const hitHeavy = (t: Track): void => {
  tick(t, 1700, 0.7);
  thump(t, 120, 42, 0.28, 1.0);
  knock(t, 205, 1.05, 0.11);
  t.noise({ dur: 0.24, type: 'lp', f: glide(2400, 320, 0.16), q: 0.8, amp: (x) => 1.7 * perc(0.0015, 0.16)(x) });
  t.modes(plate(t, t.vary(420, 0.12), 0.24, SHIELD.slice(0, 5), 0.66), { amp: 0.45 });
  t.drive(2);
};

/** The warrior's signature: a door-sized piece of brass meeting something solid. */
export const shieldSlam = (t: Track): void => {
  tick(t, 2200, 1);
  t.noise({ dur: 0.12, f: 1000, q: 0.7, amp: (x) => 1.6 * perc(0.0008, 0.08)(x) });
  t.modes(plate(t, t.vary(298, 0.05), 0.82, SHIELD, 0.84), { amp: 0.62 });
  t.modes(plate(t, t.vary(447, 0.05), 0.55, SHIELD.slice(0, 6), 0.76), { amp: 0.34, at: 0.004 });
  thump(t, 140, 44, 0.36, 1.05);
  t.drive(1.7);
};
/** Shorter, duller, closer to the face: bone, not bell. */
export const shieldBash = (t: Track): void => {
  tick(t, 2000, 0.9);
  t.modes(plate(t, t.vary(505, 0.06), 0.22, SHIELD.slice(0, 7), 0.74), { amp: 0.75 });
  knock(t, 260, 0.7);
  thump(t, 190, 64, 0.17, 0.85);
  t.noise({ dur: 0.09, f: 900, q: 0.8, amp: (x) => 1.5 * perc(0.001, 0.06)(x) });
  // Two close partials beat against each other: the ringing in its ears.
  t.modes([{ f: t.vary(1980, 0.02), decay: 0.46, amp: 0.16 }, { f: t.vary(2010, 0.02), decay: 0.46, amp: 0.16 }], { at: 0.02 });
  t.drive(1.8);
};
export const stanceUp = (t: Track): void => {
  t.noise({ dur: 0.16, f: glide(900, 3200, 0.15), q: 3, amp: (x) => 0.5 * bell(0.16, 0.8, 1.5)(x) });
  for (let i = 0; i < 3; i++) t.modes(plate(t, 520 + i * 95, 0.24, SHIELD.slice(0, 6), 0.7), { at: 0.12 + i * 0.028, amp: 0.34 });
  thump(t, 120, 60, 0.18, 0.7, 0.12);
};
export const gear = (t: Track): void => {
  t.noise({ dur: 0.1, f: t.vary(1700, 0.25), q: 0.9, amp: (x) => 0.5 * bell(0.1, 0.3, 1.6)(x) });
  t.modes(plate(t, t.vary(1900, 0.2), 0.05, GLASS.slice(0, 3), 0.6), { at: 0.015, amp: 0.2 });
};

/** Laid over any critical hit: a blade-bright "shing" on top and one more floor underneath. */
export const crit = (t: Track): void => {
  t.modes(plate(t, t.vary(2150, 0.05), 0.46, GLASS.slice(0, 4), 0.62), { amp: 0.62, attack: 0.002 });
  t.noise({ dur: 0.2, type: 'hp', f: 3800, amp: (x) => 0.3 * perc(0.001, 0.13)(x) });
  thump(t, 105, 40, 0.28, 0.8);
  knock(t, 390, 0.6, 0.09);
  t.noise({ dur: 0.05, f: 1500, q: 0.8, amp: (x) => 1.0 * perc(0.0006, 0.035)(x) });
  t.drive(1.4);
};
/** My own body taking it. Low and close; it must be felt, not heard as another hit out there. */
export const hurt = (t: Track): void => {
  thump(t, 118, 48, 0.2, 1.0);
  knock(t, 190, 0.6, 0.08);
  t.noise({ dur: 0.16, type: 'lp', f: glide(1100, 260, 0.12), amp: (x) => 1.3 * perc(0.002, 0.11)(x) });
  t.drive(1.6);
};
export const deflect = (t: Track): void => {
  t.modes(plate(t, t.vary(1250, 0.1), 0.12, SHIELD.slice(0, 5), 0.6), { amp: 0.4 });
  t.noise({ dur: 0.08, f: 2200, q: 1.2, amp: (x) => 0.3 * perc(0.001, 0.05)(x) });
};
