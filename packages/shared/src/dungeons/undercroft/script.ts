import type { Act, BossDef, DungeonDef, FixtureDef, HazardDef, HazardRun, PackDef, Rule, TrapDef } from '../types.ts';
import { TABLE } from './layout.ts';

/** Who stands where under the priory, what they do, and what follows from it. */

const N = Math.PI, S = 0, E = Math.PI / 2, W = -Math.PI / 2;

export const PACKS: readonly PackDef[] = [
  // Upstairs, where people have manners.
  { id: 'soup', room: 'supper', x: 26, z: 40, yaw: W, members: [{ enemy: 'under_usher', dx: 0, dz: 0 }, { enemy: 'under_reader', dx: 2.2, dz: -1.8 }, { enemy: 'under_bearer', dx: 1.8, dz: 1.8 }, { enemy: 'under_usher', dx: 0.4, dz: 2.6, from: 3 }, { enemy: 'under_bearer', dx: 2.4, dz: 0.2, from: 5 }] },
  { id: 'high_table', room: 'supper', x: 33, z: 48.6, yaw: N, members: [{ enemy: 'under_steward', dx: 0, dz: 0 }, { enemy: 'under_bearer', dx: -2.6, dz: 0.6 }, { enemy: 'under_reader', dx: 2.8, dz: 0.8, from: 3 }, { enemy: 'under_usher', dx: -2.6, dz: -1.6, from: 5 }] },
  { id: 'fish', room: 'supper', x: 39.6, z: 34.6, yaw: W, members: [{ enemy: 'under_reader', dx: 0, dz: 0 }, { enemy: 'under_usher', dx: -1.8, dz: 1.8 }, { enemy: 'under_bearer', dx: 1.4, dz: 1.6, from: 2 }, { enemy: 'under_reader', dx: 1.8, dz: -1.6, from: 4 }, { enemy: 'under_usher', dx: -1.6, dz: -1.8, from: 3 }] },
  { id: 'walk_south', room: 'cloister', x: 21, z: 19.2, members: [{ enemy: 'under_usher', dx: 0, dz: 0 }, { enemy: 'under_reader', dx: 0, dz: 0 }, { enemy: 'under_bearer', dx: 0, dz: 0, from: 3 }, { enemy: 'under_bearer', dx: 0, dz: 0, from: 5 }], path: [[24, 19.2], [16.8, 19.2], [16.8, 13]] },
  { id: 'walk_north', room: 'cloister', x: 30, z: -7.2, yaw: E, members: [{ enemy: 'under_reader', dx: 0, dz: 0 }, { enemy: 'under_reader', dx: -2.4, dz: 0.8 }, { enemy: 'under_usher', dx: 1.8, dz: -0.6, from: 2 }, { enemy: 'under_steward', dx: -0.8, dz: -1, from: 5 }, { enemy: 'under_bearer', dx: 0.6, dz: 1.2, from: 3 }] },
  { id: 'walk_east', room: 'cloister', x: 47.2, z: 19, yaw: W, members: [{ enemy: 'under_usher', dx: 0, dz: 0 }, { enemy: 'under_usher', dx: 0.6, dz: -2.2 }, { enemy: 'under_reader', dx: 1.4, dz: 1.4, from: 3 }, { enemy: 'under_bearer', dx: -1.6, dz: 0.8, from: 4 }] },
  // Downstairs, where they are not theirs any more.
  { id: 'row_east', room: 'shelves', x: -17, z: 14.6, yaw: E, members: [{ enemy: 'under_put_out', dx: 0, dz: 0 }, { enemy: 'under_wraith', dx: -2.4, dz: 0.8 }, { enemy: 'under_put_out', dx: -0.6, dz: -2, from: 3 }, { enemy: 'under_wraith', dx: -3, dz: -1.2, from: 5 }] },
  { id: 'row_middle', room: 'shelves', x: -27, z: -3.6, yaw: E, members: [{ enemy: 'under_wraith', dx: 0, dz: 0 }, { enemy: 'under_bearer', dx: 1.8, dz: 1.2 }, { enemy: 'under_bearer', dx: 1.8, dz: -1.2 }, { enemy: 'under_put_out', dx: -1.4, dz: 1.4, from: 3 }, { enemy: 'under_wraith', dx: -1.6, dz: -1.4, from: 5 }] },
  { id: 'row_far', room: 'shelves', x: -36, z: -1.6, yaw: E, members: [{ enemy: 'under_wraith', dx: 0, dz: 0 }, { enemy: 'under_put_out', dx: 0.6, dz: 2.4 }, { enemy: 'under_bearer', dx: 1.6, dz: -1, from: 3 }, { enemy: 'under_wraith', dx: -1.4, dz: 1, from: 5 }] },
  { id: 'row_west', room: 'shelves', x: -40.4, z: 11.4, yaw: E, members: [{ enemy: 'under_put_out', dx: 0, dz: 0 }, { enemy: 'under_put_out', dx: 0.4, dz: 2.4 }, { enemy: 'under_wraith', dx: -1.8, dz: 1.2, from: 3 }, { enemy: 'under_bearer', dx: 1.8, dz: 0.8, from: 2 }, { enemy: 'under_put_out', dx: -1.6, dz: -0.8, from: 5 }] },
  { id: 'last_reading', room: 'last_stair', x: -53, z: -26, yaw: E, members: [{ enemy: 'under_reader', dx: 0, dz: -1.2 }, { enemy: 'under_steward', dx: 1.6, dz: 0.6 }, { enemy: 'under_reader', dx: -0.4, dz: 1.4, from: 3 }, { enemy: 'under_put_out', dx: 3.2, dz: -1, from: 5 }] },
];

