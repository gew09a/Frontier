import type { Act, BossDef, DungeonDef, FixtureDef, HazardDef, HazardRun, PackDef, Rule, TrapDef } from '../types.ts';
import { STONE } from './layout.ts';

/** Who stands where in the mill, what they do, and what follows from it. */

const N = Math.PI, S = 0, E = Math.PI / 2, W = -Math.PI / 2;

// One group at a time, for whoever comes alone as well; each room teaches what its boss is going to ask.
export const PACKS: readonly PackDef[] = [
  // The tally room: a blow to step out of, and somebody at a desk who has to be stopped writing.
  { id: 'tally_door', room: 'tally', x: 2.6, z: 51.4, yaw: S, members: [{ enemy: 'mill_hand', dx: 0, dz: 0 }, { enemy: 'mill_sweeper', dx: 1.8, dz: 0.8 }, { enemy: 'mill_sweeper', dx: -1.6, dz: 0.4 }, { enemy: 'mill_carrier', dx: 0.4, dz: -1.8, from: 3 }, { enemy: 'mill_hand', dx: -2, dz: -1.6, from: 5 }] },
  { id: 'tally_desks', room: 'tally', x: -7, z: 43.8, yaw: S, members: [{ enemy: 'mill_clerk', dx: 0, dz: 0 }, { enemy: 'mill_sweeper', dx: 2, dz: 1 }, { enemy: 'mill_hand', dx: -1.6, dz: 1.2 }, { enemy: 'mill_sweeper', dx: -2.6, dz: -0.6, from: 2 }, { enemy: 'mill_clerk', dx: 2.4, dz: -0.8, from: 5 }, { enemy: 'mill_hand', dx: 0.6, dz: 2.4, from: 3 }] },
  // The dry store: they carry, and they do not stop for anybody. Then those who let go of the rope.
  { id: 'store_carry', room: 'store', x: 34, z: 13.8, yaw: W, members: [{ enemy: 'mill_carrier', dx: 0, dz: 0 }, { enemy: 'mill_sweeper', dx: 1.8, dz: 1.2 }, { enemy: 'mill_carrier', dx: 0.6, dz: 2.6 }, { enemy: 'mill_hand', dx: 2.8, dz: -0.4, from: 3 }, { enemy: 'mill_clerk', dx: 4, dz: 1, from: 5 }] },
  { id: 'store_rope', room: 'store', x: 46.4, z: 23, yaw: W, members: [{ enemy: 'mill_rigger', dx: 0, dz: 0 }, { enemy: 'mill_rigger', dx: 1.8, dz: 1.6 }, { enemy: 'mill_rigger', dx: -0.6, dz: 2.2 }, { enemy: 'mill_carrier', dx: 1.2, dz: -1.8, from: 3 }, { enemy: 'mill_rigger', dx: -1.8, dz: -1.2, from: 5 }] },
  { id: 'store_bins', room: 'store', x: 36, z: 31, yaw: N, members: [{ enemy: 'mill_clerk', dx: 0, dz: 1 }, { enemy: 'mill_hand', dx: -1.4, dz: -0.6 }, { enemy: 'mill_sweeper', dx: 3, dz: 0.8 }, { enemy: 'mill_hand', dx: 1.6, dz: -0.6, from: 2 }, { enemy: 'mill_carrier', dx: -3, dz: 0.4, from: 3 }, { enemy: 'mill_rigger', dx: 0.2, dz: -2.4, from: 5 }] },
  // The bolting room: whoever sifts flour ought not to have a light by him.
  { id: 'bolters', room: 'bolting', x: 8.6, z: -16.8, yaw: E, members: [{ enemy: 'mill_sifter', dx: 0, dz: 0 }, { enemy: 'mill_sweeper', dx: 1.4, dz: 1.4 }, { enemy: 'mill_hand', dx: -1.6, dz: 1 }, { enemy: 'mill_sifter', dx: 0.6, dz: -1.8, from: 3 }, { enemy: 'mill_rigger', dx: -2, dz: -0.8, from: 5 }] },
  { id: 'dresser', room: 'bolting', x: 2.4, z: -2, yaw: N, members: [{ enemy: 'mill_dresser', dx: 0, dz: 0 }, { enemy: 'mill_carrier', dx: 2.4, dz: 0.4 }, { enemy: 'mill_sifter', dx: -2, dz: -1, from: 2 }, { enemy: 'mill_hand', dx: 1.6, dz: -2, from: 3 }, { enemy: 'mill_sifter', dx: -2.2, dz: 1, from: 5 }] },
  // The wheel walk: knee-deep, and somebody under it.
  { id: 'walk_steps', room: 'wheel_walk', x: -29, z: 21.4, yaw: E, members: [{ enemy: 'mill_drawn', dx: 0, dz: 0 }, { enemy: 'mill_rigger', dx: 1.8, dz: -1.4 }, { enemy: 'mill_sweeper', dx: 2.6, dz: 0 }, { enemy: 'mill_rigger', dx: 1.8, dz: 1.2, from: 2 }, { enemy: 'mill_hand', dx: 3, dz: 0, from: 3 }, { enemy: 'mill_drawn', dx: -1.6, dz: 1.4, from: 5 }] },
  { id: 'walk_end', room: 'wheel_walk', x: -42, z: 19, yaw: E, members: [{ enemy: 'mill_drawn', dx: 0, dz: 0 }, { enemy: 'mill_carrier', dx: -1.4, dz: -0.4 }, { enemy: 'mill_hand', dx: 1.6, dz: -1 }, { enemy: 'mill_rigger', dx: -1.8, dz: -1.6, from: 2 }, { enemy: 'mill_carrier', dx: 1.4, dz: 2.2, from: 4 }, { enemy: 'mill_sifter', dx: -2.4, dz: 0, from: 5 }] },
  // The race: green light, and those it has pulled in.
  { id: 'race_walk', room: 'race', x: -61, z: 28, members: [{ enemy: 'mill_drawn', dx: 0, dz: 0 }, { enemy: 'mill_carrier', dx: 0, dz: 0 }, { enemy: 'mill_rigger', dx: 0, dz: 0 }, { enemy: 'mill_rigger', dx: 0, dz: 0, from: 3 }, { enemy: 'mill_drawn', dx: 0, dz: 0, from: 5 }], path: [[-62.8, 26], [-62.8, 38]] },
  { id: 'race_bend', room: 'race', x: -78, z: 43.6, yaw: E, members: [{ enemy: 'mill_drawn', dx: 0, dz: 0 }, { enemy: 'mill_hand', dx: 1.8, dz: 1.4 }, { enemy: 'mill_carrier', dx: 2, dz: -1.4, from: 2 }, { enemy: 'mill_sweeper', dx: 3.2, dz: 0.2, from: 2 }, { enemy: 'mill_sifter', dx: -1.6, dz: -1.4, from: 3 }, { enemy: 'mill_carrier', dx: -1.4, dz: 2, from: 5 }] },
  { id: 'stone_guard', room: 'race', x: -84, z: 30.4, yaw: S, members: [{ enemy: 'mill_dresser', dx: 0, dz: 0 }, { enemy: 'mill_hand', dx: 2, dz: -1 }, { enemy: 'mill_sifter', dx: -2, dz: -1.4, from: 2 }, { enemy: 'mill_hand', dx: 2, dz: 1.2, from: 3 }] },
];

