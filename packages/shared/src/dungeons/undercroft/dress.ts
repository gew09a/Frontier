import type { PropDef } from '../types.ts';
import { LAMPS_SIX, TABLE } from './layout.ts';

/** What stands under the priory. Upstairs it is all in order, and there is a little too much light; downstairs it is all in order as well. */
const out: PropDef[] = [];
const put = (kind: string, x: number, z: number, yaw = 0, more: Partial<PropDef> = {}): void => { out.push({ kind, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, ...(yaw ? { yaw } : {}), ...more }); };
const pair = (kind: string, dx: number, z: number, about = 0, yaw = 0, more: Partial<PropDef> = {}): void => { put(kind, about - dx, z, yaw, more); put(kind, about + dx, z, -yaw, more); };
const Q = Math.PI / 2;

// ── The stair down: old stone, a carpet laid over it ──
pair('statue_broken', 2.9, 74.6); pair('torch', 3.95, 70.4, 0, Q, { lift: 2.2 }); put('ivy', -3.94, 67.6, Q); put('puddle', 1.4, 72, 0.6); put('carpet', 0, 68.6, 0, { v: 1 }); put('moss', -3, 69.4, 1.1, { s: 0.6 }); pair('lamp', 2.55, 62, 0, Q, { lift: 2.3 }); pair('lamp', 2.55, 57, 0, Q, { lift: 2.3 });

// ── The cloakroom: two carpets for two queues, and coats to the walls ──
pair('column', 11.2, 47.6); pair('column', 11.2, 38.6);
put('carpet', -6.6, 41); put('carpet', 6.6, 41); put('counter', 0, 32.6); put('candles', -1.6, 32.6, 0, { lift: 1.16, v: 1 }); put('book_pile', 1.4, 32.6, 0.4, { lift: 1.16 });
for (const x of [-9.6, -6.2, 6.2, 9.6]) put('coat_rail', x, 30.9, 0); for (const z of [35.6, 44.4]) { put('coat_rail', -12.3, z, Q); if (z > 40) put('coat_rail', 12.3, z + 1.4, -Q); }
pair('hook_board', 5, 53.94, 0, Math.PI, { lift: 1.9 }); put('hook_board', 0, 30.06, 0, { lift: 2.2 }); pair('hook_board', 12.94, 50, 0, Q, { lift: 1.9 });
put('chandelier', 0, 41, 0, { lift: 5, s: 1.4 }); pair('lamp', 9.4, 53.94, 0, Math.PI, { lift: 2.5 }); pair('lamp', 12.94, 40.6 - 8, 0, Q, { lift: 2.5 }); pair('umbrella_stand', 4, 52.8); put('fine_chair', -11.6, 51.6, 2.4); put('fine_chair', 11.6, 51.6, -2.4); put('portrait', -12.94, 40, Q, { lift: 3 }); put('candle_stand', -11.8, 53); put('candle_stand', 11.8, 53);

// ── The passage and the supper ──
put('carpet', 17, 40.5, Q, { v: 1 }); put('portrait', 17, 38.06, 0, { lift: 2 }); put('portrait', 17, 42.94, Math.PI, { lift: 2, v: 1 }); put('lamp', 19.6, 38.06, 0, { lift: 2.3 }); put('lamp', 14.8, 42.94, Math.PI, { lift: 2.3 });
for (const [x, z, a, v] of [[29.6, 33.4, 0.06, 0], [35.4, 40.6, -0.04, 1], [29.4, 41.4, 0.03, 2], [42.2, 41, Q, 0]] as const) { put('supper_table', x, z, a, { v }); for (const s of [-1, 1]) { put('fine_chair', x + (a > 1 ? s * 1.35 : -0.8), z + (a > 1 ? 0.7 : s * 1.35), a > 1 ? -s * Q : s > 0 ? Math.PI : 0); if (v !== 1) put('fine_chair', x + (a > 1 ? s * 1.35 : 0.9), z + (a > 1 ? -0.8 : s * 1.35), (a > 1 ? -s * Q : s > 0 ? Math.PI : 0) + 0.2 * s); } }
put('supper_table', 30, 50.4, 0, { v: 1 }); put('supper_table', 36, 50.4, 0, { v: 2 }); for (const x of [29, 31, 35, 37]) put('fine_chair', x, 51.5, Math.PI);
pair('column', 10.6, 36.6, 33); pair('column', 10.6, 44.6, 33); put('hearth', 44.5, 32, -Q); put('wine_rack', 22, 30.4, Q); put('wine_rack', 22, 49.6, Q); put('wine_rack', 44, 47, -Q);
put('chandelier', 29.6, 37.4, 0, { lift: 5, s: 1.3 }); put('chandelier', 38.4, 40, 0, { lift: 5, s: 1.3 }); for (const [x, z, v] of [[25, 28.06, 0], [41, 28.06, 1]] as const) put('portrait', x, z, 0, { lift: 2.8, v }); put('portrait', 33, 51.94, Math.PI, { lift: 3.4, s: 1.3 }); pair('lamp', 5.4, 51.94, 33, Math.PI, { lift: 3 }); pair('candle_stand', 11, 29.4, 33); put('rug', 36, 35.6, 0.1);

