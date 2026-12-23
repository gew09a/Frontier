import { defend, escort, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What was said at the Ring, what thirty-one people died of, and who came to the second wedding. Level 26. */
export const SO: Readonly<Record<string, TaleDraft>> = {
  say_it: {
    level: 26, name: 'It Is So', giver: 'uhl', ender: 'bodil', after: ['four_lines', 'bell', 'gorrin'], weight: 1.6, minLevel: 25,
    text: 'The umpire has sent me a letter. It is a good letter, there are no adjectives. She has called both of them to the Ring for tonight. She asks if I will come and say it.\n\nI do not go among them. When I go among them they run, and somebody falls over, and then it is in the song that I knocked him down. But it is not far. If you walk on the side where the people are, then they will look at you first.\n\nThere are some who would rather I did not get there. I have seen nine. Two of them are in a tree.',
    wait: 'I am walking slowly because of the bridge. It is not a strong bridge.',
    done: 'Perrock went first. I\'d put him up on the big stone. He said it like he always does, "That\'s my mam and dad, they\'re at the top, they\'ve got weather," and you never heard such a laugh. And he stood there and waited for them to finish, he\'s got lovely manners.\n\nAnd then your ogre got up at the back. And he said, "It is so."\n\nYou could hear the river. They all know that an ogre can\'t. And Perrock looked round at the whole lot of them, and he said, "I did say."',
    goals: [escort('uhl', 'ring', [['hothead', 'red_seer'], ['chorus_man', 'chorus_man', 'prompter'], ['hothead', 'hothead', 'red_seer']], 26, 'Uhl walked to the Ring', 'There are two hundred and six people here. Four of them are behind the goat\'s stone. I will say it now.')], pay: { gear: ['chest', 'offhand'] },
  },
  died_of: {
    level: 26, name: 'What Do I Tell Them', giver: 'morrit', ender: 'ulla', after: ['say_it'], weight: 0.9,
    text: 'He gave me a sugar pig. That morning. He got down on his hunkers, in his good coat, and he said, "Be good, Mo." I was four.\n\nAnd I\'ve BEEN good! I\'ve been good at it for seventy-two years! I\'ve burnt barns for him! And he\'d gone for a walk!\n\nThere\'s an old woman up in Galehold who\'ll be sitting there with the same thing stuck in her. We held the train, the two of us, she had the left side. I\'ve not spoken to her since except through a hedge. You go up and ask her for me. I\'ve got eighteen of those thirty-one. I\'ve got to go round to eighteen doors. What do I tell them he died of?',
    wait: 'Don\'t shout it. I\'d have shouted it.',
    done: 'What did they die of.\n\nTell her I don\'t know. Tell her that I\'ve got thirteen, and I said the same thing to every one of the mothers, I said that it was for Talla. And I believed it. You do, if you say it standing up.\n\nTell her I\'ll come down. I\'ll come to the Ring, and the two of us can stand in front of that stone and read it out, hers and mine, and nobody\'s to sing. Nobody\'s to so much as hum.\n\nTell her I\'ve still got the left-hand ribbon.',
    goals: [see('Ask Ulla Tolm for Morrit')], pay: { goods: { potion: 3, might: 1 } },
  },
  wedding: {
    level: 26, name: 'Thirty-Eight People and Two Dogs', giver: 'esk', ender: 'perrock', after: ['died_of', 'better_word'], hard: true, group: 2, weight: 2.4,
    text: 'He walked up here himself! Through the front gate. He\'d got a whole one ready, you could see it on his face, and he opened his mouth, and what came out was "Will you". And I said that\'s not an insult, finish the sentence! And he couldn\'t. The great wet LOAF.\n\nSo it\'s at the Falls. The same table. Both grandmothers, and everybody\'s to sit facing the stairs this time.\n\nOnly the song\'s heard about it. The dead have. Two clans at that table, they think it\'s verse one, and they\'re coming to do their parts, all ninety-nine of them. So will you stand at the end, and tell them that it\'s not that sort of a wedding?',
    wait: 'I\'ve told Brannick to wear the hat. I can\'t believe I said that.',
    done: 'It was lovely. They did the short one, the four lines. Lisbet sang it. Nobody knew when to clap. And when she\'d finished, there was thunder, right up at the top, out of a clear sky, two claps and then a little one after. And they all got under the table!\n\nI said, that\'s just Dad. He never could whistle.\n\nThere\'s steps, he says, your ogre. Behind the water. Fifty-five years. I can\'t go tonight, I\'ve said I\'d help with the washing-up. But I\'ve put the salt by the door.',
    goals: [defend('wedding_table', [['sung_dead', 'sung_dead', 'sung_archer'], ['sung_hero', 'sung_dead'], ['sung_dead', 'sung_archer', 'sung_dead', 'sung_archer'], ['sung_hero', 'sung_hero']], 26, 'The table kept till the last dance', 'clatter_falls')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 27 },
  },
};
