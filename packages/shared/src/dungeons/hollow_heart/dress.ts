import type { PropDef, Pt } from '../types.ts';
import { DIAL, KNOTS, PITH, VAT } from './layout.ts';

/**
 * What stands in the tree. At the bottom everything has been brought in by the Company and has a number on it; the higher
 * one gets, the less of that there is, and the more of what was always there: ribs of heartwood, and amber with somebody in it.
 */
const out: PropDef[] = [];
const put = (kind: string, x: number, z: number, yaw = 0, more: Partial<PropDef> = {}): void => { out.push({ kind, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, ...(yaw ? { yaw } : {}), ...more }); };
/** Against the wall from `a` to `b`, `t` of the way along, `off` metres out of it, with its back to it. `mid`: somewhere in the room, to know which side is in. */
const on = (kind: string, a: Pt, b: Pt, t: number, mid: Pt, off = 0.06, more: Partial<PropDef> = {}): void => {
  const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
  if (nx * (mid[0] - x) + nz * (mid[1] - z) < 0) { nx = -nx; nz = -nz; }
  put(kind, x + nx * off, z + nz * off, Math.atan2(nx, nz), more);
};
const Q = Math.PI / 2;

// ── The crack: bark, daylight behind one, and the first of their boxes ──
put('ray', 0.4, 71.6, 0.2, { s: 1.3 }); put('roots', -4.2, 67.4, Q, { lift: 6.4 }); put('roots', 3.4, 64.6, -Q, { lift: 6.2 }); put('moss', -3, 73.6, 0.4, { s: 0.7 }); put('moss', 3.2, 67.6, 1.4, { s: 0.55 }); put('moss', -3.6, 69.6, 2.2, { s: 0.4 }); put('fungus', -4.1, 65.8, Q, { lift: 1.6 }); put('fungus', 3.7, 71.2, -Q, { lift: 2.2, v: 1 });
put('crate', 2.3, 62.4, 0.3); put('crate', 2.5, 61.2, 0.1, { s: 0.8 }); put('barrel', -2.7, 61.6); put('hose', -1.9, 63.4, 0.8); put('notice', -2.55, 57.4, Q, { lift: 1.7 }); put('lamp', 2.55, 57, -Q, { lift: 2.4 });

// ── The taproom ──
const TAP: Pt = [3, 43];
put('table', 7.4, 48.6, 0.08); put('bench', 7.3, 47.5, 0.08); put('bench', 7.5, 49.7, 0.08); put('plate', 7.2, 48.6, 1.6, { lift: 0.88 }); put('candles', 8.4, 48.5, 0, { lift: 0.88, v: 1 });
put('table', -5.6, 36.6, Q); put('bench', -4.5, 36.6, Q); put('book_pile', -5.6, 35.6, 0.4, { lift: 0.88 }); put('candles', -5.6, 37.6, 0, { lift: 0.88, v: 2 });
put('hearth', 11.6, 51.2, -2.5); put('barrel_rack', 0.2, 33.5, 0); put('tub', 9.6, 34.1, 0.4); put('tub', 11, 35.2, 1.2, { s: 0.86 }); put('barrel', 12.6, 36.2); put('barrel', 12.9, 37.3, 1);
put('rib', -8.1, 44.6 + 4.4, 0); put('rib', 14, 51.2 - 1.6, 0, { s: 0.9 }); put('rib', 13, 34.6, 0); put('rib', -6.6, 35.2, 0, { s: 0.95 });
on('coats', [-9, 51], [-6, 53], 0.5, TAP, 0.08, { lift: 1.9 }); on('lamp', [-6, 53], [10, 53], 0.3, TAP, 0.06, { lift: 2.3 }); on('lamp', [8, 32], [-5, 32.5], 0.35, TAP, 0.06, { lift: 2.3 }); on('notice', [8, 32], [-5, 32.5], 0.2, TAP, 0.06, { lift: 1.7, v: 1 });
put('chandelier', 1.4, 43, 0, { lift: 4.8, s: 1.2 }); put('chandelier', 18.8, 42.4, 0, { lift: 4.9, s: 1.1 }); put('hose', 4.8, 38.6, 0.4); put('chips', -7.4, 40.4, 0.2); put('saw', 4.6, 32.6, 0.05);
put('pump', 21.6, 35.8, -0.6); put('hose', 22.2, 38.6, 2.4); put('crate', 22.4, 47, 0.2); put('crate', 21.2, 47.9, 0.7, { s: 0.9 }); put('crate', 22.2, 46.9, 0.5, { lift: 0.9, s: 0.8 }); put('barrel', 19.4, 48.8); put('barrel', 18.3, 48.9, 1); on('lamp', [20, 34], [24, 38], 0.6, [17, 42], 0.06, { lift: 2.3 }); on('lamp', [24, 46], [19.5, 50], 0.4, [17, 42], 0.06, { lift: 2.3 });

