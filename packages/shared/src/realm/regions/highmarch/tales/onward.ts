import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who sends one on: to the villages of this country that nobody spoke of, and over its border. Errands, all of them: they never go stale, and nothing waits for them. */
export const ONWARD: Readonly<Record<string, TaleDraft>> = {
  took_it_off_to_shout: {
    level: 20, name: 'He Took It Off to Shout', giver: 'colm', ender: 'morrit', minLevel: 19, weight: 0.4,
    text: 'Hats! That\'s off a cousin, that\'s off a goat, and this one\'s Chief Morrit Varrick\'s. He took it off to shout at my dad, and the pole went up.\n\nHe\'ll want it, he\'s got nothing to throw down. Stanmoor, up the road.',
    calls: 'Don\'t mention the goat!',
    wait: 'Up the road, north. You\'ll hear the hall before you see it.',
    done: 'My HAT! I\'ve been throwing down my gloves for a fortnight, and it\'s not the same, you only get two goes.\n\nWhat\'s this? Has something been eating it? Never mind! It\'s got character. Sit!',
    goals: [see('Bring Chief Varrick his hat')], pay: { goods: { potion: 2 } },
  },
  a_cushion: {
    level: 21, name: 'A Cushion for Verse 22', giver: 'hedda', ender: 'tobber', minLevel: 20, weight: 0.4,
    text: 'Verse twenty-two. "And the fourth man fell." That\'s Tobber. He\'s dead, love, but we do sing it of a Saturday, and up he has to get.\n\nHe\'s only ever asked for the one thing. Take it down to the Cairns.',
    calls: 'Don\'t hum!',
    wait: 'South, at the Cairns. And don\'t hum. It isn\'t fair on him.',
    done: 'Is that for me? Goose? Oh, that\'s, well. Would you put it just there? A bit left. That\'s where I land.\n\nI don\'t mind being dead. It\'s the getting up. You\'re not going to sing, are you?',
    goals: [see('Take Tobber a cushion')], pay: { goods: { potion: 2 } },
  },
  where_from: {
    level: 21, name: 'Where a Sword Comes From', giver: 'ketta', ender: 'agna', minLevel: 20, weight: 0.4,
    text: 'I asked our lads where a sword comes from. "From his father," they said. It comes from Craghollow, and I owe for the last eleven.\n\nTake Agna Skarn the money. And look at the place, would you? I never have.',
    calls: 'In writing!',
    wait: 'Down south, where the ground\'s got holes in. Get it in writing.',
    done: 'She\'s paid. In coin, and nobody died, and nobody\'s sung anything. I\'ll need to sit down.\n\nYou\'re to look at the place? Well, that\'s it. It\'s a hole. The clever part\'s on the inside, holding up the rest. Mind your head.',
    goals: [see('Pay Agna Skarn at Craghollow')], pay: { goods: { potion: 2 } },
  },
  all_the_hats: {
    level: 24, name: 'They Come Up With Hats On', giver: 'bastian', ender: 'rolf', after: ['not_in_the_song'], minLevel: 23, weight: 0.4,
    text: 'The ponies won\'t go near the Shaft Head. They stand there and look up.\n\nThere\'s Rolf up top. He\'s sent me a note. "Has anybody down there got a hat." That\'s all it says. Go up and see what he means.',
    calls: 'Hold on to your hat!',
    wait: 'Northeast, at the top of the shaft. Keep a hand on your hat, if the ponies are right.',
    done: 'He read it, then. I\'ve written nine, I think the wind had the others.\n\nNobody up here\'s got anything on his head. Stand there. No, a bit closer in. Hold on to it. There. You see? You had one when you came.',
    goals: [see('Ask Rolf about his note')], pay: { goods: { potion: 2 } },
  },
  colder_forge: {
    level: 25, name: 'A Smith Up to Her Knees', giver: 'rikke', ender: 'amberveldt:lubin', minLevel: 24, weight: 0.4,
    text: 'I\'ve had an order, for long tongs. It\'s from a smith over the pass who works standing in a lake. They won\'t let her light a fire on dry land.\n\nI don\'t get letters. I\'ve read it four times. Take them to Haysend, east.',
    calls: 'Don\'t tell anybody I read it four times!',
    wait: 'East, over the pass. It\'s a hammer country as well, she says. Only it\'s a wet hammer.',
    done: 'Tongs! Do they spark? Knock them together. Not HERE! That\'s hay. It\'s all hay. Give them to me.\n\nUna\'ll have them tonight. I row out. From the Highmarch? With all that iron about you? We\'d better have a talk, you and me.',
    goals: [see('Take the tongs to Haysend')], pay: { goods: { potion: 2, stew: 1 } },
  },
};