export const FIXTURES: readonly FixtureDef[] = [
  { id: 'exit', kind: 'exit', name: 'The Boat', x: 0.4, z: 68, yaw: N, verb: 'Leave the mill', ms: 0, again: true },
  { id: 'way_up', kind: 'exit', name: 'The Hoist Rope', x: -84, z: 18.6, yaw: N, verb: 'Ride the hoist up and leave', ms: 0, again: true, waits: 'boss:miller:down' },
  { id: 'wheel_sluice', kind: 'wheel', name: 'Pit Sluice', x: -36.6, z: 24.2, yaw: N, verb: 'Lift the sluice', ms: 5200, needs: 'pack:walk_end:down', else: 'Not with somebody standing behind you.' },
  { id: 'dinner', kind: 'bell', name: 'Dinner Bell', x: -76, z: -6.6, yaw: S, verb: 'Ring for dinner', ms: 2600, waits: 'boss:miller:down' },
  { id: 'chest_store', kind: 'chest', name: 'Foreman\'s Locker', x: 50, z: 33.6, yaw: W, verb: 'Open the locker', ms: 1600, loot: 'chest', needs: 'pack:store_bins:down', else: 'Not while they are counting.' },
  { id: 'chest_wheel', kind: 'chest', name: 'What Was Under the Wheel', x: -39, z: 49.6, yaw: N, verb: 'Open it', ms: 1600, loot: 'wheel_chest', needs: 'pack:walk_end:down', waits: 'use:wheel_sluice' },
  { id: 'chest_hoard', kind: 'chest', name: 'A Year and a Day', x: -87, z: -4.4, yaw: 0.6, verb: 'Open the box', ms: 1800, loot: 'hoard', waits: 'boss:miller:down' },
  { id: 'book_tally', kind: 'book', name: 'Tally Book', x: -9.4, z: 43, yaw: S, verb: 'Read the last page', ms: 0, again: true, text: 'Chairs, eleven. Doors, two. Boots, not a pair among them. Man, about forty. Man, about forty. Girl. The clerk has ruled a line under it and added it up.' },
  { id: 'book_scale', kind: 'book', name: 'Notice by the Scales', x: 3.4, z: 34.8, yaw: N, verb: 'Read the notice', ms: 0, again: true, text: 'Customers are asked not to stand on the lighter pan. Underneath, with a nail: watch his thumb.' },
  { id: 'book_hoist', kind: 'book', name: 'Hoist Rules', x: 44.6, z: 9.8, yaw: S, verb: 'Read the rules', ms: 0, again: true, text: 'One up, one down. Never both. No children on the hoist. The last line is crossed out, and somebody has drawn a child on it, waving.' },
  { id: 'book_sacks', kind: 'book', name: 'Chalk on a Bin', x: 5.4, z: -0.2, yaw: N, verb: 'Read the chalk', ms: 0, again: true, text: 'no lamps past here. NO LAMPS. then who keeps lighting them' },
  { id: 'book_order', kind: 'book', name: 'Standing Order', x: -70, z: 9, yaw: W, verb: 'Read the order', ms: 0, again: true, text: 'To Mr Quern. Grind whatever is not claimed in a year and a day. By order of the village, until further notice. Forty names. It has been pinned up again so often that it is mostly holes.', needs: 'boss:miller:down', else: 'He is standing in front of it.' },
];