// ── The bunks ──
const BUNK: Pt = [-18, 43.5];
on('bunk', [-20, 37], [-12, 38], 0.62, BUNK, 0.75); on('bunk', [-18, 50], [-12, 49], 0.5, BUNK, 0.75, { v: 1 }); on('bunk', [-25, 47], [-18, 50], 0.55, BUNK, 0.75); on('coats', [-25, 40], [-20, 37], 0.5, BUNK, 0.08, { lift: 1.9 }); on('lamp', [-20, 37], [-12, 38], 0.2, BUNK, 0.06, { lift: 2.2 }); on('lamp', [-18, 50], [-12, 49], 0.1, BUNK, 0.06, { lift: 2.2 });
put('crate', -13, 47.4, 0.2); put('candles', -13, 47.4, 0, { lift: 0.9, v: 2 }); put('rug', -18.4, 44, 0.3); put('pages', -21.2, 39.6, 0.4); put('skull', -13.2, 39.2, 0.4);

// ── The hose way and the mains: four taps, and room to get out of their way ──
put('hose', 26.2, 43.6, Q); put('hose', 31.4, 40.4, -Q, { v: 1 }); put('lamp', 28.6, 39.66, 0, { lift: 2.4 }); put('lamp', 28.6, 44.34, Math.PI, { lift: 2.4 });
const MAINS: Pt = [46, 37];
on('main_tap', [38, 26], [50, 26], 0.45, MAINS, 0.06, { lift: 1 }); on('main_tap', [58, 31], [58.5, 40], 0.48, MAINS, 0.06, { lift: 1 }); on('main_tap', [54, 47.5], [38, 48], 0.38, MAINS, 0.06, { lift: 1 }); on('main_tap', [33, 30], [33, 45.5], 0.387, MAINS, 0.06, { lift: 1 });
put('rib', 34.4, 28.6 + 1, 0); put('rib', 57, 32 - 1.2, 0); put('rib', 55.6, 43.4, 0); put('rib', 34.6, 46.2, 0);
on('barrel_rack', [50, 26], [58, 31], 0.5, MAINS, 0.95); on('pump', [33, 30], [38, 26], 0.55, MAINS, 1.1); put('tub', 36.4, 46.2, 0.4); put('barrel', 53.8, 45.9); put('barrel', 52.8, 46.8, 1); put('crate', 57.4, 41.8, 0.3);
for (const [a, b, t] of [[[38, 26], [50, 26], 0.12], [[38, 26], [50, 26], 0.94], [[58, 31], [58.5, 40], 0.92], [[54, 47.5], [38, 48], 0.1], [[54, 47.5], [38, 48], 0.86], [[33, 30], [33, 45.5], 0.1]] as const) on('lamp', a, b, t, MAINS, 0.06, { lift: 2.6 });
put('chandelier', 45.6, 37, 0, { lift: 6.4, s: 1.5 }); on('notice', [33, 30], [33, 45.5], 0.2, MAINS, 0.06, { lift: 1.7, v: 1 }); put('chips', 51.6, 28.2, 0.3); put('stain', 44, 41, 0.4, { s: 1.6, v: 1 }); put('stain', 50.4, 33.6, 1.4, { s: 1.3, v: 1 });

// ── The pump stair: lamps to the middle of it, and then one that has gone out ──
put('lamp', 41.66, 23, Q, { lift: 2.3 }); put('lamp', 46.34, 19.4, -Q, { lift: 2.3 }); put('hose', 45.6, 21.6, 0.1, { v: 1 }); put('amber_vein', 41.66, 16.4, Q, { lift: 1.5 }); put('amber_vein', 46.34, 14.8, -Q, { lift: 2, v: 1 });

