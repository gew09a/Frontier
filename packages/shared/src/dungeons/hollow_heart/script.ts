import type { Act, BossDef, DungeonDef, FixtureDef, HazardDef, HazardRun, PackDef, Rule, TrapDef } from '../types.ts';
import { PITH, VAT } from './layout.ts';

/** Who stands where in the tree, what they do, and what follows from it. */

const N = Math.PI, S = 0, E = Math.PI / 2, W = -Math.PI / 2;

export const PACKS: readonly PackDef[] = [
  // The Company's rooms: thrusts, barrels, and the first cast that has to be broken or run from.
  { id: 'tap_1', room: 'taproom', x: -1, z: 46.4, yaw: S, members: [{ enemy: 'heart_tapper', dx: 0, dz: 0 }, { enemy: 'heart_lampman', dx: 1.8, dz: -2 }, { enemy: 'heart_cooper', dx: -2.2, dz: -1.2, from: 2 }, { enemy: 'heart_tapper', dx: 2.6, dz: 0.4, from: 3 }, { enemy: 'heart_marksman', dx: -0.2, dz: -3.2, from: 5 }] },
  { id: 'tap_2', room: 'taproom', x: 5.6, z: 35.4, yaw: S, members: [{ enemy: 'heart_marksman', dx: 0, dz: 0 }, { enemy: 'heart_tapper', dx: -1.6, dz: 1.8 }, { enemy: 'heart_cooper', dx: 1.8, dz: 1.2, from: 3 }, { enemy: 'heart_lampman', dx: -2.4, dz: -0.2, from: 5 }] },
  { id: 'bunk_1', room: 'bunks', x: -18, z: 43.4, yaw: E, members: [{ enemy: 'heart_cooper', dx: 0, dz: 0 }, { enemy: 'heart_lampman', dx: -1.8, dz: 1.8 }, { enemy: 'heart_tapper', dx: -1.6, dz: -1.6, from: 3 }, { enemy: 'heart_marksman', dx: -3, dz: 0, from: 5 }] },
  { id: 'tap_3', room: 'taproom', x: 18.6, z: 42, yaw: W, members: [{ enemy: 'heart_cooper', dx: 0, dz: 0 }, { enemy: 'heart_marksman', dx: 2.6, dz: 1.8 }, { enemy: 'heart_tapper', dx: 0.6, dz: -2, from: 2 }, { enemy: 'heart_lampman', dx: 2.6, dz: -1.8, from: 3 }, { enemy: 'heart_cooper', dx: 0.2, dz: 2.4, from: 5 }] },
  // What is left where it was spilt.
  { id: 'spill', room: 'pump_stair', x: 44, z: 18.4, yaw: S, members: [{ enemy: 'heart_resin', dx: -0.9, dz: 0 }, { enemy: 'heart_resin', dx: 1, dz: -1.6 }, { enemy: 'heart_resin', dx: -0.6, dz: -3, from: 3 }, { enemy: 'heart_tapper', dx: 1, dz: 1.2, from: 5 }] },
  // The rings: those who were here first, and those to whom it belongs.
  { id: 'ring_1', room: 'rings', x: 8.4, z: -24.6, yaw: E, members: [{ enemy: 'heart_beetle', dx: 0, dz: -1.4 }, { enemy: 'heart_beetle', dx: -0.6, dz: 1.6 }, { enemy: 'heart_resin', dx: -2.6, dz: 0, from: 3 }, { enemy: 'heart_beetle', dx: 1.6, dz: 0.2, from: 5 }] },
  { id: 'window', room: 'gallery', x: 8.6, z: -37, yaw: S, members: [{ enemy: 'heart_landlord', dx: -1.6, dz: 0 }, { enemy: 'heart_landlord', dx: 1.8, dz: -0.6 }, { enemy: 'heart_resin', dx: 0.2, dz: 1.6 }, { enemy: 'heart_landlord', dx: 0, dz: -2, from: 3 }] },
  { id: 'ring_2', room: 'rings', x: -9.8, z: -25, yaw: E, members: [{ enemy: 'heart_landlord', dx: -1, dz: -1.6 }, { enemy: 'heart_beetle', dx: 0.6, dz: 0.6 }, { enemy: 'heart_landlord', dx: -1.2, dz: 1.8 }, { enemy: 'heart_beetle', dx: 0.4, dz: -2.8, from: 3 }, { enemy: 'heart_landlord', dx: -2.8, dz: 0, from: 5 }] },
  { id: 'ring_3', room: 'rings', x: -29.6, z: -11.2, yaw: E, members: [{ enemy: 'heart_beetle', dx: 0, dz: -1.2 }, { enemy: 'heart_beetle', dx: 0, dz: 1.2 }, { enemy: 'heart_landlord', dx: -2, dz: 0 }, { enemy: 'heart_landlord', dx: -2, dz: 1.8, from: 3 }] },
  // Past the clock room there are no lamps. These came out from under the door before it was shut.
  { id: 'under_door', room: 'sill_stair', x: -43.6, z: 22, yaw: N, members: [{ enemy: 'heart_shade', dx: -1, dz: 0 }, { enemy: 'heart_shade', dx: 1.2, dz: 0.8 }, { enemy: 'heart_shade', dx: 0, dz: 2, from: 3 }, { enemy: 'heart_shade', dx: 3, dz: 0, from: 5 }] },
  { id: 'lost_shift', room: 'chute', x: -36, z: 44.4, yaw: W, members: [{ enemy: 'heart_cooper', dx: 0, dz: 0 }, { enemy: 'heart_lampman', dx: 2.2, dz: 0.9 }, { enemy: 'heart_tapper', dx: 1.6, dz: -1, from: 3 }, { enemy: 'heart_marksman', dx: 3.6, dz: -0.6, from: 5 }] },
];

