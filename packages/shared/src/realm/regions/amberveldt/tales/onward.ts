import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who sends one on, over the border, before there is nothing left to do here. Errands, all of them: they never go stale, and nothing waits for them. */
export const ONWARD: Readonly<Record<string, TaleDraft>> = {
  return_half: {
    level: 28, name: 'The Return Half', giver: 'dorrit', ender: 'jadewater:crewe', minLevel: 26, weight: 0.4,
    text: 'I had a gentleman go down to Jadewater, for the one season. He paid for both ways. He made a point of it. That\'s his seat, I\'ve kept it dusted, and that\'s nine years.\n\nI\'ve others. I\'ve a whole drawer of others. They all go down for one season, and they\'ve all paid to come back. It bothers me, the money. Would you go and ask if any of them\'s coming? It\'s southwest, over the hills, and you\'ll know it, it\'s raining.',
    wait: 'Southwest, over the hills. Take a hat. They all took a hat.',
    done: 'Return halves! Yes, I\'ve a drawer of the other end of those. If you put your drawer and my drawer together you\'d have quite a number of people.\n\nThey\'re very well. They\'re all just about to leave. You mustn\'t hurry them, it only makes them build another floor. Is that rain coming in on you there? Step to the left.',
    goals: [see('Ask the harbourmaster at Verdance')], pay: { goods: { potion: 2, swift: 1 } },
  },
};
