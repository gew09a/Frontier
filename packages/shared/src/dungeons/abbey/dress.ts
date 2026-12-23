import type { PropDef } from '../types.ts';
import { BELL, WELL } from './layout.ts';

/** What stands in the abbey. Pillars, shelves and tombs are cover; the rest is what forty-one people left behind. */
const out: PropDef[] = [];
const put = (kind: string, x: number, z: number, yaw = 0, more: Partial<PropDef> = {}): void => { out.push({ kind, x, z, ...(yaw ? { yaw } : {}), ...more }); };
/** The same on both sides of the line x = `about`. */
const pair = (kind: string, dx: number, z: number, about = 0, yaw = 0, more: Partial<PropDef> = {}): void => { put(kind, about - dx, z, yaw, more); put(kind, about + dx, z, -yaw, more); };
const Q = Math.PI / 2;

// ── The porch ──
pair('column', 5.6, 60.5); pair('column', 5.6, 66);
put('rubble_big', -6.4, 57.8, 0.4); put('rubble', -4.6, 59.2, 1.9, { s: 0.8 }); put('rubble', 5.6, 69, 0.8, { s: 0.9 }); put('beam', -3.4, 63.4, 0.7, { lift: 0.2 }); put('beam', 4.6, 58.4, 2.2, { lift: 0.1 });
pair('statue', 6.9, 56.9); pair('torch', 3.9, 56.05, 0, 0, { lift: 2.3 }); put('sign', 7.2, 65, -Q, { lift: 1.7 }); put('candles', -3.9, 57, 0); put('candles', 3.4, 56.9, 0, { v: 1 });
put('ray', 2, 63, 0.3, { s: 1.2 }); put('ivy', -7.9, 64, Q); put('ivy', 7.9, 58.6, -Q); put('puddle', -2, 65.4, 0.4); put('puddle', 3.2, 61, 1.2, { s: 1.4 }); put('moss', -6.6, 68.4, 0); put('bones', 6.4, 62.8, 0.9);

// ── The parlour ──
put('table', 18, 66.4); put('bench', 18, 65.3); put('bench', 18, 67.4); put('hearth', 25.4, 61.6, -Q); put('shelf_low', 13.2, 56.7); put('crate', 12, 67, 0.3); put('crate', 13.1, 67.2, 0.9, { s: 0.8 });
put('barrel', 25, 57.2); put('barrel', 24, 56.8, 1); put('candle_stand', 15.6, 57.2); put('candles', 18.6, 66.4, 0, { lift: 0.9 }); put('chandelier', 18, 61.4, 0, { lift: 3.6 }); put('rug', 17.4, 61.6, 0.05); put('book_pile', 16.6, 66.5, 0.6, { lift: 0.9 }); put('puddle', 21, 58, 0.3); put('lamp', 11.1, 58.4, Q, { lift: 2.2 });

