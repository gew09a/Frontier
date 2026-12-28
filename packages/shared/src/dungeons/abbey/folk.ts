import type { FolkDef, Pt } from '../types.ts';

/**
 * Those in the valley who take no notice of anybody and of whom nobody has anything to fear. They are most of its people. What they do follows the
 * bell: 90 seconds from stroke to stroke, twelve of them after it are `go` (script.ts), and 41 seconds after a party has come in it strikes for the first time.
 */
const ROUND_S = 90, FIRST_GO_S = 41;
const out: FolkDef[] = [];
const long = (l: readonly Pt[]): number => l.slice(1).reduce((s, [x, z], i) => s + Math.hypot(x - l[i]![0], z - l[i]![1]), 0);
/** The piece of a line from so many metres to so many, moved over to one side. */
function piece(l: readonly Pt[], from: number, to: number, side: number): Pt[] {
  const got: Pt[] = []; let s = 0;
  const put = (i: number, t: number): void => { const [ax, az] = l[i]!, [bx, bz] = l[i + 1]!, n = Math.hypot(bx - ax, bz - az), x = ax + (bx - ax) * t - ((bz - az) / n) * side, z = az + (bz - az) * t + ((bx - ax) / n) * side; got.push([Math.round(x * 100) / 100, Math.round(z * 100) / 100]); };
  for (let i = 0; i + 1 < l.length; i++) { const n = Math.hypot(l[i + 1]![0] - l[i]![0], l[i + 1]![1] - l[i]![1]), a = Math.max(0, (from - s) / n), b = Math.min(1, (to - s) / n); if (b > a) { if (!got.length) put(i, a); if (b === 1 && s + n < to) { put(i, 1); } else put(i, b); } s += n; }
  return got;
}

// ── The causeway: two by two with lamps, and between them the barrows. They set off when the bell has struck, and at the next stroke they come back empty-handed. ──
const WAY: readonly Pt[] = [[80.4, 3], [79, -4], [75.4, -12.6], [72, -17.6], [64, -21.4], [54, -20], [44, -23], [37, -30.6], [32.6, -37], [28, -44], [22.4, -51.6], [19.4, -58]];
const PACE = 2, PAIRS = 7, GAP = 2.7, walked = long(WAY) - PAIRS * GAP, T = walked / PACE, WAIT = ROUND_S - T;
/** Who walks where, pair by pair, left and right: what he has in his hands, how tall he is, what is left of his colour. Beside the last but one nobody walks, and he keeps to his side. */
type Bearer = readonly [with_: 'lamp' | 'barrow' | 'bundle' | 'basket' | 'candle' | null, size: number, wash: number];
const WASH: readonly (readonly [string, number])[] = [['#6f6a58', 0.35], ['#4d5c66', 0.4], ['#6b4f45', 0.35], ['#59624c', 0.3], ['#77705f', 0.45]];
const TRAIN: readonly (readonly [Bearer, Bearer | null])[] = [
  [['lamp', 1.04, 0], ['lamp', 0.96, 1]], [['barrow', 1, 2], ['candle', 0.88, 4]], [[null, 0.72, 1], ['lamp', 1.08, 3]], [['bundle', 1, 4], ['barrow', 1.02, 0]],
  [['lamp', 0.92, 2], ['basket', 0.98, 1]], [['candle', 1.02, 3], null], [['bundle', 0.78, 0], ['lamp', 1.06, 2]],
];
const CARRIED = { lamp: { kind: 'abbey_polelamp', ahead: 0.36, side: 0.24, light: 2.16 }, barrow: { kind: 'abbey_barrow', ahead: 1.25, v: 0 }, bundle: { kind: 'abbey_bundle', ahead: 0.34, up: 0.78 }, basket: { kind: 'abbey_basket', ahead: 0.4 }, candle: { kind: 'abbey_handcandle', ahead: 0.36, side: 0.16, light: 1.3 } } as const;
for (const [i, pair] of TRAIN.entries()) for (const [k, who] of pair.entries()) {
  if (!who) continue; const [holds, size, wash] = who, s0 = (PAIRS - 1 - i) * GAP, line = piece(WAY, s0, s0 + walked, k ? 0.95 : -0.95);
  out.push({ id: `bearer_${i}_${k ? 'r' : 'l'}`, look: (i + k) % 2 ? 'drowned_novice' : 'drowned_brother', room: 'causeway', x: line[0]![0], z: line[0]![1], doing: 'sway', size, tint: WASH[wash]!,
    // `at` is metres, and metres are time: they have waited so long already when somebody comes in.
    round: { line, pace: PACE, at: (WAIT - FIRST_GO_S) * PACE, stops: [{ at: 0, ms: Math.round(WAIT * 1000) }, { at: line.length - 1, ms: Math.round(WAIT * 1000) }] }, ...(holds ? { with: CARRIED[holds] } : {}) });
}

