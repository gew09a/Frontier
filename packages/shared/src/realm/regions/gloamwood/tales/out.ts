import { explore, kill } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Out to the places of the Gloam that nobody had been sent to. */
export const OUT: Readonly<Record<string, TaleDraft>> = {
  a_yes: {
    level: 38, name: 'Stays Where It\'s Put', giver: 'maudie', after: ['mend_ropes'], minLevel: 35, weight: 1.5,
    text: 'My top post is a chair, with a stick tied to it.\n\nThere\'s firs southwest of here, asleep for ninety years. One\'s lying down. Put your hand on it, and ask if we can have it for a post. Mind the adders.',
    calls: 'Say it low! If it goes on sleeping, that\'s a yes!',
    wait: 'Say it low. You wouldn\'t shout at anybody else who was lying down.',
    done: 'It breathed? Just the once? That\'s the nicest yes I ever heard of. We had it up by supper, twelve of us, by ear.\n\nSibbie put her hand flat on it. She said, "It\'s warm." I\'ve put a knot on it. It only says "shh".',
    goals: [explore('sleeping_firs', 'The one lying down, asked'), kill('blind_adder', 6, 'Adders, wide awake', 'sleeping_firs')], pay: { gear: ['legs', 'shoulders', 'ring'] },
  },
};
