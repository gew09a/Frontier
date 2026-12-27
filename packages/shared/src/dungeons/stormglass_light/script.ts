import type { Act, BossDef, DungeonDef, FixtureDef, HazardDef, HazardRun, PackDef, PackMember, Rule } from '../types.ts';

/** What is out of its bottle, and what follows from it. Whoever comes in company finds a few more on each floor. */

const N = Math.PI, S = 0, E = Math.PI / 2, W = -Math.PI / 2;
const m = (enemy: PackMember['enemy'], dx = 0, dz = 0, from?: number): PackMember => ({ enemy, dx, dz, ...(from ? { from } : {}) });

export const PACKS: readonly PackDef[] = [
  // The step: things that hop, and what a line looks like.
  { id: 'doormat', room: 'step', x: 0, z: 63.6, yaw: S, members: [m('gale_breeze'), m('gale_breeze', 1.8, 0.8), m('gale_squall', -1.4, -1), m('gale_breeze', -2.2, 0.8, 2), m('gale_squall', 0.4, 1.8, 3), m('gale_squall', 2, -1.4, 5)] },
  { id: 'washing_day', room: 'racks', x: 0, z: 50.6, yaw: S, members: [m('gale_squall'), m('gale_breeze', 1.8, 0.8), m('gale_breeze', -1.8, 0.6), m('gale_squall', 0.6, -1.8, 2), m('gale_harpy', -1.4, -1.6, 3), m('gale_squall', 2.4, -1, 5)] },
  { id: 'open_window', room: 'racks', x: -7, z: 39.6, yaw: S, members: [m('gale_harpy'), m('gale_squall', 1.6, 1), m('gale_squall', -1.2, 1.4), m('gale_breeze', 0.4, 2, 2), m('gale_breeze', -2.4, -0.4, 3), m('gale_squall', 1.6, -1, 5)] },
  { id: 'top_shelf', room: 'racks', x: 7.4, z: 39.4, yaw: S, members: [m('gale_squall'), m('gale_squall', 1.4, 1.6), m('gale_breeze', -1.4, 1.2), m('gale_squall', 0.2, 2.4, 3), m('gale_harpy', -1.2, -1.4, 3), m('gale_breeze', 1.8, -0.8, 5)] },
  // Fog, and then what is in the fog.
  { id: 'two_pints', room: 'labels', x: 39, z: -2, yaw: W, members: [m('gale_fog'), m('gale_squall', -1.6, 1), m('gale_fog', 1.6, -1, 2), m('gale_squall', 0.2, 2, 3), m('gale_breeze', -1, -1.6, 3), m('gale_harpy', 1.8, 1.2, 5)] },
  { id: 'half_a_pint', room: 'labels', x: 43.6, z: 10.4, yaw: W, members: [m('gale_fog'), m('gale_harpy', 1.4, 1.2), m('gale_breeze', -1.6, 0.8), m('gale_squall', -2.6, -0.8, 2), m('gale_fog', 0.4, -1.8, 3), m('gale_breeze', -1, 2, 5)] },
  // The kitchen. He never comes down for it.
  { id: 'at_table', room: 'kitchen', x: 78.2, z: 41.2, yaw: N, members: [m('gale_harpy'), m('gale_breeze', -1.6, -0.6), m('gale_fog', 1.6, 0.4), m('gale_hail', 0.4, 1.4, 2), m('gale_hail', 1.8, -1.2, 5)] },
  { id: 'one_dozen', room: 'hail', x: 80, z: 7.4, yaw: S, members: [m('gale_hail'), m('gale_hail', -1.8, -0.8), m('gale_breeze', 1.6, -0.8), m('gale_harpy', 0.2, -2, 3), m('gale_squall', 2, 1, 5)] },
  { id: 'to_be_called_for', room: 'hail', x: 67, z: 8.6, yaw: S, members: [m('gale_fog'), m('gale_hail', 1.6, 0.6), m('gale_breeze', -1.6, 0.6), m('gale_squall', 0.4, -1.8, 2), m('gale_harpy', -1.6, -1.4, 3), m('gale_hail', 2, -1.4, 5)] },
  { id: 'five_seconds', room: 'hail', x: 75.4, z: -2.6, yaw: S, members: [m('gale_thunder'), m('gale_breeze', 2, 0.4), m('gale_breeze', -0.8, 2, 2), m('gale_squall', -2, 0.6, 3), m('gale_fog', 0, -1.8, 5)] },
  { id: 'spare_lenses', room: 'lamp', x: 74.4, z: -23.4, yaw: S, members: [m('gale_squall'), m('gale_hail', 1.8, -0.4), m('gale_harpy', -1.8, -0.6, 2), m('gale_breeze', 0, 1.6, 2), m('gale_hail', -0.6, 2.2, 3), m('gale_squall', 0.4, -2, 5)] },
];