// ── The cloister: nobody has carpeted that ──
for (let k = 0; k < 5; k++) { const x = 20.4 + k * 5.8; if (Math.abs(x - 32) > 1) { put('arcade_pier', x, -4); put('arcade_pier', x, 16); } if (k > 0 && k < 4) { put('arcade_pier', 20, -4.4 + k * 5.2); if (k !== 2) put('arcade_pier', 44, -4.4 + k * 5.2); } }
put('well', 32, 6); put('tree_dead', 25, 11.6, 0.4); put('tree_dead', 39.6, 0.6, 2); for (const [x, z, s] of [[23, 0, 1], [40.6, 13, 1.2], [36, -2, 0.9], [27.4, 14.2, 1]] as const) put('reeds', x, z, x, { s }); put('ray', 32, 6, 0.2, { s: 2 }); put('puddle', 37, 10, 0.4, { s: 1.6 }); put('moss', 22.4, 13.4, 0, { s: 1.2 }); put('moss', 41.4, -2.6, 0.7);
for (const [x, z, a] of [[14.06, 11, Q], [14.06, -2, Q], [26, -9.94, 0], [40, -9.94, 0], [49.94, -3, -Q], [49.94, 14, -Q], [24, 21.94, Math.PI], [42, 21.94, Math.PI]] as const) put('lamp', x, z, a, { lift: 2.3 });
for (const [x, z, a] of [[14.06, 15.6, Q], [33, -9.94, 0], [18, 21.94, Math.PI], [47.6, 21.94, Math.PI]] as const) put('niche', x, z, a, { lift: 1 }); put('dead_lamps', 15.4, 1.4, 0.4); put('dead_lamps', 15.2, 10.2, 1.4, { v: 1 }); put('bench', 46.8, -9, 0); put('candles', 48.8, -8.6, 0, { v: 1 });

// ── The chapter house: nine seats, and a table nobody has moved in years ──
for (const x of [58, 63.4, 68.8]) { put('stall', x, -6.4); put('stall', x, 18.4, Math.PI); } put('stall', 77.4, 6, -Q); pair('column', 12.6 - 3.6, -3.4, 66); pair('column', 9, 15.4, 66);
put('banner', 77.94, 1.4, -Q, { lift: 5, v: 1 }); put('banner', 77.94, 10.6, -Q, { lift: 5, v: 1 }); put('chandelier', 66, 6, 0, { lift: 6.4, s: 1.6 }); pair('candle_stand', 3.4, -5.8, 73.6); pair('candle_stand', 3.4, 17.8, 73.6); put('carpet', 57.4, 6, Q, { v: 1 }); for (const [x, z, a] of [[61, -6.94, 0], [61, 18.94, Math.PI], [54.06, 13, Q], [54.06, -1.4, Q]] as const) put('lamp', x, z, a, { lift: 3 });

// ── The second stair ──
put('lamp', 7, 3.46, 0, { lift: 2.3 }); put('lamp', 1, 8.54, Math.PI, { lift: 2.3 }); put('dead_lamps', -1.6, 4, 0.2, { v: 1 }); put('dead_lamps', -6.4, 8, 1.2); put('pages', -4, 6, 0.4);

// ── The shelves: rows, and rows. A candle where somebody has been looking for something ──
for (const x of [-15, -21, -39]) for (const z of [-4.6, 4.8]) if (!(x === -15 && z > 0)) put('lamp_rack', x, z, Q, { v: Math.abs(Math.round(x + z)) % 3 }); for (const x of [-27, -33]) { put('lamp_rack', x, 13.6, Q, { v: 1 }); put('lamp_rack', x, 4.6, Q, { v: 2 }); } put('lamp_rack', -33, -4.8, Q); put('lamp_rack', -21, 14.6, Q, { v: 1 });
for (const x of [-12, -18, -24, -36, -42]) put('lamp_rack', x, -7.4, 0, { v: Math.abs(x) % 3 }); for (const x of [-14, -40, -44.2 + 1]) put('lamp_rack', x, 18.4, Math.PI, { v: Math.abs(Math.round(x)) % 3 }); put('lamp_rack', -44.4, -1.6, Q, { v: 2 }); put('lamp_rack', -44.4, 14, Q, { v: 1 });
put('candles', -18, 8.6, 0, { v: 1 }); put('candle_stand', -10.4, 1.4); put('candles', -30, -1, 0, { v: 2 }); put('candles', -36.4, 16.4, 0, { v: 1 }); put('candles', -42, 3, 0, { v: 2 }); put('dead_lamps', -24, 9.4, 0.4); put('dead_lamps', -36.4, 1.6, 2, { v: 1 }); put('dead_lamps', -12, 13, 1.2, { v: 1 }); put('pages', -24.6, 1, 0.4); put('pages', -35.6, 8.6, 1.4); put('cobweb', -9.6, 18.6, Math.PI, { lift: 4.4 }); put('cobweb', -44.6, -7.6, 0, { lift: 4.4 });