// ── The cloister ──
// Piers around the water, a little apart, open where the paths come in.
for (let k = 0; k < 7; k++) {
  const t = 22 + k * 4;
  if (Math.abs(t - 34) > 3) { put('arcade_pier', 24, t); put('arcade_pier', 48, t); }
  if (Math.abs(24 + k * 4 - 36) > 3 && k > 0 && k < 6) { put('arcade_pier', 24 + k * 4, 22); put('arcade_pier', 24 + k * 4, 46); }
}
put('well', WELL.x, WELL.z); pair('statue_broken', 4.6, 24.6, 36); pair('tree_dead', 8, 41.6, 36, 0.5); put('boat', 43.2, 39.4, 0.9); put('boat', 20.6, 24.6, 1.4, { soft: true });
for (const [x, z, s] of [[27, 24.6, 1], [31.4, 42.8, 1.2], [45.6, 30, 1], [26.4, 38.4, 1.3], [41, 25.2, 0.9], [45.4, 44, 1.1], [30.4, 29.4, 0.8]] as const) put('reeds', x, z, x, { s });
for (const [x, z, a] of [[18.06, 30, Q], [18.06, 40, Q], [53.94, 26, -Q], [53.94, 42, -Q], [28, 51.94, Math.PI], [44, 51.94, Math.PI], [30, 16.06, 0], [40, 16.06, 0]] as const) put('lamp', x, z, a, { lift: 2.1 });
for (const [x, z, a] of [[18.1, 35, Q], [53.9, 31, -Q], [36, 16.1, 0], [36, 51.9, Math.PI], [25, 16.1, 0], [53.9, 47, -Q]] as const) put('niche', x, z, a, { lift: 1 });
for (const t of [27.4, 32.2, 39.8, 44.6]) { put('window', t, 22.04, 0, { lift: 9.6 }); put('window', t, 45.96, Math.PI, { lift: 9.6 }); }
for (const t of [26, 31, 37, 42]) { put('window', 24.04, t, Q, { lift: 9.6 }); put('window', 47.96, t, -Q, { lift: 9.6 }); }
put('net', 53.9, 38.6, -Q, { lift: 1.2 }); put('crate', 52.8, 51, 0.4); put('barrel', 51.6, 51.2); put('moss', 19, 51, 0, { s: 1.4 }); put('moss', 53, 17, 0, { s: 1.4 }); put('ray', 36, 34, 0.2, { s: 2 }); put('ivy', 23.4, 21.5, 2.3, { lift: 1 });

// ── The refectory ──
for (const [x, z] of [[62.4, 28.6], [62.4, 45.8], [69.6, 28.6], [69.6, 38.4]] as const) { put('table', x, z, Q); put('bench', x - 1.1, z, Q); put('bench', x + 1.1, z, Q); put('candles', x, z - 1, 0, { lift: 0.9, v: 1 }); put('plate', x, z + 0.8, 0.3, { lift: 0.92 }); }
put('table', 66, 17.8); put('banner', 66, 16.05, 0, { lift: 5 }); pair('banner', 4.6, 16.05, 66, 0, { lift: 5, v: 1 }); put('hearth', 73.4, 36, -Q); put('lectern', 59.2, 25.4, Q); put('chandelier', 66, 28, 0, { lift: 5.6, s: 1.3 }); put('chandelier', 66, 42, 0, { lift: 5.4, s: 1.3 });
for (const z of [21, 27, 40, 46]) put('window', 58.04, z, Q, { lift: 4.4 });
for (const z of [22, 28, 47]) put('window', 73.96, z, -Q, { lift: 4.4 });
put('barrel', 73, 50.8); put('barrel', 72.2, 51.4, 2); put('crate', 59, 51, 0.2); put('rubble', 59.4, 17.6, 1); put('beam', 60.8, 19.4, 0.6); put('puddle', 65, 33, 0.4, { s: 1.8 }); put('bones', 63.8, 41.6, 1.3); put('candle_stand', 60.7, 23.2); put('candle_stand', 71.3, 23.2); put('ray', 60, 33, 1.2, { s: 1.4 });

// ── The cellar ──
for (const x of [92, 104]) for (const z of [32.2, 51.8]) put('barrel_rack', x, z, z < 42 ? 0 : Math.PI);
put('tun', 98, 32.4); put('tun', 98, 51.6, Math.PI); put('tun', 107.2, 36.6, -Q); put('tun', 107.2, 47.4, -Q);
for (const [x, z] of [[94.4, 37.2], [94.4, 46.8], [103, 37.2], [103, 46.8]] as const) put('low_pillar', x, z);
put('barrel', 89, 32); put('barrel', 90, 31.4, 1); put('barrel', 88.6, 52.6); put('crate', 89.8, 53, 0.4); put('lamp', 87.06, 46, Q, { lift: 2 }); put('lamp', 87.06, 38, Q, { lift: 2 }); put('candles', 98, 34.6, 0, { lift: 0.35 }); put('candles', 106.4, 42, 0, { v: 1 }); put('lamp', 80, 43.94, Math.PI, { lift: 1.4 }); put('cobweb', 108.6, 30.6, 0.8, { lift: 3.4 }); put('stain', 99, 43, 0.6, { s: 2 });

