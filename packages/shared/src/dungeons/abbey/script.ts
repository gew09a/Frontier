import type { Act, BossDef, DungeonDef, FixtureDef, HazardDef, HazardRun, PackDef, PackMember, Pt, Rule, TrapDef } from '../types.ts';
import { BELL, LAKE_WATER, PIT_WATER } from './layout.ts';

/** Who stands where in the valley, what they do, and what follows from it. How far they see and both lines through every stretch: docs/dungeons/abbey-world.md. */

const N = Math.PI, S = 0, E = Math.PI / 2, W = -Math.PI / 2;

const KIND = { b: 'drowned_brother', n: 'drowned_novice', c: 'drowned_cantor', l: 'cloister_lurker', s: 'ink_scribe', v: 'vigil_flame', w: 'crypt_warden', t: 'bell_thrall', g: 'abbey_goat' } as const;
/** Where they stand about, one after the other: a loose heap, a row to the right, a queue. */
const HEAP: readonly Pt[] = [[0, 0], [1.9, 1.1], [-1.7, 1.3], [0.4, 2.5], [2.3, -1.2], [-2.1, -1.2], [0.2, -2.3]], ROW: readonly Pt[] = [[0, 0], [1.9, 0.2], [-1.9, 0.1], [3.7, 0], [-3.7, 0.2], [5.4, 0.1]], QUEUE: readonly Pt[] = [[0, 0], [0.2, 1.4], [-0.1, 2.8], [0.2, 4.2], [0, 5.6], [-0.2, 7]];
/** `who`: one letter each, a number behind it if they only come to that many players. */
const pack = (id: string, room: string, level: number, x: number, z: number, yaw: number, who: string, more: Partial<PackDef> & { as?: readonly Pt[] } = {}): PackDef => {
  const { as = HEAP, ...rest } = more, c = Math.cos(yaw), s = Math.sin(yaw);
  return { id, room, x, z, yaw, members: who.split(' ').map((w, i): PackMember => { const [u, v] = as[i]!, from = Number(w[1] ?? 0); return { enemy: KIND[w[0] as keyof typeof KIND], dx: Math.round((u * c - v * s) * 10) / 10, dz: Math.round((-u * s - v * c) * 10) / 10, level, ...(from ? { from } : {}) }; }), ...rest };
};

