import { kill, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** One for each of the three, from whoever teaches it in Candlecross. Level 37. */
export const LESSONS: Readonly<Record<string, TaleDraft>> = {
  relieved: {
    level: 37, name: 'Relieved', giver: 'pike', classId: 'warrior', after: ['to_candlecross'], minLevel: 36, weight: 1.2,
    text: 'Pike, Six. Night watch. You\'ll have met the old lot, out on the Round. Helmets. They were put out there the first winter with orders to stand till they were relieved. And then the sergeant who\'d have done it went thin. So they\'re standing.\n\nThey\'ll fight you, that\'s the job. Don\'t put them down like something you\'ve found in the coal. Stand up to one until he\'s got no more in him, and then say it properly. "I have the watch." Five of them. You\'ll know when they\'ve heard.\n\nAnd afterwards you do have it. I don\'t want to hear that you just said it to be nice.',
    wait: 'Heels together. "I have the watch." And then don\'t look away first.',
    done: 'What did they do? They gave you the rattle, and they told you all\'s well. They would. It wasn\'t, and they knew it, and they\'d say it so as not to worry you.\n\nI\'ve got the wall till fourth candle. You could stand here for a bit. You don\'t have to talk. It\'s the one place in Candlecross where you don\'t.',
    goals: [useOn('The Words', 'Relieving him', 'weak', 'old_watch', 5, 'Watchmen relieved', 'the_round')], pay: { gear: ['weapon', 'chest'], ilvl: 39 },
  },
  give_one_back: {
    level: 37, name: 'Give One Back', giver: 'vesper', classId: 'mage', after: ['to_candlecross'], minLevel: 36, weight: 1.2,
    text: 'Lanyon, Seventy. May I ask you something rude? When you light a thing up, where was it before?\n\nPeople say it\'s a gift. That\'s a lovely word, isn\'t it, for something you never sent a thank-you letter for. I\'ve done it all my life. And I live in the darkest place there is, and it never crossed my mind to put the two together till I was sixty.\n\nThere\'s sparks blowing about in the High Numbers that have gone right out. When one\'s too tired to bite, breathe on it. Don\'t cast! Only breathe, as you would on your hands. Six. You\'ll feel it cost you something. That\'s how you can tell it\'s working.',
    wait: 'It isn\'t a spell. If you feel clever, stop and start again.',
    done: 'You\'re pale. Sit down. Put your head between your knees, it\'s quite usual.\n\nI\'ve been at the window. I watched six of them go up over the wall, one after the other, and they weren\'t very bright. They were about as bright as a cat.\n\nI\'ve been doing one every night since the spring. I\'ve not told the others at Seventy. They\'ve been so pleased with how well I\'m sleeping.',
    goals: [useOn('Your Own Breath', 'Breathing on it', 'weak', 'dead_spark', 6, 'Sparks that caught again', 'high_numbers')], pay: { gear: ['weapon', 'offhand'], ilvl: 39 },
  },
  by_ear: {
    level: 38, name: 'Mostly Breathing', giver: 'linus', classId: 'ranger', after: ['to_candlecross'], minLevel: 36, weight: 1.2,
    text: 'Crake, Sixty-Six. Shut your eyes. What have you got?\n\nThe fire, and me. And what else? There\'s a cat on the dresser. There\'s a woman next door who\'s been crying and doesn\'t want it known. You had all that, and you were going to tell me "the fire".\n\nBats, over by the Blackwater. White ones, fifteen to the cloud, and you can\'t pick out one by looking. So don\'t look. Stand on the shore and let them come, and when you hear the gap, that\'s your shot. Eight clouds. You\'ll miss a good many. Miss them with your eyes shut, or it\'s no use to either of us.',
    wait: 'It\'s never where the noise is. It\'s where the noise is going to be.',
    done: 'And what did you hear, in between? Go on.\n\nYes. Somebody standing a little way behind you, on the shingle. Bad left foot. I\'ve got him as well. He\'s been there since you came in, he\'s outside on the step.\n\nI shouldn\'t worry. I\'ve been listening to him breathe. He\'s not after anything. He\'s only making sure that you don\'t put it down.',
    goals: [kill('white_bats', 8, 'Clouds of bats, by ear', 'blackwater')], pay: { gear: ['weapon', 'offhand'], ilvl: 40 },
  },
};