export const FIXTURES: readonly FixtureDef[] = [
  { id: 'exit', kind: 'exit', name: 'The Way Out', x: 0, z: 75.2, yaw: N, verb: 'Go up into the evening', ms: 0, again: true },
  { id: 'panel', kind: 'exit', name: 'A Panel That Gives', x: -86.8, z: -19, yaw: E, verb: 'Climb out behind the panelling', ms: 0, again: true, waits: 'boss:the_chair:down' },
  { id: 'nine_keys', kind: 'lever', name: 'Nine Keys on One Ring', x: 76.8, z: 6, yaw: W, verb: 'Take them off the hook', ms: 1600, needs: 'boss:unanimous:down', else: 'They hold it between them. All of them.' },
  { id: 'crooked_rack', kind: 'lever', name: 'Lamp Four Hundred and Eleven', x: -43.6, z: 9.8, yaw: E, verb: 'Straighten the tag', ms: 1400 },
  { id: 'waiter_rope', kind: 'lever', name: 'Rope of the Dumb Waiter', x: -27.2, z: 40.4, yaw: W, verb: 'Pull the rope', ms: 1400, needs: 'boss:sear:down', else: 'He is working. He has asked not to be disturbed, and he has scissors.' },
  { id: 'chest_supper', kind: 'chest', name: 'The Collection Plate, With a Lid', x: 40, z: 50.6, yaw: 2.6, verb: 'Lift the lid', ms: 1600, loot: 'chest', needs: 'pack:high_table:down', else: 'The Steward is counting it. He has been counting it for some time.' },
  { id: 'chest_coats', kind: 'chest', name: 'Coats Nobody Came Back For', x: -11, z: 40, yaw: E, verb: 'Go through the pockets', ms: 1600, loot: 'chest', needs: 'boss:pym:down', else: 'Not without a ticket.' },
  { id: 'chest_niche', kind: 'chest', name: 'A Boy\'s Box', x: -55.4, z: 6, yaw: E, verb: 'Open the box', ms: 1600, loot: 'niche', needs: 'pack:row_west:down', else: 'Not with those two still asking who they are.' },
  { id: 'chest_board', kind: 'chest', name: 'Petty Cash', x: TABLE.x, z: -37.4, yaw: S, verb: 'Open the petty cash', ms: 1800, loot: 'hoard', waits: 'boss:the_chair:down' },
  { id: 'edmund', kind: 'shrine', name: 'A Lamp With a Tag', x: -52, z: 2.8, yaw: S, verb: 'Read the tag, and light it', ms: 1600, aura: 'edmunds_lamp', again: true, text: '"Lisle, E., aged 19. Handed in by the father." It lights at the first match. A boy is standing on a stool, shutting a window, because of the moths.' },
  { id: 'price_list', kind: 'book', name: 'Tariff', x: 9.6, z: 31, yaw: S, verb: 'Read the tariff', ms: 0, again: true, text: 'Coats, no charge. Umbrellas, no charge. An unkind word: a shilling. A name: two pounds. A face: two pounds ten. The war: by arrangement. The Society regrets that nothing can be given back, as nobody has ever asked.' },
  { id: 'menu', kind: 'book', name: 'Menu', x: 22, z: 44.4, yaw: E, verb: 'Read the menu', ms: 0, again: true, text: 'Clear soup. Clear conscience. Fish. Lamb. A pause. Members are asked to have finished remembering by the cheese.' },
  { id: 'rule_of_silence', kind: 'book', name: 'Scratched Stone', x: 32, z: 8.8, yaw: S, verb: 'Read the stone', ms: 0, again: true, text: 'Here for a year we do not speak, that we may hear better. Under it, in another hand: And did you? Under that: Yes. That was the trouble.' },
  { id: 'tag', kind: 'book', name: 'Paper Tags', x: -21.6, z: 2.6, yaw: E, verb: 'Read a few of them', ms: 0, again: true, text: '"The dog." "What I said to Mother." "Thursday." "Who was at the gate." "Who was at the gate." "Who was at the gate." There are forty of that one, in forty hands, all with the same date.' },
  { id: 'minute_book', kind: 'book', name: 'The Minute Book', x: -29.6, z: -38.6, yaw: S, verb: 'Read the last minutes', ms: 0, again: true, waits: 'boss:minutes:down', text: 'Present: nine members and the Chair. Item: that the Chair\'s name be put out, for the good of the Society. Carried. Item: who proposed that? No member could say.' },
];

