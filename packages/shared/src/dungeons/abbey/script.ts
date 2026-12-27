import type { BossDef, DungeonDef, FixtureDef, HazardDef, HazardRun, PackDef, Rule, TrapDef } from '../types.ts';
import { BELL, PIT_WATER } from './layout.ts';

/** Who stands where in the abbey, what they do, and what follows from it. */

const N = Math.PI, S = 0, E = Math.PI / 2, W = -Math.PI / 2;

// One group at a time, also for whoever comes alone and shoots from twenty metres: no group within earshot of another, no
// patrol past anybody's post, and nobody near those who have a name (dungeons.test.ts keeps count).
export const PACKS: readonly PackDef[] = [
  // The parlour: one blow to step out of, and one of the small ones to finish first.
  { id: 'parlour_1', room: 'parlour', x: 15, z: 63.4, yaw: W, members: [{ enemy: 'drowned_brother', dx: 0, dz: 0 }, { enemy: 'drowned_novice', dx: 1.8, dz: 1.6 }, { enemy: 'drowned_novice', dx: 0.4, dz: -1.8 }, { enemy: 'drowned_brother', dx: -0.4, dz: 2.6 }, { enemy: 'drowned_brother', dx: 2.6, dz: 0, from: 3 }, { enemy: 'drowned_cantor', dx: 3.4, dz: -1, from: 5 }] },
  { id: 'parlour_2', room: 'parlour', x: 24, z: 58.2, yaw: W, members: [{ enemy: 'drowned_cantor', dx: 1, dz: 0 }, { enemy: 'drowned_novice', dx: -1.2, dz: 1.4 }, { enemy: 'drowned_brother', dx: -1.4, dz: -1.2 }, { enemy: 'drowned_novice', dx: 0.8, dz: 2, from: 2 }, { enemy: 'drowned_brother', dx: 0, dz: 0.2, from: 5 }, { enemy: 'drowned_novice', dx: 1.4, dz: -1, from: 3 }] },
  // The cloister: things come out of the water here.
  { id: 'walk_south', room: 'cloister', x: 32, z: 49, yaw: W, roam: 1.5, members: [{ enemy: 'cloister_lurker', dx: 0, dz: 0 }, { enemy: 'cloister_lurker', dx: 2, dz: 1.4 }, { enemy: 'cloister_lurker', dx: 2.2, dz: -1.4 }, { enemy: 'drowned_brother', dx: 3.6, dz: 0, from: 3 }, { enemy: 'cloister_lurker', dx: 3.4, dz: 2.4, from: 5 }] },
  { id: 'walk_round', room: 'cloister', x: 21, z: 40, members: [{ enemy: 'drowned_brother', dx: 0, dz: 0 }, { enemy: 'drowned_novice', dx: 0, dz: 0 }, { enemy: 'drowned_cantor', dx: 0, dz: 0 }, { enemy: 'drowned_novice', dx: 0, dz: 0 }, { enemy: 'cloister_lurker', dx: 0, dz: 0, from: 5 }, { enemy: 'cloister_lurker', dx: 0, dz: 0, from: 3 }], path: [[21, 43], [21, 19], [28, 19]] },
  { id: 'walk_east', room: 'cloister', x: 51, z: 43, yaw: N, members: [{ enemy: 'drowned_cantor', dx: 0, dz: 1.6 }, { enemy: 'drowned_brother', dx: 0, dz: -1.4 }, { enemy: 'drowned_novice', dx: 1.6, dz: 0 }, { enemy: 'drowned_brother', dx: 1.6, dz: 1.8 }, { enemy: 'cloister_lurker', dx: 1.8, dz: -2, from: 5 }, { enemy: 'cloister_lurker', dx: -2, dz: 0.2, from: 3 }] },
  // The refectory: supper is still on the table.
  { id: 'supper_1', room: 'refectory', x: 63, z: 38, yaw: W, members: [{ enemy: 'drowned_novice', dx: 0, dz: 0 }, { enemy: 'drowned_novice', dx: 0.4, dz: 2.4 }, { enemy: 'drowned_brother', dx: 0, dz: -2.6 }, { enemy: 'drowned_novice', dx: 1.8, dz: 1.2 }, { enemy: 'drowned_brother', dx: 2.2, dz: -1.4 }, { enemy: 'drowned_cantor', dx: 3.4, dz: 0.4, from: 5 }, { enemy: 'drowned_novice', dx: 3.4, dz: -2.2, from: 3 }] },
  { id: 'supper_2', room: 'refectory', x: 69, z: 47, yaw: N, members: [{ enemy: 'drowned_brother', dx: 0, dz: 0 }, { enemy: 'drowned_cantor', dx: 0, dz: 2.2 }, { enemy: 'drowned_novice', dx: 1.6, dz: 0.8 }, { enemy: 'drowned_brother', dx: -1.6, dz: 0.8 }, { enemy: 'drowned_cantor', dx: 1.4, dz: 2.8, from: 5 }, { enemy: 'drowned_novice', dx: -1.8, dz: 2.6, from: 3 }] },
  { id: 'high_table', room: 'refectory', x: 66, z: 20, yaw: S, members: [{ enemy: 'crypt_warden', dx: 0, dz: 0, level: 11 }, { enemy: 'vigil_flame', dx: -3, dz: -0.6 }, { enemy: 'vigil_flame', dx: 3, dz: -0.6 }, { enemy: 'drowned_brother', dx: -2, dz: 2, from: 3 }, { enemy: 'drowned_brother', dx: 2, dz: 2, from: 5 }] },
  { id: 'cellar_rats', room: 'cellar', x: 91, z: 42, yaw: W, members: [{ enemy: 'cloister_lurker', dx: 0, dz: -1.4, level: 12 }, { enemy: 'cloister_lurker', dx: 0, dz: 1.4, level: 12 }, { enemy: 'cloister_lurker', dx: -1.6, dz: 0, level: 12 }, { enemy: 'drowned_brother', dx: 1.8, dz: 0, level: 12, from: 3 }, { enemy: 'cloister_lurker', dx: 1.8, dz: 1.9, level: 12, from: 5 }], roam: 2 },
  // One floor up: warnings that stay on one's clothes, and candles that make everything worse.
  { id: 'stair_top', room: 'day_stair', x: 50.4, z: -2, yaw: S, members: [{ enemy: 'ink_scribe', dx: 0, dz: -1.4 }, { enemy: 'drowned_brother', dx: 0, dz: 1.2 }, { enemy: 'ink_scribe', dx: 1.8, dz: -0.4 }, { enemy: 'drowned_brother', dx: 1.6, dz: 1.4, from: 3 }, { enemy: 'vigil_flame', dx: -1.6, dz: -1.6, from: 5 }, { enemy: 'drowned_novice', dx: 0, dz: 2.6, from: 2 }] },
  { id: 'copyists', room: 'scriptorium', x: 39.6, z: 6.6, yaw: N, members: [{ enemy: 'ink_scribe', dx: -1.6, dz: 0 }, { enemy: 'vigil_flame', dx: 1.4, dz: 0.6 }, { enemy: 'drowned_novice', dx: 0, dz: -1.8, from: 2 }, { enemy: 'ink_scribe', dx: 0.4, dz: 1.8 }, { enemy: 'drowned_brother', dx: 2, dz: -1.6 }, { enemy: 'drowned_novice', dx: 2.6, dz: 0.4, from: 3 }] },
  { id: 'rubricators', room: 'scriptorium', x: 26, z: 6.8, yaw: N, members: [{ enemy: 'ink_scribe', dx: -1.2, dz: 0 }, { enemy: 'ink_scribe', dx: 1.4, dz: 0.8 }, { enemy: 'drowned_brother', dx: 0, dz: -2 }, { enemy: 'vigil_flame', dx: 0, dz: 2, from: 4 }, { enemy: 'ink_scribe', dx: 2.4, dz: -1, from: 5 }] },
  // The church.
  { id: 'rim_east', room: 'crossing', x: 13.6, z: -13, yaw: S, members: [{ enemy: 'bell_thrall', dx: 0, dz: 0 }, { enemy: 'bell_thrall', dx: 0.6, dz: -2 }, { enemy: 'drowned_cantor', dx: -0.6, dz: -3.6, level: 12 }, { enemy: 'bell_thrall', dx: 0.4, dz: 1.8, level: 12, from: 3 }, { enemy: 'drowned_cantor', dx: 1, dz: -4.4, level: 12, from: 5 }] },
  { id: 'rim_south', room: 'crossing', x: -8, z: 3.8, yaw: E, members: [{ enemy: 'bell_thrall', dx: 0, dz: 0 }, { enemy: 'drowned_novice', dx: -1.8, dz: 0.8, level: 12 }, { enemy: 'drowned_novice', dx: -1.8, dz: -0.8, level: 12 }, { enemy: 'bell_thrall', dx: -3.4, dz: 0 }, { enemy: 'drowned_cantor', dx: -4, dz: 1.4, level: 12, from: 3 }, { enemy: 'bell_thrall', dx: -4, dz: -1.4, level: 12, from: 5 }] },
  { id: 'choir_guard', room: 'choir', x: 0, z: -34, yaw: S, members: [{ enemy: 'crypt_warden', dx: 0, dz: 0 }, { enemy: 'vigil_flame', dx: -3.6, dz: -2.4, level: 12 }, { enemy: 'vigil_flame', dx: 3.6, dz: -2.4, level: 12 }, { enemy: 'drowned_cantor', dx: 0, dz: -3.6, level: 12, from: 4 }, { enemy: 'drowned_brother', dx: -1.8, dz: -2.6, level: 12, from: 3 }] },
  { id: 'aisle_west', room: 'nave', x: -9.4, z: 15.5, yaw: N, members: [{ enemy: 'bell_thrall', dx: 0, dz: 0 }, { enemy: 'drowned_cantor', dx: 0.6, dz: 2.4, level: 12 }, { enemy: 'bell_thrall', dx: 1.6, dz: 0.4 }, { enemy: 'drowned_novice', dx: -0.8, dz: 1.4, level: 12, from: 2 }, { enemy: 'bell_thrall', dx: 1.4, dz: -1.6, level: 12, from: 5 }, { enemy: 'drowned_brother', dx: 0, dz: -1.8, level: 12, from: 3 }] },
  { id: 'aisle_east', room: 'nave', x: 9.4, z: 27.9, yaw: N, members: [{ enemy: 'drowned_brother', dx: 0, dz: 0, level: 12 }, { enemy: 'drowned_novice', dx: -1.4, dz: 1.4, level: 12 }, { enemy: 'drowned_novice', dx: 0.4, dz: 2, level: 12 }, { enemy: 'drowned_brother', dx: -1.6, dz: -0.6, level: 12 }, { enemy: 'bell_thrall', dx: -0.2, dz: -2, level: 12, from: 3 }, { enemy: 'drowned_cantor', dx: 0.4, dz: 3.6, level: 12, from: 5 }] },
  // Under it.
  { id: 'ossuary_1', room: 'ossuary', x: -36, z: 14, yaw: E, members: [{ enemy: 'bell_thrall', dx: 0, dz: 0 }, { enemy: 'drowned_brother', dx: -1.6, dz: 1.6, level: 12 }, { enemy: 'drowned_novice', dx: -1.6, dz: -1.4, level: 12 }, { enemy: 'drowned_cantor', dx: -3, dz: 0, level: 12, from: 3 }, { enemy: 'bell_thrall', dx: -2.8, dz: -1.8, level: 12, from: 5 }, { enemy: 'drowned_brother', dx: -2.8, dz: 1.8, level: 12, from: 2 }] },
  { id: 'ossuary_2', room: 'ossuary', x: -41, z: 26, yaw: N, members: [{ enemy: 'drowned_cantor', dx: 0, dz: 1.4, level: 12 }, { enemy: 'drowned_novice', dx: -1.6, dz: 0, level: 12 }, { enemy: 'drowned_novice', dx: 1.6, dz: 0, level: 12 }, { enemy: 'bell_thrall', dx: 0, dz: -1.4 }, { enemy: 'drowned_brother', dx: 1.6, dz: 1.8, level: 12, from: 3 }, { enemy: 'bell_thrall', dx: -1.6, dz: -1.6, level: 12, from: 5 }] },
  { id: 'wheel_guard', room: 'ossuary', x: -48.6, z: 20, yaw: E, members: [{ enemy: 'crypt_warden', dx: 0, dz: 0 }, { enemy: 'drowned_novice', dx: 1.2, dz: -2, level: 12 }, { enemy: 'drowned_novice', dx: 1.2, dz: 2, level: 12, from: 3 }, { enemy: 'bell_thrall', dx: 2, dz: 0, level: 12 }, { enemy: 'drowned_brother', dx: 2.6, dz: 1.2, level: 12, from: 5 }] },
  { id: 'rest_walk', room: 'tombs', x: -28.8, z: -14, members: [{ enemy: 'bell_thrall', dx: 0, dz: 0 }, { enemy: 'bell_thrall', dx: 0, dz: 0 }, { enemy: 'drowned_cantor', dx: 0, dz: 0, level: 13 }, { enemy: 'bell_thrall', dx: 0, dz: 0, level: 13, from: 3 }], path: [[-28.8, -8.6], [-28.8, -21.5]] },
  { id: 'rest_west', room: 'tombs', x: -47.2, z: -21.2, yaw: E, members: [{ enemy: 'drowned_brother', dx: 0, dz: 0, level: 13 }, { enemy: 'vigil_flame', dx: -1.8, dz: 1.8, level: 13 }, { enemy: 'drowned_cantor', dx: -2, dz: -1.4, level: 13 }, { enemy: 'bell_thrall', dx: 1.2, dz: 1.6, level: 13, from: 3 }, { enemy: 'drowned_brother', dx: 0.6, dz: -2, level: 13, from: 5 }] },
  { id: 'rest_guard', room: 'tombs', x: -38, z: -30, yaw: S, members: [{ enemy: 'crypt_warden', dx: -2, dz: 0, level: 13 }, { enemy: 'drowned_novice', dx: 1.6, dz: 0, level: 13 }, { enemy: 'crypt_warden', dx: 2.4, dz: 0, level: 13, from: 4 }, { enemy: 'vigil_flame', dx: 0.2, dz: -1.6, level: 13 }, { enemy: 'drowned_cantor', dx: 0, dz: 1.8, level: 13, from: 3 }] },
];

