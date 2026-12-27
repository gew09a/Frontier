import { find, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What the Host takes for glue has a name, and so has the man who sends for it. Levels 38 to 40. */
export const NAMES: Readonly<Record<string, TaleDraft>> = {
  other_way_about: {
    level: 38, name: 'The Other Way About', giver: 'grace', ender: 'tib', after: ['expected'], minLevel: 36, weight: 0.5,
    text: 'We\'re so very quiet about our dead, up here. We say "downstairs". At Bonechapel, a long way east, they talk about the dead all day long. They do the voices!\n\nTake them my regards. Does it help?',
    calls: 'If they ask how tall you are, it\'s kindly meant!',
    wait: 'I\'ve started doing a voice for the Archdeacon. Only when I\'m by myself.',
    done: 'Oh, come in, I\'m being three people, there\'s hardly room. There\'s somebody died who hadn\'t anybody, so one of us has them for a year. This one hums.\n\nDoes it help? Well, dear. It helps them. You\'re a five foot nine, aren\'t you?',
    goals: [see('Give Barnabas\'s regards to Old Tib')], pay: { gear: ['back', 'ring'] },
  },
  both_names: {
    level: 39, name: 'Say Both Names', giver: 'tib', after: ['other_way_about'], minLevel: 37, weight: 1.4,
    text: 'There\'s the Rows, north of the chapel. There\'s two names on a stone, who it is, and who\'s being them. And thieves come and dig. For glue!\n\nSet up six, and say both names. Out loud.',
    calls: 'There\'s a "Penhallow-Smythe" in row three! Have a run at that one!',
    wait: 'There\'s a "Lettice Penhallow-Smythe" in the third row. I\'d have a run at that one.',
    done: 'I heard you, all the way in here. You did "Barney Oakes" as if he owed you money. He\'d have liked that.\n\nSome were empty, weren\'t they? You could hear it. I don\'t mind that they\'re dead. It\'s the glue. I keep looking at chairs.',
    goals: [use('lifted_stone', 6, 'Stones set up, and said', 'the_rows'), kill(['bone_buyer', 'bone_slinger'], 6, 'Glue people seen off', 'the_rows')], pay: { gear: ['hands', 'chest', 'trinket'] },
  },
  holds_chairs: {
    level: 39, name: 'It Holds Chairs Together', giver: 'tib', after: ['both_names'], minLevel: 37, weight: 1.6, hard: true,
    text: 'The one in charge is Rendle. He took his hat off. "It\'s only that they\'re not using them, mother." And I gave him tea!\n\nHe\'s out in the Rows with his pots, reading off a list. I\'d like that list.',
    calls: 'He throws the glue! Keep hopping! And he takes two sugars!',
    wait: 'He takes two sugars. I can\'t get it out of my head.',
    done: 'He\'d got one of my spoons. And it\'s an order. "To the Purser, Twentieth Company." So somebody wanted them. It only says "E.P."\n\nJosse, love, haven\'t you got an E.P.? You\'ve gone ever such a colour.',
    goals: [kill('rendle', 1, 'Rendle put out of business', 'the_rows')], pay: { gear: ['weapon', 'waist', 'legs'], rarity: 'rare' },
  },
  signed_pell: {
    level: 40, name: 'I\'m Being Him', giver: 'josse', after: ['holds_chairs'], minLevel: 38, weight: 1.3,
    text: 'Edmund Pell, that\'s the one I\'m being. Purser. Told to save, so he started with his own dinner.\n\nThere\'s a bone wagon stuck, west of here. How\'s the invoice signed? There\'ll be other E.P.s.',
    calls: 'I cut a biscuit in half, and put half back! That\'s him, not me!',
    wait: 'I had a biscuit, and I cut it in half, and I put half back. That\'s him. It isn\'t me.',
    done: '"E. Pell, Purser." With the line under it. But he\'s in the third row. I put my arm down last night, and there\'s nobody there.\n\nHe\'ll have gone back to work. And he\'ll have noticed he\'d stopped needing his dinner. That\'s a saving!',
    goals: [find('wagon_1', 'Who signs for the bones')], pay: { gear: ['feet', 'offhand', 'neck'] },
  },
};
