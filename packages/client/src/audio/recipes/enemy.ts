import { bell, glide, perc, plate, SHIELD, swell, type Track } from '../dsp.ts';

/** The other side: throats, stone and pressure. Lower and rougher than anything the players own. */
const A = [[720, 5, 1], [1150, 6, 0.6], [2500, 7, 0.2]] as const;
const O = [[430, 5, 1], [820, 6, 0.55], [2300, 7, 0.12]] as const;

export const barkSkirmisher = (t: Track): void => {
  const f = t.vary(150, 0.12);
  t.voice({ dur: 0.34, f: (x) => f * (1 + 0.7 * bell(0.34, 0.28, 1)(x)), amp: bell(0.34, 0.22, 1.1), formants: A, rough: 0.9, breath: 0.25 });
  t.voice({ at: 0.02, dur: 0.3, f: (x) => f * 0.5 * (1 + 0.5 * bell(0.3, 0.3, 1)(x)), amp: (x) => 0.7 * bell(0.3, 0.3, 1.2)(x), formants: O, rough: 1, breath: 0.1 });
  t.drive(1.8);
};
export const barkCultist = (t: Track): void => {
  // Half whisper, half chant.
  for (const [i, at] of [0, 0.13, 0.27].entries()) t.voice({ at, dur: 0.17, f: t.vary(108 + i * 6, 0.04), amp: bell(0.17, 0.35, 1.2), formants: i % 2 ? O : A, rough: 0.4, breath: 0.9 });
  t.noise({ dur: 0.5, f: 2800, q: 1.5, amp: (x) => 0.12 * bell(0.5, 0.4, 1)(x) });
};
export const barkBrute = (t: Track): void => {
  const f = t.vary(62, 0.08), d = 0.85;
  t.voice({ dur: d, f: (x) => f * (1 + 0.45 * bell(d, 0.3, 1)(x)), amp: bell(d, 0.25, 0.9), formants: O, rough: 1, breath: 0.2 });
  t.voice({ dur: d, f: (x) => f * 1.51 * (1 + 0.35 * bell(d, 0.3, 1)(x)), amp: (x) => 0.5 * bell(d, 0.3, 1.1)(x), formants: A, rough: 1, breath: 0.15 });
  t.tone({ dur: d, f: 46, amp: (x) => 0.16 * bell(d, 0.3, 1.2)(x) });
  t.noise({ dur: d, f: (x) => 420 + 260 * bell(d, 0.3, 1)(x), q: 1.3, amp: (x) => 0.35 * bell(d, 0.3, 1.2)(x) });
  t.drive(2.2);
};
export const barkChampion = (t: Track): void => {
  const d = 1.0;
  t.voice({ dur: d, f: (x) => 74 * (1 + 0.25 * bell(d, 0.25, 1)(x)), amp: bell(d, 0.2, 0.8), formants: [[500, 5, 1], [900, 6, 0.6], [2600, 7, 0.18]], rough: 0.7, breath: 0.12 });
  t.voice({ at: 0.03, dur: d - 0.05, f: (x) => 110.5 * (1 + 0.2 * bell(d, 0.3, 1)(x)), amp: (x) => 0.55 * bell(d, 0.3, 1)(x), formants: A, rough: 0.8 });
  t.modes(plate(t, 92, 1.0, SHIELD.slice(0, 6), 0.6), { amp: 0.14 });
  t.drive(2);
};
export const barkCinder = (t: Track): void => {
  t.voice({ dur: 0.18, f: glide(420, 640, 0.12), amp: bell(0.18, 0.3, 1.2), formants: [[1100, 5, 1], [2200, 6, 0.5], [3300, 7, 0.2]], rough: 0.8, breath: 0.5 });
  t.scatter(8, 0, 0.18, (at) => t.noise({ at, dur: 0.012, f: 2600, q: 1.5, amp: (x) => 0.4 * perc(0.0003, 0.007)(x) }));
};
export const barks: Readonly<Record<string, string>> = { skirmisher: 'bark_skirmisher', cultist: 'bark_cultist', brute: 'bark_brute', champion: 'bark_champion', commander: 'bark_champion', worldboss: 'bark_brute', cinderling: 'bark_cinder' };

