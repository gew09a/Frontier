import { by, escort, explore, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** A plank a year, a basket on the step, and a reed that was cut to be pulled. Levels 14 to 17. */
export const STILTS: Readonly<Record<string, TaleDraft>> = {
  plank: {
    level: 16, name: 'A Plank a Year', giver: 'hal', after: ['no_post', 'relief'],
    text: 'I need oak. Sound. Not that, that\'s rotten, don\'t lean on it.\n\nThere\'s old barges under the dead wood, on the shore, east. Lever me out seven planks. The house wants raising.',
    calls: 'One plank a year, all round! Count them, if you\'ve nothing else on!',
    wait: 'Straight grain. If a root moves, leave it be.',
    done: 'They\'ll do.\n\nDid you count? Ninety. My grandad started with his feet on grass. The sea\'s where it always was. It\'s the river that\'s nowhere to go, so it\'s coming up my ladder.',
    goals: [use('dry_timber', 7, 'Planks levered out', 'standing_wood')], pay: { gear: ['hands', 'legs'] },
  },
  for_the_heron: {
    level: 16, name: 'For the Heron', giver: 'bet', after: ['shutters', 'tobias'],
    text: 'Shut the door. Is it shut?\n\nThere\'s baskets go out from here, with soup and a clean cloth. My girl won\'t take them now. Set six down on the old steps by the Millpool, and come away.',
    calls: 'You don\'t look round! If anybody asks, it\'s for the heron!',
    wait: 'You don\'t look round. I\'ll say it again in a minute.',
    done: 'There was one on my own step this morning. Yesterday\'s, washed, and the cloth ironed. My mother\'s sister folded in three like that.\n\nI\'ve never said so to anybody. I haven\'t said it now. Have a bit of pie.',
    goals: [use('low_step', 6, 'Baskets set down', 'millpool')], pay: { gear: ['back', 'wrists'], goods: { eel_pie: 2 } },
  },
  short_reed: {
    page: 10, level: 16, name: 'You Can Feel the Short One', giver: 'mercy', after: ['shutters'], weight: 0.8,
    text: 'It goes up when she wants another pair of hands, my duck. So then there\'s a draw. Whoever pulls the short reed goes to sea. It\'s only luck.\n\nI\'ve some cut and standing on the path to the shore. Go and pull four, and show me.',
    calls: 'Any one you like! That\'s what I always say to them!',
    wait: 'Any you like. That\'s what I always say to them. Any one you like.',
    done: 'All four short. You can feel it in your hand, you see. I always could.\n\nOne year I felt it going to my own Rosie, and I turned my wrist. So Prudence Halfdoor drew it. She\'d a boy of nine.',
    goals: [use('short_reed', 4, 'Reeds pulled', 'standing_wood')], pay: { gear: ['ring', 'neck'] },
  },
  by_daylight: {
    level: 18, name: 'By Daylight', giver: 'wenna', after: ['tobias'], weight: 1.3,
    text: 'I pulled the short one. I go at the new moon, in my good dress.\n\nI\'ve never taken on a job without going to see it first. Walk me down to the Mouths.',
    calls: 'I\'ve made sandwiches! If I say it\'s not so bad, you\'re to agree with me!',
    wait: 'Stay on the outside. I bump into people when I\'m thinking.',
    done: 'It\'s not so bad. No, don\'t. I know.\n\nThat\'s withy work, though. It\'s good for ten years, and it\'s been up for ninety. There\'s nothing holding that but them. It isn\'t a wall with some women behind it. It\'s just the women.',
    goals: [escort('wenna', 'hundred_mouths', [['hurdle_man'], ['fen_hag'], ['standing_water']], 18, 'Wenna walked to the Mouths', 'Oh. It\'s enormous. It\'s all weaving, look, it just goes on. And the lashings are rotten. Who\'s been doing these lashings?')], pay: { gear: ['legs', 'head'] },
  },
  whose_wood: {
    level: 18, name: 'It Was Lent', giver: 'hal', after: ['by_daylight'], weight: 0.9,
    text: 'Wenna brought me a bit of that hurdle home. I cut a length on Monday, and on Tuesday it had a leaf on.\n\nThere\'s a town under the big trees, north past the downs. Ask them what it cost.',
    calls: 'I don\'t mean money!',
    wait: 'Keep it dry. Or don\'t. It doesn\'t seem to mind.',
    done: '"It was lent"? That\'s all they said?\n\nLent. Right. Well, that\'s a different job. I\'m taking the good saw down there tomorrow, and if anybody asks, I\'m returning something.',
    goals: [explore('hundred_mouths', 'The town under the great trees', { at: by('elderwood_town'), r: 60 })], pay: { gear: ['offhand', 'feet'] },
  },
  nineteenth: {
    page: 13, level: 18, name: 'Eighteen I Can Cut', giver: 'hal', after: ['tobias'], hard: true, weight: 1.8,
    text: 'She can\'t hold it, so nobody holds it. Right. That\'s a different job.\n\nThere\'s nineteen big hurdles in the Mouths. Eighteen I can cut, if you do the ropes first.\n\nThe last one\'s got arms. It put me in the water. There\'s a light in its chest. I\'d go for that.',
    calls: 'Six ropes, then him! And just come back!',
    wait: 'Ropes first. Six. Then him.',
    done: 'That\'s water moving. Hear it? I\'m thirty-four, and I\'ve never heard it move.\n\nIt\'s stopping again. The old one, under the mound, has only gone and shifted her grip. It moved, though. I\'m going to tell Wenna it moved.',
    goals: [[use('hurdle_rope', 6, 'Hurdle ropes cut', 'hundred_mouths')], [kill('nineteenth_hurdle', 1, 'The Nineteenth Hurdle down', 'hundred_mouths')]], pay: { gear: ['weapon', 'shoulders', 'trinket'], rarity: 'rare' },
  },
};
