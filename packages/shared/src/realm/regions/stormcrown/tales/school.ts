import { kill, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Nineteen years of teaching lightning to sit, and forty of nobody ringing the bell. Levels 42 and 43. */
export const SCHOOL: Readonly<Record<string, TaleDraft>> = {
  hands_up: {
    level: 42, name: 'Yes, You at the Back', giver: 'amity', after: ['touch_ground'], minLevel: 41,
    text: 'Do sit down. No, dear, feet on the floor.\n\nI taught at the Lightning School. It was the only one there ever was. They\'re bright, you know, they simply can\'t settle, and I thought, well, neither could my nephew. And then one afternoon the bell was struck. Melted. So nobody could ring it, and I ran out with all the others. I\'m not proud of it.\n\nThey were told to put up their hands and wait. That\'s forty years ago. They\'re still there. The Second Form, with their hands up.\n\nI\'ve got my chalk. You\'ll have to calm them a little, I\'m afraid. But then hold it out, and say, "Yes, you." And listen, please, to what it was.',
    wait: 'The left-hand one at the back will say that it\'s not him. It is generally him.',
    done: 'Six of them. And what was it that they wanted to ask?\n\nOh.\n\n"Please, miss, may I be excused."\n\nAll of them? The same? For forty years? Oh, the poor little souls. And I used to tell them that there are no stupid questions. I must have stood there with my back to them, writing up the date.',
    goals: [useOn('Miss Crewe\'s Chalk', 'Holding out the chalk, and nodding', 'weak', 'spark', 6, 'Questions heard at last', 'school')], pay: { gear: ['head', 'wrists'] },
  },
  headmaster: {
    level: 43, name: 'The Headmaster\'s Voice', giver: 'amity', after: ['hands_up'], minLevel: 42, weight: 1.3, hard: true,
    text: 'Then they must be let go. And they can\'t be, because it isn\'t mine to say. It\'s the Headmaster\'s. And he hasn\'t said it.\n\nI\'d better tell you this. We none of us ever saw him arrive. He\'d a splendid voice, one felt it in one\'s back teeth, and he was always so well lit. It was eleven years before the geography master pointed out that he hadn\'t any feet.\n\nHe\'d come to enrol, I suppose, the first day, and somebody called him "sir". Well, he liked it. He\'s been keeping them in ever since. You\'ll have to be firm with him. No one ever has been.',
    wait: 'Knock first. He can\'t bear it when people don\'t knock, and it does put him off his stroke.',
    done: 'I heard that from here. I expect that they heard it in the valley.\n\nAnd did they go? All at once? Up?\n\nI always wondered what it would look like. Nineteen years, and I never once got to say it. You\'re supposed to say it with your hand on the bell. "Class dismissed."\n\nThere\'s one on the curtain rail. No, leave him. He\'s not doing any harm. I think that he wants to know what happens in the book.',
    goals: [kill('headmaster', 1, 'The Headmaster retired', 'school')], pay: { gear: ['weapon', 'offhand', 'chest'], rarity: 'rare' },
  },
};