/** Forty beds have been slept in. */
const DRY_BED = { x: -46.2, z: -39.2 } as const;
/** Where it eats, and where it goes when the bell strikes: not the way everybody looks. When all have gone, it comes back. */
const grazes = (line: readonly Pt[]): PackDef['round'] => ({ line, pace: 1.75, stops: [{ at: 0, until: 'bell:still', doing: 'graze' }, { at: 2, until: 'bell:toll' }] });
const goat = (id: string, room: string, x: number, z: number, yaw: number, more: Partial<PackDef>): PackDef => pack(id, room, 10, x, z, yaw, 'g', { friend: true, ...more });
export const PACKS: readonly PackDef[] = [
  // ── The Vines: they pick what is not there ──
  pack('pickers', 'vines', 10, -8, 126.4, E, 'n n b n3 b5', { doing: 'weave', sight: 8 }), pack('tally', 'vines', 10, -58, 123.4, E, 'c b n b3 n5', { doing: 'talk', sight: 10 }), pack('carriers', 'vines', 10, 2, 112, W, 'b n n b3 n5', { round: { line: [[2, 112], [-22, 113.6], [-50, 110.4], [-56, 108]], pace: 1.4, file: 1.7, stops: [{ at: 0, ms: 6000, doing: 'dig' }, { at: 3, ms: 5000 }] }, sight: 8 }),
  pack('press_gang', 'vines', 11, -30.2, 99.6, W, 'b n n b2 n3 c5', { calls: { packs: ['carters'], abil: 'e_shout' }, doing: 'chop', sight: 9 }), pack('carters', 'vines', 10, -21.8, 104.2, W, 'b n n2 b3', { doing: 'hammer', sight: 8 }), pack('fallen_wall', 'vines', 10, -96, 89.6, E, 'l l l l3 b5'), pack('pruners', 'vines', 10, 2, 90, W, 'b n n b3 n5', { doing: 'chop', sight: 8 }), pack('sitters', 'vines', 11, -66, 84.6, S, 'n n b b3', { as: ROW, doing: 'sit', sight: 8, sleeps: 'bell:toll' }),
  pack('toll', 'vine_gate', 11, -74, 55, N, 'c b n b3 b5', { doing: 'watch', sight: 10 }),
  // ── The town ──
  pack('queue', 'town', 11, -52, 40.6, S, 'n n n b n3 b5', { as: QUEUE, doing: 'sway', sight: 5 }), pack('lamp', 'town', 11, -30.6, 41.6, E, 'b c n b3 n5', { calls: { packs: ['cross'], abil: 'e_shout' }, doing: 'warm', sight: 9 }), pack('stall_dry', 'market', 11, -16.4, 34.2, S, 'c n n b3 c5', { doing: 'talk', sight: 10 }), pack('cross', 'market', 11, -8, 40, S, 'b n b n2 b3 c5', { calls: { packs: ['stall_dry', 'stall_scales', 'eaves_west'], abil: 'e_whistle' }, doing: 'talk', sight: 8 }), pack('stall_scales', 'market', 11, 1.6, 31, W, 'c b n n3 b5', { calls: { packs: ['eaves_east'], abil: 'e_whistle' }, doing: 'talk', sight: 10 }),
  // In the alleys under the eaves. They see far, and come when somebody whistles.
  pack('eaves_west', 'town', 11, -27.4, 50.2, S, 'l l l3', { doing: 'watch', sight: 14 }), pack('eaves_east', 'town', 11, 23.4, 23.6, W, 'l l l3', { doing: 'watch', sight: 14 }),
  pack('wade_west', 'low_street', 11, -36, 19.6, E, 'l l l l5'), pack('wade_east', 'low_street', 11, 5, 14.4, E, 'l l l l3 l5'), pack('knockers', 'town', 11, -53, 57.8, E, 'b c n b3 n5', { round: { line: [[-53, 57.8], [-43, 62], [-30, 58.4], [-15, 62]], pace: 1.6, stops: [{ at: 0, ms: 3500, doing: 'hammer' }, { at: 1, ms: 3500, doing: 'hammer' }, { at: 2, ms: 3500, doing: 'hammer' }, { at: 3, ms: 3500, doing: 'hammer' }] }, sight: 10 }), pack('chandler', 'town', 11, 25, 60.2, W, 'v c b n3 v5', { doing: 'warm', sight: 9 }),
  pack('harbour_watch', 'town', 11, 34.4, 36.6, W, 'b c n b3 c5', { doing: 'watch', sight: 10 }), pack('crane_gang', 'low_street', 11, 30.8, 11, E, 'b n n b2 b3 b5', { doing: 'hammer', sight: 9 }),
  // ── Over the mere ──
  pack('procession', 'causeway', 11, 80.6, 6, N, 'b c n b2 n3 c5', { round: { line: [[80.6, 6], [79, -1], [73, -17], [64, -21], [54, -20], [44, -23], [37, -30.6], [34, -35]], pace: 2.3, file: 2.4, stops: [{ at: 0, until: 'bell:go' }, { at: 7, until: 'bell:go' }], halts: 'bell:still', last: { aside: 1.1, behind: 1.5 } }, sight: 9 }), pack('halt', 'halt', 11, 67.4, -26.6, E, 'v c b3', { doing: 'sit', sight: 8 }),
  // ── The rock ──
  pack('porters', 'court', 11, 27, -56, S, 'b n n b3 c5', { doing: 'watch', sight: 8 }), pack('lead_men', 'court', 12, 36.6, -64, W, 'b b n b3 c5', { calls: { packs: ['sewers'], abil: 'e_shout' }, doing: 'hammer', sight: 8 }), pack('sewers', 'washing', 11, 0.6, -49.5, S, 'c n n b2 n3 b5', { as: ROW, doing: 'weave', sight: 10 }),
  pack('garth', 'garth', 12, -26, -50, S, 'l l l2 l3'), pack('walk', 'cloister', 11, -12.6, -49.8, S, 'b n c n3 l5', { as: QUEUE, round: { line: [[-12.6, -49.8], [-12.4, -63.6], [-31, -64.8], [-38, -64.8], [-38.6, -45.2]], ring: true, pace: 1.5, file: 1.6 }, sight: 8 }), pack('sleepers', 'dorter', 11, -51, -48, S, 'n n n b3 n5', { as: QUEUE, doing: 'sleep', sight: 3, sleeps: 'bell:toll' }), pack('supper', 'refectory', 11, -73, -56.6, W, 'n b n n3 c5', { as: QUEUE, calls: { packs: ['high_table'], abil: 'e_shout' }, doing: 'sit', sight: 8 }), pack('high_table', 'refectory', 12, -81, -54.4, E, 'w v v2 b3 b5', { doing: 'sit', sight: 9 }),
  pack('at_the_door', 'forecourt', 12, -58, -90, E, 'b c n t2 n3 b5', { round: { line: [[-60, -91], [-51, -88], [-41, -88], [-36, -87.4]], pace: 1.9, file: 1.8, stops: [{ at: 0, until: 'bell:go' }, { at: 3, until: 'bell:go' }], halts: 'bell:still', last: { aside: 1, behind: 1.3 } }, sight: 9 }), pack('stair_walkers', 'day_stair', 12, -90, -70.6, W, 's s v s3', { round: { line: [[-90, -70.6], [-100.6, -73.2], [-106, -81]], pace: 1.4, file: 1.7, stops: [{ at: 0, ms: 4000 }, { at: 2, ms: 4000 }] }, sight: 10 }), pack('hangers_west', 'library', 12, -101, -95, E, 's v s s3 v5', { doing: 'weave', sight: 10 }), pack('hangers_east', 'library', 12, -82.6, -94, W, 's s v s3 c5', { doing: 'weave', sight: 10 }),
  // ── The church ──
  pack('watchers', 'gallery', 12, -20, -70.9, W, 'v c v v3', { as: QUEUE, tier: 'high', doing: 'watch', sight: 10 }), pack('rim_east', 'crossing', 12, 39.6, -94, W, 't c t2 t3 c5', { as: ROW, doing: 'watch', sight: 8 }), pack('rim_north', 'crossing', 12, 18, -107.4, S, 't n n t3 c5', { as: ROW, doing: 'watch', sight: 8 }), pack('choir_guard', 'choir', 12, 56, -94.6, W, 'w v v2 b3 c4', { doing: 'watch', sight: 9 }),
  pack('aisle_south', 'nave', 12, -30, -78.9, E, 't c n b3 n5 n5', { as: QUEUE, doing: 'sway', sight: 8 }), pack('aisle_north', 'nave', 12, -12, -96.6, W, 't c n n3 b5 t5', { as: QUEUE, doing: 'sway', sight: 8 }),
  // ── The Quiet Rows ──
  pack('lamplighters', 'rows', 12, -40, -146, N, 'w n n3 b5', { round: { line: [[-40, -146], [-43, -160], [-43.6, -176]], pace: 1.5, stops: [{ at: 0, ms: 2600, doing: 'warm' }, { at: 1, ms: 2600, doing: 'warm' }, { at: 2, ms: 2600, doing: 'warm' }] }, sight: 8 }), pack('snuffers', 'rows', 12, -38, -190, E, 'v t v v3 t5', { round: { line: [[-38, -190], [-26, -200], [-10, -202.6]], pace: 1.5, stops: [{ at: 0, ms: 2600 }, { at: 1, ms: 2600 }, { at: 2, ms: 2600 }] }, sight: 9 }), pack('kneeling', 'rows', 12, 8, -203, S, 't c n b3 c5', { as: ROW, doing: 'sit', sight: 10 }),
  pack('lain_west', 'empty_rows', 12, 0, -138.2, S, 't t t t3 t5', { as: ROW, doing: 'sleep', sight: 3, sleeps: 'bell:toll' }), pack('lain_east', 'empty_rows', 12, 34, -149.6, S, 't t t t3 t5', { as: ROW, doing: 'sleep', sight: 3, sleeps: 'bell:toll' }), pack('masons', 'boards', 13, 57.9, -174, S, 'b b b3', { as: QUEUE, tier: 'boards', doing: 'hammer', sight: 9 }), pack('sluice_watch', 'rows', 13, 38, -197.6, W, 'w n t3 n5', { doing: 'watch', sight: 9 }), pack('mud', 'lake', 13, 10, -166, E, 'l l l2 l3 l5', { path: [[10, -166], [28, -175]] }),
  // ── The Abbots' Rest ──
  pack('rest_walk', 'tombs', 13, 73, -136, S, 't c t2 t3', { round: { line: [[73, -136], [71.6, -128.8], [63, -126.6]], pace: 1.5, stops: [{ at: 0, ms: 3000, doing: 'watch' }, { at: 2, ms: 3000, doing: 'watch' }] }, sight: 8 }), pack('polishers', 'tombs', 13, 57.4, -136.4, E, 'b v n c2 t3 n5', { doing: 'sweep', sight: 10 }), pack('rest_guard', 'tombs', 13, 45.8, -130.4, S, 'w n v2 c3 t4', { doing: 'watch', sight: 8 }),
  // ── Nobody's enemy ──
  goat('goat_home', 'lodge', 84.4, 128.6, W, { waits: 'goat_home' }),
  goat('goat_vines', 'vines', -89, 117.5, W, { waits: 'goat_out', doing: 'graze', round: grazes([[-89, 117.5], [-89.1, 108], [-86, 110.5]]) }), goat('goat_lane', 'town', 15.6, 63, E, { waits: 'gone:goat_vines', doing: 'graze', round: grazes([[15.6, 63], [10.4, 55.6], [14.2, 51.4]]) }),
  goat('goat_halt', 'halt', 60, -19.4, S, { waits: 'gone:goat_lane', doing: 'graze', round: grazes([[60, -19.4], [59.8, -25.4], [64, -29.6]]) }), goat('goat_bed', 'dorter', DRY_BED.x + 0.3, DRY_BED.z, S, { waits: 'goat_in', doing: 'sleep', up: 0.55 }),
];

/**
 * The bell under the church. For most of a minute and a half everybody goes about what he has gone about for sixty years. Then it strikes, and for nine
 * seconds they stand with their faces to the church, see nobody who does not run into them, and answer no call (`still`). And then whoever has waited
 * for it goes: the barrows over the causeway, the choir through the great door (`go`). Those who sleep get up at the stroke and lie down when all have gone.
 */