export const TRAPS: readonly TrapDef[] = [];

export const HAZARDS: readonly HazardDef[] = [
  { id: 'motion', name: 'A Motion', school: 'shadow', shape: { k: 'bar', w: 5.6, d: 1.5 }, hurt: 0.4, aura: 'half_forgotten', look: 'tide' },
  { id: 'beam', name: 'The Trimming Lamp', school: 'fire', shape: { k: 'arm', len: 15, thick: 1.4 }, hurt: 0.34, look: 'beam' },
  { id: 'loose_leaves', name: 'Loose Leaves', school: 'arcane', shape: { k: 'arm', len: 17, thick: 1.3 }, hurt: 0.32, look: 'pages' },
  { id: 'gavel', name: 'The Gavel', school: 'physical', shape: { k: 'ring', from: 2.4, to: 14, thick: 0.9 }, hurt: 0.38, jump: true, look: 'toll' },
];

const motions = (free: readonly number[], delayMs = 0): HazardRun[] => [1, 2, 3, 4].filter((i) => !free.includes(i)).map((i) => ({ hazard: 'motion', at: `motion_${i}`, to: `passed_${i}`, seconds: [4.8, 4.4, 4.2], warnMs: 2100, delayMs }));
const beams = (turns: number, seconds: number): HazardRun[] => [1, 2].map((i) => ({ hazard: 'beam', at: `beam_${i}`, turns, seconds, warnMs: 2200 }));
const leaves = (turns: number, seconds: number): HazardRun[] => ['page_n', 'page_s'].map((at) => ({ hazard: 'loose_leaves', at, turns, seconds, warnMs: 2200 }));
const gavel = (delayMs = 0): HazardRun => ({ hazard: 'gavel', at: 'table', seconds: 2.8, warnMs: 1700, delayMs });
const dark = (a: number, b: number, c: number): Act[] => [{ t: 'say', text: 'Lights.' }, { t: 'aura', aura: 'nobody_there', on: 'boss' }, { t: 'summon', enemy: 'snuffer', count: [1, 1, 1, 2, 3], at: [`lamp_${a}`, `lamp_${b}`, `lamp_${c}`], idle: true }];
const row = (i: number): Act => ({ t: 'warn', abil: 'e_the_whole_row', at: [`rack_w${i}`] });
const lit = (i: number): Act[] => [{ t: 'warn', abil: 'e_adjourned', at: [`lit_${i}`] }];

