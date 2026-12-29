import type { EnemyId } from '../../../data/enemies.ts';
import type { TaleDef } from '../../../realm/tale.ts';
import { frontHides } from '../../gear/materials.ts';
import { costAt } from '../../gear/pace.ts';
import { COUNTER } from '../outlaws.ts';
import { ALWAYS, place, war, who, type Pen } from '../write.ts';
import { COUNTRY, HILL, LAMP, THRESHOLD } from './nodes.ts';

/**
 * The first evening: nine pages, one after the other, and nobody of theirs in it before the last. Whoever has come through has nothing, and so has everybody
 * else: supper, blankets, a weapon that was meant to be one, a lamp that goes out, how much country there is, a second bed, three things to wear. Only then
 * somebody of theirs, alone, and it is seen what all of that was for. About two hours; and then the captain has three roads to choose from (chain.ts).
 */
const HIDES = frontHides(COUNTRY[THRESHOLD]).map(([, id]) => id), WOOD = ['wreck_oak'], IRON = ['strand_iron'], ROUND = place(THRESHOLD, '_round');
export const pages = ({ quest }: Pen): readonly TaleDef[] => [
  quest(THRESHOLD, 'muster', {
    page: 1, name: 'Somebody Who Can Stand', giver: 'front:captain', ender: 'shore:hanna', open: ALWAYS, deeds: 40,
    text: 'You\'re on your feet. That puts you ahead of most of what came through this morning.\n\nThey\'ll come for us, but not tonight, they\'re still counting. Tonight it\'s the cold, and supper. See Pike about what there is. Then see Hanna about what there isn\'t.',
    calls: 'And stay away from the portal! It has nothing more to say to us!',
    wait: 'Pike\'s by the carts, counting. Hanna\'s at her oven, and it\'s empty.',
    done: 'You look hungry. Good. Then I don\'t have to explain anything.\n\nThey all want a wall by tomorrow. Whoever\'s hungry digs badly. So it begins with me. It always begins with the cook.',
    goals: [
      { t: 'talk', who: who('front:quartermaster'), label: 'See Ansel Pike, the quartermaster', says: 'Nine tents, eleven blankets, three hundred people. I\'ve divided it every way there is.\n\nYou\'ve been given two weapons, and both are bad. One\'s in your hands, the other\'s in your bag. Try the other one before you need it.' },
      { t: 'talk', label: 'See Hanna Cobb, who bakes what there is' },
    ],
  }),
  quest(THRESHOLD, 'pot', {
    page: 2, name: 'Something for the Pot', giver: 'shore:hanna', after: ['muster'], open: ALWAYS, deeds: 50, goods: { stew: 3, potion: 1 }, takes: { of: ['game_meat'], n: 8, good: 'grain' },
    text: 'I\'ve got an oven, salt and a queue. What I haven\'t got is anything to put in it.\n\nThere are goats out there. Bring me eight pieces of meat. And go for whatever\'s eating grass. The others look at you as if they had a pot as well.',
    calls: 'Not the gulls! We\'ve tried the gulls!',
    wait: 'Goats, mostly. If there\'s a hide on it, take that along too. Sister Oda\'s been asking.',
    done: 'With water that\'s a stew for sixty. With more water it\'s a stew for everybody.\n\nYou get yours first. No, sit down. I want to see somebody eat it.',
    goals: [{ t: 'gather', of: ['game_meat'], count: 8, label: 'Meat, off whatever has some', area: ROUND }],
  }),
  quest(THRESHOLD, 'blankets', {
    page: 3, name: 'Eleven Blankets', giver: 'front:healer', after: ['pot'], open: ALWAYS, deeds: 60, goods: { potion: 2, [HIDES[0]!]: 2 }, takes: { of: HIDES, n: 10, good: 'hides' },
    text: 'Eleven blankets. I gave them to the ones who can\'t shout. The others sleep in rows, and turn round when somebody says turn.\n\nBring me ten hides, with the hair on. Nobody\'s died of the Vhar today. I\'d be ashamed to lose one to the weather.',
    wait: 'It comes off more easily while it\'s warm. I\'m talking about the hide.',
    done: 'That\'s ten people who\'ll wake up tomorrow and complain about the smell. I\'ve never looked forward to anything so much.\n\nKeep the next ones for yourself. I\'m short of beds as well.',
    goals: [{ t: 'gather', of: HIDES, count: 10, label: 'Hides, with the hair on', area: ROUND }],
  }),
  quest(THRESHOLD, 'first', {
    page: 4, name: 'Something That Is Yours', giver: 'front:smith', after: ['blankets'], open: ALWAYS, deeds: 60, goods: { potion: 2, [IRON[0]!]: 4, [WOOD[0]!]: 4 },
    text: 'You\'ve been hitting goats with that. Did they die of it, or of boredom?\n\nIt came out of a dead man\'s cupboard. One of theirs walks through it. There\'s oak from a wreck, and iron in the rocks. Bring both, and make something that\'s meant for it.',
    calls: 'If it moves, it isn\'t iron!',
    wait: 'Grey planks along the shore, grey lumps in the rock. What I\'ve asked for does for an axe, a bow or a wand. My bench opens at the right page, it\'s the only one I\'ve got.',
    done: 'It\'s crooked. But it\'s the first thing in this whole country that\'s yours, and there\'s more in it than in everything else you\'ve got on.\n\nIt\'ll wear out. Come back when it does, and bring more iron.',
    cheers: 'Tell them who made it! No, wait! Tell them you did!',
    goals: [
      { t: 'gather', of: WOOD, count: costAt(8, 0), label: 'Oak from the wreck', area: ROUND }, { t: 'gather', of: IRON, count: costAt(4, 0), label: 'Iron out of the rock', area: ROUND },
      war('made', THRESHOLD, 'Make a weapon at the bench', 1, { stage: 1, only: 'weapon' }),
    ],
  }),
  quest(THRESHOLD, 'lamp', {
    page: 5, name: 'The Outermost One', giver: 'shore:rufus', after: ['first'], open: ALWAYS, deeds: 70, goods: { potion: 3 },
    text: 'I light eleven lamps. The outermost one\'s down by the water, and whenever I look round it\'s out. I tell people it\'s the wind.\n\nIt\'s got hands, that wind. It used to wait until it was dark. Stand by the lamp for me until it\'s stopped coming.',
    calls: 'Stay in the light! Whatever they say to you, stay in the light!',
    wait: 'Past the last tent, down towards the water. If you run after them you\'re only one more thing out there in the dark.',
    done: 'Still burning. I saw it from here. I\'d have come down and helped, but somebody has to hold the ladder.\n\nWere they wet? They were wet. Don\'t tell the others. They\'ve only just gone to sleep.',
    goals: [war('watch', THRESHOLD, 'Stand by the outermost lamp until they have stopped coming', 1, { at: LAMP })],
  }),
<<<<<<< HEAD
  quest(THRESHOLD, 'hill', {
    page: 6, name: 'How Much of It There Is', giver: 'front:scout', after: ['lamp'], open: ALWAYS, deeds: 60, goods: { potion: 2, stew: 2 },
    text: 'Everybody here talks about this country as if they\'d seen it. They\'ve seen a beach.\n\nThere\'s a bare hill to the south, along the coast. Go up and count the smoke. I know what I counted. I\'d like somebody else to get the same.',
    calls: 'And if something up there is counting as well, come back down!',
    wait: 'South, along the coast, until there\'s nothing higher. Take your time up there. It\'s the only thing we\'ve got plenty of to look at.',
    done: 'Three. North on the cliff, east in the grass, and south where they scrape the salt. That\'s what I got. I was hoping I\'d got it wrong.\n\nAnd in between, did you see? Miles of it, and none of it theirs. It\'s all got teeth.',
    goals: [{ t: 'explore', area: place(THRESHOLD, HILL), r: 16, label: 'Climb the bare hill, and count the smoke' }],
  }),
  quest(THRESHOLD, 'bed', {
    page: 7, name: 'Only One Bed', giver: 'shore:hamo', after: ['hill'], open: ALWAYS, deeds: 60, goods: { game_meat: 4, potion: 2 },
    text: 'Six wars, and what I\'ve seen most of is the road back. You fall out there, you wake up here, you walk it all again.\n\nSo have two beds. Six hides, four bits of wood, a fire in front. Anywhere, as long as it isn\'t here.',
    calls: 'Not on a slope! I did that once! I woke up in another war!',
    wait: 'What you need for it is in your bag, rolled up. Not on the road, not on a slope, and further from here than you\'d like.',
    done: 'And? Did something come and look at the fire? Something always does. You put it out, or you move over.\n\nIf you go down anywhere near it now, that\'s where you wake up. And roast your own meat on it. Don\'t tell Hanna who said so.',
    goals: [
      { t: 'gather', of: HIDES, count: 6, label: 'Hides for a roof', area: ROUND }, { t: 'gather', of: WOOD, count: 4, label: 'Wood to hold it up', area: ROUND },
      { t: 'war', act: 'did', what: 'own_camp', count: 1, label: 'Make a camp of your own, away from here', area: ROUND, stage: 1 },
    ],
=======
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
>>>>>>> n-force
  }),
  quest(THRESHOLD, 'three', {
    page: 8, name: 'Count the Rest of You', giver: 'front:smith', after: ['bed'], open: ALWAYS, deeds: 90, goods: { potion: 3, [IRON[0]!]: 6, [HIDES[0]!]: 4 },
    text: 'That\'s one thing. Now count the rest of you. Head, chest, legs, two feet, all of it out of somebody\'s cupboard.\n\nMake three more, and begin with whatever covers the most of you. I can\'t make you any better. Iron, hide and flax can.',
    wait: 'Flax is the red stuff, east, where the long grass begins. What a thing wants stands beside it on the page. And a big thing first, not three rings.',
    done: 'Turn round. Yes. You still look like a bad day, but like one somebody has got ready for.\n\nNow go and see whether it holds. I don\'t want to be told about it. I want to see the dents.',
    goals: [war('made', THRESHOLD, 'Make three more things to wear', 3)],
  }),
  quest(THRESHOLD, 'counted', {
    page: 9, name: 'They Count Us', giver: 'front:scout', ender: 'front:captain', after: ['three'], open: ALWAYS, deeds: 100, goods: { potion: 4 }, gear: { slot: 'hands', ilvl: 13, rarity: 'uncommon' },
    text: 'There\'s one of theirs on a rock to the north, one east and one south. They count us. One ran out of fingers, and used somebody else\'s.\n\nSee to them, one at a time. If you don\'t like how it\'s going, run. They have to stay and count.',
    calls: 'He throws stones! Get behind something, or get close!',
    wait: 'Each of them sits alone, looking down at us. The other two won\'t come if you hit one. I think they don\'t like each other.',
    done: 'So nobody\'s counting us tonight. They\'ll miss him in the morning, and then they won\'t send just one.\n\nThree fires, three roads, and they hold every one of them. Tell me which you want. It isn\'t an order. I haven\'t got enough people for orders.',
    cheers: 'And find somebody to go with! Nobody takes a place on his own!',
    goals: [{ t: 'kill', enemies: [COUNTER as EnemyId], count: 3, label: 'Those who sit there and count us', area: ROUND }],
  }),
];
