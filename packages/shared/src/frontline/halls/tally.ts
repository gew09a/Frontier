import { MILL } from '../../dungeons/sunken_mill/index.ts';
import type { DungeonPiece } from '../../dungeons/list.ts';
import type { FixtureDef } from '../../dungeons/types.ts';
import { remake, type Remake } from './remake.ts';

/**
 * The Tally House: the upper half of a tide mill, from the loft door to the hoist. The Vhar have carried it here from somebody they had beaten,
 * wheel and all, and there is no water within a mile. Everything their garrisons eat goes over its scales.
 */
const HIDE = '#7a4f34', BONE = '#cfc4a8', RED = '#7d2a20', SOOT = '#2e2a2a';
/** From the loft door to the hoist: five floors of the old one, and none of the wet ones. */
const PART = { landing: 'The Loading Dock', tally: 'The Sorting Room', loft_way: 'The Upper Stairs', loft: 'The Grain Floor', loft_stair: 'The Back Stairs', store: 'The Cold Store', shaft_way: 'The Hoist Gate', shaft: 'The Hoist' } as const;
/** Out again, without the whole way back; and what lies there for whoever has got so far. */
const END: readonly FixtureDef[] = [
  { id: 'way_down', kind: 'exit', name: 'Loading Hatch', x: 40, z: -18.4, yaw: 0, verb: 'Leave through the loading hatch', ms: 0, again: true, waits: 'boss:hoistman:down' },
  { id: 'chest_hoist', kind: 'chest', name: 'Supply Sack', x: 49.4, z: -14.6, yaw: -Math.PI / 2, verb: 'Open the sack', ms: 1800, loot: 'hoard', waits: 'boss:hoistman:down' },
];

const THEIRS: Remake = {
  id: 'hall_tally', name: 'The Granary', blurb: 'A Vhar granary that feeds the soldiers at the front.', ending: 'The Granary has been cleared',
  strength: [12, 14], rooms: PART, last: 'hoistman', more: END,
  who: {
    mill_hand: { id: 'front:tally_hand', name: 'Vhar Laborer', body: 'skirmisher', tint: [HIDE, 0.4], scale: 1.12, level: 12 },
    mill_sweeper: { id: 'front:tally_sweeper', name: 'Vhar Sweeper', body: 'cutthroat', tint: [BONE, 0.45], scale: 0.86, level: 12 },
    mill_clerk: { id: 'front:tally_clerk', name: 'Vhar Quartermaster', body: 'cultist', tint: [BONE, 0.5], scale: 1.04, level: 12 },
    mill_carrier: { id: 'front:tally_carrier', name: 'Vhar Carrier', body: 'skirmisher', tint: [RED, 0.35], scale: 1.16, level: 12 },
    mill_rigger: { id: 'front:tally_climber', name: 'Vhar Rigger', body: 'poacher', tint: [SOOT, 0.4], scale: 1.04, level: 13 },
    weigher: { id: 'front:ondreg', name: 'Overseer Ondreg', body: 'cultist', tint: [HIDE, 0.45], scale: 1.6, level: 13 },
    hoistman: { id: 'front:harl', name: 'Harl', body: 'champion', tint: [SOOT, 0.4], scale: 1.3, level: 14 },
    sackman: { id: 'front:dunn', name: 'Dunn', body: 'champion', tint: [HIDE, 0.5], scale: 1.36, level: 14 },
  },
  words: {
    'The Loft Door': 'The Loading Dock', 'The Sack Stair': 'The Back Stairs',
    'East pan. Light, I find.': 'You will get nothing here!', 'West pan. Light, I find.': 'Intruders! Stop them!', 'Somebody is leaning on this.': 'Hold the floor!',
    'Up. Your turn, Sack.': 'Dunn, your turn! Pull me up!', 'Up again. He is heavier than he was.': 'Pull me up again, Dunn!', 'Sack? Pull. Sack?': 'Dunn? Dunn!',
    'The sack door hangs open. There are stairs down': 'The door to the cold store is open', 'The rope runs out, and a door at the west side gives': 'The way out is open',
    'Not while they are counting.': 'You can\'t do that in combat.',
  },
  fixtures: {
    exit: { name: 'Loading Dock', verb: 'Go outside' },
    chest_store: { name: 'Supply Crate', verb: 'Open the crate' },
    book_tally: { name: 'Supply Records', text: 'Eleven sheep from Greenfield. Forty sacks of grain from Longbridge. Forty sacks to Northwood Mill, and one ox. Everything else goes to Eastgate.' },
    book_scale: { name: 'Notice on the Wall', text: 'Every sack is weighed before it leaves the building. Anybody who steals grain will be whipped. By order of Overseer Ondreg.' },
    book_hoist: { name: 'Note on a Post', text: 'Only one of you rides the hoist at a time. The other one holds the rope. Harl, this means you.' },
  },
};

