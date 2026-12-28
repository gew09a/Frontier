import { ask, defend, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The hall at Stanmoor: a song, nine cows, an ear, and how a boast gets made. Levels 20 and 21. */
export const HALL: Readonly<Record<string, TaleDraft>> = {
  whole_song: {
    page: 1, level: 20, name: 'Sit! Are You Sitting?', giver: 'morrit', weight: 0.6,
    text: 'Sit! Seventy-two years ago my brother Hanno was to marry Talla Tolm, at Clatter Falls. In the night they\'re gone, both of them, and we\'ve been at war ever since!\n\nAsk round the yard how it ended.',
    calls: 'Hedda at the inn! Stig, what\'s left of him! And Perrock, for your ribs!',
    wait: 'Hedda at the inn. Stig, what\'s left of him. And Perrock, if you\'d like to hurt your ribs.',
    done: 'Throat, loft, bear! And Perrock said his mam? With a straight face? "She\'s got a bad knee." It\'s the knee that does it.\n\nThey didn\'t say quite the same, no. But it\'s the spirit of the thing.',
    goals: [
      ask('hedda', 'Ask Hedda how it ended', 'The Tolm cut his throat and put him in the falls, and they shut the girl up in a cheese loft till she died of it. Everybody knows that. It\'s verse four.'),
      ask('stig', 'Ask Stig how it ended', 'Bear. Both of them. And then the bull, and then the bear died of the bull, and I\'ve seen the bear! That\'s how I lost the ear.'),
      ask('perrock', 'Ask Perrock how it ended', 'They\'re all right. That\'s my mam and dad. They live at the top, they\'ve got weather. She\'s got a bad knee.'),
    ],
  },
  nine_cows: {
    level: 20, name: 'Nine Cows', giver: 'morrit', after: ['whole_song'],
    text: 'Nine cows, in the night! The Tolm have got them on the Home Grass, with their ears painted blue.\n\nBring me five. Leave the calves. Don\'t hit a man who\'s sat down.',
    calls: 'And shout "VARRICK!" From the belt! They\'ve to know who to be furious with!',
    wait: '"VARRICK!" From down here. From the belt.',
    done: 'Five! They\'ll fetch them back on Thursday, and we\'ll have them home by the Monday.\n\nThere\'s a red one who\'s been over that hill forty times. She goes by herself now. She does the gate with her nose.',
    goals: [use('stolen_cow', 5, 'Cows led home', 'home_grass'), kill(['tolm_raider', 'tolm_slinger'], 6, 'Tolm raiders knocked flat', 'home_grass')], pay: { gear: ['chest', 'legs'] },
  },
  half_ear: {
    level: 20, name: 'Three Ways to Lose an Ear', giver: 'stig', after: ['whole_song'],
    text: 'How did I lose it? A bear. No, nine of them, at the ford. No! A woman from Galehold, and she\'d every right.\n\nThere\'s money on it now. It was up at the Broken Broch. Feel about in the nooks?',
    calls: 'If you find somebody else\'s, bring that! I\'m not proud!',
    wait: 'If you find somebody else\'s, bring that. I\'m not proud.',
    done: 'That\'s a ring. All right. I\'d got down on one knee, with the ring in my teeth, and nobody\'d told me about the dog. She laughed so hard she had to go home.\n\nDon\'t tell them. It\'s a very good bear.',
    goals: [use('broch_nook', 5, 'Nooks felt about in', 'broken_broch')], pay: { gear: ['head', 'ring'] },
  },
  said_on_a_table: {
    level: 21, name: 'Said on a Table', giver: 'hedda', after: ['hold_broch'], minLevel: 20, hard: true, weight: 1.6,
    text: 'A man in my cellar said on that table that he\'d pull Old Argument\'s beard. That\'s a ram! And on a table, it\'s owed.\n\nGo up to the Home Grass and have the argument for him?',
    calls: 'It comes at you in a straight line! It\'s never seen the need for another!',
    wait: 'He\'s asked for a blanket now. He\'s asked if there\'s a back way to Dawnhold.',
    done: 'Is that the whole of the beard? I\'ll go down and put it in his hand.\n\nThere, he\'s on the table. Now he\'s saying there were two of them. I\'d have thought he might look at you. Just the once, over the mug.',
    goals: [kill('old_argument', 1, 'Old Argument won', 'home_grass')], pay: { gear: ['weapon', 'back', 'trinket'], rarity: 'rare' },
  },
  hold_broch: {
    level: 21, name: 'One Point', giver: 'morrit', after: ['nine_cows'], weight: 1.2,
    text: 'Who broke the Broken Broch? The Tolm! So it\'s a point for whoever\'s banner is on it at sunrise, and we\'re one behind!\n\nPut ours up, and stand next to it and be unreasonable.',
    calls: 'If they ask nicely, that\'s a trick! If they\'ve brought soup, take the soup!',
    wait: 'Unreasonable! If they ask nicely, that\'s a trick. If they\'ve brought soup, take the soup.',
    done: 'Level! Two hundred and thirteen all!\n\nI walked up there to gloat. It isn\'t broken. It was never finished. There\'s dressed stone round the back, and a trowel lying on it. I don\'t think I\'ll mention that.',
    goals: [defend('broch_banner', [['tolm_raider', 'tolm_slinger'], ['tolm_raider', 'tolm_raider'], ['tolm_raider', 'tolm_raider', 'tolm_slinger']], 21, 'The Broch held till daylight', 'broken_broch')], pay: { gear: ['shoulders', 'hands'] },
  },
};