const tap = (id: string, x: number, z: number, yaw: number): FixtureDef => ({ id, kind: 'wheel', name: 'Tap', x, z, yaw, verb: 'Shut the tap', ms: 900, again: true });
export const FIXTURES: readonly FixtureDef[] = [
  { id: 'exit', kind: 'exit', name: 'The Way Out', x: 0, z: 75.2, yaw: N, verb: 'Squeeze out through the crack', ms: 0, again: true },
  { id: 'knothole', kind: 'exit', name: 'A Knot With Daylight in It', x: 18.6, z: -5.6, yaw: W, verb: 'Climb down the outside', ms: 0, again: true, waits: 'boss:subtenant:down' },
  tap('wheel_n', 46, 26.9, S), tap('wheel_e', 57.6, 38.6, W), tap('wheel_s', 45, 47, N), tap('wheel_w', 33.9, 32.6, E),
  { id: 'spigot', kind: 'wheel', name: 'The Great Spigot', x: 37.6, z: -11.4, yaw: 2.4, verb: 'Let what is left of it run back', ms: 3000, needs: 'boss:vat:down', else: 'It is holding the wheel from the other side.' },
  { id: 'warm_patch', kind: 'lever', name: 'A Warm Patch in the Wall', x: 13.6, z: -28.6, yaw: S, verb: 'Lay a hand on it', ms: 1600 },
  { id: 'hatch', kind: 'lever', name: 'Bolt', x: -28.4, z: 43.1, yaw: S, verb: 'Draw the bolt', ms: 1200 },
  { id: 'chest_bunks', kind: 'chest', name: 'The Pay Chest', x: -23.2, z: 42, yaw: E, verb: 'Open the pay chest', ms: 1600, loot: 'chest', needs: 'pack:bunk_1:down', else: 'Pay day is the last Friday of the month. They all know exactly how long that is.' },
  { id: 'chest_window', kind: 'chest', name: 'What the Tree Kept', x: 7.4, z: -39.6, yaw: 0.2, verb: 'Open it', ms: 1600, loot: 'window', needs: 'pack:window:down', else: 'It is theirs, and they are standing next to it.' },
  { id: 'chest_chute', kind: 'chest', name: 'A Box That Went Down the Wrong Way', x: -44.6, z: 45.6, yaw: 2.2, verb: 'Open the box', ms: 1600, loot: 'chest', needs: 'pack:lost_shift:down', else: 'Not with the shift that lost it standing there.' },
  { id: 'chest_hoard', kind: 'chest', name: 'Everything It Never Paid', x: 11.6, z: 12.4, yaw: N, verb: 'Open it', ms: 1800, loot: 'hoard', waits: 'boss:subtenant:down' },
  { id: 'warm_amber', kind: 'shrine', name: 'Something Small and Warm', x: 13.4, z: -37.4, yaw: W, verb: 'Hold it', ms: 1200, aura: 'warm_amber', again: true, text: 'A bead of amber the size of a thumb, with a midge in it. It gives a little light and expects nothing.' },
  { id: 'small_light', kind: 'shrine', name: 'A Very Small Light', x: PITH.x, z: PITH.z, yaw: S, verb: 'Look at it', ms: 1200, again: true, waits: 'boss:subtenant:down', text: 'It stands on the floor, about as high as a finger, where the middle of the tree is. You could put it in your pocket. You leave it where it is.' },
  { id: 'board', kind: 'book', name: 'Notice Board', x: 3.6, z: 33.2, yaw: S, verb: 'Read the notices', ms: 0, again: true, text: 'ONE. No naked flame past this board. TWO. Kindly do not eat the resin. THREE. The ticking is the pump. FOUR. It is not the pump. Kindly disregard three. FIVE. Nobody goes up alone. Nobody goes up. Signed, J. Ames, Head Tapper.' },
  { id: 'log', kind: 'book', name: 'Ames\'s Log', x: -20.6, z: 38.6, yaw: 0.5, verb: 'Read the last pages', ms: 0, again: true, text: 'Forty barrels. Forty barrels. Thirty-one. It used to be light enough in here to read by. Nine. Sent Hobb up to see what the hold-up is. Four. Sent Merrit up to see what is keeping Hobb. Page eleven: something else has the room.' },
  { id: 'missing_ring', kind: 'book', name: 'A Thin Ring', x: -12.6, z: -21.4, yaw: -2.6, verb: 'Count back', ms: 0, again: true, text: 'Somebody has marked the years with chalk. There is a wide ring for the wet summer, a black one for the fire. Four from the outside they get thin, and thinner, and the last is no thicker than a hair. It did go on trying.' },
  { id: 'lease', kind: 'book', name: 'A Bent Twig', x: -13.4, z: 13.6, yaw: W, verb: 'Pick it up', ms: 0, again: true, waits: 'boss:stayed:down', text: 'A notice to quit, bent double, like the ones on all the doors in Rootholm. This one was on the inside of the door. It had been served on the thing behind it, every night, for four years.' },
];

