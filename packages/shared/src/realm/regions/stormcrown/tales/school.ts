import { kill, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Nineteen years of teaching lightning to sit, and forty of nobody ringing the bell. Levels 42 and 43. */
export const SCHOOL: Readonly<Record<string, TaleDraft>> = {
  hands_up: {
    level: 42, name: 'Yes, You at the Back', giver: 'amity', after: ['touch_ground'], minLevel: 41,
    text: 'I taught at the Lightning School. One day the bell was struck, and I ran out. My pupils had been told to put up their hands. That\'s forty years ago.\n\nCalm six of them. Hold out the chalk, and say, "Yes, you."',
    calls: 'The left-hand one will say that it\'s not him! It generally is!',
    wait: 'The left-hand one at the back will say that it\'s not him. It is generally him.',
    done: '"Please, miss, may I be excused." All of them? For forty years?\n\nAnd I used to tell them that there are no stupid questions. I must have stood there with my back to them, writing up the date.',
    goals: [useOn('Miss Crewe\'s Chalk', 'Holding out the chalk, and nodding', 'weak', 'spark', 6, 'Questions heard at last', 'school')], pay: { gear: ['head', 'wrists'] },
  },
  headmaster: {
    level: 43, name: 'The Headmaster\'s Voice', giver: 'amity', after: ['hands_up'], minLevel: 42, weight: 1.3, hard: true,
    text: 'Then they must be dismissed, and that\'s for the Headmaster. He was always very bright. It was eleven years before anybody pointed out that he hadn\'t any feet.\n\nBe firm with him. No one ever has been.',
    calls: 'Don\'t knock! It does put him off his stroke!',
    wait: 'Don\'t knock. He can\'t bear it when people don\'t knock, and it does put him off his stroke.',
    done: 'And did they go? All at once? Up? "Class dismissed." You\'re supposed to say it with your hand on the bell.\n\nThere\'s one on the curtain rail. No, leave him. I think he wants to know what happens in the book.',
    goals: [kill('headmaster', 1, 'The Headmaster retired', 'school')], pay: { gear: ['weapon', 'offhand', 'chest'], rarity: 'rare' },
  },
};
