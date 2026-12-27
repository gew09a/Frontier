import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who sends one on, over the border, before there is nothing left to do here. Errands, all of them: they never go stale, and nothing waits for them. */
export const ONWARD: Readonly<Record<string, TaleDraft>> = {
  who_is_her: {
    level: 46, name: 'What the Boots Were', giver: 'gundel', ender: 'wyrmspine:gerda', minLevel: 44, weight: 0.4,
    text: 'I\'ve a party in from the north. Lovely boots. I said, what\'s that off? And they said, "Her."\n\nThey looked at me as if I\'d asked who\'s the sky. Go down and see who she is, would you?',
    calls: 'North, and down! And look at their boots!',
    wait: 'North, and down. Look for a gate. They said that you can\'t miss the gate, and then they laughed.',
    done: 'Next! Who\'s her? That\'s her. That\'s her too. You\'re under her. You came in between two ribs, and I\'m to ask whose you are.\n\nBoots, was it? That\'ll be off the belly. You tell the lady that there\'s plenty left. Next!',
    goals: [see('Ask at the gate who she is')], pay: { goods: { potion: 2, swift: 1 } },
  },
};
