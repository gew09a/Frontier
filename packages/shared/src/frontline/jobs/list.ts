import { BELLOWS, BOUGH, BRIDGE, LANTERN, MEADOW, STAIR, TEETH, THRESHOLD } from '../tales/shore/nodes.ts';
import { HAUNTS } from '../haunts/list.ts';
import { FRONT_ON } from '../outposts/switch.ts';
import { atMark, byRoad, inFrame, off, type Frame } from './anchor.ts';
import type { JobDef } from './types.ts';

/**
 * Every job there is (types.ts says what the kinds are). A further one is a row here and a quest that names it (tales/<land>/jobs.ts); the server, the arrow,
 * the map and the models need nothing. Where it is, is said from a haunt, a road or a place, so that it goes along when the land is laid anew;
 * server/test/frontJobs.test.ts looks whether one gets there.
 */
const haunt = (id: string, right: number, ahead: number, turn = 0): Frame => inFrame(HAUNTS.find((h) => h.id === id)!, right, ahead, turn);
const SOON = 75_000, BURNT = 150_000;
const VILLAGERS = ['folk_farmer', 'folk_farmwife', 'folk_miner', 'folk_carter', 'folk_grocer', 'folk_fisher', 'folk_trapper'] as const, THANKS = ['Thank you!', 'I can run. Go, help the others!', 'I thought nobody would come.'] as const;
/** On the road: raiders and their hounds. The first lot shows what it is about. */
const RAIDS = [['front:raider', 'front:raider'], ['front:raid_hound', 'front:raid_hound', 'front:raider'], ['front:raider', 'front:raid_slinger', 'front:raider']] as const;