export const FIXTURES: readonly FixtureDef[] = [
  { id: 'exit', kind: 'exit', name: 'The Way Out', x: 0, z: 69, yaw: N, verb: 'Leave the abbey', ms: 0, again: true },
  { id: 'way_up', kind: 'exit', name: 'The Bell Rope', x: 0, z: -19.4, yaw: S, verb: 'Climb the rope and leave', ms: 0, again: true, waits: 'boss:abbot:down' },
  { id: 'great_bar', kind: 'lever', name: 'The Great Bar', x: 3.6, z: 51, yaw: N, verb: 'Lift the bar', ms: 2200 },
  { id: 'spit', kind: 'wheel', name: 'Roasting Spit', x: 73, z: 38, yaw: W, verb: 'Turn the spit the wrong way', ms: 1800 },
  { id: 'wheel_crypt', kind: 'wheel', name: 'Lesser Sluice', x: -51, z: 20, yaw: E, verb: 'Turn the wheel', ms: 2600 },
  { id: 'wheel_bell', kind: 'wheel', name: 'Great Sluice', x: -38, z: -32, yaw: S, verb: 'Turn the wheel', ms: 3200 },
  { id: 'candlestick', kind: 'lever', name: 'Loose Candlestick', x: -4.6, z: -45.6, yaw: 0.6, verb: 'Straighten the candlestick', ms: 1200 },
  { id: 'chest_choir', kind: 'chest', name: 'Alms Chest', x: 4.6, z: -45.4, yaw: -0.6, verb: 'Open the alms chest', ms: 1600, loot: 'chest', needs: 'pack:choir_guard:down', else: 'Not while they are watching the plate.' },
  { id: 'chest_reliquary', kind: 'chest', name: 'Saint Orla\'s Travelling Box', x: 0, z: -56.4, yaw: S, verb: 'Open the box', ms: 1600, loot: 'reliquary', needs: 'pack:choir_guard:down', else: 'Not with the choir still on its feet behind you.' },
  { id: 'shrine', kind: 'shrine', name: 'Saint Orla\'s Shoes', x: 2.6, z: -54, yaw: W, verb: 'Touch the shoes', ms: 1200, aura: 'dry_feet', again: true, text: 'A pair of plain shoes on a stone. They are dry. Everything else in this place is not.' },
  { id: 'chest_tombs', kind: 'chest', name: 'Grave Goods', x: -47.4, z: -25.6, yaw: E, verb: 'Open the chest', ms: 1600, loot: 'chest', needs: 'pack:rest_west:down', else: 'Not while its owners are looking.' },
  { id: 'chest_cellar', kind: 'chest', name: 'The Good Cupboard', x: 107.4, z: 42, yaw: W, verb: 'Open the cupboard', ms: 1600, loot: 'chest', needs: 'boss:cellarer:down', else: 'The Cellarer has the key, and is not done with it.' },
  { id: 'book_porter', kind: 'book', name: 'Porter\'s Slate', x: 24.6, z: 66.4, yaw: W, verb: 'Read the slate', ms: 0, again: true, text: 'Guests tonight: none. Guests yesterday: none. Water at the third step. Told the Abbot. He said the bell will hold it. Water at the fourth step.' },
  { id: 'book_cook', kind: 'book', name: 'Kitchen Book', x: 60.6, z: 45.4, yaw: E, verb: 'Read the kitchen book', ms: 0, again: true, text: 'If Brother Tunnock asks where the good barrels went, nobody knows. If Tunnock is asleep, turn the spit the wrong way and mind your head.' },
  { id: 'book_names', kind: 'book', name: 'The Book of Names', x: 32.8, z: -10.2, yaw: S, verb: 'Read the last page', ms: 0, again: true, text: 'Forty-one names in a good hand. Then the ink runs, and somebody has written the same forty-one again, and again, each time a little less like names. The Abbot\'s is not among them.', needs: 'boss:scrivener:down', else: 'The ink is still wet. So is he.' },
  { id: 'book_wall', kind: 'book', name: 'Scratched Wall', x: -28.8, z: 25, yaw: W, verb: 'Read the scratches', ms: 0, again: true, text: 'he rings it and we get up. he rings it and we get up. he rings it' },
  { id: 'bell', kind: 'bell', name: 'The Drowned Bell', x: BELL.x, z: BELL.z + 2.9, yaw: N, verb: 'Tie up the clapper', ms: 3000, waits: 'boss:abbot:down' },
  { id: 'chest_hoard', kind: 'chest', name: 'The Abbot\'s Strongbox', x: 4.4, z: -18.4, yaw: -0.5, verb: 'Open the strongbox', ms: 1800, loot: 'hoard', waits: 'boss:abbot:down' },
];

