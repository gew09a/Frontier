import type { Act, BossDef, DungeonDef, FixtureDef, HazardDef, HazardRun, PackDef, Rule } from '../types.ts';

/** Who is on duty, what they do, and what follows from it. */

const N = Math.PI, S = 0, E = Math.PI / 2, W = -Math.PI / 2;

// One group at a time. What a boss is going to ask is asked before by somebody small.
export const PACKS: readonly PackDef[] = [
  // Admissions: leaps to step out of, and a blow in front.
  { id: 'front_desk', room: 'admissions', x: 0, z: 79, yaw: S, members: [{ enemy: 'silk_stitcher', dx: 0, dz: 0 }, { enemy: 'silk_bobbin', dx: 1.8, dz: 1 }, { enemy: 'silk_bobbin', dx: -1.8, dz: 0.8 }, { enemy: 'silk_bobbin', dx: 0.6, dz: -1.8, from: 2 }, { enemy: 'silk_swaddler', dx: -1, dz: -2, from: 3 }, { enemy: 'silk_stitcher', dx: 2.6, dz: -1, from: 3 }, { enemy: 'silk_probationer', dx: -2.8, dz: 0.4, from: 4 }] },
  // The waiting room: circles that slow, a dose to break, and one who lifts.
  { id: 'next_please', room: 'waiting', x: 0, z: 64.6, yaw: S, members: [{ enemy: 'silk_swaddler', dx: 0, dz: 0 }, { enemy: 'silk_stitcher', dx: 1.8, dz: 0.8 }, { enemy: 'silk_bobbin', dx: -1.8, dz: 0.6 }, { enemy: 'silk_bobbin', dx: 0.6, dz: 1.8, from: 2 }, { enemy: 'silk_bobbin', dx: -1, dz: -1.6, from: 3 }, { enemy: 'silk_dresser', dx: 1.4, dz: -1.6, from: 3 }, { enemy: 'silk_stitcher', dx: -2.6, dz: 1.6, from: 4 }] },
  { id: 'sit_here', room: 'waiting', x: -7.4, z: 53.4, yaw: S, members: [{ enemy: 'silk_dresser', dx: 0, dz: 0 }, { enemy: 'silk_stitcher', dx: 1.6, dz: 1 }, { enemy: 'silk_bobbin', dx: -1.2, dz: 1.4, from: 2 }, { enemy: 'silk_swaddler', dx: -1.4, dz: -1, from: 3 }, { enemy: 'silk_stitcher', dx: 0.4, dz: 2.4, from: 3 }, { enemy: 'silk_probationer', dx: 2.6, dz: -0.8, from: 4 }] },
  { id: 'or_there', room: 'waiting', x: 6.6, z: 53.2, yaw: S, members: [{ enemy: 'silk_probationer', dx: 0, dz: 0 }, { enemy: 'silk_bobbin', dx: 1.6, dz: 1 }, { enemy: 'silk_bobbin', dx: -1.2, dz: 1.2 }, { enemy: 'silk_dresser', dx: 1.4, dz: -1.4, from: 3 }, { enemy: 'silk_probationer', dx: -1.6, dz: -0.8, from: 4 }, { enemy: 'silk_swaddler', dx: 0.2, dz: -2.6, from: 4 }] },
  // Upstairs in the laundry: the dose that must not be taken, then the curtain.
  { id: 'folding', room: 'loft', x: -11.6, z: -2.6, yaw: E, members: [{ enemy: 'silk_dresser', dx: 0, dz: 0 }, { enemy: 'silk_stitcher', dx: -1.8, dz: 1 }, { enemy: 'silk_bobbin', dx: -1, dz: -1.6 }, { enemy: 'silk_swaddler', dx: 1.6, dz: -1.4, from: 3 }, { enemy: 'silk_dresser', dx: -0.4, dz: -3.2, from: 3 }, { enemy: 'silk_stitcher', dx: -2.8, dz: -0.6, from: 4 }] },
  // Scrubbing up.
  { id: 'scrub', room: 'theatre', x: 26, z: 3, yaw: W, members: [{ enemy: 'silk_probationer', dx: 0, dz: 0 }, { enemy: 'silk_swaddler', dx: 2, dz: 0.8 }, { enemy: 'silk_bobbin', dx: 0.6, dz: -1.8 }, { enemy: 'silk_dresser', dx: 2.4, dz: -1.2, from: 3 }, { enemy: 'silk_probationer', dx: -0.8, dz: 1.8, from: 3 }] },
  // In the sun.
  { id: 'sun_walk', room: 'sun', x: 30, z: 35, members: [{ enemy: 'silk_probationer', dx: 0, dz: 0 }, { enemy: 'silk_dresser', dx: 0, dz: 0 }, { enemy: 'silk_bobbin', dx: 0, dz: 0, from: 2 }, { enemy: 'silk_stitcher', dx: 0, dz: 0, from: 3 }, { enemy: 'silk_bobbin', dx: 0, dz: 0, from: 4 }, { enemy: 'silk_stitcher', dx: 0, dz: 0, from: 4 }], path: [[29.6, 34], [31, 44]] },
  { id: 'sun_porter', room: 'sun', x: 46, z: 41.6, yaw: N, members: [{ enemy: 'silk_porter', dx: 0, dz: 0 }, { enemy: 'silk_bobbin', dx: 2, dz: 0.4 }, { enemy: 'silk_bobbin', dx: 0.4, dz: 2 }, { enemy: 'silk_swaddler', dx: -2, dz: 1, from: 2 }, { enemy: 'silk_dresser', dx: -1.6, dz: -1.8, from: 5 }] },
  { id: 'tea_break', room: 'ante', x: 34, z: 54.6, yaw: N, members: [{ enemy: 'silk_dresser', dx: 0, dz: 1.2 }, { enemy: 'silk_probationer', dx: -1.4, dz: -0.4 }, { enemy: 'silk_bobbin', dx: 1.6, dz: 0 }, { enemy: 'silk_stitcher', dx: 1.4, dz: -1.4, from: 2 }, { enemy: 'silk_swaddler', dx: 0, dz: 2.6, from: 3 }, { enemy: 'silk_probationer', dx: 0, dz: -2.4, from: 4 }] },
  { id: 'office_door', room: 'ante', x: 40, z: 64, yaw: N, members: [{ enemy: 'silk_swaddler', dx: 0, dz: 1.4 }, { enemy: 'silk_stitcher', dx: -1.4, dz: -0.4 }, { enemy: 'silk_probationer', dx: 1.6, dz: -0.4, from: 2 }, { enemy: 'silk_bobbin', dx: 0, dz: -1.8 }, { enemy: 'silk_dresser', dx: 0.4, dz: 2.6, from: 3 }, { enemy: 'silk_stitcher', dx: -2.6, dz: 0.8, from: 3 }, { enemy: 'silk_probationer', dx: 2.8, dz: 1.4, from: 4 }] },
];

