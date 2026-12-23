import { find, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What the Host takes for glue has a name, and so has the man who sends for it. Levels 38 to 40. */
export const NAMES: Readonly<Record<string, TaleDraft>> = {
  other_way_about: {
    level: 38, name: 'The Other Way About', giver: 'grace', ender: 'tib', after: ['expected'], minLevel: 36, weight: 0.5,
    text: 'I say grace down the chimney. I\'ve done it since I was twenty. And I sometimes think that we\'ve got it wrong, up here. We\'re so very quiet about them. We say "downstairs". We say "at present".\n\nThere\'s a place at the far end of the road, a long way east, where they do it the other way about. Bonechapel. They talk about the dead all day long. They do the voices!\n\nI\'ve never been. I was told that it was in poor taste. I should so like to know if it helps. Would you take them my regards? You\'ll find that they\'re a little forward. If they ask how tall you are, it\'s kindly meant.',
    wait: 'I\'ve started doing a voice for the Archdeacon. Only when I\'m by myself.',
    done: 'From a Grace? From up at the kitchen end? Oh, come in, come in, I\'m being three people, there\'s hardly room.\n\nWhat we do is, you lend yourself. There\'s somebody who\'s died and hadn\'t anybody, so one of us has them for a year. You do their little ways. That\'s Hob, he\'s being Wat Cooper, that\'s not his own limp.\n\nI\'ve got three, and I don\'t know what any of them was called. This one hums.\n\nDoes it help? Well, dear. It helps them. You\'re a five foot nine, aren\'t you?',
    goals: [see('Give Barnabas\'s regards to Old Tib')], pay: { gear: ['back', 'ring'] },
  },
  both_names: {
    level: 39, name: 'Say Both Names', giver: 'tib', after: ['other_way_about'], minLevel: 37, weight: 1.4,
    text: 'You\'ll want something to do with your hands. People do, their first time.\n\nThat\'s the Rows, north of the chapel. There\'s a stone each, and there\'s two names on it: who it is, and who\'s being them. And there\'s a pack of thieves who come up from the road with sacks, and tip them over, and dig. It\'s for glue. They told me that themselves. I said, "What do you want glue for?" and he said, "Chairs."\n\nWould you set up six of them? And say it, out loud, both names. It doesn\'t matter how you say it. This one of mine hummed when I read out hers. And if you should meet with those people, don\'t you be nice.',
    wait: 'There\'s a "Lettice Penhallow-Smythe" in the third row. I\'d have a run at that one.',
    done: 'I heard you, all the way in here. You did "Barney Oakes" as if he owed you money. He\'d have liked that, he did.\n\nThere were some that were empty, weren\'t there? I thought so. You could hear it. You\'d say it, and it just went straight in.\n\nIt\'s a funny thing. I don\'t mind that they\'re dead, I never have. I think it\'s the glue. I keep looking at chairs.',
    goals: [use('lifted_stone', 6, 'Stones set up, and said', 'the_rows'), kill(['bone_buyer', 'bone_slinger'], 6, 'Glue people seen off', 'the_rows')], pay: { gear: ['hands', 'chest', 'trinket'] },
  },
  holds_chairs: {
    level: 39, name: 'It Holds Chairs Together', giver: 'tib', after: ['both_names'], minLevel: 37, weight: 1.6, hard: true,
    text: 'There\'s one who\'s in charge of it. Rendle. He\'s got a nice face! He came to the door, and he took his hat off. He said, "It\'s not disrespect, mother. It\'s only that they\'re not using them."\n\nAnd I gave him tea. I did. I\'d have given him tea if he\'d been on fire.\n\nHe\'s out in the Rows with his pots. He boils it up on the spot now, it saves carting. He throws it, and once you\'ve got it on you you\'re stuck there, so keep hopping. And he had a list, he was reading out of it. He was going down the rows as if it was a shop.\n\nI\'d like to have that list.',
    wait: 'He takes two sugars. I can\'t get it out of my head.',
    done: 'He\'d got a spoon in his pocket. That\'s one of mine.\n\nNow, let me see. "Rows one to four, sorted. Long, short, and sundries." And it\'s made out to somebody. "To the Purser, Twentieth Company. Your order of the ninth."\n\nSo he hadn\'t come of himself. Somebody\'d ordered them.\n\nDoes it say who? It only says "E.P." Josse, love, come here a minute. Haven\'t you got an E.P.? What\'s the matter? You\'ve gone ever such a colour.',
    goals: [kill('rendle', 1, 'Rendle put out of business', 'the_rows')], pay: { gear: ['weapon', 'waist', 'legs'], rarity: 'rare' },
  },
  signed_pell: {
    level: 40, name: 'I\'m Being Him', giver: 'josse', after: ['holds_chairs'], minLevel: 38, weight: 1.3,
    text: 'Edmund Pell. That\'s my one. I\'ve been him since the spring. He was purser to the Twentieth Company, and he died of being hungry. He\'d been told to save, so he started with his own dinner. They found him at the table with the books done. Somebody carried him all the way here in a blanket. That\'s six years ago.\n\nYou don\'t get many whom you\'d be glad to have for good. I\'d got quite fond of him! I count the spoons.\n\nThere\'s a bone wagon stuck in the drift, west of here. It\'ll have an invoice on it. Would you see how it\'s signed? There are other people called E.P. There\'ll be an Enoch. There\'ll be an Ernest.',
    wait: 'I had a biscuit, and I cut it in half, and I put half back. That\'s him. It isn\'t me.',
    done: '"E. Pell, Purser." With the line under it. He always did the line, with a ruler.\n\nBut he\'s in the third row. I\'ve sat with him. I looked last night, and the stone\'s all right, and I put my arm down. And there\'s nobody there.\n\nHe\'ll have got up, and gone back to work, because it was a Monday. And he\'ll have noticed that he\'d stopped needing his dinner. That\'s a saving!\n\nHe\'d have been so pleased. That\'s the awful thing. I can feel just how pleased he\'d have been.',
    goals: [find('wagon_1', 'Who signs for the bones')], pay: { gear: ['feet', 'offhand', 'neck'] },
  },
};
