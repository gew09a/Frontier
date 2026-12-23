import { ask, by, collect, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The landlords, what is owing, and four lines cut into a wall. Levels 14 to 18. */
export const RENT: Readonly<Record<string, TaleDraft>> = {
  to_rootholm: {
    level: 14, name: 'If the Road\'s In', giver: 'bettany', ender: 'oda', after: ['by_your_leave'], weight: 0.4,
    text: 'Rootholm\'s what you want. Straight up this road, if the road\'s in. It goes away sometimes! Don\'t fret. Sit on your pack, it\'s generally back by teatime.\n\nAsk for Oda, she\'s the Reeve. You\'ll like her. I\'ve never heard of anybody who didn\'t, and I hear about everybody. Give her my love, and say the post is late because a tree sat on it.',
    wait: 'Over the last rise, keep the water on your left, and duck. Everything in Rootholm\'s at the height of somebody\'s forehead.',
    done: 'Bettany\'s love, and a tree on the post. Thank you. Come to the fire, you are wet through. I\'m told one gets used to it. I couldn\'t say, I was born here.\n\nYou knocked, before you came in? Good. And did anything answer? No. You needn\'t look as if that were your fault.',
    goals: [see('Speak with Oda in Rootholm')],
  },
  notice: {
    level: 15, name: 'A Twig, Bent Double', giver: 'oda', after: ['to_rootholm'], weight: 0.8,
    text: 'There is one of these on every door since the new moon. Birch, bent double and tied. Nobody alive has seen one. My grandmother had the word for it from hers. It is notice. We are to be out of our houses by the first frost.\n\nThree hundred and six rings we have lived in these trees, and asked for every splinter. I should like to know what it is we are thought to have done. Linnet keeps the rent book, and Yarrow looks after the dead. Ask them both. Then come and tell me what they were careful not to say.',
    wait: 'Linnet is in the round house with the books, and Yarrow will be digging. They are both honest. It makes them nervous.',
    done: 'All paid. And eleven missing. Yes.\n\nAnd they looked at the floor? People here will tell you that a thing is wrong. They won\'t tell you that they wondered.\n\nI have to go round with the lamps now. Come and find me when you know more about it than I do. I mean that just as I say it.',
    goals: [
      ask('linnet', 'Ask Linnet about the rent', 'Paid! To the crumb! Bread, thread, first sap, a light in the window, every quarter for three hundred and six rings. If we\'ve been given notice it\'s for somebody else\'s arrears, and there isn\'t anybody else. Is there?'),
      ask('yarrow', 'Ask Yarrow about the dead', 'Mine are all where I put them. It\'s the other ones. Eleven have walked into that wood since harvest and never come out to be planted. I\'ve dug for them. I don\'t like a hole standing open. It gives the others ideas.'),
    ], pay: { gear: ['neck', 'waist'] },
  },
  window_oil: {
    level: 16, name: 'Somebody Drinks the Lamps', giver: 'tansy', after: ['notice'],
    text: 'I fill them all the same, up to the line. And in the morning they\'re empty. Idony\'s got the very same lamp inside her shop and it lasts three nights. I told Gran Oda, and she said not to fret about it. That\'s what she says when she does know.\n\nI think it\'s moths. There\'s big ones at Greenfall, east, with yellow on. If they\'ve been at our lamps they\'ll have soot on their wings. Can you look at six? I\'d go. But there\'s sixty-four windows.',
    wait: 'You have to look underneath. The top\'s just pattern.',
    done: 'Not even a bit of soot? Not on one?\n\nThen it isn\'t moths. And it isn\'t mice, I put flour down. I\'m going to sit up tonight and watch, and you mustn\'t tell her. She\'ll only say it\'s in the lease. I said what\'s it for, and she said, it\'s for the window.\n\nThat\'s not what a thing\'s for.',
    goals: [collect('lamp_moth', 6, 'Wings looked at for soot', 'greenfall', 0.6)], pay: { gear: ['ring', 'back'] },
  },
  one_of_each: {
    level: 16, name: 'One of Everything', giver: 'linnet', ender: 'serle', after: ['notice'],
    text: 'One boot. One glove, one hinge. Mab had forty-two spoons at midsummer and now it\'s thirty-one. People say it\'s spite, and it isn\'t, they would never. It\'s distraint! One takes goods against a debt. It\'s in the book. It\'s just that nobody\'s ever done it.\n\nThey\'ll have it all laid out at the Rent Table, west of here, with a peg beside each. I can\'t go. They know me, it would look like pleading. Would you read six of the lots, and take the figures on to Counsel at Ivy Court? He\'s a little. Well. He\'s been on the case for some time.',
    wait: 'A notch on the peg is a ring. Please don\'t tidy anything. They\'ll have a reason.',
    done: 'Figures! Be seated. Not on that, that\'s Exhibit Nine. You\'ll excuse the robe, it was cut for my grandfather.\n\nForty rings for a boot. Two hundred for a door hinge. But you see what they\'re doing? They aren\'t valuing the hinge. They are taking it off a total, and here\'s the total, on the last peg. One thousand, nine hundred and eighty.\n\nThat isn\'t money. They have never used money. That is trees.',
    goals: [use('laid_out', 6, 'Lots read', 'rent_table')], pay: { gear: ['legs', 'offhand'] },
  },
  clauses: {
    level: 17, name: 'The Respondent Grew Over It', giver: 'serle', after: ['one_of_each'],
    text: 'Everybody knows there is a lease, and nobody has it. The landlords, if I read them rightly, say that it was never lost, and then they look at me.\n\nI have camped beside this court for thirty-one years. On Monday I leaned against the wall to take a stone out of my shoe, and the wall had letters on it! It is the building. They cut it into the building, and then my client grew over it.\n\nDraw back the ivy in five places, gently, and copy what is there. Officers of the other side are about. Do try not to be served.',
    wait: 'If a leaf should fall on your head, an objection has been noted.',
    done: '"Take what falls. Ask for what stands. Bread, thread, first sap. And in every window a light that is not for you." And that\'s all? Four lines? I have eleven crates of pleadings.\n\nAnd two marks to it. The cut ash, that\'s Rootholm. The other has been chiselled out. There was another tenant! I have acted in this matter for thirty-one years, and I am the last to hear that there was another tenant.',
    goals: [use('clause', 5, 'Clauses copied', 'ivy_court')], pay: { gear: ['chest', 'head'] },
  },
  witnesses: {
    level: 17, name: 'Stones Are Admissible', giver: 'serle', after: ['clauses'], minLevel: 16,
    text: 'I must have witnesses. The trees won\'t do, they are a party. But across the river, north, there are the Speaking Stones, and a stone is admissible. I looked it up.\n\nPut your ear to three of them. The tall one, the one that leans, and the one lying down. Don\'t put any questions. One does not lead a witness. Simply write down what they say, and if all three should agree, I believe I have a case.',
    wait: 'The one lying down mumbles. You will have to kneel.',
    done: 'You have moss in your ear. Excellent. So, the sea, and then a great many people breathing, and then "two hundred and eleven". All three of them?\n\nThat will be houses, a lease counts by houses. There\'s a year under those chisel marks, and I know that year. It\'s when the road north was first put down as bad.\n\nI went through the rolls last night. There was never a hearing. They stopped paying, and the other side sent one letter, and after that it simply stopped coming.',
    goals: [
      { t: 'explore', area: 'speaking_stones', at: by('speaking_stones', 'n', 70), r: 16, label: 'The tall stone heard' }, { t: 'explore', area: 'speaking_stones', at: by('speaking_stones', 'e', 80), r: 16, label: 'The leaning stone heard' },
      { t: 'explore', area: 'speaking_stones', at: by('speaking_stones', 'sw', 75), r: 16, label: 'The stone lying down heard' },
    ], pay: { gear: ['neck', 'feet'] },
  },
  bailiff: {
    level: 18, name: 'A Contested Service', giver: 'linnet', after: ['witnesses'], hard: true, group: 2, weight: 1.8,
    text: 'He\'s come. They only send him when the talking\'s over. The last person to see him was my great-grandmother, she drew him in the margin, and she\'s got the height wrong. She\'s got it very wrong.\n\nHe\'s at Ivy Court with the order. Once he has read it out, it\'s law, and we go. So somebody must stop him reading. It isn\'t illegal! One fights the Bailiff, and if he falls down it\'s put off till the next frost. He won\'t take it personally.\n\nWhen he rings the ground, the safe place is right up against him. And please be civil. They do keep a note of it.',
    wait: 'He bows first. Bow back. Don\'t turn round to do it.',
    done: 'He gave you this? It\'s a receipt. "Received, one beating, in good order. Adjourned." It\'s signed, look, with a leaf.\n\nSo there\'s a winter. But it\'s still owing, nineteen hundred and eighty, and I\'ve been through the book again and it balances. It always balances. So it isn\'t in the book. Somebody has signed for something and not told me.\n\nI\'ve begun going down the names of people I like. I hate it. I started at the bottom.',
    goals: [kill('bailiff', 1, 'The Bailiff bowed to and beaten', 'ivy_court')], pay: { gear: ['chest', 'shoulders', 'weapon'], rarity: 'rare' },
  },
};
