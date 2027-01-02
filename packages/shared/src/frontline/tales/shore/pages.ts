import type { EnemyId } from '../../../data/enemies.ts';
import type { TaleDef } from '../../../realm/tale.ts';
import { frontHides } from '../../gear/materials.ts';
import { costAt } from '../../gear/pace.ts';
import { COUNTER } from '../outlaws.ts';
import { ALWAYS, own, place, war, who, type Pen } from '../write.ts';
import { COUNTRY, HILL, LAMP, THRESHOLD } from './nodes.ts';

/**
 * The first evening: nine pages, one after the other. Whoever has come through has nothing, and so has everybody else: a weapon of his own first, made at the bench of what lies before
 * the gate (the owner, 2 January: everybody is to learn at once that one makes what one wears); then supper, those of theirs who are at work in the wood (haunts.ts, the fourth page),
 * a lamp that must not go out, how much country there is, a second bed, three more things to wear. And then those who count us. About an hour; and then the captain has three roads
 * to choose from (chain.ts).
 */
const HIDES = frontHides(COUNTRY[THRESHOLD]).map(([, id]) => id), WOOD = ['wreck_oak'], IRON = ['strand_iron'], ROUND = place(THRESHOLD, '_round');
/** What the first weapon takes, whichever it is: two trees and a lump of ore (server/test/frontPace.test.ts looks that it is enough for any). */
const FIRST_WOOD = costAt(8, 0, true), FIRST_IRON = costAt(4, 0, true);
/** And what gloves take, whoever one is: of mail, cloth or leather. So the second thing one makes comes right after the first. */
const GLOVES = { [IRON[0]!]: costAt(5, 0), red_flax: costAt(4, 0), [HIDES[0]!]: costAt(4, 0) };
export const pages = ({ quest }: Pen): readonly TaleDef[] => [
  quest(THRESHOLD, 'muster', {
    page: 1, name: 'Report for Duty', giver: 'front:captain', ender: 'front:smith', open: ALWAYS, deeds: 40,
    text: 'You\'re awake. Good, I need everyone who can work. The Vhar hold this whole country and they know we came through the portal.\n\nSee Ansel Pike for a weapon, then talk to Berrit Holt at the crafting bench.',
    wait: 'Pike is by the carts. Berrit Holt is at the crafting bench, under the smithy roof.',
    done: 'Is that what Pike gave you? It will break on the first Vhar shield. We can do better than that.',
    goals: [
      { t: 'talk', who: who('front:quartermaster'), label: 'Talk to Ansel Pike, the quartermaster', says: 'We have little to spare, but everyone gets a weapon. There are two in your bag. Try both and keep the one that suits you.' },
      { t: 'talk', label: 'Talk to Berrit Holt, the blacksmith' },
    ],
  }),
  quest(THRESHOLD, 'first', {
    page: 2, name: 'A Proper Weapon', giver: 'front:smith', after: ['muster'], open: ALWAYS, deeds: 60, goods: { potion: 2, ...GLOVES },
    text: 'The weapon you were given won\'t last, so let\'s make you a better one. It doesn\'t take much.\n\nCut some beech and pick up iron ore right outside the camp, then craft a weapon at the crafting bench here.',
    wait: 'Trees you can cut have a pale ring around the trunk. Iron shows as gray lumps in the rock. The crafting bench is right here, under the roof.',
    done: 'Now that\'s a proper weapon. Here is enough for a pair of gloves too. Craft them at the bench whenever you like.\n\nHanna Cobb at the cook fire is looking for hunters.',
    goals: [
      { t: 'gather', of: WOOD, count: FIRST_WOOD, label: 'Beech', area: ROUND }, { t: 'gather', of: IRON, count: FIRST_IRON, label: 'Iron ore', area: ROUND },
      war('made', THRESHOLD, 'Craft a weapon at the bench', 1, { stage: 1, only: 'weapon' }),
      own('wear', THRESHOLD, 'Equip your new weapon', 1, { stage: 2 }),
    ],
  }),
  quest(THRESHOLD, 'pot', {
    page: 3, name: 'Food for the Camp', giver: 'shore:hanna', after: ['first'], open: ALWAYS, deeds: 50, goods: { stew: 3, potion: 1 }, takes: { of: ['game_meat'], n: 10, good: 'grain' },
    text: 'We brought very little food through the portal, and it will be gone by tomorrow. There are goats and deer all around the camp.\n\nHunt them and bring me ten pieces of meat.',
    wait: 'Look for goats along the shore and deer in the forest. Any game will do.',
    done: 'This will feed the camp tonight. Take some stew with you, it helps between fights.',
    goals: [{ t: 'gather', of: ['game_meat'], count: 10, label: 'Meat from wild animals', area: ROUND }],
  }),
  quest(THRESHOLD, 'blankets', {
    aside: true, name: 'Hides for the Wounded', giver: 'front:healer', after: ['lamp'], open: ALWAYS, deeds: 60, goods: { potion: 2, [HIDES[0]!]: 2 }, takes: { of: HIDES, n: 10, good: 'hides' },
    text: 'I don\'t have enough blankets for the wounded, and the nights are cold here.\n\nBring me ten hides from the animals around the camp.',
    wait: 'Goats, deer and wolves all have a usable hide.',
    done: 'Thank you. This will keep them warm tonight.',
    goals: [{ t: 'gather', of: HIDES, count: 10, label: 'Animal hides', area: ROUND }],
  }),
  quest(THRESHOLD, 'lamp', {
    page: 5, name: 'Guard the Shore Lamp', giver: 'shore:rufus', after: ['felling'], open: ALWAYS, deeds: 70, goods: { potion: 3 },
    text: 'Something comes out of the water at night and puts out the lamp on the shore. Without it we can\'t see an attack from that side.\n\nStand by the lamp and kill whatever comes for it.',
    wait: 'The lamp is past the last tent, down by the water. Stay close to it.',
    done: 'The lamp is still burning. We\'ll keep a guard on it from now on.',
    goals: [war('watch', THRESHOLD, 'Defend the shore lamp', 1, { at: LAMP })],
  }),
  quest(THRESHOLD, 'hill', {
    page: 6, name: 'Scout the Coast', giver: 'front:scout', after: ['lamp'], open: ALWAYS, deeds: 60, goods: { potion: 2, stew: 2 },
    text: 'We need to know where the Vhar are. There is a bare hill to the south along the coast with a clear view inland.\n\nClimb it and look for their camps.',
    wait: 'Follow the coast south and climb the hill.',
    done: 'There are three camps: Northwatch in the hills to the northwest, Greenfield in the farmland to the northeast, and Saltmouth on the coast to the south. The captain needs to hear this.',
    goals: [{ t: 'explore', area: place(THRESHOLD, HILL), r: 14, label: 'Climb the hill south of the camp' }],
  }),
  quest(THRESHOLD, 'bed', {
    page: 7, name: 'Set Up Camp', giver: 'shore:hamo', after: ['hill'], open: ALWAYS, deeds: 60, goods: { game_meat: 4, potion: 2, [IRON[0]!]: 6 },
    text: 'If you\'re badly hurt out there, you\'ll be brought back here and have to walk the whole way again. A camp of your own saves you the trip.\n\nGather hides and wood, then set up a camp away from here.',
    wait: 'Use the camp kit in your bag. Pick flat ground off the road, well away from this camp.',
    done: 'Good. If you fall near your camp, you\'ll wake up there. You can also cook and craft at it.',
    goals: [
      { t: 'gather', of: HIDES, count: 6, label: 'Animal hides', area: ROUND }, { t: 'gather', of: WOOD, count: 4, label: 'Beech', area: ROUND },
      { t: 'war', act: 'did', what: 'own_camp', count: 1, label: 'Set up your own camp', area: ROUND, stage: 1 },
    ],
  }),
  quest(THRESHOLD, 'three', {
    page: 8, name: 'Armor Up', giver: 'front:smith', after: ['bed'], open: ALWAYS, deeds: 90, goods: { potion: 3, [IRON[0]!]: 6, [HIDES[0]!]: 4 },
    text: 'You have a decent weapon now, but that clothing won\'t stop an axe.\n\nCraft three pieces of armor. Start with the chest or legs, they protect you the most.',
    wait: 'You need iron, hides or flax, depending on the piece. Flax grows in the meadows around the camp.',
    done: 'That will hold. Keep replacing the old pieces as you find better materials.',
    goals: [war('made', THRESHOLD, 'Craft three pieces of armor', 3)],
  }),
  quest(THRESHOLD, 'counted', {
    page: 9, name: 'Vhar Lookouts', giver: 'front:scout', ender: 'front:captain', after: ['three'], open: ALWAYS, deeds: 100, goods: { potion: 4 }, gear: { slot: 'hands', ilvl: 13, rarity: 'uncommon' },
    text: 'Three Vhar lookouts are watching us from outside our line, in the west, the south and the east. They report every patrol we send out.\n\nKill two of them. Our soldiers will take care of the third.',
    wait: 'Each one sits alone on a rise, not far outside our line.',
    done: 'Good, they can\'t see us coming now.\n\nThere are three Vhar camps blocking the roads out of here. Choose which one we attack first.',
    goals: [{ t: 'kill', enemies: [COUNTER as EnemyId], count: 2, label: 'Vhar Lookouts', area: ROUND }],
  }),
];