/** The race still pulls, in turns, wherever a plank has gone. */
export const TRAPS: readonly TrapDef[] = ([[-65, 21.6, E, 0], [-57, 41.6, W, 1600], [-69, 40, S, 3200]] as const).map(([x, z, yaw, offsetMs], i): TrapDef => (
  { id: `race_jet_${i + 1}`, kind: 'jet', shape: { k: 'line', len: 8, width: 1.9 }, x, z, yaw, everyMs: 4800, warnMs: 1000, onMs: 900, offsetMs, hurt: 0.25, until: 'boss:miller:down' }));

export const HAZARDS: readonly HazardDef[] = [
  { id: 'paddle', name: 'The Paddles', school: 'physical', shape: { k: 'bar', w: 4.6, d: 1.5 }, hurt: 0.29, shove: 3, look: 'tide' },
  { id: 'furrow', name: 'Fine', school: 'physical', shape: { k: 'ring', from: 2.6, to: 14.5, thick: 0.9 }, hurt: 0.3, jump: true, look: 'toll' },
  { id: 'runner', name: 'The Runner Stone', school: 'physical', shape: { k: 'arm', len: 15, thick: 1.4 }, hurt: 0.32, look: 'light' },
];

const paddles = (free: readonly number[], delayMs = 0): HazardRun[] => [1, 2, 3, 4, 5, 6].filter((i) => !free.includes(i)).map((i) => ({ hazard: 'paddle', at: `paddle_${i}`, to: `tail_${i}`, seconds: [4.6, 4.2, 4], warnMs: 2200, delayMs }));
const furrow = (delayMs = 0): HazardRun => ({ hazard: 'furrow', at: 'stone', seconds: 3.1, warnMs: 1700, delayMs });
const runner = (turns: number): Act => ({ t: 'hazard', runs: [0, 1].map((i) => ({ hazard: 'runner', at: `arm_${i}`, turns, seconds: 11, warnMs: 2200 })) });
/** His thumb is on the one he names. */
const LIGHT: Act = { t: 'oneOf', acts: [[{ t: 'say', text: 'East pan. Light, I find.' }, { t: 'warn', abil: 'e_found_light', at: ['pan_e'] }], [{ t: 'say', text: 'West pan. Light, I find.' }, { t: 'warn', abil: 'e_found_light', at: ['pan_w'] }]] };
const row = (r: number): string[] => [0, 1, 2, 3, 4].map((c) => `sack_${r}${c}`);
const SACKS: Act = { t: 'oneOf', acts: [[0, 2], [1, 3], [0, 3], [1, 2]].map((rs) => [{ t: 'warn', abil: 'e_sack_row', at: rs.flatMap(row) } as const]) };
const WHITE_FIRE: Act = { t: 'flood', pool: 'flour', abil: 'e_white_fire', warn: 'warn', to: 'flood', back: 'lies', backSeconds: 1.6 };
const swap = (text: string): Act[] => [{ t: 'say', text }, { t: 'aura', aura: 'on_the_rope', on: 'boss' }, { t: 'go', mark: 'hoist', ms: 6000 }, { t: 'summon', enemy: 'sackman', count: [1, 1, 1, 2, 2], at: ['drop_w', 'drop_e'] }, { t: 'summon', enemy: 'mill_rigger', count: [0, 0, 0, 0, 0], at: ['drop_e'] }, { t: 'wait', ms: 1500 }, SACKS];

