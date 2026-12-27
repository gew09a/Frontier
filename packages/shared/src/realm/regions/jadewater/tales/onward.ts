import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who sends one on, over the border, before there is nothing left to do here. Errands, all of them: they never go stale, and nothing waits for them. */
export const ONWARD: Readonly<Record<string, TaleDraft>> = {
  dry_letter: {
    level: 30, name: 'It Has to Get There Dry', giver: 'kesh', ender: 'sunscar:bessa', minLevel: 28, weight: 0.4,
    text: 'I write to Last Shade every month, and every month it gets there as soup. It goes in at one end of a wet bag and out at the other. They read it out at the well, all the same. They read out the blots.\n\nThis one\'s in wax, and in a tin, and the tin\'s in a sock. Go up over the hills on the south road, and when your feet stop making a noise, you\'re there. Give it to Bessa Eight-Fathom. And whatever she hands you, put your palm over it.',
    wait: 'The south road, till it\'s dry. If somebody gives you a cup, hand flat on top. I\'m not joking about that.',
    done: 'It\'s dry! It crackles! Come here, listen to that. I\'ll have the whole street in for that, before we even open it.\n\n"It\'s still raining." Well, he would say that. He was always one to exaggerate. Sit down, sit down, you\'ve come from there, you must be soaked. You are! You\'re actually soaked. Don\'t let anybody see you wring that.',
    goals: [see('Take the letter to Last Shade')], pay: { goods: { potion: 2, swift: 1 } },
  },
};