export const FIXTURES: readonly FixtureDef[] = [
  { id: 'exit', kind: 'exit', name: 'Under the Fall', x: 0.2, z: 92, yaw: N, verb: 'Leave the ravine', ms: 0, again: true },
  { id: 'way_out', kind: 'exit', name: 'The Way Out Over the Fall', x: 45.6, z: 100.4, yaw: N, verb: 'Climb out with them', ms: 0, again: true, waits: 'boss:matron:down' },
  { id: 'chest_waiting', kind: 'chest', name: 'Umbrella Stand', x: 11.2, z: 57.8, yaw: W, verb: 'Look inside', ms: 1600, loot: 'chest', needs: 'pack:or_there:down', else: 'Not while they are looking.' },
  { id: 'chest_linen', kind: 'chest', name: 'Lost Property', x: -14, z: 2, yaw: E, verb: 'Look through it', ms: 1600, loot: 'chest', needs: 'boss:litter:down', else: 'It is still being tidied.' },
  { id: 'chest_bay', kind: 'chest', name: 'His Bedside Table', x: 73.6, z: 36, yaw: W, verb: 'Open the drawer', ms: 1600, loot: 'bay_chest', waits: 'boss:long_patient:down' },
  { id: 'chest_hoard', kind: 'chest', name: 'Personal Effects', x: 25, z: 94, yaw: 2, verb: 'Open the cupboard', ms: 1800, loot: 'hoard', waits: 'boss:matron:down' },
  { id: 'book_board', kind: 'book', name: 'The Board', x: 5.6, z: 73.6, yaw: S, verb: 'Read the board', ms: 0, again: true, text: 'Admitted, eleven. Discharged. Somebody has ruled the second column with great care, and there is nothing in it.' },
  { id: 'book_ward', kind: 'book', name: 'Night Book', x: 6, z: 43.6, yaw: N, verb: 'Read the night book', ms: 0, again: true, text: 'Bed four, slept. Bed five, slept. Bed six said that he was quite well and wished to go home. Settled him. Bed six, slept.' },
  { id: 'book_laundry', kind: 'book', name: 'Laundry List', x: -14.6, z: -14, yaw: E, verb: 'Read the list', ms: 0, again: true, text: 'Sheets, four hundred. Pillows, moss, forty. Shirts, not ours, eleven: washed, mended at the elbow, no longer required.' },
  { id: 'book_theatre', kind: 'book', name: 'Theatre Notes', x: 48.6, z: 5.4, yaw: W, verb: 'Read the notes', ms: 0, again: true, text: 'Leg, good. Leg, good. Leg, good. There was nothing the matter with any of them. One likes to be sure.' },
  { id: 'book_chart', kind: 'book', name: 'A Chart', x: 58.4, z: 27.6, yaw: 0.7, verb: 'Read the chart', ms: 0, again: true, text: 'Large. Came in with a thorn. The thorn was out by Tuesday. That was three years ago. Asks whether there is any more of the broth.' },
];

