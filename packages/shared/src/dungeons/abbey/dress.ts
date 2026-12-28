import type { PropDef } from '../types.ts';
import { ARCADE, BED_Y, BELL } from './layout.ts';
import { FALL, STREETS, wallLine } from './valley.ts';

/** What stands in the valley. Houses, shelves and tombs are cover; the rest is what people have left standing when the bell rang. */
const out: PropDef[] = [];
const put = (kind: string, x: number, z: number, yaw = 0, more: Partial<PropDef> = {}): void => { out.push({ kind, x, z, ...(yaw ? { yaw } : {}), ...more }); };
const Q = Math.PI / 2, HIGH = 'high';
/** Along Tallow Lane and down to the harbour, always hard by a wall. */
export const ROPE_POSTS: readonly (readonly [x: number, z: number])[] = [[-68.4, 54.6], [-55.4, 61], [-43, 63.6], [-30, 60.4], [-15, 63.9], [-2, 55.7], [9.9, 64.6], [22, 61.3], [32.9, 58.4], [43.6, 53.6], [44, 42.8]];

// ── First Sight ──
put('abbey_cross', 56.4, 83.2, -0.5); put('candles', 55.6, 84.6, 0); put('candles', 57.6, 84.4, 0, { v: 1 }); put('bench', 58, 100, 0.2);
put('abbey_hats', 58.4, 93.6, 3.0, { v: 0 }); put('abbey_hats', 62.6, 92.8, 3.2, { v: 0 }); put('abbey_hats', 55.4, 91.4, 0.4, { v: 1 }); put('abbey_hats', 60.4, 90.6, 2, { v: 1 });
// Whoever leaned over up there to look lost his hat all the same. Down here they lie, and with them what has come off the nose of rock itself.
for (const [x, z, a, v] of [[43.6, 79.4, 0.3, 0], [46, 83.6, 2.1, 1], [41.4, 86.8, 1.2, 0], [47.6, 90.4, 0.8, 1], [38.4, 82.4, 2.8, 1], [43, 93.2, 0.2, 0], [34.6, 90, 1.7, 1]] as const) put('abbey_hats', x, z, a, { v, soft: true }); for (const [x, z, a, k] of [[40.6, 78, 0.4, 'rubble_big'], [44.8, 88, 1.3, 'rubble_big'], [36.4, 87.2, 2.2, 'rubble'], [40, 97.4, 0.9, 'rubble_big'], [32.4, 96, 2.9, 'rubble'], [44.4, 101.6, 1.9, 'rubble_big'], [36, 111, 0.6, 'rubble'], [49, 107.4, 2.5, 'rubble_big'], [41, 122.6, 1.1, 'rubble']] as const) put(k, x, z, a); put('bench', 38.6, 91.6, 0.7);
// The porter's lodge: forty keys, a fire, and his chair before it.
put('hearth', 83, 126.9, 0.1); put('abbey_porter', 84.6, 129.2, 2.9); put('abbey_keys', 84.4, 135.3, Math.PI + 0.12, { lift: 1.7 }); put('table', 81.2, 133.4, 0.1); put('candles', 81.6, 133.4, 0, { lift: 0.9 }); put('candles', 88, 128, 0, { v: 1 }); put('sign', 88.6, 129.4, -Q, { lift: 1.6 }); put('lamp', 95, 129.4, 0, { lift: 2 }); put('lamp', 103.6, 121, -Q, { lift: 2 });