export const JOBS: readonly JobDef[] = [
  // ── Round the portal ──
  { kind: 'free', id: 'mill_hands', node: THRESHOLD, name: 'The Sawmill', blurb: 'Villagers are held prisoner here.', haunt: 'felling', look: 'cage', backMs: SOON, who: VILLAGERS, called: 'Villager', says: THANKS,
    at: [[-31, 8, 0.6], [28, 14, -0.7], [13, 25, 0.3], [-17, 23, 0.2], [34, -7, -1.2], [-34, -19, 1.1]] },
  { kind: 'burn', id: 'ladders', node: THRESHOLD, name: 'The Sawmill', blurb: 'The Vhar build siege ladders here.', haunt: 'felling', look: 'ladders', backMs: BURNT,
    at: [[-20, 1, 0.3], [9, 18, 1.2], [34, 0, 1.5], [-31, 32, 0.5], [18, -26, -0.5], [-20, -18, 0.8], [4, 45, 0.1]] },
  { kind: 'trail', id: 'horse', node: THRESHOLD, name: 'South of Portal Camp', blurb: 'Tracks lead away from the horse pens.', from: off(THRESHOLD, 78, 128), to: off(THRESHOLD, 106, 372), look: 'tracks', marks: 4,
    says: ['The tracks of a large bear, and drag marks beside them. They lead away from the camp.', 'Horse hair on the bark of a tree. The bear passed through here.', 'The bear stopped here to eat. The tracks go on.', 'Bones lie all around. Its den must be close.'],
    lair: { name: 'The Bear\'s Den', blurb: 'A bear from the hills has made its den here.', power: 101, foes: [['front:hill_bear', 0, -5]] } },
  { kind: 'walk', id: 'refugees', node: THRESHOLD, name: 'The North Road', blurb: 'Refugees are waiting by the road.', road: [THRESHOLD, STAIR], /* With the front their nearest post stands where they used to wait: they have got past it, and as far as before our barricade. */ from: FRONT_ON ? 440 : 545, to: 128, made: 1, power: 100, strong: 1.8, waves: RAIDS,
    who: { name: 'Marta Hale', look: 'folk_farmwife', sets: 'Stay close to us, please. The children can\'t run far.', there: 'We made it. Thank you!', asked: 'We have to keep moving.' },
    with: [{ body: 'folk_child', name: 'Refugee', aside: -1.1, behind: 1.8 }, { body: 'folk_farmer', name: 'Refugee', aside: 1.2, behind: 3.2 }, { body: 'folk_grocer', name: 'Refugee', aside: -0.9, behind: 5 }] },
  { kind: 'free', id: 'scouts', node: THRESHOLD, name: 'The Kennels', blurb: 'The Vhar keep captured scouts here.', haunt: 'kennels', look: 'cage', backMs: SOON, who: ['folk_huntress', 'folk_trapper', 'folk_warden'], called: 'Captured Scout', says: ['I can walk. Thank you.', 'Tell Tamsin we\'re coming home.', 'Watch out for the hounds.'],
    at: [[-31, -4, 0.9], [31, 9, -0.8], [-8, -26, 0.2], [11, -33, -0.3], [-14, 29, 0.4]] },
  { kind: 'free', id: 'miners', node: THRESHOLD, name: 'The Iron Diggings', blurb: 'Miners from the villages are forced to dig here.', haunt: 'scratchings', look: 'stake', backMs: SOON, who: ['folk_miner', 'folk_farmer', 'folk_fisher', 'folk_carter'], called: 'Miner', says: THANKS,
    at: [[-24, 5, 0.6], [14, -2, -0.8], [26, 14, -0.5], [-10, 30, 0.2], [30.5, -12, -1.2], [-32, -22, 1], [12, 28, -0.2], [-13, -26, 0.5]] },
  { kind: 'hold', id: 'blessing', node: THRESHOLD, name: 'The Old Burial Ground', blurb: 'The dead are rising here.', spot: haunt('graves', 0, 43, Math.PI), look: 'altar', made: 1, power: 95, begins: 'The lamp is lit. The dead are coming for it.', holds: 'The dead have gone quiet.', lost: 'The lamp has gone out. Light it again.',
    waves: [['front:well_dressed', 'front:well_dressed'], ['front:hired_mourner'], ['front:well_dressed', 'front:hired_mourner'], ['front:well_dressed'], ['front:well_dressed', 'front:well_dressed']] },
  { kind: 'free', id: 'flax_hands', node: THRESHOLD, name: 'The Flax Fields', blurb: 'Villagers are forced to work here.', haunt: 'rows', look: 'stake', backMs: SOON, who: VILLAGERS, called: 'Villager', says: THANKS,
    at: [[-28, 12, 0.4], [-6, 12, 0.1], [20, 12, -0.3], [32, 0, -0.9], [-31, -4, 0.8], [12, -8, -0.3], [-14, -18, 0.4], [22, -20, -0.6]] },
  { kind: 'walk', id: 'cattle', node: THRESHOLD, name: 'The South Road', blurb: 'A farmer is driving his cattle along this road.', road: [THRESHOLD, TEETH], from: FRONT_ON ? 536 : 610, to: 135, made: 1, power: 100, strong: 1.9, waves: [['front:wild_low_wolf', 'front:wild_low_wolf'], ['front:drover', 'front:drove_dog'], ['front:drover', 'front:drove_dog', 'front:drove_dog']],
    who: { name: 'Edda Brook', look: 'folk_farmwife', sets: 'Good, let\'s go. Keep the Vhar away from my cattle.', there: 'All of them made it. Thank you!', asked: 'Keep walking. It isn\'t far now.' },
    with: [{ body: 'front_ox', name: 'Cow', aside: -1.4, behind: 3 }, { body: 'front_ox_dark', name: 'Cow', aside: 1.3, behind: 4.4 }, { body: 'front_ox', name: 'Cow', aside: -0.6, behind: 7.2 }] },
  { kind: 'burn', id: 'drover_tents', node: THRESHOLD, name: 'The Drovers\' Camp', blurb: 'The Vhar gather stolen herds here.', haunt: 'droves', look: 'tent', backMs: BURNT, at: [[-29, 7, 0.9], [24, 13, -0.8], [30, -14, -1.1], [-24, -16, 0.8], [12, -22, -0.4], [-16, -36, 0.3]] },
  { kind: 'trail', id: 'nest', node: THRESHOLD, name: 'The Old Battlefield', blurb: 'Ghouls and fallen soldiers haunt this field.', from: haunt('picked', -30, 52), to: off(BRIDGE, -890, -177), look: 'tracks', marks: 4,
    says: ['Something was dragged through the grass here. There are claw marks on both sides.', 'A torn boot. The trail goes on.', 'The smell is getting worse.', 'Gnawed bones. The nest is right ahead.'],
    lair: { name: 'The Ghoul Nest', blurb: 'Ghouls drag the dead of the battlefield here.', power: 107, foes: [['front:ghoul_queen', 0, -6], ['front:picker', -7, -2], ['front:picker', 7, -3]] } },
  // ── Northwatch ──
  { kind: 'free', id: 'stockade', node: STAIR, name: 'The Prison Camp', blurb: 'The Vhar hold prisoners from the villages here.', haunt: 'stockade', look: 'cage', backMs: SOON, who: VILLAGERS, called: 'Villager', says: THANKS,
    at: [[-20, 6, 0.9], [-13, 14, 0.4], [14, 13, -0.4], [21, 4, -1], [-22, -7, 1.3], [22, -9, -1.4], [-6, -20, 0.2], [7, -21, -0.2]] },
  { kind: 'hold', id: 'beacon', node: STAIR, name: 'The Beacon Hill', blurb: 'An old signal beacon above Northwatch.', spot: atMark(STAIR, 21, 18), look: 'beacon', bare: 22, made: 2, power: 112, begins: 'The beacon is burning. The Vhar have seen it and are coming.', holds: 'The beacon has been seen all along the coast.', lost: 'The beacon has gone out. Light it again.',
    waves: [['front:raider', 'front:raider', 'front:raider'], ['front:raid_hound', 'front:raid_hound', 'front:raid_slinger'], ['front:raider', 'front:raider', 'front:raid_slinger'], ['front:raid_hound', 'front:raider', 'front:raid_slinger']] },
  // ── Greenfield ──
  { kind: 'burn', id: 'grain', node: MEADOW, name: 'The Grain Depot', blurb: 'The harvest of the villages is stored here for the Vhar army.', haunt: 'depot', look: 'grain', backMs: BURNT, at: [[-18, 8, 0.2], [-9, 15, 0], [10, 15, 0.4], [19, 7, 1], [-21, -6, 0.7], [21, -8, 0.1], [0, -8, 0.5]] },
  { kind: 'hold', id: 'well', node: MEADOW, name: 'The Village Well', blurb: 'The well outside Greenfield.', spot: byRoad(MEADOW, BRIDGE, 472, 36), look: 'well', made: 2, power: 108, begins: 'The Vhar are coming for the well.', holds: 'The well is safe.', lost: 'The Vhar have driven you away from the well. Try again.',
    waves: [['front:raider', 'front:raider', 'front:raid_hound'], ['front:raid_slinger', 'front:raider', 'front:raider'], ['front:raid_hound', 'front:raid_hound', 'front:raider'], ['front:raider', 'front:raid_slinger', 'front:raider']] },
  // ── Saltmouth ──
  { kind: 'burn', id: 'boats', node: TEETH, name: 'The Boat Landing', blurb: 'The Vhar land supplies on this beach.', haunt: 'landing', look: 'boat', backMs: BURNT, at: [[-17, 9, 0.3], [-9, 17, 0.1], [2, 20, -0.2], [13, 16, 0.2], [20, 7, -0.4], [-22, -2, 0.5]] },
  { kind: 'free', id: 'fishermen', node: TEETH, name: 'The Boat Landing', blurb: 'The Vhar land supplies on this beach.', haunt: 'landing', look: 'cage', backMs: SOON, who: ['folk_fisher', 'folk_farmer', 'folk_fisher', 'folk_farmwife'], called: 'Fisherman', says: THANKS, at: [[-16, -8, 1], [17, -6, -1], [-6, -19, 0.3], [8, -19, -0.3], [23, -14, -1.2], [-23, -14, 1.2]] },
  { kind: 'trail', id: 'cargo', node: TEETH, name: 'The Coast Road', blurb: 'Wheel tracks leave the road here.', from: byRoad(TEETH, THRESHOLD, 420, -12), to: byRoad(TEETH, THRESHOLD, 560, -170), look: 'ruts', last: 'chest', marks: 5,
    says: ['A heavy cart left the road here. The tracks lead inland.', 'One wheel was damaged. It leaves a deep mark on every turn.', 'Broken pieces of a crate lie in the grass.', 'The tracks end here. Somebody carried something on foot.', 'The chest is full of coins and papers with the seal of the harbor.'] },
  // ── Northwood Mill ──
  { kind: 'walk', id: 'ore', node: BELLOWS, name: 'The Mill Road', blurb: 'An ore wagon is waiting on this road.', road: [BELLOWS, BRIDGE], from: 740, to: 305, made: 5, power: 128, strong: 4.5, waves: [['front:spear', 'front:axe', 'front:spear', 'front:slinger', 'front:hound'], ['front:shield', 'front:spear', 'front:axe', 'front:slinger', 'front:slinger', 'front:hound'], ['front:caller', 'front:axe', 'front:spear', 'front:spear', 'front:slinger', 'front:singer']],
    who: { name: 'Hodge Larkin', look: 'folk_carter', sets: 'The wagon is loaded. Keep them away from the oxen.', there: 'We\'re here. That was close.', asked: 'The wagon is heavy. I can\'t go any faster.' },
    with: [{ body: 'front_team_1', name: 'Ore Wagon', aside: 0, behind: 2 }] },
  // ── Stonehill Quarry ──
  { kind: 'burn', id: 'engines', node: BOUGH, name: 'The Siege Yard', blurb: 'The Vhar build siege engines here.', haunt: 'siegeyard', look: 'engine', backMs: BURNT, at: [[-20, 12, 0.5], [0, 22, 0], [20, 12, -0.5], [-26, -8, 0.9], [26, -8, -0.9], [0, -4, 0.2], [-12, -24, 0.3]] },
  { kind: 'free', id: 'carpenters', node: BOUGH, name: 'The Siege Yard', blurb: 'The Vhar build siege engines here.', haunt: 'siegeyard', look: 'cage', backMs: SOON, who: ['folk_miner', 'folk_farmer', 'folk_carter'], called: 'Carpenter', says: THANKS, at: [[-32, 4, 1], [32, 4, -1], [12, -28, -0.3], [-24, -22, 0.6], [25, -21, -0.6], [-11, 30, 0.2]] },
  { kind: 'trail', id: 'wolf', node: BOUGH, name: 'West of the Quarry', blurb: 'Wolf tracks cross the road here.', from: byRoad(BOUGH, LANTERN, 330, 16), to: off(BOUGH, -230, -550), look: 'tracks', marks: 4,
    says: ['The tracks of a wolf pack. One of them is much larger than the others.', 'They crossed the hill here. The tracks are fresh.', 'A killed sheep, half eaten.', 'Wolves are howling close by.'],
    lair: { name: 'The Wolf Den', blurb: 'A pack from the mountains has settled here.', power: 118, foes: [['front:gray_leader', 0, -6], ['front:wild_trunk_wolf', -6, -3], ['front:wild_trunk_wolf', 6, -4], ['front:wild_trunk_wolf', -3, -11]] } },
  // ── Longbridge ──
  { kind: 'hold', id: 'bridge', node: BRIDGE, name: 'The West Bridge', blurb: 'The bridge west of Longbridge.', spot: byRoad(BRIDGE, TEETH, 252, 7), look: 'standard', made: 5, power: 128, begins: 'The banner is up. The Vhar are coming for the bridge.', holds: 'The Vhar have given up the bridge.', lost: 'The banner has fallen. Raise it again.',
    waves: [['front:spear', 'front:spear', 'front:axe', 'front:slinger', 'front:slinger'], ['front:hound', 'front:hound', 'front:hound', 'front:axe', 'front:spear', 'front:spear'], ['front:shield', 'front:shield', 'front:spear', 'front:slinger', 'front:slinger', 'front:singer'], ['front:breaker', 'front:axe', 'front:axe', 'front:spear', 'front:slinger', 'front:slinger'], ['front:caller', 'front:shield', 'front:axe', 'front:spear', 'front:spear', 'front:singer', 'front:slinger']] },
  { kind: 'walk', id: 'flour', node: BRIDGE, name: 'The North Road', blurb: 'The miller\'s wagon is waiting on this road.', road: [BRIDGE, MEADOW], from: 575, to: 240, made: 2, power: 116, strong: 2.4, waves: [['front:raider', 'front:raider', 'front:raid_slinger'], ['front:raid_hound', 'front:raid_hound', 'front:raider', 'front:raider'], ['front:raider', 'front:raider', 'front:raid_slinger', 'front:raid_slinger']],
    who: { name: 'Corin Tull', look: 'folk_carter', sets: 'I tried twice to get through alone. Let\'s go.', there: 'Thank you. My sister will be glad to see this.', asked: 'I can see the village already.' },
    with: [{ body: 'front_team_2', name: 'Flour Wagon', aside: 0, behind: 2 }] },
  // ── Eastbrook ──
  { kind: 'hold', id: 'wounded', node: LANTERN, name: 'The River Road', blurb: 'A wounded soldier lies by this road.', spot: byRoad(LANTERN, BOUGH, 301, -20), look: 'litter', made: 2, power: 122, begins: 'The wounds are bandaged. Wolves have smelled the blood.', holds: 'He is strong enough to be moved now.', lost: 'You were driven away from the wounded soldier. Try again.',
    waves: [['front:wild_low_wolf', 'front:wild_low_wolf', 'front:wild_low_wolf'], ['front:raider', 'front:raid_slinger', 'front:raider'], ['front:raid_hound', 'front:raid_hound', 'front:raider'], ['front:raider', 'front:raid_slinger', 'front:raid_hound']] },
];
