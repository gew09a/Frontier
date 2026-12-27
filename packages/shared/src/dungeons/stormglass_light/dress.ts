import type { PropDef } from '../types.ts';

/** What stands in the light. Racks and the great lens are cover. Everything has a label on it, in the same small hand. */
const out: PropDef[] = [];
const put = (kind: string, x: number, z: number, yaw = 0, more: Partial<PropDef> = {}): void => { out.push({ kind, x, z, ...(yaw ? { yaw } : {}), ...more }); };
const all = (kind: string, list: readonly (readonly [x: number, z: number, yaw?: number, s?: number])[], more: Partial<PropDef> = {}): void => { for (const [x, z, yaw, s] of list) put(kind, x, z, yaw ?? 0, { ...(s ? { s } : {}), ...more }); };
const Q = Math.PI / 2;

// ── The step ──
put('barrel', -5.6, 63, 0.3); put('crate', 5.6, 62.6, 0.4); all('gale_shards', [[-3, 69.6, 0.4], [4.4, 71, 1.8]]); put('gale_jar', 6.6, 66.4, 0.2); put('rope', -4.6, 73.6, 0.4); all('reeds', [[-7, 70, 0.2], [7, 70.4, 1.2]]); put('lamp', -2.16, 58.6, Q, { lift: 2.2 });

// ── The racks: breezes, by use ──
all('gale_rack', [[-7.4, 54.9, Math.PI], [7.4, 54.9, Math.PI], [-9.6, 44.8, 0.1], [4.4, 44.6, -0.1], [-4, 35, 0], [6.4, 35, 0]]); all('gale_jar', [[-10.8, 49.6, 0.3], [11, 49, 1.2], [9.6, 36.4, 0.6]]); all('gale_window', [[-12.6, 47, Q], [12.9, 43.6, -Q]], { lift: 1.6 });
put('gale_line', 0, 47, 0.2, { lift: 3.6 }); put('gale_line', 0, 40, -0.3, { lift: 3.6 }); all('lamp', [[-11.7, 41, Q], [12, 40.4, -Q], [11.6, 52, -Q], [-11, 52, Q]], { lift: 2.3 }); put('chandelier', 0, 51, 0, { lift: 4, s: 1.1 }); all('pages', [[-4, 48, 0.4], [6, 51, 1.4]]);

// ── Nan's landing ──
put('lamp', -2.16, 27, Q, { lift: 2.2 }); put('lamp', 2.16, 23.6, -Q, { lift: 2.2 });
all('gale_rack', [[-10.6, 16.4, 2.4], [10.9, 16.2, -2.4], [-11.4, -2.4, 0.9], [10.6, -3, -0.9]], { v: 1 }); all('gale_window', [[-14.7, 7, Q], [0, -7.4, 0]], { lift: 1.8 }); put('gale_window', 13.7, -0.4, -Q, { lift: 1.8 }); all('gale_hats', [[-8, 9, 0.2], [6, 12, 1.4], [3, -4, 2.2], [-3, -5, 0.7], [9, 8, 2.8]]); put('ray', 0, 5, 0.2, { s: 2.2 }); all('candle_stand', [[-4, 19.6], [4, 19.6]]); all('lamp', [[-14.5, 11, Q], [14.9, 11.4, -Q]], { lift: 2.4 }); put('gale_line', 0, 14, 0.2, { lift: 4.4 });

// ── Fog ──
put('lamp', 22, 5.04, 0, { lift: 2.2 }); put('lamp', 26, 9.36, Math.PI, { lift: 2.2 });
all('gale_rack', [[38, -6.2, 0.1], [45, 13.4, 2.9], [35.4, 14.8, Math.PI], [35.6, 3.8, 0.4]]); all('gale_jar', [[31, -3, 0.1], [48.4, -1, 1], [31, 12.6, 2]]); put('desk', 47.6, 4.4, -Q); put('candles', 47.6, 4.4, 0, { lift: 1.2, v: 1 }); all('lamp', [[28.2, 1.6, Q], [49.4, 7.6, -1.9], [42, -6.74, 0.2]], { lift: 2.3 }); all('puddle', [[36, 10], [43, 2], [40, 7]]); put('gale_window', 50.6, 3.4, -1.6, { lift: 1.8 }); put('chandelier', 39, 5, 0, { lift: 4.4, s: 1.2 }); put('lamp', 38.04, 17.4, Q, { lift: 2.1 });

// ── The Long Wednesday's landing: four bells, and one that rings by itself ──
all('low_pillar', [[33, 25.4], [48.4, 25.6], [32.6, 43.8], [48.6, 43.6]], { s: 0.8 }); all('brazier', [[28, 34.8], [53, 31], [40, 47.4], [35.4, 21.6]]); all('puddle', [[36, 32], [45, 37], [39, 42], [47, 29], [31, 38]]); all('gale_window', [[25.4, 35, Q], [55.2, 38.6, -Q]], { lift: 1.8 }); all('lamp', [[25.3, 31.4, Q], [55.4, 30.6, -Q], [44, 48.8, Math.PI]], { lift: 2.4 }); put('ray', 40, 35, 0, { s: 2.2 }); all('gale_jar', [[29, 26, 0.3], [51.6, 43, 1.1]]); all('gale_rack', [[29.4, 43.2, 2.3]], { v: 1 });