// ── The Vines: rows between the dry walls ──
/** Rows along the slope, with room between them to pick, to push a barrow, and to go. */
const WAYS_THROUGH: readonly (readonly [number, number, number, number, number])[] = [[24, 127, 1, 123.5, 4], [1, 123.5, -18, 113, 3.4], [-61, 111.5, -70, 96.5, 3.6], [-24, 100.5, -12.5, 89.5, 3.6], [-47, 90.5, -57, 78.5, 3.6], [-70, 73, -80, 60, 3.6], [-88, 116, -92, 94, 5], [-52, 101, -26, 101, 8], [12, 122, 3, 82, 4]];
const clear = (x: number, z: number): boolean => WAYS_THROUGH.every(([ax, az, bx, bz, r]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t) > r; });
for (let i = 0; i < 5; i++) {
  const lo = wallLine(i), hi = wallLine(i + 1), at = (l: typeof lo, x: number): number => { for (let k = 0; k + 1 < l.length; k++) { const [ax, az] = l[k]!, [bx, bz] = l[k + 1]!; if ((x - ax) * (x - bx) <= 0) return az + ((bz - az) * (x - ax)) / (bx - ax || 1); } return l.at(-1)![1]; };
  for (const share of i === 0 ? [0.2, 0.44, 0.7] : [0.3, 0.68]) for (let x = 12; x > -98; x -= 5.2) { const z = at(hi, x) + (at(lo, x) - at(hi, x)) * share, z2 = at(hi, x - 4) + (at(lo, x - 4) - at(hi, x - 4)) * share; if (at(lo, x) - at(hi, x) < 6.5 && share > 0.5) continue; if (clear(x, z) && clear(x - 2.5, z) && clear(x + 2.5, z)) put('abbey_vines', x, z, Math.atan2(z2 - z, 4), { soft: true, v: Math.abs(Math.round(x * 3 + i * 7)) % 6 }); }
}
put('abbey_press', -40, 101.6, 0.04); put('abbey_screwpost', -30.6, 101.2); put('abbey_scarecrow', -35.6, 125.8, 2.7); put('barrel', -29.4, 103.4); put('barrel', -28.6, 102.6, 1); put('crate', -30.4, 104, 0.4); put('abbey_lamp', -50, 104.4, 0.3, { v: 1 }); put('abbey_lamp', -66, 98, 1.2); put('abbey_lamp', 6, 125, 2, { v: 2 }); put('abbey_lamp', -84, 55, 0.4); put('abbey_lamp', -70, 57, 2.6, { v: 1 });

