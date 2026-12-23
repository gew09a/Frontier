import { by, escort, explore, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** A plank a year, a basket on the step, and a reed that was cut to be pulled. Levels 14 to 17. */
export const STILTS: Readonly<Record<string, TaleDraft>> = {
  plank: {
    level: 14, name: 'A Plank a Year', giver: 'hal',
    text: 'I need oak. Sound. Not that, that\'s rotten, don\'t lean on it.\n\nThere\'s a dead wood down on the shore, east. Under it there\'s barges that were built when people could build. Lever me out seven planks. The legs want raising. Every spring, one plank, all round. You can count them if you\'ve nothing else on.',
    wait: 'Straight grain. If a root moves, leave it be.',
    done: 'They\'ll do. That\'s good, that is.\n\nDid you count? Ninety. My grandad started with his feet on grass. It isn\'t rain. It\'s not the sea, the sea\'s where it always was. There\'s just more of it, every year, and it\'s nowhere to go, so it\'s coming up my ladder.',
    goals: [use('dry_timber', 7, 'Planks levered out', 'standing_wood')], pay: { gear: ['hands', 'legs'] },
  },
  for_the_heron: {
    level: 15, name: 'For the Heron', giver: 'bet',
    text: 'Shut the door. Is it shut?\n\nThere\'s a basket goes out from this house, of an evening. Soup, a clean cloth, and some little thing, a ribbon or a button. They go down by the Millpool, on the bottom steps of the old landing. My girl always took them, and now she\'s got a bad foot. She hasn\'t got a bad foot. She\'s stopped wanting to.\n\nSix baskets. You set it down and you come away and you don\'t look round. If anybody asks, it\'s for the heron.',
    wait: 'You don\'t look round. I\'ll say it again in a minute.',
    done: 'You didn\'t look?\n\nThere was one on my own step when I got up. Yesterday\'s, washed, and the cloth ironed. It\'s always ironed. There\'s a way of folding it in three that my mother\'s sister had.\n\nI\'ve never said that to anybody. I haven\'t said it now. Will you have a bit of pie?',
    goals: [use('low_step', 6, 'Baskets set down', 'millpool')], pay: { gear: ['back', 'wrists'], goods: { eel_pie: 2 } },
  },
  short_reed: {
    level: 16, name: 'You Can Feel the Short One', giver: 'mercy', after: ['plank'], weight: 0.8,
    text: 'You\'re not from here, my duck, so I\'ll tell you, and then you can take it away with you. There\'s a draw. We stand in a ring, all the women, and one of us holds the reeds, and whoever pulls the short one goes to sea. It\'s quite fair. It\'s only luck.\n\nI\'ve held them since I was nineteen. I\'ve got some cut and standing by the path to the shore. Go and pull four. Don\'t think, just pull. Then come and show me.',
    wait: 'Any you like. That\'s what I always say to them. Any one you like.',
    done: 'All four short. And you never noticed. I cut them so they\'d want to be pulled.\n\nYou can feel it, you see, in your hand. I always could. There was a year when my own Rosie stood next to me, and I felt it going to her, and I turned my wrist. So Prudence Halfdoor had it. She\'d a boy of nine.\n\nI gave Wenna hers, because she\'s nobody at home to cry about it. She\'s been up mending my roof all week.',
    goals: [use('short_reed', 4, 'Reeds pulled', 'standing_wood')], pay: { gear: ['ring', 'neck'] },
  },
  by_daylight: {
    level: 17, name: 'By Daylight', giver: 'wenna', after: ['short_reed'], weight: 1.3,
    text: 'I\'m not being brave, I want that understood. I\'m being nosy. I go at the new moon, in my good dress, in the dark, with everybody humming. And I\'ve never seen it! Nobody will tell me what it looks like. I\'ve roofed every house in this place, and I\'ve never once taken on a job without going to look at it first.\n\nWalk me down to the Mouths. I\'ve made sandwiches. If I say it\'s not so bad, you\'re to agree with me. You can tell me the truth on the way home.',
    wait: 'Stay on the outside. I bump into people when I\'m thinking.',
    done: 'It\'s not so bad. No, don\'t. I know.\n\nI\'ll tell you what I saw, though, I\'m in the trade. That\'s withy work. It\'s good for ten years if you\'re kind to it, and it\'s been up for ninety. There\'s nothing holding that but them. It isn\'t a wall with some women behind it. It\'s just the women. If they all let go for as long as it takes to sneeze, the whole lot\'d be out at sea by dinner.',
    goals: [escort('wenna', 'hundred_mouths', [['hurdle_man'], ['hurdle_man', 'fen_hag'], ['standing_water']], 17, 'Wenna walked to the Mouths', 'Oh. It\'s enormous. It\'s all weaving, look, it just goes on. And the lashings are rotten. Who\'s been doing these lashings?')], pay: { gear: ['legs', 'head'] },
  },
  whose_wood: {
    level: 17, name: 'It Was Lent', giver: 'hal', after: ['by_daylight'], weight: 0.9,
    text: 'She brought a bit of it home. I\'ve had it on the bench. That\'s not hazel, and it\'s not willow. I\'ve broken two saws on it. I cut a length on Monday and on Tuesday it had a leaf on.\n\nThere\'s only one place has wood like that. North, past the downs, where the big trees are. There\'s a town under them. Take this up there and put it down in front of somebody. Ask what it cost. I don\'t mean money.',
    wait: 'Keep it dry. Or don\'t. It doesn\'t seem to mind.',
    done: '"It was lent"? That\'s all they said?\n\nLent.\n\nRight. Well, that\'s a different job. If it\'s lent it can go back. I\'m taking the good saw down there tomorrow, and if anybody wants to know what I think I\'m doing, I\'m returning something.',
    goals: [explore('hundred_mouths', 'The town under the great trees', { at: by('elderwood_town'), r: 60 })], pay: { gear: ['offhand', 'feet'] },
  },
  nineteenth: {
    level: 17, name: 'Eighteen I Can Cut', giver: 'hal', after: ['by_daylight'], hard: true, weight: 1.8,
    text: 'There\'s nineteen big ones. All the rest hang off those. I\'ve been out there. Eighteen I can cut, if somebody does the ropes first. The last one put me in the water.\n\nIt\'s not a hurdle any more. They wove it arms, so it\'d hold by itself and one of them could sit down for five minutes. It grabs. It goes round like a gate in a gale. There\'s a light in the chest of it. I\'d go for that. I\'d say be careful, but I\'m no good at that kind of thing. Just come back.',
    wait: 'Ropes first. Six. Then him.',
    done: 'That\'s water moving. Do you hear that? I\'m thirty-four. I\'ve never heard it move.\n\nIt\'s stopping again. She\'s got all the rest of them in her own two hands, the old one, under the mound, and she\'s only gone and shifted her grip.\n\nIt moved, though. I\'m going to go and tell Wenna it moved.',
    goals: [[use('hurdle_rope', 6, 'Hurdle ropes cut', 'hundred_mouths')], [kill('nineteenth_hurdle', 1, 'The Nineteenth Hurdle down', 'hundred_mouths')]], pay: { gear: ['weapon', 'shoulders', 'trinket'], rarity: 'rare' },
  },
};
