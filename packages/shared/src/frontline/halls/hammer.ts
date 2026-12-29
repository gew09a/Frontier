import type { DungeonPiece } from '../../dungeons/list.ts';
import { MILL } from '../../dungeons/sunken_mill/index.ts';
import type { FixtureDef } from '../../dungeons/types.ts';
import { remake, type Remake } from './remake.ts';

/**
 * The Hammer House: the lower floors of the same mill, where the wheel is. The Vhar have taken the stones out and hung hammers in: everything their best
 * men wear comes from here. Charcoal dust lies on the floor a hand deep, and it burns white.
 */
const HIDE = '#7a4f34', BONE = '#cfc4a8', RED = '#7d2a20', SOOT = '#2e2a2a', ASH = '#8d8880';
const PART = { shaft_stair: 'The Coal Stair', bolting: 'The Sorting Floor', meal_way: 'The Fire Door', meal: 'The Fire Floor', wet_stair: 'The Trough Stair', wheel_walk: 'The Troughs', pit_way: 'The Wheel Door', wheel_pit: 'The Wheel' } as const;
const Q = Math.PI / 2;
const MORE: readonly FixtureDef[] = [
  { id: 'exit', kind: 'exit', name: 'The Coal Stair', x: 27.2, z: -10.8, yaw: -Q, verb: 'Go back outside', ms: 0, again: true },
  { id: 'chest_anvil', kind: 'chest', name: 'Not Yet Collected', x: -4.6, z: 0.4, yaw: Math.PI, verb: 'Open the crate', ms: 1600, loot: 'chest', needs: 'pack:dresser:down', else: 'Not while somebody is swinging a hammer over it.' },
  { id: 'chest_wheel', kind: 'chest', name: 'What Was Cooling', x: -42.6, z: 50, yaw: Math.PI, verb: 'Take it out of the water', ms: 1800, loot: 'hoard', waits: 'boss:wheelbound:down' },
  { id: 'way_out', kind: 'exit', name: 'The Water Gate', x: -22.4, z: 50.6, yaw: Math.PI, verb: 'Wade out by the water gate', ms: 0, again: true, waits: 'boss:wheelbound:down' },
  { id: 'book_orders', kind: 'book', name: 'Slate on the Wall', x: 10.8, z: -20.4, yaw: -Q, verb: 'Read the slate', ms: 0, again: true, text: 'Two hundred axes for the High Seat. Eighty for Windgate. For ourselves, what falls off. Under it a new line, with more chalk than the others: AND NOW FASTER, SOMEBODY HAS COME THROUGH A HOLE.' },
];
const THEIRS: Remake = {
  id: 'hall_hammer', name: 'The Hammer House', blurb: 'One feels it in the ground before one hears it. They never stop, and nor does the wheel.', ending: 'The hammers hang still', strength: [14, 16], rooms: PART, last: 'wheelbound', more: MORE, omits: ['wheel_sluice', 'chest_wheel', 'crooked_door'],
  who: {
    mill_hand: { id: 'front:hammer_hand', name: 'Vhar Striker', body: 'skirmisher', tint: [SOOT, 0.45], scale: 1.14, level: 14 },
    mill_sweeper: { id: 'front:hammer_sweeper', name: 'Ash Sweeper', title: 'Has Eyebrows Somewhere', body: 'cutthroat', tint: [ASH, 0.55], scale: 0.86, level: 14 },
    mill_carrier: { id: 'front:hammer_carrier', name: 'Iron Carrier', body: 'skirmisher', tint: [RED, 0.4], scale: 1.18, level: 14 },
    mill_rigger: { id: 'front:hammer_bellows', name: 'Bellows Hand', body: 'poacher', tint: [SOOT, 0.5], scale: 1.06, level: 14 },
    mill_sifter: { id: 'front:hammer_stoker', name: 'Vhar Stoker', body: 'cultist', tint: [SOOT, 0.4], scale: 1.04, level: 15 },
    mill_dresser: { id: 'front:hammer_smith', name: 'Vhar Smith', title: 'Does Not Look Up', body: 'brute', tint: [SOOT, 0.35], scale: 1.24, level: 15 },
    mill_drawn: { id: 'front:hammer_quencher', name: 'Quencher', body: 'cultist', tint: [HIDE, 0.55], scale: 1.04, level: 15 },
    old_grist: { id: 'front:hobrek', name: 'Hobrek Ashlung', title: 'Has Breathed Worse', body: 'brute', tint: [ASH, 0.45], scale: 1.75, level: 15 },
    wheelbound: { id: 'front:morva', name: 'Morva Quench', title: 'Everything Goes Cold in the End', body: 'cultist', tint: [BONE, 0.4], scale: 1.8, level: 16 },
  },
  words: {
    'The Crooked Stair': 'The Coal Stair', 'The Wet Stair': 'The Trough Stair',
    'Lights. Lights in the dust.': 'More air. Look how white it gets.', 'Eleven of us did not go through. Come and be twelve.': 'Sweep them up. They can go in with the coal.', 'It is all in the air now.': 'Breathe in. Go on. I have for thirty years.',
    'The dust settles. Below you it is wet': 'The fire goes down. From below comes the wheel, and somebody singing to it',
  },
  fixtures: { book_sacks: { name: 'Painted on a Bin', verb: 'Read the paint', text: 'NO BARE LIGHTS PAST HERE. Below it, in several hands, eleven strokes, and a twelfth that somebody has not finished.' } },
  rules: [{ on: 'boss:wheelbound:down', do: [{ t: 'banner', text: 'The wheel turns by itself now, and nothing hangs on it' }] }],
};
/** The second life: those whom the fire kept. */
const AFTER: Remake = {
  ...THEIRS, id: 'hall_hammer_after', blurb: 'The fire is out. Some of those who fell into it have not been told.', ending: 'Cold iron',
  who: {
    mill_hand: { id: 'front:burnt_hand', name: 'Burnt Striker', body: 'skeleton', tint: [SOOT, 0.5], scale: 1.08, level: 14 },
    mill_sweeper: { id: 'front:burnt_sweeper', name: 'Clinker', body: 'ghoul', tint: [ASH, 0.6], scale: 0.8, level: 14 },
    mill_carrier: { id: 'front:burnt_carrier', name: 'Burnt Carrier', body: 'skeleton', tint: [RED, 0.35], scale: 1.12, level: 14 },
    mill_rigger: { id: 'front:burnt_bellows', name: 'Out of the Ash', body: 'ghoul', tint: [SOOT, 0.5], scale: 1, level: 14 },
    mill_sifter: { id: 'front:burnt_stoker', name: 'Burnt Stoker', body: 'bone_mage', tint: [SOOT, 0.45], scale: 0.98, level: 15 },
    mill_dresser: { id: 'front:burnt_smith', name: 'The Smith Who Stayed', title: 'Still Does Not Look Up', body: 'revenant', tint: [ASH, 0.4], scale: 1.24, level: 15 },
    mill_drawn: { id: 'front:burnt_quencher', name: 'Under the Trough', body: 'drowned_monk', tint: [HIDE, 0.4], scale: 1, level: 15 },
    old_grist: { id: 'front:burnt_heap', name: 'The Slag Heap', title: 'Eleven of Them, and Not in Order', body: 'charnel_hulk', tint: [ASH, 0.45], scale: 1.3, level: 15 },
    wheelbound: { id: 'front:the_race', name: 'What the Wheel Pulled In', title: 'It Was on Its Way to the Sea', body: 'water_elemental', tint: ['#4f7a78', 0.15], scale: 1.7, level: 16 },
  },
  words: { ...THEIRS.words, 'Lights. Lights in the dust.': 'It crackles. It might be a word.', 'Eleven of us did not go through. Come and be twelve.': 'Something falls off the heap and gets up.', 'It is all in the air now.': 'It glows from the inside.', 'The dust settles. Below you it is wet': 'It lies still. Down below something heavy goes round in the water' },
  fixtures: { book_sacks: { name: 'Painted on a Bin', verb: 'Read the paint', text: 'NO BARE LIGHTS PAST HERE. Somebody has finished the twelfth stroke, and begun a new row.' } },
};
export const hammerTheirs = (): DungeonPiece => remake(MILL, THEIRS), hammerAfter = (): DungeonPiece => remake(MILL, AFTER);
