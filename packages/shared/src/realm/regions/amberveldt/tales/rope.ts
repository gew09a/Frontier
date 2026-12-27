import { ask, by, explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The graves that move with the camp, and the woman on the front of them. Levels 25 to 28. */
export const ROPE: Readonly<Record<string, TaleDraft>> = {
  fell_off: {
    page: 6, level: 26, name: 'Mind My Uncle', giver: 'sefa', after: ['place_stones'],
    text: 'You can\'t bury anybody here, it burns. So we box them, and bring them along. Four came off at the Kettles, bump, bump, and you can\'t stop this once it\'s rolling.\n\nWould you fetch them? One\'s my uncle. He\'ll have a chip out.',
    calls: 'Bend your knees, and say good morning!',
    wait: 'Back along the road, where the ground\'s gone round. If they\'ve landed upside down, they\'ll be cross. Turn them over first.',
    done: 'There he is, the old devil. Put him next to Mrs. Arkle, she won\'t stand any nonsense.\n\nYou\'re the first who\'s lifted one of these but me since it was meant to be my last day. Eleven years. It was only till somebody took the rope.',
    goals: [use('grave_box', 4, 'Graves lifted back', 'kettles')], pay: { gear: ['hands', 'waist'] },
  },
  pepper: {
    page: 7, level: 27, name: 'What\'s So Funny', giver: 'sefa', ender: 'linnea', after: ['fell_off'],
    text: 'Hear them? Hoo hoo hoo. Forty paces back, waiting for one to come off. Here\'s pepper. Put one down, and do its nose, for the others to find. Seven.\n\nThen show that bone of yours to the cow doctor, up on the clay.',
    calls: 'Stand upwind! I should have said that first!',
    wait: 'Stand upwind. I should have said that first. Are your eyes all right?',
    done: 'Give it here. That\'s a knuckle. Left fore, and it\'s warm. It\'s been sixty years, and it\'s warm!\n\nThat\'s off one of mine. Who\'s been scratching squares in my patient? You smell of pepper. Don\'t touch your eyes. No, too late, they all do.',
    goals: [useOn('Pinch of Pepper', 'Peppering its nose', 'dead', ['laugher', 'laugher_dam'], 7, 'Laughers peppered', 'laughing_road')], pay: { gear: ['head', 'chest'] },
  },
  merry: {
    level: 27, name: 'Has Heard This One', giver: 'grisel', after: ['fell_off'], hard: true, weight: 1.6,
    text: 'There\'s an old one who doesn\'t laugh. The others do it, and look round at her. She was among the wagons last night, with her nose to the boxes.\n\nShe stopped at the small ones. I do those with a bit of blue. Please.',
    calls: 'Grey, and as big as a cow! The others go quiet when she gets up!',
    wait: 'Grey, and as big as a cow. The others go quiet when she gets up.',
    done: 'She\'s dead, and they\'ve gone. All of them, north, in a line, and not a sound.\n\nI\'ve done a lid for her. I had the wood. I don\'t put them in for being good, I\'d have nothing to do all day.',
    goals: [kill('merry', 1, 'Mother Merry slain', 'laughing_road')], pay: { gear: ['weapon', 'shoulders'], rarity: 'rare' },
  },
  yard_of_ground: {
    level: 30, name: 'A Yard of the Right Ground', giver: 'grisel', after: ['fell_off', 'token'],
    text: 'It\'s not just any earth that goes in. It\'s a yard of where you were happiest. Old Halvard never said. But there\'s three places he always stopped, and stood, and then caught us up.\n\nWould you stand in each, and bring a handful?',
    calls: 'Don\'t hurry it! He never did!',
    wait: 'Don\'t hurry it. He never did. Look at whatever\'s in front of you.',
    done: 'At the lake? There was a woman, up to her knees, with a hammer? And she\'d her back to you.\n\nThirty years. He\'d say, "I\'ll catch you up." It\'s the lake, then. I might walk over there, some time, and get a hinge made.',
    goals: [explore('kettles', 'The rim of the biggest Kettle', { r: 26 }), explore('salt_licks', 'The salt bishop', { r: 26 }), explore('cold_forge', 'The bank by the forge', { at: by('cold_forge', { want: ['shore', 'flat'], within: 90 }), r: 30 })], pay: { gear: ['trinket', 'ring'] },
  },
  next_year: {
    level: 30, name: 'Next Year', giver: 'sefa', ender: 'halda', after: ['fell_off', 'token'], weight: 0.8,
    text: 'Every household takes the rope for a year. I took it off the Harrens, eleven years ago.\n\nThen it\'s Tolle\'s. He says "next year". Ask him who\'s after him. If he doesn\'t know, there\'s Halda, at Drywell. I\'m not cross. My arms are cross.',
    calls: 'He\'ll tell you about his back! Let him finish! It\'s quicker!',
    wait: 'He\'ll tell you about his back. Let him finish. It\'s quicker.',
    done: 'First, it\'s a queue like any other, only that it goes in a ring. Second, after Tolle comes the chief\'s household, whoever\'s chief.\n\nThird, there\'s been one chief for nineteen years. So Tolle\'s not lazy. There\'s nobody ever going to take it off him.',
    goals: [ask('tolle', 'Ask Tolle about the rope', 'It\'s my back. And it\'s the time of year. And, all right. I\'d do my year. I\'d sing.\n\nBut who\'s after me? You go and ask that. And then you come and call me names.'), see('Ask Halda, First of Three')], pay: { gear: ['back', 'wrists'] },
  },
  take_the_rope: {
    level: 30, name: 'Three and Somebody Else\'s Turn', giver: 'tolle', ender: 'sefa', after: ['next_year', 'girth'], weight: 0.8,
    text: 'They say you put Girth down. Then somebody might get that man off his horse yet.\n\nIf I wait till I\'m certain there\'s somebody after me, I\'ll never do it. Could you tell Sefa? If I go over there, I\'ll start on my back.',
    calls: 'Tell her tomorrow! No! Tell her now! I\'ve got one boot on!',
    wait: 'Tell her tomorrow. No! Tell her now. I\'ve got one boot on.',
    done: 'Tolle? That Tolle? With the back?\n\nHe\'s got his boots on. He\'s looking at it. Tolle, it\'s not a snake. One and pull. Oh, look, he\'s doing it all with his arms. Three. Go on.\n\nI don\'t know what to do with my hands.',
    goals: [see('Tell Sefa')], pay: { gear: ['neck', 'trinket'] },
  },
};