// ── The cistern ──
const LAKE: Pt[] = [[37, 13], [49, 13], [57, 7], [60, -4], [56, -15], [47, -21], [34, -21], [26, -19], [26, -2], [29.5, 7.5]], VATTED: Pt = [VAT.x, VAT.z];
LAKE.forEach((a, i) => { const b = LAKE[(i + 1) % LAKE.length]!; if (i === 0 || i === 7) return; on('amber_vein', a, b, 0.32, VATTED, 0.06, { lift: 2.6 + (i % 3), v: i }); on('rib', a, b, 0.04, VATTED, 0.7, { s: 1.1 }); });
for (const [x, z, a] of [[41.75, 9.4, 0], [46.25, 9.4, 0]] as const) put('rail', x, z, Q + a);
for (const [x, z, v] of [[55.6, 3.8, 0], [51.6, -17, 1], [30, -16.6, 2], [30.2, 5, 0], [37.4, 10.8, 1]] as const) put('amber', x, z, Math.atan2(VAT.x - x, VAT.z - z), { v, s: 1.1 });
put('stirrer', 33.4, -14.6, 0.5); put('stirrer', 53.6, 8, -0.7); put('candles', 47.6, 5.4, 0, { v: 1 }); put('candles', 36.6, -13.2, 0, { v: 2 }); put('hose', 44.8, 6.8, 0.6, { v: 1 });

// ── The rings. Ledge by ledge the Company stops ──
put('lamp', 15.96, -26, -Q, { lift: 2.2 }); on('notice', [16, -29], [4, -29], 0.3, [10, -25], 0.06, { lift: 1.7, v: 1 }); put('rib', 4.8, -21.4, 0, { s: 0.9 }); put('rib', 15.2, -28.2, 0, { s: 0.9 }); put('amber_vein', 14, -28.94, 0, { lift: 1.2 }); put('saw', 6, -28.8, 0.05); put('chips', 4.9, -27.8, 0.6, { s: 0.8 }); put('candles', 13.2, -21.6, 0, { v: 2 });
put('skull', 1.6, -27.4, 0.8); put('fungus', 0, -28.34, 0, { lift: 1.8 }); put('fungus', 1.4, -21.46, Math.PI, { lift: 2.4, v: 1 });
put('rib', -5, -28.6, 0); put('rib', -15.2, -23, 0, { s: 0.9 }); put('amber', -13.6, -27.2, 0.9, { v: 1 }); put('amber_vein', -8.4, -29.1, 0.09, { lift: 2.2, v: 1 }); put('candle_stand', -5.2, -21.4); put('fungus', -11, -19.8, 2.9, { lift: 2 }); put('coats', -6.6, -20.15, Math.PI - 0.1, { lift: 1.6 });
on('amber_vein', [-16, -28.5], [-27, -16], 0.45, [-20, -19], 0.06, { lift: 2 }); on('amber_vein', [-16, -22], [-27, -8.6], 0.5, [-20, -19], 0.06, { lift: 1.8, v: 1 }); put('fungus', -26.94, -14.4, Q, { lift: 1.4 }); put('rib', -32.8, -9.3, 0, { s: 0.8 });

// ── The window: a deer, and leaves, and a man with a mallet, as clear as behind glass ──
put('amber', 5, -34.6, 0.9, { v: 2, s: 1.25 }); put('amber', 14.4, -34, -0.9, { v: 1, s: 1.35 }); put('amber', 11.2, -39.8, 0.1, { v: 0, s: 1.3 }); put('amber_vein', 8.6, -40.8, 0.2, { lift: 1.8 }); on('amber_vein', [4, -40], [2.4, -34.4], 0.5, [9, -36], 0.06, { lift: 2.2, v: 1 }); put('moss', 7.2, -32.6, 0.4, { s: 0.5 }); put('moss', 12.8, -38.8, 1.4, { s: 0.45 }); put('ray', 9.6, -36.4, 0.3, { s: 1.1 });

