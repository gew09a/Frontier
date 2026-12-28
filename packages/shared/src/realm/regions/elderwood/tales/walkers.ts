import { defend, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Trees that have had their light let out, and where they go to look for it. Levels 17 to 19. */
export const WALKERS: Readonly<Record<string, TaleDraft>> = {
  clay: {
    level: 17, name: 'A Minute and a Bit of Clay', giver: 'wenna', after: ['notice'], weight: 1.2,
    text: 'There\'s sixteen hundred trees in the Rows with a hole in each, running. It\'d take a minute, and a bit of clay.\n\nDo seven. If anybody in a blue coat says it\'s private, do him after.',
    calls: 'Thumb it in hard! It\'s a wound, it\'s not a pie!',
    wait: 'Hard. It\'s a wound, it\'s not a pie.',
    done: 'Put your hand here. Wood ought to be cold. That\'s not the sun, there isn\'t any sun.\n\nIt\'s every summer it ever stood in, and they sell it by the pint to people who like to read in bed.',
    goals: [use('tap_hole', 7, 'Holes packed with clay', 'weeping_rows'), kill(['tapper', 'lampman', 'company_shot', 'cooper'], 6, 'Company men done after', 'weeping_rows')], pay: { gear: ['hands', 'chest'] },
  },
  its_arm: {
    level: 19, name: 'Leaning on the House', giver: 'maris', after: ['asked_and_answered'], weight: 1.3,
    text: 'Every night a tree leans on my gable, with its cheek against the wall. It\'s only got the one arm. And I\'ve a ridge beam I had off a man with a cart.\n\nTake it back to the Stumps, up north-west.',
    calls: 'Thirty foot of oak, and you\'ll carry it by yourself! That\'s what bothers me!',
    wait: 'You\'ll manage it by yourself. That\'s what bothers me. Thirty foot of oak, and you\'ll manage it.',
    done: 'It came last night. I\'d no roof, so I had a good view. It put its hand on the wall, and gave it a sort of a pat.\n\nI told the wife. She said, so that\'s who\'s been keeping the wind off us.',
    goals: [defend('its_stump', [['stump_light'], ['lampman'], ['stump_light']], 18, 'The beam given back', 'stumps')], pay: { gear: ['shoulders', 'waist'] },
  },
  home_soil: {
    level: 19, name: 'The Right Side of the Bed', giver: 'wenna', after: ['clay', 'asked_and_answered'], weight: 1.3,
    text: 'Those oaks that walk. Everybody thinks it\'s rage. They\'ve had their light let out, and they go toward anything that\'s got some. You.\n\nThis is dirt from home. When one\'s nearly beaten, get some on its roots. Four, up at the Stumps.',
    calls: 'Not in the face! They\'ve got faces, sort of! Don\'t look for them!',
    wait: 'Not in the face. They\'ve got faces, sort of. Don\'t look for them.',
    done: 'I heard it from here. That long creak. Four times.\n\nThey won\'t live. But they\'ll come down in one piece, and by the second summer there\'ll be foxgloves in them. I\'ve got the seed for it somewhere. I\'ve had it years.',
    goals: [useOn('Handful of Home Soil', 'Putting it to its roots', 'weak', 'emptied', 4, 'Emptied oaks settled', 'stumps')], pay: { gear: ['legs', 'offhand'] },
  },
  mother_of_rows: {
    level: 19, name: 'The First Tap', giver: 'wenna', after: ['home_soil'], hard: true, group: 2, weight: 1.8,
    text: 'There\'s no dirt for the Mother of the Rows. Every tree there was seeded off her. They put the first tap in her.\n\nShe\'s got as far as the Stumps. I\'ve sat here all night trying to think of something else.',
    calls: 'Mind her feet! I\'ll say thank you now, I\'ll not be nice about it after!',
    wait: 'She used to have an owl. If you see an owl, tell it.',
    done: 'Give me the tap. The first one, the brass. She dropped something when she fell? That\'s a seed. She\'d got a. She was holding on to a seed.\n\nGo away. No, come back. Here\'s a spade. You dig, I\'ll swear at it.',
    goals: [kill('mother_of_rows', 1, 'The Mother of the Rows felled', 'stumps')], pay: { gear: ['weapon', 'chest', 'feet'], rarity: 'rare' },
  },
  turn_it_off: {
    level: 19, name: 'Whistling', giver: 'wenna', after: ['clay', 'signed'], hard: true, group: 3, weight: 1.8,
    text: 'Nobody goes near the Heart, it\'s manners, so nobody saw. The Company\'s in there, pumping.\n\nThere\'s a man called Ames on the main valve, and he\'s put up rules about the stairs. I want that valve shut. Bring two friends.',
    calls: 'Righty tighty! And stop him whistling, you can hear it through the bark!',
    wait: 'Righty tighty. If it\'s hot, use his sleeve.',
    done: 'It\'s stopped. That thump. It\'d gone on so long I thought it was hers.\n\nThere\'s something else, though. Higher up. I\'d have said it was the wind. But the wind goes in and out. That\'s only going in.',
    goals: [kill('ames', 1, 'Head Tapper Ames slain', 'heart_ground', { inside: 'hollow_heart' })], pay: { gear: ['head', 'legs', 'weapon'], rarity: 'rare' },
  },
};