/** The hoses leak where they have always leaked. Whoever has come through here knows what the mains will do. */
export const TRAPS: readonly TrapDef[] = ([[27, 0], [30.6, 2300]] as const).map(([x, offsetMs], i): TrapDef => (
  { id: `leak_${i + 1}`, kind: 'jet', shape: { k: 'line', len: 4.8, width: 1.6 }, x, z: 39.7, yaw: S, everyMs: 4600, warnMs: 1000, onMs: 900, offsetMs, hurt: 0.24, until: 'boss:ames:down' }));

export const HAZARDS: readonly HazardDef[] = [
  { id: 'spout', name: 'The Main', school: 'nature', shape: { k: 'arm', len: 18, thick: 1.8 }, hurt: 0.32, look: 'spout' },
  { id: 'pour', name: 'Pouring', school: 'nature', shape: { k: 'bar', w: 9.4, d: 1.8 }, hurt: 0.42, aura: 'set_fast', look: 'pour' },
  { id: 'stroke', name: 'The Stroke', school: 'physical', shape: { k: 'ring', from: 2.6, to: 15, thick: 0.9 }, hurt: 0.4, jump: true, look: 'powder' },
  { id: 'under_the_door', name: 'What Comes Under the Door', school: 'frost', shape: { k: 'bar', w: 4.6, d: 1.6 }, hurt: 0.38, aura: 'chilled_through', shove: 4, look: 'draught' },
];

const spouts = (...at: readonly ['n' | 'e' | 's' | 'w', number][]): HazardRun[] => at.map(([k, turns]) => ({ hazard: 'spout', at: `tap_${k}`, turns, seconds: [8, 9, 9], warnMs: 2000 }));
const WAY = { n: 's', s: 'n', e: 'w', w: 'e' } as const;
const pour = (from: keyof typeof WAY, delayMs = 0): HazardRun => ({ hazard: 'pour', at: `pour_${from}`, to: `pour_${WAY[from]}`, seconds: [4.6, 4.2, 4], warnMs: 2000, delayMs });
const stroke = (delayMs = 0): HazardRun => ({ hazard: 'stroke', at: 'dial', seconds: 2.9, warnMs: 1700, delayMs });
const draught = (free: 1 | 2 | 3, delayMs = 0): HazardRun[] => ([1, 2, 3] as const).filter((i) => i !== free).map((i) => ({ hazard: 'under_the_door', at: `under_${i}`, to: `out_${i}`, seconds: [4, 3.7, 3.5], warnMs: 2000, delayMs }));
const TWELVE = { t: 'flood', pool: 'dust', abil: 'e_twelve', warn: 'warn', to: 'flood', back: 'lies', backSeconds: 2.4 } as const;
const side = (m: string): Act[] => [{ t: 'warn', abil: 'e_its_side', at: [`half_${m}`] }];
const lease = (m: string): Act[] => [{ t: 'warn', abil: 'e_lease_is_up', at: [`amber_${m}`] }];

