import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who sends one on, over the border, before there is nothing left to do here. Errands, all of them: they never go stale, and nothing waits for them. */
export const ONWARD: Readonly<Record<string, TaleDraft>> = {
  for_her_nerves: {
    level: 48, name: 'She Left Her Needles', giver: 'tupper', ender: 'riven:perrin', minLevel: 46, weight: 0.4,
    text: 'Enna Gill used to sew us up, here. Twenty years. She did me twice, and she did both the mules. Then one day she put her hat on, and said that she was going to live somewhere quiet, for her nerves.\n\nShe went to the Riven. I\'ve been told about the Riven. It\'s in bits. Somebody ought to say something to her, but it wants doing gently, so I thought, you could take her the needles. She left the good ones. South, till the road stops. If it\'s stopped very suddenly, stand still.',
    wait: 'South, till the road stops. If the ground says anything, lie down flat. It works for the mules.',
    done: 'For Enna Gill? She\'s over the other side, she lives where the grass leans. She came across on my coach. I said, mind the step, and she said, "How restful."\n\nGive them here, I\'ll see that they go over with the bread. They\'ve got a rope for that. They\'ve got a rope for everything. You\'ll be going over yourself, will you? Everybody says no, just at first.',
    goals: [see('Take the needles to the Riven')], pay: { goods: { potion: 2, swift: 1 } },
  },
};