export const BOSSES: readonly BossDef[] = [
  {
    id: 'pym', enemy: 'pym', room: 'cloakroom', x: 0, z: 37, yaw: S, seals: ['cloak_door'], pace: [1, 0.6, 0.6], dear: [1, 1.32, 1.22], enrageMs: [480_000, 380_000, 340_000], loot: 'pym',
    phases: [
      { below: 1, every: [{ ms: [27_000, 24_000, 22_000], first: 12_000, do: [{ t: 'say', text: 'Two queues, please! And no, dear, I don\'t mind which.' }, { t: 'weigh', pans: ['queue_l', 'queue_r'], abil: 'e_two_queues', lands: 'e_wrong_queue' }] }] },
      { below: 0.66, enter: [{ t: 'say', text: 'You won\'t be needing that. Nobody ever comes back for it.' }, { t: 'summon', enemy: 'coat_hook', count: [1, 1, 1, 2, 2], at: ['hook_nw', 'hook_se', 'hook_ne', 'hook_sw'], idle: true }, { t: 'summon', enemy: 'under_usher', count: [1, 1, 1, 2, 2], at: ['usher_w', 'usher_e'] }], every: [{ ms: [27_000, 24_000, 22_000], first: 13_000, do: [{ t: 'say', text: 'One queue is always longer. It\'s always yours.' }, { t: 'weigh', pans: ['queue_l', 'queue_r'], abil: 'e_two_queues', lands: 'e_wrong_queue' }] }] },
      { below: 0.33, enter: [{ t: 'say', text: 'I had something of my own on forty-one. It\'ll come to me.' }, { t: 'summon', enemy: 'coat_hook', count: [1, 1, 1, 2, 2], at: ['hook_ne', 'hook_sw', 'hook_nw', 'hook_se'], idle: true }], every: [{ ms: [24_000, 21_000, 19_000], first: 9000, do: [{ t: 'weigh', pans: ['queue_l', 'queue_r'], abil: 'e_two_queues', lands: 'e_wrong_queue' }] }] },
    ],
  },
  {
    id: 'unanimous', enemy: 'unanimous', room: 'chapter', x: 67, z: 6, yaw: W, seals: ['chapter_door'], pace: [1, 0.6, 0.55], dear: [1.18, 1.4, 1.28], enrageMs: [480_000, 380_000, 340_000], loot: 'unanimous',
    phases: [
      { below: 1, every: [{ ms: [22_000, 19_000, 17_000], first: 9000, do: [{ t: 'say', text: 'MOVED. SECONDED. CARRIED.' }, { t: 'oneOf', acts: [[{ t: 'hazard', runs: motions([1, 2]) }], [{ t: 'hazard', runs: motions([3, 4]) }], [{ t: 'hazard', runs: motions([2, 3]) }]] }] }] },
      { below: 0.66, enter: [{ t: 'say', text: 'ONE OF US SAID NO. WHICH ONE OF US SAID NO?' }, { t: 'summon', enemy: 'dissenter', count: [2, 2, 3, 4, 4], at: ['seat_1', 'seat_4', 'seat_2', 'seat_3', 'seat_5'], idle: true }, { t: 'aura', aura: 'carried_unread', on: 'boss' }], every: [{ ms: [24_000, 20_000, 18_000], first: 12_000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: motions([1, 4]) }], [{ t: 'hazard', runs: motions([2, 3]) }], [{ t: 'hazard', runs: motions([1, 2]) }]] }] }] },
      { below: 0.33, enter: [{ t: 'say', text: 'WE ARE NOT AGREED. WE ARE NOT. WE ARE.' }], every: [{ ms: [24_000, 20_000, 18_000], first: 7000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: [...motions([1, 2]), ...motions([3, 4], 3400)] }], [{ t: 'hazard', runs: [...motions([3, 4]), ...motions([1, 2], 3400)] }]] }] }] },
    ],
  },
  {
    id: 'sear', enemy: 'sear', room: 'wicks', x: -38, z: 34, yaw: N, seals: ['wick_gate'], pace: [1, 0.65, 0.65], dear: [1.2, 1.36, 1.25], enrageMs: [480_000, 380_000, 340_000], loot: 'sear',
    phases: [
      { below: 1, every: [{ ms: [34_000, 30_000, 28_000], first: 13_000, do: [{ t: 'oneOf', acts: [dark(1, 6, 2), dark(3, 4, 5), dark(5, 1, 3)] }] }] },
      { below: 0.66, enter: [{ t: 'say', text: 'You are standing in my light. So is everybody.' }, { t: 'go', mark: 'bench', ms: 11_500 }, { t: 'wait', ms: 1000 }, { t: 'hazard', runs: beams(0.9, 9) }], every: [{ ms: [36_000, 32_000, 30_000], first: 19_000, do: [{ t: 'oneOf', acts: [dark(2, 6, 4), dark(3, 1, 5), dark(4, 2, 6)] }] }] },
      { below: 0.33, enter: [{ t: 'say', text: 'I have cut nine thousand. Not one of them has thanked me. How would they?' }, { t: 'go', mark: 'bench', ms: 11_500 }, { t: 'wait', ms: 1000 }, { t: 'hazard', runs: beams(-1, 9) }], every: [{ ms: [34_000, 30_000, 28_000], first: 18_000, do: [{ t: 'oneOf', acts: [dark(1, 5, 3), dark(6, 2, 4)] }] }] },
    ],
  },
  {
    id: 'minutes', enemy: 'minutes', room: 'records', x: -30.5, z: -27, yaw: S, seals: ['records_gate'], pace: [1, 0.6, 0.6], dear: [1.06, 1.3, 1.2], enrageMs: [500_000, 400_000, 360_000], loot: 'minutes',
    carries: { aura: 'on_record', abil: 'e_filed', to: ['file_n', 'file_e', 'file_s'], free: [0.06, 0.05, 0.05] },
    phases: [
      { below: 1, every: [{ ms: [19_000, 17_000, 15_000], first: 9000, do: [{ t: 'oneOf', acts: [[row(1)], [row(2)], [row(3)]] }] }] },
      { below: 0.66, enter: [{ t: 'say', text: 'Present. Present. Absent. Absent. Absent.' }], every: [{ ms: [21_000, 18_000, 16_000], first: 7000, do: [{ t: 'oneOf', acts: [[row(1), { t: 'wait', ms: 2800 }, row(2)], [row(3), { t: 'wait', ms: 2800 }, row(2)], [row(2), { t: 'wait', ms: 2800 }, row(1)]] }] }] },
      { below: 0.33, enter: [{ t: 'say', text: 'Read back. Read it back. READ IT BACK.' }, { t: 'hazard', runs: leaves(0.8, 9) }], every: [{ ms: [22_000, 19_000, 17_000], first: 14_000, do: [{ t: 'oneOf', acts: [[row(1), row(3)], [row(2), { t: 'wait', ms: 2800 }, row(1), row(3)]] }] }] },
    ],
  },
  {
    id: 'the_chair', enemy: 'the_chair', room: 'boardroom', x: TABLE.x - 5, z: TABLE.z, yaw: E, last: true, seals: ['board_door'], pace: [1, 0.6, 0.6], enrageMs: [600_000, 460_000, 420_000], loot: 'the_chair',
    phases: [
      { below: 1, every: [{ ms: [26_000, 23_000, 21_000], first: 11_000, do: [{ t: 'say', text: 'Point of order. One side of this table is too full.' }, { t: 'weigh', pans: ['side_n', 'side_s'], abil: 'e_point_of_order', lands: 'e_out_of_order' }] }, { ms: [31_000, 28_000, 26_000], first: 22_000, do: [{ t: 'turn', floor: 'round', speed: 1, seconds: 2 }, { t: 'wait', ms: 11_000 }, { t: 'turn', floor: 'round', speed: 0, seconds: 2 }] }] },
      { below: 0.66, enter: [{ t: 'say', text: 'Any other business?' }, { t: 'summon', enemy: 'other_business', count: [2, 2, 3, 4, 5], at: ['panel_nw', 'panel_se', 'panel_ne', 'panel_sw'] }, { t: 'turn', floor: 'round', speed: -1, seconds: 3 }], every: [{ ms: [19_000, 17_000, 15_000], first: 10_000, do: [{ t: 'hazard', runs: [gavel()] }] }, { ms: [30_000, 27_000, 25_000], first: 17_000, do: [{ t: 'weigh', pans: ['side_n', 'side_s'], abil: 'e_point_of_order', lands: 'e_out_of_order' }] }] },
      { below: 0.3, enter: [{ t: 'say', text: 'This meeting is adjourned. What meeting?' }, { t: 'turn', floor: 'round', speed: 0, seconds: 3 }], every: [{ ms: [25_000, 22_000, 20_000], first: 5000, do: [{ t: 'say', text: 'Who is that? Who is there?' }, { t: 'oneOf', acts: [lit(1), lit(2), lit(3)] }] }, { ms: [25_000, 22_000, 20_000], first: 16_000, do: [{ t: 'hazard', runs: [gavel(), gavel(1500)] }] }] },
    ],
  },
];

