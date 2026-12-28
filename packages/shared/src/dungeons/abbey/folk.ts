import type { FolkDef, Pt } from '../types.ts';

/**
 * Those in the valley who take no notice of anybody and of whom nobody has anything to fear. They are most of its people. They are only drawn.
 */
const N = Math.PI;
const out: FolkDef[] = [];
const long = (l: readonly Pt[]): number => l.slice(1).reduce((s, [x, z], i) => s + Math.hypot(x - l[i]![0], z - l[i]![1]), 0);
/** The piece of a line from so many metres to so many, moved over to one side. */
function piece(l: readonly Pt[], from: number, to: number, side: number): Pt[] {
  const got: Pt[] = []; let s = 0;
  const put = (i: number, t: number): void => { const [ax, az] = l[i]!, [bx, bz] = l[i + 1]!, n = Math.hypot(bx - ax, bz - az), x = ax + (bx - ax) * t - ((bz - az) / n) * side, z = az + (bz - az) * t + ((bx - ax) / n) * side; got.push([Math.round(x * 100) / 100, Math.round(z * 100) / 100]); };
  for (let i = 0; i + 1 < l.length; i++) { const n = Math.hypot(l[i + 1]![0] - l[i]![0], l[i + 1]![1] - l[i]![1]), a = Math.max(0, (from - s) / n), b = Math.min(1, (to - s) / n); if (b > a) { if (!got.length) put(i, a); if (b === 1 && s + n < to) { put(i, 1); } else put(i, b); } s += n; }
  return got;
}

// ── Pilgrims. They came to see the saint, and have been on their way for two years. Nobody has told them that they are drowned, and they harm nobody. One knows them by their hats,
// by the lamp each of them carries and by how pale they are; and never do they stand where anybody stands who has to be fought (server/test/abbeyFolk.test.ts). ──
type Who = 'pilgrim' | 'pilgrim_wife' | 'pilgrim_porter';
const SAYS = ['“Is it far? They said it was not far.”', '“Fourteen steps. I am nearly sure that it was fourteen.”', '“She walks on the water, they say. I should like to see that.”', '“Mind your hat.”', '“We shall be there by evening.”', '“It has been evening for some time.”', '“Somebody is ringing. That will be for us.”', '“I have brought her a candle. It is only a small one.”', '“You are the first who has been going the other way.”', '“Do not mind the others. They work here.”'] as const;
const way = (id: string, look: Who, room: string, x: number, z: number, yaw: number, doing: FolkDef['doing'], more: Partial<FolkDef> = {}): void => { const n = out.length; out.push({ id: `pilgrim_${id}`, look, room, x, z, yaw, doing, size: 0.94 + 0.03 * (n % 4), lamp: doing === 'sit' ? 0.75 : 1.75, says: [0, 3, 5].map((k) => SAYS[(n + k) % SAYS.length]!), ...more }); };
// At First Sight, where one takes off one's hat: the first one meets, and he does nothing.
way('sight_1', 'pilgrim', 'sight', 62, 88.6, N * 1.12, 'watch'); way('sight_2', 'pilgrim_wife', 'sight', 63.6, 89.4, N * 1.1, 'sway'); way('sight_3', 'pilgrim_porter', 'sight', 68.4, 98, 2.2, 'sit');
way('walk', 'pilgrim', 'hatwalk', 51, 107, N, 'watch', { tier: 'hat', round: { line: [[51.6, 106], [49, 117.4], [38, 123.2]], pace: 0.75, stops: [{ at: 0, ms: 14_000, doing: 'watch' }, { at: 2, ms: 17_000, doing: 'watch' }] } });
// By the wall at the upper end of the vines, with their bundles, as if somebody had said: wait here.
way('wall_1', 'pilgrim_porter', 'vines', 24.6, 132, 3.6, 'sit'); way('wall_2', 'pilgrim_wife', 'vines', 22.6, 133.4, 3.2, 'sit'); way('wall_3', 'pilgrim', 'vines', 20.4, 135, 2.9, 'sway'); way('gate', 'pilgrim', 'vine_gate', -103.4, 57.4, 1.4, 'sit');
// At the old landing in the west, looking for a boat.
way('landing_1', 'pilgrim_wife', 'town', -78.6, 21, -2.6, 'watch'); way('landing_2', 'pilgrim', 'town', -76.6, 19.6, -2.8, 'watch'); way('landing_3', 'pilgrim_porter', 'low_street', -19, 9.6, N * 0.94, 'sway');
// Before the great door, at the far side of the court, on their knees; and one who has sat down for a moment by the wall.
for (const [i, [x, z, yaw]] of ([[-65.4, -110.6, 1.0], [-62.6, -110.8, 0.9], [-59.6, -110.4, 0.7]] as const).entries()) way(`door_${i}`, (['pilgrim', 'pilgrim_wife', 'pilgrim'] as const)[i]!, 'forecourt', x, z, yaw, 'sit'); way('rests', 'pilgrim_porter', 'entry', 5, -66, 0.1, 'sit');
// Those who have got as far as the Rows look for a name.
way('rows_1', 'pilgrim_wife', 'rows', -25.4, -138.6, 2.4, 'watch'); way('rows_2', 'pilgrim', 'rows', 26.6, -208.6, 3.0, 'sit');

