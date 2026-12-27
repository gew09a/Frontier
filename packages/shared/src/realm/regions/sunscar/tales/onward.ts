import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who sends one on, over the border, before there is nothing left to do here. Errands, all of them: they never go stale, and nothing waits for them. */
export const ONWARD: Readonly<Record<string, TaleDraft>> = {
  late_ice: {
    level: 32, name: 'The Ice Is Late', giver: 'corro', ender: 'frostmere:thole', minLevel: 31, weight: 0.4,
    text: 'Keep your voice down. There\'s a crate comes down from the north, in straw, to the Measure\'s cellar. It\'s as tall as a man when it sets out, and by the time it\'s here you could put it in a hat. We don\'t say what it is. We say that it\'s furniture.\n\nThis month it hasn\'t come. All that\'s come is the label. "Hearthmere. Delayed. No door." I\'ve turned it over, and that\'s all of it. How do you not have a door? I can\'t sleep. It\'s a long way, up past Skerrow and further, and bring a coat. I\'ve heard of coats.',
    wait: 'North. Then more north. When it hurts to breathe in, ask for Hearthmere.',
    done: 'Halt. Who goes. Oh, is that my label? I wrote that. I hadn\'t a lot of room.\n\nIt\'s just as it says. No door. You\'re standing where it was. They couldn\'t get the crate out past me, you see, because I wasn\'t sure whether to open or not. There\'s a gentleman in the south who can\'t sleep? Tell him that makes two of us. It\'s the draught.',
    goals: [see('Ask about the label at Hearthmere')], pay: { goods: { potion: 2, swift: 1 } },
  },
};
