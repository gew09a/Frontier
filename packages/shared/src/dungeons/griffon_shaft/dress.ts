import type { PropDef } from '../types.ts';
import { CAGE, NEST, PROPS_AT, VENTS } from './layout.ts';

/** What stands about in Number Nine. Below, everything has its place and is in it; the higher one gets, the older it is, and the less anybody has put it there. */
const out: PropDef[] = [];
const put = (kind: string, x: number, z: number, yaw = 0, more: Partial<PropDef> = {}): void => { out.push({ kind, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, ...(yaw ? { yaw } : {}), ...more }); };
const pair = (kind: string, dx: number, z: number, about = 0, yaw = 0, more: Partial<PropDef> = {}): void => { put(kind, about - dx, z, yaw, more); put(kind, about + dx, z, -yaw, more); };
const Q = Math.PI / 2;
/** Timber every so many metres, as wide as the way is. */
const sets = (x: number, z0: number, z1: number, wide: number, every: number, along: 'z' | 'x' = 'z'): void => { for (let z = z0; z <= z1 + 0.01; z += every) put('pit_set', along === 'z' ? x : z, along === 'z' ? z : x, along === 'z' ? 0 : Q, { s: wide / 6.6 }); };
/** What holds the roof up, sound or cracked. */
let nth = 0;
const props = (dx: number, z: number, about = 0): void => { pair('pit_prop', dx, z, about, 0, { v: (nth++ * 2) % 5 === 4 ? 1 : 0 }); };
const track = (x: number, z0: number, z1: number): void => { for (let z = z0; z <= z1 + 0.01; z += 4) put('rails', x, z); };

// ── The adit: daylight behind one, and the first lamps ──
sets(0, 66, 74, 6.6, 4); sets(0, 55, 62, 5.4, 3.5); track(0.7, 54, 74); put('ivy', -3.34, 75, Q); put('ray', 0, 74, 0, { s: 1.4 }); pair('pit_lamp', 3.3, 68, 0, Q, { lift: 2.1 }); pair('pit_lamp', 2.7, 58.4, 0, Q, { lift: 2.1 }); put('spoil_heap', -2.2, 71.4, 0.4, { s: 0.7 }); put('moss', -2.4, 66, 0.4, { s: 0.7 });

// ── The lamp room: twenty hooks down, nineteen up ──
put('tally_hooks', -10.94, 44, Q, { lift: 1.5, s: 1.4 }); put('tally_hooks', -10.94, 49.4, Q, { lift: 1.6, v: 1 }); for (const z of [39, 43.4, 47.8]) put('lamp_shelf', 10.5, z, -Q); put('desk', -7.6, 38.4, 0.4); put('bench', -4.4, 50.8, Math.PI); put('bench', 6.6, 37, 0); props(6, 48.4); props(6, 40);
put('tool_rack', -6.6, 36.06, 0, { lift: 1.1 }); put('tool_rack', 7.6, 51.94, Math.PI, { lift: 1.1, v: 1 }); track(0.7, 38, 50); put('mine_tub', 8, 50.4, Q, { v: 1 }); for (const [x, z, a] of [[-10.94, 40, Q], [10.94, 51, -Q], [-4, 51.94, Math.PI], [4.8, 36.06, 0]] as const) put('pit_lamp', x, z, a, { lift: 2.4 }); put('crate', -9.6, 37.4, 0.3); put('barrel', -9.9, 51, 0);

// ── The Main Road: a pipe along one side, and it knocks ──
sets(0, 14, 34, 7, 4); track(0.7, 14, 34); for (const z of [15, 19, 23, 29.6, 33.6]) put('pit_pipe', -3.52, z, Q, { lift: 2.3 }); for (const [z, s] of [[17, 1], [24.6, -1], [31, 1]] as const) put('pit_lamp', s * 3.5, z, -s * Q, { lift: 2.1 }); put('spoil_heap', 2.6, 15.4, 0.8, { s: 0.6 }); put('puddle', -1.8, 20, 0.3); put('puddle', -1.4, 32.2, 1.1);

// ── The Timber Yard: the good ones, and gaps where good ones have been ──
for (const [x, z, a, v] of [[13, 32.4, 0, 0], [18.4, 32.6, 0, 1], [22.6, 16.6, 0, 0], [12.4, 16.8, 0.05, 1], [27.6, 18.6, Q, 0]] as const) put('prop_stack', x, z, a, { v }); props(5.2, 19.6, 19.4); props(5.2, 29.4, 19.4); put('tool_rack', 9.06, 30.6, Q, { lift: 1.1 }); put('winch', 11.4, 28, Q); put('table', 25.4, 29, Q); put('crate', 28, 27.8, 0.4);
for (const [x, z, a] of [[15.8, 15.06, 0], [24.6, 15.06, 0], [16, 33.94, Math.PI], [28.94, 30, -Q], [6.4, 20.06, 0]] as const) put('pit_lamp', x, z, a, { lift: 2.3 }); sets(23, 5.4, 5.4, 6.4, 4, 'x'); put('chalk_marks', 20, 33.94, Math.PI, { lift: 1.9 });

