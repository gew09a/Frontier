import type { PropDef } from '../types.ts';
import { PANS, STONE } from './layout.ts';

/** What stands in the mill. Bins, racks and posts are cover; the sacks are full, and it is better not to ask. */
const out: PropDef[] = [];
const put = (kind: string, x: number, z: number, yaw = 0, more: Partial<PropDef> = {}): void => { out.push({ kind, x, z, ...(yaw ? { yaw } : {}), ...more }); };
const all = (kind: string, list: readonly (readonly [x: number, z: number, yaw?: number, s?: number])[], more: Partial<PropDef> = {}): void => { for (const [x, z, yaw, s] of list) put(kind, x, z, yaw ?? 0, { ...(s ? { s } : {}), ...more }); };
const Q = Math.PI / 2;

// ── The loft door ──
put('ray', 1, 63, 0.3, { s: 1.4 }); put('boat', 5.2, 66.9, 0.5); put('net', -5.6, 62, Q, { lift: 1.6 }); put('sign', 3.6, 58.04, 0, { lift: 2.2 }); put('puddle', -2, 62, 0.4, { s: 1.3 }); put('sack_heap', -4.2, 60.2, 0.4); put('rope', 5, 60.4); put('moss', -4.4, 67.6); put('lamp', -3.6, 58.04, 0, { lift: 2 });

// ── The tally room ──
all('desk', [[-9.4, 42, 0.1], [-4.6, 41.4, -0.1], [5.4, 42.2, 0.06]]); all('candles', [[-9, 42], [-4.2, 41.4], [5.8, 42.2]], { lift: 1.2, v: 1 });
all('mill_post', [[-7.6, 47], [3.6, 47]]); put('bookcase', -12.5, 47, Q); put('shelf_low', 8.4, 47.4, -Q); put('bookcase', 6.4, 54.5, Math.PI); all('book_pile', [[-7.8, 41, 0.7], [7.4, 41.2, 2], [-11.8, 52.4, 1.1]]);
all('sack_heap', [[-11.2, 53.4, 0.6], [7.6, 51.2, 2.4, 0.8]]); put('chandelier', -2, 46.6, 0, { lift: 3.6 }); put('pages', -5.6, 44.2, 0.6); put('window', -12.96, 51.4, Q, { lift: 2.6 }); put('window', 8.96, 43.2, -Q, { lift: 2.6 }); put('stain', 1, 50, 0.4); put('cobweb', -12.4, 39, 0.8, { lift: 3.6 });

// ── The sack loft: two pans, and everything that has not been weighed yet ──
for (const [p, k] of [[PANS.w, 0], [PANS.e, 1]] as const) put('scale_pan', p.x, p.z, k ? -0.2 : 0.15, { v: k });
put('scale_beam', 0, 10.2, 0, { soft: true });
all('mill_post', [[-13, 14], [13, 14], [-12.8, 29.6], [12.8, 29.6]]); all('sack_heap', [[-13, 10.8, 0.2, 1.2], [12.8, 10.6, 1.3, 1.1], [-13.2, 34, 2.2], [13.2, 33.8, 0.8, 1.1], [-13.4, 25, 1.7, 0.8]]);
all('crate', [[10.8, 34.6, 0.3], [-10.6, 34.4, 0.8]]); put('chandelier', 0, 16, 0, { lift: 4.6, s: 1.3 }); put('chandelier', 0, 28.6, 0, { lift: 4.6, s: 1.3 }); all('window', [[-14.96, 17.6, Q], [-14.96, 27.6, Q], [14.96, 27.6, -Q]], { lift: 3.4 }); put('window', -6, 9.04, 0, { lift: 3.4 }); put('window', 6, 9.04, 0, { lift: 3.4 });
put('ray', -4, 24, 0.5, { s: 1.3 }); put('candle_stand', -3.6, 34.8); put('candle_stand', 3.6, 34.8); put('stain', 0, 21, 0.2, { s: 2 }); put('bones', 4.4, 31.4, 0.6); put('chains', 0, 21, 0, { lift: 3.2, soft: true, s: 0.6 });

