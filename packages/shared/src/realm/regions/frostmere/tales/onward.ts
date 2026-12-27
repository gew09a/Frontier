import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who sends one on, over the border, before there is nothing left to do here. Errands, all of them: they never go stale, and nothing waits for them. */
export const ONWARD: Readonly<Record<string, TaleDraft>> = {
  more_oil_please: {
    level: 36, name: 'Eleven Barrels, by Noon', giver: 'odile', ender: 'gloamwood:corrie', minLevel: 34, weight: 0.4,
    text: 'I sell a bit of lamp oil. A barrel here and there. And now I\'ve an order for eleven, from a place called Lastlight. It\'s west and round, at the edge of the Gloam. "Urgent," it says. "Before noon, if noon can be managed."\n\nI\'ve read it out to everybody. We\'ve no doors, there\'s not a lot else to do. How do you manage noon? Take them the one barrel that I\'ve got, it\'s on a sledge already. And ask who drinks the rest.',
    wait: 'West, till it starts to get dark. If it\'s dark already and it\'s still morning, that\'s it.',
    done: 'Eleven, I wrote, and there\'s one. Well. That\'s one more night. Sign here.\n\nNoon\'s in about nine candles, and it\'s grey, and there\'s a gentleman who sells you a seat for it. We used to have it all day. It was free. You\'ll need a lamp, if you\'re going any further in. No, I don\'t sell them. I lend them. I like people to have a reason to come back.',
    goals: [see('Take the oil to Lastlight')], pay: { goods: { potion: 2, swift: 1 } },
  },
};
