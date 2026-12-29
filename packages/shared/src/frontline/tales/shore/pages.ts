import { costAt } from '../../gear/pace.ts';
import type { TaleDef } from '../../../realm/tale.ts';
import { ALWAYS, THEIRS, UNTIL_OURS, place, war, who, type Pen } from '../write.ts';
import { STAIR, THRESHOLD } from './nodes.ts';

/** From the portal to the first place that is ours: six pages, one after the other. Whoever comes later begins with the same two and goes on where the war is. */
export const pages = ({ quest }: Pen): readonly TaleDef[] => [
  quest(THRESHOLD, 'muster', {
    page: 1, name: 'Somebody Who Can Stand', giver: 'front:captain', ender: 'front:smith', open: ALWAYS, deeds: 40,
    text: 'You\'re on your feet. That puts you ahead of most of what came through this morning.\n\nGo and see Pike, he has what\'s left of our world in crates. Then see Holt, the smith. She\'ll want to look at your hands.',
    calls: 'And stay away from the portal! It has nothing more to say to us!',
    wait: 'Pike\'s by the carts, counting. Holt\'s at her bench, hitting something.',
    done: 'All ten fingers. You\'d be surprised what that\'s worth today.\n\nWhat you\'re wearing is rubbish, by the way. I\'m allowed to say so, I handed it out.',
    goals: [
      { t: 'talk', who: who('front:quartermaster'), label: 'See Ansel Pike, the quartermaster', says: 'Name? No, don\'t tell me. I\'d only have to cross it out.\n\nYou\'ve been given two weapons, and both are bad. One\'s in your hands, the other\'s in your bag. Try the other one before you need it.' },
      { t: 'talk', label: 'See Berrit Holt, the smith' },
    ],
  }),
  // As much as the hungriest of the four takes: a staff has eight of oak in it, a crossbow four of iron, before the pace of gear has its say (gear/pace.ts).
  quest(THRESHOLD, 'first', {
    page: 2, name: 'Something That Is Yours', giver: 'front:smith', after: ['muster'], open: ALWAYS, deeds: 60, goods: { potion: 2, strand_iron: 6, wreck_oak: 6 },
    text: 'What you\'ve got there will do for a goat. For one of theirs it won\'t. You\'d hit him, and he\'d look at you.\n\nSo we make you a weapon. There\'s iron in the cliff, and oak from a wreck. Bring me both.',
    calls: 'If it moves, it isn\'t iron!',
    wait: 'Grey lumps in the rock, grey planks beside the road. Axe, staff, bow or crossbow, what I\'ve asked for does for any of them. Then here, to my bench.',
    done: 'It\'s crooked. But it\'s the first thing in this whole country that\'s yours.\n\nIt\'ll wear out. Come back when it does, and bring more iron.',
    cheers: 'Tell them who made it! No, wait! Tell them you did!',
    goals: [
      { t: 'gather', of: ['wreck_oak'], count: costAt(8, 0), label: 'Oak from the wreck, for the haft', area: place(THRESHOLD) }, { t: 'gather', of: ['strand_iron'], count: costAt(4, 0), label: 'Iron out of the cliff, for the rest', area: place(THRESHOLD) },
      { t: 'war', act: 'made', count: 1, label: 'Make a weapon of it at the field bench', area: place(THRESHOLD), stage: 1 },
    ],
  }),
  quest(STAIR, 'rook', {
    page: 3, name: 'Looks Like a Bush', giver: 'front:scout', ender: 'shore:rook', after: ['first'], open: THEIRS, deeds: 30,
    text: 'There\'s a fire on the cliff up north. We call it Gull Stair. My brother Rook has been lying in the grass under it since dawn, counting.\n\nGo and lie next to him. He\'ll tell you whom to hit.',
    calls: 'Take the horse! And get off before they hear it!',
    wait: 'Up the north road. He\'s the one who looks like a bush.',
    done: 'Get down. Lower. So that\'s what my sister calls sending help. One.\n\nWell, there\'s one of me.',
    goals: [{ t: 'talk', label: 'Find Rook on the road to Gull Stair' }],
  }),
  quest(STAIR, 'camps', {
    page: 4, name: 'Lot by Lot', giver: 'shore:rook', after: ['rook'], open: THEIRS, deeds: 100, goods: { potion: 3 }, gear: { slot: 'hands', ilvl: 13, rarity: 'uncommon' },
    text: 'Two camps before it, eleven men each, in two lots. One lot doesn\'t care much what happens to the other.\n\nSo take them lot by lot and break both camps. And bring friends. Behind them it goes on, yard by yard, and the last one hits back.',
    late: 'There were two camps, eleven men each. Were. I\'ve been lying here looking at the smoke, and I\'d like to know whom to thank.\n\nGood. Behind them it goes on, yard by yard, and the last one hits back.',
    calls: 'Blow the horn before you go in! Ours have been sitting about at the portal all day!',
    wait: 'Horn first, then lot by lot. If twenty of them look at you, you\'ve gone too far in.',
    done: 'I had a stroke in my book for each of them. I\'ve crossed out all twenty-two. That\'s the most I\'ve ever got done in a day.',
    goals: [war('camp', STAIR, 'Camps broken before Gull Stair', 2)],
  }),
  quest(STAIR, 'orsk', {
    page: 5, name: 'He Has the Hides Counted', giver: 'shore:rook', after: ['camps'], open: UNTIL_OURS, deeds: 150, gear: { slot: 'weapon', ilvl: 13, rarity: 'uncommon' },
    text: 'Four yards behind the camps, and at the back sits Orsk. He decides who eats. Empty the yards, and he has to come out himself.\n\nThen plant our banner and stay with it. They\'ll come up the road and want it back. Three times, by the look of them.',
    late: 'The big one was Orsk. He decided who eats. I watched him fall over from here, and now nobody up there knows whose turn it is.\n\nThat leaves the banner. It has to stand until they\'ve come up the road three times and gone home twice.',
    over: 'Orsk is dead, and our banner is up, and it\'s stayed up. That\'s this page, and the next one, and I hadn\'t even sharpened the pencil.\n\nSay something, so I can write down who it was.',
    calls: 'Beside him, not in front of him! He only has the one idea!',
    wait: 'The yards first, then Orsk, then the banner. Stand next to it, not behind it. It\'s cloth.',
    done: 'Still standing, both of you. I\'d have bet against it.\n\nI did bet against it. I owe Tamsin a spoon.',
    goals: [war('captain', STAIR, 'Kill Orsk'), war('held', STAIR, 'Plant the banner on Gull Stair, and hold it', 1, { stage: 1 })],
  }),
  quest(STAIR, 'wagon', {
    page: 6, name: 'Somebody Has to Live There', giver: 'shore:rook', ender: 'shore:marn', after: ['orsk'], open: UNTIL_OURS, deeds: 150, goods: { potion: 3, strand_iron: 7, wreck_oak: 7 },
    text: 'A banner on a rock is washing. It needs people, and they\'re back at the portal with two wagons and no idea.\n\nHelp them load, then walk with them. They\'re slow, and they smell of ox. Somebody up here will find that interesting.',
    calls: 'If something comes out of a bush, that isn\'t me!',
    wait: 'Down to the portal, lend a hand in the yard, and then back up beside the wagons. Beside. Not half a mile ahead.',
    done: 'So this is it. They told me there\'d be a view.\n\nMarn Askew. I run this place. I\'ve been running it since I got down from that wagon. Thank you for the road.',
    cheers: 'You! Tents there! No, there! Away from the edge!',
    // Five take a bit off the clock that is about as long as one would else stand beside the wagons and wait.
    goals: [war('load', STAIR, 'Lend a hand with the loading', 5), war('walk', STAIR, 'Walk the wagons up to Gull Stair', 1, { stage: 1 })],
  }),
];