const BEAT = 860, TRY = [{ id: 'verse', ms: 4 * BEAT }, { id: 'rest', ms: 2 * BEAT + 500 }] as const;
export const CLOCKS: DungeonDef['clocks'] = [{ id: 'bell', phases: [{ id: 'go', ms: 12_000 }, { id: 'toll', ms: 69_000 }, { id: 'still', ms: 9000 }], at: 49_000, look: 'bell' },
  // What the choir sings, over and over (client audio/recipes/abbey.ts): 26 beats, two in which nobody does, six.
  { id: 'chant', phases: [{ id: 'sing', ms: 26 * BEAT }, { id: 'hold', ms: 2 * BEAT }, { id: 'on', ms: 6 * BEAT }] },
  // Its last line by itself, three times over; and all of it, to the end.
  { id: 'song', stopped: true, phases: [{ id: 'before', ms: 1500 }, ...TRY, { id: 'tail', ms: 6 * BEAT - 500 }, ...TRY, { id: 'tail', ms: 6 * BEAT - 500 }, ...TRY, { id: 'lost', ms: 2000 }, { id: 'whole', ms: 21_000 }, { id: 'close', ms: 30_000 }] },
  // Somebody counts, down there.
  { id: 'count', phases: [{ id: 'tally', ms: 3600 }, { id: 'forty', ms: 9000 }, { id: 'again', ms: 15_000 }] },
  // What comes when it is not the bell's turn any more.
  { id: 'after', stopped: true, phases: [{ id: 'before', ms: 1000 }, { id: 'stroke', ms: 7000 }, { id: 'seams', ms: 12_000 }, { id: 'hail', ms: 46_000 }, { id: 'rise', ms: 28_000 }, { id: 'part', ms: 32_000 }, { id: 'evening', ms: 36_000_000 }] },
];
const RISE = ['sitters', 'sleepers', 'lain_west', 'lain_east'], WET = ['fallen_wall', 'wade_west', 'wade_east', 'garth', 'mud'];
export const SENSES: DungeonDef['senses'] = [{ id: 'stillness', packs: PACKS.filter((p) => !p.friend).map((p) => p.id).filter((id) => !RISE.includes(id) && !WET.includes(id)), see: 0.22, hear: 0, pace: 0, during: 'bell:still' }, { id: 'at_rest', packs: ['lain_west', 'lain_east'], see: 0, hear: 0 }, { id: 'they_sing', packs: ['at_the_door', 'aisle_south', 'aisle_north'], see: 0, hear: 0, pace: 0 }];