// ── The stair and the dry store ──
put('lamp', 21, 17.64, 0, { lift: 2 }); put('lamp', 26.6, 22.36, Math.PI, { lift: 2 });
all('flour_bin', [[33, 10.2], [37.6, 10.2, 0, 1], [47.4, 10.4], [33, 33.8, Math.PI], [46.6, 33.8, Math.PI]]); all('mill_post', [[36, 17], [44, 17], [36, 27.6], [44, 27.6]]);
all('sack_heap', [[49.4, 21, 0.4, 1.2], [49.2, 25.4, 1.9], [40, 33.6, 0.3, 1.1], [30.6, 27, 2.6]]); all('barrel', [[50.2, 15], [49.4, 16]]); put('crate', 30.2, 30.8, 0.5); put('chandelier', 40, 22, 0, { lift: 4.4, s: 1.3 }); all('lamp', [[29.04, 12.6, Q], [50.96, 30, -Q]], { lift: 2.2 }); put('torch', 43.8, 9.04, 0, { lift: 2.4 }); put('torch', 36.2, 9.04, 0, { lift: 2.4 }); put('candles', 45.6, 32.4); put('cobweb', 50.4, 9.6, 5.4, { lift: 4 }); put('bones', 39, 26, 1.2);

// ── The hoist ──
put('hoist', 40, -8, 0, { soft: true }); all('mill_post', [[30.2, -17.8], [49.8, -17.8], [30.2, 2.8], [49.8, 2.8]], { v: 1 }); all('sack_heap', [[50.4, -8, 0.6, 1.2], [46.6, 3.6, 1.6], [33.6, -19, 0.3]]); all('crate', [[51.2, -13.6, 0.2], [29, -4, 0.4]]);
all('torch', [[28.04, 0, Q], [51.96, -1.4, -Q], [35, -19.96, 0], [45.6, -19.96, 0]], { lift: 2.6 }); put('window', 40, -19.96, 0, { lift: 8.4 }); all('window', [[28.04, -4.6, Q], [51.96, -10.4, -Q]], { lift: 8 }); put('ray', 38, -6, 0.4, { s: 1.8 }); all('rope', [[37.6, -9.6], [42.6, -6.2]], { v: 1 }); put('stain', 40, -8, 0, { s: 2 }); put('bones', 32, -14, 2);
put('lamp', 20, -12.96, 0, { lift: 2.2 }); put('lamp', 15, -8.64, Math.PI, { lift: 2.2 });

// ── The bolting room ──
all('bolter', [[-2.6, -19.6, 0], [7.4, -20.4, 0], [-3, -2.2, 0.04]]); all('mill_post', [[3.2, -15.6], [3.2, -5.4]]); all('flour_bin', [[8.8, 0.8, Math.PI], [4, 0.8, Math.PI]]); all('sack_heap', [[11, -17.4, 0.8], [-4.8, -14.8, 1.4, 0.8], [11.2, -4.4, 2.2, 0.9]]);
put('chandelier', 3.2, -10.6, 0, { lift: 3.8, s: 1.2 }); all('lamp', [[12.36, -6.4, -Q], [-5.96, -5.8, Q], [-5.96, -17, Q], [2.4, -22.96, 0]], { lift: 2.2 }); put('flour_drift', 1, -13, 0.4); put('flour_drift', 6.4, -3, 1.4, { s: 0.8 }); put('candles', 9.8, -14); put('skull', -4.8, -8, 0.4);

// ── The meal floor ──
all('hopper', [[-22, -23.2, 0]]); all('flour_bin', [[-33.8, -11, Q], [-10.2, -20.4, -Q], [-10.2, 0, -Q]]); all('mill_post', [[-22, -11.2], [-33.6, 0.8], [-33.6, -23.2]]); all('flour_drift', [[-22, -5, 0.3, 1.2], [-25, -13.4, 1.5, 1.4], [-18.6, -11.6, 2.4, 1.2], [-31, -10.6, 0.8]]);
all('lamp', [[-34.96, -4.6, Q], [-34.96, -18, Q], [-9.04, -16.4, -Q], [-9.04, -5.4, -Q], [-16, -24.56, 0], [-28, -24.56, 0], [-15, 1.96, Math.PI], [-31, 1.96, Math.PI]], { lift: 2.6 }); put('chandelier', -22, -3.4, 0, { lift: 5, s: 1.4 }); put('chandelier', -22, -18, 0, { lift: 5, s: 1.4 }); put('bone_heap', -11.2, -23.2, 0.4); put('bones', -20, -8, 0.7);

