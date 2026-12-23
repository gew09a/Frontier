import { collect, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Ogan, who was chief for a year, nineteen years ago. Levels 27 to 29. */
export const SADDLE: Readonly<Record<string, TaleDraft>> = {
  staying: {
    level: 27, name: 'Described as Staying', giver: 'hadric',
    text: 'Good day. Don\'t get up. You weren\'t sitting, I beg your pardon, I say it out of habit.\n\nThe chief changes at midsummer. The old one gets down, the new one gets up. I was to have it after Ogan. I came with my saddle, and he said, would I mind waiting while he finished something. That was eighteen years ago. I haven\'t minded. I\'ve made a point of it.\n\nWhat I do mind is the cattle. Nine families have been told their herds are staying with him, as guests. A guest can leave. Open five of the pens, would you, and we\'ll see how they feel about it.',
    wait: 'The gates are tied, not locked. He says locks would be an insult.',
    done: 'They\'re going by now. Listen to that. That\'s the Harren herd, with the crooked horns.\n\nHe sent someone out to me, you know, just after. He asked if I\'d seen who did it. I said I\'d been looking at my saddle.\n\nIt\'s the first lie I\'ve told him. I feel quite dizzy.',
    goals: [use('herd_gate', 5, 'Pens opened', 'red_fence'), kill(['saddle_guard', 'saddle_archer'], 6, 'Saddle guards slain', 'red_fence')], pay: { gear: ['chest', 'wrists'] },
  },
  other_knots: {
    level: 27, name: 'Other People\'s Knots', giver: 'hadric', after: ['staying'],
    text: 'I\'d like to be fair. One ought to be. He says that the horses were given to him.\n\nA halter\'s tied by whoever raised the horse. The Harrens do a flat one. The Tessar plait in a hair of their own. If they were given, there\'d be a second knot on top, his, that\'s how you take a gift. If there\'s only the one knot, then nobody gave him anything.\n\nHis men will have halters on the belt. Six of those, please. I don\'t want to have waited eighteen years for the wrong reason.',
    wait: 'On the belt. They\'re proud of them. They count them at night, I can hear it.',
    done: 'One knot. One knot. One. That\'s a red hair, that\'s from Windrest, her name was Sunna. One.\n\nThis has two.\n\nThat\'s my knot. And that\'s his. I\'d forgotten. I gave him a horse, the first summer, while I was waiting. A little dun. I thought it would be a kindness, if he was going to be long.',
    goals: [collect(['saddle_guard', 'saddle_archer', 'saddle_captain'], 6, 'Halters', 'red_fence', 0.55)], pay: { gear: ['ring', 'head'] },
  },
  girth: {
    level: 28, name: 'Holds the Stirrup', giver: 'hadric', after: ['other_knots'], hard: true, weight: 1.7,
    text: 'Someone has to hold the stirrup, for a chief to get down. It\'s an office. It\'s Dunmar Girth\'s. He\'s never once been asked to do it, so he found himself other things to do.\n\nHe\'s the one who takes the herds. He rides them out on the Thorn Ride till they drop, and then he comes past me, and he always slows down. He says, "Not long now." Every day. He thinks that it\'s witty.\n\nI used to train with a sword. I\'m fifty-six. I had thought about it. But if I got up from here I\'d have left the queue, you see, and that would be the end of the matter.',
    wait: 'South of here. He throws a net, and then he comes straight through. I\'ve watched him practise it.',
    done: 'What did you say to him?\n\n"Not long now." You did? You said that?\n\nI shouldn\'t laugh. I\'m not going to. I\'m going to oil the saddle. Oh dear. Oh dear me.',
    goals: [kill('girth', 1, 'Dunmar Girth slain', 'thorn_ride')], pay: { gear: ['weapon', 'offhand', 'waist'], rarity: 'rare' },
  },
  inside_rings: {
    level: 29, name: 'In Order of Arrival', giver: 'hadric', after: ['girth'], hard: true, group: 3, weight: 1.8,
    text: 'I\'m not the first who waited. There were some before me who went inside to do it. He asked them in. That\'s seventeen, and me, that\'s the eighteen.\n\nI could hear them singing, the first few winters.\n\nYou\'ll be stopped by a man with a book. He\'ll give you a number. I\'d be obliged if you didn\'t go in the order he tells you. I know how that sounds, coming from me. And there are two dogs who take turns. They\'re the only ones in there who do.\n\nTake two friends. If any of them know me, say Hadric\'s still outside. Say it\'s not so bad.',
    wait: 'Keep to the left going in. He\'s vain about the right-hand side.',
    done: 'They sat down when you\'d beaten them? In a row?\n\nThey would. They were good men. Every one of us was chosen because he wouldn\'t make a fuss.\n\nI\'ve thought about that a good deal lately. I\'ve thought, who was doing the choosing?',
    goals: [kill('gate_book', 1, 'The Gate Book shut', 'red_fence', { inside: 'red_kraal' }), kill('eighteen', 3, 'Of the Eighteen, relieved', 'red_fence', { inside: 'red_kraal' })], pay: { gear: ['chest', 'legs', 'shoulders'], rarity: 'rare' },
  },
  get_down: {
    level: 29, name: 'Get Down', giver: 'hadric', after: ['inside_rings'], hard: true, group: 3, weight: 2.2,
    text: 'He was the best of us. You\'ll hear he was always like that, and he wasn\'t. It was the bad year, there was fever, and a fire that jumped, and at midsummer he said, let me see them through to the autumn. We cheered.\n\nAnd in the autumn there was something else. There always is, isn\'t there? There\'s always something, and he was good at it.\n\nHe hasn\'t been off that horse since. I don\'t think that there\'s a place any more where one could say, here\'s Ogan and there\'s the horse. You\'ll have to find it. Then hold the stirrup for him. Somebody ought to.',
    wait: 'He\'ll ask if you can manage it without him. Say yes. Even if it isn\'t true.',
    done: 'He was that small?\n\nAnd he said, "Is it autumn?" What did you tell him?\n\nYes. Well, so it was, once.\n\nIt\'s my year, then. It starts now. I\'ll need, good heavens, I\'ll need to stand up. Would you give me your arm? And then would you go and find the man who\'s after me, and tell him the day. The exact day. I want it known.',
    goals: [kill('ogan', 1, 'Ogan helped down', 'red_fence', { inside: 'red_kraal' })], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
};
