import { explore, kill } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Out to the places of the Gloam that nobody had been sent to. */
export const OUT: Readonly<Record<string, TaleDraft>> = {
  a_yes: {
    level: 38, name: 'Stays Where It\'s Put', giver: 'maudie', after: ['mend_ropes'], minLevel: 35, weight: 1.5,
    text: 'Do you know what I\'ve got for a post, at the top end? I\'ve got a chair. I\'ve got a chair, with a stick tied to it.\n\nI want something that stays where it\'s put. Everything in this wood leans, or it drips, or there\'s somebody in it. But there\'s firs, southwest of here, that haven\'t dropped a needle in ninety years. They don\'t grow and they don\'t rot. They\'re asleep. You could tie a whole village to one of those.\n\nThere\'s one lying down, Wat says. Ask it first. You put your hand on it, and you say what it\'s for. If it goes on sleeping, that\'s a yes. There\'s adders round the roots. They\'re not asleep at all.',
    wait: 'Say it low. You wouldn\'t shout at anybody else who was lying down.',
    done: 'It breathed? Just the once? And then it went on sleeping. That\'s the nicest yes I ever heard of.\n\nWe had it up by supper, twelve of us, by ear. I\'ve tied the long rope to it, and the well, and the bell.\n\nAnd Sibbie came out, and put her hand flat on it, and stood there. She said, "It\'s warm." I said that\'d be the sun. She said, "What sun?"\n\nI\'ve put a knot on it. It only says "shh".',
    goals: [explore('sleeping_firs', 'The one lying down, asked'), kill('blind_adder', 6, 'Adders, wide awake', 'sleeping_firs')], pay: { gear: ['legs', 'shoulders', 'ring'] },
  },
};
