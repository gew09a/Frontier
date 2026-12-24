import { collect, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Forty-one people had just stepped out, and have never been dismissed. Levels 36 and 37. */
export const SERVICE: Readonly<Record<string, TaleDraft>> = {
  expected: {
    level: 36, name: 'Are You Expected?', giver: 'tray', weight: 1,
    text: 'Are you expected? No. Then I shall put you down now. "And one." There.\n\nDinner is at seven. Theirs, not ours. There\'s a chimney outside the walls, north. We let down a basket, every evening. Would you be so very good?',
    calls: 'Hand over hand! One counts to forty! One doesn\'t let it drop!',
    wait: 'One counts to forty. If one hears a plate, one may go on to fifty.',
    done: 'And the plates had been washed? They always are. One doesn\'t know by whom.\n\nWe aren\'t anybody, up here. There were forty-one who had just stepped out, for parsley. We have never been dismissed, you see. What is that, at the bottom? That isn\'t a plate.',
    goals: [use('the_stack', 1, 'The basket let down, and up', 'low_town')], pay: { gear: ['feet', 'back'] },
  },
  a_horse: {
    level: 36, name: 'It Has Five Legs', giver: 'tray', ender: 'wick', after: ['expected'], weight: 0.5,
    text: 'It\'s a drawing, on the back of a menu. I take that to be a horse. I\'ve counted the legs twice.\n\nTake it to Wick, by the well? He says he\'s never seen that horse in his life.',
    calls: 'I\'m not good with small persons! I never know when they\'ve finished!',
    wait: 'I have put the other plates away. It seemed best to go on.',
    done: 'You won\'t tell Mr. Tray? It\'s the boy. We do it on the glass, by the skylights. He had his dinner at six, with an egg. So he\'s allowed to get down!\n\nI told him it\'s four legs. He says that one\'s the tail.',
    goals: [see('Ask Wick whose horse it is')], pay: { gear: ['ring', 'neck'] },
  },
  labels: {
    level: 36, name: 'Sow in March', giver: 'mabyn', after: ['expected'], weight: 1.2,
    text: 'There\'s a garden, northwest, with nothing in it. But we keep the labels up. "Sorrel. Sow in March." You\'ve got to know what it is that\'s not coming up.\n\nRead me six? And see the wolves off the beds.',
    calls: 'If you can\'t read one, lick your thumb! No, on second thoughts, don\'t!',
    wait: 'If there\'s one that you can\'t read, lick your thumb. No, on second thoughts, don\'t.',
    done: '"Sorrel." "Beans, for the look of it." What\'s this? "Do not pick. For the sweet." That\'s old, that is. Look at that loop on the k.\n\nThat\'s a Backsoon. Let Tansy see it. And have something in your hand, she\'ll want to hold on to somebody.',
    goals: [use('bed_label', 6, 'Labels read', 'kitchen_garden'), kill('table_wolf', 6, 'Table wolves off the beds', 'kitchen_garden')], pay: { gear: ['hands', 'wrists', 'waist'] },
  },
  one_empty_peg: {
    level: 37, name: 'Have You Got Your Ticket?', giver: 'linnet', after: ['expected'], weight: 1.3,
    text: 'I\'ve had a gentleman in for his coat. And he\'d got his ticket! After nine hundred years! I said I was just looking for it.\n\nThere\'s more of them, outside the walls. Get the tickets off them?',
    calls: 'He says he\'ll wait! He\'s ever so good at it!',
    wait: 'I\'ve told him that it might be at the back. He says he\'ll wait. He\'s ever so good at it.',
    done: 'Seventy-one, that\'s a beaver. And that\'s number one. "One white shawl. The lady is at her sister\'s, and will not be long." That\'s the empty peg!\n\nThere was a white one in the box, with no ticket on. I\'ve just gone and hung it up.',
    goals: [collect('footman', 6, 'Cloakroom tickets', 'low_town', 0.55)], pay: { gear: ['back', 'head', 'shoulders'] },
  },
};
