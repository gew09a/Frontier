import { explore, kill } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Out to the places of the Cinderlands that nobody had been sent to. */
export const OUT: Readonly<Record<string, TaleDraft>> = {
  two_rounds_each: {
    level: 43, name: 'Two Rounds Each', giver: 'bethan', after: ['shoes'], minLevel: 40, weight: 1.5,
    text: 'I used to do the sandwiches for Waving Point. You can see a ship from there for an hour and ten minutes, so it was two rounds each, and one for the walk home.\n\nNobody\'s ordered any for years. They still go, people. But they don\'t get waved at. They pack at night and they creep off, as if they\'d stolen something. My sister went like that. I\'d got squash and dripping all done up in a cloth.\n\nThere\'s a ship at noon. I know that it\'s daft. But would you go and stand where they can see you, and wave? There\'s kites, and they\'re after the sandwiches. Here.',
    wait: 'East, past the Quay. The whole arm. Not just the hand.',
    done: 'Did they see you? Did anybody do it back?\n\nOne. At the end of the rail, with something white. How long for?\n\nRight round the headland. Yes.\n\nI\'m going to shut on Thursdays. I\'ll do a basket, and whoever likes can come, and we\'ll stand up there, and we\'ll wave at all of them. It doesn\'t have to be somebody you know. I\'d always thought that it did.',
    goals: [explore('waving_point', 'Somebody waved'), kill(['ash_kite', 'cinder_hound'], 6, 'Kites and dogs, off the food', 'waving_point')], pay: { gear: ['back', 'hands', 'neck'], goods: { acre_squash: 3 } },
  },
  back_soon: {
    level: 44, name: 'Please Water, Back Soon', giver: 'juniper', after: ['cards'], minLevel: 41, weight: 1.5,
    text: 'There\'s an allotment, dear. Out in all that! Beans, in rows, and a hat on a stick, and a card. "Please water. Back soon."\n\nI go by it with my windows twice a month, over to the northeast. So I water them. I\'ve done it for three years. I don\'t know who he is. I know that he likes his string tied double.\n\nAnd now I\'ve done my ankle. I\'ve got to sit here, and I can\'t stop thinking about those beans. Would you take the can? There\'s rams that get in. And if he should be there, don\'t say anything about the second row. I had to guess.',
    wait: 'At the root, dear. Not on the leaf. You\'d not like it on your leaf.',
    done: 'There\'s a new card? Read it to me, I haven\'t my glasses.\n\n"Thank you. The second row was better than mine."\n\nWell! Three years, and I\'ve never seen so much as the back of him. He\'ll have been standing behind something, then, too shy to come out.\n\nThat\'s his own hat on that stick, you know. He won\'t have another. I\'ll take him one, when I\'m up. I\'ll leave it on the fence, and I shan\'t look round.',
    goals: [explore('allotment', 'The beans, watered'), kill('soot_ram', 6, 'Rams, out of the beans', 'allotment')], pay: { gear: ['feet', 'waist', 'offhand'] },
  },
};
