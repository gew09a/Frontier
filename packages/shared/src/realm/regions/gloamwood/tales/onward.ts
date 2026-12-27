import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who sends one on, over the border, before there is nothing left to do here. Errands, all of them: they never go stale, and nothing waits for them. */
export const ONWARD: Readonly<Record<string, TaleDraft>> = {
  a_situation: {
    level: 38, name: 'Seeking a Situation', giver: 'garret', ender: 'palewaste:tray', minLevel: 36, weight: 0.4,
    text: 'There\'s a letter that nobody\'ll carry. It\'s from a footman at the big house, he\'s given notice. "To the Butler, at the house where dinner is waiting." It\'s been ironed.\n\nThat\'s the Pale Waste. My horses went and stood behind each other. Would you?',
    calls: 'Don\'t hand it to anybody who hasn\'t got gloves on!',
    wait: 'North, over the top, till it\'s white. Dinner\'s waiting. I didn\'t like the way that he\'d underlined it.',
    done: 'Addressed to the Butler. I\'m so sorry, the Butler is downstairs. I put his letters on his chair.\n\n"One is accustomed to waiting." Oh, very suitable. I shall write that there\'s nothing just at present. We expect everybody back presently.',
    goals: [see('Deliver the letter at Rimewatch')], pay: { goods: { potion: 2, swift: 1 } },
  },
};