export const BOSSES: readonly BossDef[] = [
  {
    id: 'weigher', enemy: 'weigher', room: 'loft', x: 0, z: 23, yaw: S, seals: ['loft_gate'], pace: [1, 0.6, 1, 1.05, 1.05], enrageMs: [420_000, 340_000, 300_000], loot: 'weigher',
    phases: [
      { below: 1, every: [{ ms: [21_000, 18_000, 16_000], first: 9000, do: [LIGHT] }] },
      { below: 0.5, enter: [{ t: 'say', text: 'Somebody is leaning on this.' }], every: [{ ms: [16_000, 14_000, 12_500], first: 5000, do: [LIGHT] }] },
    ],
  },
  {
    // One goes up when the other comes down. The one above cannot be got at, and has sacks.
    id: 'hoistman', enemy: 'hoistman', room: 'shaft', x: 40, z: -9, yaw: S, seals: ['hoist_gate'], pace: [1, 0.55, 0.36, 0.5, 0.62], enrageMs: [440_000, 350_000, 310_000], loot: 'hoistman',
    phases: [
      { below: 1, every: [{ ms: [22_000, 12_000, 11_000], first: 10_000, do: [SACKS] }] },
      { below: 0.68, enter: swap('Up. Your turn, Sack.'), every: [{ ms: [15_000, 9500, 9000], first: 10_000, do: [SACKS] }] },
      { below: 0.34, enter: swap('Up again. He is heavier than he was.'), every: [{ ms: [14_000, 8500, 8000], first: 9000, do: [SACKS] }] },
    ],
  },
  {
    id: 'old_grist', enemy: 'old_grist', room: 'meal', x: -23, z: -14, yaw: E, seals: ['flour_door'], pace: [1, 0.85, 0.46, 0.53, 0.56], enrageMs: [440_000, 350_000, 310_000], loot: 'old_grist',
    phases: [
      { below: 1, every: [{ ms: [27_000, 24_000, 22_000], first: 10_000, do: [{ t: 'say', text: 'Lights. Lights in the dust.' }, WHITE_FIRE] }] },
      { below: 0.6, enter: [{ t: 'say', text: 'Eleven of us did not go through. Come and be twelve.' }, { t: 'summon', enemy: 'mill_sweeper', count: [1, 3, 5], at: ['grist_n', 'grist_s'] }], every: [{ ms: [24_000, 21_000, 19_000], first: 9000, do: [WHITE_FIRE] }] },
      { below: 0.3, enter: [{ t: 'say', text: 'It is all in the air now.' }], every: [{ ms: [18_000, 16_000, 15_000], first: 5000, do: [WHITE_FIRE] }] },
    ],
  },
  {
    id: 'wheelbound', enemy: 'wheelbound', room: 'wheel_pit', x: -32, z: 42, yaw: N, optional: true, seals: ['pit_door'], pace: [1, 0.75, 0.62, 0.6, 0.6], enrageMs: [460_000, 370_000, 330_000], loot: 'wheelbound',
    phases: [
      { below: 1, every: [{ ms: [14_000, 10_500, 9500], first: 7000, do: [{ t: 'oneOf', acts: [[1, 2], [3, 4], [5, 6], [2, 3], [4, 5]].map((free) => [{ t: 'hazard', runs: paddles(free) } as const]) }] }] },
      { below: 0.4, every: [{ ms: [17_000, 12_500, 11_500], first: 5000, do: [{ t: 'oneOf', acts: [[[1, 2], [3, 4]], [[5, 6], [3, 4]], [[3, 4], [1, 2]], [[3, 4], [5, 6]]].map(([a, b]) => [{ t: 'hazard', runs: [...paddles(a!), ...paddles(b!, 3000)] } as const]) }] }] },
    ],
  },
  {
    id: 'miller', enemy: 'miller', room: 'stones', x: STONE.x, z: STONE.z, yaw: S, last: true, seals: ['stone_door'], pace: [1, 0.62, 0.31, 0.42, 0.5], enrageMs: [600_000, 460_000, 420_000], loot: 'miller',
    phases: [
      { below: 1, every: [{ ms: [19_000, 12_000, 11_500], first: 9000, do: [{ t: 'hazard', runs: [furrow()] }] }] },
      { below: 0.66, enter: [{ t: 'say', text: 'Set her turning.' }, { t: 'aura', aura: 'at_the_stone', on: 'boss' }, { t: 'go', mark: 'stone', ms: 14_500 }, { t: 'wait', ms: 1200 }, runner(1.1), { t: 'wait', ms: 13_300 }, { t: 'unaura', aura: 'at_the_stone' }, { t: 'summon', enemy: 'mill_carrier', count: [1, 1, 2, 3, 3], at: ['hand_w', 'hand_e', 'hand_s', 'hand_n'] }],
        every: [{ ms: [20_000, 14_000, 13_500], first: 24_000, do: [{ t: 'hazard', runs: [furrow(), furrow(1500)] }] }] },
      // The upper stone. In the eye of it there is room for everybody, if they are friends.
      { below: 0.33, enter: [{ t: 'say', text: 'Lower her down. It has to be fine as flour, they said.' }],
        every: [{ ms: [17_000, 15_000, 14_000], first: 4000, do: [{ t: 'go', mark: 'stone', ms: 4200 }, { t: 'wait', ms: 900 }, { t: 'warn', abil: 'e_upper_stone', at: ['stone'] }] }, { ms: [17_000, 15_000, 14_000], first: 12_500, do: [{ t: 'hazard', runs: [furrow()] }] }] },
    ],
  },
];