export const HAZARDS: readonly HazardDef[] = [
  { id: 'bed_check', name: 'Bed Check', school: 'nature', shape: { k: 'arm', len: 17, thick: 1.5 }, hurt: 0.28, look: 'light' },
  { id: 'spool', name: 'The Great Bobbin', school: 'physical', shape: { k: 'disc', r: 1.9 }, hurt: 0.42, shove: 2.4, aura: 'silk_wrap', look: 'barrel' },
  { id: 'scrub_water', name: 'Scrubbing the Floor', school: 'frost', shape: { k: 'ring', from: 2.4, to: 17, thick: 0.9 }, hurt: 0.3, jump: true, look: 'toll' },
];

const check = (turns: number, arms: readonly number[] = [0, 1]): Act => ({ t: 'hazard', runs: arms.map((i) => ({ hazard: 'bed_check', at: i ? 'rounds_1' : 'rounds_0', turns, seconds: 10, warnMs: 2300 })) });
const spools = (free: readonly number[], delayMs = 0): HazardRun[] => [0, 1, 2, 3, 4].filter((i) => !free.includes(i)).map((i) => ({ hazard: 'spool', at: `spool_${i}`, to: `reel_${i}`, seconds: [4.4, 4, 3.8], warnMs: 2200, delayMs: delayMs + (i % 2) * 260 }));
const wave = (at: string, delayMs = 0): HazardRun => ({ hazard: 'scrub_water', at, seconds: 3.4, warnMs: 1700, delayMs });
const cut = (...at: string[]): Act => ({ t: 'warn', abil: 'e_first_incision', at });
const CUTS: Act = { t: 'oneOf', acts: [[cut('cut_a')], [cut('cut_b')], [cut('cut_c')], [cut('cut_d')]] };
const TWO_CUTS: Act = { t: 'oneOf', acts: [[cut('cut_a', 'cut_b')], [cut('cut_c', 'cut_d')], [cut('cut_a', 'cut_d')], [cut('cut_b', 'cut_c')]] };
const drops = (r: number): string[] => [0, 1, 2, 3, 4].map((c) => `drop_${r}${c}`);
const WATER: Act = { t: 'oneOf', acts: [[0, 1], [1, 2], [0, 2]].map((rs) => [{ t: 'warn', abil: 'e_visiting_over', at: rs.flatMap(drops) } as const]) };
const dark = (mark: string): Act[] => [{ t: 'say', text: 'Lamps out. It is past nine.' }, { t: 'aura', aura: 'lights_out', on: 'boss' }, { t: 'summon', enemy: 'lamp_moth', count: 1, at: [mark] }];