export const BOSSES: readonly BossDef[] = [
  {
    id: 'ames', enemy: 'ames', room: 'mains', x: 47, z: 36, yaw: W, seals: ['mains_gate'], pace: [1, 0.55, 0.6], dear: [0.97, 1.24, 1.18], enrageMs: [480_000, 380_000, 340_000], loot: 'ames',
    phases: [
      { below: 1, every: [{ ms: [21_000, 18_000, 16_000], first: 8000, do: [{ t: 'say', text: 'Open the main! Kindly stand clear!' }, { t: 'oneOf', acts: [[{ t: 'hazard', runs: spouts(['n', 0.03]) }], [{ t: 'hazard', runs: spouts(['e', -0.03]) }], [{ t: 'hazard', runs: spouts(['s', 0.03]) }], [{ t: 'hazard', runs: spouts(['w', -0.03]) }]] }] }] },
      { below: 0.66, enter: [{ t: 'say', text: 'All hands! This is not a drill! Well. This is a drill. All hands!' }, { t: 'summon', enemy: 'heart_cooper', count: [1, 1, 1, 2, 2], at: ['bench_s', 'bench_n'] }], every: [{ ms: [23_000, 19_000, 17_000], first: 11_000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: spouts(['n', 0.03], ['s', 0.03]) }], [{ t: 'hazard', runs: spouts(['e', 0.03], ['w', 0.03]) }]] }] }] },
      { below: 0.33, enter: [{ t: 'say', text: 'Eleven years without an accident. Eleven years!' }, { t: 'cast', abil: 'e_health_and_safety' }], every: [{ ms: [20_000, 17_000, 15_000], first: 9000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: spouts(['n', -0.045], ['e', 0.045]) }], [{ t: 'hazard', runs: spouts(['s', -0.045], ['w', 0.045]) }]] }] }] },
    ],
  },
  {
    id: 'vat', enemy: 'vat', room: 'cistern', x: VAT.x, z: VAT.z, yaw: S, seals: ['cistern_gate'], pace: [1, 0.6, 0.65], dear: [1, 1.08, 0.95], enrageMs: [480_000, 380_000, 340_000], loot: 'vat',
    carries: { aura: 'swallowed', abil: 'e_keep', to: ['drain_e', 'drain_n', 'drain_s'], free: [0.06, 0.05, 0.03] },
    phases: [
      { below: 1, every: [{ ms: [30_000, 27_000, 25_000], first: 9000, do: [{ t: 'turn', floor: 'staging', speed: 1, seconds: 2 }, { t: 'wait', ms: 13_000 }, { t: 'turn', floor: 'staging', speed: 0, seconds: 2 }] }] },
      { below: 0.66, enter: [{ t: 'summon', enemy: 'vat_drip', count: [2, 2, 3, 4, 5], at: ['drip_n', 'drip_s', 'drip_e', 'drip_w'] }, { t: 'turn', floor: 'staging', speed: -1, seconds: 2 }], every: [{ ms: [21_000, 18_000, 16_000], first: 8000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: [pour('n')] }], [{ t: 'hazard', runs: [pour('e')] }], [{ t: 'hazard', runs: [pour('s')] }], [{ t: 'hazard', runs: [pour('w')] }]] }] }] },
      { below: 0.33, enter: [{ t: 'turn', floor: 'staging', speed: 1, seconds: 3 }, { t: 'summon', enemy: 'vat_drip', count: [2, 2, 3, 4, 5], at: ['drip_e', 'drip_w', 'drip_n', 'drip_s'] }], every: [{ ms: [21_000, 18_000, 16_000], first: 9000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: [pour('n'), pour('e', 3000)] }], [{ t: 'hazard', runs: [pour('s'), pour('w', 3000)] }]] }] }] },
    ],
  },
  {
    id: 'deathwatch', enemy: 'great_deathwatch', room: 'clock', x: -47, z: -5, yaw: E, seals: ['clock_gate'], pace: [1, 0.85, 1.2], dear: [1.04, 1.13, 1], enrageMs: [500_000, 400_000, 360_000], loot: 'deathwatch',
    phases: [
      { below: 1, every: [{ ms: [20_000, 21_000, 23_000], first: 9000, do: [{ t: 'hazard', runs: [stroke()] }] }] },
      { below: 0.7, enter: [{ t: 'say', text: 'Tick.' }], every: [{ ms: [36_000, 32_000, 29_000], first: 5000, do: [{ t: 'say', text: 'One. Two. Three. Four.' }, TWELVE] }, { ms: [36_000, 32_000, 29_000], first: 22_000, do: [{ t: 'hazard', runs: [stroke()] }] }] },
      { below: 0.35, enter: [{ t: 'say', text: 'Tick. Tick.' }, { t: 'summon', enemy: 'heart_beetle', count: [1, 1, 1, 1, 2], at: ['bore_2', 'bore_1'] }], every: [{ ms: [38_000, 33_000, 30_000], first: 16_000, do: [{ t: 'say', text: 'Nine. Ten. Eleven.' }, TWELVE] }, { ms: [22_000, 23_000, 25_000], first: 7000, do: [{ t: 'hazard', runs: [stroke(), stroke(1500)] }] }] },
    ],
  },
  {
    // Landlords do not speak. What stands in brackets is what one sees.
    id: 'stayed', enemy: 'stayed_long', name: 'The Two Who Stayed', room: 'sill', x: -17.4, z: 9.4, yaw: W, seals: ['sill_gate'], pace: [1, 0.5, 0.45], dear: [0.97, 1.12, 1.14], enrageMs: [520_000, 420_000, 380_000], loot: 'stayed',
    twin: { enemy: 'stayed_short', x: -16.4, z: 13.6, yaw: W, withinMs: [22_000, 13_000, 11_000], share: 0.3, falls: '(It goes on leaning, alone.)', rises: '(It gets up, and puts its back to the door again.)' },
    phases: [
      { below: 1, every: [{ ms: [21_000, 18_000, 16_000], first: 9000, do: [{ t: 'say', text: '(The door moves in its frame.)' }, { t: 'oneOf', acts: [[{ t: 'hazard', runs: draught(1) }], [{ t: 'hazard', runs: draught(2) }], [{ t: 'hazard', runs: draught(3) }]] }] }] },
      { below: 0.55, enter: [{ t: 'say', text: '(It bends a twig double and holds it out to you. Go. Please.)' }], every: [{ ms: [21_000, 18_000, 16_000], first: 7000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: [...draught(1), ...draught(3, 3200)] }], [{ t: 'hazard', runs: [...draught(3), ...draught(1, 3200)] }], [{ t: 'hazard', runs: [...draught(2), ...draught(1, 3200)] }]] }] }] },
    ],
  },
  {
    id: 'subtenant', enemy: 'subtenant', room: 'heart', arena: ['heart', 'threshold'], x: PITH.x + 3, z: PITH.z, yaw: W, last: true, seals: ['heart_door'], pace: [1, 0.55, 0.55], dear: [1.03, 1.15, 1.12], enrageMs: [600_000, 460_000, 420_000], loot: 'subtenant',
    phases: [
      { below: 1, every: [{ ms: [21_000, 18_000, 16_000], first: 10_000, do: [{ t: 'say', text: 'THIS SIDE IS MINE.' }, { t: 'oneOf', acts: [side('w'), side('e'), side('n'), side('s')] }] }] },
      { below: 0.66, enter: [{ t: 'say', text: 'THERE IS STILL SOME LEFT IN THE WALLS.' }, { t: 'summon', enemy: 'lit_amber', count: [2, 2, 3, 4, 4], at: ['amber_n', 'amber_s', 'amber_e', 'amber_w'], idle: true }, { t: 'aura', aura: 'borrowed_light', on: 'boss' }], every: [{ ms: [24_000, 20_000, 18_000], first: 9000, do: [{ t: 'oneOf', acts: [[...side('w'), { t: 'wait', ms: 3600 }, ...side('e')], [...side('e'), { t: 'wait', ms: 3600 }, ...side('w')], [...side('n'), { t: 'wait', ms: 3600 }, ...side('s')], [...side('s'), { t: 'wait', ms: 3600 }, ...side('n')]] }] }] },
      { below: 0.33, enter: [{ t: 'say', text: 'IT WAS EMPTY. NOBODY ASKED FOR IT. IT WAS EMPTY.' }], every: [{ ms: [27_000, 23_000, 21_000], first: 5000, do: [{ t: 'say', text: 'OUT.' }, { t: 'oneOf', acts: [lease('n'), lease('e'), lease('s'), lease('w')] }] }, { ms: [27_000, 23_000, 21_000], first: 17_000, do: [{ t: 'oneOf', acts: [side('w'), side('e'), side('n'), side('s')] }] }] },
    ],
  },
];

