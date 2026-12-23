import { kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Two who have nothing to do with any of it: a man who is always wrong about animals, and a woman who rakes. Levels 15 and 17. */
export const IDLE: Readonly<Record<string, TaleDraft>> = {
  hare: {
    level: 15, name: 'A Very Large Hare', giver: 'hollis', after: ['by_your_leave'],
    text: 'Something\'s been at my bacon. Now, I know what you\'ll say, and it isn\'t. It\'s a hare. I found the prints. They\'re about so big, and that\'s where it\'s leaned on the door, and that\'s the door.\n\nI\'d deal with it, only I\'ve had a bad week with an owl. Have a look round the Fern, will you? There\'ll be more prints, down in the wet, follow four or five so you get the size of her. And if you meet any others, there\'s a family, I think, you might ask them to spread out a bit. Hares are shy. Clap your hands.',
    wait: 'You can tell a hare by the way it stands up on its back legs and roars.',
    done: 'A bear, you say. With grass on. No, no. That\'s a hare in a bush. It\'s an easy mistake, I made it myself once, the other way round, and I was up a tree till the Sunday.\n\nThirty rings I\'ve lived out here. You learn to look. Have some bacon! Oh.',
    goals: [use('fern_print', 5, 'Prints followed', 'deep_fern'), kill('moss_bear', 6, 'Hares asked to spread out', 'deep_fern')], pay: { gear: ['feet', 'waist'] },
  },
  brown: {
    level: 17, name: 'Brown', giver: 'ines', after: ['notice'], minLevel: 16, weight: 0.9,
    text: 'I rake it to the east side and it comes down on the west. When I\'ve done the west, the east\'s in again to the knee. My mother had the rake before me.\n\nI don\'t mind the work. I\'d just like to see the ground. I did once, for about as long as it takes to say so. If there were two of us, and one began on the far drifts while I kept on here, I believe it\'d come clear in the middle. Seven drifts. There\'s a second rake. I bought it in case.',
    wait: 'Long pulls, and don\'t look up. If you look up you\'ve lost.',
    done: 'Stop. Stop there. Look.\n\nIt\'s got a stone in it. And there\'s a sort of a worm. I\'d forgotten that there\'d be things going on.\n\nThere, that\'s one come down on it. No, leave it. I wanted to see was it still brown.',
    goals: [use('leaf_drift', 7, 'Drifts raked', 'greenfall')], pay: { gear: ['wrists', 'trinket'] },
  },
};
