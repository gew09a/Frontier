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
const PART = { landing: 'The Loading Door', tally: 'The Counting Room', loft_way: 'Between the Scales', loft: 'The Weighing Floor', loft_stair: 'The Sack Stair', store: 'The Winter Store', shaft_way: 'The Hoist Gate', shaft: 'The Hoist' } as const;
/** Out again, without the whole way back; and what lies there for whoever has got so far. */
const END: readonly FixtureDef[] = [
  { id: 'way_down', kind: 'exit', name: 'The Loading Hatch', x: 40, z: -18.4, yaw: 0, verb: 'Climb out by the loading hatch', ms: 0, again: true, waits: 'boss:hoistman:down' },
  { id: 'chest_hoist', kind: 'chest', name: 'What Hung on the Hook', x: 49.4, z: -14.6, yaw: -Math.PI / 2, verb: 'Cut it open', ms: 1800, loot: 'hoard', waits: 'boss:hoistman:down' },
];

const THEIRS: Remake = {
  id: 'hall_tally', name: 'The Tally House', blurb: 'There is a mill wheel, and no river. Nobody in there wants to talk about it.', ending: 'Nobody is weighing anything',
  strength: [12, 14], rooms: PART, last: 'hoistman', more: END,
  who: {
    mill_hand: { id: 'front:tally_hand', name: 'Vhar Shoveller', body: 'skirmisher', tint: [HIDE, 0.4], scale: 1.12, level: 12 },
    mill_sweeper: { id: 'front:tally_sweeper', name: 'Floor Sweeper', title: 'Eats What He Finds', body: 'cutthroat', tint: [BONE, 0.45], scale: 0.86, level: 12 },
    mill_clerk: { id: 'front:tally_clerk', name: 'Tally Keeper', title: 'Knows Who Has Eaten', body: 'cultist', tint: [BONE, 0.5], scale: 1.04, level: 12 },
    mill_carrier: { id: 'front:tally_carrier', name: 'Vhar Carrier', body: 'skirmisher', tint: [RED, 0.35], scale: 1.16, level: 12 },
    mill_rigger: { id: 'front:tally_climber', name: 'Rope Climber', body: 'poacher', tint: [SOOT, 0.4], scale: 1.04, level: 13 },
    weigher: { id: 'front:ondreg', name: 'Ondreg the Even', title: 'Weighs Everybody Once', body: 'cultist', tint: [HIDE, 0.45], scale: 1.6, level: 13 },
    hoistman: { id: 'front:harl', name: 'Harl', title: 'The Upper End of the Rope', body: 'champion', tint: [SOOT, 0.4], scale: 1.3, level: 14 },
    sackman: { id: 'front:dunn', name: 'Dunn', title: 'The Lower End', body: 'champion', tint: [HIDE, 0.5], scale: 1.36, level: 14 },
  },
  // An ability has one name, whoever uses it: these have to do for both lives.
  calls: { e_mill_entry: 'Struck Off the List', e_mill_sweep: 'Out of the Way', e_mill_let_go: 'From Above', e_mill_carry: 'Coming Through', e_short_measure: 'Kept Back', e_sack_row: 'A Row of Sacks', e_drop_in: 'Down With Me' },
  words: {
    'The Loft Door': 'The Loading Door', 'The Sack Stair': 'The Sack Stair',
    'East pan. Light, I find.': 'East pan. Not worth feeding.', 'West pan. Light, I find.': 'West pan. Not worth feeding.', 'Somebody is leaning on this.': 'Somebody has his foot on this. Somebody always has.',
    'Up. Your turn, Sack.': 'Up with me. Down with you, Dunn.', 'Up again. He is heavier than he was.': 'Up again. You have been at the sausages, Dunn.', 'Sack? Pull. Sack?': 'Dunn? Pull. Dunn?',
    'The sack door hangs open. There are stairs down': 'The store is open, and there are stairs down to it', 'The rope runs out, and a door at the west side gives': 'The rope runs out. Somebody is going to go hungry over there',
    'Not while they are counting.': 'Not while they are counting it.',
  },
  fixtures: {
    exit: { name: 'The Loading Door', verb: 'Go back outside' },
    chest_store: { name: 'The Captain\'s Share', verb: 'Open the crate' },
    book_tally: { name: 'The Tally', text: 'Red Meadow, eleven sheep. Longbridge, forty sacks. The Bellows, forty sacks and an ox, they work hard. The High Seat, whatever it asks for. At the bottom, small: those from the hole in the air, nothing. They will not be here long.' },
    book_scale: { name: 'A Board by the Scales', text: 'Everybody is weighed once, in the spring. Whoever is too light carries. Whoever is too heavy explains. Below it somebody has drawn Ondreg on one pan, and an ox on the other, and the ox goes up.' },
    book_hoist: { name: 'Scratched into a Post', text: 'One up, one down. That is the whole of it. I have told him for twenty years. Dunn, if you can read this: let go when I say so, and not before. If you cannot read this, ask somebody.' },
  },
};