// ── Eight years of dinners ──
all('gale_dinners', [[56.6, 33.1, 0], [59, 33, 0.3], [61.4, 33, 0.1], [63.8, 33, 0.4], [60, 36.6, 0.2], [62.8, 36.6, 0]], { soft: true }); put('lamp', 60, 32.64, 0, { lift: 2.2 });
put('hearth', 74, 45.0, Math.PI); put('table', 72.6, 37.6, 0.06, { s: 0.75 }); put('gale_dinners', 72, 37.6, 0.2, { lift: 0.9 }); put('candles', 73.6, 37.6, 0, { lift: 0.9, v: 1 }); all('bench', [[72.6, 36.2, 0], [72.6, 39, 0]]); all('gale_dinners', [[79.6, 29, 0.1], [69, 29.6, 0.8], [68.6, 43, 0.2]]); put('shelf_low', 78.8, 27, 0); all('lamp', [[82.6, 40.4, -Q], [70, 26.78, 0], [66.1, 39.4, Q]], { lift: 2.2 }); put('chandelier', 73, 35, 0, { lift: 3.7, s: 1.1 }); put('rug', 73, 34, 0.1); put('gale_window', 82.5, 31.4, -Q, { lift: 1.5 }); put('book_pile', 80.6, 42.8, 0.3);

// ── The good bottles ──
put('lamp', 85, 34.04, 0, { lift: 2.2 });
all('gale_rack', [[97.4, 26, 0.35], [107.8, 29.6, -1], [106.2, 44.4, -2.4], [99, 47.8, Math.PI], [92.4, 44.8, 2.4], [89.6, 29.4, 0.9]], { v: 1 }); all('gale_jar', [[103, 28.4, 0.4, 1.2], [92.6, 30, 1, 1.2], [102, 46, 2, 1.2], [111, 37, 0.8, 1.2]]); put('ray', 99, 37, 0, { s: 2.2 }); all('gale_window', [[110.6, 34, -Q]], { lift: 1.8 }); all('lamp', [[88.1, 40.6, Q], [103, 26.5, 0.2], [96, 48.8, Math.PI]], { lift: 2.4 }); all('candle_stand', [[91, 34], [106.6, 41]]); put('gale_shards', 99, 37, 0.3);

// ── The drying loft: orders, ready to be called for ──
put('lamp', 72.04, 19, Q, { lift: 2.2 });
all('gale_rack', [[63.4, 0, 0.9], [84.6, -1, -0.9], [66, 14, Math.PI], [83.4, 13.6, Math.PI]]); all('gale_jar', [[62.6, 5.4, 0.2], [86.4, 6.6, 1], [68, -5.4, 2], [81, -6, 0.4]]); all('crate', [[70.6, 13.4, 0.2], [79.8, 14, 0.5], [64.6, -4, 0.8]]); all('lamp', [[60.7, 6.8, Q], [87.3, 9, -Q], [66, -7.0, 0], [83, -7.7, 0]], { lift: 2.4 }); put('chandelier', 74, 3.4, 0, { lift: 4.6, s: 1.3 }); put('gale_line', 69, 2, 0.6, { lift: 4 }); put('gale_line', 80, 2, -0.5, { lift: 4 }); all('gale_window', [[60.6, 2, Q], [88.2, 2, -Q]], { lift: 1.6 }); put('book_pile', 78.4, 11.8, 0.4);

// ── The lamp ──
put('lamp', 76.36, -14, -Q, { lift: 2.2 });
put('gale_lens', 74.4, -33.6, 0.2); put('ray', 74.4, -33.6, 0, { s: 3 }); all('gale_rack', [[62.6, -24, 0.8], [86.6, -24.6, -0.8], [86.8, -43, -2.3], [63.6, -42.6, 2.3]], { v: 1 }); all('brazier', [[60.4, -30], [88.4, -36], [70, -46.6], [79.6, -46.4]]); put('desk', 60.4, -39.4, Q, { s: 0.9 }); all('candles', [[60.4, -39.4, 0]], { lift: 1.1, v: 1 }); all('gale_window', [[90.4, -31, -Q], [74.6, -48, 0]], { lift: 2.2 }); all('gale_shards', [[80, -28, 0.3], [68.4, -39.6, 1.4]]); all('gale_dinners', [[77.6, -20.4, 0.2]]); all('lamp', [[66.4, -18.7, Math.PI], [82, -18.7, Math.PI], [58.1, -37.6, Q], [90.4, -36, -Q]], { lift: 2.5 }); put('lamp', 52, -35.96, 0, { lift: 2.2 });

// ── The gallery: rail, sky, and what is left of the glass ──
all('rail', [[15, -39.4, Q], [13.6, -35, Q], [17, -25.4, 0.8], [26, -20.4, 0], [30, -52.8, 0], [18.6, -49.4, -0.8], [42.6, -48, 0.8]]); all('gale_shards', [[30, -36.4, 0, 2], [22, -31, 0.7, 1.4], [39, -41, 1.6, 1.4], [27, -47, 2.4, 1.2]]); all('gale_jar', [[44.6, -28.4, 0.2, 1.2], [44.4, -42.6, 1.3, 1.2]]); all('brazier', [[45.4, -37.4], [45.6, -30.4]]); all('puddle', [[24, -40], [35, -29], [19, -36], [38, -47]]); put('statue_broken', 37.6, -21.8, 2.6, { s: 0.9 });

export const PROPS: readonly PropDef[] = out;
