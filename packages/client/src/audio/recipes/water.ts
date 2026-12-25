import { bell, glide, perc, type Track } from '../dsp.ts';
import { bubbles } from './throats.ts';

/** Deep water: going in, coming up, a stroke above and below, and what it is like down there. */

/** A body goes in: the slap, the hole it makes, the air that comes up behind it. */
export const plunge = (t: Track): void => {
  t.noise({ dur: 0.05, f: 1200, q: 0.6, amp: (x) => 1.0 * perc(0.001, 0.03)(x) });
  t.tone({ dur: 0.4, f: glide(t.vary(150, 0.1), 52, 0.25), amp: (x) => 0.8 * perc(0.004, 0.28)(x) });
  t.noise({ at: 0.02, dur: 0.7, type: 'lp', f: glide(2600, 420, 0.5), amp: (x) => 0.75 * bell(0.7, 0.14, 0.9)(x) });
  bubbles(t, 16, 0.16, 1.05, 340, 0.34);
};
/** Up again: water runs off, and somebody takes in air. */
export const surfacing = (t: Track): void => {
  t.noise({ dur: 0.5, f: glide(700, 1900, 0.3), q: 0.7, amp: (x) => 0.55 * bell(0.5, 0.3, 1)(x) });
  t.scatter(9, 0.2, 0.75, (at) => t.modes([{ f: t.vary(1500, 0.4), decay: 0.03, amp: 1 }], { at, amp: 0.12 }));
  t.noise({ at: 0.26, dur: 0.34, f: glide(1500, 2500, 0.3), q: 2.2, amp: (x) => 0.32 * bell(0.34, 0.4, 1.1)(x) });
};
export const strokeTop = (t: Track): void => {
  t.noise({ dur: 0.46, f: glide(t.vary(520, 0.12), 1150, 0.3), q: 0.8, amp: (x) => 0.6 * bell(0.46, 0.35, 1.1)(x) });
  bubbles(t, 4, 0.12, 0.4, 460, 0.18);
};
/** Below one hears a stroke more with the chest than with the ears. */
export const strokeUnder = (t: Track): void => {
  t.noise({ dur: 0.62, type: 'lp', f: glide(t.vary(240, 0.12), 520, 0.3), amp: (x) => 0.9 * bell(0.62, 0.38, 1.2)(x) });
  bubbles(t, 3, 0.18, 0.55, 260, 0.2);
};
export const exhale = (t: Track): void => { bubbles(t, 13, 0, 0.85, t.vary(300, 0.12), 0.5); t.noise({ dur: 0.5, type: 'lp', f: 380, amp: (x) => 0.2 * bell(0.5, 0.2, 1)(x) }); };
/** The lake itself, from inside: pressure, a slow swell, something far off that settles, now and then a bubble. */
export const deepWater = (t: Track): void => {
  const d = 14, w = (Math.PI * 2) / d;
  t.noise({ dur: d, type: 'lp', f: (x) => 150 + 45 * Math.sin(x * w * 2), amp: (x) => 1.0 + 0.25 * Math.sin(x * w * 3 + 1) });
  t.noise({ dur: d, f: (x) => 240 + 60 * Math.sin(x * w * 2 + 2), q: 4, amp: (x) => 0.45 + 0.35 * Math.sin(x * w + 0.4) });
  t.tone({ dur: d, f: (x) => 54 + 1.5 * Math.sin(x * w), amp: (x) => 0.16 + 0.1 * Math.sin(x * w * 2 + 1.2) });
  t.scatter(5, 0.5, d - 1.5, (at) => bubbles(t, 4, at, at + 0.5, 210, 0.3));
  t.filter('lp', 900);
};