// ── Up: the day stair and the scriptorium ──
put('lamp', 47.45, 11, Q, { lift: 2 }); put('lamp', 52.55, 6, -Q, { lift: 2 }); put('window', 53.96, -1, -Q, { lift: 2.6 }); put('book_pile', 47.6, -4, 0.7); put('crate', 53, -4.2, 0.2); put('candle_stand', 47.4, 2.2);
// Shelves along the walls and across the room: what he reads out, they hear instead of you.
for (const x of [25, 30, 35.6, 40.6]) put('bookcase', x, -12.5);
for (const z of [-6.4, -1.4, 4]) { put('bookcase', 22.5, z, Q); if (z !== -1.4) put('bookcase', 43.1, z, -Q); }
put('bookcase', 27.2, -3.6, 0.35); put('bookcase', 38.6, -3.4, -0.35); put('bookcase', 32.8, 5.2, 0);
for (const [x, z] of [[25, 3], [28.4, 9], [37.4, 9], [40.8, 3], [24.8, 9.2], [41, 9.2]] as const) { put('desk', x, z, z > 6 ? Math.PI : 0); put('candles', x + 0.5, z, 0, { lift: 1.2, v: 2 }); }
put('lectern', 32.8, -9.2); pair('candle_stand', 3, -9.4, 32.8); put('chandelier', 32.8, -1, 0, { lift: 4.6, s: 1.5 }); put('rug', 32.8, -1, 0, { s: 1.6, v: 1 });
for (const [x, z, s] of [[29, -9.8, 1], [36.6, -10, 1], [26, -10.4, 1.3], [40, -10.6, 1], [31, 9.8, 1.1], [34.6, 9.6, 1], [23.4, 1.4, 1]] as const) put('book_pile', x, z, x * 1.7, { s });
for (const [x, z] of [[30, 1.4], [35.4, 2.2], [28, -6.8], [38.4, -7.4], [33.6, 7.6], [31, -4.6]] as const) put('pages', x, z, x * 2.1);
for (const x of [27.6, 38]) put('window', x, -12.96, 0, { lift: 3.8, v: 1 });
put('window', 32.8, 10.96, Math.PI, { lift: 3.8 }); put('ray', 29, -8, 0.4, { s: 1.5 }); put('ray', 37.6, -7, -0.2, { s: 1.5 }); put('stain', 34, -4, 0.3, { s: 1.6, v: 1 }); put('stain', 27.6, 6, 1.3, { s: 1.2, v: 1 });
put('lamp', 17.25, -3, Q, { lift: 2 }); put('lamp', 20.35, -8, -Q, { lift: 2 }); put('candles', 19.6, 5, 0);

