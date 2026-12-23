import { ask, by, explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The graves that move with the camp, and the woman on the front of them. Levels 25 to 28. */
export const ROPE: Readonly<Record<string, TaleDraft>> = {
  fell_off: {
    level: 25, name: 'Mind My Uncle', giver: 'sefa',
    text: 'One and pull. Hold that. No, by the rope. Ta.\n\nYou can\'t bury anybody here, it burns. You\'d come back in a year and your mother\'d be a brick. So we box them, a yard of ground each, and we bring them along. Two hundred and six. Two hundred and two. That\'s my trouble. Four of them came off at the Kettles. There was a hole that wasn\'t there on Tuesday, and the back wagon tipped, and I heard them go, bump, bump, and I couldn\'t stop, you can\'t stop this once it\'s rolling.\n\nWould you fetch them? They\'re heavy. Bend your knees and say good morning. One\'s my uncle. He\'ll be the one with the chip out, he was always in a fight.',
    wait: 'Back along the road, where the ground\'s gone round. If they\'ve landed upside down, they\'ll be cross. Turn them over first.',
    done: 'There he is, the old devil. Look at the state of him. Put him next to Mrs. Arkle, she won\'t stand any nonsense.\n\nFour. That\'s all of us. You know you\'re the first who\'s lifted one of these but me since, well, since it was meant to be my last day.',
    goals: [use('grave_box', 4, 'Graves lifted back', 'kettles')], pay: { gear: ['hands', 'waist'] },
  },
  pepper: {
    level: 26, name: 'What\'s So Funny', giver: 'sefa', after: ['fell_off'],
    text: 'Hear them? Hoo hoo hoo. Forty paces back, all day long. If I go slow, they go slow. If I turn round they sit down and look at the sky.\n\nThey\'re waiting for one to come off, that\'s all. Two hundred dinners, in boxes. I\'d laugh.\n\nHere\'s pepper. When you\'ve put one down, you do its nose, a good pinch, for the others to find. They come and have a sniff, and it puts them right off the idea. Seven. My gran did it. She used to do my grandad\'s hat as well, but that was something else.',
    wait: 'Stand upwind. I should have said that first. Are your eyes all right?',
    done: 'Ha! Listen to that. That\'s not laughing, that\'s sneezing!\n\nI\'ve gone half a day with nothing behind me but the wheels. It\'s a funny thing, I\'d got so used to it. I told a joke this morning, to Mrs. Arkle, and there was nobody at all to get it.',
    goals: [useOn('Pinch of Pepper', 'Peppering its nose', 'dead', ['laugher', 'laugher_dam'], 7, 'Laughers peppered', 'laughing_road')], pay: { gear: ['head', 'chest'] },
  },
  merry: {
    level: 27, name: 'Has Heard This One', giver: 'grisel', after: ['pepper'], hard: true, weight: 1.6,
    text: 'There\'s an old one. She doesn\'t laugh. The others do it, and then they look round at her, to see.\n\nShe came up in the night, right in among the wagons, and she went along the boxes. She put her nose to each. And she stopped at the small ones. I do those with a bit of blue on.\n\nI hit her with a mallet. She looked at me as if I\'d told her something she already knew. Then she went off and sat where I could see her.\n\nShe\'ll be on the road. She jumps, and there\'s a noise she makes that goes through your fillings. Please. I\'ve counted the blue ones four times today.',
    wait: 'Grey, and as big as a cow. The others go quiet when she gets up.',
    done: 'She\'s dead, and they\'ve gone. All of them. They went off north in a line, and not one of them made a sound.\n\nI\'ve done a lid for her. I know. I had the wood. I don\'t put them in for being good, I\'d have nothing to do all day.\n\nI\'ve put it at the back. By itself. Sefa says she can feel the difference. She says that it\'s about a dog and a half.',
    goals: [kill('merry', 1, 'Mother Merry slain', 'laughing_road')], pay: { gear: ['weapon', 'shoulders'], rarity: 'rare' },
  },
  yard_of_ground: {
    level: 27, name: 'A Yard of the Right Ground', giver: 'grisel', after: ['fell_off'],
    text: 'It isn\'t just any earth in there. That\'s what people think. It\'s a yard of where you were happiest. The family fetches it. I line the box.\n\nThis one\'s new. Old Halvard. There\'s no family, and he never said. He was a drover, he hardly said anything. But he used to stop. I\'ve travelled with him for thirty years, and there\'s three places he always stopped, and stood there, and then caught us up.\n\nThe rim of the biggest Kettle. The salt that looks like a bishop, down at the Licks. And the bank by the Smith\'s lake. Would you go and stand in each? You\'ll know. I don\'t know how you\'ll know. Bring a handful.',
    wait: 'Don\'t hurry it. He never did. Look at whatever\'s in front of you.',
    done: 'And at the lake? There was a woman, up to her knees, with a hammer? And she had her back to you.\n\nThirty years. He\'d say, "I\'ll catch you up." He never said a word to her, I\'d have known. She\'d have been a girl.\n\nIt\'s the lake, then. Thank you. I\'ll pack it tight. I might just walk over there, some time, and get a hinge made.',
    goals: [explore('kettles', 'The rim of the biggest Kettle', { r: 26 }), explore('salt_licks', 'The salt bishop', { r: 26 }), explore('cold_forge', 'The bank by the forge', { at: by('cold_forge', { want: ['shore', 'flat'], within: 90 }), r: 30 })], pay: { gear: ['trinket', 'ring'] },
  },
  next_year: {
    level: 26, name: 'Next Year', giver: 'sefa', ender: 'halda', after: ['fell_off'], weight: 0.8,
    text: 'Every household takes the rope for a year. That\'s how it\'s done, it goes round. I took it off the Harrens, on the ninth of the hay month, eleven years ago. I\'d new boots.\n\nThen it\'s Tolle\'s. That\'s him, by the tent, holding his back. I\'ve asked him every year. He says "next year", and he means it, you\'d have to hit him. So ask him who\'s after him. If he won\'t, it goes on to the next. And if he doesn\'t know, there\'s a First of Three down at Drywell who\'s never been wrong about an order in her life.\n\nI\'m not cross. My arms are cross.',
    wait: 'He\'ll tell you about his back. Let him finish. It\'s quicker.',
    done: 'First, the rope. Yes. It\'s a queue like any other, only that it goes in a ring.\n\nSecond, after Sefa\'s comes Tolle\'s. After Tolle\'s comes, now, this is awkward. After Tolle\'s comes the household of the chief. Whoever\'s chief. It\'s so that he\'d have to pull it, once.\n\nThird, there\'s been one chief for nineteen years. So the rope gets as far as him and stops. Tolle knows that. He\'s not lazy. He looked ahead. If he takes it, there\'s nobody ever going to take it off him.',
    goals: [ask('tolle', 'Ask Tolle about the rope', 'It\'s my back. And it\'s the time of year. And, all right. Look. I\'d do my year. I\'d do it tomorrow, I\'d sing.\n\nBut who\'s after me? You go and ask that. Go on. You ask who I\'d be handing it to, and then you come and call me names.'), see('Ask Halda, First of Three')], pay: { gear: ['back', 'wrists'] },
  },
  take_the_rope: {
    level: 28, name: 'Three and Somebody Else\'s Turn', giver: 'tolle', ender: 'sefa', after: ['next_year', 'girth'], weight: 0.8,
    text: 'They say you put Girth down. The one who holds the stirrup. Then somebody might get that man off his horse, one of these days.\n\nI\'ve been thinking. I\'m not a thinker, it comes on when I sit. If I wait till I\'m certain there\'s somebody after me, I\'ll never do it. Nor would anyone. She didn\'t know, did she? She just thought I\'d be there.\n\nCould you go over and tell her? I\'d do it, only I\'ve got to get my boots on, and if I go over there first I\'ll start talking about my back.',
    wait: 'Tell her tomorrow. No! Tell her now. I\'ve got one boot on.',
    done: 'Tolle? That Tolle? With the back?\n\nHe\'s coming over. He\'s got his boots on. He\'s walked up to it. He\'s looking at it. Tolle, it\'s not a snake.\n\nOne and pull. Oh, look, he\'s doing it all with his arms. Two and pull. Somebody tell him it\'s from the legs. Three. Go on.\n\nI don\'t know what to do with my hands.',
    goals: [see('Tell Sefa')], pay: { gear: ['neck', 'trinket'] },
  },
};
