import type { DungeonPiece } from '../../dungeons/list.ts';
import { MILL } from '../../dungeons/sunken_mill/index.ts';
import type { FixtureDef } from '../../dungeons/types.ts';
import { remake, type Remake } from './remake.ts';

/**
 * The Hammer House: the lower floors of the same mill, where the wheel is. The Vhar have taken the stones out and hung hammers in: everything their best
 * men wear comes from here. Charcoal dust lies on the floor a hand deep, and it burns white.
 */
const HIDE = '#7a4f34', BONE = '#cfc4a8', RED = '#7d2a20', SOOT = '#2e2a2a', ASH = '#8d8880';
const PART = { shaft_stair: 'The Coal Stairs', bolting: 'The Sorting Floor', meal_way: 'The Fire Door', meal: 'The Furnace Floor', wet_stair: 'The Lower Stairs', wheel_walk: 'The Water Troughs', pit_way: 'The Wheel Door', wheel_pit: 'The Water Wheel' } as const;
const Q = Math.PI / 2;
const MORE: readonly FixtureDef[] = [
  { id: 'exit', kind: 'exit', name: 'Coal Stairs', x: 27.2, z: -10.8, yaw: -Q, verb: 'Go outside', ms: 0, again: true },
  { id: 'chest_anvil', kind: 'chest', name: 'Weapon Crate', x: -4.6, z: 0.4, yaw: Math.PI, verb: 'Open the crate', ms: 1600, loot: 'chest', needs: 'pack:dresser:down', else: 'You can\'t do that in combat.' },
  { id: 'chest_wheel', kind: 'chest', name: 'Quenching Trough', x: -42.6, z: 50, yaw: Math.PI, verb: 'Search the trough', ms: 1800, loot: 'hoard', waits: 'boss:wheelbound:down' },
  { id: 'way_out', kind: 'exit', name: 'Water Gate', x: -22.4, z: 50.6, yaw: Math.PI, verb: 'Leave through the water gate', ms: 0, again: true, waits: 'boss:wheelbound:down' },
  { id: 'book_orders', kind: 'book', name: 'Order Board', x: 10.8, z: -20.4, yaw: -Q, verb: 'Read the board', ms: 0, again: true, text: 'Two hundred axes for Eastgate. Eighty for Highridge Mine. New order from the warlord: work faster. Enemies have come through a portal in the west.' },
];
const THEIRS: Remake = {
  id: 'hall_hammer', name: 'The Foundry', blurb: 'The Vhar make weapons for their army here.', ending: 'The Foundry has been cleared', strength: [14, 16], rooms: PART, last: 'wheelbound', more: MORE, omits: ['wheel_sluice', 'chest_wheel', 'crooked_door'],
  who: {
    mill_hand: { id: 'front:hammer_hand', name: 'Vhar Hammerman', body: 'skirmisher', tint: [SOOT, 0.45], scale: 1.14, level: 14 },
    mill_sweeper: { id: 'front:hammer_sweeper', name: 'Vhar Sweeper', body: 'cutthroat', tint: [ASH, 0.55], scale: 0.86, level: 14 },
    mill_carrier: { id: 'front:hammer_carrier', name: 'Vhar Carrier', body: 'skirmisher', tint: [RED, 0.4], scale: 1.18, level: 14 },
    mill_rigger: { id: 'front:hammer_bellows', name: 'Vhar Bellowsman', body: 'poacher', tint: [SOOT, 0.5], scale: 1.06, level: 14 },
    mill_sifter: { id: 'front:hammer_stoker', name: 'Vhar Stoker', body: 'cultist', tint: [SOOT, 0.4], scale: 1.04, level: 15 },
    mill_dresser: { id: 'front:hammer_smith', name: 'Vhar Smith', body: 'brute', tint: [SOOT, 0.35], scale: 1.24, level: 15 },
    mill_drawn: { id: 'front:hammer_quencher', name: 'Vhar Quencher', body: 'cultist', tint: [HIDE, 0.55], scale: 1.04, level: 15 },
    old_grist: { id: 'front:hobrek', name: 'Foreman Hobrek', body: 'brute', tint: [ASH, 0.45], scale: 1.75, level: 15 },
    wheelbound: { id: 'front:morva', name: 'Overseer Morva', body: 'cultist', tint: [BONE, 0.4], scale: 1.8, level: 16 },
  },
  words: {
    'The Crooked Stair': 'The Coal Stairs', 'The Wet Stair': 'The Lower Stairs',
    'Lights. Lights in the dust.': 'More air! Make it hotter!', 'Eleven of us did not go through. Come and be twelve.': 'Throw them into the fire!', 'It is all in the air now.': 'Breathe the ash!',
    'The dust settles. Below you it is wet': 'The fire goes down, and the way to the lower floor is open',
  },
  fixtures: { book_sacks: { name: 'Warning Sign', verb: 'Read the sign', text: 'Danger! No open fire past this point. Eleven workers have died here.' } },
  rules: [{ on: 'boss:wheelbound:down', do: [{ t: 'banner', text: 'The wheel turns by itself now' }] }],
};
/** The second life: those whom the fire kept. */
const AFTER: Remake = {
  ...THEIRS, id: 'hall_hammer_after', blurb: 'The Vhar are gone, but the burnt smiths have risen from the ashes.', ending: 'The Foundry has been cleared',
  who: {
    mill_hand: { id: 'front:burnt_hand', name: 'Burnt Striker', body: 'skeleton', tint: [SOOT, 0.5], scale: 1.08, level: 14 },
    mill_sweeper: { id: 'front:burnt_sweeper', name: 'Cinder Imp', body: 'ghoul', tint: [ASH, 0.6], scale: 0.8, level: 14 },
    mill_carrier: { id: 'front:burnt_carrier', name: 'Burnt Carrier', body: 'skeleton', tint: [RED, 0.35], scale: 1.12, level: 14 },
    mill_rigger: { id: 'front:burnt_bellows', name: 'Ash Revenant', body: 'ghoul', tint: [SOOT, 0.5], scale: 1, level: 14 },
    mill_sifter: { id: 'front:burnt_stoker', name: 'Burnt Stoker', body: 'bone_mage', tint: [SOOT, 0.45], scale: 0.98, level: 15 },
    mill_dresser: { id: 'front:burnt_smith', name: 'The Burnt Smith', body: 'revenant', tint: [ASH, 0.4], scale: 1.24, level: 15 },
    mill_drawn: { id: 'front:burnt_quencher', name: 'Drowned Quencher', body: 'drowned_monk', tint: [HIDE, 0.4], scale: 1, level: 15 },
    old_grist: { id: 'front:burnt_heap', name: 'Slag Golem', body: 'charnel_hulk', tint: [ASH, 0.45], scale: 1.3, level: 15 },
    wheelbound: { id: 'front:the_race', name: 'River Horror', body: 'water_elemental', tint: ['#4f7a78', 0.15], scale: 1.7, level: 16 },
  },
  words: { ...THEIRS.words, 'Lights. Lights in the dust.': 'The fire flares up!', 'Eleven of us did not go through. Come and be twelve.': 'Something rises from the ashes!', 'It is all in the air now.': 'It glows from the inside!', 'The dust settles. Below you it is wet': 'The way to the lower floor is open' },
  fixtures: { book_sacks: { name: 'Warning Sign', verb: 'Read the sign', text: 'Danger! No open fire past this point. Twelve workers have died here.' } },
};
export const hammerTheirs = (): DungeonPiece => remake(MILL, THEIRS), hammerAfter = (): DungeonPiece => remake(MILL, AFTER);