export const RULES: readonly Rule[] = [
  ...(['n', 'e', 's', 'w'] as const).map((k): Rule => ({ on: `use:wheel_${k}`, do: [{ t: 'quell', at: [`tap_${k}`] }] })),
  { on: 'adds:lit_amber:down', do: [{ t: 'unaura', aura: 'borrowed_light' }, { t: 'say', text: 'PUT THAT BACK.' }] },
  { on: 'boss:ames:down', do: [{ t: 'gate', id: 'pump_gate', open: true }, { t: 'checkpoint', id: 'mains' }, { t: 'banner', text: 'The pump has stopped. The stair up to it is open' }] },
  { on: 'use:spigot', do: [{ t: 'water', pool: 'resin', level: 'drained', seconds: 9 }, { t: 'gate', id: 'spigot_gate', open: true }, { t: 'checkpoint', id: 'rings' }, { t: 'banner', text: 'The resin runs back into the wood. The way up is open' }] },
  { on: 'use:warm_patch', do: [{ t: 'gate', id: 'window', open: true }] },
  { on: 'use:hatch', do: [{ t: 'gate', id: 'chute_door', open: true }, { t: 'banner', text: 'The chip chute is open: it comes out beside the bunks' }] },
  { on: 'boss:deathwatch:down', do: [{ t: 'gate', id: 'last_step', open: true }, { t: 'checkpoint', id: 'clock' }, { t: 'banner', text: 'It is quiet. One had not noticed how loud it was' }] },
  { on: 'boss:stayed:down', do: [{ t: 'gate', id: 'heart_door', open: true }, { t: 'banner', text: 'Nobody is holding the door any more' }] },
];

