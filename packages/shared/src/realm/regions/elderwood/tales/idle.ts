import { kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Two who have nothing to do with any of it: a man who is always wrong about animals, and a woman who rakes. Levels 15 and 17. */
export const IDLE: Readonly<Record<string, TaleDraft>> = {
  hare: {
    level: 16, name: 'A Very Large Hare', giver: 'hollis', after: ['to_rootholm'], minLevel: 15,
    text: 'Something\'s been at my bacon. It\'s a hare. That\'s where it leaned on the door, and that\'s the door.\n\nFollow the prints, round the Fern. And if you meet the family, ask six of them to spread out.',
    calls: 'You can tell a hare! It stands up on its back legs and roars!',
    wait: 'You can tell a hare by the way it stands up on its back legs and roars.',
    done: 'A bear, you say. With grass on. No, no. That\'s a hare in a bush. It\'s an easy mistake, I made it once the other way round, and I was up a tree till the Sunday.\n\nYou learn to look. Have some bacon! Oh.',
    goals: [use('fern_print', 5, 'Prints followed', 'deep_fern'), kill('moss_bear', 6, 'Hares asked to spread out', 'deep_fern')], pay: { gear: ['feet', 'waist'] },
  },
  brown: {
    level: 17, name: 'Brown', giver: 'ines', after: ['to_rootholm', 'signed'], minLevel: 16, weight: 0.9,
    text: 'I rake it to the east side and it comes down on the west. I\'d just like to see the ground.\n\nIf you did seven of the far drifts, I believe it\'d come clear. There\'s a second rake. I bought it in case.',
    calls: 'Long pulls, and don\'t look up! If you look up you\'ve lost!',
    wait: 'Long pulls, and don\'t look up. If you look up you\'ve lost.',
    done: 'Stop there. Look. It\'s got a stone in it. And there\'s a sort of a worm.\n\nThere, that\'s one come down on it. No, leave it. I wanted to see was it still brown.',
    goals: [use('leaf_drift', 7, 'Drifts raked', 'greenfall')], pay: { gear: ['wrists', 'trinket'] },
  },
};