// ── The Crosscut: two bunks, one name ──
sets(24, 31, 31, 6, 4, 'x'); put('bunk', 54.6, 33.2, -2.4); put('bunk', 38.4, 33.8, Math.PI); put('crate', 36.4, 15.2, 0.7); put('barrel', 53.8, 14.6); put('barrel', 54.8, 15.6); put('barrel', 53.2, 15.8, 0.3); put('barrel', 35.4, 32.4); put('prop_stack', 45, 14.2, 0, { v: 1 }); put('prop_stack', 46, 33.9, 0); put('crib_kettle', 41.8, 33.6); props(5.6, 24, 45.4); put('spoil_heap', 55.4, 24, 0, { s: 0.8, v: 1 });
for (const [x, z, a] of [[41, 13.06, 0], [50.6, 13.06, 0], [42, 34.94, Math.PI], [51.4, 34.94, Math.PI], [33.06, 29, Q]] as const) put('pit_lamp', x, z, a, { lift: 2.4 }); put('chalk_marks', 56.94, 27.4, -Q, { lift: 1.9, v: 1 });

// ── Behind the door: where the water came in, and where he stood ──
put('pit_lamp', -11.6, 28.2, 2.9, { lift: 2 }); put('candles', -11.4, 21.6, 0, { v: 2 }); put('candles', -13.4, 21.8, 0, { v: 1 }); put('puddle', -10, 24, 0.4, { s: 1.4 }); put('puddle', -12.8, 26.4, 1.2); put('rubble', -12, 27, 0.3); put('tally_hooks', -13.6, 21.4, 1.0, { lift: 1.3, s: 0.6, v: 1 });

// ── The Bank: boards over the sump, two roads of rails, and the great cage ──
for (const z of [-5.6, 3.4]) for (let x = -16; x <= 16; x += 4) put('rails', x, z, Q); props(9.4, -1); props(9.4, 8.4); put('winch', 12.8, -8.2, 0, { s: 1.35 }); put('pump', -13.6, -8, 0, { s: 1.3 }); for (const x of [-16.4, -12.4]) put('pit_pipe', x, -9.92, 0, { lift: 2.6 }); put('mine_tub', -15.8, 10.4, 0, { v: 0 }); put('mine_tub', -13.4, 10.6, 0.1, { v: 1 }); put('mine_tub', 15.6, 10.2, 0, { v: 0 }); put('spoil_heap', 16.4, 7.4, 0.4); put('spoil_heap', -16.4, 6.8, 1.4, { v: 1 });
put('tool_rack', 8, 11.94, Math.PI, { lift: 1.1 }); put('tally_hooks', -8, 11.94, Math.PI, { lift: 1.5, v: 1 }); for (const [x, z, a] of [[-17.94, 0, Q], [17.94, 0, -Q], [-17.94, -7.4, Q], [17.94, 6, -Q], [-5.6, -9.94, 0], [5.4, -9.94, 0], [-4.6, 11.94, Math.PI], [5.2, 11.94, Math.PI]] as const) put('pit_lamp', x, z, a, { lift: 2.9, s: 1.2 }); put('beam', 0, -1, 0, { lift: 8.4 }); put('chains', -6, 5, 0, { lift: 8.6 }); put('chains', 7, -4, 1, { lift: 8.6 });
// The shaft itself: guides up both sides, a lamp every few metres, and the wheel that turns with nobody at it.
const midX = (CAGE[0]![0] + CAGE[1]![0]) / 2, midZ = (CAGE[0]![1] + CAGE[2]![1]) / 2;
put('sheave', midX, midZ, 0, { lift: 17.6 }); for (const y of [4.4, 9, 14.4]) pair('pit_lamp', 4.44, midZ + (y > 8 ? 2 : -2), midX, Q, { lift: y, s: 1.2 });