// ── Over the mere: boat after boat, two in each and a lamp at the bow, round and round. From First Sight it is a string of lights on black water. ──
const FERRY: readonly Pt[] = [[24, -4], [6, -3.4], [-10, -6], [-24, -9], [-34, -16], [-33, -25], [-22, -24], [-8, -20.4], [8, -19], [22, -15], [30, -9]], FERRY_PACE = 1.05, BOATS = 6, ROUND = long([...FERRY, FERRY[0]!]), WATER = -1.95;
for (let i = 0; i < BOATS; i++) {
  const s = (ROUND * i) / BOATS, on = (id: string, by: number, more: Partial<FolkDef> & Pick<FolkDef, 'look'>): void => { out.push({ id: `boat_${i}_${id}`, room: 'causeway', x: FERRY[0]![0], z: FERRY[0]![1], y: WATER, carried: true, round: { line: FERRY, ring: true, pace: FERRY_PACE, at: s + by }, ...more }); };
  on('hull', 0, { look: 'none', with: { kind: 'abbey_boat', v: 0 } }); on('lamp', 2.3, { look: 'none', y: WATER + 0.3, with: { kind: 'abbey_polelamp', light: 2.16 } });
  on('rower', -1.2, { look: 'pilgrim_porter', y: WATER + 0.2, doing: 'sway' }); on('guest', 0.9, { look: i % 2 ? 'pilgrim' : 'pilgrim_wife', y: WATER + 0.36, doing: 'sit' });
}

// Lights that nobody carries: along the dark row, from the hour somebody has seen to Hanna Tye.
[[-16, -132.6], [-8, -133.2], [0, -133.8], [7, -135.6], [14, -137.6], [21, -139.6], [27, -142.6], [33, -145.6], [39, -148.6], [44, -151.6], [-14, -143], [-2, -144.6], [10, -147], [22, -151], [32, -156.4], [40, -160.4]].forEach(([x, z], i) => out.push({ id: `flame_${i}`, look: 'none', room: 'empty_rows', x: x!, z: z!, waits: 'use:hanna', with: { kind: 'abbey_handcandle', up: -0.5, light: 0.85 } }));

// ── When all of them are there: a row on its way up from the bell, two by two, and one who has the place beside him free. ──
const ROW: readonly Pt[] = [[31.4, -99.8], [35.2, -110.6], [38.2, -120], [43, -126]], LATE = 34_000;
for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { if (i === 0 && s === 1) continue; const s0 = i * 1.9, line = piece(ROW, s0, Math.min(long(ROW) - 0.2, s0 + 15.5), s * 0.85); out.push({ id: `row_${i}_${s}`, look: (i + s) % 2 ? 'drowned_brother' : 'drowned_novice', room: 'undercroft', tier: 'under', x: line[0]![0], z: line[0]![1], yaw: 2.82, doing: 'watch', size: [1, 0.96, 1.05, 0.9, 1.02, 0.98][i]!, waits: 'use:bell_again', clock: 'after', round: { line, pace: 1, stops: [{ at: 0, ms: LATE }] } }); }
// He gets up, goes past everybody, and takes it.
const HIS: readonly Pt[] = [[26, -80.6], [26.4, -87], [28.6, -94], ...piece(ROW, 0, 15.5, 0.85)];
out.push({ id: 'the_last', look: 'drowned_monk_at_rest', room: 'undercroft', tier: 'under', x: 26, z: -80.6, yaw: 2.82, doing: 'watch', size: 1.5, waits: 'use:bell_again', clock: 'after', round: { line: HIS, pace: 1, stops: [{ at: 0, ms: 4000 }, { at: 3, ms: Math.max(1000, LATE - 4000 - Math.round(long(HIS.slice(0, 4)) * 1000)), doing: 'watch' }] } });
// Outside of all of it, where one sees all of it: somebody in dry clothes.
out.push({ id: 'novice', look: 'folk_monk', solid: true, room: 'sight', x: 54.4, z: 88.6, yaw: Math.PI * 0.86, doing: 'watch', waits: 'use:bell_again' });

export const FOLK: readonly FolkDef[] = out;
