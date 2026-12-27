import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who sends one on, over the border, before there is nothing left to do here. Errands, all of them: they never go stale, and nothing waits for them. */
export const ONWARD: Readonly<Record<string, TaleDraft>> = {
  somewhere_hot: {
    level: 41, name: 'In Case It\'s the Weather', giver: 'osmund', ender: 'cinderlands:midge', minLevel: 40, weight: 0.4,
    text: 'It\'s a snowflake, and it\'s as old as I am. It ought to melt. I\'ve had it by the stove, and I\'ve had it in my mouth.\n\nPerhaps it\'s never been warm enough. Take it to the Cinderlands, and show somebody truthful.',
    calls: 'Don\'t open the jar! I say that, but I\'ve opened it!',
    wait: 'Southeast, a long way, till your boots smoke. Don\'t open the jar. I say that, but I\'ve opened it.',
    done: 'Is that SNOW? It\'s just like ours! Can I hold it? Ow.\n\nIt\'s not going away. I\'m a Nofall, things don\'t come down when I\'m there. That\'s the first one I ever had. Can I keep it till it melts?',
    goals: [see('Show the snowflake at Cinderwell')], pay: { goods: { potion: 2, swift: 1 } },
  },
};
