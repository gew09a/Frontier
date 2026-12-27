import type { PropDef } from '../types.ts';

/** What stands in the infirmary. Trees and presses are cover. Everything is straight, clean and folded, except what hangs. */
const out: PropDef[] = [];
const put = (kind: string, x: number, z: number, yaw = 0, more: Partial<PropDef> = {}): void => { out.push({ kind, x, z, ...(yaw ? { yaw } : {}), ...more }); };
const all = (kind: string, list: readonly (readonly [x: number, z: number, yaw?: number, s?: number])[], more: Partial<PropDef> = {}): void => { for (const [x, z, yaw, s] of list) put(kind, x, z, yaw ?? 0, { ...(s ? { s } : {}), ...more }); };
const Q = Math.PI / 2;

// ── Admissions: the foot of the fall ──
put('silk_sheet', -4.4, 74.4, 0.2, { v: 0 }); put('silk_sheet', 4.6, 74, -0.2, { v: 1 }); put('desk', 5.4, 75.4, 0.1); put('candles', 5.8, 75.4, 0, { lift: 1.2, v: 1 }); all('silk_tree', [[-7, 87.4, 0.4], [6.2, 87.6, 1.8, 0.9]]); all('silk_patient', [[-7.6, 80.4, 0.3], [-6.4, 77, 1.2], [7.2, 81, 2]], { lift: 3 });
put('ray', 0, 86, 0.2, { s: 1.8 }); put('ray', -4, 81, 0.6, { s: 1.2 }); put('moss', -8, 84, 0, { s: 1.4 }); put('reeds', 7, 84.6, 0.4); put('reeds', -5.4, 91.4, 1.2); put('bench', -7.4, 82.6, Q); put('silk_folded', 3.6, 74, 0.3);

// ── The waiting room ──
all('bench', [[-10.6, 62, Q], [-11.4, 54, Q], [10.6, 63, -Q], [11, 54.4, -Q]]); all('silk_tree', [[-5.6, 58.6, 0.4], [5.8, 58, 1.7]]); all('silk_folded', [[-9.8, 50, 0.4], [9, 50.4, 1.1], [8.4, 66.4, 0.2]]); put('desk', -6.4, 49.8, 0.1); put('candles', -6, 49.8, 0, { lift: 1.2, v: 1 }); put('chandelier', 0, 58, 0, { lift: 4.4, s: 1.2 }); all('lamp', [[-11.9, 60, Q], [-12.2, 54, Q], [11.6, 61.6, -Q], [11.4, 54.2, -Q]], { lift: 2.3 }); all('silk_threads', [[0, 63, 0.4], [0, 53, 1]], { lift: 4.4 }); all('silk_patient', [[-8.6, 65.6, 1], [8.4, 52.8, 0.3]], { lift: 3.4 }); put('lamp', -2.36, 70.4, Q, { lift: 2.2 });

// ── The long ward: beds in two rows, by length of stay ──
all('silk_bed', [[-12.4, 41, Q], [-12.8, 36.4, Q], [-13.2, 31.8, Q], [-12.9, 27.2, Q], [-12.6, 22.6, Q], [12, 40, -Q], [12.4, 35.4, -Q], [13, 30.8, -Q], [12.6, 26.2, -Q], [12, 21.6, -Q]]);
all('silk_patient', [[-10, 38.6, 0.2], [-10.4, 34, 0.9], [-10.6, 29.4, 1.7], [-10.4, 24.8, 0.4], [10, 37.6, 0.6], [10.4, 33, 1.4], [10.6, 28.4, 2.2], [10.2, 23.8, 0.1]], { lift: 4 }); all('silk_tree', [[-6.4, 20.4, 0.3, 1.1], [6.6, 20.2, 1.5, 1.1]]);
all('silk_hem', [[-6, 34, 0.1], [6.4, 27, 0.2], [-5.4, 24, 1.5]]); all('silk_threads', [[0, 38, 0], [0, 29, 0.6], [0, 21, 1.1]], { lift: 4.6 }); all('lamp', [[-13.6, 38.8, Q], [-14.3, 34, Q], [-14.2, 26, Q], [13.2, 38, -Q], [13.9, 33, -Q], [13.8, 27, -Q]], { lift: 2.4 }); all('candle_stand', [[-4.4, 43.6], [4.4, 43.6], [-3.6, 18], [3.6, 18]]); put('desk', 6.4, 42.6, 0.1); put('ray', 0, 33, 0.3, { s: 1.6 }); all('silk_folded', [[-9.8, 43.6, 0.2], [9.4, 18.4, 1.3]]);

// ── Laundry stair and linen loft ──
put('lamp', -2.36, 10, Q, { lift: 2.2 }); put('lamp', 2.36, 6.4, -Q, { lift: 2.2 });
all('silk_press', [[-8, 2.9, Math.PI], [8.4, 2.9, Math.PI], [-9, -20.2, 0], [7.4, -21.2, 0]]); all('silk_spool', [[13.6, -8.6, 0.4], [13.4, -17.6, 1.2], [-15, -7.4, 2]]); all('silk_folded', [[-13.8, 0, 0.2], [-12.8, -18, 0.8], [11.4, 1.8, 0.3], [-4.6, -20.4, 0.1], [12.4, -20, 1.6]]);
all('silk_threads', [[-5.8, -8, 0.2], [5.8, -8.6, 0.9], [0, -16, 1.4]], { lift: 5 }); all('silk_sheet', [[-15.2, -4, Q], [15.4, -10, -Q]], { v: 1, soft: true }); put('chandelier', 0, -4, 0, { lift: 4.8, s: 1.2 }); put('chandelier', 0, -14, 0, { lift: 4.8, s: 1.2 }); all('lamp', [[-15.4, -2.4, Q], [-16, -12, Q], [14.7, -14, -Q]], { lift: 2.4 }); put('lectern', -14.8, -15.4, Q);