export const FIXTURES: readonly FixtureDef[] = [
  { id: 'exit', kind: 'exit', name: 'The Door', x: 0.2, z: 75.6, yaw: N, verb: 'Go back outside', ms: 0, again: true },
  { id: 'way_out', kind: 'exit', name: 'The Outside Ladder', x: 14.8, z: -42, yaw: E, verb: 'Climb down', ms: 0, again: true, waits: 'boss:rowan_night:down' },
  { id: 'chest_shelf', kind: 'chest', name: 'Bottom Shelf', x: 11.4, z: 46.4, yaw: W, verb: 'Look behind the bottles', ms: 1600, loot: 'chest', needs: 'pack:top_shelf:down', else: 'Something on the top shelf rattles.' },
  { id: 'chest_dinner', kind: 'chest', name: 'The Bread Bin', x: 81.6, z: 30.4, yaw: W, verb: 'Look inside', ms: 1600, loot: 'chest', needs: 'pack:at_table:down', else: 'Not while they are at table.' },
  { id: 'chest_bottles', kind: 'chest', name: 'The One He Kept', x: 109, z: 42, yaw: W, verb: 'Take it down', ms: 1600, loot: 'bottle_chest', waits: 'boss:gale_cut:down' },
  { id: 'chest_glass', kind: 'chest', name: 'What Was Left in the Glass', x: 30, z: -50, yaw: S, verb: 'Look among the pieces', ms: 1800, loot: 'hoard', waits: 'boss:rowan_night:down' },
  { id: 'book_shelf', kind: 'book', name: 'Labels', x: -11.6, z: 50, yaw: E, verb: 'Read the labels', ms: 0, again: true, text: 'Breeze, good for drying. Breeze, good for kites. Breeze, no good for anything, but she did like it.' },
  { id: 'book_order', kind: 'book', name: 'Order Book', x: 49, z: 2, yaw: W, verb: 'Read the orders', ms: 0, again: true, text: 'Squall, small, Thursday. Squall, small, Thursday. Squall, small, Thursday. In another ink: they said that nobody was ever hurt.' },
  { id: 'book_note', kind: 'book', name: 'A Note Under a Plate', x: 79, z: 28.2, yaw: S, verb: 'Read the note', ms: 0, again: true, text: 'Dad. It is only turnip, I know you do not like swede. You need not say anything. Just leave the plate out if you are well. M.' },
  { id: 'book_log', kind: 'book', name: 'The Log', x: 62.6, z: -42, yaw: 2.2, verb: 'Read the log', ms: 0, again: true, text: 'Wind south-west, eleven. One boat out, one back. The next page has the same date. So have all the others.' },
];