// ── Lamp four hundred and eleven ──
put('work_lamp', -53.6, 9, 2.4, { v: 1 }); put('rug', -52.6, 5.8, Q); put('candles', -50, 9.6, 0, { v: 2 }); put('fine_chair', -50.4, 2.8, 0.4); put('book_pile', -56, 7.6, 0.4);

// ── The trimming room: six lamps, and a bench with scissors on it ──
for (const [x, z] of LAMPS_SIX) put('work_lamp', x, z, 0); put('desk', -47.6, 34, Q); put('desk', -28.6, 29.4, -Q); put('crucible', -48.4, 31, 0.4); put('crucible', -48.6, 37, 1.4); for (const x of [-46, -34]) put('lamp_rack', x, 44.4, Math.PI, { v: 1 }); put('lamp_rack', -41, 23.6, 0, { v: 2 }); put('dead_lamps', -48.4, 24.6, 0.3); put('dead_lamps', -27.6, 44, 2.1, { v: 1 }); put('brazier', -27.4, 24.4); put('stain', -40, 32, 0.4, { s: 1.4, v: 1 }); put('torch', -33.4, 19.1 + 1.6, Q, { lift: 2.2, s: 0.8 });

// ── The dumb waiter ──
put('lamp', -21, 34.06, 0, { lift: 2.3 }); put('crate', -24.6, 38, 0.3); put('rope', -23, 36.6, 0, { lift: 5 }); put('wine_rack', -18.6, 38.5, Math.PI);

// ── The records ──
for (const z of [-15.6, -20.2, -31.8, -36.4]) put('bookcase', -44.9, z, Q); for (const x of [-40.6, -35.8, -25.2, -20.4]) put('bookcase', x, -39.4); for (const x of [-41, -36.4, -22, -17.6]) put('bookcase', x, -12.6, Math.PI); for (const z of [-17.4, -21.7, -25.9, -30.2, -34.4]) put('bookcase', -15.6, z, -Q);
put('lectern', -30.5, -37.2); put('chandelier', -30.5, -26, 0, { lift: 5, s: 1.4 }); for (const [x, z] of [[-38, -15.4], [-21.4, -36.6], [-41, -29.6], [-19, -24.6], [-26.4, -14.6], [-36, -36.4]] as const) { put('book_pile', x, z, x * 1.3); put('pages', x + 1.4, z + 0.8, z); } put('candle_stand', -32.8, -38); put('candle_stand', -28.2, -38); put('lamp', -46 + 0.06, -21.6, Q, { lift: 2.8 }); put('lamp', -15.06, -37.6, -Q, { lift: 2.8 }); put('stain', -27, -30, 0.7, { s: 1.6, v: 1 }); for (const [x, z] of [[-43.9, -18], [-43.9, -34.2], [-16.8, -19.6], [-16.8, -32.3]] as const) put('candle_stand', x, z);

// ── The last stair, carpeted ──
put('carpet', -49.4, -26, Q, { v: 1 }); put('portrait', -52, -28.54, 0, { lift: 2, v: 1 }); put('portrait', -52, -23.46, Math.PI, { lift: 2 }); put('lamp', -55.4, -28.54, 0, { lift: 2.3 }); put('lamp', -48.6, -23.46, Math.PI, { lift: 2.3 });

// ── The boardroom: panels, chairs, and a table without a head ──
put('round_table', TABLE.x, TABLE.z); for (const x of [-85.6, -80.4, -75.2, -70, -64.8, -60.4]) { put('panelling', x, -38.94); put('panelling', x, -13.06, Math.PI); } for (const z of [-35.6, -30.8, -21.2, -16.4]) { put('panelling', -87.94, z, Q); put('panelling', -58.06, z, -Q); } put('panelling', -87.94, -26, Q);
for (const x of [-82.8, -78, -68, -63.2]) { put('high_chair', x, -37.8); put('high_chair', x, -14.2, Math.PI); } put('high_chair', -86.6, -26, Q, { s: 1.4 }); put('portrait', -87.8, -26, Q, { lift: 4.2, s: 1.5, v: 1 }); for (const [x, z, a] of [[-78, -38.86, 0], [-66, -38.86, 0], [-78, -13.14, Math.PI], [-66, -13.14, Math.PI]] as const) put('portrait', x, z, a, { lift: 3.6, v: Math.abs(x) % 2 });
put('work_lamp', -83, -27.4, 0, { v: 1 }); put('work_lamp', -66, -35.8, 0, { v: 1 }); put('work_lamp', -66, -16.2, 0, { v: 1 }); put('chandelier', TABLE.x, TABLE.z, 0, { lift: 5.4, s: 1.7 }); for (const x of [-83, -73, -61.6]) { put('lamp', x, -38.86, 0, { lift: 2.6 }); put('lamp', x, -13.14, Math.PI, { lift: 2.6 }); }

export const PROPS: readonly PropDef[] = out;
