import { ask, defend, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The hall at Stanmoor: a song, nine cows, an ear, and how a boast gets made. Levels 20 and 21. */
export const HALL: Readonly<Record<string, TaleDraft>> = {
  whole_song: {
    level: 20, name: 'Sit! Are You Sitting?', giver: 'morrit', weight: 0.6,
    text: 'Sit! Are you sitting? This is how it was. Seventy-two years ago there was to be a wedding at Clatter Falls. My brother Hanno, the handsomest man who ever fell over a dog, and Talla Tolm of Galehold, who was all right. Two clans, one table, forty sheep! And in the night they\'re gone, the both of them, and the red bull with them that was her dowry, and there\'s been blood on the grass ever since. That\'s verse one. There\'s ninety-nine.\n\nBut don\'t take my word for it! Go round the yard, ask anybody how it ended. They\'ll all tell you the same.',
    wait: 'Hedda at the inn. Stig, what\'s left of him. And Perrock, if you\'d like to hurt your ribs.',
    done: 'Throat, loft, bear! And what did Perrock say? His MAM! He does it every year, with a straight face. He won the Lying Match with it the wet summer, and he\'s won it six times since, and he never so much as twitches. "She\'s got a bad knee." Oh, that\'s good. It\'s the knee that does it.\n\nThey didn\'t say quite the same, no. But it\'s the spirit of the thing.',
    goals: [
      ask('hedda', 'Ask Hedda how it ended', 'The Tolm cut his throat and put him in the falls, and they shut the girl up in a cheese loft till she died of it. Everybody knows that. It\'s verse four.'),
      ask('stig', 'Ask Stig how it ended', 'Bear. Both of them. And then the bull, and then the bear died of the bull, and I\'ve seen the bear! That\'s how I lost the ear.'),
      ask('perrock', 'Ask Perrock how it ended', 'They\'re all right. That\'s my mam and dad. They live at the top, they\'ve got weather. She\'s got a bad knee.'),
    ],
  },
  nine_cows: {
    level: 20, name: 'Nine Cows', giver: 'morrit', after: ['whole_song'],
    text: 'Nine cows! In the night, off the Home Grass, the nine finest cows between here and the sea! Well. They\'re cows. And the Tolm have got them up there behind the hurdles with their ears painted blue, as if I wouldn\'t know my own cows from the other end.\n\nBring me six. There\'s rules, so listen. You leave the calves. You don\'t hit a man who\'s sat down. And you shout our name, once at the least, so they know who to be furious with. Have you got a good loud voice? You\'ve got a coat on you like somebody with a good loud voice.',
    wait: '"VARRICK!" From down here. From the belt.',
    done: 'Six! And did you shout? And what did they shout? THAT? That\'s not bad. That\'s very good, that is, I\'ll have somebody write that down.\n\nThey\'ll fetch them back on Thursday, and we\'ll have them home by the Monday. There\'s a red one with a white foot who\'s been over that hill forty times. She goes by herself now. She does the gate with her nose.',
    goals: [use('stolen_cow', 6, 'Cows led home', 'home_grass'), kill(['tolm_raider', 'tolm_slinger'], 6, 'Tolm raiders knocked flat', 'home_grass')], pay: { gear: ['chest', 'legs'] },
  },
  half_ear: {
    level: 20, name: 'Three Ways to Lose an Ear', giver: 'stig', after: ['whole_song'],
    text: 'How did I lose it? A bear, that\'s how. No, it was at the ford, and there were nine of them, and the biggest had an axe. No! I tell a lie. It was a woman from Galehold, and she had every right.\n\nThing is, there\'s money on it now. I\'ve said I can prove it. I was up at the Broken Broch that night, that much I\'d swear to in front of my mother, and I came down without it. So it\'ll still be there. Go and feel about in the nooks. It\'s so big. It\'ll have gone a bit leathery.',
    wait: 'If you find somebody else\'s, bring that. I\'m not proud.',
    done: 'A pie dish. A dog\'s collar. And, oh. That\'s a candle end. That\'s a ring.\n\nAll right. It was the dog. I\'d got down on one knee, see, with the ring in my teeth, for a surprise, and there was a dog I hadn\'t been told about. She laughed so hard that she had to go home and lie down.\n\nDon\'t tell them! I\'ve worked it up to a very good bear.',
    goals: [use('broch_nook', 5, 'Nooks felt about in', 'broken_broch')], pay: { gear: ['head', 'ring'] },
  },
  said_on_a_table: {
    level: 21, name: 'Said on a Table', giver: 'hedda', after: ['whole_song'], hard: true, weight: 1.6,
    text: 'There\'s a man in my cellar behind the barrels, and I\'d like him out. Last night he got up on that table there and told the whole room that he\'d walk up to the Home Grass and pull Old Argument\'s beard. That\'s a ram! He\'s been up there eleven years, and nobody\'s won one against him yet. But if you say it on a table in the Highmarch, it\'s owed.\n\nHe\'s got a wife, poor soul. And I can\'t sell beer over the noise he\'s making. So if somebody were to go up there and have the argument for him, and say nothing about it, I\'d see you right. It comes at you in a straight line. It\'s never seen the need for any other.',
    wait: 'He\'s asked for a blanket now. He\'s asked if there\'s a back way to Dawnhold.',
    done: 'Is that the beard? The whole of the beard. Give it here, I\'ll go down and put it in his hand.\n\nThere. He\'s up. He\'s on the table. Listen to him! He\'s got thunder in it! And now he\'s saying that there were two of them.\n\nWell, there you are, that\'s how they\'re made. I\'d have thought he might look at you, though. Just the once, over the mug.',
    goals: [kill('old_argument', 1, 'Old Argument won', 'home_grass')], pay: { gear: ['weapon', 'back', 'trinket'], rarity: 'rare' },
  },
  hold_broch: {
    level: 21, name: 'One Point', giver: 'morrit', after: ['nine_cows'], weight: 1.2,
    text: 'Who broke the Broken Broch? The Tolm! And if you ask a Tolm, he\'ll look you in the eye and tell you that it was us. So it\'s worth a point, whoever\'s got his banner on it when the sun comes up, and we\'re one behind. ONE! I\'ve not slept. I\'ve been biting the bed.\n\nHere\'s ours. You put it up, and then you stand next to it and be unreasonable until it\'s light. They\'ll come up in twos and threes, they always do. I\'ve told Ulla Tolm about that. I\'ve shouted it to her through a hedge.',
    wait: 'Unreasonable! If they ask nicely, that\'s a trick. If they\'ve brought soup, take the soup.',
    done: 'Level! Two hundred and thirteen all! I\'m going to have it embroidered.\n\nI walked up there myself this morning, to gloat. And do you know, it isn\'t broken. It was never finished. There\'s a great stack of dressed stone round the back with moss on, and a trowel lying on it, as if they\'d just gone in for their dinner. I went round it twice.\n\nI don\'t think I\'ll mention that.',
    goals: [defend('broch_banner', [['tolm_raider', 'tolm_slinger'], ['tolm_raider', 'tolm_raider'], ['tolm_raider', 'tolm_raider', 'tolm_slinger']], 21, 'The Broch held till daylight', 'broken_broch')], pay: { gear: ['shoulders', 'hands'] },
  },
};
