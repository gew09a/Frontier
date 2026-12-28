import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who sends one on: to the villages of this country that nobody spoke of, and over its border. Errands, all of them: they never go stale, and nothing waits for them. */
export const ONWARD: Readonly<Record<string, TaleDraft>> = {
  one_oilskin: {
    level: 20, name: 'Bought by the Dozen', giver: 'morwen', ender: 'keelson', after: ['you_never_saw_me'], minLevel: 18, weight: 0.4,
    text: 'Hob Keelson, on the Wrack Line, lives in a boat, wrong way up. He\'s bought twelve oilskins off me since the spring, and there\'s only him and his wife.\n\nWe don\'t ask, here. I\'m sending him his change, and you\'ve got eyes.',
    calls: 'You\'ve got eyes!',
    wait: 'West along the shingle. It\'s a boat, with a chimney. You\'ll see.',
    done: 'They\'re for the roof! You nail them on. It keeps the wet out for a week, and then it\'s a sort of a gutter.\n\nWhat did she think it was? You\'ve gone a funny colour. It\'s catching, that town.',
    goals: [see('Take Hob Keelson his change')], pay: { goods: { potion: 2 } },
  },
  yards_of_ribbon: {
    level: 21, name: 'Black Ribbon, No Charge', giver: 'petra', ender: 'crake', after: ['date_on_it'], minLevel: 19, weight: 0.4,
    text: 'Father Crake has my black ribbon for the wreaths, and I don\'t charge him. He\'s sent this roll back.\n\nI\'ve never known a chapel do that. Take it up again, and see if he meant it?',
    calls: 'You\'ll hear him first!',
    wait: 'North, on the cliff. You\'ll hear him first.',
    done: 'I MEANT IT. Forgive me, it\'s the wind. It\'s a very good ribbon.\n\nI have only found, lately, that when I tie it on I can\'t remember what I\'m to look so sorry for. One likes to know there\'s someone in the coffin.',
    goals: [see('Take the ribbon to Father Crake')], pay: { goods: { potion: 2 } },
  },
  wont_take_it_off: {
    level: 21, name: 'He Cries Into His Hat', giver: 'joan', ender: 'jonty', after: ['what_time'], minLevel: 18, weight: 0.4,
    text: 'There\'s one of the Pennant drinks here, Jonty. He takes his hat off, cries in it, and puts it back on.\n\nHe\'s not been in since last Thursday. He sleeps at the Deep Mouth. Say that his slate\'s clear. It isn\'t, but say it.',
    calls: 'Tell him it\'s all paid up!',
    wait: 'West, at the big hole in the cliff. Don\'t wear anything black, he\'ll run.',
    done: 'She never said that. I owe her for eleven!\n\nYou see, that\'s what does it. If people would only be horrible. I could go on for years if people were horrible.',
    goals: [see('Find Jonty at the Deep Mouth')], pay: { goods: { potion: 2 } },
  },
  // Home with the one passenger of the Charlotte, or rather before him: he has to tell it on the way.
  a_verse: {
    level: 22, name: 'You Held the Door', giver: 'bersi', ender: 'highmarch:brannick', after: ['one_in'], minLevel: 20, weight: 0.4,
    text: 'Sit! Are you sitting? Two hundred of them, and one in the door! A hundred and fifty. Well, there were some.\n\nStanmoor has got to hear that. It wants a verse! I\'d tell it, but I was below, with the goat. Ask for Brannick.',
    calls: 'Don\'t say less than eighty! I\'ve a name up there!',
    wait: 'Bet Halyard, at the gate of the Haven, has a coach for Stanmoor. Brannick\'ll be by theirs, looking tall.',
    done: 'You\'re the one! Bersi wrote ahead. Two hundred! So it was eighty. So it was twenty. Was it twenty? That\'s still more than mine!\n\nHow did it go? No! Don\'t tell me how it went. Tell me how it GOES!',
    goals: [see('Tell it to Brannick, in Stanmoor')], pay: { goods: { potion: 3 } },
  },
  payable_when: {
    level: 21, name: 'It Says Upon Victory', giver: 'thole', ender: 'dawnreach:brack', after: ['lit'], minLevel: 19, weight: 0.4,
    text: 'Have a biscuit, dear. The widows\' pensions come from Dawnhold. It used to be silver. This time it\'s paper, and they\'ll pay upon victory.\n\nNow, who are we beating? Would you go down to Dawnreach, and ask Mr Brack at the Countinghouse?',
    calls: 'Ask him who we\'re beating, dear!',
    wait: 'Down the coast, and over the river to the big town. Ask him who we\'re beating, dear. He\'ll have it written down.',
    done: 'The Skerrow widows! Four hundred, and never a late letter. So punctual, in their grief.\n\nWho are we beating? My dear, what a question. I\'m not in that department. I only pay for it.',
    goals: [see('Ask at the Countinghouse, Dawnhold')], pay: { goods: { potion: 2, stew: 1 } },
  },
  one_chimney: {
    level: 20, name: 'It Snowed on One Chimney', giver: 'ffion', ender: 'merrin', minLevel: 19, weight: 0.4,
    text: 'There is weather, and there is what comes out of that lighthouse. Last night it snowed on one chimney.\n\nI\'ve been asked not to mention it. The Keeper\'s daughter lives at Wrackstead. She writes down the wind. Ask her what her father had open.',
    calls: 'And you didn\'t hear it from me! Nobody ever does!',
    wait: 'West along the shingle, at Wrackstead. She\'ll tell you the wind before she tells you her name.',
    done: 'North-east, two. I wrote that down at six, look. There\'s no snow in a two.\n\nMy father lets his weather out small, and he says sorry after. Snow isn\'t small. That\'s somebody who\'s dropped something. Stay a bit, would you? I don\'t like it.',
    goals: [see('Ask the Keeper\'s daughter')], pay: { goods: { potion: 2, stew: 1 } },
  },
};
