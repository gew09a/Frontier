import type { Act, BossDef, DungeonDef, FixtureDef, HazardDef, HazardRun, PackDef, Rule, TrapDef } from '../types.ts';
import { NEST, PROPS_AT } from './layout.ts';

/** Who stands where in Number Nine, what they do, and what follows from it. */

const N = Math.PI, S = 0, E = Math.PI / 2, W = -Math.PI / 2;

export const PACKS: readonly PackDef[] = [
  // Below: whoever moved in when the men were gone, and what nobody has switched off.
  { id: 'adit_1', room: 'adit', x: 0, z: 57, yaw: S, members: [{ enemy: 'shaft_bats', dx: -0.9, dz: 0 }, { enemy: 'shaft_bats', dx: 0.9, dz: -1.4 }, { enemy: 'shaft_bats', dx: -0.6, dz: -2.8, from: 3 }, { enemy: 'shaft_kin', dx: 0.4, dz: -4.4, from: 5 }] },
  { id: 'lamp_1', room: 'lamp_room', x: 1.6, z: 43, yaw: S, members: [{ enemy: 'shaft_kin', dx: 0, dz: 0 }, { enemy: 'shaft_fuse', dx: 2.6, dz: -2 }, { enemy: 'shaft_kin', dx: 2.6, dz: 0.6, from: 3 }, { enemy: 'shaft_fuse', dx: -2.4, dz: -1.8, from: 5 }] },
  { id: 'lamp_2', room: 'lamp_room', x: -7, z: 41.4, yaw: E, members: [{ enemy: 'shaft_kin', dx: 0, dz: 0 }, { enemy: 'shaft_bats', dx: 1.4, dz: 2 }, { enemy: 'shaft_fuse', dx: -1.4, dz: 2, from: 3 }, { enemy: 'shaft_kin', dx: 1.6, dz: -1.8, from: 5 }] },
  { id: 'road_1', room: 'main_road', x: 0, z: 27, yaw: S, members: [{ enemy: 'shaft_bats', dx: -0.8, dz: 0 }, { enemy: 'shaft_bats', dx: 1, dz: -1.6 }, { enemy: 'shaft_kin', dx: 0, dz: 2, from: 3 }, { enemy: 'shaft_bats', dx: 0, dz: -3.2, from: 5 }] },
  { id: 'yard_1', room: 'timber_yard', x: 16.6, z: 21.4, yaw: W, members: [{ enemy: 'shaft_kin', dx: 0, dz: 0 }, { enemy: 'shaft_kin', dx: 1, dz: 2.6 }, { enemy: 'shaft_fuse', dx: 3.4, dz: 1, from: 2 }, { enemy: 'shaft_fuse', dx: 3.2, dz: -1.6, from: 4 }] },
  { id: 'yard_2', room: 'timber_yard', x: 24.4, z: 24, yaw: W, members: [{ enemy: 'shaft_office', dx: 0, dz: 0 }, { enemy: 'shaft_kin', dx: -1.6, dz: 2.4, from: 3 }, { enemy: 'shaft_fuse', dx: 2.6, dz: -1.8, from: 4 }] },
  // Upstairs, where the rock has stood waiting.
  { id: 'crib_1', room: 'crib', x: -17, z: -25.6, yaw: E, members: [{ enemy: 'shaft_spoil', dx: 0, dz: 0 }, { enemy: 'shaft_bats', dx: -1.4, dz: 2.2 }, { enemy: 'shaft_spoil', dx: -0.8, dz: -2.4, from: 3 }, { enemy: 'shaft_bats', dx: -2.8, dz: 0, from: 5 }] },
  { id: 'crib_2', room: 'crib', x: -27, z: -26, yaw: E, members: [{ enemy: 'shaft_spoil', dx: 0, dz: 0 }, { enemy: 'shaft_kin', dx: 0.8, dz: 2.6 }, { enemy: 'shaft_office', dx: -2.6, dz: -0.6, from: 3 }, { enemy: 'shaft_fuse', dx: -1.8, dz: 2, from: 5 }] },
  { id: 'road_2', room: 'roadway', x: -27, z: -4, yaw: N, members: [{ enemy: 'shaft_office', dx: 0, dz: 0 }, { enemy: 'shaft_bats', dx: 0.6, dz: 2.6 }, { enemy: 'shaft_spoil', dx: -0.8, dz: 2.8, from: 3 }, { enemy: 'shaft_bats', dx: 1.4, dz: 1, from: 5 }] },
  // Higher up they have feathers.
  { id: 'manway_1', room: 'manway', x: -47, z: -4, yaw: S, members: [{ enemy: 'shaft_harpy', dx: -1, dz: 0 }, { enemy: 'shaft_bats', dx: 1.2, dz: -1.2 }, { enemy: 'shaft_harpy', dx: 1.2, dz: 1.2, from: 3 }, { enemy: 'shaft_harpy', dx: 0, dz: -3, from: 5 }] },
  { id: 'gas_1', room: 'gas_road', x: -46, z: -19.6, yaw: S, members: [{ enemy: 'shaft_harpy', dx: 0, dz: 0 }, { enemy: 'shaft_harpy', dx: 2, dz: -1.8 }, { enemy: 'shaft_fledgling', dx: -1.6, dz: -1.6, from: 2 }, { enemy: 'shaft_harpy', dx: 2.4, dz: 1.2, from: 4 }] },
  { id: 'gas_2', room: 'gas_road', x: -56, z: -16.6, yaw: E, members: [{ enemy: 'shaft_fledgling', dx: 0, dz: 0 }, { enemy: 'shaft_bats', dx: 1.8, dz: -0.6 }, { enemy: 'shaft_harpy', dx: 0.4, dz: -2, from: 3 }, { enemy: 'shaft_bats', dx: 2.6, dz: 0.8, from: 5 }] },
  { id: 'chimney_1', room: 'chimney', x: -22, z: -55, yaw: W, members: [{ enemy: 'shaft_fledgling', dx: 0, dz: -1 }, { enemy: 'shaft_fledgling', dx: 1.8, dz: 1 }, { enemy: 'shaft_harpy', dx: 3.4, dz: -0.8, from: 3 }, { enemy: 'shaft_fledgling', dx: 4.6, dz: 0.8, from: 5 }] },
];