// ── The upper landing and the crib room: where they ate ──
put('pit_lamp', -5.8, -19.06, Math.PI, { lift: 2.4 }); put('pit_lamp', 8.94, -25, -Q, { lift: 2.4 }); put('pit_lamp', 0, -28.94, 0, { lift: 2.4 }); track(-5.6, -26, -26); put('mine_tub', 7.2, -27.4, 0.3, { v: 0 }); put('mine_tub', 4.6, -27.6, 0, { v: 1 }); put('tally_hooks', 3.4, -28.94, 0, { lift: 1.5, v: 1 }); put('spoil_heap', -7.4, -27.6, 0.5, { s: 0.8 }); props(6, -22);
put('table', -21, -31, 0); put('bench', -21, -29.6, Math.PI); put('bench', -21, -32.4, 0); put('table', -13.4, -31, 0); put('bench', -13.4, -29.6, Math.PI); put('crib_kettle', -23.4, -19.6); put('shelf_low', -30.4, -33.4); put('tool_rack', -26, -33.94, 0, { lift: 1.1 }); props(5.4, -22, -21); props(5.4, -29.2, -21); put('spoil_heap', -31.4, -20, 0.2); put('spoil_heap', -31, -31, 1.8, { v: 1, s: 0.8 }); put('spoil_heap', -10.6, -19.8, 1, { s: 0.8 });
for (const [x, z, a] of [[-16, -33.94, 0], [-28, -33.94, 0], [-18.4, -18.06, Math.PI], [-32.94, -26, Q], [-12, -18.06, Math.PI]] as const) put('pit_lamp', x, z, a, { lift: 2.5 });

// ── The tub road ──
sets(-27, -15, 7, 6.6, 4.4); track(-26.4, -14, 6); put('mine_tub', -28.6, -12.4, 0.1, { v: 0 }); put('mine_tub', -28.6, 3.4, 0.2, { v: 0 }); for (const [z, s] of [[-10, 1], [-1.4, -1], [6, 1]] as const) put('pit_lamp', -27 + s * 2.94, z, -s * Q, { lift: 2.1 }); put('spoil_heap', -25, -7.4, 0.4, { s: 0.6 });

// ── The great stope: four props as thick as a man, and what they hold up ──
for (const [x, z] of Object.values(PROPS_AT)) put('pit_prop', x, z, 0, { s: 2.1, v: 1 }); for (const [x, z, s, v] of [[-51, 12.4, 1.4, 0], [-51.4, 35.6, 1.7, 1], [-23, 35.8, 1.6, 0], [-22.8, 12.6, 1.1, 1], [-37, 36.6, 1.3, 0], [-51.8, 24, 1.1, 1], [-22.4, 23.8, 1.1, 0]] as const) put('spoil_heap', x, z, x * z, { s, v }); put('rubble_big', -33, 11.8, 0.4); put('mine_tub', -40.6, 36.6, 1.2, { v: 0 }); put('mine_tub', -33.4, 36.8, -0.3, { v: 0 }); put('mine_tub', -30.6, 37, 1.7, { v: 1 });
for (const [x, z] of Object.values(PROPS_AT)) { const s = x < -37 ? 1 : -1; put('pit_lamp', x + s * 0.62, z, s * Q, { lift: 3.2, s: 1.3 }); }
put('beam', -37, 24, 0.3, { lift: 8 }); put('beam', -37, 17, Q, { lift: 8.6 }); for (const [x, z, a] of [[-40, 10.06, 0], [-52.94, 18, Q], [-52.94, 30, Q], [-21.06, 18, -Q], [-21.06, 30, -Q], [-44, 37.94, Math.PI], [-29, 37.94, Math.PI]] as const) put('pit_lamp', x, z, a, { lift: 3.4, s: 1.4 }); put('chalk_marks', -34, 10.06, 0, { lift: 2 });

// ── The manway, and the Old Men's Road: narrower tools, older hands ──
for (const z of [6, -1, -8]) put('pit_set', -47, z, 0, { s: 0.9, v: 1 }); put('chalk_marks', -49.94, 3, Q, { lift: 1.7 }); put('chalk_marks', -44.06, -9.6, -Q, { lift: 1.7, v: 1 }); put('torch', -44.06, 4, -Q, { lift: 2.1, s: 0.8 }); put('ray', -47, -12, 0.3, { s: 1.2 }); put('feathers', -46, -6, 0.4); put('feathers', -48.4, 1.6, 1.4);
put('vent_mouth', VENTS[0]!.x, VENTS[0]!.z, 0, { s: 0.7 }); put('ray', VENTS[0]!.x, VENTS[0]!.z, 0.4, { s: 1.2 }); put('ray', -43.4, -20, 0.8, { s: 1.3 }); put('chalk_marks', -48, -14.06, Math.PI, { lift: 1.9, v: 1 }); put('chalk_marks', -40.06, -20, -Q, { lift: 1.9 }); put('rubble', -41.6, -15.6, 0.4); put('bones', -55.6, -16, 0.6); put('feathers', -44, -23, 1); put('feathers', -52, -17, 2.2, { v: 1 }); put('spoil_heap', -57.6, -16, 0.4, { s: 0.7, v: 1 }); put('torch', -52.4, -14.06, Math.PI, { lift: 2.2, s: 0.8 }); put('pit_prop', -45, -17.4, 0, { v: 2 });