export const TRAPS: readonly TrapDef[] = ([[-37, 5, 0], [-37, 1.6, 1500], [-37, -1.6, 3000]] as const).map(([x, z, offsetMs], i): TrapDef => (
  // The conduit still gets the river's pressure, in turns.
  { id: `jet_${i + 1}`, kind: 'jet', shape: { k: 'line', len: 4.4, width: 1.9 }, x: x - 2.2, z, yaw: E, everyMs: 4500, warnMs: 900, onMs: 900, offsetMs, hurt: 0.25, until: 'use:wheel_bell' }));

export const HAZARDS: readonly HazardDef[] = [
  { id: 'pages', name: 'Loose Pages', school: 'arcane', shape: { k: 'arm', len: 16, thick: 1.3 }, hurt: 0.36, look: 'pages' },
  { id: 'procession', name: 'The Procession', school: 'frost', shape: { k: 'bar', w: 4, d: 1.5 }, hurt: 0.47, aura: 'dragged', look: 'tide' },
  { id: 'keg', name: 'Rolling Barrel', school: 'physical', shape: { k: 'disc', r: 1.15 }, hurt: 0.44, shove: 3, look: 'barrel' },
  { id: 'toll', name: 'The Toll', school: 'shadow', shape: { k: 'ring', from: 2.4, to: 13.5, thick: 0.9 }, hurt: 0.42, jump: true, look: 'toll' },
];

