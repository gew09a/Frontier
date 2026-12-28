import { kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The box nobody has signed for (hollowdown/tales/hatbox.ts), and what the whistle in it is for. */
export const HATBOX: Readonly<Record<string, TaleDraft>> = {
  hatbox: {
    level: 43, name: 'The Other Book', giver: 'gundel', ender: 'dorit', minLevel: 42,
    text: 'A Hale signed here once, going up. She went down the other side, so that line\'s still open.\n\nThere\'s another Hale in Highanvil. Go by the Iron Gate, and get the beasts off it.',
    calls: 'And sign when you come down! They never do!',
    wait: 'The Iron Gate, then Highanvil. Touch the ground before you touch her.',
    done: 'Ground first. There. That\'s Aunt Nessa, you know. She was asked because we don\'t put things down.\n\nNine times I\'ve been struck, and every time I was holding something. You\'d think we\'d learn.',
    cheers: 'If you\'re struck, let go of the box!',
    goals: [kill(['storm_crow', 'summit_wolf', 'scree_walker'], 8, 'Beasts off the Iron Gate', 'iron_gate'), see('Ask the other Hale')], pay: { gear: ['head', 'feet'] },
  },
  hatbox_whistle: {
    level: 44, name: 'One Long', giver: 'dorit', ender: 'lucas', after: ['hatbox'],
    text: 'There\'s a whistle, for when you come on watch. On the rod line we blow one long, and the old watch blows back. Then you know.\n\nAsk Lucas, at the Stone Choir, how far it carries. He knows about noise.',
    calls: 'Not in here! It sets off the bells!',
    wait: 'The Stone Choir. Get there before they begin.',
    done: 'Shh. One long? With a pea in it? In the open, at night, a mile and a half.\n\nShe\'ll hear it. She\'s been listening for it. Not here, please.',
    cheers: 'Shh! And good luck. Shh!',
    goals: [kill(['choir_stone', 'gale_harpy'], 7, 'Choristers, not begun', 'stone_choir'), see('Ask how far it carries')], pay: { gear: ['neck', 'ring'] },
  },
  hatbox_clean: {
    level: 46, name: 'By Itself, in Cold', giver: 'lucas', ender: 'tirza', after: ['hatbox_whistle'], hard: true, weight: 1.5,
    text: 'You can\'t give her that. It\'s been snowed on, and something\'s bitten it. Tirza would wash it, at the tarn.\n\nBut the Overdue have come down, and they\'ll rain on anything clean. Take people. Quiet ones.',
    calls: 'They burst! It\'s very loud when they burst!',
    wait: 'The Overdue, all of them. Then Tirza, at the tarn. She\'ll take it off you before you\'ve said good morning.',
    done: 'Give it here. By itself, in cold, and dried flat.\n\nThere. It looks like something that\'s meant now. It looked like something that\'s left over.',
    cheers: 'And don\'t you sit on it!',
    goals: [kill(['unmilked', 'thunderhead', 'hail_ewe'], 8, 'Overdue, let go', 'overdue'), see('Have it washed at the tarn')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  hatbox_on: {
    level: 46, name: 'Finders, Keepers', giver: 'tirza', ender: 'wyrmspine:pockets', after: ['hatbox_clean'], minLevel: 44, weight: 0.4,
    text: 'I found a tooth in the wash. It\'s as long as my arm, and I\'m not having it near the whites.\n\nThey\'ve a girl in the Wyrmspine who finds things. She can find who lost it.',
    calls: 'It\'s heavy! Don\'t carry it by the sharp end!',
    wait: 'North and down, to the Bonepickers\' Camp. Ask for Pockets.',
    done: 'I\'ve GOT that one! I\'ve got the one next to it! They go together, look, click.\n\nWhat\'s in the box? I won\'t take it. I\'ll only find it.',
    cheers: 'Finders keepers! Unless you want it!',
    goals: [see('Bring the tooth to Pockets')], pay: { goods: { potion: 2, swift: 1 } },
  },
};