const prop = (k: keyof typeof PROPS_AT): FixtureDef => { const [x, z] = PROPS_AT[k], s = x < -37 ? 1 : -1; return { id: `prop_${k}`, kind: 'prop', name: 'A Prop, Sulking', x: x + s * 1.3, z, yaw: s > 0 ? E : W, verb: 'Hammer it back in', ms: 900, again: true }; };
const cloth = (id: string, x: number, z: number, yaw: number): FixtureDef => ({ id, kind: 'bell', name: 'Cord of a Tarpaulin', x, z, yaw, verb: 'Let it down', ms: 700, again: true, rest: 38_000 });
export const FIXTURES: readonly FixtureDef[] = [
  { id: 'exit', kind: 'exit', name: 'The Way Out', x: 0, z: 76, yaw: N, verb: 'Go out, and tell somebody', ms: 0, again: true },
  { id: 'basket', kind: 'exit', name: 'A Basket on a Rope', x: 34.6, z: -55, yaw: W, verb: 'Ride down the outside', ms: 0, again: true, waits: 'boss:mother_of_nine:down' },
  { id: 'cord_low', kind: 'bell', name: 'Bell Cord', x: 6.4, z: -8.6, yaw: S, verb: 'Pull it three times', ms: 900, again: true, needs: 'boss:cageman:down', else: 'He rings the bells here. He is holding the other end of it.' },
  { id: 'cord_high', kind: 'bell', name: 'Bell Cord', x: 6.6, z: -20.2, yaw: N, verb: 'Pull it three times', ms: 900, again: true },
  prop('nw'), prop('ne'), prop('sw'), prop('se'),
  cloth('cloth_w', -64.4, -45, E), cloth('cloth_e', -37.6, -45, W),
  { id: 'worn_door', kind: 'lever', name: 'A Door Worn at Shoulder Height', x: -3, z: 27.2, yaw: E, verb: 'Lean on it', ms: 1600 },
  { id: 'chest_yard', kind: 'chest', name: 'The Tool Chest', x: 27.4, z: 32.4, yaw: -2.4, verb: 'Open the tool chest', ms: 1600, loot: 'chest', needs: 'pack:yard_2:down', else: 'It has been set to mind the tools. Nobody has told it to stop.' },
  { id: 'chest_door', kind: 'chest', name: 'Nineteen Men\'s Things', x: -13.8, z: 24, yaw: E, verb: 'Open it', ms: 1600, loot: 'door', needs: 'pack:road_1:down', else: 'Not with those overhead.' },
  { id: 'chest_wind', kind: 'chest', name: 'What the Wind Brought Up', x: -57.8, z: -23.6, yaw: 0.8, verb: 'Open it', ms: 1600, loot: 'wind', needs: 'pack:gas_1:down', else: 'They are using it as a perch.' },
  { id: 'chest_nest', kind: 'chest', name: 'Sixty Helmets, and Whatever Was in Them', x: 32.4, z: -52.6, yaw: -2.2, verb: 'Look through them', ms: 1800, loot: 'hoard', waits: 'boss:mother_of_nine:down' },
  { id: 'tally', kind: 'shrine', name: 'A Tally: SKARN, T.', x: -12.6, z: 21.4, yaw: 0.6, verb: 'Hang it on the other hook', ms: 1600, aura: 'counted_up', again: true, text: 'Twenty tallies went down that morning, and nineteen came up. This one is still on the hook for DOWN. He has been carried home since. Nobody had told the board.' },
  { id: 'rules', kind: 'book', name: 'Rules of Nine', x: 4.4, z: 50.6, yaw: 3.6, verb: 'Read the rules', ms: 0, again: true, text: 'ONE BELL, stop: and that means you as well. TWO BELLS, she is going up empty: stand off her. THREE BELLS, men riding: get in, and do not be polite about it. There is no four. Agna Skarn.' },
  { id: 'board', kind: 'book', name: 'The Tally Board', x: -9.4, z: 46.4, yaw: E, verb: 'Count them', ms: 0, again: true, text: 'DOWN: twenty. UP: nineteen. Under it, in chalk, once for every shift since: DOWN, twenty. UP, nineteen. DOWN, twenty. UP, nineteen. It is a very steady hand, and it is not a man\'s.' },
  { id: 'crib_slate', kind: 'book', name: 'A Slate Beside the Kettle', x: -21, z: -19.4, yaw: S, verb: 'Read the slate', ms: 0, again: true, text: 'Whose turn is the kettle. Nock. Whose turn is it REALLY. Nock. Has anybody seen Nock with his hat off. Has anybody seen Nock and Latch at the same time. It is Nock\'s turn.' },
  { id: 'small_cage', kind: 'book', name: 'A Small Cage', x: -40.4, z: -31.4, yaw: -0.6, verb: 'Look into it', ms: 0, again: true, waits: 'boss:canary:down', text: 'It would fit in two hands. The seed is still in the dish, and the door was never shut. Somebody has scratched a line into the wood for every day. They stop at nine. After that it must have been too big to reach.' },
  { id: 'count', kind: 'book', name: 'Nine Helmets in a Ring', x: 27.8, z: -57.8, yaw: 0.4, verb: 'Count them', ms: 0, again: true, waits: 'boss:mother_of_nine:down', text: 'Moss in all of them, and an egg in eight. The ninth is warm on one side only. There is a print in the moss, of a hand, and it has been careful.' },
];