// ── Wet stair, wheel walk and pit ──
put('lamp', -27.36, 9, Q, { lift: 2.2 }); put('lamp', -22.64, 12.6, -Q, { lift: 2.2 }); all('lamp', [[-20.4, 15.04, 0], [-39.4, 15.04, 0], [-24, 24.96, Math.PI], [-40, 24.96, Math.PI]], { lift: 2.2 }); all('mill_post', [[-32, 17.4], [-39.6, 22.8]], { v: 1 }); all('barrel', [[-19.4, 23.8], [-45, 15.8]]); put('beam', -36, 16.4, 0.3); put('moss', -45, 24, 0, { s: 1.4 }); put('net', -18.44, 20, -Q, { lift: 1.4 });
put('water_wheel', -32, 52.4, 0, { soft: true }); all('sluice', [[-45.4, 33.4, Q], [-19, 33.4, -Q]], { soft: true }); all('lamp', [[-45.96, 40, Q], [-18.44, 40, -Q], [-40, 28.04, 0], [-24, 28.04, 0], [-43, 52.96, Math.PI], [-21, 52.96, Math.PI]], { lift: 2.6 }); put('ray', -32, 46, 0, { s: 2 }); put('ray', -36, 38, 0.4, { s: 1.6 }); put('moss', -20, 51.6, 0, { s: 1.6 }); put('bones', -42, 47, 0.4); put('roots', -45, 29, 0.6, { lift: 5 });

// ── The race: green light through water ──
put('lamp', -53, 17.64, 0, { lift: 2.2 }); all('lamp', [[-57.04, 27, -Q], [-64.96, 34, Q], [-70, 40.04, 0], [-78, 47.96, Math.PI], [-80.04, 32, -Q]], { lift: 2.2 }); all('ray', [[-61, 24], [-61, 41], [-74, 44], [-84, 34]], { s: 1.2 }); all('low_pillar', [[-61, 31], [-84, 44.4]]); put('sarcophagus', -72, 41.2, Q, { s: 0.7 }); put('bone_heap', -64, 47, 1); put('bone_heap', -87, 47, 0.4, { s: 0.8 }); all('bones', [[-60, 38, 0.8], [-76, 46, 2], [-82, 28, 1.2]]); put('skull', -63.4, 16, 0.6); put('reeds', -64.4, 24, 0.3); put('reeds', -87.4, 37, 1.3); all('moss', [[-58, 47], [-66, 47.4]], { s: 1.4 }); put('chains', -84, 26.4, 0, { lift: 3, soft: true, s: 0.5 });

// ── The stones ──
put('millstone', STONE.x, STONE.z, 0, { soft: true }); put('stone_spindle', STONE.x, STONE.z, 0, { soft: true });
all('mill_post', [[-90.8, -6.6], [-69, -5.4], [-70.6, 17.8], [-88.6, 19.4]], { v: 1 }); all('torch', [[-92.3, -2.4, Q], [-91.1, 9.6, Q], [-67.34, 0, -Q], [-68.3, 12.4, -Q]], { lift: 2.6 }); all('brazier', [[-87.6, -7.2], [-73, -7.4], [-75.6, 19.8]]); all('sack_heap', [[-90.4, 16.6, 0.4], [-70, 13.6, 1.8, 0.9]]); put('hopper', -81, -7.6, 0, { soft: true }); put('ray', -81, 6, 0, { s: 2.4 }); put('ray', -86, -2, 0.4, { s: 1.4 }); put('bones', -76, 11, 0.4); put('bones', -87, 1.6, 1.8); put('banner', -84, -8.56, 0, { lift: 3.6, v: 1, soft: true });

export const PROPS: readonly PropDef[] = out;
