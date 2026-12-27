import { collect, find } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** A kitchen that has owed one course for nine hundred years. Levels 37 and 38. */
export const SWEET: Readonly<Record<string, TaleDraft>> = {
  to_finish: {
    level: 37, name: 'To Finish', giver: 'tansy', after: ['labels', 'a_horse'], weight: 1.3,
    text: 'That\'s Backsoon\'s k! She\'d gone for something for the sweet, and we never knew what! And the rest of the menu\'s on the back of Wick\'s horse. "To finish: Snow, with honey and glass apples."\n\nThere\'s a glass apple tree, east along the road!',
    calls: 'I\'m not nervous! It\'s only been nine hundred years!',
    wait: 'I\'ve dropped two bowls. I\'m not nervous, I\'m out of practice, it\'s only been nine hundred years.',
    done: 'It\'s like ice, but it\'s got that whole afternoon in it! I cut one. I had to.\n\nSo there\'s honey still to get. And I tried the snow outside, and it\'s tired. It wants to be the first of it. It wants to be a treat.',
    goals: [find('fruit_1', 'Glass apples, off the old tree')], pay: { gear: ['waist', 'wrists', 'back'] },
  },
  with_the_aunts: {
    level: 38, name: 'It Goes in With the Aunts', giver: 'tansy', after: ['to_finish'], minLevel: 36, weight: 1.4,
    text: 'Honey! They buried the aunts with a jar each, and it never goes off! Northwest, by Whitefall, there\'s a stair.\n\nThe ladies on it have got the jars, and nobody\'s told them who to give it to.',
    calls: 'Say that Backsoon sent you! I should love it if somebody said that!',
    wait: 'I\'ve been singing. Mr. Tray asked me what the noise was.',
    done: 'That\'s nine hundred summers old, from when there were summers. And they CURTSEYED? That\'s for her. That\'s for old Backsoon.\n\nI\'m not going to cry in the honey. I\'m going to put it down over here, and then I\'m going to cry.',
    goals: [collect(['lady_in_waiting', 'footman'], 5, 'Jars of honey', 'cold_stairs', 0.55)], pay: { gear: ['hands', 'neck', 'shoulders'] },
  },
};