// ── The crossing, the bell and the choir ──
for (const [x, z] of [[-12.4, -23.6], [12.4, -23.6], [-12.4, 4], [12.4, 4]] as const) put('pillar', x, z, 0, { s: 1.5 });
put('bell', BELL.x, BELL.z); put('bell_frame', BELL.x, BELL.z, 0.35); put('chains', BELL.x, BELL.z, 0.35); put('ray', BELL.x + 1, BELL.z - 1, 0.35, { s: 3 }); put('ray', BELL.x - 5, BELL.z + 4, 0.35, { s: 1.8 });
for (const [x, z, a] of [[-5, 2.6, 0], [5.2, 2.4, 0], [12.4, -14.4, Q], [-3, -22.4, 0], [4.4, -22.6, 0]] as const) put('balustrade', x, z, a, { v: Math.round(x + 9) % 3 });
put('rubble_big', -14.4, -14.6, 0.4); put('rubble', -14.4, -5.6, 1.4); put('beam', -12.6, -16, 0.9, { lift: 0.3 }); put('rubble', 14.8, -24.8, 0.3); put('rubble', -9.4, -24.6, 2); put('moss', 14, 1, 0, { s: 1.6 }); put('moss', -14.6, -21, 0, { s: 1.4 });
put('window', 15.96, -16, -Q, { lift: 6 }); put('window', 15.96, -6, -Q, { lift: 6 }); put('window', -15.96, -19.6, Q, { lift: 6 }); put('window', -15.96, 1.6, Q, { lift: 6 }); put('torch', 15.95, -21.6, -Q, { lift: 2.4 }); put('torch', -15.95, 3.6, Q, { lift: 2.4 });
// Around the feet of the bell.
put('bones', 7.6, -8, 0.4); put('bones', -8, -14, 1.4); put('bones', 2, -3.2, 2.2, { s: 1.2 }); put('rubble', 9.4, -5.6, 1); put('rubble', -8.6, -17, 0.2, { s: 0.8 }); put('beam', 4, -19.6, 1.2); put('statue_broken', -3.8, -19.8, 0.2); put('candles', 7.2, -17.4, 0); put('candles', -7.6, -3, 0, { v: 1 }); put('candles', 9.6, -11.8, 0, { v: 2 }); put('candles', -9.6, -13.4, 0);
for (const z of [-31, -34.4, -37.8]) for (const s of [-1, 1]) put('stall', s * 7.2, z, s < 0 ? Q : -Q);
put('altar', 0, -44.4); pair('candle_stand', 2.6, -44.2); put('candles', 0.8, -44.4, 0, { lift: 1.2 }); put('candles', -0.9, -44.4, 0, { lift: 1.2, v: 1 }); put('rose_window', 0, -47.96, 0, { lift: 7.6 }); put('window', 7.96, -33, -Q, { lift: 5.4, v: 1 }); put('window', -7.96, -33, Q, { lift: 5.4, v: 1 }); put('rug', 0, -34.6, 0, { s: 1.4, v: 1 }); put('ray', -1.4, -39, 0.5, { s: 1.8 }); put('banner', -7.95, -39.6, Q, { lift: 5.6 }); put('banner', 7.95, -39.6, -Q, { lift: 5.6 });
put('sarcophagus', 0, -54, Q, { s: 0.8 }); put('candles', -2.8, -55.4, 0); put('candles', 2.4, -56, 0, { v: 1 }); put('candles', -3, -52.4, 0, { v: 2 }); put('plinth', 2.6, -54.9, 0); put('cobweb', -2.4, -56, 0.6, { lift: 3 });

// ── The nave ──
for (let z = 13; z <= 49; z += 6) pair('pillar', 7, z);
for (const z of [16, 22, 28, 34, 40, 46]) { put('window', -11.96, z, Q, { lift: 7.4 }); put('window', 11.96, z, -Q, { lift: 7.4 }); }
for (const [x, z, a, s] of [[-3.2, 47.8, 0.1, 1], [3.4, 47.2, -0.2, 1], [-3.4, 45.2, 0.5, 1]] as const) put('pew', x, z, a, { s });
for (const [x, z, a] of [[-10.6, 24, Q], [10.6, 27, Q], [-10.7, 31, 1.4], [10.4, 38.4, 1.8]] as const) put('pew', x, z, a);
put('font', 0, 49.6); put('chandelier', 0, 22, 0, { lift: 7.4, s: 1.8 }); put('chandelier', 0, 38, 0, { lift: 7, s: 1.8 }); put('lectern', 0, 10.6); pair('candle_stand', 4.6, 9.4); pair('candle_stand', 5.2, 25); pair('candle_stand', 5.2, 37); pair('banner', 11.95, 19, 0, 0, { lift: 5, yaw: Q });
put('ray', -4, 30, 0.6, { s: 2 }); put('ray', 5, 42, 0.6, { s: 1.6 }); put('rubble', -10.8, 50.6, 0.7); put('rubble_big', 10.4, 50, 1.4); put('beam', 8, 48.4, 0.4); put('puddle', 1.6, 33, 0.3, { s: 2.2 }); put('puddle', -5, 19.4, 1.1, { s: 1.6 }); put('bones', 4.4, 31, 0.5); put('bones', -8.8, 28.4, 1.5); put('rug', 0, 16.4, 0, { s: 1.4, v: 1 });