/** The second life. Whoever steals a mill had better look who is still in it. */
const AFTER: Remake = {
  ...THEIRS, id: 'hall_tally_after', blurb: 'The Vhar are gone. The people they killed here have risen.', ending: 'The Granary has been cleared', strength: [12, 14],
  who: {
    mill_hand: { id: 'front:shift_hand', name: 'Undead Laborer', body: 'drowned', tint: ['#8a7a5c', 0.4], scale: 1, level: 12 },
    mill_sweeper: { id: 'front:shift_sweeper', name: 'Undead Sweeper', body: 'drowned', tint: ['#d8d0bc', 0.55], scale: 0.84, level: 12 },
    mill_clerk: { id: 'front:shift_clerk', name: 'Undead Clerk', body: 'bone_mage', tint: ['#5c5040', 0.4], scale: 0.96, level: 12 },
    mill_carrier: { id: 'front:shift_carrier', name: 'Undead Carrier', body: 'skeleton', tint: ['#8a7a5c', 0.45], scale: 1.04, level: 12 },
    mill_rigger: { id: 'front:shift_rigger', name: 'Undead Rigger', body: 'ghoul', tint: ['#6a5a48', 0.45], scale: 0.98, level: 13 },
    weigher: { id: 'front:shift_master', name: 'The Foreman\'s Shade', body: 'bone_mage', tint: ['#7a6a50', 0.42], scale: 1.55, level: 13 },
    hoistman: { id: 'front:shift_upper', name: 'Shade of Harl', body: 'cutthroat', tint: ['#5a6a5c', 0.45], scale: 1.4, level: 14 },
    sackman: { id: 'front:shift_lower', name: 'Shade of Dunn', body: 'cutthroat', tint: ['#8a7a5c', 0.55], scale: 1.45, level: 14 },
  },
  words: {
    ...THEIRS.words,
    'East pan. Light, I find.': 'Get out!', 'West pan. Light, I find.': 'This is our mill!', 'Somebody is leaning on this.': 'More of them! Kill them!',
    'Up. Your turn, Sack.': 'My turn. Hold the rope!', 'Up again. He is heavier than he was.': 'Pull me up again!', 'Sack? Pull. Sack?': 'Dunn? Are you still there?',
    'The sack door hangs open. There are stairs down': 'The door to the cold store is open', 'The rope runs out, and a door at the west side gives': 'The way out is open',
    'Not while they are counting.': 'You can\'t do that in combat.',
  },
  fixtures: {
    ...THEIRS.fixtures,
    chest_store: { name: 'Wage Box', verb: 'Open the box' },
    book_tally: { name: 'Work Book', text: 'Forty workers came in this morning. Below it, in another hand: the mill has been taken by the Vhar, and nobody is to leave alive.' },
    book_hoist: { name: 'Note on a Post', text: 'I still have hold of the rope. Don\'t cut it.' },
  },
};

export const tallyTheirs = (): DungeonPiece => remake(MILL, THEIRS), tallyAfter = (): DungeonPiece => remake(MILL, AFTER);