export const BOSSES: readonly BossDef[] = [
  {
    // In the dark there is not much one can do to her. Whoever has the lamp has to be made to put it down.
    id: 'night_sister', enemy: 'night_sister', room: 'ward', x: 0, z: 27, yaw: S, seals: ['ward_sheet'], pace: [0.76, 0.7, 0.6], enrageMs: [440_000, 350_000, 310_000], loot: 'night_sister',
    phases: [
      { below: 1, every: [{ ms: [26_000, 21_000, 19_000], first: 11_000, do: [{ t: 'say', text: 'Bed check.' }, check(0.9)] }] },
      { below: 0.7, enter: dark('lamp_w'), every: [{ ms: [24_000, 19_000, 17_000], first: 14_000, do: [check(-0.9)] }] },
      { below: 0.35, enter: dark('lamp_e'), every: [{ ms: [21_000, 17_000, 15_000], first: 12_000, do: [check(1)] }] },
    ],
  },
  {
    id: 'litter', enemy: 'litter', room: 'loft', x: 0, z: -13, yaw: S, seals: [], pace: [0.8, 0.58, 0.52], enrageMs: [440_000, 350_000, 310_000], loot: 'litter',
    phases: [
      { below: 1, every: [{ ms: [16_000, 13_000, 15_000], first: 8000, do: [{ t: 'oneOf', acts: [[1], [2], [3], [1, 3]].map((f) => [{ t: 'hazard', runs: spools(f.length > 1 ? f : [f[0]!, f[0]! + 1]) } as const]) }] }] },
      { below: 0.6, enter: [{ t: 'say', text: 'Something small begins to pick you up by the edges.' }, { t: 'summon', enemy: 'silk_bobbin', count: [1, 3, 4], at: ['litter_w', 'litter_e', 'litter_s'] }], every: [{ ms: [15_000, 12_000, 14_000], first: 9000, do: [{ t: 'oneOf', acts: [[0, 1], [2, 3], [3, 4], [1, 2]].map((f) => [{ t: 'hazard', runs: spools(f) } as const]) }] }] },
      { below: 0.28, enter: [{ t: 'summon', enemy: 'silk_bobbin', count: [1, 2, 3], at: ['litter_e', 'litter_w', 'litter_s'] }], every: [{ ms: [15_000, 11_500, 13_000], first: 7000, do: [{ t: 'oneOf', acts: [[[0, 1], [3, 4]], [[3, 4], [1, 2]], [[2, 3], [0, 1]]].map(([a, b]) => [{ t: 'hazard', runs: [...spools(a!), ...spools(b!, 3200)] } as const]) }] }] },
    ],
  },
  {
    id: 'surgeon', enemy: 'surgeon', room: 'theatre', x: 37, z: -6, yaw: W, seals: ['theatre_sheet'], pace: [0.62, 0.46, 0.3], enrageMs: [440_000, 350_000, 310_000], loot: 'surgeon',
    phases: [
      { below: 1, every: [{ ms: [15_000, 8_500, 5_000], first: 8000, do: [{ t: 'say', text: 'First incision.' }, CUTS] }] },
      // At half he has the floor washed. It has to be clean.
      { below: 0.5, enter: [{ t: 'say', text: 'Nobody has wiped their feet.' }, { t: 'summon', enemy: 'silk_probationer', count: [0, 1, 1], at: ['cut_a', 'cut_c'] }, { t: 'go', mark: 'table', ms: 6500 }, { t: 'wait', ms: 700 }, { t: 'hazard', runs: [wave('table'), wave('table', 1900), wave('table', 3800)] }], every: [{ ms: [16_000, 9_000, 5_500], first: 11_000, do: [TWO_CUTS] }, { ms: [23_000, 13_000, 8_500], first: 18_000, do: [{ t: 'hazard', runs: [wave('table')] }] }] },
    ],
  },
  {
    id: 'long_patient', enemy: 'long_patient', room: 'bay', x: 66, z: 35, yaw: W, optional: true, seals: ['bay_sheet'], pace: [0.72, 0.5, 0.58], enrageMs: [460_000, 370_000, 330_000], loot: 'long_patient',
    phases: [
      { below: 1 },
      { below: 0.5, enter: [{ t: 'say', text: 'I am not at all well enough for this.' }, { t: 'summon', enemy: 'silk_swaddler', count: [1, 1, 2], at: ['bay_n', 'bay_s'] }], gapMs: [900, 1720] },
    ],
  },
  {
    id: 'matron', enemy: 'matron', room: 'office', x: 39, z: 88, yaw: N, last: true, seals: ['office_sheet'], pace: [0.92, 0.33, 0.3], enrageMs: [600_000, 460_000, 420_000], loot: 'matron',
    phases: [
      { below: 1, every: [{ ms: [20_000, 13_000, 12_000], first: 9000, do: [{ t: 'hazard', runs: [wave('chair')] }] }] },
      // Chart: down they come, and until they are seen to nothing gets through to her.
      { below: 0.66, enter: [{ t: 'say', text: 'Nobody leaves before they are well. Chart, please.' }, { t: 'aura', aura: 'nobody_leaves', on: 'boss' }, { t: 'summon', enemy: 'silk_bobbin', count: [2, 4, 5], at: ['chart_n', 'chart_e', 'chart_s', 'chart_w'] }], every: [{ ms: [19_000, 12_500, 11_500], first: 15_000, do: [{ t: 'hazard', runs: [wave('chair'), wave('chair', 1600)] }] }] },
      { below: 0.33, enter: [{ t: 'say', text: 'Visiting hours are over.' }, { t: 'water', pool: 'fall', level: 'wet', seconds: 4 }], every: [{ ms: [13_000, 10_500, 9500], first: 4000, do: [WATER] }, { ms: [21_000, 17_000, 15_000], first: 12_000, do: [{ t: 'hazard', runs: [wave('chair')] }] }] },
    ],
  },
];