const row = (free: readonly number[], delayMs = 0): HazardRun[] => [1, 2, 3, 4, 5, 6].filter((i) => !free.includes(i)).map((i) => ({ hazard: 'procession', at: `lane_${i}`, to: `end_${i}`, seconds: [7, 6.4, 6], warnMs: 2200, delayMs }));
const kegs = (lanes: readonly number[]): HazardRun[] => lanes.map((i, k) => ({ hazard: 'keg', at: `roll_${i}`, to: `stop_${i}`, seconds: [4.4, 3.8, 3.6], warnMs: 1300, delayMs: k * 350 }));
const arms = (n: number, turns: number, seconds: number): HazardRun[] => Array.from({ length: n }, (_, i) => ({ hazard: 'pages', at: `arm_${i}`, turns, seconds, warnMs: 2200 }));
const UNDERTOW = { t: 'flood', pool: 'cloister', abil: 'e_undertow', warn: 'drawn', to: 'surge', back: 'high', backSeconds: 1.6 } as const;
const HIGH_WATER = { t: 'flood', pool: 'bell', abil: 'e_high_water', warn: 'flood', to: 'flood', back: 'low', backSeconds: 3 } as const;

export const BOSSES: readonly BossDef[] = [
  {
    id: 'gudgeon', enemy: 'gudgeon', room: 'garth', arena: ['garth', 'cloister'], x: 36, z: 28.6, yaw: S, seals: ['parlour_gate', 'refectory_door'], enrageMs: [420_000, 330_000, 300_000], loot: 'gudgeon',
    phases: [
      { below: 1, every: [{ ms: [30_000, 27_000, 25_000], first: 11_000, do: [{ t: 'say', text: 'Out it goes, my lovelies. And in again.' }, UNDERTOW] }] },
      { below: 0.66, enter: [{ t: 'say', text: 'Little ones! Supper has legs!' }, { t: 'summon', enemy: 'gudgeon_fry', count: [2, 4, 6], at: ['spawn_nw', 'spawn_se', 'spawn_ne', 'spawn_sw'] }], every: [{ ms: [28_000, 25_000, 22_000], first: 11_000, do: [UNDERTOW] }] },
      { below: 0.33, enter: [{ t: 'say', text: 'This is MY pond!' }, { t: 'summon', enemy: 'gudgeon_fry', count: [3, 5, 7], at: ['spawn_ne', 'spawn_sw', 'spawn_nw', 'spawn_se'] }], every: [{ ms: [23_000, 20_000, 18_000], first: 9000, do: [UNDERTOW] }] },
    ],
  },
  {
    id: 'scrivener', enemy: 'scrivener', room: 'scriptorium', x: 32.8, z: -7.4, yaw: S, seals: ['scriptorium_door'], pace: [1, 0.8, 0.72], enrageMs: [440_000, 340_000, 300_000], loot: 'scrivener',
    phases: [
      { below: 1 },
      { below: 0.62, enter: [{ t: 'say', text: 'You are not on my list. Let me look again.' }, { t: 'aura', aura: 'turning_pages', on: 'boss' }, { t: 'go', mark: 'lectern', ms: 15_500 }, { t: 'wait', ms: 1200 }, { t: 'hazard', runs: arms(2, 1.2, 12) }, { t: 'wait', ms: 14_300 }, { t: 'unaura', aura: 'turning_pages' }] },
      { below: 0.32, enter: [{ t: 'say', text: 'Blotted. Blotted! Begin the page again!' }, { t: 'summon', enemy: 'blotted_copy', count: [2, 3, 5], at: ['desk_w', 'desk_e', 'desk_n', 'desk_s'] }, { t: 'wait', ms: 9000 }, { t: 'aura', aura: 'turning_pages', on: 'boss' }, { t: 'go', mark: 'lectern', ms: 15_500 }, { t: 'wait', ms: 1200 }, { t: 'hazard', runs: arms(2, -1.35, 12) }, { t: 'wait', ms: 14_300 }, { t: 'unaura', aura: 'turning_pages' }] },
    ],
  },
  {
    id: 'precentor', enemy: 'precentor', room: 'nave', x: 0, z: 40, yaw: N, seals: ['rood_middle', 'rood_west', 'rood_east', 'great_door'], enrageMs: [460_000, 360_000, 320_000], loot: 'precentor',
    phases: [
      { below: 1, every: [{ ms: [22_000, 18_500, 17_000], first: 9000, do: [{ t: 'say', text: 'Two by two. Mind the step.' }, { t: 'oneOf', acts: [[{ t: 'hazard', runs: row([2, 3]) }], [{ t: 'hazard', runs: row([4, 5]) }], [{ t: 'hazard', runs: row([1, 2]) }], [{ t: 'hazard', runs: row([5, 6]) }]] }] }] },
      { below: 0.7, enter: [{ t: 'say', text: 'Choir. From the top.' }, { t: 'summon', enemy: 'chorister', count: [2, 3, 4], at: ['stall_1', 'stall_2', 'stall_3', 'stall_4', 'stall_5'], idle: true }, { t: 'aura', aura: 'harmony', on: 'boss' }], every: [{ ms: [26_000, 21_000, 19_000], first: 12_000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: row([1, 2]) }], [{ t: 'hazard', runs: row([3, 4]) }], [{ t: 'hazard', runs: row([5, 6]) }]] }] }] },
      { below: 0.35, enter: [{ t: 'say', text: 'Louder. They must hear us at the bottom.' }, { t: 'summon', enemy: 'chorister', count: [2, 4, 5], at: ['stall_3', 'stall_4', 'stall_1', 'stall_2', 'stall_5'], idle: true }, { t: 'aura', aura: 'harmony', on: 'boss' }], every: [{ ms: [28_000, 23_000, 20_500], first: 9000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: [...row([1, 2]), ...row([3, 4], 3600)] }], [{ t: 'hazard', runs: [...row([5, 6]), ...row([3, 4], 3600)] }], [{ t: 'hazard', runs: [...row([3, 4]), ...row([5, 6], 3600)] }]] }] }] },
    ],
  },
  {
    id: 'cellarer', enemy: 'cellarer', room: 'cellar', x: 101, z: 42, yaw: W, optional: true, seals: ['cellar_gate'], pace: [1, 1.2, 1.2], enrageMs: [480_000, 380_000, 340_000], loot: 'cellarer', crash: { abil: 'e_last_orders', at: ['rack_1', 'rack_2', 'rack_3', 'rack_4'], within: 3.6, aura: 'knocked_silly', say: 'Not the eighty-four!' },
    phases: [
      { below: 1, every: [{ ms: [12_000, 15_000, 16_000], first: 7000, do: [{ t: 'say', text: 'Mind your backs!' }, { t: 'oneOf', acts: [[{ t: 'hazard', runs: kegs([1, 3]) }], [{ t: 'hazard', runs: kegs([2, 4]) }], [{ t: 'hazard', runs: kegs([1, 4]) }]] }] }] },
      { below: 0.5, enter: [{ t: 'say', text: 'Who let the draught in? I will have the lot of you bottled.' }], every: [{ ms: [10_000, 13_000, 14_000], first: 5000, do: [{ t: 'oneOf', acts: [[{ t: 'hazard', runs: kegs([1, 2, 4]) }], [{ t: 'hazard', runs: kegs([1, 3, 4]) }], [{ t: 'hazard', runs: kegs([2, 3]) }]] }] }] },
    ],
  },
  {
    id: 'abbot', enemy: 'abbot', room: 'pit', arena: ['pit', 'undercroft'], x: 0, z: -15.4, yaw: S, last: true, seals: ['sluice'], enrageMs: [600_000, 460_000, 420_000], loot: 'abbot', waits: 'pool:bell:low',
    phases: [
      { below: 1, every: [{ ms: [19_000, 17_000, 15_000], first: 10_000, do: [{ t: 'hazard', runs: [{ hazard: 'toll', at: 'bell', seconds: 2.9, warnMs: 1700 }] }] }] },
      { below: 0.66, enter: [{ t: 'say', text: 'It held the river. It holds you. Rise.' }, { t: 'summon', enemy: 'bell_thrall', count: [1, 1, 2, 3, 3], at: ['pit_w', 'pit_e', 'pit_s', 'pit_n'] }], every: [{ ms: [34_000, 31_000, 28_000], first: 9000, do: [{ t: 'say', text: 'Higher.' }, HIGH_WATER] }, { ms: [34_000, 31_000, 28_000], first: 24_000, do: [{ t: 'hazard', runs: [{ hazard: 'toll', at: 'bell', seconds: 2.9, warnMs: 1700 }] }] }] },
      { below: 0.33, enter: [{ t: 'say', text: 'Forty-one stayed. I counted. I rang, and they stayed!' }, { t: 'summon', enemy: 'drowned_novice', count: [1, 2, 4, 5, 5], at: ['pit_s', 'pit_e', 'pit_w', 'pit_n'] }], every: [{ ms: [20_000, 18_000, 16_000], first: 7000, do: [{ t: 'hazard', runs: [{ hazard: 'toll', at: 'bell', seconds: 2.9, warnMs: 1700 }, { hazard: 'toll', at: 'bell', seconds: 2.9, warnMs: 1700, delayMs: 1500 }] }] }, { ms: [40_000, 36_000, 32_000], first: 18_000, do: [HIGH_WATER] }] },
    ],
  },
];