// ── The town: wall to wall along three streets, none as wide as the next ──
/** x, z, which of the six, yaw, wash. */
const HOUSES: readonly (readonly [number, number, string, number, number])[] = [
  [-68.3, 49.6, 'f', 0.44, 0], [-59.2, 50.6, 'a', -0.31, 1], [-46.9, 47.5, 'b', 0.61, 2], [-38.9, 50, 'd', -0.56, 3], [7.4, 39.9, 'c', -0.46, 0], [19.9, 39.9, 'e', 0.44, 1], [28.8, 42.5, 'a', -0.63, 2], [-61.3, 36, 'b', -0.34, 3], [-48.6, 31.8, 'b', 0.55, 0], [-35.9, 35.6, 'b', -0.49, 1], [-28, 32.8, 'f', 0.43, 2],
  [10.3, 25.3, 'd', -0.49, 3], [30.7, 27.4, 'a', -0.58, 0], [-59.5, 64.2, 'd', 0.28, 1], [-50.3, 64.7, 'a', -0.39, 2], [-43.2, 68, 'd', -0.41, 3], [-32.5, 64.6, 'b', 0.29, 0], [-25.4, 65.6, 'e', -0.22, 1], [-18.4, 67.4, 'd', -0.2, 2], [-7.1, 66.1, 'a', 0.32, 3], [2.6, 66.4, 'a', -0.38, 0], [20, 65.9, 'f', 0.38, 2], [29.9, 66.9, 'f', -0.19, 3],
  [-45.4, 55, 'b', -0.39, 1], [-22.2, 54, 'd', -0.32, 2], [-12.2, 55.4, 'a', 0.34, 3], [-4.4, 52.8, 'f', 0.34, 0], [5.7, 55.1, 'c', -0.4, 1], [18.1, 54.4, 'a', 0.35, 2], [29.2, 54.2, 'd', -0.25, 3], [-43.9, 26.1, 'f', 0.62, 1], [-35.1, 27, 'd', -0.27, 2], [-22, 24.7, 'e', 0.58, 3], [-8.5, 22.1, 'a', -0.29, 0], [3.6, 23.6, 'c', -0.08, 2], [11.9, 18.2, 'c', 0.56, 1], [19.1, 19.5, 'c', -0.34, 2], [31.8, 19, 'd', 0.42, 3],
  [-79.2, 28.3, 'a', 0.89, 0], [-74.2, 23.3, 'b', 0.83, 1], [-69.6, 17.9, 'a', 0.87, 2], [-56.5, 19.8, 'c', -0.19, 3], [-21.7, 47.5, 'c', 1.27, 0], [16.9, 47.4, 'b', 1.44, 1], [6.9, 48.6, 'b', 1.44, 2],
];
for (const [x, z, k, yaw, v] of HOUSES) { const face = facing(x, z, yaw); put(`abbey_house_${k}`, x, z, face, { v }); }
// A market where nothing is sold: booths round a cross, trays with nothing on them. Beside every door a bowl.
put('abbey_cross', -8.2, 38.4, 0.3, { s: 1.35 });
for (const [x, z, yaw, v] of [[-20.2, 31.4, 0.35, 0], [-14.6, 29.4, 0.3, 1], [-7.8, 28.2, 0.12, 2], [-2.4, 27.4, 0.3, 3], [1.4, 38.2, -2.7, 1], [-3.6, 43, -2.9, 0], [-12.8, 44.4, 3.0, 3], [-18.4, 43.2, 2.7, 2]] as const) put('abbey_booth', x, z, yaw, { v });
for (const [i, [x, z, , yaw]] of HOUSES.entries()) if (i % 3 !== 1) { const a = facing(x, z, yaw); put('abbey_bowl', Math.round((x + Math.sin(a) * 3.7 + Math.cos(a) * 1.2) * 10) / 10, Math.round((z + Math.cos(a) * 3.7 - Math.sin(a) * 1.2) * 10) / 10, 0, { v: i % 3, soft: true }); }
// From the windlass a rope goes over the lane, from post to post, down to the harbour gate.
for (const [x, z] of ROPE_POSTS) put('abbey_ropepost', x, z);
put('abbey_chandler', 11.2, 70.2);
// At the Lean two houses hold each other up, and between their attics hangs what somebody washed for a family.
put('abbey_washing', 11.9, 48, 0.12, { soft: true, lift: 7.4 });
/** Doors look at the street they stand at. */
function facing(x: number, z: number, yaw: number): number {
  let best = Infinity, at: readonly [number, number] = [x, z + 1];
  for (const { line } of Object.values(STREETS)) for (let i = 0; i + 1 < line.length; i++) { const [ax, az] = line[i]!, [bx, bz] = line[i + 1]!, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z); if (d < best) { best = d; at = [px, pz]; } }
  return (at[0] - x) * Math.sin(yaw) + (at[1] - z) * Math.cos(yaw) >= 0 ? yaw : yaw + Math.PI;
}
for (const [x, z, v] of [[-52, 41.6, 0], [-31, 43.4, 1], [-14, 33, 2], [2, 34.8, 0], [17.4, 34.6, 1], [37.6, 39.6, 2], [-50, 60.4, 1], [-22, 61.6, 2], [6, 60, 0], [27, 61.8, 1], [40.6, 46, 2], [-36, 20.4, 0], [-6, 15, 1], [21, 11.6, 2], [38.4, 14.6, 0], [-9, 41.6, 1]] as const) put('abbey_lamp', x, z, x * 1.7, { v });
put('abbey_crane', 37, 8.2, 1.16);
put('abbey_boat', 58.6, 27.4, 0.4); put('abbey_boat', 80, 27, 2); put('abbey_boat', 60.4, 50.4, 1.2); put('abbey_boat', 80.8, 50, 0.3);
put('abbey_barrow', 34.6, 13, 0.6); put('abbey_barrow', 32.8, 11.6, 0.9, { v: 1 }); put('abbey_lamp', 51, 57, 0.8); put('abbey_lamp', 90, 19, 3.6, { v: 1 }); put('abbey_lamp', 49.6, 20.4, 1.4, { v: 2 }); put('abbey_lamp', 88.6, 58, 4, { v: 2 });