export const RULES: readonly Rule[] = [
  { on: 'adds:coat_hook:down', do: [{ t: 'unaura', aura: 'hung_up', on: 'players' }, { t: 'say', text: 'You can\'t just take it back! There\'s a form!' }] },
  { on: 'adds:dissenter:down', do: [{ t: 'unaura', aura: 'carried_unread' }, { t: 'say', text: 'WE HEARD THAT.' }] },
  { on: 'adds:snuffer:down', do: [{ t: 'unaura', aura: 'nobody_there' }, { t: 'say', text: 'Put that out!' }] },
  { on: 'boss:pym:down', do: [{ t: 'gate', id: 'passage_door', open: true }, { t: 'checkpoint', id: 'cloakroom' }, { t: 'banner', text: 'Supper is served. You are not expected' }] },
  { on: 'use:nine_keys', do: [{ t: 'gate', id: 'tag_gate', open: true }, { t: 'checkpoint', id: 'shelves' }, { t: 'banner', text: 'The bars at the second stair are open. No light comes up' }] },
  { on: 'use:crooked_rack', do: [{ t: 'gate', id: 'niche', open: true }] },
  { on: 'boss:sear:down', do: [{ t: 'gate', id: 'records_gate', open: true }, { t: 'checkpoint', id: 'records' }, { t: 'banner', text: 'Something behind the records has heard him stop' }] },
  { on: 'use:waiter_rope', do: [{ t: 'gate', id: 'waiter_door', open: true }, { t: 'banner', text: 'The dumb waiter runs: the cloakroom is only a few steps away now' }] },
  { on: 'boss:minutes:down', do: [{ t: 'gate', id: 'last_gate', open: true }, { t: 'banner', text: 'There is one more stair. It is carpeted' }] },
  { on: 'boss:the_chair:down', do: [{ t: 'banner', text: 'All over the hill the windows light up, one after another' }] },
];