/** The second life. Whoever steals a mill had better look who is still in it. */
const AFTER: Remake = {
  ...THEIRS, id: 'hall_tally_after', blurb: 'They took the mill from somebody. It turns out that he came along with it.', ending: 'The last shift is over', strength: [12, 14],
  who: {
    mill_hand: { id: 'front:shift_hand', name: 'Hand of the Last Shift', body: 'drowned', tint: ['#8a7a5c', 0.4], scale: 1, level: 12 },
    mill_sweeper: { id: 'front:shift_sweeper', name: 'Sweeper of the Last Shift', body: 'drowned', tint: ['#d8d0bc', 0.55], scale: 0.84, level: 12 },
    mill_clerk: { id: 'front:shift_clerk', name: 'Clerk of the Last Shift', body: 'bone_mage', tint: ['#5c5040', 0.4], scale: 0.96, level: 12 },
    mill_carrier: { id: 'front:shift_carrier', name: 'Carrier of the Last Shift', body: 'skeleton', tint: ['#8a7a5c', 0.45], scale: 1.04, level: 12 },
    mill_rigger: { id: 'front:shift_rigger', name: 'Rigger of the Last Shift', body: 'ghoul', tint: ['#6a5a48', 0.45], scale: 0.98, level: 13 },
    weigher: { id: 'front:shift_master', name: 'The Shift Master', title: 'Counts Them In, Counts Them Out', body: 'bone_mage', tint: ['#7a6a50', 0.42], scale: 1.55, level: 13 },
    hoistman: { id: 'front:shift_upper', name: 'The Upper Man', title: 'Has Not Let Go', body: 'cutthroat', tint: ['#5a6a5c', 0.45], scale: 1.4, level: 14 },
    sackman: { id: 'front:shift_lower', name: 'The Lower Man', title: 'Nor Has He', body: 'cutthroat', tint: ['#8a7a5c', 0.55], scale: 1.45, level: 14 },
  },
  words: {
    ...THEIRS.words,
    'East pan. Light, I find.': 'East pan. You are not one of mine.', 'West pan. Light, I find.': 'West pan. You are not one of mine.', 'Somebody is leaning on this.': 'There are too many of you for this shift.',
    'Up. Your turn, Sack.': 'My turn up. Hold on, down there.', 'Up again. He is heavier than he was.': 'Up again. We said until the bell. Has anybody heard a bell?', 'Sack? Pull. Sack?': 'Are you still there? I still have you.',
    'The sack door hangs open. There are stairs down': 'The store door has come open, and there is a draught on the stairs', 'The rope runs out, and a door at the west side gives': 'The rope runs out, and it is very quiet in the mill',
    'Not while they are counting.': 'Not while they stand round it.',
  },
  fixtures: {
    ...THEIRS.fixtures,
    chest_store: { name: 'The Wage Box', verb: 'Open the box' },
    book_tally: { name: 'The Shift Book', text: 'Forty in. Then a line in another hand, with claws in it: mill taken, forty head, all of it to be brought home. Then the first hand again, much later, and very neat. Forty in. Nobody has gone out.' },
    book_hoist: { name: 'Scratched into a Post', text: 'One up, one down. Under the old scratches there are new ones: I still have him. Do not cut the rope.' },
  },
};

export const tallyTheirs = (): DungeonPiece => remake(MILL, THEIRS), tallyAfter = (): DungeonPiece => remake(MILL, AFTER);