// ── The crypt ──
put('torch', -15, 18.06, 0, { lift: 2 }); put('torch', -24, 21.94, Math.PI, { lift: 1.9 });
for (const x of [-41.6, -33]) for (const z of [13.6, 20, 26.4]) put('low_pillar', x, z);
for (const [x, z, a] of [[-44, 8.5, 0], [-39.8, 8.5, 0], [-31, 8.5, 0], [-44, 31.5, Math.PI], [-39, 31.5, Math.PI], [-34, 31.5, Math.PI], [-28.5, 11, -Q], [-28.5, 28, -Q], [-45.5, 12.6, Q], [-45.5, 28, Q]] as const) put('bone_wall', x, z, a);
put('bone_heap', -30.6, 30); put('bone_heap', -43.6, 10.6, 1, { s: 0.8 }); put('bone_heap', -37, 20, 0.4, { s: 0.9 }); put('candles', -36, 20.8, 0); put('candles', -29, 16.8, 0, { v: 1 }); put('candles', -45, 24, 0, { v: 2 }); put('candles', -32, 13, 0, { lift: 0 }); put('brazier', -36.6, 28.6); put('brazier', -30.2, 14.6); put('cobweb', -45.4, 31.4, 2.3, { lift: 3.6 }); put('cobweb', -28.6, 8.6, 0.7, { lift: 3.6 }); put('sluice', -51.6, 20, Q, { soft: true }); put('torch', -49, 17.05, 0, { lift: 2 }); put('torch', -49, 22.95, Math.PI, { lift: 2 }); put('skull', -33.4, 23.8, 0.6); put('bones', -40, 17, 0.6); put('bones', -34, 29, 2.6);
for (const z of [6.4, -5]) { put('chains', -39, z, 0, { lift: 3.2, s: 0.5, soft: true }); } put('lamp', -34.86, 6.6, -Q, { lift: 2 });
for (const [x, z] of [[-45, -18.5], [-40.6, -18.5], [-35.4, -18.5], [-45, -9.6], [-40.6, -9.6]] as const) put('sarcophagus', x, z, 0);
for (const [x, z] of [[-43, -14], [-33, -14], [-43, -22.4], [-33, -22.4]] as const) put('pillar', x, z, 0, { s: 0.95 });
for (const [x, a] of [[-49.4, Q], [-26.6, -Q]] as const) for (const z of [-24, -16.6]) put('statue', x, z, a);
put('sluice', -38, -32.6, 0, { soft: true, s: 1.4 }); put('candles', -45, -20.6, 0); put('candles', -40.6, -16.4, 0, { v: 1 }); put('candles', -35.6, -16.2, 0, { v: 2 }); put('brazier', -48.4, -8); put('brazier', -27.6, -26.6); put('torch', -44.95, -30.6, Q, { lift: 2.4 }); put('torch', -31.05, -30.6, -Q, { lift: 2.4 }); put('bones', -30, -20, 1); put('roots', -48.8, -27.4, 0.8, { lift: 5 }); put('cobweb', -26.6, -6.6, 0.8, { lift: 5 }); put('lamp', -22, -12.45, 0, { lift: 2.4 }); put('lamp', -22, -7.55, Math.PI, { lift: 2.4 });

export const PROPS: readonly PropDef[] = out;
