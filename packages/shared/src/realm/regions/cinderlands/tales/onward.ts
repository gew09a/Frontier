import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who sends one on, over the border, before there is nothing left to do here. Errands, all of them: they never go stale, and nothing waits for them. */
export const ONWARD: Readonly<Record<string, TaleDraft>> = {
  high_ground: {
    level: 43, name: 'One Berth, High Ground', giver: 'sabra', ender: 'stormcrown:dorit', minLevel: 41, weight: 0.4,
    text: 'Where to? Don\'t you know? Then I\'ll tell you. I\'ve a berth here that nobody will take, and I\'ve never had that before, I\'ve sold people a corner of a coal barge!\n\nHighanvil, in the Stormcrown. Northwest and straight up. No red gets that high, it\'s clean rock, it\'s good water. Three families I\'ve sent. One wrote back. "Lovely view. Struck twice." Now what does that mean? Struck by the view? I can\'t put somebody\'s mother on that. Go up and see if it\'s fit to sell.',
    wait: 'Northwest, and then up. Ask somebody what "struck" means. Ask from a bit of a distance.',
    done: 'It means what it says. Hold out your hand. You feel that, all the little hairs? That\'s it having a look at you.\n\nTell your harbour mistress that it\'s a good place for people. It\'s a bad place for hats. We\'ve had three families up, and they\'re all still here, and they all tell the same story, and they all tell it a bit loud.',
    goals: [see('Ask at Highanvil if it\'s safe')], pay: { goods: { potion: 2, swift: 1 } },
  },
};