/** What the pump lets out on the Main Road. Whoever has come this far knows that things here go by the clock. */
export const TRAPS: readonly TrapDef[] = ([[17.4, 0, W, 3.5], [32.6, 2400, E, -3.5]] as const).map(([z, offsetMs, yaw, x], i): TrapDef => (
  { id: `steam_${i + 1}`, kind: 'jet', shape: { k: 'line', len: 5, width: 1.6 }, x, z, yaw, everyMs: 4800, warnMs: 1000, onMs: 900, offsetMs, hurt: 0.24, until: 'boss:cageman:down' }));

export const HAZARDS: readonly HazardDef[] = [
  { id: 'loose_tub', name: 'A Loose Tub', school: 'physical', shape: { k: 'bar', w: 2.6, d: 2.4 }, hurt: 0.42, shove: 4, look: 'tub' },
  { id: 'shaft_keg', name: 'A Keg, Lit', school: 'fire', shape: { k: 'disc', r: 1.5 }, hurt: 0.4, look: 'barrel' },
  { id: 'roof_down', name: 'The Roof', school: 'nature', shape: { k: 'disc', r: 7.8 }, hurt: 0.46, look: 'roof' },
  { id: 'no_air', name: 'Where It Does Not Sing', school: 'nature', shape: { k: 'outside', r: 5 }, hurt: 0.17, aura: 'bad_air', look: 'air' },
  { id: 'the_gale', name: 'What Comes Over the Top', school: 'frost', shape: { k: 'bar', w: 44, d: 8 }, hurt: 0.44, jump: true, look: 'gale' },
];