const CANDLES = [[-33.2, -144.2], [-36.3, -162.7], [-38.8, -174.2], [-34.0, -190.8]] as const;
const STALL = { x: -42.1, z: -93.1 } as const;
const scratch = (id: string, x: number, z: number, waits: string): FixtureDef => ({ id: `scratch_${id}`, kind: 'thing', name: 'A Goat', x, z, yaw: 0, verb: 'Scratch it behind the ear', ms: 1200, again: true, waits, until: `gone:goat_${id}`, during: 'bell:toll' });
export const FIXTURES: readonly FixtureDef[] = [
  scratch('vines', -89, 117.5, 'goat_out'), scratch('lane', 15.6, 63, 'gone:goat_vines'), scratch('halt', 60, -19.4, 'gone:goat_lane'), { id: 'scratch_bed', kind: 'thing', name: 'A Goat, Asleep', x: DRY_BED.x - 0.6, z: DRY_BED.z, yaw: W, verb: 'Scratch it behind the ear', ms: 1200, waits: 'goat_in' },
  { id: 'dry_bed', kind: 'thing', name: 'The Dry Bed', x: DRY_BED.x - 0.6, z: DRY_BED.z, yaw: W, verb: 'Put on the habit under the blanket', ms: 2200, again: true, waits: 'use:scratch_bed', until: 'boss:precentor:down', aura: 'in_his_place', lone: true, else: 'There is one habit here, and somebody is wearing it.' },
  { id: 'last_stall', kind: 'thing', name: 'The Last Stall', x: STALL.x, z: STALL.z, yaw: S, verb: 'Stand in it', ms: 900, again: true, until: 'boss:precentor:down', during: 'song:before', wears: 'in_his_place', else: 'All the candles in here have burned down and been lit again, many times. This one has never been lit.' },
  { id: 'rest', kind: 'thing', name: 'The Rest', x: STALL.x, z: STALL.z, yaw: S, verb: 'Sing', ms: 0, during: 'song:rest', wears: 'in_his_place' },
  { id: 'plate', kind: 'thing', name: 'The Collection Plate', x: -8.4, z: -84.6, yaw: W, verb: 'Take what is in it', ms: 1600, loot: 'precentor', waits: 'boss:precentor:peace' }, { id: 'page', kind: 'thing', name: 'A Page of Music', x: STALL.x, z: STALL.z, yaw: S, verb: 'Take the page', ms: 900, loot: 'page', mine: 'use:rest', waits: 'boss:precentor:peace' },
  { id: 'bell_again', kind: 'thing', name: 'The Drowned Bell', x: BELL.x + 3, z: BELL.z, yaw: E, verb: 'Strike it once more', ms: 3000, waits: 'boss:abbot:down+boss:precentor:peace', until: 'use:bell' },
  { id: 'hands', kind: 'thing', name: 'Hands', x: 22, z: -84, yaw: S, verb: 'Let them hold you', ms: 1200, again: true, waits: 'use:bell_again', leads: 'sight', rides: { line: [[22, -84, -9], [22, -87.4, -2], [22, -87.6, 46], [27, -60, 49], [36, 0, 49], [50, 60, 46], [58, 88, 38]], seconds: 38, boards: 3000, apart: 1.4, look: 'hands', pose: 'sit' } },
  { id: 'novice', kind: 'thing', name: 'Martin Slype', x: 55, z: 89.4, yaw: S, verb: 'Speak to him', ms: 0, again: true, waits: 'use:bell_again' },
  // High up, where the scaffold ends a man's height too soon.
  { id: 'book_boards', kind: 'book', name: 'A Board', x: -51.4, z: -63.4, yaw: S, verb: 'Read the board', ms: 0, again: true, tier: 'scaffold', text: 'Do not touch the river.' }, { id: 'last_ladder', kind: 'thing', name: 'The Last Ladder', x: -57, z: -66, yaw: N, verb: 'Climb up and touch the river', ms: 700, again: true, tier: 'scaffold', aura: 'dry_feet', leads: 'light_top', rides: { line: [[-57, -65.6, 46], [-57, -65.25, 53.2], [-57.5, -65.25, 53.4], [-56.5, -65.25, 53.4], [-57.5, -65.25, 53.4], [-57, -65.25, 53.2], [-57, -65.6, 46]], seconds: 12, look: 'ladder' } },
  { id: 'twelfth_pennies', kind: 'thing', name: 'The Twelfth Tomb', x: 62, z: -133.2, yaw: S, verb: 'Prise off two pennies', ms: 1800 },
  // What nobody points out.
  { id: 'loose_step', kind: 'thing', name: 'The Fifteenth Step', x: 83.8, z: 102.9, yaw: 0, verb: 'Lift the loose step', ms: 1800 }, { id: 'penny_bowl', kind: 'thing', name: 'A Bowl', x: -53.4, z: 46.4, yaw: 0, verb: 'Take two pennies', ms: 900 },
  { id: 'hanna', kind: 'thing', name: 'Hanna Tye', x: -26.4, z: -135.4, yaw: 0, verb: 'Lay two pennies on her eyes', ms: 2600, needs: 'pennies', else: 'Everybody here has a penny on each eye. She has none. Under her hand is a slip: Hanna Tye, Midsummer, paid in full.' },
  { id: 'loft_rope', kind: 'thing', name: 'The Hoist', x: 11.2, z: 67, yaw: N, verb: 'Let yourself down into the lane', ms: 900, again: true, leads: 'tallow', tier: 'roofs' }, { id: 'chest_loft', kind: 'chest', name: 'The Chandler\'s Till', x: 12.4, z: 72.8, yaw: W, verb: 'Open the till', ms: 1600, loot: 'chest', tier: 'roofs', needs: 'pack:chandler:down', else: 'Downstairs somebody is still counting candles.' },
  ...([1, 2, 3, 4] as const).map((k): FixtureDef => ({ id: `candle_${k}`, kind: 'thing', name: 'Three Candles', x: CANDLES[k - 1]![0], z: CANDLES[k - 1]![1], yaw: 0, verb: 'Snuff the candles', ms: 700, again: true })),
  { id: 'barrow_boat', kind: 'thing', name: 'The Barrow Boat', x: 43, z: 4, yaw: 0.6, verb: 'Lie down among them', ms: 1400, again: true, leads: 'table', rides: { line: [[43.4, -1.4, -1.5], [30, -9, -1.5], [14, -20, -1.5], [2.4, -25.6, -1.5], [1.6, -27.4, -1.2], [1, -34, 5.2], [0.8, -40, 5.9], [0.4, -45.2, 5]], seconds: 30, boards: 2500, apart: 0.8, look: 'boat', pose: 'lies' } },
  { id: 'exit', kind: 'exit', name: 'The Way Out', x: 80.4, z: 130.4, yaw: E, verb: 'Leave the abbey', ms: 0, again: true }, { id: 'way_up', kind: 'exit', name: 'The Bell Rope', x: 22, z: -96.6, yaw: S, verb: 'Climb the rope and leave', ms: 0, again: true, waits: 'rope' },
  // Nobody gets to a boat without having paid: the harbour is opened from the toll-house, at the other end of the town.
  { id: 'windlass', kind: 'wheel', name: 'The Toll-House Windlass', x: -72.4, z: 60.6, yaw: N, verb: 'Haul up the harbour gate', ms: 2400, needs: 'pack:toll:down', else: 'Toll first. They have not finished counting.' }, { id: 'book_harbour', kind: 'book', name: 'Notice at the Harbour Gate', x: 44, z: 40.4, yaw: W, verb: 'Read the notice', ms: 0, again: true, text: 'Harbour shut. It is opened from the toll-house at the Vine Gate, for those who have been through the Vine Gate. Follow the rope.' },
  { id: 'screw', kind: 'wheel', name: 'The Screw', x: -33.4, z: 100, yaw: W, verb: 'Turn the screw', ms: 2600, again: true }, { id: 'hatch_bar', kind: 'lever', name: 'The Bar', x: -91.6, z: 42.4, yaw: 0.4, verb: 'Lift the bar', ms: 1600, tier: 'under' },
  { id: 'basket_down', kind: 'lever', name: 'The Sick Basket', x: 60, z: 62.4, yaw: N, verb: 'Be hauled up', ms: 1200, again: true, needs: 'boss:gudgeon:down', else: 'For pilgrims who cannot manage the stairs. Nobody winds it as long as Mother Gudgeon is in the harbour.', leads: 'sight' }, { id: 'basket_up', kind: 'lever', name: 'The Sick Basket', x: 60, z: 82.6, yaw: N, verb: 'Be let down', ms: 1200, again: true, needs: 'boss:gudgeon:down', else: 'Nobody winds it as long as Mother Gudgeon is in the harbour.', leads: 'harbour' },
  { id: 'great_bar', kind: 'lever', name: 'The Great Bar', x: -45, z: -84, yaw: E, verb: 'Lift the bar', ms: 2200 }, { id: 'spit', kind: 'wheel', name: 'Roasting Spit', x: -92.4, z: -55, yaw: W, verb: 'Turn the spit the wrong way', ms: 1800 },
  { id: 'wheel_crypt', kind: 'wheel', name: 'Lesser Sluice', x: 41, z: -203.4, yaw: S, verb: 'Turn the wheel', ms: 2600, text: 'There is no way up again from down there.' }, { id: 'wheel_bell', kind: 'wheel', name: 'Great Sluice', x: 50, z: -125.4, yaw: N, verb: 'Turn the wheel', ms: 3200 },
  { id: 'candlestick', kind: 'lever', name: 'Loose Candlestick', x: 62.6, z: -99, yaw: W, verb: 'Straighten the candlestick', ms: 1200 }, { id: 'chest_choir', kind: 'chest', name: 'Alms Chest', x: 63, z: -91.6, yaw: W, verb: 'Open the alms chest', ms: 1600, loot: 'chest', needs: 'pack:choir_guard:down', else: 'Not while they are watching the plate.' },
  { id: 'chest_reliquary', kind: 'chest', name: 'Saint Orla\'s Travelling Box', x: 82.4, z: -99.6, yaw: W, verb: 'Open the box', ms: 1600, loot: 'reliquary', needs: 'pack:choir_guard:down', else: 'Not with the choir still on its feet behind you.' }, { id: 'shrine', kind: 'shrine', name: 'Saint Orla\'s Shoes', x: 79.4, z: -99.4, yaw: N, verb: 'Touch the shoes', ms: 1200, aura: 'dry_feet', again: true, text: 'A pair of plain shoes on a stone. They are dry. Everything else in this place is not.' },
  { id: 'chest_tombs', kind: 'chest', name: 'Grave Goods', x: 56, z: -145, yaw: S, verb: 'Open the chest', ms: 1600, loot: 'chest', needs: 'pack:polishers:down', else: 'Not while its owners are looking.' }, { id: 'chest_cellar', kind: 'chest', name: 'The Good Cupboard', x: -110, z: 6, yaw: E, verb: 'Open the cupboard', ms: 1600, loot: 'chest', needs: 'boss:cellarer:down', else: 'The Cellarer has the key, and is not done with it.' },
  { id: 'book_porter', kind: 'book', name: 'Porter\'s Slate', x: 86.6, z: 133.6, yaw: W, verb: 'Read the slate', ms: 0, again: true, text: 'Guests tonight: none. Guests yesterday: none. Water at the third step. Told the Abbot. He said the bell will hold it. Water at the fourth step.' },
  { id: 'book_hatch', kind: 'book', name: 'Chalk on the Hatch', x: -85.9, z: 54.4, yaw: 0.3, verb: 'Read the chalk', ms: 0, again: true, text: 'Short way to the church. No beds on it. Whoever drops down there is carried back to the lodge, and that is the long way.' },
  { id: 'book_tally', kind: 'book', name: 'The Tally', x: -61.4, z: 126.4, yaw: E, verb: 'Read the tally', ms: 0, again: true, text: 'Picked: nothing. Yesterday: nothing. A good year.' }, { id: 'book_toll', kind: 'book', name: 'Toll Board', x: -70, z: 58.6, yaw: W, verb: 'Read the board', ms: 0, again: true, text: 'Toll, one penny. The dead, one penny.' }, { id: 'book_crane', kind: 'book', name: 'Notice on the Crane', x: 42.4, z: 11, yaw: W, verb: 'Read the notice', ms: 0, again: true, text: 'Not more than forty hundredweight. Below it, by another hand: he was quite a small man.' },
  { id: 'book_cook', kind: 'book', name: 'Kitchen Book', x: -60.6, z: -55.6, yaw: W, verb: 'Read the kitchen book', ms: 0, again: true, text: 'If Brother Tunnock asks where the good barrels went, nobody knows. If Tunnock is asleep, turn the spit the wrong way and mind your head.' },
  { id: 'book_names', kind: 'book', name: 'The Book of Names', x: -91, z: -113.2, yaw: S, verb: 'Read the last page', ms: 0, again: true, text: 'Forty-one lines in a good hand. The last of them is a blot: the ink has not taken. Then somebody has written the same forty-one again, and again, each time a little less like names, and each time with that blot at the end. The Abbot\'s is not among them.', needs: 'boss:scrivener:down', else: 'The ink is still wet. So is he.' },
  { id: 'book_wall', kind: 'book', name: 'Scratched Wall', x: -30.6, z: -133.4, yaw: W, verb: 'Read the scratches', ms: 0, again: true, text: 'he rings it and we get up. he rings it and we get up. he rings it' },
  { id: 'bell', kind: 'bell', name: 'The Drowned Bell', x: BELL.x, z: BELL.z + 2.9, yaw: N, verb: 'Tie up the clapper', ms: 3000, waits: 'boss:abbot:down', until: 'use:bell_again' }, { id: 'chest_hoard', kind: 'chest', name: 'The Abbot\'s Strongbox', x: 31, z: -84.6, yaw: W, verb: 'Open the strongbox', ms: 1800, loot: 'hoard', waits: 'boss:abbot:down' },
];