// ── The clock room: bored to lace, and swept ──
const CLOCK: Pt[] = [[-60, -12], [-49, -20], [-38, -18.4], [-34, -14], [-34, -3], [-39, 9], [-54, 9], [-60.6, 0]], WATCH: Pt = [DIAL.x, DIAL.z];
CLOCK.forEach((a, i) => { const b = CLOCK[(i + 1) % CLOCK.length]!; on('rib', a, b, 0.03, WATCH, 0.75, { s: 1.1 }); if (i !== 5) on('borings', a, b, 0.5, WATCH, 0.06, { lift: 2.4, v: i }); });
for (const [i, k] of KNOTS.entries()) { const away = Math.atan2(k.x - DIAL.x, k.z - DIAL.z); put('knothole', k.x + Math.sin(away) * 1.6, k.z + Math.cos(away) * 1.6, away + Math.PI, { v: i }); put('candles', k.x + Math.sin(away + 1.2) * 1.5, k.z + Math.cos(away + 1.2) * 1.5, 0, { v: 1 }); }
for (const [x, z, s] of [[-57.6, 3.4, 1.2], [-38.6, 5, 1], [-36.2, -16, 1.1], [-51.6, -17, 1], [-52.4, 7.6, 1.3], [-59, -10, 0.9]] as const) put('dust', x, z, x, { s });
put('candle_stand', -35.4, -4.4); put('candle_stand', -58.4, -2.4); put('candle_stand', -40, -17); put('ray', -47, -5, 0.4, { s: 1.6 });

// ── The last step, and the chute ──
put('fungus', -46.34, 13, Q, { lift: 2, v: 1 }); put('candles', -45.6, 24.2, 0, { v: 2 }); put('coats', -41.06, 16, -Q, { lift: 1.6 }); put('rib', -45.7, 19.4, 0, { s: 0.7 });
put('rail', -42.2, 26, Q); put('lamp', -46.34, 33, Q, { lift: 2.3 }); put('lamp', -42.06, 39, -Q, { lift: 2.3 }); put('chips', -42.9, 46.2, 0.6, { s: 0.8 }); put('chips', -39.4, 45.7, 1.1, { s: 0.9 }); put('lamp', -37, 42.46, 0, { lift: 2.3 }); put('lamp', -30.4, 46.54, Math.PI, { lift: 2.3 }); put('crate', -32, 45.8, 0.4); put('barrel', -31, 45.9);

// ── The sill. Two worn places in the wood before the door ──
const SILL: Pt[] = [[-36, 12], [-24, 4], [-15, 3], [-11, 6], [-11, 16], [-15, 26], [-29, 28], [-36, 24.6]], TWO: Pt = [-23, 15];
SILL.forEach((a, i) => { const b = SILL[(i + 1) % SILL.length]!; if (i !== 3) on('rib', a, b, 0.05, TWO, 0.75, { s: 1.05 }); if (i !== 3 && i !== 7) on('fungus', a, b, 0.55, TWO, 0.06, { lift: 1.6 + (i % 2), v: i }); });
put('twigs', -12.2, 13.4, 0.3); put('twigs', -13.2, 4.8, 1.2, { v: 1 }); put('twigs', -26.4, 25.6, 0.8); put('twigs', -33, 23, 2.2, { v: 1 }); put('candles', -12, 5.6, 0, { v: 1 }); put('candles', -15, 23.4, 0, { v: 0 }); put('candles', -33.4, 13.4, 0, { v: 1 }); put('candle_stand', -24.4, 5.4); put('candle_stand', -28.2, 26.6);

put('candles', -10.4, 10.3, 0, { v: 1 });

// ── The heart: where the light was cut out, block by block ──
const HEART: Pt[] = [[-6, -8], [-1, -15], [8, -18], [17, -12], [21, 0], [16, 13], [5, 17], [-6, 11.8]], MID: Pt = [PITH.x, PITH.z];
HEART.forEach((a, i) => { const b = HEART[(i + 1) % HEART.length]!; on('rib', a, b, 0.02, MID, 0.75, { s: 1.2 }); if (i !== 7) on('socket', a, b, 0.5, MID, 0.06, { lift: 1.5, v: i }); });
for (const [x, z, v] of [[8, -15.8, 0], [19.2, 1.4, 1], [6.4, 15, 0], [-5, -4.4, 1]] as const) put('amber_dull', x, z, Math.atan2(PITH.x - x, PITH.z - z), { v });
put('candles', 6.4, -14.6, 0, { v: 2 }); put('candles', 18.4, 3.2, 0, { v: 2 }); put('candles', 4.4, 14.4, 0, { v: 2 }); put('candles', -4.4, -2.6, 0, { v: 2 }); put('saw', 14.4, -12, -0.7); put('skull', -2.2, 9.8, 0.6); put('hose', 1.4, -13.6, 0.3); put('twigs', -4.2, 9.4, 0.4);

export const PROPS: readonly PropDef[] = out;
