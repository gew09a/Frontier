import { ask, by, collect, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The landlords, what is owing, and four lines cut into a wall. Levels 14 to 18. */
export const RENT: Readonly<Record<string, TaleDraft>> = {
  to_rootholm: {
    level: 14, name: 'If the Road\'s In', giver: 'bettany', ender: 'oda', after: ['by_your_leave'], weight: 0.4,
    text: 'Rootholm\'s what you want. Straight up this road, if the road\'s in. It goes away sometimes! Sit on your pack, it\'s generally back by teatime.\n\nAsk for Oda, and say a tree sat on the post.',
    calls: 'Over the bridge, and duck! Everything there\'s as high as your forehead!',
    wait: 'Over the last rise, over the bridge, and duck. Everything in Rootholm\'s at the height of somebody\'s forehead.',
    done: 'A tree on the post. Thank you. Come to the fire, you are wet through.\n\nYou knocked, before you came in? Good. And did anything answer? No. You needn\'t look as if that were your fault.',
    goals: [see('Speak with Oda in Rootholm')],
  },
  notice: {
    level: 15, name: 'A Twig, Bent Double', giver: 'oda', after: ['to_rootholm'], weight: 0.8,
    text: 'There is a birch twig on every door, bent double. It is notice. We are to be out of our houses by the first frost.\n\nAsk Linnet, who keeps the rent book. Ask Yarrow, who looks after the dead.',
    calls: 'Then tell me what they were careful not to say.',
    wait: 'Linnet is in the round house with the books, and Yarrow will be digging. They are both honest. It makes them nervous.',
    done: 'All paid. And eleven missing. Yes. And they looked at the floor?\n\nPeople here will tell you that a thing is wrong. They won\'t tell you that they wondered. Find me when you know more than I do.',
    goals: [
      ask('linnet', 'Ask Linnet about the rent', 'Paid! To the crumb! Bread, thread, first sap, a light in the window, every quarter for three hundred and six rings. If we\'ve been given notice it\'s for somebody else\'s arrears, and there isn\'t anybody else. Is there?'),
      ask('yarrow', 'Ask Yarrow about the dead', 'Mine are all where I put them. It\'s the other ones. Eleven have walked into that wood since harvest and never come out to be planted. I\'ve dug for them. I don\'t like a hole standing open. It gives the others ideas.'),
    ], pay: { gear: ['neck', 'waist'] },
  },
  window_oil: {
    level: 16, name: 'Somebody Drinks the Lamps', giver: 'tansy', after: ['notice'],
    text: 'I fill the lamps right up to the line. And in the morning they\'re empty!\n\nI think it\'s moths. There\'s big ones in the Leaffall, south-east. Can you look at six, for soot on their wings?',
    calls: 'You have to look underneath! I\'d go, but there\'s sixty-four windows!',
    wait: 'You have to look underneath. The top\'s just pattern.',
    done: 'No soot? Not on one? Then it isn\'t moths. And it isn\'t mice, I put flour down.\n\nGran Oda says it\'s for the window. That\'s not what a thing\'s for. I\'m going to sit up tonight, and you mustn\'t tell her.',
    goals: [collect('lamp_moth', 6, 'Wings looked at for soot', 'greenfall', 0.6)], pay: { gear: ['ring', 'back'] },
  },
  one_of_each: {
    level: 16, name: 'One of Everything', giver: 'linnet', ender: 'serle', after: ['notice'], weight: 1.4,
    text: 'One boot. One glove. One hinge. It isn\'t spite, it\'s distraint! One takes goods against a debt.\n\nIt\'s laid out at the Rent Table, west. Read six of the lots, and take the figures to Counsel.',
    calls: 'Ivy Court, to the east! He\'s been on the case for some time!',
    wait: 'A notch on the peg is a ring. Please don\'t tidy anything. They\'ll have a reason.',
    done: 'Be seated. Not on that, that\'s Exhibit Nine.\n\nForty rings for a boot. Two hundred for a hinge. And here\'s the total. One thousand, nine hundred and eighty. That isn\'t money. They have never used money. That is trees.',
    goals: [use('laid_out', 6, 'Lots read', 'rent_table')], pay: { gear: ['legs', 'offhand'] },
  },
  clauses: {
    level: 17, name: 'The Respondent Grew Over It', giver: 'serle', after: ['notice'],
    text: 'Everybody knows there is a lease, and nobody has it. On Monday I leaned on this court, and the wall had letters on!\n\nDraw back the ivy in five places, and copy what is there.',
    calls: 'Gently! And do try not to be served!',
    wait: 'If a leaf should fall on your head, an objection has been noted.',
    done: '"Take what falls. Ask for what stands. And in every window a light that is not for you." I have eleven crates of pleadings.\n\nAnd two marks to it. One has been chiselled out. There was another tenant!',
    goals: [use('clause', 5, 'Clauses copied', 'ivy_court')], pay: { gear: ['chest', 'head'] },
  },
  witnesses: {
    level: 17, name: 'Stones Are Admissible', giver: 'serle', after: ['clauses'], minLevel: 16, weight: 1.2,
    text: 'The trees can\'t be witnesses, they are a party. But a stone is admissible. I looked it up.\n\nGo south to the Listening Stones, put your ear to three of them, and write down what they say.',
    calls: 'The one lying down mumbles! You will have to kneel!',
    wait: 'The one lying down mumbles. You will have to kneel.',
    done: 'The sea, and a great many people breathing, and then "two hundred and eleven". All three of them?\n\nThat will be houses, up the north road. They stopped paying, and the other side sent one letter, and after that it simply stopped coming.',
    goals: [
      { t: 'explore', area: 'speaking_stones', at: by('speaking_stones', 'n', 70), r: 16, label: 'The tall stone heard' }, { t: 'explore', area: 'speaking_stones', at: by('speaking_stones', 'e', 80), r: 16, label: 'The leaning stone heard' },
      { t: 'explore', area: 'speaking_stones', at: by('speaking_stones', 'sw', 75), r: 16, label: 'The stone lying down heard' },
    ], pay: { gear: ['neck', 'feet'] },
  },
  bailiff: {
    level: 18, name: 'A Contested Service', giver: 'linnet', after: ['witnesses'], hard: true, group: 2, weight: 1.8,
    text: 'The Bailiff\'s at Ivy Court with the order. Once he has read it out, it\'s law, and we go.\n\nIt isn\'t illegal to stop him! If he falls down, it\'s put off till next frost.',
    calls: 'He bows first! Bow back! And stay right up against him!',
    wait: 'He bows first. Bow back. Don\'t turn round to do it.',
    done: 'It\'s a receipt. "Received, one beating, in good order. Adjourned."\n\nBut it\'s still owing, and the book balances. So somebody has signed for something and not told me. I\'ve begun going down the names of people I like. I hate it.',
    goals: [kill('bailiff', 1, 'The Bailiff bowed to and beaten', 'ivy_court')], pay: { gear: ['chest', 'shoulders', 'weapon'], rarity: 'rare' },
  },
};
