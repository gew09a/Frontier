import { collect, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Ogan, who was chief for a year, nineteen years ago. Levels 27 to 29. */
export const SADDLE: Readonly<Record<string, TaleDraft>> = {
  staying: {
    level: 29, name: 'Described as Staying', giver: 'hadric', after: ['birthday'],
    text: 'Good day. Don\'t get up. The chief changes at midsummer. I came with my saddle, and Ogan asked would I mind waiting. Eighteen years ago. I haven\'t minded.\n\nWhat I do mind is the cattle, "staying" with him. Would you open five pens?',
    calls: 'They\'re tied, not locked! He says that locks would be an insult!',
    wait: 'The gates are tied, not locked. He says locks would be an insult.',
    done: 'They\'re going by now. That\'s the Harren herd, with the crooked horns.\n\nHe sent to ask if I\'d seen who did it. I said I\'d been looking at my saddle. It\'s the first lie I\'ve told him. I feel quite dizzy.',
    goals: [use('herd_gate', 5, 'Pens opened', 'red_fence'), kill(['saddle_guard', 'saddle_archer'], 6, 'Saddle guards slain', 'red_fence')], pay: { gear: ['chest', 'wrists'] },
  },
  other_knots: {
    level: 29, name: 'Other People\'s Knots', giver: 'hadric', after: ['staying'],
    text: 'I\'d like to be fair. He says that the horses were given to him. If they were, there\'s a second knot on the halter, his. If there\'s only one, then nobody gave him anything.\n\nSix halters, please. His men have them on the belt.',
    calls: 'On the belt! They count them at night, I can hear it!',
    wait: 'On the belt. They\'re proud of them. They count them at night, I can hear it.',
    done: 'One knot. One. One. That\'s a red hair, that\'s from Windrest. One.\n\nThis has two. That\'s my knot, and that\'s his. I\'d forgotten. I gave him a horse, the first summer. I thought it would be a kindness, if he was going to be long.',
    goals: [collect(['saddle_guard', 'saddle_archer', 'saddle_captain'], 6, 'Halters', 'red_fence', 0.55)], pay: { gear: ['ring', 'head'] },
  },
  girth: {
    level: 30, name: 'Holds the Stirrup', giver: 'hadric', after: ['other_knots'], hard: true, weight: 1.7,
    text: 'Somebody has to hold the stirrup, for a chief to get down. That\'s Dunmar Girth\'s office. He\'s never been asked, so he takes herds, and rides them till they drop.\n\nHe comes past me every day. "Not long now," he says. I\'d be obliged.',
    calls: 'He throws a net, and then he comes straight through! I\'ve watched him practise!',
    wait: 'South of here. He throws a net, and then he comes straight through. I\'ve watched him practise it.',
    done: 'What did you say to him? "Not long now." You did? You said that?\n\nI shouldn\'t laugh. I\'m not going to. I\'m going to oil the saddle. Oh dear. Oh dear me.',
    goals: [kill('girth', 1, 'Dunmar Girth slain', 'thorn_ride')], pay: { gear: ['weapon', 'offhand', 'waist'], rarity: 'rare' },
  },
  inside_rings: {
    level: 29, name: 'In Order of Arrival', giver: 'hadric', after: ['girth'], hard: true, group: 3, weight: 1.8,
    text: 'I\'m not the first who waited. Seventeen went in before me to do it. He asked them in. I could hear them singing, the first few winters.\n\nThere\'s a man with a book. Don\'t go in the order he tells you. Take two friends.',
    calls: 'Keep to the left, going in! He\'s vain about the right-hand side!',
    wait: 'Keep to the left going in. He\'s vain about the right-hand side.',
    done: 'They sat down when you\'d beaten them? In a row? They would. They were good men.\n\nEvery one of us was chosen because he wouldn\'t make a fuss. I\'ve thought about that a good deal lately. I\'ve thought, who was doing the choosing?',
    goals: [kill('gate_book', 1, 'The Gate Book shut', 'red_fence', { inside: 'red_kraal' }), kill('eighteen', 3, 'Of the Eighteen, relieved', 'red_fence', { inside: 'red_kraal' })], pay: { gear: ['chest', 'legs', 'shoulders'], rarity: 'rare' },
  },
  get_down: {
    level: 29, name: 'Get Down', giver: 'hadric', after: ['inside_rings'], hard: true, group: 3, weight: 2.2,
    text: 'He was the best of us. It was the bad year, and he said, let me see them through to the autumn. We cheered. And in the autumn there was something else. There always is.\n\nSomebody ought to hold the stirrup for him.',
    calls: 'He\'ll ask if you can manage without him! Say yes! Even if it isn\'t true!',
    wait: 'He\'ll ask if you can manage it without him. Say yes. Even if it isn\'t true.',
    done: 'He was that small? And he said, "Is it autumn?"\n\nIt\'s my year, then. I\'ll need, good heavens, I\'ll need to stand up. Would you give me your arm? And then find the man who\'s after me, and tell him the day. The exact day.',
    goals: [kill('ogan', 1, 'Ogan helped down', 'red_fence', { inside: 'red_kraal' })], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
};