/** The tables, and everything in them that has a name, are in items/tables.ts and items/uniques/hollow_heart.ts. */
const piecesOf = (...places: readonly string[]): string[] => ['heart_lamplighter', 'heart_bark', 'heart_ring'].flatMap((s) => places.map((p) => `${s}_${p}`));
export const LOOT: DungeonDef['loot'] = {
  dungeon_trash: { kind: 'pack', named: ['company_button', 'midge_bead', 'chalked_ring'], level: 0, coins: [0, 0] },
  ames: { kind: 'boss', named: ['brace_and_bit', 'rule_one', 'company_button', 'tap_key', 'hose_quiver', ...piecesOf('hands', 'waist', 'feet')], level: 20, coins: [520, 860], goods: [['potion', 0.8]] },
  vat: { kind: 'boss', named: ['stirring_pole', 'midge_bead', 'slow_drop', 'ladle', ...piecesOf('legs', 'waist', 'hands')], level: 20, coins: [520, 860], goods: [['potion', 0.8]] },
  deathwatch: { kind: 'boss', named: ['minute_hand', 'chalked_ring', 'twelfth_stroke', 'borers_bow', ...piecesOf('head', 'feet', 'legs')], level: 21, coins: [560, 900], goods: [['potion', 0.8]] },
  stayed: { kind: 'boss', named: ['served_notice', 'withy_cloak', 'door_plank', 'tap_key', ...piecesOf('head', 'legs', 'hands')], level: 21, coins: [560, 900], goods: [['potion', 0.8]] },
  subtenant: { kind: 'last', named: ['what_was_owed', 'heartwood_staff', 'last_lamp', 'unlit_blade', 'served_notice', 'twelfth_stroke', ...piecesOf('head', 'legs', 'chest', 'shoulders')], level: 22, coins: [1200, 1900], goods: [['coinage', 1], ['potion', 1]] },
  chest: { kind: 'chest', level: 19, coins: [260, 520], goods: [['potion', 0.7], ['trinket', 0.6]] },
  window: { kind: 'hoard', named: ['midge_bead', 'slow_drop', 'what_was_owed'], level: 20, coins: [400, 620], goods: [['trinket', 1]] },
  hoard: { kind: 'hoard', named: ['company_button', 'chalked_ring', 'last_lamp', 'withy_cloak'], level: 21, coins: [1000, 1700], goods: [['coinage', 1], ['trinket', 1]] },
};
