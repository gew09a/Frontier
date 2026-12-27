import { kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Behind the blue doors: jars, servants, and what the kings had carved where nobody would dig. Levels 32 to 35. */
export const TOMBS: Readonly<Record<string, TaleDraft>> = {
  washing_water: {
    level: 32, name: 'Washing Water', giver: 'nila', after: ['thieves'],
    text: 'Past a king\'s kitchen there\'s a shelf of jars, all filled and stoppered, in case he should wake up in the night and ask for one. Six would do the whole of Tanner\'s Row. The big cisterns I leave, you need three people and a pole.\n\nThe servants are still in there. They\'ll come at you. It isn\'t spite, they think they\'re still on duty. Take the jars out on your shoulder and don\'t stop on the step, there\'s a crossbow watching the step. And don\'t drink any. I did, my first time. I was sixteen, and I\'d been carrying it for two days. I\'ll tell you after.',
    wait: 'On the shoulder. Not on the head. It\'s the first thing they aim at.',
    done: 'That\'s six slates. I\'ll go round tonight and rub them out with my sleeve. I love that bit.\n\nI said I\'d tell you. It tastes of blue. And then you remember something, and it\'s not yours. I remembered a long table with seven men at it, and I was one of them, and we were so pleased. There was a stone on the table, and somebody broke it in two with a little silver hammer. We all laughed.\n\nI\'ve gone over it and over it. I can\'t think what was funny.',
    goals: [use('king_jar', 6, 'Jars brought out', 'tomb_road')], pay: { gear: ['hands', 'ring'] },
  },
  dismissed: {
    level: 33, name: 'Honest, Quiet, Always There', giver: 'nila', after: ['washing_water'],
    text: 'There\'s a boy at the Measure who writes to me. Lio. We were in the same basket, near enough, he got the quart jug and I got the bucket. He\'s been reading up on servants. It\'s the law, it\'s older than the Measure, nobody can be kept on after the master\'s dead, not for a day, and they\'ve to be told so in writing and given a character.\n\nAnd nobody told them. They were walled in with the breakfast things. So he\'s written it all out for them, there\'s a whole bundle, he\'s done the capitals in red. You\'ll need to have them on the floor before they\'ll stop to listen. They\'re ever so conscientious.',
    wait: 'You read it to them, and then you give it to them. They like to have the paper.',
    done: 'One of them folded it up? And put it in her apron?\n\nWell, that\'s right. That\'s what you do with a character. You keep it by you and you show it at the next place.\n\n"Honest, quiet, always there." He didn\'t know what to put. He told me he had copied it off his own, that he got when he was ten, and I said, Lio, that\'s the saddest thing I ever heard, and he said no, no, look, it\'s got a seal.',
    goals: [useOn('Letter of Dismissal', 'Reading it out', 'weak', ['servant'], 7, 'Servants let go', 'tomb_road')], pay: { gear: ['waist', 'head'] },
  },
  belts: {
    level: 34, name: 'As Far as They Could Reach', giver: 'nila', after: ['washing_water'],
    text: 'The Measure had all the names cut off. Every wall, every door. They paid by the letter, so it was done properly. But a man with a chisel does what he can reach. You\'ve seen the big ones, down in the south-east, at the Half-Buried? Sand up to the chin. Nobody\'s ever asked what it says further down.\n\nI want to know what they did. I\'ve had it in my mouth and I couldn\'t get hold of it. It\'s a long way, go by the Harbour road. Dig round five of them as far as the belt. A king always has it written on the belt what he\'s proud of.',
    wait: 'Dig on the shady side. You\'d think that goes without saying, and I\'ve buried two people.',
    done: '"Who let the rain." "Who let the rain, and was paid for it in salt." They\'d had it carved. They were proud of it!\n\nAll my life it was the wet people who stole it, or else it was us, we\'d wasted it. I was left on a step, and I owed for it before I could see. And it was these. They rented it out like a back room.\n\nWhat did you say about the last one? Nothing on the belt at all. And he\'s facing the other way from the others. West.',
    goals: [use('statue_belt', 5, 'Belts read', 'half_buried')], pay: { gear: ['chest', 'legs'] },
  },
  // ── For when the door is open. Nothing waits for it. ──
  seven_doors: {
    level: 34, name: 'He Would Like to Give It Back', giver: 'nila', after: ['belts'], hard: true, group: 3, weight: 1.7,
    text: 'I\'ve never got past the seventh kitchen. There\'s a noise behind it. I used to think it was pipes. It\'s somebody walking up and down, in water.\n\nHe was the last to sign. The others were dead by then, he\'d nobody to laugh with. I think he\'s been in there all this time trying to work out how one undoes it. The third one\'s in the way, he sits on his salt and counts. I wouldn\'t mind if you upset his counting.\n\nI\'m coming as far as the step. I\'ve got forty buckets and forty children, and if he lets go of it all at once then we\'re not going to waste any.',
    wait: 'When it comes up past your knee, get on a lid. They\'re good lids.',
    done: 'It came down the hall like a wall falling over! We\'d every bucket out, we had hats, Bo had that umbrella thing upside down.\n\nAnd right at the end there was him. He was quite small. He just came out on the last of it as far as the door, and he looked at them all, all those wet children, screaming their heads off. I don\'t know what he thought he\'d see. He sort of bowed.\n\nI bowed back. I didn\'t mean to.',
    goals: [kill('king_who_counted', 1, 'The Third King put out', 'tomb_road', { inside: 'forgotten_kings' }), kill('seventh_king', 1, 'The Seventh King emptied', 'tomb_road', { inside: 'forgotten_kings' })], pay: { gear: ['weapon', 'chest', 'neck'], rarity: 'epic', ilvl: 36 },
  },
};