export const RULES: readonly Rule[] = [
  // While one of them sings she is hard to hurt.
  { on: 'adds:chorister:down', do: [{ t: 'unaura', aura: 'harmony' }, { t: 'say', text: 'Who told you to stop?' }] },
  { on: 'boss:gudgeon:down', do: [{ t: 'gate', id: 'day_gate', open: true }, { t: 'checkpoint', id: 'cloister' }, { t: 'banner', text: 'The bars at the day stair have come loose' }] },
  { on: 'boss:scrivener:down', do: [{ t: 'gate', id: 'night_door', open: true }, { t: 'checkpoint', id: 'crossing' }, { t: 'banner', text: 'The door to the night stair stands open' }] },
  { on: 'boss:precentor:down', do: [{ t: 'gate', id: 'crypt_gate', open: true }, { t: 'banner', text: 'The crypt is open' }] },
  { on: 'use:great_bar', do: [{ t: 'gate', id: 'great_door', open: true }, { t: 'banner', text: 'The great door is open: the porch is only a few steps away now' }] },
  { on: 'use:spit', do: [{ t: 'gate', id: 'hearth', open: true }] },
  { on: 'use:candlestick', do: [{ t: 'gate', id: 'reliquary', open: true }] },
  { on: 'use:wheel_crypt', do: [{ t: 'water', pool: 'crypt', level: 'low', seconds: 7 }, { t: 'checkpoint', id: 'crypt' }, { t: 'banner', text: 'The water in the conduit is falling' }] },
  { on: 'pool:crypt:low', do: [{ t: 'gate', id: 'conduit_water', open: true }] },
  { on: 'use:wheel_bell', do: [{ t: 'water', pool: 'bell', level: 'low', seconds: 11 }, { t: 'banner', text: 'Somewhere close, a great weight of water begins to move' }] },
  { on: 'pool:bell:low', do: [...PIT_WATER.map((id) => ({ t: 'gate' as const, id, open: true })), { t: 'gate', id: 'sluice', open: true }, { t: 'banner', text: 'The bell has come up for air' }] },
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
  reliquary: { kind: 'hoard', named: ['orla_token'], level: 13, coins: [200, 300], goods: [['bark', 1], ['swift', 1]] },
};