export const HAZARDS: readonly HazardDef[] = [
  { id: 'hats', name: 'Everything That Was Not Tied Down', school: 'arcane', shape: { k: 'ring', from: 2, to: 16, thick: 0.9 }, hurt: 0.3, jump: true, look: 'pages' },
  { id: 'fog_bank', name: 'A Bank of It', school: 'frost', shape: { k: 'bar', w: 13, d: 2.2 }, hurt: 0.32, aura: 'gale_damp', look: 'tide' },
  { id: 'between_them', name: 'What Stands Between the Two', school: 'arcane', shape: { k: 'arm', len: 13, thick: 1.3 }, hurt: 0.35, look: 'light' },
  { id: 'great_beam', name: 'The Great Beam', school: 'holy', shape: { k: 'arm', len: 17, thick: 1.6 }, hurt: 0.32, look: 'light' },
  { id: 'gust', name: 'From the South-West', school: 'frost', shape: { k: 'bar', w: 9.6, d: 1.8 }, hurt: 0.36, shove: 3, look: 'tide' },
];

const hats = (delayMs = 0): HazardRun => ({ hazard: 'hats', at: 'nan_mid', seconds: 3.6, warnMs: 1700, delayMs });
const bank = (side: 'wn' | 'ws' | 'en' | 'es', delayMs = 0): HazardRun => ({ hazard: 'fog_bank', at: `bank_${side}`, to: `bank_${side}_to`, seconds: 5.4, warnMs: 2200, delayMs });
const BANK: Act = { t: 'oneOf', acts: (['wn', 'ws', 'en', 'es'] as const).map((s) => [{ t: 'hazard', runs: [bank(s)] } as const]) };
const TWO_BANKS: Act = { t: 'oneOf', acts: ([['wn', 'es'], ['ws', 'en'], ['es', 'wn'], ['en', 'ws']] as const).map(([a, b]) => [{ t: 'hazard', runs: [bank(a), bank(b, 3600)] } as const]) };
const between = (turns: number, seconds: number): Act => ({ t: 'hazard', runs: ['rod', 'rod_back'].map((at) => ({ hazard: 'between_them', at, turns, seconds, warnMs: 2300 })) });
const beam = (turns: number, ...at: string[]): Act => ({ t: 'hazard', runs: at.map((a) => ({ hazard: 'great_beam', at: a, turns, seconds: 9.5, warnMs: 2400 })) });
const gust = (side: 'w' | 'n', free: number, delayMs = 0): HazardRun[] => [0, 1, 2].filter((i) => i !== free).map((i) => ({ hazard: 'gust', at: `gust_${side}${i}`, to: `gust_${side}${i}_to`, seconds: 4.6, warnMs: 2300, delayMs }));
const GUST: Act = { t: 'oneOf', acts: (['w', 'n'] as const).flatMap((s) => [0, 1, 2].map((f) => [{ t: 'hazard', runs: gust(s, f) } as const])) };
const BOLTS: Act = { t: 'oneOf', acts: [['0', '2', '4', '5'], ['1', '3', '4', '6'], ['0', '3', '2', '6'], ['1', '4', '5', '3']].map((b) => [{ t: 'warn', abil: 'e_rowan_bolt', at: b.map((k) => `bolt_${k}`), staggerMs: 260 } as const]) };
/** Twice it draws breath. */
const LULL: readonly Act[] = [{ t: 'go', mark: 'glass', ms: 6500 }, { t: 'banner', text: 'Dead calm. Somewhere below a man is counting strokes, quite cheerfully' }, { t: 'aura', aura: 'gale_lull', on: 'players' }];

/** Whoever comes in company meets what it blew in on the way. Nobody alone does. */
const STRAYS: Act = { t: 'summon', enemy: 'gale_squall', count: [0, 0, 1], at: ['bolt_4'] };