type Quarter = keyof typeof PROPS_AT;
const tubs = (...which: readonly ('n' | 's')[]): HazardRun[] => which.map((k, i) => ({ hazard: 'loose_tub', at: `tub_${k}1`, to: `tub_${k}2`, seconds: [2.8, 2.6, 2.5], warnMs: 1900, delayMs: i * 1500 }));
const kegs = (free: 1 | 2 | 3): HazardRun[] => ([1, 2, 3] as const).filter((i) => i !== free).map((i) => ({ hazard: 'shaft_keg', at: `keg_${i}`, to: `keg_${i}b`, seconds: [3.6, 3.3, 3.1], warnMs: 1800 }));
/** Whoever gets to a prop in time keeps what it holds up. */
const roof = (free: readonly Quarter[], warnMs = 4600, delayMs = 0): HazardRun[] => (Object.keys(PROPS_AT) as Quarter[]).filter((k) => !free.includes(k)).map((k) => ({ hazard: 'roof_down', at: `roof_${k}`, seconds: 0.5, warnMs, delayMs }));
const note = (from: string, to: string): Act[] => [{ t: 'say', text: '(It stops. Then one note, very clear, from over there.)' }, { t: 'water', pool: 'gas', level: 'thick', seconds: 2.4 }, { t: 'hazard', runs: [{ hazard: 'no_air', at: `perch_${from}`, to: `perch_${to}`, seconds: [8.5, 8, 7.6], warnMs: 3000 }] }, { t: 'wait', ms: 10_600 }, { t: 'water', pool: 'gas', level: 'low', seconds: 2 }];
const gale = (from: 'n' | 'e' | 's' | 'w', delayMs = 0): HazardRun => ({ hazard: 'the_gale', at: `gale_${from}`, to: `gale_${({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[from]}`, seconds: [5.2, 4.9, 4.7], warnMs: 3000, delayMs });
const one: Act[] = [{ t: 'say', text: 'ONE.' }, { t: 'still', abil: 'e_one_bell' }];
const two: Act[] = [{ t: 'say', text: 'TWO.' }, { t: 'warn', abil: 'e_two_bells', at: ['cage_lip'] }, { t: 'wait', ms: 2400 }, { t: 'lift', lift: 'cage', to: 'drawn', seconds: 1.5 }, { t: 'wait', ms: 3600 }, { t: 'lift', lift: 'cage', to: 'pit', seconds: 1.8 }];
/** The pump stops, the water comes, and the cage hangs a man's height over it with its gate shut. */
const three: Act[] = [{ t: 'say', text: 'THREE. MEN RIDING.' }, { t: 'flood', pool: 'sump', abil: 'e_three_bells', warn: 'warn', to: 'flood', back: 'low', backSeconds: 3 }, { t: 'wait', ms: 4300 }, { t: 'lift', lift: 'cage', to: 'hung', seconds: 0.9 }, { t: 'wait', ms: 4200 }, { t: 'lift', lift: 'cage', to: 'pit', seconds: 1.2 }];

