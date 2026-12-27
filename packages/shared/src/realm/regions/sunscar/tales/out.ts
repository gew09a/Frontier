import { explore, kill } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Out to the places of the Sunscar that nobody had been sent to. */
export const OUT: Readonly<Record<string, TaleDraft>> = {
  one_note: {
    level: 32, name: 'What It Says', giver: 'shard', after: ['looking_well'], minLevel: 29, weight: 1.5,
    text: 'You make a knife, and you flick it with your nail, and it says something. You\'ve made sixty. They all say something. And none of them says what the wind says, down at the Needle\'s Eye.\n\nYou heard it once, when you were small. You put down what you were carrying, and you walked toward it.\n\nGo there. Stand in the hole, and listen until you have it. Then come back, quickly, and hum. You\'re not to speak to anybody on the way! There are birds there that talk over people. You\'d do well to be rid of them.',
    wait: 'Shh! You\'ll spill it.',
    done: 'Hum it. Lower. There! Stop. Don\'t say anything.\n\nThat\'s the blue one. That\'s the last one. You flick it there, with the nail. Listen.\n\nIt was a jar. You were carrying a jar of water, and you put it down in the sand, to listen, and you walked away from it. You could never tell them why. That was about the one who is speaking. Now you can tell them. You\'ll flick it, and they\'ll all put down whatever they\'ve got.',
    goals: [explore('needles_eye', 'One note, listened to'), kill('bailiff_bird', 6, 'Birds that talk over people', 'needles_eye')], pay: { gear: ['weapon', 'neck', 'wrists'] },
  },
  nineteen_steps: {
    level: 34, name: 'View of the Table, Two Cups', giver: 'rasko', after: ['next_place'], minLevel: 31, weight: 1.5,
    text: 'I take people to look at the Table. "View of the Table, two cups." They get down, and they look up, and they say, "Is that it?"\n\nIt\'s the stair they want. It went all the way up, once, for the kings. It\'s been shedding steps ever since, and they don\'t lie there, they get up! I had one follow the camel for a mile. The camel thinks that it only wanted company.\n\nI\'d like to know if there\'s enough of it left to sit on. That\'s all people need, somewhere to sit and something big. Count them for me. And if you meet any that are walking about, ask them to lie down again.',
    wait: 'East. If a step moves when you put your foot on it, don\'t count it.',
    done: 'Nineteen? Nineteen\'s plenty. You could get a wedding on nineteen.\n\nI took the first lot this morning. There was an old fellow who\'d come from Hook Harbour on his own two feet. He went up all nineteen, and he sat down on the top one, where it stops. And he looked at the rest of it. At the air, I mean, where it used to go.\n\nHe was there two hours. I didn\'t charge him for the second. He said, "It\'s much better like this." I don\'t know. I only do camels.',
    goals: [explore('broken_stair', 'The steps, counted'), kill('table_stone', 6, 'Steps, laid down again', 'broken_stair')], pay: { gear: ['legs', 'head', 'back'] },
  },
};
