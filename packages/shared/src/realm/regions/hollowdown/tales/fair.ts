import { kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The midsummer fair by Oxcombe, which nobody has told that it is over. Levels 11 to 12. */
export const FAIR: Readonly<Record<string, TaleDraft>> = {
  second_prize: {
    level: 12, name: 'Second Prize', giver: 'coram', after: ['who_sent_you'], minLevel: 11,
    text: 'The Host came on the third day of the fair and counted us, and we all went home. Nobody let the animals out.\n\nThey had all won something. Lift the latches, would you? And mind yourself. They know what they\'re worth.',
    calls: 'East, up the hill! You\'ll hear a cockerel! He does it at all hours!',
    wait: 'East, up the hill. You\'ll hear a cockerel. He does it at all hours.',
    done: 'And did they go home? No. Well. I wouldn\'t.\n\nMy Bluebell came second to that sow. Four years running. I have never said a word about it.',
    goals: [use('show_pen', 5, 'Pens opened', 'prize_field'), kill(['prize_sow', 'prize_tup', 'prize_cockerel'], 6, 'Prize animals seen to', 'prize_field')], pay: { gear: ['waist', 'wrists'] },
  },
  best_in_show: {
    level: 12, name: 'Best in Show', giver: 'coram', after: ['second_prize'], minLevel: 11, weight: 1.6, hard: true,
    text: 'I\'ll say one word about it.\n\nLady Marigold. She had the cup, the ribbon, and her picture done. She\'s eaten the picture. Next she\'ll want the village.\n\nBluebell would like the cup.',
    calls: 'Don\'t let her see that you\'re impressed!',
    wait: 'By the ring. Don\'t let her see that you\'re impressed.',
    done: 'It says "Best in Show." It wants a bit of a rub.\n\nI\'ve put it in the byre, where Bluebell can see it. She looked at it for a good while, and then she looked at me.',
    goals: [kill('lady_marigold', 1, 'Lady Marigold beaten', 'prize_field')], pay: { gear: ['chest', 'legs', 'weapon'], rarity: 'rare' },
  },
};