export const BOSSES: readonly BossDef[] = [
  {
    // She is in five places at once, and in none of them for long.
    id: 'little_nan', enemy: 'little_nan', room: 'nan', x: 0, z: 5, yaw: S, seals: ['nan_door'], pace: [1, 0.6, 0.66], enrageMs: [420_000, 340_000, 300_000], loot: 'little_nan',
    phases: [
      { below: 1, every: [{ ms: [21_000, 13_500, 14_000], first: 10_000, do: [{ t: 'hazard', runs: [hats()] }] }] },
      { below: 0.55, enter: [{ t: 'say', text: 'There is a giggle, from three corners.' }, { t: 'aura', aura: 'gale_scattered', on: 'boss' }, { t: 'summon', enemy: 'nan_bit', count: [2, 5, 7], at: ['bit_n', 'bit_e', 'bit_s'] }], every: [{ ms: [18_000, 12_000, 12_000], first: 14_000, do: [{ t: 'hazard', runs: [hats(), hats(1700)] }] }] },
    ],
  },
  {
    // He never hits hard, and he never stops.
    id: 'long_wednesday', enemy: 'long_wednesday', room: 'wednesday', x: 40, z: 35, yaw: N, seals: ['wednesday_door'], pace: [1, 0.45, 0.4], enrageMs: [440_000, 350_000, 310_000], loot: 'long_wednesday',
    phases: [
      { below: 1, every: [{ ms: [17_000, 9_000, 8_000], first: 8000, do: [BANK] }] },
      { below: 0.5, enter: [{ t: 'say', text: 'It might clear up later. It might not.' }], every: [{ ms: [17_000, 9_000, 8_000], first: 7000, do: [TWO_BANKS] }] },
    ],
  },
  {
    // One of them can be hurt. The other makes sure that one is in the wrong place.
    id: 'gale_cut', enemy: 'gale_cut', room: 'bottles', x: 99, z: 37, yaw: W, optional: true, seals: ['bottle_door'], pace: [1, 0.38, 0.6], enrageMs: [440_000, 350_000, 310_000], loot: 'gale_cut',
    phases: [
      { below: 1, every: [{ ms: [31_000, 15_500, 17_500], first: 9000, do: [between(0.6, 9)] }] },
      { below: 0.7, enter: [{ t: 'say', text: 'Another cork goes.' }, { t: 'summon', enemy: 'gale_run', count: [1, 1, 2], at: ['run_at'] }], every: [{ ms: [27_500, 14_000, 16_000], first: 12_000, do: [between(-0.55, 8)] }] },
    ],
  },
  {
    // He does not want to hurt anybody. He wants everybody to go down again.
    id: 'hollis', enemy: 'hollis', room: 'lamp', x: 74.4, z: -38.6, yaw: S, seals: ['lamp_door'], pace: [1, 1, 1], enrageMs: [460_000, 370_000, 330_000], loot: 'hollis',
    phases: [
      { below: 1, enter: [{ t: 'say', text: 'You cannot be up here. It is not safe. It is not safe with me in it.' }], every: [{ ms: [21_000, 21_000, 21_500], first: 9000, do: [beam(0.9, 'lens')] }] },
      { below: 0.66, enter: [{ t: 'say', text: 'I only want to keep it in.' }], every: [{ ms: [21_000, 21_000, 21_500], first: 8000, do: [beam(-0.8, 'lens', 'lens_back')] }] },
      { below: 0.33, enter: [{ t: 'go', mark: 'stair_seat', ms: 5000 }, { t: 'say', text: 'What day is it? Please.' }], every: [{ ms: [20_000, 20_000, 20_000], first: 10_000, do: [beam(0.9, 'lens', 'lens_back')] }] },
    ],
  },
  {
    // It is only wind. There is a great deal of it.
    id: 'rowan_night', enemy: 'rowan_night', room: 'gallery', x: 30, z: -38, yaw: E, last: true, seals: ['gallery_door'], pace: [1, 0.3, 0.4], enrageMs: [560_000, 440_000, 400_000], loot: 'rowan_night',
    phases: [
      { below: 1, every: [{ ms: [16_000, 7_000, 7_000], first: 8000, do: [GUST] }] },
      { below: 0.66, enter: [...LULL, STRAYS], every: [{ ms: [11_000, 4_500, 5_000], first: 9000, do: [BOLTS] }, { ms: [22_000, 9_500, 9_500], first: 17_000, do: [GUST] }] },
      { below: 0.33, enter: [...LULL, STRAYS], every: [{ ms: [9_500, 4_000, 5_000], first: 8500, do: [BOLTS] }, { ms: [17_000, 7_000, 7_500], first: 15_000, do: [GUST] }] },
    ],
  },
];