// ── Over the mere ──
put('abbey_halt', 64.4, -26.6, 0.1); put('abbey_lasthat', 40.4, -22.2, 0.6); put('candles', 63.6, -25.2, 0); put('abbey_lamp', 58.4, -17, 1); put('abbey_lamp', 40.4, -31.4, 2.2, { v: 1 });
// ── On the rock ──
for (const [x, z, a, v] of [[37, -56, 0.4, 0], [39.6, -58.4, 0.7, 1], [35.4, -59.4, 0.2, 2], [33, -62, 1.2, 0]] as const) put('abbey_lead', x, z, a, { v });
put('abbey_lamp', 18, -47.4, 0.5); put('abbey_lamp', 27.6, -64.6, 3.4, { v: 2 }); put('abbey_barrow', 14.6, -58.6, 0.1); put('abbey_barrow', 16.4, -60.6, 0.5, { v: 2 });
put('abbey_sewing', 0.4, -47.4, 0.06); put('abbey_sewing', -0.6, -55, 3.1); put('abbey_board', 3.6, -40.8, -0.55); put('abbey_ready', -4.6, -42.8, 0.2); put('abbey_ready', 6.9, -40.6, 0.1); put('abbey_lead', -6.6, -46.6, 1.5); put('abbey_barrow', 5.6, -44, 0.3, { v: 1 }); put('abbey_worklamp', 0.4, -47.4); put('abbey_sheets', -4.4, -47, 1.45, { v: 0 }); put('abbey_sheets', 8.2, -57, 1.2, { v: 1 }); put('abbey_sheets', 3.6, -56.4, 0.2, { v: 0 }); put('abbey_boots', -6.8, -54.6, 1.5); put('abbey_boots', -3.6, -57.2, 0.08, { v: 1 });
for (const [x, z] of ARCADE) put('arcade_pier', x, z, 0, { s: 0.8 });
put('tree_dead', -26, -55, 0.4); put('statue_broken', -19.8, -56.8, 0.4);
// The dorter: beds along both walls.
for (let k = 0; k < 41; k++) { const left = k % 2 === 0, z = -56 + Math.floor(k / 2) * 1.05, w = z < -48 ? [-56.4 + (z + 57.6) * 0.04, -46.3] : [-55.9 + (z + 48) * 0.12, -46.1 + (z + 48) * 0.12]; put('abbey_cot', Math.round((left ? w[0]! + 1.2 : w[1]! - 1.2) * 10) / 10, Math.round(z * 100) / 100, left ? Q : -Q, { v: k === 33 ? 2 : k % 2, soft: true }); }
put('table', -81.6, -62.6, 0.08); put('abbey_nailed', -76.2, -58.9, 0, { lift: 0.88, soft: true }); for (const [x, z, a, v] of [[-76, -59.4, 0.04, 0], [-68, -60.2, 0.03, 0], [-76.4, -53.6, 0.07, 1], [-68, -53, -0.1, 1], [-74.6, -46.4, 0.24, 2], [-67, -44.2, -0.3, 2], [-71.4, -38, 0.5, 2]] as const) put('abbey_longtable', x, z, a, { v }); put('abbey_pots', -95.6, -52.6, 1.5, { lift: 3.4, soft: true }); put('abbey_cauldron', -97, -61); put('table', -92.4, -64, 0.1); put('barrel', -99.4, -52.6); put('crate', -98.2, -51.8, 0.3); put('abbey_lavabo', -26.6, -42.9, 0.06); put('chandelier', -74, -53, 0, { lift: 6 }); put('hearth', -99, -58, Q);
for (const [x, z, a] of [[-104.4, -98, Q], [-104, -106, Q], [-79.4, -112, -Q], [-96, -115, 0.4], [-85.6, -106.6, 0.3], [-97.6, -103.6, -0.4], [-92, -94.6, 0.1]] as const) put('bookcase', x, z, a);
for (const [x, z, a, y] of [[-91, -92, 0.1, 6], [-90, -98, -0.16, 9.4], [-92, -104, 0.2, 7], [-91, -110, -0.08, 11], [-90, -95, 0.5, 13], [-92, -101, -0.5, 15.6], [-91, -107, 0.3, 14], [-88, -99, 1.4, 11.6], [-95, -105, 1.7, 8.4], [-91, -98, 0.7, 19], [-92, -106, -0.6, 18]] as const) put('abbey_pages', x, z, a, { soft: true, lift: y, s: 1.9 });
put('lectern', -91, -112); put('candle_stand', -88, -111.6); put('candle_stand', -94, -111.6); put('chandelier', -91, -102, 0, { lift: 8, s: 1.6 }); for (const [x, z] of [[-98, -97], [-84, -97.6], [-99.6, -110], [-84, -112.4]] as const) { put('desk', x, z, 0.2); put('candles', x + 0.4, z, 0, { lift: 1.2, v: 2 }); }
for (let i = 0; i < 7; i++) for (const z of [-81.2, -93.8]) put('abbey_pier', -45.8 + 7.3 * i, z); for (const [x, z] of [[2.6, -94.4], [2.6, -80.6], [42, -94.6], [42.4, -80]] as const) put('abbey_pier_great', x, z);
// Coffins, forty of them, on trestles along the walls; the choir between.
for (let k = 0; k < 40; k++) { const north = k % 2 === 0, i = Math.floor(k / 2), before = north && i < 3, x = before ? -22 + 1.75 * i : -37 + 1.78 * i, z = before ? -98.5 : north ? (x < -23.9 ? -97.8 : -101.1) : x < -23.9 ? -77.2 : -75.9; put('abbey_coffin', Math.round(x * 10) / 10, z, north ? 0 : Math.PI, { v: k % 3, soft: true }); } for (const x of [-42.1, -27.5, -12.9]) { put('stall', x, -93.7, 0); put('stall', x, -81.3, Math.PI); }
// What the masons left standing in the way: the church's buttresses in the walk of the cloister, the feet of its towers in nave and forecourt, two heaps of what was its roof.
for (const x of [-38.5, -31.2, -23.9, -16.6]) put('abbey_buttress', x, -66.95); for (const [x, z] of [[-41.05, -79.7], [-41.05, -96.5], [-50.3, -101.5], [-50.3, -98.1], [-50.3, -79.4]] as const) put('abbey_towerfoot', x, z); put('abbey_heap', 39.6, -106.6); put('abbey_heap', 6, -107);
put('font', -42.4, -88.4); put('abbey_plate', -8.4, -84.6); for (const [x, z, a] of [[-42.1, -93.7, 0], [-27.5, -93.7, 0], [-12.9, -93.7, 0], [-42.1, -81.3, Math.PI], [-27.5, -81.3, Math.PI], [-12.9, -81.3, Math.PI]] as const) put('abbey_stalllights', x, z, a, { v: x === -42.1 && a === 0 ? 1 : 0, soft: true }); put('lectern', -5.4, -88.6, -Q); put('chandelier', -14, -88, 0, { lift: 13, s: 1.9 }); put('chandelier', -32, -88, 0, { lift: 12, s: 1.8 }); for (const x of [-34.8, -20.2, -5.6]) { put('candle_stand', x, -94.6); put('candle_stand', x, -80.4); }
put('bell', BELL.x, BELL.z); put('bell_frame', BELL.x, BELL.z, 0.35); put('abbey_seat', 31.4, -80.2, -2.27); put('altar', 61, -95.4, -Q); put('candle_stand', 60, -98); put('candle_stand', 60.4, -92.6); put('stall', 52, -102.4, 0); put('stall', 52, -85.6, Math.PI);
put('sarcophagus', 82, -103, 0.4, { s: 0.8 }); put('plinth', 80, -98.6); put('candles', 78, -104.6, 0); put('candles', 83.6, -99.4, 0, { v: 1 });
put('abbey_ladder', -57, -64.9, 0, { tier: 'scaffold', soft: true }); put('lamp', -51, -66.4, Q, { lift: 2.6, tier: HIGH }); put('candle_stand', -36, -69.8, 0, { tier: HIGH }); put('candle_stand', -14, -70, 0, { tier: HIGH });