export const BOSSES: readonly BossDef[] = [
  {
    id: 'cageman', enemy: 'cageman', room: 'bank', arena: ['bank', 'cage'], x: 0, z: -3, yaw: S, seals: ['bank_gate'], pace: [1, 0.6, 0.6], enrageMs: [480_000, 380_000, 340_000], loot: 'cageman',
    phases: [
      { below: 1, enter: [{ t: 'say', text: 'TWENTY DOWN. NINETEEN UP. COUNT AGAIN.' }], every: [{ ms: [19_000, 17_000, 15_000], first: 8000, do: [{ t: 'oneOf', acts: [one, two] }] }] },
      { below: 0.68, enter: three, every: [{ ms: [38_000, 34_000, 31_000], first: 26_000, do: three }, { ms: [38_000, 34_000, 31_000], first: 14_000, do: [{ t: 'hazard', runs: tubs('n', 's') }, { t: 'wait', ms: 1200 }, ...one] }] },
      { below: 0.33, enter: [{ t: 'say', text: 'ONE SHORT. ONE SHORT. ONE SHORT.' }, { t: 'hazard', runs: tubs('s', 'n') }], every: [{ ms: [36_000, 32_000, 29_000], first: 7000, do: three }, { ms: [36_000, 32_000, 29_000], first: 21_000, do: [{ t: 'hazard', runs: tubs('n', 's') }, ...one, { t: 'wait', ms: 1500 }, ...two] }] },
    ],
  },
  {
    id: 'night_shift', enemy: 'nock', name: 'The Night Shift', room: 'crosscut', x: 43, z: 21, yaw: W, optional: true, seals: ['yard_gate'], pace: [1, 0.5, 0.45], enrageMs: [520_000, 420_000, 380_000], loot: 'night_shift',
    twin: { enemy: 'latch', x: 46, z: 27.4, yaw: W, withinMs: [22_000, 13_000, 11_000], share: 0.3, falls: 'Get up! They only pay us if there\'s one of us!', rises: 'Right. Where were we?' },
    phases: [
      { below: 1, enter: [{ t: 'say', text: 'Evening. We\'re on the books. He is. I\'m the hat.' }], every: [{ ms: [21_000, 18_000, 16_000], first: 9000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: kegs(1) }], [{ t: 'hazard', runs: kegs(2) }], [{ t: 'hazard', runs: kegs(3) }]] }] }] },
      { below: 0.55, enter: [{ t: 'say', text: 'Four years, and not a day off sick! Between us!' }], every: [{ ms: [21_000, 18_000, 16_000], first: 7000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: kegs(1) }, { t: 'wait', ms: 3000 }, { t: 'hazard', runs: kegs(3) }], [{ t: 'hazard', runs: kegs(3) }, { t: 'wait', ms: 3000 }, { t: 'hazard', runs: kegs(2) }], [{ t: 'hazard', runs: kegs(2) }, { t: 'wait', ms: 3000 }, { t: 'hazard', runs: kegs(1) }]] }] }] },
    ],
  },
  {
    id: 'the_load', enemy: 'the_load', room: 'stope', x: -37, z: 24, yaw: N, seals: ['stope_gate'], pace: [1, 0.6, 0.6], enrageMs: [500_000, 400_000, 360_000], loot: 'the_load',
    phases: [
      { below: 1, every: [{ ms: [21_000, 18_000, 16_000], first: 9000, do: [{ t: 'say', text: '(It puts its back against a prop, and pushes.)' }, { t: 'oneOf', acts: [[{ t: 'hazard', runs: roof(['nw', 'se']) }], [{ t: 'hazard', runs: roof(['ne', 'sw']) }], [{ t: 'hazard', runs: roof(['nw', 'ne']) }], [{ t: 'hazard', runs: roof(['sw', 'se']) }]] }] }] },
      { below: 0.66, enter: [{ t: 'say', text: '(A good deal of it comes off, and gets up.)' }, { t: 'summon', enemy: 'shaft_heap', count: [2, 2, 3, 4, 5], at: ['heap_1', 'heap_2', 'heap_3'] }], every: [{ ms: [22_000, 19_000, 17_000], first: 10_000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: roof(['nw']) }], [{ t: 'hazard', runs: roof(['ne']) }], [{ t: 'hazard', runs: roof(['sw']) }], [{ t: 'hazard', runs: roof(['se']) }]] }] }] },
      { below: 0.33, enter: [{ t: 'say', text: '(It is not as big as it was. It is in more of a hurry.)' }, { t: 'summon', enemy: 'shaft_heap', count: [2, 2, 3, 4, 5], at: ['heap_3', 'heap_2', 'heap_1'] }], every: [{ ms: [23_000, 20_000, 18_000], first: 8000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: [...roof(['nw', 'ne']), ...roof(['sw', 'se'], 4000, 3600)] }], [{ t: 'hazard', runs: [...roof(['sw', 'se']), ...roof(['nw', 'ne'], 4000, 3600)] }]] }] }] },
    ],
  },
  {
    // It has never been taught to speak. What stands in brackets is what one hears.
    id: 'canary', enemy: 'canary', room: 'old_nine', x: -51, z: -45, yaw: S, seals: ['cage_door'], pace: [1, 0.6, 0.6], enrageMs: [500_000, 400_000, 360_000], loot: 'canary',
    phases: [
      { below: 1, every: [{ ms: [31_000, 28_000, 26_000], first: 10_000, do: [{ t: 'oneOf', acts: [note('nw', 'ne'), note('se', 'sw'), note('sw', 'nw'), note('ne', 'se')] }] }] },
      { below: 0.66, enter: [{ t: 'say', text: '(It sings the whole of a song somebody used to whistle.)' }], every: [{ ms: [30_000, 27_000, 25_000], first: 8000, do: [{ t: 'oneOf', acts: [note('nw', 'se'), note('se', 'nw'), note('sw', 'ne'), note('ne', 'sw')] }] }] },
      { below: 0.33, enter: [{ t: 'say', text: '(It has forgotten how it goes on. It begins again.)' }], every: [{ ms: [27_000, 24_000, 22_000], first: 6000, do: [{ t: 'oneOf', acts: [note('nw', 'se'), note('se', 'nw'), note('sw', 'ne'), note('ne', 'sw')] }] }] },
    ],
  },
  {
    id: 'mother_of_nine', enemy: 'mother_of_nine', room: 'rookery', arena: ['rookery', 'brow'], x: NEST.x + 4, z: NEST.z, yaw: W, last: true, seals: ['net'], pace: [1, 0.72, 0.7], dear: [0.93, 0.9, 0.88], enrageMs: [600_000, 460_000, 420_000], loot: 'mother_of_nine',
    carries: { aura: 'taken_up', abil: 'e_lets_go', to: ['brink_w', 'brink_e', 'brink_s'], free: [0.06, 0.05, 0.05] },
    phases: [
      { below: 1, every: [{ ms: [27_000, 24_000, 22_000], first: 11_000, do: [{ t: 'banner', text: 'The snow stands up on the edge of the cliff. Get into the updraught' }, { t: 'oneOf', acts: [[{ t: 'hazard', runs: [gale('w')] }], [{ t: 'hazard', runs: [gale('e')] }]] }] }] },
      { below: 0.66, enter: [{ t: 'say', text: '(One, two, three, four. She stops at eight, and looks at you.)' }, { t: 'summon', enemy: 'shaft_nestling', count: [1, 2, 2, 3, 4], at: ['nest_1', 'nest_2', 'nest_3'] }], every: [{ ms: [26_000, 23_000, 21_000], first: 12_000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: [gale('n')] }], [{ t: 'hazard', runs: [gale('s')] }], [{ t: 'hazard', runs: [gale('e')] }], [{ t: 'hazard', runs: [gale('w')] }]] }] }] },
      { below: 0.33, enter: [{ t: 'say', text: '(She counts again.)' }, { t: 'summon', enemy: 'shaft_nestling', count: [1, 2, 2, 3, 4], at: ['nest_3', 'nest_2', 'nest_1'] }], every: [{ ms: [27_000, 24_000, 22_000], first: 9000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: [gale('w'), gale('n', 5600)] }], [{ t: 'hazard', runs: [gale('e'), gale('s', 5600)] }]] }] }] },
    ],
  },
];