export const tauntRoar = (t: Track): void => {
  // The hero's voice: open vowel, chest behind it, a third up so it carries.
  const d = 0.62;
  t.voice({ dur: d, f: (x) => 138 * (1 + 0.42 * bell(d, 0.3, 1)(x)), amp: bell(d, 0.18, 0.8), formants: [[740, 5, 1], [1180, 6, 0.7], [2550, 7, 0.3]], rough: 0.45, breath: 0.1 });
  t.voice({ at: 0.012, dur: d - 0.02, f: (x) => 139.4 * (1 + 0.4 * bell(d, 0.32, 1)(x)), amp: (x) => 0.6 * bell(d, 0.25, 0.9)(x), formants: O, rough: 0.6 });
  t.tone({ dur: 0.3, f: glide(120, 52, 0.12), amp: (x) => 0.7 * perc(0.004, 0.2)(x) });
  t.drive(1.8);
};

const debris = (t: Track, n: number, from: number, to: number, amp: number): void =>
  t.scatter(n, from, to, (at) => {
    const k = amp * (1 - (at - from) / (to - from)) ** 1.4 * (0.3 + 0.7 * t.rng());
    t.modes([{ f: 140 + 520 * t.rng(), decay: 0.05, amp: 1 }, { f: 600 + 900 * t.rng(), decay: 0.025, amp: 0.4 }], { at, amp: k });
  });

/** Ground Slam. The floor drops 40 ms after the crack: that gap is what makes it big. */
export const slam = (t: Track): void => {
  t.noise({ dur: 0.05, f: 900, q: 0.6, amp: (x) => 1.8 * perc(0.0006, 0.035)(x) });
  t.tone({ dur: 1.2, f: glide(96, 27, 0.34), amp: (x) => 1.35 * perc(0.006, 0.8)(x) });
  t.tone({ at: 0.035, dur: 0.6, f: glide(58, 33, 0.2), amp: (x) => 0.9 * perc(0.004, 0.4)(x), shape: 1 });
  t.noise({ dur: 0.7, type: 'lp', f: glide(2900, 220, 0.42), q: 0.7, amp: (x) => 2.1 * perc(0.002, 0.44)(x) });
  debris(t, 38, 0.08, 1.0, 1.0);
  t.drive(2.4);
};
export const boulderHit = (t: Track): void => {
  t.noise({ dur: 0.04, f: 1300, q: 0.7, amp: (x) => 1.0 * perc(0.0005, 0.028)(x) });
  t.tone({ dur: 0.9, f: glide(118, 33, 0.22), amp: (x) => 1.05 * perc(0.003, 0.5)(x) });
  t.noise({ dur: 0.5, type: 'lp', f: glide(3600, 300, 0.32), amp: (x) => 1.9 * perc(0.0015, 0.32)(x) });
  debris(t, 32, 0.05, 0.85, 1.1);
  t.drive(2.2);
};
/** 460 ms in the air: a low flutter that rises as it comes at you. */
export const boulderAir = (t: Track): void => {
  const d = 0.46;
  t.noise({ dur: d, type: 'bp', f: (x) => 230 + 520 * (x / d) ** 2, q: 1.2, amp: (x) => swell(d, 2.6)(x) * (0.65 + 0.35 * Math.sin(x * 88)) });
  t.tone({ dur: d, f: (x) => 74 + 46 * (x / d), amp: (x) => 0.5 * swell(d, 2.4)(x) });
};
export const meteorAir = (t: Track): void => {
  const d = 0.56;
  t.noise({ dur: d, f: glide(2300, 620, d), q: 1.1, amp: (x) => 0.9 * swell(d, 3)(x) });
  t.tone({ dur: d, f: glide(620, 210, d), amp: (x) => 0.3 * swell(d, 3)(x), shape: 1 });
  t.noise({ dur: d, type: 'lp', f: 260, amp: (x) => 0.9 * swell(d, 3.4)(x) });
};
export const meteorHit = (t: Track): void => {
  t.noise({ dur: 0.03, f: 1500, q: 0.7, amp: (x) => 0.9 * perc(0.0005, 0.02)(x) });
  t.tone({ dur: 0.7, f: glide(112, 34, 0.17), amp: (x) => 0.95 * perc(0.002, 0.38)(x) });
  t.noise({ dur: 0.65, type: 'lp', f: glide(3800, 380, 0.42), amp: (x) => 1.9 * perc(0.0025, 0.4)(x) });
  t.scatter(24, 0.05, 0.6, (at) => t.noise({ at, dur: 0.012, f: t.vary(2300, 0.5), q: 1.5, amp: (x) => 0.8 * perc(0.0003, 0.008)(x) }));
  t.drive(2);
};