export const TRAPS: readonly TrapDef[] = ([[66.4, -160.4, 0], [64.8, -156, 1500], [65, -151, 3000]] as const).map(([x, z, offsetMs], i): TrapDef => (
  // The conduit still gets the river's pressure, in turns.
  { id: `jet_${i + 1}`, kind: 'jet', shape: { k: 'line', len: 4.6, width: 1.9 }, x: x - 2.2, z, yaw: E, everyMs: 4500, warnMs: 900, onMs: 900, offsetMs, hurt: 0.25, until: 'use:wheel_bell' }));

export const HAZARDS: readonly HazardDef[] = [
  { id: 'pages', name: 'Loose Pages', school: 'arcane', shape: { k: 'arm', len: 16, thick: 1.3 }, hurt: 0.36, look: 'pages' },
  { id: 'leaves', name: 'Loose Pages', school: 'arcane', shape: { k: 'arm', len: 7.5, thick: 1.3 }, hurt: 0.36, look: 'pages' },
  { id: 'procession', name: 'The Procession', school: 'frost', shape: { k: 'bar', w: 4, d: 1.5 }, hurt: 0.47, aura: 'dragged', look: 'tide' },
  { id: 'keg', name: 'Rolling Barrel', school: 'physical', shape: { k: 'disc', r: 1.15 }, hurt: 0.44, shove: 3, look: 'barrel' },
  { id: 'toll', name: 'The Toll', school: 'shadow', shape: { k: 'ring', from: 2.4, to: 13.5, thick: 0.9 }, hurt: 0.42, jump: true, look: 'toll' },
];

const row = (free: readonly number[], delayMs = 0): HazardRun[] => [1, 2, 3, 4, 5, 6].filter((i) => !free.includes(i)).map((i) => ({ hazard: 'procession', at: `lane_${i}`, to: `end_${i}`, seconds: [7, 6.4, 6], warnMs: 2200, delayMs }));
const kegs = (lanes: readonly number[]): HazardRun[] => lanes.map((i, k) => ({ hazard: 'keg', at: `roll_${i}`, to: `stop_${i}`, seconds: [4.4, 3.8, 3.6], warnMs: 1300, delayMs: k * 350 }));
const arms = (n: number, turns: number, seconds: number): HazardRun[] => Array.from({ length: n }, (_, i) => ({ hazard: 'pages', at: `arm_${i}`, turns, seconds, warnMs: 2200 }));
const UNDERTOW = { t: 'flood', pool: 'hythe', abil: 'e_undertow', warn: 'drawn', to: 'surge', back: 'high', backSeconds: 1.6 } as const;
/** With the river come her children, if nobody has seen to her. */
const HERS = { t: 'if', not: 'boss:gudgeon:down+boss:precentor:peace', do: [{ t: 'summon', enemy: 'gudgeon_fry', count: 1, at: ['pit_n', 'pit_e', 'pit_s', 'pit_w'] }] } as const;
/** And his pages go round the bell, once, if he still has his list. They do not reach the wall of the pit: here nobody stands still at a lectern meanwhile. */
const LEAVES: HazardRun[] = [0, 1].map((i) => ({ hazard: 'leaves', at: `leaf_${i}`, turns: 1, seconds: 13, warnMs: 2600 }));
/** Nobody comes when he calls: then he rings the harder. */
const ALONE = (ms: readonly [number, number, number], first: number) => ({ ms, first, do: [{ t: 'if', has: 'boss:precentor:peace', do: [{ t: 'hazard', runs: [{ hazard: 'toll', at: 'bell', seconds: 2.9, warnMs: 1700 }] }] }] }) as const;
const HIGH_WATER = { t: 'flood', pool: 'bell', abil: 'e_high_water', warn: 'flood', to: 'flood', back: 'low', backSeconds: 3 } as const;

