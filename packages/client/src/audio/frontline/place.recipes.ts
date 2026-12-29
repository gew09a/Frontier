import { bell, glide, perc, type Track } from '../dsp.ts';
import { knock } from '../recipes/throats.ts';
import { letGo, piece, valley } from './war.recipes.ts';

/** The land of the crossing by ear: hands at work, what has torn, what gives way, and who lives there. */
const TAU = Math.PI * 2;

// ── Hands ───────────────────────────────────────────────────────────────────────
/** A wooden hammer on a wooden peg: it rings higher the deeper the peg sits. */
export const mallet = (t: Track): void => {
  const f = t.vary(1, 0.14);
  t.modes([{ f: 268 * f, decay: 0.1, amp: 1 }, { f: 590 * f, decay: 0.07, amp: 0.8 }, { f: 1180 * f, decay: 0.04, amp: 0.45 }, { f: 2050 * f, decay: 0.02, amp: 0.25 }], { amp: 1 });
  t.noise({ dur: 0.03, f: 1500, q: 0.8, amp: (x) => 0.7 * perc(0.0006, 0.014)(x) });
  t.tone({ dur: 0.09, f: glide(170, 96, 0.03), amp: (x) => 0.55 * perc(0.001, 0.06)(x) });
};
/** Two at a long saw: there, back, there, back, and never quite as fast as they would like. */
export const saw = (t: Track): void => {
  let at = 0.02; const wood = t.vary(1, 0.12);
  for (let i = 0; i < 4; i++) {
    const d = t.vary(i % 2 ? 0.34 : 0.4, 0.08), up = i % 2 ? 1.18 : 1;
    t.noise({ at, dur: d, f: (x) => wood * up * (1050 + 420 * bell(d, 0.5, 1)(x)), q: 1.8, amp: (x) => bell(d, 0.4, 0.8)(x) * (0.55 + 0.45 * Math.sin(x * TAU * 62)) });
    t.noise({ at, dur: d, f: wood * up * 430, q: 3, amp: (x) => 0.9 * bell(d, 0.45, 0.9)(x) * (0.6 + 0.4 * Math.sin(x * TAU * 62)) });
    at += d + 0.05 + 0.03 * t.rng();
  }
  t.drive(1.2);
};
/** A plank thrown down on others. */
export const plank = (t: Track): void => {
  for (const [at, a] of [[0, 1], [0.085, 0.6], [0.15, 0.3]] as const) { t.modes([{ f: t.vary(196, 0.06), decay: 0.16, amp: 1 }, { f: t.vary(455, 0.06), decay: 0.1, amp: 0.8 }, { f: t.vary(910, 0.08), decay: 0.05, amp: 0.4 }], { at, amp: a }); t.noise({ at, dur: 0.05, f: 1200, q: 0.7, amp: (x) => 0.7 * a * perc(0.0006, 0.025)(x) }); }
};

