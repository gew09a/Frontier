import { kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The Cold Company, what it sold, and the last of it. Levels 31 to 35. */
export const TRADE: Readonly<Record<string, TaleDraft>> = {
  cold_company: {
    level: 31, name: 'An Item of Stock', giver: 'stint', after: ['arrivals'],
    text: 'Aurel Stint, Factor. Cold and wet goods, a hundred and forty wages every Friday. Forty years we have sold the capital its ice. This year I have what is left in the sheds, and when that is gone I shall have sheds.\n\nIt must lie under sawdust or it sweats. Some of the stacks are bare, and the men won\'t go in to see to it. They say that it moves. I have told them ice is an item of stock.\n\nIf you would cover six for me. I can pay. I can pay until the autumn, I\'ve worked it out several times.',
    wait: 'A hand deep, please. And if one of them should move, I would ask you not to mention it to the agent from Dawnhold.',
    done: 'They moved. I see. You\'ve some of it in your hair.\n\nThere is a column in the ledger for shrinkage. I have put down eighteen blocks as shrinkage since May. I didn\'t know where else one writes that it got up and went out.',
    goals: [use('bare_block', 6, 'Blocks covered', 'ice_sheds'), kill(['shiver'], 8, 'Shivers broken up', 'ice_sheds')], pay: { gear: ['head', 'feet'] },
  },
  loose: {
    level: 31, name: 'All the Winters', giver: 'wenna', after: ['cold_company'],
    text: 'Look at my hand. No, look. Two fingers. That\'s not the saw, that\'s one night in there without my glove.\n\nWhite ice is one winter. You cut it, you sell it, it\'s gone by June. Blue ice came from the middle, and that\'s every winter there ever was, lying on top of each other. We sawed it up small. What did he think would be in it?\n\nTake the bucket. Embers. Get one of the old ones shaky and tip it over him. Five. Mind your eyebrows.',
    wait: 'If the bucket goes out, come back, there\'s always more fire. That\'s one thing we\'re not short of.',
    done: 'Did you hear it go? That sort of sigh. My gran sighed like that, getting into a chair.\n\nI\'m the best saw on the lake, they\'ll all tell you. When I was a girl you couldn\'t see across the blue, it went to the sky. I thought, that\'ll never run out. You do think that. You think, it\'s only the one block.',
    goals: [useOn('Bucket of Embers', 'Tipping it over', 'weak', ['old_cold', 'walking_block'], 5, 'Old ones thawed', 'ice_sheds')], pay: { gear: ['hands', 'ring'] },
  },
  nineteen: {
    level: 33, name: 'Number Nineteen', giver: 'wenna', after: ['loose'], hard: true, weight: 1.7,
    text: 'We number the big blocks. One to eighteen went to Dawnhold. Nineteen came from right in the middle, so blue it was black, and it took us two days. Three of my lads carried it in.\n\nThey\'re still in there. Standing. Pell Lamb\'s got his mouth open, he was telling the others something. I\'ve not told his mother he\'s standing. I said he\'d been hurt.\n\nIt\'s too big for the bucket. It puts the cold down wherever you stop, so don\'t stop. Let my boys lie down.',
    wait: 'At the back, where the frost goes up the wall like ferns.',
    done: 'When it broke they sat down, all three, up against the wall, as if it was dinner time. That\'s how I found them.\n\nThis was in the middle of it. It\'s a cup. Two handles, look, I could put my arm through, and some child\'s scratched a face on it. Somebody set that out on the ice when there was nobody here at all.\n\nYou don\'t make a cup like that for yourself. Who did they think was coming?',
    goals: [kill('number_nineteen', 1, 'Number Nineteen broken', 'ice_sheds')], pay: { gear: ['weapon', 'offhand', 'chest'], rarity: 'rare' },
  },
  still_ice: {
    level: 32, name: 'The Party Is Still Present', giver: 'cordula', ender: 'ambrose', after: ['cold_company', 'wolves_in'], weight: 0.5,
    text: 'First, there\'s the old joke. They do it every midwinter, with a man on stilts. We may stay here until the ice goes out, ha ha, and it never does.\n\nWell, this spring it did.\n\nSecond, there\'s a piece left. It stands up on its hill, as big as the church, leaning. And I have a notary sitting beside it with a stool and a stamp, writing down every hour that it\'s there. Take him his soup. I know how it sounds. It\'s very good soup.',
    wait: 'It\'s the blue thing on the hill. He\'s the small thing next to it.',
    done: 'From the Housekeeper? State your name, please. Thank you. Let it be noted that at the fourth hour the soup arrived, and that the ice was present.\n\nI have been here for fifty-three days. In law it is quite simple. "The ice" has not gone out for as long as there is ice which has not gone. I believe that would stand. I say it aloud sometimes, at night, and it has never contradicted me.',
    goals: [see('Take the notary his soup')], pay: { goods: { frozen_stew: 3 } },
  },
  witness: {
    level: 33, name: 'From Stake to Ice', giver: 'ambrose', after: ['still_ice'],
    text: 'I drove in stakes, all round the foot of it, on the first day. One measures from the stake to the ice, and then one can swear to it. I\'ve sworn to it every evening.\n\nI measure on this side. The wind is very bad on the other. And last night, notwithstanding the wind, I heard something round there. It went to and fro.\n\nWould you go and read the stakes for me? There ought to be eight. Six would satisfy a court.',
    wait: 'In paces, please. Whole ones. I am not a vain man, but I should like it to come out right.',
    done: 'Forty paces. No, no. It was four. I have it here, the first day, "four paces from stake to ice", that is my own hand.\n\nIt hasn\'t melted. It has been sawn off from behind, while I sat here in front and certified it.\n\nThey\'ll have a permit. They would never do it without a permit. I know that, because it was I who. Would you excuse me a moment. I sign a great many things.',
    goals: [use('ice_stake', 6, 'Stakes read', 'leaning_ice')], pay: { gear: ['wrists', 'waist'] },
  },
  bailiffs: {
    level: 33, name: 'Such Ice as Remains', giver: 'ambrose', after: ['witness'],
    text: '"The bearer and his men may cut, saw and carry away such ice as remains." I took it to be about the sheds. It was a Friday. There were forty papers. Such ice as remains! It\'s well drafted. I drafted it.\n\nI have withdrawn it. I went round there this morning and read the withdrawal out to them. They let me finish, and then one of them sat me on a block and patted my hat.\n\nTake away their saws. Five. And explain to them about the paper, in whatever manner you find persuasive.',
    wait: 'If they produce a counter-claim, I should duck.',
    done: 'I have entered the saws as "surrendered".\n\nThey weren\'t cutting on the Factor\'s word, do you know. I asked the one with the broken nose. Mr Stint wrote to them three weeks ago and told them to stop. He wrote very politely. They\'ve kept the letter. They have it pinned up over the fire, and they read it to each other at supper, in his voice.',
    goals: [use('long_saw', 5, 'Saws taken away', 'leaning_ice'), kill(['bailiff', 'bailiff_bow'], 7, 'Bailiffs persuaded', 'leaning_ice')], pay: { gear: ['legs', 'shoulders'] },
  },
  receipt: {
    level: 34, name: 'Until Paid', giver: 'stint', after: ['bailiffs'], hard: true, weight: 1.7,
    text: 'I engaged them to guard the sheds. Bailiff Sarn has excellent references. When the ice ran short I couldn\'t pay him, so I gave him a lien on the stock, that is quite usual, "and on such further ice as may be found".\n\nHe has found it. He says it\'s his until he\'s paid. I told him what people here believe about that ice, and he said, "Then it\'s worth more."\n\nI am the Factor of this company, and I\'ve been told to get off my own hill. He has the receipt in his left breast pocket. I should like it back.',
    wait: 'He was cavalry. He will come at you in a line. I have found that one does well to be beside the line.',
    done: 'My signature. What a lot of loops.\n\nI\'ve paid Friday. All hundred and forty. I sold the clock, and the portrait of my grandfather, who would certainly have sold me. The frame was worth more than he was.\n\nThere\'s nothing left in the sheds that I would care to sell. Wenna asked me what I\'ll do with them. I said I had no idea. I felt quite well, saying it.',
    goals: [kill('sarn', 1, 'Bailiff Sarn paid off', 'leaning_ice')], pay: { gear: ['weapon', 'head', 'ring'], rarity: 'rare' },
  },
};
