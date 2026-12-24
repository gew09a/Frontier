import { kill, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** One for each of the three, from whoever teaches it in Candlecross. Level 37. */
export const LESSONS: Readonly<Record<string, TaleDraft>> = {
  relieved: {
    level: 37, name: 'Relieved', giver: 'pike', classId: 'warrior', after: ['to_candlecross'], minLevel: 36, weight: 1.2,
    text: 'The old watch is still out on the Round. They were to stand till relieved, and nobody came.\n\nThey\'ll fight you. When one\'s got no more in him, say it properly. "I have the watch." Five of them.',
    calls: 'Heels together! And don\'t look away first!',
    wait: 'Heels together. "I have the watch." And then don\'t look away first.',
    done: 'They gave you the rattle, and told you all\'s well? They would. It wasn\'t, and they\'d say it so as not to worry you.\n\nYou could stand here for a bit. It\'s the one place in Candlecross where you don\'t have to talk.',
    goals: [useOn('The Words', 'Relieving him', 'weak', 'old_watch', 5, 'Watchmen relieved', 'the_round')], pay: { gear: ['weapon', 'chest'], ilvl: 39 },
  },
  give_one_back: {
    level: 37, name: 'Give One Back', giver: 'vesper', classId: 'mage', after: ['to_candlecross'], minLevel: 36, weight: 1.2,
    text: 'Lanyon, Seventy. When you light a thing up, where was it before? I never thought to ask.\n\nThere\'s sparks in the High Numbers that have gone out. When one\'s too tired to bite, breathe on it. Don\'t cast. Six.',
    calls: 'It isn\'t a spell! If you feel clever, stop and start again!',
    wait: 'It isn\'t a spell. If you feel clever, stop and start again.',
    done: 'You\'re pale. Sit down, it\'s quite usual. I watched six of them go up over the wall, about as bright as a cat.\n\nI\'ve been doing one a night since spring. I\'ve not told the others. They\'re so pleased with how well I\'m sleeping.',
    goals: [useOn('Your Own Breath', 'Breathing on it', 'weak', 'dead_spark', 6, 'Sparks that caught again', 'high_numbers')], pay: { gear: ['weapon', 'offhand'], ilvl: 39 },
  },
  by_ear: {
    level: 38, name: 'Mostly Breathing', giver: 'linus', classId: 'ranger', after: ['to_candlecross'], minLevel: 36, weight: 1.2,
    text: 'Crake, Sixty-Six. Shut your eyes. What have you got? A woman next door, crying. You were going to tell me "the fire".\n\nBats, over by the Blackwater, six clouds. Don\'t look. When you hear the gap, that\'s your shot.',
    calls: 'It\'s never where the noise is! It\'s where it\'s going to be!',
    wait: 'It\'s never where the noise is. It\'s where the noise is going to be.',
    done: 'And what did you hear, in between? Yes. Somebody a little way behind you, on the shingle. Bad left foot.\n\nI shouldn\'t worry. I\'ve been listening to him breathe. He\'s only making sure that you don\'t put it down.',
    goals: [kill('white_bats', 6, 'Clouds of bats, by ear', 'blackwater')], pay: { gear: ['weapon', 'offhand'], ilvl: 40 },
  },
};