// ── Below ──
for (const [x, z, a] of [[-102.8, -8, Q], [-102.8, 4, Q], [-83.2, -8, -Q], [-83.2, 4, -Q]] as const) put('barrel_rack', x, z, a); for (const [x, z] of [[-97.8, -5.6], [-88.2, -5.6], [-97.8, 3], [-88.2, 3]] as const) put('low_pillar', x, z);
// Casks to the vault, on all four sides, with a gap for each door and one for the Great Tun.
for (const [x, z, a] of [[-102.4, -15.4, 0], [-98.8, -15.4, 0], [-89.2, -15.4, 0], [-84.8, -15.4, 0], [-103.3, 11.4, Math.PI], [-99.4, 11.4, Math.PI], [-95.8, 11.4, Math.PI], [-86.2, 11.4, Math.PI], [-82.4, 11.4, Math.PI], ...[-12, -7.6, -3.2, 1.2, 5.6, 9.2].map((z) => [-105.4, z, Q] as const), ...[-12.2, -8, 4.1, 8.4].map((z) => [-80.6, z, -Q] as const)] as const) put('abbey_stack', x, z, a, { v: Math.abs(Math.round(x + z)) % 3 });
put('abbey_tun_front', -82.2, -2); put('abbey_tun_back', -78.4, -2.2); for (const [x, z, a] of [[-107.4, -20, 0.5], [-84.4, -20.6, -0.6], [-78.4, 13.6, 2.4], [-104.6, 15, 2.8]] as const) put('barrel_rack', x, z, a); put('barrel', -92.6, 15.6); put('barrel', -97.6, -21.4, 1);
// The Quiet Rows. Beds hewn from the floor, heads to the rock and heads to the lake, a broad walk between them; what holds the rock up stands on
// the side of the water, and in each of these stones somebody keeps three candles. Where the lights end the beds are empty.
const beside = (line: readonly (readonly [number, number])[], side: 1 | -1, inset: number, gap: number, put1: (x: number, z: number, yaw: number, k: number) => void): void => {
  let k = 0, rest = gap;
  for (let i = 0; i + 1 < line.length; i++) { const [ax, az] = line[i]!, [bx, bz] = line[i + 1]!, l = Math.hypot(bx - ax, bz - az), nx = (-(bz - az) / l) * side, nz = ((bx - ax) / l) * side; for (; rest < l - 0.8; rest += gap) put1(ax + ((bx - ax) * rest) / l + nx * inset, az + ((bz - az) * rest) / l + nz * inset, Math.atan2(nx, nz), k++); rest = Math.max(1.4, rest - l); }
};
const round1 = (n: number): number => Math.round(n * 100) / 100, bed = (x: number, z: number, yaw: number, v: number): void => put('abbey_bed', round1(x), round1(z), round1(yaw), { v });
beside([[-46.6, -138], [-48, -148], [-56, -162], [-51, -177], [-46, -197], [-28, -209], [-6, -210], [24, -214], [36, -210]], 1, 2, 2.35, (x, z, a, k) => { if (k % 11 !== 6) bed(x, z, a, k % 13 === 9 ? 3 : k % 5 === 2 || k % 5 === 4 ? 1 : 0); });
beside([[-26, -145], [-33, -150], [-31, -167], [-37, -183], [-22, -193], [-4, -196], [18, -194], [34, -190.6]], -1, 2.1, 2.7, (x, z, a, k) => { if (k % 5 === 1) put('abbey_pillar', round1(x), round1(z), round1(a), { v: k % 3 }); else bed(x, z, a, k % 5 === 3 || k % 5 === 0 ? 1 : 0); });
beside([[-16, -131.6], [2, -133], [23, -139], [40, -147], [50, -153.9]], -1, 2, 2.5, (x, z, a, k) => { if (k % 9 !== 5) bed(x, z, a, k % 6 === 1 ? 3 : 2); });
beside([[-20, -141.4], [0, -144], [20, -149], [34, -157], [42, -160.8]], 1, 2.1, 2.9, (x, z, a, k) => { if (k % 6 === 3) put('abbey_pillar', round1(x), round1(z), round1(a), { v: k % 3 }); else if (k % 6 !== 4) bed(x, z, a, k % 7 === 2 ? 3 : 2); });
put('abbey_bed', -26.4, -133, 0, { v: 0 });
put('abbey_orla', 50, -178, -Q, { lift: 0.4, soft: true }); for (const [x, z, v] of [[48.4, -176.4, 0], [51.4, -179.8, 1], [47, -180.4, 2], [52.6, -175.4, 3], [44.4, -177.4, 4], [55, -178.4, 0], [30, -172, 1], [12, -166, 2], [18, -178, 3], [-6, -168, 4], [0, -180, 0], [-20, -160, 1], [36, -166, 3]] as const) put('abbey_hands', x, z, x, { v, s: x > 40 ? 1.15 : 0.7 });
for (const [x, z, a] of [[50, -140, 0.2], [56, -141.6, 0.1], [62, -142.4, 0], [68, -141.6, -0.1], [74, -138, -0.5], [75.4, -131, -1.2], [52, -127.6, 0.1], [58.6, -129.6, 0], [65, -129.4, 0], [70, -127.6, -0.2]] as const) put('sarcophagus', x, z, a);
put('abbey_twelfth', 62, -135.6, 0.06); for (const [x, z, a, v] of [[39.3, -114.1, -1.86, 0], [30, -104.8, 1.23, 1], [33.7, -115.9, 1.28, 2]] as const) put('abbey_tally', x, z, a, { lift: 0.2, v, tier: 'under', soft: true }); put('ray', 62, -135.6, 0, { s: 1.6 }); for (const [x, z] of [[47.6, -138], [75.4, -128], [59.4, -126.8]] as const) put('brazier', x, z);
void FALL; void BED_Y;

export const PROPS: readonly PropDef[] = out;
