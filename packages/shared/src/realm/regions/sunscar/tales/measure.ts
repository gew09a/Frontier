import { ask, collect, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** A case with footprints, a cup that is not what it was, and a list with one hole too many. Levels 30 to 32. */
export const MEASURE: Readonly<Record<string, TaleDraft>> = {
  spilled: {
    level: 30, name: 'The Spilled Cup', giver: 'juna',
    text: 'Would you sit? You\'re not accused of anything. Are you? Then may I hire you?\n\nWhat do you suppose is the worst thing a person can do here? It isn\'t murder, we\'ve had murder, people understand it. Somebody in this town goes out at night and pours water on the ground. One cup. Every single night. Can you imagine what happens if it gets on to the Slate?\n\nThere are splashes. They begin in the Ribbon, where the path goes down. Would you look at five of them for me, and tell me about the feet?',
    wait: 'Is it too much to ask that you don\'t tread in them?',
    done: 'Sandals? Small ones? And the left foot drags, does it, and every step is just as long as the one before, as if they\'d walked it ten thousand times?\n\nWould you call that a criminal, from the feet?\n\nI\'ve known about it since spring, you see. I\'d so hoped that you\'d come back and tell me about a tall man with a beard.',
    goals: [use('splash', 5, 'Splashes looked at', 'ribbon')], pay: { gear: ['chest', 'head'] },
  },
  short_a_cup: {
    level: 31, name: 'Who Is a Cup Short?', giver: 'juna', after: ['spilled'], weight: 0.8,
    text: 'It has to come from somewhere, doesn\'t it? If there\'s a cup poured out every night, then isn\'t somebody a cup short every day? And wouldn\'t that show?\n\nI can\'t ask. When I ask people a thing like that, they bring me each other. But who\'s going to mind you? Corro at the Covered Cup sees who drinks. Sela would know who has had their clothes taken in. And have you met Bo, who sells shade? Doesn\'t he stand next to everybody?',
    wait: 'You won\'t say that it was me who wanted to know?',
    done: 'Ume. Who washes with sand. Who\'s eighty years old.\n\nDid they tell you that she taught me to write? On her own wall, with a wet finger, a wet finger, can you think what that cost her? Is that a conflict? Ought I to put it in the record?\n\nWould you mind very much if I asked you not to have told me this until the day after tomorrow?',
    goals: [ask('corro', 'Ask Corro who drinks', 'They all drink what they\'ve paid for, on the nail, and lick the rim. Except Ume. She has hers standing up in the doorway with her back to me. It\'s her knees, she says. Now you ask, I\'ve never once seen her swallow.'), ask('sela', 'Ask Sela about seams', 'I\'ve had Ume\'s blue in twice this year. I said to her, are you eating? She said it\'s the sand, it wears one down. I laughed. I put in a dart. I ought to have said something, oughtn\'t I?'), ask('bo', 'Ask Bo about evenings', 'Ume never buys any. I give her some, for nothing, don\'t tell. She goes off east when it gets dark, with a jug under her shawl, and it sloshes, and I go, what\'s that? And she says, that\'s my stomach, Bo.')], pay: { gear: ['ring', 'neck'] },
  },
  shrinking: {
    level: 31, name: 'It Doesn\'t Come Up to the Top', giver: 'lio', weight: 1.1,
    text: 'Do you like measures, I love measures, I was found on the step of the Measure in a quart jug, so it\'s a sort of family. Look. This is the official cup, all the others are made after it. And this is one that a salt cutter gave me, out of the Pan, it\'s three hundred years old. If you fill the one and pour it in the other, which you can\'t, because it\'s illegal, so I did it with sand, it doesn\'t come up to the top. It\'s not even close!\n\nOne of them\'s wrong. I think it\'s the old one. I do hope it\'s the old one. Could you find me another six? They\'re in the salt, down by the Old Quay.',
    wait: 'Mind the rims, the rim\'s the important bit, if it\'s chipped then I have to allow for the chip and I get upset.',
    done: 'They\'re all the same. They\'re all the same as each other! And ours goes in there one and a half times, nearly, and I went and told Jug Osmer, and he said that people must have had larger hands.\n\nIt\'s been a hair at a time, for two hundred years. Everybody\'s been drinking less than it said, and paying back more than they had.\n\nAnd I polish it. That\'s my job, I do it first thing, before anybody\'s up, I hold it up to the window. I was so proud of how it caught the light.',
    goals: [use('old_cup', 6, 'Old cups, whole', 'white_pan')], pay: { gear: ['wrists', 'trinket'] },
  },
  eight_holes: {
    level: 32, name: 'Eight Holes', giver: 'lio', after: ['shrinking'],
    text: 'There\'s another thing that doesn\'t come out even. We\'ve a list of the kings in our cellar with the names chiselled off, because they were wicked and one\'s not to remember them. Seven kings, everyone knows it\'s seven, there\'s a skipping rhyme. I was dusting it, and I counted the holes, and there are eight.\n\nI can\'t ask Jug Osmer anything more this week. He has started writing down what I ask. But the embalmers used to write on the linen as they went, who it was and how much of it, it\'s their receipts, really. Could you count the blue doors, on the Tomb Road? And bring me some of the writing?',
    wait: 'It\'ll be on the inside of the wrapping. I\'m sorry. I did think about how to put that.',
    done: 'Seven doors. So there\'s one with no door. All right. "For the Third, nine hundred ells." "For the Seventh, nine hundred ells, and thread of gold."\n\nAnd this one\'s in such a scrawl. "For the last, forty ells only, and in a hurry. He is warm. I have told them twice that he is warm."\n\nI don\'t think that I should have read that out in here.',
    goals: [[explore('tomb_road', 'Count the blue doors', { r: 45 })], [collect(['embalmer', 'servant'], 6, 'Written linen', 'tomb_road', 0.5)]], pay: { gear: ['shoulders', 'back'] },
  },
  thieves: {
    level: 32, name: 'Entitled to a Hearing', giver: 'osmer', ender: 'nila', weight: 0.6,
    text: 'Good day. Osmer Ten-Fathom, Jug. You have an honest account. I looked it up.\n\nWe have a difficulty on the Tomb Road. They are called Dippers. One would expect a grave robber to want gold, and these step over it. They go through to the cisterns at the back and fill their skins. That is the kings\' own water. It has stood entered against the kings for two centuries, and now it is being drunk by persons who have not so much as opened an account.\n\nThere is a young woman, Fathomless, as one might expect. Be so good as to find her, and tell her that she is entitled to a fair hearing. I shall see to the rest.',
    wait: 'She may run. Do not trouble to run after her. I have someone on the ridge.',
    done: 'Did he say fair? He always says fair. There\'s a little cough that comes just before it.\n\nSit behind that, there\'s a crossbow up there. I\'m Nila. You know what\'s at the back of a king\'s house? Four thousand cups. He had it carried in so that he shouldn\'t go short, dead. And in Tanner\'s Row there are forty children with a slate round their neck for having been washed in, once, when they were born.\n\nI\'m not robbing anybody. I\'m bringing round their bath.',
    goals: [see('Find the Dipper on the Tomb Road')], pay: { goods: { potion: 3, bark: 1 } },
  },
  paymistress: {
    level: 32, name: 'A Very Steady Man', giver: 'sela', hard: true, weight: 1.7,
    text: 'You\'re going out to the Red Bowl? May I ask you something. My husband was paymaster with the salt caravans. He had the box, on a chain, on his wrist, he slept with it. It\'s ten years now. They found the camels.\n\nAnd people keep telling me there\'s a scorpion out there with money on her. It sticks to them, when it\'s hot, they lie down on it and it stays. They call her the Paymistress. They think it\'s funny. She\'s as big as this shop. If she lay down on our box, then that\'s where he is, and I could stop leaving the door on the latch.',
    wait: 'He\'d have held on to it. That\'s all I can tell you. He was the sort who would hold on.',
    done: 'That\'s our box. That\'s the chain.\n\nIt\'s been undone. With the key, look, the key\'s still in it. He took it off his wrist and put it down beside the road, with nine caravans\' wages in, and he locked it so that nothing should fall out. And he walked off.\n\nWell! Ten years I\'ve been telling this town he was married to that box. I\'ve been quite rude to people about it. Where do you think he went? Somewhere with a tree, I should think. He was always on about a tree.',
    goals: [kill('paymistress', 1, 'The Paymistress slain', 'red_bowl')], pay: { gear: ['weapon', 'legs', 'ring'], rarity: 'rare' },
  },
};