export const RULES: readonly Rule[] = [
  { on: 'adds:nan_bit:down', do: [{ t: 'unaura', aura: 'gale_scattered' }, { t: 'say', text: 'She has got hold of herself.' }] },
  { on: 'boss:little_nan:down', do: [{ t: 'gate', id: 'fog_door', open: true }, { t: 'checkpoint', id: 'labels' }, { t: 'banner', text: 'A hat comes down, turning, and settles on the floor' }] },
  { on: 'boss:long_wednesday:down', do: [{ t: 'gate', id: 'kitchen_door', open: true }, { t: 'checkpoint', id: 'kitchen' }, { t: 'banner', text: 'It has stopped. One notices the quiet, and then how hungry one is' }] },
  { on: 'boss:gale_cut:down', do: [{ t: 'dismiss', enemy: 'gale_run' }, { t: 'banner', text: 'The corks go back in by themselves' }] },
  { on: 'boss:hollis:down', do: [{ t: 'gate', id: 'gallery_door', open: true }, { t: 'checkpoint', id: 'lamp' }, { t: 'banner', text: '"Is there any dinner left? She does it with turnip." He goes down, holding on to the rail' }] },
  { on: 'boss:rowan_night:down', do: [{ t: 'banner', text: 'The last window is open. The wind goes out past the Needles, and then there are stars' }] },
];

const piecesOf = (...places: readonly string[]): string[] => ['gale_oilcloth', 'gale_seaboot', 'gale_brass'].flatMap((s) => places.map((p) => `${s}_${p}`));
export const LOOT: DungeonDef['loot'] = {
  dungeon_trash: { kind: 'pack', named: ['cork_ring', 'small_squall', 'window_latch'], level: 0, coins: [0, 0] },
  little_nan: { kind: 'boss', named: ['somebodys_hat', 'nans_hatpin', 'cork_ring', 'window_latch', ...piecesOf('hands', 'waist', 'feet')], level: 21, coins: [520, 820], goods: [['potion', 0.6]] },
  long_wednesday: { kind: 'boss', named: ['ninth_day', 'fog_bell', 'wet_wool', 'small_squall', ...piecesOf('legs', 'waist', 'hands')], level: 21, coins: [540, 860], goods: [['potion', 0.6]] },
  gale_cut: { kind: 'boss', named: ['forked_blade', 'the_other_one', 'cork_ring'], level: 22, coins: [760, 1150], goods: [['pearl', 1], ['might', 0.6], ['bark', 0.6]] },
  hollis: { kind: 'boss', named: ['boat_hook', 'spare_lens', 'order_book', 'wet_wool', ...piecesOf('head', 'feet', 'legs')], level: 22, coins: [580, 920], goods: [['potion', 0.7]] },
  rowan_night: { kind: 'last', named: ['south_west_eleven', 'eight_years', 'lightning_glass', 'stroke_oar', 'storm_shutter', ...piecesOf('head', 'legs', 'chest', 'shoulders')], level: 22, coins: [1200, 1900], goods: [['coinage', 1], ['potion', 1]] },
  chest: { kind: 'chest', level: 20, coins: [260, 540], goods: [['potion', 0.7], ['stew', 0.6], ['trinket', 0.5]] },
  bottle_chest: { kind: 'chest', level: 21, coins: [360, 660], goods: [['pearl', 1], ['potion', 0.7]] },
  hoard: { kind: 'hoard', named: ['harbour_cap', 'small_squall', 'window_latch', 'cork_ring'], level: 22, coins: [980, 1700], goods: [['coinage', 1], ['trinket', 1]] },
};