// ── The Vines: along the rows, picking what is not there; seen in profile from First Sight. ──
for (const [i, [x, z, x2, z2]] of ([[14, 124.6, -6, 127.6], [-30, 124.6, -50, 127.4], [-70, 121.6, -88, 117.6], [14, 112.4, 4, 111.8], [6, 96.4, -10, 98.6], [-16, 90, -34, 91.4], [-86, 94, -96, 92.4], [-8, 78.4, -26, 79.6], [-36, 79.4, -46, 80.6]] as const).entries())
  out.push({ id: `picker_${i}`, look: i % 3 ? 'drowned_novice' : 'drowned_brother', room: 'vines', size: [1, 0.76, 1.04, 0.92, 1, 0.8, 1, 0.96, 0.88][i]!, tint: WASH[i % 5]!, x, z, doing: 'weave', round: { line: [[x, z], [(x + x2) / 2, (z + z2) / 2], [x2, z2]], pace: 0.8, at: i * 11, stops: [0, 1, 2].map((at) => ({ at, ms: 9000 + 1700 * ((i + at) % 4), doing: 'weave' as const })) }, with: { kind: 'abbey_basket', ahead: 0.42, side: -0.3 } });

// ── Penny Street. They go from booth to booth and look at what is not there; the queue at the baker's is longer than it was. ──
const BOOTHS: readonly Pt[] = [[-19.4, 33.6], [-13.8, 31.6], [-7, 30.4], [-1.6, 29.8], [0.8, 35.8], [-4.2, 40.6], [-12.4, 42], [-17.6, 41]];
for (const [i, [a, b, c]] of ([[0, 3, 6], [2, 5, 1], [4, 7, 2], [6, 1, 4], [3, 0, 5], [7, 4, 0]] as const).entries())
  out.push({ id: `buyer_${i}`, look: ['drowned_novice', 'drowned_brother', 'drowned_cantor'][i % 3]!, room: 'market', size: [1, 0.74, 1.05, 0.95, 1, 0.8][i]!, tint: WASH[i % 5]!, x: BOOTHS[a]![0], z: BOOTHS[a]![1], doing: 'talk', round: { line: [BOOTHS[a]!, BOOTHS[b]!, BOOTHS[c]!], ring: true, pace: 1, at: i * 17, stops: [0, 1, 2].map((at) => ({ at, ms: 8000 + 1300 * ((i * 2 + at) % 5), doing: i % 2 ? 'talk' as const : 'sway' as const })) } });
