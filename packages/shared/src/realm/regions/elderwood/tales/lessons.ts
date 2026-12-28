import { by, kill, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** One for each of the three, from whoever teaches it in Rootholm. Level 16. */
export const LESSONS: Readonly<Record<string, TaleDraft>> = {
  under_the_chin: {
    level: 16, name: 'Under the Chin', giver: 'marl', classId: 'warrior', after: ['to_rootholm'], weight: 1.4,
    text: 'There\'s bears by Moss Gate. They swing, and everybody hops away, and then they\'ve room for a proper swing.\n\nSo don\'t hop. Get your head under its chin and stop there. Six of them.',
    calls: 'If you can see its teeth you\'re in the wrong place! It\'s quite warm in there!',
    wait: 'In, not back. If you can see its teeth you\'re in the wrong parish. Place.',
    done: 'You\'ve got fur in your ear. That\'s how I know that you did it right.\n\nI was a great hopper at your age. Then I got hit standing still, twice, and both times I thought, oh, is that all it is.',
    goals: [kill('moss_bear', 6, 'Moss bears stood under', 'moss_gate')], pay: { gear: ['weapon', 'shoulders'], ilvl: 18 },
  },
  one_candle: {
    level: 16, name: 'The Second Candle', giver: 'quennel', classId: 'mage', after: ['to_rootholm'], weight: 1.4,
    text: 'I am allowed one flame in this town.\n\nThere are scraps of light that blow about by the Rent Table. When one is nearly out, cup your hands, and it will come and sit. Five, please, in this jar.',
    calls: 'Don\'t grab! I grabbed at mine! I\'ve the scar, it\'s shaped like a hand grabbing!',
    wait: 'Don\'t grab. I grabbed at mine, my first year. I\'ve the scar, it\'s shaped like a hand grabbing.',
    done: 'Look, they have all gone round to your side of it.\n\nSix years here, and I have never got more than two. No, I\'m not put out. Yes, I am. I\'ll write to the Reeve again about the second candle. I think I shall mention you.',
    goals: [useOn('Jam Jar', 'Cupping it', 'weak', 'small_change', 5, 'Sparks that came by themselves', 'rent_table')], pay: { gear: ['weapon', 'offhand'], ilvl: 18 },
  },
  what_no_sounds_like: {
    level: 16, name: 'What No Sounds Like', giver: 'ysmay', classId: 'ranger', after: ['to_rootholm'], weight: 1.4,
    text: 'You\'ve killed things because you could hit them. Fine. Now our way.\n\nThe Leaffall. The bear\'s bath, the stag\'s bed, the tall stones. Don\'t shoot. You ask, in your head, whoever lives there. And you wait.',
    calls: 'It\'s nearly always no. That\'s what I\'m sending you for.',
    wait: 'Lower. Your elbows are talking.',
    done: 'No. Yes. And no, and. Ah. There was one yes.\n\nThat\'s the old stag. He\'s very tired, and he says yes to everybody. Eleven rings I\'ve known him, and I always make out I haven\'t understood. Have this. It\'s cut from one he shed.',
    goals: [{ t: 'explore', area: 'greenfall', at: by('greenfall', 's', 95), r: 18, label: 'The bear\'s bath' }, { t: 'explore', area: 'greenfall', at: by('greenfall', 'w', 100), r: 18, label: 'The stag\'s bed' }, { t: 'explore', area: 'greenfall', at: by('greenfall', 'e', 70), r: 18, label: 'The tall stones' }], pay: { gear: ['weapon', 'offhand'], ilvl: 18 },
  },
};