export const RULES: readonly Rule[] = [
  { on: 'boss:weigher:down', do: [{ t: 'gate', id: 'sack_door', open: true }, { t: 'checkpoint', id: 'store' }, { t: 'banner', text: 'The sack door hangs open. There are stairs down' }] },
  // Nobody holds the other end any more.
  { on: 'adds:sackman:down', do: [{ t: 'unaura', aura: 'on_the_rope' }, { t: 'say', text: 'Sack? Pull. Sack?' }] },
  { on: 'boss:hoistman:down', do: [{ t: 'gate', id: 'crooked_door', open: true }, { t: 'checkpoint', id: 'bolting' }, { t: 'banner', text: 'The rope runs out, and a door at the west side gives' }] },
  { on: 'boss:old_grist:down', do: [{ t: 'gate', id: 'wet_door', open: true }, { t: 'checkpoint', id: 'wheel' }, { t: 'banner', text: 'The dust settles. Below you it is wet' }] },
  // It never wanted anything but the sea.
  { on: 'use:wheel_sluice', do: [{ t: 'dismiss', enemy: 'wheelbound' }, { t: 'water', pool: 'wheel', level: 'low', seconds: 9 }, { t: 'banner', text: 'Something very large goes past you in the water, and does not stop' }] },
  { on: 'boss:miller:down', do: [{ t: 'banner', text: 'The floor is still. Somewhere there used to be a bell for dinner' }] },
  { on: 'use:dinner', do: [{ t: 'banner', text: '"Is it dinner time?"' }] },
];