for (const [i, [x, z]] of ([[-51.8, 47.4], [-51.9, 48.8], [-52.6, 50.2]] as const).entries()) out.push({ id: `bread_${i}`, look: 'drowned_novice', room: 'town', size: [0.7, 1, 0.9][i]!, tint: WASH[(i * 2) % 5]!, x, z, yaw: Math.PI + 0.1 * i, doing: 'sway' });
for (const [i, [x, z, x2, z2]] of ([[-68, 43.4, -40, 41.6], [16, 34, 40, 35.4], [-22, 60.6, 8, 61.6], [30, 62, 40.6, 46]] as const).entries())
  out.push({ id: `stroller_${i}`, look: i % 2 ? 'drowned_brother' : 'drowned_novice', room: 'town', tint: WASH[(i + 1) % 5]!, x, z, round: { line: [[x, z], [x2, z2]], pace: 0.9, at: i * 9, stops: [{ at: 0, ms: 6000, doing: 'watch' }, { at: 1, ms: 6000, doing: 'watch' }] }, with: { kind: 'abbey_polelamp', ahead: 0.36, side: 0.24, light: 2.16 } });

// ── The Quiet Rows: three who kneel by the water and have forgotten what for. ──
for (const [i, [x, z, yaw]] of ([[-27.6, -188.4, 0.7], [2, -198.2, 0.2], [29, -194.2, 0.5]] as const).entries()) out.push({ id: `mourner_${i}`, look: 'drowned_novice', room: 'rows', x, z, yaw, doing: 'sit' });

// Lights that nobody carries: along the dark row, from the hour somebody has seen to Hanna Tye.
[[-16, -132.6], [-8, -133.2], [0, -133.8], [7, -135.6], [14, -137.6], [21, -139.6], [27, -142.6], [33, -145.6], [39, -148.6], [44, -151.6], [-14, -143], [-2, -144.6], [10, -147], [22, -151], [32, -156.4], [40, -160.4]].forEach(([x, z], i) => out.push({ id: `flame_${i}`, look: 'none', room: 'empty_rows', x: x!, z: z!, waits: 'use:hanna', with: { kind: 'abbey_handcandle', up: -0.5, light: 0.85 } }));

// ── When all of them are there: a row on its way up from the bell, two by two, and one who has the place beside him free. ──
const ROW: readonly Pt[] = [[31.4, -99.8], [35.2, -110.6], [38.2, -120], [43, -126]], LATE = 34_000;
for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { if (i === 0 && s === 1) continue; const s0 = i * 1.9, line = piece(ROW, s0, Math.min(long(ROW) - 0.2, s0 + 15.5), s * 0.85); out.push({ id: `row_${i}_${s}`, look: (i + s) % 2 ? 'drowned_brother' : 'drowned_novice', room: 'undercroft', tier: 'under', x: line[0]![0], z: line[0]![1], yaw: 2.82, doing: 'watch', size: [1, 0.96, 1.05, 0.9, 1.02, 0.98][i]!, tint: WASH[(i + (s > 0 ? 2 : 0)) % 5]!, waits: 'use:bell_again', clock: 'after', round: { line, pace: 1, stops: [{ at: 0, ms: LATE }] } }); }
// He gets up, goes past everybody, and takes it.
const HIS: readonly Pt[] = [[26, -80.6], [26.4, -87], [28.6, -94], ...piece(ROW, 0, 15.5, 0.85)];
out.push({ id: 'the_last', look: 'drowned_monk_at_rest', room: 'undercroft', tier: 'under', x: 26, z: -80.6, yaw: 2.82, doing: 'watch', size: 1.5, tint: ['#8a9a78', 0.15], waits: 'use:bell_again', clock: 'after', round: { line: HIS, pace: 1, stops: [{ at: 0, ms: 4000 }, { at: 3, ms: Math.max(1000, LATE - 4000 - Math.round(long(HIS.slice(0, 4)) * 1000)), doing: 'watch' }] } });
// Outside of all of it, where one sees all of it: somebody in dry clothes.
out.push({ id: 'novice', look: 'folk_monk', room: 'sight', x: 54.4, z: 88.6, yaw: Math.PI * 0.86, doing: 'watch', waits: 'use:bell_again' });

export const FOLK: readonly FolkDef[] = out;
