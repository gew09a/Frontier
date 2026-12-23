import { by, kill, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** One for each of the three, from whoever teaches it in Rootholm. Level 16. */
export const LESSONS: Readonly<Record<string, TaleDraft>> = {
  under_the_chin: {
    level: 16, name: 'Under the Chin', giver: 'marl', classId: 'warrior', after: ['to_rootholm'], weight: 1.2,
    text: 'You see that oak? Lightning\'s had it, carts have had it, my brother-in-law\'s had it. And what did it do about it? Nothing. That\'s the hardest thing there is to learn. Nothing.\n\nThere\'s bears in the Deep Fern with grass on their backs. They swing, and everybody hops away, and then they\'ve room for a proper swing, with the whole spoon behind it. Shoulder. So don\'t hop. Go in, get your head under its chin and stop there. Six of them. It\'s quite warm in there. You\'ll think of it in winter.',
    wait: 'In, not back. If you can see its teeth you\'re in the wrong parish. Place.',
    done: 'You\'ve got fur in your ear. That\'s how I know that you did it right.\n\nI was a great hopper at your age. I hopped away from everything. Then I got hit standing still, twice, and both times I thought, oh, is that all it is.\n\nTake this. It was leaning on the tree. It hums a bit before rain.',
    goals: [kill('moss_bear', 6, 'Moss bears stood under', 'deep_fern')], pay: { gear: ['weapon', 'shoulders'], ilvl: 18 },
  },
  one_candle: {
    level: 16, name: 'The Second Candle', giver: 'quennel', classId: 'mage', after: ['to_rootholm'], weight: 1.2,
    text: 'I am allowed one flame in this town, and it must have a saucer under it. So I have made a study of doing very little. You would be surprised how much one can do with very little, at the right moment.\n\nThere are scraps of light that blow about by the Rent Table. People swat them. But when one is nearly out it leans, and if you cup your hands just then, and don\'t want anything, it will come and sit. Five, please, in this jar. It can\'t be done in a hurry. I should like you to notice how you know that you are in one.',
    wait: 'Don\'t grab. I grabbed at mine, my first year. I\'ve the scar, it\'s shaped like a hand grabbing.',
    done: 'They\'ve stopped bumping on the glass. Look, they have all gone round to your side of it.\n\nSix years here, and I have never got more than two. No, I\'m not put out. Yes, I am. I shall take the lid off tonight, by the window, they like a window. And I\'ll write to the Reeve again about the second candle. I think I shall mention you.',
    goals: [useOn('Jam Jar', 'Cupping it', 'weak', 'small_change', 5, 'Sparks that came by themselves', 'rent_table')], pay: { gear: ['weapon', 'offhand'], ilvl: 18 },
  },
  what_no_sounds_like: {
    level: 16, name: 'What No Sounds Like', giver: 'ysmay', classId: 'ranger', after: ['to_rootholm'], weight: 1.2,
    text: 'Shh. Good. You\'ve killed things all your life because you could hit them. Fine. Now our way.\n\nDeep Fern. Three places. The bear\'s bath, the stag\'s bed, the tall stones. Go in so that nothing hears. Stand there. Don\'t shoot. You ask, in your head, whoever lives there, and you wait until you know.\n\nIt\'s no. It\'s nearly always no. That\'s what I\'m sending you for. I want you to know what no sounds like, so you\'ll never be able to say you didn\'t hear it.',
    wait: 'Lower. Your elbows are talking.',
    done: 'No. Yes. And no, and. Ah. There was one yes.\n\nThat\'s the old stag. He does that. He\'s very tired and he asks everybody. Eleven rings I\'ve known him, and I always make out I haven\'t understood.\n\nWhat did you do? You just stood there with him. Yes. That\'s what I do. Have this. It\'s cut from one he shed.',
    goals: [{ t: 'explore', area: 'deep_fern', at: by('deep_fern', 's', 95), r: 18, label: 'The bear\'s bath' }, { t: 'explore', area: 'deep_fern', at: by('deep_fern', 'w', 100), r: 18, label: 'The stag\'s bed' }, { t: 'explore', area: 'deep_fern', at: by('deep_fern', 'e', 70), r: 18, label: 'The tall stones' }], pay: { gear: ['weapon', 'offhand'], ilvl: 18 },
  },
};
