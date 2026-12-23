import { defend, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Trees that have had their light let out, and where they go to look for it. Levels 17 to 19. */
export const WALKERS: Readonly<Record<string, TaleDraft>> = {
  clay: {
    level: 17, name: 'A Minute and a Bit of Clay', giver: 'wenna', after: ['notice'],
    text: 'Who are you? Never mind. Can you dig? There\'s sixteen hundred trees in there with a hole in each, and they\'re running. When one\'s dry the Company pulls the tap and goes on to the next. They don\'t plug it. It\'d take them a minute. It\'d take a minute, and a bit of clay.\n\nThumb it in hard and smear it round the edge. Do seven. If anybody in a blue coat says it\'s private, do him after.',
    wait: 'Hard. It\'s a wound, it\'s not a pie.',
    done: 'Let me see your thumbs. All right. You did it properly.\n\nPut your hand here. No, flat. Wood\'s cold, it ought to be cold. That\'s not the sun, there isn\'t any sun. That\'s what they come for. It\'s every summer it ever stood in, and they sell it by the pint to people who like to read in bed.',
    goals: [use('tap_hole', 7, 'Holes packed with clay', 'weeping_rows'), kill(['tapper', 'lampman', 'company_shot', 'cooper'], 6, 'Company men done after', 'weeping_rows')], pay: { gear: ['hands', 'chest'] },
  },
  its_arm: {
    level: 18, name: 'Leaning on the House', giver: 'maris', after: ['notice'], minLevel: 17, weight: 1.3,
    text: 'I built that house. Ridge beam in one piece, thirty foot, a lovely thing, I had it off a man with a cart. And every night since spring there\'s a tree comes out of the wood and leans on the gable. It doesn\'t knock. It puts its cheek up against the end wall, and there it stops until it\'s light.\n\nIt\'s only got the one arm.\n\nI\'m not a stupid man. I\'ve been busy. The beam\'s down, it\'s on the handcart. It came from the Stumps, up north-west. Would you lay it by the one it fits? I\'d come. Only I don\'t know what you say.',
    wait: 'You\'ll manage it by yourself. That\'s what bothers me. Thirty foot of oak, and you\'ll manage it.',
    done: 'It came last night. I\'d no roof, so I had a good view. It stood there, and looked where the beam wasn\'t. And it put its hand down on the wall, the one it\'s got, and gave it a sort of a pat. And off it went.\n\nI told the wife. She said, so that\'s who\'s been keeping the wind off us.',
    goals: [defend('its_stump', [['stump_light', 'stump_light'], ['lampman', 'tapper'], ['stump_light', 'emptied']], 18, 'The beam given back', 'stumps')], pay: { gear: ['shoulders', 'waist'] },
  },
  home_soil: {
    level: 18, name: 'The Right Side of the Bed', giver: 'wenna', after: ['clay'], minLevel: 17,
    text: 'You\'ve seen them walking. The empties. Everybody thinks it\'s rage. I wish it was. They\'ve had their light let out, and they go toward anything that\'s got some. A lamp. A window. You.\n\nHere. It\'s dirt. It\'s from under the ones they were seeded off. When one of them\'s nearly beaten, get a handful on its roots. It\'ll stop. You\'ll hear it settle, like somebody finding the right side of the bed. Four of them, up at the Stumps. I can\'t. I know them all by the bark.',
    wait: 'Not in the face. They\'ve got faces, sort of. Don\'t look for them.',
    done: 'I heard it from here. That long creak. Four times.\n\nThey won\'t live. I\'m not going to tell you they\'ll live. But they\'ll come down when they\'re ready, in one piece, and by the second summer there\'ll be foxgloves in them. I\'ve got the seed for it somewhere. I\'ve had it years.',
    goals: [useOn('Handful of Home Soil', 'Putting it to its roots', 'weak', 'emptied', 4, 'Emptied oaks settled', 'stumps')], pay: { gear: ['legs', 'offhand'] },
  },
  mother_of_rows: {
    level: 19, name: 'The First Tap', giver: 'wenna', after: ['home_soil'], hard: true, group: 2, weight: 1.8,
    text: 'There\'s one more, and there\'s no dirt for her. She\'s the one they were all seeded off. Every tree in the Rows. They put the first tap in her, and because she was the biggest they\'d let her fill up overnight, and start again.\n\nShe\'s got as far as the Stumps. There\'s a couple of dozen taps still in her, and what\'s left runs out as she goes, and gets up and comes after her.\n\nI\'ve sat here all night trying to think of something else. Mind her feet. I\'ll say thank you now, because I\'ll not be nice about it after.',
    wait: 'She used to have an owl. If you see an owl, tell it.',
    done: 'Give me the tap. Not all of them. The first one, the brass.\n\nShe dropped something when she fell? Show me. That\'s a seed. She\'d got a. She was holding on to a seed. With all that going on.\n\nGo away. No, come back. Here\'s a spade. You dig, I\'ll swear at it.',
    goals: [kill('mother_of_rows', 1, 'The Mother of the Rows felled', 'stumps')], pay: { gear: ['weapon', 'chest', 'feet'], rarity: 'rare' },
  },
  turn_it_off: {
    level: 19, name: 'Whistling', giver: 'wenna', after: ['clay'], hard: true, group: 3, weight: 1.8,
    text: 'You\'ve seen the road that goes in at the bottom of the Heart. With ruts! Nobody goes near the Heart, it\'s manners, and so there was nobody to see. Three years ago that was a tree, all the way through. I\'ve had my arms round it. Well, I\'ve had my arms round about a fortieth of it.\n\nThey\'re in there pumping. There\'s a man called Ames on the main valve, with a lamp on his hat, and he\'s put up a list of rules about not running on the stairs. I want it off. And I want him to stop whistling, you can hear it through the bark.\n\nBring two friends. There\'s more of them inside than out.',
    wait: 'Lefty loosey. If it\'s hot, use his sleeve.',
    done: 'It\'s stopped. I\'ve had my ear on the root all day. That thump. It\'d gone on so long I thought it was hers.\n\nThere\'s something else, though. Higher up. I\'d have said it was the wind. But the wind goes in and out. That\'s only going in.',
    goals: [kill('ames', 1, 'Head Tapper Ames slain', 'heart_ground', { inside: 'hollow_heart' })], pay: { gear: ['head', 'legs', 'weapon'], rarity: 'rare' },
  },
};
