import { bell, glide, perc, type Track } from '../dsp.ts';

/** Yew, gut and goose feather. The string gives pitch, the limbs give knock, the arrow gives air. */
const loose = (t: Track, f: number, weight: number): void => {
  t.pluck({ f: t.vary(f, 0.05), dur: 0.34, amp: 0.75, damp: 0.5 });
  t.noise({ dur: 0.03, type: 'hp', f: 1600, amp: (x) => 0.8 * perc(0.0005, 0.018)(x) });
  t.modes([{ f: t.vary(410, 0.08), decay: 0.07, amp: 0.8 }, { f: t.vary(930, 0.08), decay: 0.045, amp: 0.5 }, { f: t.vary(1650, 0.08), decay: 0.03, amp: 0.3 }], {});
  t.tone({ dur: 0.3, f: glide(140 * (1.2 - weight * 0.3), 60, 0.08), amp: (x) => (0.4 + weight * 0.8) * perc(0.002, 0.12 + weight * 0.14)(x) });
  const d = 0.2 + weight * 0.14;
  t.noise({ at: 0.008, dur: d, amp: (x) => (0.4 + 0.3 * weight) * bell(d, 0.16, 1.7)(x), f: glide(t.vary(3400, 0.1), 900, d), q: 1.5 });
};
export const bowLoose = (t: Track): void => { loose(t, 196, 0); t.drive(1.5); };
export const bowHeavy = (t: Track): void => {
  loose(t, 118, 1);
  t.noise({ dur: 0.09, f: 750, q: 0.7, amp: (x) => 1.0 * perc(0.0008, 0.06)(x) });
  t.drive(2.1);
};
export const bowVolley = (t: Track): void => {
  for (let i = 0; i < 4; i++) { const at = i * 0.022; t.pluck({ at, f: t.vary(180, 0.12), dur: 0.26, amp: 0.4, damp: 0.55 }); t.noise({ at, dur: 0.26, amp: (x) => 0.4 * bell(0.26, 0.2, 1.6)(x), f: glide(t.vary(2400, 0.2), 4200, 0.26), q: 1.6 }); }
  t.modes([{ f: 380, decay: 0.08, amp: 0.8 }, { f: 860, decay: 0.05, amp: 0.4 }], {});
  t.drive(1.5);
};
/** Wood under load. Ticks speed up and rise as the draw deepens, so the ear knows how full it is. */
export const bowDraw = (t: Track): void => {
  const d = 1.4;
  t.noise({ dur: d, f: (x) => 240 + 260 * (x / d), q: 2.2, amp: (x) => 0.12 * Math.min(1, x * 6) * (0.4 + 0.6 * x / d) });
  for (let x = 0.05; x < d - 0.03; x += t.vary(0.105 - 0.075 * (x / d), 0.35)) {
    const u = x / d;
    t.modes([{ f: t.vary(300 + 420 * u, 0.12), decay: 0.035, amp: 0.5 }, { f: t.vary(820 + 700 * u, 0.12), decay: 0.02, amp: 0.3 }], { at: x, amp: 0.25 + 0.55 * u });
  }
  t.tone({ dur: d, f: (x) => 92 + 62 * (x / d) ** 1.5, amp: (x) => 0.16 * (x / d), shape: 2 });
};
export const arrowHit = (t: Track): void => {
  t.noise({ dur: 0.02, type: 'hp', f: 1800, amp: (x) => 0.7 * perc(0.0004, 0.012)(x) });
  t.modes([{ f: t.vary(360, 0.1), decay: 0.07, amp: 1 }, { f: t.vary(790, 0.1), decay: 0.045, amp: 0.55 }, { f: t.vary(1480, 0.1), decay: 0.03, amp: 0.4 }], { amp: 1.15 });
  t.tone({ dur: 0.2, f: glide(190, 84, 0.05), amp: (x) => 0.55 * perc(0.001, 0.1)(x) });
  // The shaft quivers.
  t.tone({ at: 0.02, dur: 0.16, f: t.vary(168, 0.06), amp: (x) => 0.18 * perc(0.004, 0.13)(x) * (0.6 + 0.4 * Math.sin(x * 260)) });
  t.drive(1.6);
};
export const arrowHeavy = (t: Track): void => {
  t.noise({ dur: 0.03, type: 'hp', f: 1400, amp: (x) => 0.9 * perc(0.0004, 0.02)(x) });
  t.noise({ dur: 0.24, type: 'lp', f: glide(3000, 380, 0.15), amp: (x) => 1.6 * perc(0.0012, 0.16)(x) });
  t.modes([{ f: t.vary(255, 0.06), decay: 0.12, amp: 1 }, { f: t.vary(560, 0.06), decay: 0.08, amp: 0.6 }, { f: t.vary(1210, 0.06), decay: 0.05, amp: 0.4 }], { amp: 1.3 });
  t.tone({ dur: 0.55, f: glide(140, 44, 0.12), amp: (x) => 0.95 * perc(0.0015, 0.3)(x) });
  t.drive(2.2);
};
/** Feathers overhead. */
export const arrowAir = (t: Track): void => {
  const d = t.vary(0.3, 0.15);
  t.noise({ dur: d, amp: bell(d, 0.4, 1.8), f: glide(t.vary(3300, 0.1), 1700, d), q: 5 });
  t.noise({ dur: d, amp: (x) => 0.4 * bell(d, 0.5, 2)(x), f: glide(1800, 900, d), q: 1.2 });
};
/** Three dozen arrows arriving over half a second: whistles first, then a hail of small knocks. */
export const volleyRain = (t: Track): void => {
  t.noise({ dur: 0.62, amp: (x) => 0.35 * bell(0.62, 0.5, 1.5)(x), f: glide(4200, 1500, 0.6), q: 1.6 });
  for (let i = 0; i < 30; i++) {
    const at = 0.1 + 0.52 * Math.sqrt((i + t.rng()) / 30), k = 0.35 + 0.65 * t.rng();
    t.modes([{ f: t.vary(340, 0.25), decay: 0.05, amp: 1 }, { f: t.vary(840, 0.25), decay: 0.03, amp: 0.4 }], { at, amp: 0.4 * k });
    t.tone({ at, dur: 0.09, f: glide(t.vary(170, 0.15), 80, 0.03), amp: (x) => 0.45 * k * perc(0.001, 0.05)(x) });
    t.noise({ at, dur: 0.02, type: 'hp', f: 2200, amp: (x) => 0.22 * k * perc(0.0004, 0.01)(x) });
  }
  t.drive(1.6);
};
export const poisonHit = (t: Track): void => {
  t.modes([{ f: 340, decay: 0.05, amp: 0.8 }, { f: 760, decay: 0.03, amp: 0.4 }], {});
  t.tone({ dur: 0.18, f: glide(170, 70, 0.05), amp: (x) => 0.7 * perc(0.001, 0.1)(x) });
  // Wet: a handful of bubbles, each a tiny upward chirp.
  t.scatter(9, 0.02, 0.26, (at) => { const f = 260 + 620 * t.rng(); t.tone({ at, dur: 0.05, f: glide(f, f * 1.9, 0.04), amp: (x) => 0.28 * bell(0.05, 0.3, 1.2)(x) }); });
  t.noise({ dur: 0.22, type: 'lp', f: glide(1500, 420, 0.18), q: 1.6, amp: (x) => 0.45 * perc(0.003, 0.17)(x) });
  t.drive(1.4);
};