export const BOSSES: readonly BossDef[] = [
  {
    id: 'gudgeon', enemy: 'gudgeon', room: 'basin', arena: ['basin', 'hythe'], x: 70, z: 30, yaw: N, seals: ['hythe_gate'], enrageMs: [420_000, 330_000, 300_000], loot: 'gudgeon',
    phases: [
      { below: 1, every: [{ ms: [30_000, 27_000, 25_000], first: 11_000, do: [{ t: 'say', text: 'Out it goes, my lovelies. And in again.' }, UNDERTOW] }] },
      { below: 0.66, enter: [{ t: 'say', text: 'Little ones! Supper has legs!' }, { t: 'summon', enemy: 'gudgeon_fry', count: [2, 4, 6], at: ['spawn_nw', 'spawn_se', 'spawn_ne', 'spawn_sw'] }], every: [{ ms: [28_000, 25_000, 22_000], first: 11_000, do: [UNDERTOW] }] },
      { below: 0.33, enter: [{ t: 'say', text: 'This is MY pond!' }, { t: 'summon', enemy: 'gudgeon_fry', count: [3, 5, 7], at: ['spawn_ne', 'spawn_sw', 'spawn_nw', 'spawn_se'] }], every: [{ ms: [23_000, 20_000, 18_000], first: 9000, do: [UNDERTOW] }] },
    ],
  },
  {
    id: 'scrivener', enemy: 'scrivener', room: 'library', x: -91, z: -110, yaw: S, seals: ['library_door'], pace: [1, 0.8, 0.72], enrageMs: [440_000, 340_000, 300_000], loot: 'scrivener',
    phases: [
      { below: 1 },
      { below: 0.62, enter: [{ t: 'say', text: 'You are not on my list. Let me look again.' }, { t: 'aura', aura: 'turning_pages', on: 'boss' }, { t: 'go', mark: 'lectern', ms: 15_500 }, { t: 'wait', ms: 1200 }, { t: 'hazard', runs: arms(2, 1.2, 12) }, { t: 'wait', ms: 14_300 }, { t: 'unaura', aura: 'turning_pages' }] },
      { below: 0.32, enter: [{ t: 'say', text: 'Blotted. Blotted! Begin the page again!' }, { t: 'summon', enemy: 'blotted_copy', count: [2, 3, 5], at: ['desk_w', 'desk_e', 'desk_n', 'desk_s'] }, { t: 'wait', ms: 9000 }, { t: 'aura', aura: 'turning_pages', on: 'boss' }, { t: 'go', mark: 'lectern', ms: 15_500 }, { t: 'wait', ms: 1200 }, { t: 'hazard', runs: arms(2, -1.35, 12) }, { t: 'wait', ms: 14_300 }, { t: 'unaura', aura: 'turning_pages' }] },
    ],
  },
  {
    id: 'precentor', enemy: 'precentor', room: 'nave', x: -18, z: -88, yaw: E, seals: ['rood_middle', 'rood_north', 'rood_south', 'great_door'], enrageMs: [460_000, 360_000, 320_000], loot: 'precentor',
    phases: [
      { below: 1, every: [{ ms: [22_000, 18_500, 22_000], first: 9000, do: [{ t: 'say', text: 'Two by two. Mind the step.' }, { t: 'oneOf', acts: [[{ t: 'hazard', runs: row([2, 3]) }], [{ t: 'hazard', runs: row([4, 5]) }], [{ t: 'hazard', runs: row([1, 2]) }], [{ t: 'hazard', runs: row([5, 6]) }]] }] }] },
      { below: 0.7, enter: [{ t: 'say', text: 'Choir. From the top.' }, { t: 'summon', enemy: 'chorister', count: [2, 3, 4], at: ['stall_1', 'stall_2', 'stall_3', 'stall_4', 'stall_5'], idle: true }, { t: 'aura', aura: 'harmony', on: 'boss' }], every: [{ ms: [26_000, 21_000, 24_500], first: 12_000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: row([1, 2]) }], [{ t: 'hazard', runs: row([3, 4]) }], [{ t: 'hazard', runs: row([5, 6]) }]] }] }] },
      { below: 0.35, enter: [{ t: 'say', text: 'Louder. They must hear us at the bottom.' }, { t: 'summon', enemy: 'chorister', count: [2, 4, 4], at: ['stall_3', 'stall_4', 'stall_1', 'stall_2', 'stall_5'], idle: true }, { t: 'aura', aura: 'harmony', on: 'boss' }], every: [{ ms: [28_000, 23_000, 26_500], first: 9000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: [...row([1, 2]), ...row([3, 4], 3600)] }], [{ t: 'hazard', runs: [...row([5, 6]), ...row([3, 4], 3600)] }], [{ t: 'hazard', runs: [...row([3, 4]), ...row([5, 6], 3600)] }]] }] }] },
    ],
  },
  {
    id: 'cellarer', enemy: 'cellarer', room: 'cellar', x: -93, z: 1, yaw: N, optional: true, seals: ['cellar_gate', 'cellar_low'], pace: [1, 1.2, 1.2], enrageMs: [480_000, 380_000, 340_000], loot: 'cellarer', crash: { abil: 'e_last_orders', at: ['rack_1', 'rack_2', 'rack_3', 'rack_4'], within: 3.6, aura: 'knocked_silly', say: 'Not the eighty-four!' },
    phases: [
      { below: 1, every: [{ ms: [12_000, 15_000, 16_000], first: 7000, do: [{ t: 'say', text: 'Mind your backs!' }, { t: 'oneOf', acts: [[{ t: 'hazard', runs: kegs([1, 3]) }], [{ t: 'hazard', runs: kegs([2, 4]) }], [{ t: 'hazard', runs: kegs([1, 4]) }]] }] }] },
      { below: 0.5, enter: [{ t: 'say', text: 'Who let the draught in? I will have the lot of you bottled.' }], every: [{ ms: [10_000, 13_000, 14_000], first: 5000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: kegs([1, 2, 4]) }], [{ t: 'hazard', runs: kegs([1, 3, 4]) }], [{ t: 'hazard', runs: kegs([2, 3]) }]] }] }] },
    ],
  },
  {
    id: 'abbot', enemy: 'abbot', room: 'pit', arena: ['pit', 'undercroft'], x: 22, z: -82, yaw: N, last: true, seals: ['sluice'], pace: [1, 1, 1.2], enrageMs: [600_000, 460_000, 420_000], loot: 'abbot', waits: 'pool:bell:low',
    phases: [
      { below: 1, every: [{ ms: [19_000, 17_000, 17_000], first: 10_000, do: [{ t: 'hazard', runs: [{ hazard: 'toll', at: 'bell', seconds: 2.9, warnMs: 1700 }] }] }] },
      { below: 0.66, enter: [{ t: 'if', not: 'boss:scrivener:down+boss:precentor:peace', do: [{ t: 'say', text: 'You are not on my list. Let me look again.' }, { t: 'hazard', runs: LEAVES }] }, { t: 'say', text: 'It held the river. It holds you. Rise.' }, { t: 'if', has: 'boss:precentor:peace', do: [{ t: 'wait', ms: 4000 }, { t: 'say', text: 'Rise.' }], else: [{ t: 'summon', enemy: 'bell_thrall', count: [1, 1, 2, 2, 2], at: ['pit_w', 'pit_e', 'pit_s', 'pit_n'] }] }], every: [{ ms: [34_000, 31_000, 32_000], first: 9000, do: [{ t: 'say', text: 'Higher.' }, HIGH_WATER, HERS] }, { ms: [34_000, 31_000, 32_000], first: 24_000, do: [{ t: 'hazard', runs: [{ hazard: 'toll', at: 'bell', seconds: 2.9, warnMs: 1700 }] }] }, ALONE([14_000, 13_500, 13_000], 13_000)] },
      { below: 0.33, enter: [{ t: 'say', text: 'Forty-one stayed. I counted. I rang, and they stayed!' }, { t: 'if', not: 'boss:precentor:peace', do: [{ t: 'summon', enemy: 'drowned_novice', count: [1, 2, 4, 4, 4], at: ['pit_s', 'pit_e', 'pit_w', 'pit_n'] }] }], every: [{ ms: [20_000, 18_000, 18_500], first: 7000, do: [{ t: 'hazard', runs: [{ hazard: 'toll', at: 'bell', seconds: 2.9, warnMs: 1700 }, { hazard: 'toll', at: 'bell', seconds: 2.9, warnMs: 1700, delayMs: 1500 }] }] }, { ms: [40_000, 36_000, 37_000], first: 18_000, do: [HIGH_WATER, HERS] }, ALONE([12_500, 12_000, 11_500], 11_000)] },
    ],
  },
];

/** The song stops, and whoever stood in the stall is himself again. */
const HUSH: readonly Act[] = [{ t: 'clock', id: 'song', to: 'before', run: false }, { t: 'unaura', aura: 'in_his_place', on: 'players' }];
/** He gets to forty, and begins again. Until somebody disturbs him. */
const COUNTS = (text: string): Act => ({ t: 'if', has: 'enter:undercroft', not: 'boss:abbot:down+counted', do: [{ t: 'voice', at: 'counting', m: 34, text, by: 'abbot' }] });
/** Whoever goes in a habit goes as they do; and who stands beside the last one in a row is noticed by him. */
export const GUISE: DungeonDef['guise'] = { aura: 'in_his_place', still: 'bell:still', graceMs: 4000, off: 'The habit slips from your shoulders.' };
export const BESIDES: DungeonDef['besides'] = [{ id: 'last', pack: 'at_the_door', m: 2.6 }, { id: 'last_mere', pack: 'procession', m: 2.4 }];
export const LEAVES_US: DungeonDef['leaves'] = { on: 'use:bell_again', mark: 'tale:hollowdown:forty_one#finished' };