const piecesOf = (...places: readonly string[]): string[] => ['mill_shift', 'mill_rigging', 'mill_scale'].flatMap((s) => places.map((p) => `${s}_${p}`));
/** What each of them has of his own. Who sees how much of it: dungeons/spoils.ts. */
export const LOOT: DungeonDef['loot'] = {
  dungeon_trash: { kind: 'pack', named: ['tally_ring', 'chaff_charm', 'bin_key'], level: 0, coins: [0, 0] },
  weigher: { kind: 'boss', named: ['honest_thumb', 'bargemans_stone', 'steelyard', 'tare_wand', 'chute_bow', 'tally_ring', ...piecesOf('hands', 'waist', 'feet')], level: 16, coins: [380, 620], goods: [['potion', 0.6]] },
  hoistman: { kind: 'boss', named: ['hoist_hook', 'hoist_ride', 'sackcloth_cloak', 'bin_key', ...piecesOf('legs', 'waist', 'hands')], level: 16, coins: [400, 640], goods: [['potion', 0.6]] },
  old_grist: { kind: 'boss', named: ['flour_lung', 'dust_lamp', 'sackcloth_cloak', 'chaff_charm', 'steelyard', ...piecesOf('head', 'feet', 'legs')], level: 17, coins: [420, 680], goods: [['potion', 0.7]] },
  wheelbound: { kind: 'boss', named: ['paddle_axe', 'race_quiver', 'eel_staff', 'sluice_ring', 'chaff_charm'], level: 17, coins: [600, 900], goods: [['pearl', 1], ['might', 0.6], ['bark', 0.6]] },
  miller: { kind: 'last', named: ['runner_stone', 'fine_as_flour', 'last_hoist', 'mill_door', 'standing_order', 'flour_lung', ...piecesOf('head', 'legs', 'chest', 'shoulders')], level: 17, coins: [900, 1400], goods: [['coinage', 1], ['potion', 1]] },
  chest: { kind: 'chest', level: 15, coins: [180, 380], goods: [['potion', 0.7], ['stew', 0.6], ['trinket', 0.5]] },
  wheel_chest: { kind: 'chest', level: 16, coins: [260, 480], goods: [['pearl', 1], ['potion', 0.7]] },
  hoard: { kind: 'hoard', named: ['dinner_spoon', 'sluice_ring', 'chaff_charm', 'tally_ring'], level: 17, coins: [760, 1300], goods: [['coinage', 1], ['trinket', 1]] },
};