// ── What has torn ───────────────────────────────────────────────────────────────
/** A tear, as long as it is open. Two notes too low to be notes rub against each other, and high up something that is no interval at all goes on falling and never gets anywhere. */
export const tearHum = (t: Track): void => {
  const d = 7, p = t.rng() * 6;
  for (const [f, a] of [[38, 0.9], [40.6, 0.8], [76.4, 0.5], [81, 0.42], [114.6, 0.3], [121.5, 0.26]] as const) t.tone({ dur: d, f: (x) => f * (1 + 0.006 * Math.sin(x * 0.9 + p)), shape: 1, amp: a });
  // Falls for ever: when the one has gone, the next has long begun above it.
  for (let k = 0; k < 4; k++) t.tone({ dur: d, f: (x) => { const u = ((k + x / d) / 4) % 1; return 620 * 2 ** (-2 * u); }, amp: (x) => { const u = ((k + x / d) / 4) % 1; return 0.16 * Math.sin(Math.PI * u) ** 2; }, fm: { ratio: 1.414, depth: 0.5 } });
  t.noise({ dur: d, f: (x) => 300 + 90 * Math.sin(x * 1.3 + p), q: 11, amp: (x) => 0.5 + 0.35 * Math.sin(x * 2.1 + p) });
  t.drive(1.25); piece(t);
};
const shard = (t: Track, at: number, f: number, amp: number): void => t.modes([{ f, decay: 0.42, amp: 1 }, { f: f * 1.483, decay: 0.3, amp: 0.7 }, { f: f * 2.117, decay: 0.2, amp: 0.5 }, { f: f * 3.29, decay: 0.1, amp: 0.3 }], { at, amp });
/** Air breaks as a glaze does. */
export const tearCrack = (t: Track): void => {
  const n = 3 + Math.floor(3 * t.rng());
  t.noise({ dur: 0.05, type: 'hp', f: 2600, amp: (x) => 0.9 * perc(0.0004, 0.02)(x) });
  for (let i = 0; i < n; i++) shard(t, i * i * 0.028 + 0.01 * t.rng(), t.vary(1150 + 260 * i, 0.12), 0.5 * (1 - i * 0.12));
  t.tone({ dur: 0.5, f: glide(86, 41, 0.3), amp: (x) => 0.6 * perc(0.004, 0.36)(x) }); valley(t, [[0.16, 0.25, 1800]]); letGo(t, 0.7);
};
/** It opens, or it opens wider: everything is drawn in, and then it is there. */
export const tearOpen = (t: Track): void => {
  t.noise({ dur: 1.5, f: glide(240, 2300, 1.45), q: 1.3, amp: (x) => 0.75 * Math.exp(4.2 * (x / 1.5 - 1)) });
  t.tone({ dur: 1.5, f: glide(52, 168, 1.5), shape: 2, amp: (x) => 0.4 * Math.exp(3.4 * (x / 1.5 - 1)) });
  t.noise({ at: 1.5, dur: 0.1, type: 'hp', f: 1500, amp: (x) => 1.4 * perc(0.0004, 0.045)(x) });
  for (let i = 0; i < 9; i++) shard(t, 1.5 + i * 0.05 + 0.04 * t.rng(), t.vary(820 + 190 * i, 0.2), 0.42 * (1 - i * 0.07));
  t.tone({ at: 1.5, dur: 2, f: glide(116, 34, 0.7), shape: 1, amp: (x) => 1.1 * perc(0.004, 1.5)(x) }); t.noise({ at: 1.5, dur: 1.6, type: 'lp', f: glide(1300, 210, 0.9), amp: (x) => 0.9 * perc(0.004, 1.2)(x) });
  t.drive(1.7); valley(t, [[0.37, 0.24, 700]]); letGo(t, 2.9);
};
/** It closes, and one's ears with it. */
export const tearShut = (t: Track): void => {
  t.noise({ dur: 0.9, f: glide(1900, 260, 0.85), q: 1.2, amp: (x) => 0.8 * Math.min(1, x / 0.12) * Math.exp(3 * (x / 0.9 - 1)) });
  t.tone({ dur: 0.9, f: glide(150, 46, 0.9), shape: 1, amp: (x) => 0.55 * Math.min(1, x / 0.12) * Math.exp(2.6 * (x / 0.9 - 1)) });
  t.tone({ at: 0.9, dur: 0.9, f: glide(120, 58, 0.08), amp: (x) => perc(0.002, 0.6)(x) }); t.noise({ at: 0.9, dur: 0.3, type: 'lp', f: 900, amp: (x) => perc(0.001, 0.12)(x) });
  // What is left of it: plain air, and birds would be next.
  t.modes([{ f: 392, decay: 1.6, amp: 0.3 }, { f: 588, decay: 1.2, amp: 0.2 }], { at: 1.0, amp: 1, attack: 0.05 });
  t.drive(1.3); letGo(t, 1.9);
};
/** The hole we came by. Behind it a town burns that everybody here was born in: wind, a long way off fire, and a chord that holds. It is home, after all. */
export const portalAir = (t: Track): void => {
  const d = 7, p = t.rng() * 6;
  for (const [f, a] of [[73.4, 0.4], [110, 0.34], [146.8, 0.2], [220.4, 0.1], [293.2, 0.05]] as const) t.tone({ dur: d, f: (x) => f * (1 + 0.0022 * Math.sin(x * 1.1 + f + p)), shape: 1, amp: (x) => a * (0.8 + 0.2 * Math.sin(x * 0.9 + f)) });
  t.noise({ dur: d, type: 'lp', f: (x) => 260 + 80 * Math.sin(x * 0.9 + p), amp: (x) => 0.6 + 0.2 * Math.sin(x * 1.7 + p) });
  t.noise({ dur: d, f: (x) => 640 + 150 * Math.sin(x * 0.8 + p), q: 5, amp: (x) => 0.32 + 0.2 * Math.sin(x * 1.2) });
  t.scatter(34, 0, d - 0.05, (at) => t.noise({ at, dur: 0.014, f: t.vary(1300, 0.5), q: 1.4, amp: (x) => 0.9 * t.rng() ** 2 * perc(0.0005, 0.008)(x) }));
  piece(t);
};
/** One of the plates that hang round it touches another. */
export const portalGlass = (t: Track): void => { const f = t.vary(1320, 0.2); for (const [at, r, a] of [[0, 1, 1], [0.09 + 0.05 * t.rng(), 1.26, 0.5]] as const) t.modes([{ f: f * r, decay: 1.2, amp: 0.6 }, { f: f * r * 2.32, decay: 0.7, amp: 0.3 }, { f: f * r * 3.76, decay: 0.35, amp: 0.14 }], { at, amp: a, attack: 0.003 }); };
/** The ward in a gate gives way: many voices on one note, the note goes up, and then iron, stone and dust. */
export const gateBreaks = (t: Track): void => {
  const V: readonly (readonly [number, number, number])[] = [[470, 5, 1], [860, 5, 0.6], [2400, 7, 0.2]];
  for (const [f, a] of [[98, 0.7], [147, 0.6], [196.6, 0.5], [245, 0.3]] as const) t.voice({ dur: 1.15, f: (x) => f * (1 + 0.12 * (x / 1.15) ** 2) * (1 + 0.006 * Math.sin(x * 30 + f)), amp: (x) => a * Math.min(1, x / 0.2) * (0.4 + 0.6 * (x / 1.15)), formants: V, rough: 0.2, breath: 0.2 });
  t.noise({ at: 1.12, dur: 0.12, f: 1500, q: 0.6, amp: (x) => 2 * perc(0.0004, 0.05)(x) });
  for (let i = 0; i < 6; i++) shard(t, 1.12 + 0.05 * i, t.vary(900 + 240 * i, 0.15), 0.6 * (1 - i * 0.1));
  // Iron that has held for a hundred years.
  t.noise({ at: 1.25, dur: 0.9, f: (x) => 410 + 260 * x + 30 * Math.sin(x * 90), q: 16, amp: (x) => 9 * bell(0.9, 0.35, 0.9)(x) * (0.7 + 0.3 * Math.sin(x * 140)) });
  t.tone({ at: 1.95, dur: 1.2, f: glide(130, 40, 0.16), amp: (x) => 1.6 * perc(0.002, 0.8)(x) }); t.noise({ at: 1.95, dur: 1.5, type: 'lp', f: glide(2400, 260, 1.1), amp: (x) => 1.5 * perc(0.002, 1.1)(x) });
  t.scatter(22, 1.98, 3.3, (at) => { const a = 1 - (at - 1.98) / 1.6; knock(t, at, 0.9 * a, 0.35 + 0.5 * t.rng()); if (t.rng() < 0.4) t.tone({ at, dur: 0.16, f: glide(120, 66, 0.05), amp: (x) => 0.7 * a * perc(0.002, 0.1)(x) }); });
  t.drive(1.9); valley(t, [[0.31, 0.2, 900], [0.7, 0.11, 600]]); letGo(t, 3.5);
};