export const RULES: readonly Rule[] = [
  // While one of them sings she is hard to hurt.
  { on: 'adds:chorister:down', do: [{ t: 'unaura', aura: 'harmony' }, { t: 'say', text: 'Who told you to stop?' }] },
  // Whoever of the choir is in the church when she begins stands still and sings, in the aisles as well: whoever wants them as well has to strike them. Nobody draws two fights from one door.
  { on: 'boss:precentor:start', do: [{ t: 'senses', id: 'they_sing', on: true }] }, { on: 'boss:precentor:reset', do: [{ t: 'wait', ms: 6000 }, { t: 'senses', id: 'they_sing', on: false }] },
  // The harbour lets go of the town, for good.
  { on: 'boss:gudgeon:down', do: [{ t: 'gate', id: 'causeway_gate', open: true }, { t: 'gate', id: 'gatehouse_gate', open: true }, { t: 'checkpoint', id: 'hythe' }, { t: 'water', pool: 'hythe', level: 'low', seconds: 14 }, { t: 'water', pool: 'low_street', level: 'low', seconds: 14 }, { t: 'banner', text: 'The bars at the causeway have come loose' }] },
  { on: 'boss:scrivener:down', do: [{ t: 'gate', id: 'night_door', open: true }, { t: 'checkpoint', id: 'crossing' }, { t: 'banner', text: 'The door to the night bridge stands open' }] },
  { on: 'boss:precentor:down', do: [{ t: 'gate', id: 'crypt_gate', open: true }, { t: 'checkpoint', id: 'rows' }, { t: 'banner', text: 'The crypt is open' }] },
  { on: 'use:great_bar', do: [{ t: 'gate', id: 'great_door', open: true }, { t: 'banner', text: 'The great door is open: gate, court and church are one way now' }] },
  { on: 'use:windlass', do: [{ t: 'gate', id: 'hythe_gate', open: true }, { t: 'banner', text: 'Down at the harbour something heavy goes up' }] },
  { on: 'use:spit', do: [{ t: 'gate', id: 'hearth', open: true }] }, { on: 'use:candlestick', do: [{ t: 'gate', id: 'reliquary', open: true }] }, { on: 'use:hatch_bar', do: [{ t: 'gate', id: 'vintner_hatch', open: true }] },
  // The beam sinks, and pulls it up on its chain; then the beam comes up again.
  { on: 'use:screw', do: [{ t: 'gate', id: 'vintner_hatch', open: true }, { t: 'wait', ms: 100_000 }, { t: 'if', not: 'enter:casks', do: [{ t: 'if', not: 'use:hatch_bar', do: [{ t: 'gate', id: 'vintner_hatch', open: false }] }] }] },
  // Who has once been down there does not have to go looking for it again. And whoever has come past the harbour hears what that costs.
  { on: 'enter:casks', do: [{ t: 'gate', id: 'vintner_hatch', open: true }, { t: 'if', not: 'boss:gudgeon:down', do: [{ t: 'wait', ms: 2500 }, { t: 'banner', text: 'No beds on the short way. Whoever drops down here is carried back to the lodge.' }] }] },
  // From the bed of the lake nobody gets up again. So from here on one wakes up on this side of it.
  { on: 'enter:conduit', do: [{ t: 'checkpoint', id: 'conduit' }] },
  { on: 'boss:cellarer:down', do: [{ t: 'gate', id: 'vintner_hatch', open: true }, { t: 'gate', id: 'hearth', open: true }] },
  { on: 'use:wheel_crypt', do: [{ t: 'water', pool: 'crypt', level: 'low', seconds: 9 }, { t: 'banner', text: 'The saint\'s water is falling' }] },
  { on: 'pool:crypt:low', do: LAKE_WATER.map((id) => ({ t: 'gate' as const, id, open: true })) },
  { on: 'use:wheel_bell', do: [{ t: 'water', pool: 'bell', level: 'low', seconds: 11 }, { t: 'banner', text: 'Somewhere close, a great weight of water begins to move' }] },
  // Two pennies are two pennies, wherever they come from.
  { on: 'use:loose_step', do: [{ t: 'word', word: 'pennies' }, { t: 'banner', text: 'Under the fifteenth step: the savings of a porter. Two pennies.' }] }, { on: 'use:penny_bowl', do: [{ t: 'word', word: 'pennies' }, { t: 'banner', text: 'Two pennies. Nobody has come for them.' }] },
  { on: 'use:hanna', do: [{ t: 'senses', id: 'at_rest', on: true }, { t: 'banner', text: 'She lies still. So do the others in that row.' }] },
  // Whoever puts a light out here brings somebody who lights it again.
  ...([1, 2, 3, 4] as const).map((k): Rule => ({ on: `use:candle_${k}`, do: [{ t: 'send', pack: 'lamplighters', to: `candle_${k}`, ms: 16_000 }] })),
  // Whoever lets himself be carried in lies on their table when he gets there.
  { on: 'ride:barrow_boat', do: [{ t: 'rouse', packs: ['sewers'] }, { t: 'banner', text: 'This one is not finished.' }] },
  // After every stroke the great door stands open for as long as it takes a choir to go through. Lifted from within, the bar ends that; and where nobody is left who goes through, nobody shuts it.
  // It does not fall shut between people and what they fight: half of a party would stand outside and watch.
  { on: 'clock:bell:go', do: [{ t: 'if', not: 'use:great_bar', do: [{ t: 'gate', id: 'great_door', open: true }] }] }, { on: 'clock:bell:toll', do: [{ t: 'if', not: 'use:great_bar+boss:precentor:peace+pack:at_the_door:down', do: [{ t: 'gate', id: 'great_door', open: false, spares: 'at_the_door' }] }] },
  // Out of the water it strikes nearly twice as often. From here on it is he who is in a hurry.
  { on: 'clock:bell:toll', do: [{ t: 'if', has: 'use:wheel_bell', not: 'boss:abbot:down+counted', do: [{ t: 'wait', ms: 28_000 }, { t: 'if', not: 'boss:abbot:down+counted', do: [{ t: 'clock', id: 'bell', to: 'still' }] }] }] },
  // It is over. It stands still, and nobody gets up any more.
  { on: 'boss:abbot:down', do: [{ t: 'clock', id: 'bell', to: 'still', run: false }] },
  // Down there one sees nothing of it, so somebody has to say where to look.
  { on: 'use:bell', do: [{ t: 'banner', text: 'Nothing rings any more. Go up and look overhead: one after the other they are lying down.' }, { t: 'wait', ms: 40_000 }, { t: 'word', word: 'rope' }] },
  // And the rope comes down when that has been seen, not before: whoever climbs it is out. Whoever leaves the bell alone gets it as well, a little later.
  { on: 'boss:abbot:down', do: [{ t: 'wait', ms: 100_000 }, { t: 'word', word: 'rope' }] }, { on: 'rope', do: [{ t: 'banner', text: 'The bell rope has come down. It leads out.' }] },
  { on: 'pool:bell:low', do: [...PIT_WATER.map((id) => ({ t: 'gate' as const, id, open: true })), { t: 'gate', id: 'sluice', open: true }, { t: 'banner', text: 'The bell has come up for air' }] },
  { on: 'use:twelfth_pennies', do: [{ t: 'word', word: 'pennies' }, { t: 'banner', text: 'Two pennies off the twelfth tomb. There are some thousands left.' }] },
  { on: 'use:last_ladder', do: [{ t: 'wait', ms: 5600 }, { t: 'voice', at: 'light_top', m: 14, text: 'Something takes your hand, holds it for a moment, and lets go.' }] },
  // ── The goat: always one place further than anybody looks for it ──
  { on: 'been', do: [{ t: 'if', not: 'enter:sight', do: [{ t: 'word', word: 'goat_home' }, { t: 'follow', pack: 'goat_home', who: 'been' }] }] }, { on: 'enter:sight', do: [{ t: 'wait', ms: 6000 }, { t: 'follow', pack: 'goat_home' }] },
  { on: 'enter:steps', do: [{ t: 'if', not: 'goat_home', do: [{ t: 'word', word: 'goat_out' }] }] }, { on: 'gone:goat_home', do: [{ t: 'word', word: 'goat_out' }] },
  { on: 'clock:bell:go', do: [
    { t: 'if', has: 'goat_home+enter:vines', do: [{ t: 'gone', pack: 'goat_home', unseen: true }] },
    { t: 'if', has: 'use:scratch_vines', do: [{ t: 'gone', pack: 'goat_vines', unseen: true }], else: [{ t: 'if', has: 'goat_out+enter:town', do: [{ t: 'gone', pack: 'goat_vines', unseen: true }] }] },
    { t: 'if', has: 'use:scratch_lane', do: [{ t: 'gone', pack: 'goat_lane', unseen: true }], else: [{ t: 'if', has: 'gone:goat_vines+enter:causeway', do: [{ t: 'gone', pack: 'goat_lane', unseen: true }] }] },
    { t: 'if', has: 'use:scratch_halt', do: [{ t: 'gone', pack: 'goat_halt', unseen: true }], else: [{ t: 'if', has: 'goat_in', do: [{ t: 'gone', pack: 'goat_halt', unseen: true }, { t: 'gone', pack: 'goat_lane', unseen: true }, { t: 'gone', pack: 'goat_vines', unseen: true }] }] },
  ] },
  ...['gone:goat_halt', 'enter:cloister', 'enter:refectory', 'enter:slype', 'enter:washing'].map((on): Rule => ({ on, do: [{ t: 'word', word: 'goat_in' }] })),
  // It gets up, and one sees what it has been lying on. Whoever has met it everywhere has it with him from now on.
  { on: 'use:scratch_bed', do: [{ t: 'follow', pack: 'goat_bed' }, { t: 'if', has: 'use:scratch_vines+use:scratch_lane+use:scratch_halt', do: [{ t: 'follow', pack: 'goat_bed', who: 'use:scratch_bed' }] }] },
  { on: 'enter:cloister', do: [{ t: 'oneOf', acts: [[{ t: 'wait', ms: 5000 }, { t: 'voice', at: 'dorter', m: 60, text: 'Somewhere in this house somebody is asleep, and snores.' }], [], []] }] },
  // ── Who walks alone ──
  { on: 'beside:last', do: [{ t: 'say', by: 'at_the_door', last: true, text: 'You\'re late.' }] }, { on: 'beside:last_mere', do: [{ t: 'say', by: 'procession', last: true, text: 'Mind the edge.' }] },
  { on: 'clock:bell:go', do: [{ t: 'oneOf', acts: [[{ t: 'wait', ms: 3000 }, { t: 'say', by: 'procession', last: true, text: 'Keep up, Martin.' }], [], [], [], []] }] },
  // ── The song ──
  { on: 'clock:chant:hold', do: [{ t: 'if', not: 'boss:precentor:down', do: [{ t: 'face', packs: ['aisle_south', 'aisle_north'], mark: 'last_stall', ms: 1900 }] }] },
  { on: 'use:last_stall', do: [{ t: 'if', not: 'boss:precentor:down', do: [{ t: 'clock', id: 'song', to: 'verse', run: true }] }] },
  { on: 'clock:song:rest', do: [{ t: 'face', packs: ['aisle_south', 'aisle_north'], mark: 'last_stall', ms: 2200 }] }, { on: 'clock:song:tail', do: [{ t: 'say', by: 'precentor', text: 'From the top.' }] },
  { on: 'clock:song:lost', do: [{ t: 'say', by: 'precentor', text: 'That is not him.' }, { t: 'wait', ms: 1500 }, ...HUSH, { t: 'rouse', packs: ['precentor'] }] }, { on: 'boss:precentor:start', do: HUSH },
  { on: 'use:rest', do: [{ t: 'clock', id: 'song', to: 'whole', run: true }] },
  { on: 'clock:song:close', do: [{ t: 'say', by: 'precentor', text: 'That will be all. Good night, Brother Martin.' }, { t: 'wait', ms: 5000 }, ...HUSH, { t: 'peace', boss: 'precentor' }] },
  { on: 'boss:precentor:peace', do: [{ t: 'truce' }, { t: 'gate', id: 'great_door', open: true }] },
  // ── The count ──
  { on: 'clock:count:tally', do: [COUNTS('…thirty-eight. Thirty-nine.')] }, { on: 'clock:count:forty', do: [COUNTS('Forty.')] }, { on: 'clock:count:again', do: [COUNTS('Again.')] },
  { on: 'enter:undercroft', do: [{ t: 'if', has: 'boss:precentor:peace', do: [{ t: 'word', word: 'counted' }, { t: 'clock', id: 'bell', to: 'toll', run: false }, { t: 'wait', ms: 1500 }, { t: 'voice', at: 'bell', m: 60, text: 'Thirty-nine. Forty.' }, { t: 'wait', ms: 4500 }, { t: 'voice', at: 'bell', m: 60, text: 'And from above, one voice: …forty-one.' }] }] },
  { on: 'boss:abbot:start', do: [{ t: 'if', has: 'boss:precentor:peace', do: [{ t: 'wait', ms: 1200 }, { t: 'say', text: 'Forty-one. Then it is full. Then why am I still holding it?' }] }] },
  { on: 'use:bell_again', do: [{ t: 'clock', id: 'after', to: 'stroke', run: true }, { t: 'wait', ms: 6500 }, { t: 'banner', text: 'Forty-two' }] },
  { on: 'use:novice', do: [{ t: 'voice', at: 'sight', m: 14, text: '“I could hear it finish.”' }] },
];