export const RULES: readonly Rule[] = [
  { on: 'adds:lamp_moth:down', do: [{ t: 'unaura', aura: 'lights_out' }, { t: 'say', text: 'Who lit that?' }] },
  { on: 'boss:night_sister:down', do: [{ t: 'gate', id: 'stair_sheet', open: true }, { t: 'checkpoint', id: 'loft' }, { t: 'banner', text: 'The lamps come back on, one by one. Behind the last bed there is a stair' }] },
  { on: 'boss:litter:down', do: [{ t: 'gate', id: 'loft_sheet', open: true }, { t: 'checkpoint', id: 'theatre' }, { t: 'banner', text: 'The small ones look at you, and go back to their folding' }] },
  { on: 'boss:surgeon:down', do: [{ t: 'gate', id: 'sun_sheet', open: true }, { t: 'checkpoint', id: 'sun' }, { t: 'banner', text: 'A sheet falls. Up there the sun is shining' }] },
  { on: 'adds:silk_bobbin:down', do: [{ t: 'unaura', aura: 'nobody_leaves' }] },
  { on: 'boss:long_patient:down', do: [{ t: 'banner', text: '"Well, I suppose I could try the stairs"' }] },
  { on: 'boss:matron:down', do: [{ t: 'water', pool: 'fall', level: 'dry', seconds: 8 }, { t: 'banner', text: '"Twice a day. With water." All down the ward, people are looking for their shoes' }] },
];

const piecesOf = (...places: readonly string[]): string[] => ['silk_gown', 'silk_warden', 'silk_plate'].flatMap((s) => places.map((p) => `${s}_${p}`));
/** What each of them has of their own. Who sees how much of it: dungeons/spoils.ts. */
export const LOOT: DungeonDef['loot'] = {
  dungeon_trash: { kind: 'pack', named: ['wrist_label', 'moss_pillow', 'sleeping_drop'], level: 0, coins: [0, 0] },
  night_sister: { kind: 'boss', named: ['ninth_eye', 'dark_lantern', 'hush_dagger', 'rounds_cloak', 'wrist_label', ...piecesOf('hands', 'waist', 'feet')], level: 18, coins: [440, 720], goods: [['potion', 0.6]] },
  litter: { kind: 'boss', named: ['bobbin_mace', 'thread_quiver', 'rounds_cloak', 'moss_pillow', ...piecesOf('legs', 'waist', 'hands')], level: 18, coins: [460, 740], goods: [['potion', 0.6]] },
  surgeon: { kind: 'boss', named: ['left_scissor', 'chalk_line', 'steady_hand', 'suture_bow', 'sleeping_drop', ...piecesOf('head', 'feet', 'legs')], level: 19, coins: [480, 780], goods: [['potion', 0.7]] },
  long_patient: { kind: 'boss', named: ['bed_post', 'visitors_ring', 'last_of_broth', 'moss_pillow'], level: 19, coins: [680, 1020], goods: [['pearl', 1], ['might', 0.6], ['bark', 0.6]] },
  matron: { kind: 'last', named: ['both_blades', 'dosage', 'ward_round', 'white_cap', 'screen_door', 'ninth_eye', ...piecesOf('head', 'legs', 'chest', 'shoulders')], level: 19, coins: [1000, 1620], goods: [['coinage', 1], ['potion', 1]] },
  chest: { kind: 'chest', level: 17, coins: [220, 460], goods: [['potion', 0.7], ['stew', 0.6], ['trinket', 0.5]] },
  bay_chest: { kind: 'chest', level: 18, coins: [300, 560], goods: [['pearl', 1], ['potion', 0.7]] },
  hoard: { kind: 'hoard', named: ['corwins_shoes', 'visitors_ring', 'sleeping_drop', 'wrist_label'], level: 19, coins: [840, 1470], goods: [['coinage', 1], ['trinket', 1]] },
};