/**
 * Something is coming at the ground you stand on. Pulses quicken and climb toward the end, so the
 * time left can be heard. Kept under 700 Hz: urgent, but it has to live with a whole fight.
 */
export const warnRiser = (t: Track): void => {
  const d = 1.6;
  let phase = 0;
  t.tone({ dur: d, f: (x) => 150 + 165 * (x / d) ** 1.6, shape: 2, amp: (x) => { const u = x / d; phase += (3.2 + 9.5 * u * u) / 44100; const g = phase - Math.floor(phase); return (0.25 + 0.75 * u) * (g < 0.55 ? Math.sin((Math.PI * g) / 0.55) : 0) * Math.min(1, x * 30); } });
  t.noise({ dur: d, f: (x) => 260 + 480 * (x / d) ** 2, q: 2.4, amp: (x) => 0.35 * (x / d) ** 2 });
  t.filter('lp', 1500);
};

/**
 * Dread Bolt. A semitone rub in the bass (nobody else uses it), a choir breathing in through it,
 * and a tremolo that tightens until release. Learn this sound, press your interrupt.
 */
export const dreadCharge = (t: Track): void => {
  const d = 2.6, up = (x: number) => x / d;
  for (const [f, a] of [[55, 0.6], [58.27, 0.6], [110.4, 0.34], [116.8, 0.34]] as const) t.tone({ dur: d, f: (x) => f * (1 + 0.12 * up(x) ** 2), amp: (x) => a * (0.2 + 0.8 * up(x) ** 1.4) * (0.72 + 0.28 * Math.sin(2 * Math.PI * (4 * x + 2.2 * x * x))), shape: 2 });
  t.voice({ dur: d, f: (x) => 220 * (1 + 0.19 * up(x) ** 2), amp: (x) => 0.55 * up(x) ** 1.5, formants: [[520, 7, 1], [980, 8, 0.6], [2700, 9, 0.35]], rough: 0.15, breath: 0.6 });
  t.voice({ dur: d, f: (x) => 233.1 * (1 + 0.19 * up(x) ** 2), amp: (x) => 0.45 * up(x) ** 1.5, formants: [[420, 7, 1], [860, 8, 0.5], [2600, 9, 0.3]], rough: 0.15, breath: 0.6 });
  // Struck once at the very start: the cue to look up.
  t.modes(plate(t, 146.8, 1.5, [1, 1.06, 2.02, 2.92, 4.1], 0.7), { amp: 0.5 });
  t.noise({ dur: d, f: (x) => 400 + 2400 * up(x) ** 2.5, q: 1.6, amp: (x) => 0.35 * up(x) ** 3 });
  t.drive(1.25);
};
export const dreadRelease = (t: Track): void => {
  t.tone({ dur: 0.5, f: glide(240, 46, 0.24), amp: (x) => 1.1 * perc(0.004, 0.34)(x), fm: { ratio: 1.06, depth: 0.35 } });
  t.noise({ dur: 0.5, f: (x) => 300 + 1300 * bell(0.5, 0.2, 1)(x), q: 0.9, amp: (x) => 0.9 * bell(0.5, 0.15, 1.6)(x) });
  t.voice({ dur: 0.4, f: glide(330, 150, 0.3), amp: (x) => 0.7 * perc(0.01, 0.3)(x), formants: O, rough: 0.7, breath: 0.6 });
  t.drive(1.9);
};
export const dreadHit = (t: Track): void => {
  t.noise({ dur: 0.04, f: 1200, q: 0.6, amp: (x) => 1.0 * perc(0.0005, 0.028)(x) });
  t.tone({ dur: 1.1, f: glide(130, 26, 0.32), amp: (x) => 1.2 * perc(0.002, 0.7)(x) });
  t.modes(plate(t, 146.8, 0.95, [1, 1.06, 2.02, 2.92, 4.1, 5.3], 0.78), { amp: 0.6 });
  t.noise({ dur: 0.7, type: 'lp', f: glide(3400, 300, 0.4), amp: (x) => 1.7 * perc(0.002, 0.44)(x) });
  t.voice({ at: 0.05, dur: 0.6, f: glide(196, 92, 0.5), amp: (x) => 0.5 * perc(0.02, 0.5)(x), formants: O, rough: 0.8, breath: 0.7 });
  t.drive(2.3);
};
export const shadowCast = (t: Track): void => {
  const d = 2.4;
  for (const [f, a] of [[82.4, 0.5], [123.9, 0.35], [165.6, 0.2]] as const) t.tone({ dur: d, f, amp: (x) => a * (0.75 + 0.25 * Math.sin(x * 15.7 + f)), shape: 2 });
  t.noise({ dur: d, f: (x) => 900 + 260 * Math.sin(x * 5.236), q: 2.5, amp: 0.3 });
  t.filter('lp', 1700);
};
export const shadowRelease = (t: Track): void => {
  t.noise({ dur: 0.36, f: glide(1500, 380, 0.3), q: 1.3, amp: (x) => 0.8 * bell(0.36, 0.14, 1.6)(x) });
  t.tone({ dur: 0.3, f: glide(210, 70, 0.14), amp: (x) => 0.8 * perc(0.005, 0.2)(x), fm: { ratio: 1.06, depth: 0.25 } });
  t.drive(1.5);
};
export const shadowHit = (t: Track): void => {
  t.noise({ dur: 0.02, type: 'hp', f: 1400, amp: (x) => 0.5 * perc(0.0005, 0.012)(x) });
  t.tone({ dur: 0.45, f: glide(125, 40, 0.12), amp: (x) => 0.75 * perc(0.002, 0.24)(x) });
  t.noise({ dur: 0.35, type: 'lp', f: glide(2700, 380, 0.24), amp: (x) => 1.5 * perc(0.002, 0.22)(x) });
  t.modes(plate(t, t.vary(233, 0.05), 0.34, [1, 1.06, 2.02, 2.92, 4.1], 0.72), { amp: 0.6 });
  t.drive(1.9);
};
export const lunge = (t: Track): void => {
  t.voice({ dur: 0.22, f: glide(190, 260, 0.12), amp: bell(0.22, 0.3, 1.1), formants: A, rough: 0.9, breath: 0.4 });
  t.noise({ dur: 0.34, f: (x) => 500 + 1500 * bell(0.34, 0.5, 1)(x), q: 1.3, amp: (x) => 0.8 * bell(0.34, 0.5, 1.7)(x) });
  t.drive(1.4);
};
export const bladeSweep = (t: Track): void => {
  const d = 0.62;
  t.noise({ dur: d, f: (x) => 180 + 900 * bell(d, 0.35, 1)(x), q: 1.2, amp: bell(d, 0.3, 1.4) });
  t.noise({ dur: d, f: (x) => 1100 + 1900 * bell(d, 0.35, 1)(x), q: 1.4, amp: (x) => 0.4 * bell(d, 0.32, 2.2)(x) });
  t.tone({ dur: 0.8, f: glide(88, 38, 0.3), amp: (x) => 0.55 * perc(0.02, 0.5)(x) });
  t.modes(plate(t, 390, 0.75, SHIELD.slice(0, 7), 0.76), { at: 0.1, amp: 0.26 });
  t.drive(1.9);
};
export const summon = (t: Track): void => {
  barkChampion(t);
  t.noise({ dur: 1.1, type: 'lp', f: (x) => 500 + 1500 * bell(1.1, 0.3, 1)(x), amp: (x) => 0.6 * bell(1.1, 0.25, 1.3)(x) });
};
export const deathEnemy = (t: Track): void => {
  t.voice({ dur: 0.5, f: glide(t.vary(190, 0.12), 70, 0.45), amp: bell(0.5, 0.12, 1.1), formants: A, rough: 1, breath: 0.4 });
  t.tone({ at: 0.36, dur: 0.35, f: glide(105, 44, 0.1), amp: (x) => 1.1 * perc(0.003, 0.22)(x) });
  t.noise({ at: 0.34, dur: 0.9, f: glide(2600, 900, 0.8), q: 0.7, amp: (x) => 0.26 * perc(0.05, 0.75)(x) });
  t.drive(1.6);
};
export const deathBig = (t: Track): void => {
  const d = 1.3;
  t.voice({ dur: d, f: glide(88, 34, d), amp: bell(d, 0.12, 1), formants: O, rough: 1, breath: 0.25 });
  t.tone({ at: 0.75, dur: 0.9, f: glide(82, 27, 0.2), amp: (x) => 1.7 * perc(0.004, 0.6)(x) });
  t.noise({ at: 0.75, dur: 1.1, type: 'lp', f: glide(1900, 260, 0.7), amp: (x) => 0.8 * perc(0.004, 0.7)(x) });
  debris(t, 22, 0.8, 1.7, 0.45);
  t.drive(2.1);
};