// ── The first Number Nine: somebody has hung a cage in it, long ago, for something small ──
put('great_cage', -51, -45, 0.3, { lift: 9.4, s: 1.2 }); for (const [x, z, a] of [[-60.6, -56, 0.8], [-41.4, -56, -0.8], [-60.6, -34, 2.4], [-41.4, -34, -2.4]] as const) put('roost', x, z, a); put('tarp_roll', -58, -45, Q, { lift: 7.4 }); put('tarp_roll', -44, -45, Q, { lift: 7.4 });
for (const [x, z, s, v] of [[-64, -36, 1, 0], [-38, -37, 0.9, 1], [-64, -55, 1.1, 1], [-38.6, -59.4 + 1.6, 0.9, 0]] as const) put('spoil_heap', x, z, x, { s, v }); for (const [x, z, v] of [[-54, -40, 1], [-46, -50, 1], [-58.6, -49, 1], [-43, -40.6, 1], [-51, -55.6, 1], [-62, -41.4, 1]] as const) put('feathers', x, z, x * 0.7, { v, s: 1.3 }); put('ray', -56, -50, 0.4, { s: 2 }); put('ray', -45, -39, 1.2, { s: 1.8 }); put('ray', -48, -56, 2.2, { s: 1.4 });
for (const [x, z, a, v] of [[-56, -60.94, 0, 0], [-46, -60.94, 0, 1], [-65.94, -49, Q, 1], [-36.06, -41, -Q, 0]] as const) put('chalk_marks', x, z, a, { lift: 2, v, s: 1.2 }); put('rubble', -63, -58 + 0.6, 0.5); put('bones', -40, -34.6, 0.4);

// ── The chimney ──
put('feathers', -28, -54, 0.3); put('feathers', -18, -56, 1.3); put('snow_drift', -15, -53.4, 0.2, { s: 0.7 }); put('snow_drift', -13, -56.6, 1.1, { s: 0.9 }); put('ray', -16, -55, 0, { s: 1.6 }); put('bones', -24, -53, 0.8); put('chalk_marks', -30, -56.84, 0, { lift: 1.8 });

// ── The rookery: no roof any more ──
for (const v of VENTS.slice(1)) put('vent_mouth', v.x, v.z, v.x, { s: v.r / 2.5 });
for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.262, r = NEST.r * 0.93, x = NEST.x + Math.sin(a) * r, z = NEST.z + Math.cos(a) * r; if (Math.abs(z - NEST.z) < 6 && Math.abs(x - NEST.x) > 12) continue; put('crag', x, z, a + Math.PI, { v: i % 3, s: 0.8 + (i % 4) * 0.12 }); if (i % 2) put('snow_drift', NEST.x + Math.sin(a + 0.2) * r * 0.9, NEST.z + Math.cos(a + 0.2) * r * 0.9, a, { s: 1.2 }); }
for (const [x, z, v] of [[-6, -62.6, 0], [-3.4, -65.6, 1], [18.6, -66.6, 0], [21.6, -63.6, 2], [6, -39.4, 1], [10.6, -39.6, 0], [22.6, -47.4, 1], [-6.4, -46.4, 2]] as const) put('helmet_nest', x, z, x + z, { v }); for (const [x, z, a] of [[0, -57, 0.4], [13, -60, 1.4], [15, -46, 2.4], [2, -46, 3.4]] as const) put('feathers', x, z, a); put('wind_pole', 23.6, -58 - 2.6, 0.4); put('wind_pole', -7.6, -50 + 1, 1.4); put('bones', 12, -68, 0.4); put('bones', -8, -57 - 2, 1.8);
put('cave_mouth', -10.5, NEST.z, Q);
// ── The brow: nine helmets in a ring, and a basket ──
for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; put('helmet_nest', 31 + Math.sin(a) * 2.3, -56.6 + Math.cos(a) * 1.9, a, { v: i === 4 ? 3 : i % 3, s: 0.8 }); } put('snow_drift', 34.4, -58.4, 0.6); put('snow_drift', 29, -51.6, 1.6, { s: 0.8 }); put('wind_pole', 35, -51.6, 0.8); put('crag', 35.2, -58.9 + 0.4, 0.4, { s: 0.6 });

export const PROPS: readonly PropDef[] = out;