// ── Who lives there ─────────────────────────────────────────────────────────────
const DOG: readonly (readonly [number, number, number])[] = [[560, 4, 1], [1150, 5, 0.8], [2300, 6, 0.25]];
/** A dog behind a house: something has moved, or it would like something to move. */
export const dogFar = (t: Track): void => {
  const f = t.vary(300, 0.22), n = 1 + Math.floor(3 * t.rng()); let at = 0;
  for (let i = 0; i < n; i++) { const d = t.vary(0.13, 0.15); t.voice({ at, dur: d, f: (x) => f * (0.8 + 0.6 * bell(d, 0.3, 0.8)(x)), amp: (x) => (1 - 0.15 * i) * bell(d, 0.2, 0.8)(x), formants: DOG, rough: 0.55, breath: 0.5 }); t.noise({ at, dur: 0.07, f: 1300, q: 0.9, amp: (x) => 0.25 * perc(0.004, 0.04)(x) }); at += d + 0.11 + 0.24 * t.rng(); }
  t.filter('lp', 2300); valley(t, [[0.19, 0.18, 900]]); letGo(t, Math.min(1.5, at + 0.1));
};
/** Children a few houses away. What they say is none of anybody's business. */
export const children = (t: Track): void => {
  const n = 2 + Math.floor(3 * t.rng());
  for (let i = 0; i < n; i++) {
    const at = 0.02 + i * 0.36 + 0.14 * t.rng(), d = 0.16 + 0.22 * t.rng(), f = t.vary(i % 2 ? 372 : 318, 0.16), up = 0.2 + 0.4 * t.rng();
    t.voice({ at, dur: d, f: (x) => f * (1 + up * bell(d, 0.4, 0.9)(x)), amp: (x) => (0.6 + 0.4 * t.rng()) * bell(d, 0.25, 0.8)(x), formants: [[t.vary(720, 0.2), 5, 1], [t.vary(1700, 0.2), 6, 0.55], [3100, 7, 0.12]], rough: 0.12, breath: 0.25 });
  }
  t.filter('lp', 2700); valley(t, [[0.17, 0.15, 1100]]); letGo(t, 1.8);
};
/** Two or three who talk by a fire: low, and one hears that it is speech, and not what. */
export const talk = (t: Track): void => {
  let at = 0.02; const who = [t.vary(112, 0.1), t.vary(138, 0.1), t.vary(190, 0.08)];
  for (let i = 0; at < 2.7; i++) {
    const f0 = who[i % 2 ? 1 : Math.floor(3 * t.rng())]!, words = 2 + Math.floor(4 * t.rng());
    for (let k = 0; k < words && at < 2.7; k++) { const d = 0.1 + 0.13 * t.rng(), fall = 1.08 - 0.05 * k; t.voice({ at, dur: d, f: f0 * fall * t.vary(1, 0.05), amp: bell(d, 0.35, 0.8), formants: [[t.vary(470, 0.3), 5, 1], [t.vary(1150, 0.3), 5, 0.45], [2400, 7, 0.08]], rough: 0.25, breath: 0.2 }); at += d + 0.02 + 0.03 * t.rng(); }
    at += 0.18 + 0.4 * t.rng();
  }
  t.filter('lp', 1500); letGo(t, 2.7);
};
/** Cloth on a pole, when the wind remembers it. */
export const flag = (t: Track): void => { let at = 0; const n = 2 + Math.floor(3 * t.rng()); for (let i = 0; i < n; i++) { const d = t.vary(0.2, 0.3); t.noise({ at, dur: d, type: 'lp', f: (x) => 350 + 1500 * bell(d, 0.25, 1.4)(x), amp: (x) => (1 - i * 0.17) * bell(d, 0.22, 1.2)(x) }); at += d * 0.8 + 0.08 * t.rng(); } };
/** A small bell of tin on a goat that has no idea there is a war. */
export const goatBell = (t: Track): void => { const f = t.vary(1240, 0.1); let at = 0; for (let i = 0; i < 4 + 3 * t.rng(); i++) { t.modes([{ f, decay: 0.22, amp: 0.8 }, { f: f * 1.52, decay: 0.13, amp: 0.6 }, { f: f * 2.61, decay: 0.06, amp: 0.3 }], { at, amp: 0.45 + 0.55 * t.rng() }); at += 0.12 + 0.26 * t.rng(); } t.filter('lp', 3400); };
/** Iron being beaten on the far side of a hill: three men on one piece, in turn. */
export const forgeFar = (t: Track): void => {
  const f = t.vary(560, 0.05);
  for (let i = 0; i < 5; i++) { const at = i * 0.37 + 0.02 * t.rng(), a = [1, 0.7, 0.8][i % 3]! * (1 - 0.06 * i); t.modes([{ f, decay: 0.5, amp: 1 }, { f: f * 1.72, decay: 0.32, amp: 0.7 }, { f: f * 2.9, decay: 0.16, amp: 0.4 }], { at, amp: a }); t.tone({ at, dur: 0.12, f: glide(150, 74, 0.04), amp: (x) => 0.9 * a * perc(0.002, 0.08)(x) }); }
  t.filter('lp', 1900); valley(t, [[0.24, 0.3, 900], [0.53, 0.16, 600]]); letGo(t, 2.0);
};