const RIDE = { t: 'call', lift: 'cage', boards: 5200, seconds: 9 } as const;
export const RULES: readonly Rule[] = [
  ...(Object.keys(PROPS_AT) as Quarter[]).map((k): Rule => ({ on: `use:prop_${k}`, do: [{ t: 'quell', at: [`roof_${k}`] }] })),
  ...['cloth_w', 'cloth_e'].map((k): Rule => ({ on: `use:${k}`, do: [{ t: 'aura', aura: 'thinks_it_is_night', on: 'boss' }, { t: 'say', text: '(It puts its head under its wing at once, like a good bird.)' }, { t: 'go', mark: 'perch', ms: 6000 }] })),
  { on: 'boss:cageman:down', do: [{ t: 'checkpoint', id: 'bank' }, { t: 'banner', text: 'The cord to the cage hangs free. Three bells, and get in' }] },
  { on: 'use:cord_low', do: [{ ...RIDE, here: 'pit', there: 'top' }] },
  { on: 'use:cord_high', do: [{ ...RIDE, here: 'top', there: 'pit' }] },
  { on: 'lift:cage:top', do: [{ t: 'checkpoint', id: 'landing' }] },
  { on: 'use:worn_door', do: [{ t: 'gate', id: 'same_door', open: true }] },
  { on: 'boss:the_load:down', do: [{ t: 'gate', id: 'fall', open: true }, { t: 'checkpoint', id: 'stope' }, { t: 'banner', text: 'With the Load gone, there is air coming from behind the fall' }] },
  { on: 'boss:canary:down', do: [{ t: 'gate', id: 'chimney_door', open: true }, { t: 'checkpoint', id: 'chimney' }, { t: 'banner', text: 'It is quiet, and one can breathe. Up there it is daylight' }] },
  { on: 'boss:mother_of_nine:down', do: [{ t: 'banner', text: 'The wind drops. Far below somebody rings three bells: men riding' }] },
];

