import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who sends one on: to the villages of this country that nobody spoke of, and over its border. Errands, all of them: they never go stale, and nothing waits for them. */
export const ONWARD: Readonly<Record<string, TaleDraft>> = {
  one_oilskin: {
    level: 18, name: 'Bought by the Dozen', giver: 'morwen', ender: 'keelson', after: ['over_the_water'], minLevel: 17, weight: 0.4,
    text: 'Hob Keelson, on the Wrack Line, lives in a boat, wrong way up. He\'s bought twelve oilskins off me since the spring, and there\'s only him and his wife.\n\nWe don\'t ask, here. I\'m sending him his change, and you\'ve got eyes.',
    calls: 'You\'ve got eyes!',
    wait: 'West along the shingle. It\'s a boat, with a chimney. You\'ll see.',
    done: 'They\'re for the roof! You nail them on. It keeps the wet out for a week, and then it\'s a sort of a gutter.\n\nWhat did she think it was? You\'ve gone a funny colour. It\'s catching, that town.',
    goals: [see('Take Hob Keelson his change')], pay: { goods: { potion: 2 } },
  },
  yards_of_ribbon: {
    level: 18, name: 'Black Ribbon, No Charge', giver: 'petra', ender: 'crake', after: ['in_his_cupboard'], minLevel: 17, weight: 0.4,
    text: 'Father Crake has my black ribbon for the wreaths, and I don\'t charge him. He\'s sent this roll back. He\'s no more need of it at present.\n\nI\'ve never known a chapel say that. Take it up again, and see if he meant it?',
    calls: 'You\'ll hear him first!',
    wait: 'North, on the cliff. You\'ll hear him first.',
    done: 'I MEANT IT. Forgive me, it\'s the wind. It\'s a very good ribbon.\n\nI have only found, lately, that when I tie it on I can\'t remember what I\'m to look so sorry for. One likes to know there\'s someone in the coffin.',
    goals: [see('Take the ribbon to Father Crake')], pay: { goods: { potion: 2 } },
  },
  wont_take_it_off: {
    level: 20, name: 'He Cries Into His Hat', giver: 'joan', ender: 'jonty', after: ['you_never_saw_me'], minLevel: 18, weight: 0.4,
    text: 'There\'s one of the Pennant drinks here, Jonty. He takes his hat off, cries in it, and puts it back on.\n\nHe\'s not been since Thursday. He sleeps at the Deep Mouth. Say that his slate\'s clear. It isn\'t, but say it.',
    calls: 'Tell him it\'s all paid up!',
    wait: 'West, at the big hole in the cliff. Don\'t wear anything black, he\'ll run.',
    done: 'She never said that. I owe her for eleven!\n\nYou see, that\'s what does it. If people would only be horrible. I could go on for years if people were horrible.',
    goals: [see('Find Jonty at the Deep Mouth')], pay: { goods: { potion: 2 } },
  },
  // Home with the one passenger of the Charlotte, or rather before him: he has to tell it on the way.
  a_verse: {
    level: 22, name: 'You Held the Door', giver: 'bersi', ender: 'highmarch:brannick', after: ['one_in'], minLevel: 20, weight: 0.4,
    text: 'Sit! Are you sitting? Two hundred of them, and one in the door! A hundred and fifty. Well, there were some.\n\nThey\'ve got to hear that in Stanmoor, up in the Highmarch. It wants a verse! I\'d tell it myself, but I was below, with the goat. Go and ask for Brannick.',
    calls: 'Don\'t say less than eighty! I\'ve a name up there!',
    wait: 'Stanmoor, in the Highmarch. South and round by the coach, and then up. Brannick\'ll be at the gate, looking tall.',
    done: 'You\'re the one! Bersi wrote ahead. Two hundred! So it was eighty. So it was twenty. Was it twenty? That\'s still more than mine!\n\nHow did it go? No! Don\'t tell me how it went. Tell me how it GOES!',
    goals: [see('Tell it to Brannick, in Stanmoor')], pay: { goods: { potion: 3 } },
  },
  payable_when: {
    level: 20, name: 'It Says Upon Victory', giver: 'thole', ender: 'dawnreach:brack', after: ['date_on_it'], minLevel: 19, weight: 0.4,
    text: 'Have a biscuit, dear. The widows\' pensions come from Dawnhold. It used to be silver. This time it\'s paper, and they\'ll pay upon victory.\n\nNow, who are we beating? Would you go down to Dawnreach, and ask Mr Brack at the Countinghouse?',
    calls: 'Ask him who we\'re beating, dear!',
    wait: 'Down the coast, and over the river to the big town. Ask him who we\'re beating, dear. He\'ll have it written down.',
    done: 'The Skerrow widows! Four hundred, and never a late letter. So punctual, in their grief.\n\nWho are we beating? My dear, what a question. I\'m not in that department. I only pay for it.',
    goals: [see('Ask at the Countinghouse, Dawnhold')], pay: { goods: { potion: 2, stew: 1 } },
  },
};