/** What lies in the bodies and boxes. The tables, and everything in them that has a name, are in items/tables.ts and items/uniques/abbey.ts. */
const piecesOf = (...places: readonly string[]): string[] => ['abbey_choir', 'abbey_eel', 'abbey_warden'].flatMap((s) => places.map((p) => `${s}_${p}`));
/** What each of them has of his own. Who sees how much of it: dungeons/spoils.ts. */
export const LOOT: DungeonDef['loot'] = {
  dungeon_trash: { kind: 'pack', named: ['gull_ring', 'verger_key', 'cold_votive'], level: 0, coins: [0, 0] },
  gudgeon: { kind: 'boss', named: ['bilge_axe', 'penitent_drape', 'gull_ring', 'reed_quiver', 'cantor_wand', ...piecesOf('hands', 'waist', 'feet')], level: 12, coins: [240, 420], goods: [['pearl', 0.8], ['potion', 0.6]] },
  scrivener: { kind: 'boss', named: ['sexton_spade', 'verger_key', 'drowned_rosary', 'cold_votive', ...piecesOf('legs', 'waist', 'hands')], level: 12, coins: [260, 440], goods: [['potion', 0.6]] },
  precentor: { kind: 'boss', named: ['wet_psalter', 'compline', 'tidewrack', 'drowned_rosary', ...piecesOf('head', 'feet', 'legs')], level: 13, coins: [280, 460], goods: [['potion', 0.7]] },
  cellarer: { kind: 'boss', named: ['bung_hammer', 'stave_bow', 'tapsters_staff', 'cellar_key', 'bilge_axe', 'penitent_drape'], level: 13, coins: [420, 700], goods: [['stew', 1], ['might', 0.6], ['bark', 0.6]] },
  abbot: { kind: 'last', named: ['compline', 'drowned_shepherd', 'tidewrack', 'sanctuary_door', 'wet_psalter', 'drowned_rosary', ...piecesOf('head', 'legs', 'chest', 'shoulders')], level: 14, coins: [600, 950], goods: [['coinage', 1], ['potion', 1]] },
  chest: { kind: 'chest', level: 11, coins: [120, 260], goods: [['potion', 0.7], ['trout', 0.6], ['trinket', 0.5]] },
  hoard: { kind: 'hoard', named: ['orla_shoes', 'inkwell', 'cold_votive', 'gull_ring'], level: 14, coins: [500, 900], goods: [['coinage', 1], ['trinket', 1]] },
  page: { kind: 'hoard', sure: ['the_rest'], level: 14, coins: [0, 0] },
  reliquary: { kind: 'hoard', named: ['orla_token'], level: 13, coins: [200, 300], goods: [['bark', 1], ['swift', 1]] },
};