const piecesOf = (...places: readonly string[]): string[] => ['under_evening', 'under_usher', 'under_ninth'].flatMap((s) => places.map((p) => `${s}_${p}`));
export const LOOT: DungeonDef['loot'] = {
  dungeon_trash: { kind: 'pack', named: ['cloak_ticket', 'moth_lamp', 'napkin_ring'], level: 0, coins: [0, 0] },
  pym: { kind: 'boss', named: ['hatpin', 'cloak_ticket', 'forty_one', 'brolly', 'coat_of_nobody', ...piecesOf('hands', 'waist', 'feet')], level: 23, coins: [680, 1080], goods: [['potion', 0.8]] },
  unanimous: { kind: 'boss', named: ['ninth_voice', 'show_of_hands', 'napkin_ring', 'ring_of_nine', ...piecesOf('legs', 'waist', 'hands')], level: 23, coins: [680, 1080], goods: [['potion', 0.8]] },
  sear: { kind: 'boss', named: ['wick_shears', 'moth_lamp', 'trimmers_bow', 'brass_quiver', ...piecesOf('head', 'feet', 'legs')], level: 24, coins: [720, 1140], goods: [['potion', 0.8]] },
  minutes: { kind: 'boss', named: ['minute_axe', 'paper_mask', 'whole_row', 'forty_one', ...piecesOf('head', 'legs', 'hands')], level: 24, coins: [720, 1140], goods: [['potion', 0.8]] },
  the_chair: { kind: 'last', named: ['the_gavel', 'casting_vote', 'nobodys_mask', 'window_open', 'ninth_voice', 'whole_row', ...piecesOf('head', 'legs', 'chest', 'shoulders')], level: 25, coins: [1500, 2400], goods: [['coinage', 1], ['potion', 1]] },
  chest: { kind: 'chest', level: 22, coins: [340, 660], goods: [['potion', 0.7], ['trinket', 0.6]] },
  niche: { kind: 'hoard', named: ['window_open', 'moth_lamp', 'ring_of_nine'], level: 23, coins: [480, 760], goods: [['trinket', 1]] },
  hoard: { kind: 'hoard', named: ['cloak_ticket', 'napkin_ring', 'casting_vote', 'coat_of_nobody'], level: 24, coins: [1300, 2100], goods: [['coinage', 1], ['trinket', 1]] },
};
