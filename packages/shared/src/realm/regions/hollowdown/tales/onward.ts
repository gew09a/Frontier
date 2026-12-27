import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who sends one on, to a village that nobody spoke of. Errands, all of them: they never go stale, and nothing waits for them. */
export const ONWARD: Readonly<Record<string, TaleDraft>> = {
  lips_going: {
    level: 14, name: 'The Only Dry One', giver: 'withy', ender: 'martin', after: ['high_mark'], weight: 0.4,
    text: 'There\'s a lad stands at the water by the abbey, evenings, with his lips going. He\'s in the habit, and he\'s dry. He\'s the only dry one the abbey\'s got.\n\nGo and stand next to him a bit. You needn\'t say anything.',
    calls: 'Go quiet! He\'s listening!',
    wait: 'By the abbey, where the water starts. He\'ll not hear you come. He\'s listening.',
    done: 'Nan sent you? She thinks that I don\'t eat.\n\nListen. There. They\'re all down there, and they still sing the hours, and somebody still rings them in. Somebody will have to go inside, and ask them to stop. I always thought it ought to be me.',
    goals: [see('Find the lad by the abbey')], pay: { goods: { potion: 2 } },
  },
};