// ── The land itself ─────────────────────────────────────────────────────────────
/** The ground of the forge valley draws breath, and lets it go. */
export const groundBreath = (t: Track): void => {
  const d = 5.4;
  t.noise({ dur: 2.1, f: glide(210, 430, 2), q: 1.6, amp: (x) => 0.55 * bell(2.1, 0.7, 1.2)(x) });
  t.noise({ at: 2.3, dur: d - 2.3, type: 'lp', f: (x) => 200 + 900 * bell(3.1, 0.18, 1.2)(x), amp: (x) => 1.1 * bell(3.1, 0.2, 1.1)(x) });
  t.tone({ at: 2.3, dur: 2.6, f: (x) => 57 + 3 * Math.sin(x * 11), shape: 1, amp: (x) => 0.2 * bell(2.6, 0.25, 1.1)(x) });
  t.scatter(26, 2.5, 4.6, (at) => t.noise({ at, dur: 0.02, f: t.vary(1500, 0.4), q: 1.4, amp: (x) => 0.5 * t.rng() ** 2 * perc(0.0006, 0.012)(x) }));
  letGo(t, 4.8);
};
/** A tree as thick as a house shifts its weight. It takes its time. */
export const greatCreak = (t: Track): void => {
  const d = 3.1, f = t.vary(118, 0.12); let at = 0.02;
  // Slips and holds, slips and holds, slower towards the end.
  while (at < d - 0.3) { const u = at / d; t.modes([{ f: t.vary(f * 1.0, 0.03), decay: 0.09, amp: 1 }, { f: t.vary(f * 2.3, 0.03), decay: 0.07, amp: 0.8 }, { f: t.vary(f * 4.1, 0.04), decay: 0.04, amp: 0.5 }], { at, amp: Math.sin(Math.PI * Math.min(1, u * 1.15)) * (0.6 + 0.4 * t.rng()) }); at += 0.04 + 0.1 * u * u + 0.03 * t.rng(); }
  t.noise({ dur: d, f: (x) => f * 2.6 * (1 + 0.14 * Math.sin(x * 1.6)), q: 13, amp: (x) => 1.7 * bell(d, 0.45, 1)(x) });
  t.drive(1.3); valley(t, [[0.33, 0.25, 700], [0.71, 0.13, 500]]); letGo(t, 2.9);
};
/** The wind goes through the gate in the mountain and has something to say about it: one low note, and a higher one that never quite comes. */
export const passMoan = (t: Track): void => {
  const d = 7, f = t.vary(196, 0.06), p = t.rng() * 6;
  t.noise({ dur: d, f: (x) => f * (1 + 0.13 * Math.sin(x * 0.75 + p)), q: 15, amp: (x) => 3 + 1.3 * Math.sin(x * 1.1 + p) });
  t.noise({ dur: d, f: (x) => f * 2.02 * (1 + 0.1 * Math.sin(x * 0.75 + p + 0.4)), q: 19, amp: (x) => 1.5 + 1.2 * Math.sin(x * 0.9 + p + 1) });
  t.noise({ dur: d, f: (x) => 900 + 260 * Math.sin(x * 1.2 + p), q: 0.8, amp: (x) => 0.22 + 0.12 * Math.sin(x * 1.5 + p) });
  piece(t);
};
export const PIECE_S = 7;
