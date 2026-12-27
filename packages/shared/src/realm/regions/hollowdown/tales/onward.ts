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
  gone_on: {
    level: 14, name: 'It Went On Without Her', giver: 'dorrie', ender: 'sallowfen:marget', minLevel: 13, weight: 0.4,
    text: 'A drover left his coat here. I sent it down to Marget Cauldron, at Reedwick in the Sallowfen. Her inn is where coats go.\n\nNow he wants it, and she writes that it\'s gone on without her. It\'s a coat. Would you ask?',
    calls: 'It\'s brown! They\'re all brown, but ask!',
    wait: 'Down the river, over the one bridge. The Year and a Day, it says on the sign.',
    done: 'Dorrie\'s drover. I had it on the hook by the door. I turned round to hang up another one, and there was the hook.\n\nIt\'s not thieves, my dear. Thieves take the good ones. I\'ve a notion where it went, and I don\'t like it.',
    goals: [see('Ask at the inn in Reedwick')], pay: { goods: { potion: 2, stew: 1 } },
  },
};