const piecesOf = (...places: readonly string[]): string[] => ['shaft_chalk', 'shaft_skarn', 'shaft_iron'].flatMap((s) => places.map((p) => `${s}_${p}`));
export const LOOT: DungeonDef['loot'] = {
  dungeon_trash: { kind: 'pack', named: ['pit_tally', 'snap_tin', 'cage_ring'], level: 0, coins: [0, 0] },
  cageman: { kind: 'boss', named: ['three_bells', 'pit_tally', 'winch_hook', 'brake_shoe', ...piecesOf('hands', 'waist', 'feet')], level: 25, coins: [800, 1260], goods: [['potion', 0.8]] },
  night_shift: { kind: 'boss', named: ['one_hat', 'snap_tin', 'short_fuse', 'thieves_prop', ...piecesOf('hands', 'legs', 'waist')], level: 25, coins: [800, 1260], goods: [['potion', 0.8]] },
  the_load: { kind: 'boss', named: ['eleven_weeks', 'ore_pass', 'cage_ring', 'soft_prop', ...piecesOf('legs', 'waist', 'head')], level: 26, coins: [840, 1320], goods: [['potion', 0.8]] },
  canary: { kind: 'boss', named: ['high_c', 'small_cage_charm', 'yellow_quiver', 'night_cloth', ...piecesOf('head', 'feet', 'legs')], level: 26, coins: [840, 1320], goods: [['potion', 0.8]] },
  mother_of_nine: { kind: 'last', named: ['top_feather', 'ninth_egg', 'galebow', 'both_halls', 'eleven_weeks', 'high_c', ...piecesOf('head', 'legs', 'chest', 'shoulders')], level: 27, coins: [1800, 2800], goods: [['coinage', 1], ['potion', 1]] },
  chest: { kind: 'chest', level: 24, coins: [400, 780], goods: [['potion', 0.7], ['trinket', 0.6]] },
  door: { kind: 'hoard', named: ['shoulder_worn', 'pit_tally', 'snap_tin'], level: 25, coins: [560, 880], goods: [['trinket', 1]] },
  wind: { kind: 'hoard', named: ['night_cloth', 'cage_ring', 'both_halls'], level: 25, coins: [560, 880], goods: [['trinket', 1]] },
  hoard: { kind: 'hoard', named: ['cage_ring', 'small_cage_charm', 'ninth_egg', 'shoulder_worn'], level: 26, coins: [1500, 2400], goods: [['coinage', 1], ['trinket', 1]] },
};