// ── Theatre: a round table, and light from a hole in the roof ──
put('silk_table', 37, -4, 0.2, { soft: true, s: 1.2 }); all('silk_tree', [[25.6, -11.4, 0.8, 1.2], [47, -12, 2.1, 1.2], [44, 6.6, 0.2, 1.2], [28.6, 7, 1.2, 1.1]]); all('silk_patient', [[31, -16.4, 0.3], [43.4, -16, 1], [49.4, -6, 1.9]], { lift: 5 }); all('silk_bed', [[50, 1, -Q], [23, -8.6, Q]]);
put('ray', 37, -4, 0, { s: 2.6 }); all('brazier', [[33, 9.6], [48, 4.4], [27.6, -15.6]]); all('candle_stand', [[34, -18.4], [41, -18], [22, 4.6]]); put('stain', 37, -4, 0.4, { s: 1.4 }); all('silk_folded', [[24, -13, 0.6], [45.4, 7.8, 1.4]]); put('silk_threads', 37, -4, 0.5, { lift: 6.4 }); put('lectern', 49, 6, -Q, { soft: true });
put('lamp', 18.2, -3.96, 0, { lift: 2 }); put('lamp', 37.04, 17, Q, { lift: 2.2 }); put('lamp', 41.96, 20, -Q, { lift: 2.2 });

// ── Convalescence: moss, sunshine, and chairs that face the view ──
all('silk_bed', [[27.4, 26, Q], [26.8, 30.4, Q], [26.6, 38, Q], [27.6, 42.6, Q], [49.6, 27, -Q], [50.6, 40, -Q]]); all('silk_tree', [[44.6, 31, 0.4, 1.1], [33.6, 36, 1.8, 1.1]]); all('ray', [[31, 28], [40, 34], [47, 38], [35, 43]], { s: 2 }); all('moss', [[30, 24], [38, 30], [46, 26], [28.6, 45], [44, 45]], { s: 1.7 }); all('bench', [[42, 26.4, 0.2], [36, 28.4, -0.2], [47.4, 34.6, 1.4]]);
all('silk_patient', [[29.4, 34.4, 0.5], [48.6, 44.4, 1.4]], { lift: 3.4 }); all('ivy', [[25.6, 36, Q], [51.4, 29, -Q]], { lift: 1.6 }); all('silk_folded', [[34.4, 23, 0.1], [45, 23.2, 0.5]]);

// ── The bay ──
put('silk_bed', 71.6, 35, -Q, { s: 2.1 }); all('silk_folded', [[68, 25, 0.3], [72.4, 42.6, 1.2]]); all('ray', [[62, 32], [69, 40]], { s: 2.2 }); all('moss', [[60, 28], [70, 44], [59, 44]], { s: 1.6 }); all('silk_tree', [[59.4, 45, 0.6, 1.1], [73, 28.6, 2, 1.1]]); put('table', 64, 46, 0.05, { s: 0.7 }); all('bones', [[63, 27, 0.4], [70.6, 30, 1.6]]); put('silk_threads', 66, 35, 0.4, { lift: 5 });

// ── The sisters' own room ──
all('silk_press', [[33, 51, 0], [45.6, 51, 0]]); all('silk_tree', [[34.4, 59.6, 0.7, 1.1], [44.4, 58.4, 2, 1.1]]); put('table', 48.6, 62.4, 1.3, { s: 0.7 }); all('silk_bed', [[28.8, 62.4, Q], [28.4, 56.4, Q]]); all('silk_folded', [[47.6, 65.6, 0.3], [31.6, 66, 1.4]]); put('chandelier', 39, 59, 0, { lift: 4.6, s: 1.3 }); all('lamp', [[27.7, 60, Q], [50.9, 58, -Q], [34, 67.36, Math.PI], [45, 67.36, Math.PI]], { lift: 2.3 }); all('silk_threads', [[36, 63, 0.2], [42, 55, 1.2]], { lift: 5 });

// ── The Matron's office: behind the fall itself ──
all('silk_tree', [[25.8, 82.6, 0.2, 1.3], [53, 82, 1.1, 1.3], [30, 98, 2.4, 1.3], [50, 96.4, 0.9, 1.3]]); all('silk_sheet', [[31, 72, 0.1], [47, 72, -0.1]], { v: 0, soft: true }); put('desk', 39, 100, Math.PI, { s: 1.2 }); all('candles', [[38.4, 100, 0], [39.8, 100, 0]], { lift: 1.4, v: 1 }); all('bookcase', [[34, 100.4, Math.PI]]);
all('silk_patient', [[28.6, 77, 0.3], [33.6, 94.6, 1.2], [48.4, 92.6, 2], [51.4, 77.6, 0.8]], { lift: 6 }); all('silk_threads', [[34, 82, 0.3], [44, 82, 0.9], [39, 93, 1.4]], { lift: 7 }); all('brazier', [[24, 90], [54, 90.6], [29.4, 73.4], [48.6, 73.4]]); all('ray', [[39, 86], [32, 90], [46, 92]], { s: 2.4 }); put('lamp', 36.44, 70.6, Q, { lift: 2.2 }); put('silk_folded', 43, 100.6, 0.2);

export const PROPS: readonly PropDef[] = out;
