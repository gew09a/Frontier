import { ask, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who writes them. Levels 18 to 24. */
export const LETTERS: Readonly<Record<string, TaleDraft>> = {
  spelled: {
    level: 18, name: 'Beautifully Spelled', giver: 'hester', ender: 'thrip', weight: 0.6,
    text: 'My Tom\'s with the Ninth. "The men are in excellent spirits." Tom couldn\'t spell "men". And now it\'s all commas.\n\nWho\'s been teaching him? It has the Letter Office stamp on, up in Dawnhold. Would you ask?',
    calls: 'Don\'t let him see it\'s about something!',
    wait: 'Over the bridge, then north, and in at the gate. Ask for letters. Don\'t let him see it\'s about something.',
    done: 'Oh. Mrs. Pole. Is there something wrong with it? Is it the commas?\n\nI expect there\'s a schoolmaster in his company. That would be it. You needn\'t tell her I went red. It\'s the stove.',
    goals: [see('Ask at the Letter Office')], pay: { goods: { victory_pie: 2, potion: 1 } },
  },
  unstamped: {
    level: 19, name: 'Not Enough Postage', giver: 'lark', after: ['spelled'],
    text: 'There\'s an elm, north-west, and if you can\'t afford the penny you nail your letter to it, for somebody going north. Only there\'s hundreds, and the crows have started!\n\nCould you pull seven? I\'ll say I miscounted.',
    calls: 'Pull the nail, not the letter! I\'ve got half of one here that says "Dear"!',
    wait: 'Pull the nail, not the letter. I know it sounds obvious. I\'ve got half of one here that says "Dear".',
    done: 'Right, so I know you\'re not meant to read them. I read them.\n\nThere\'s this lady who\'s written to her son every week. But she never once asks when he\'s coming home. None of them do. It\'s the first thing you\'d ask.',
    goals: [use('nailed_letter', 7, 'Letters taken down', 'letter_elm')], pay: { gear: ['wrists', 'head'] },
  },
  postmistress: {
    level: 20, name: 'The Second Post', giver: 'lark', after: ['unstamped'], hard: true, weight: 1.6,
    text: 'It goes dark, and I think, that\'s a cloud, and the cloud takes the bag off my shoulder!\n\nShe\'s got a nest up by the elm, all envelopes. Three bags! I had to fill in a form for each one!',
    calls: 'She comes straight down, so look for the shadow! And cover your ears after!',
    wait: 'Highest bit, by the elm. If you\'re standing on somebody\'s birthday greetings, you\'re there.',
    done: 'All three? And they\'re dry!\n\nThe ones she was sitting on are all from the front. D\'you think they smell different? They do, a bit. They smell like the Letter Office. Ink and that peppermint he has.',
    goals: [kill('postmistress', 1, 'The Postmistress slain', 'letter_elm')], pay: { gear: ['trinket', 'weapon'], rarity: 'rare' },
  },
  same_hand: {
    level: 20, name: 'Comparison of Hands', giver: 'crabbe', after: ['spelled'],
    text: 'This court has received a complaint. "Please look into the letters." The writer has gone over the word "please" twice.\n\nAsk Mrs. Dunstan in the Drip and Mrs. Rooke at Long Quern to lend me one each.',
    calls: 'You will not say what I suspect! And you\'ll remember that I haven\'t said it!',
    wait: 'Two specimens, from two households who have never met. I shall know in a minute.',
    done: 'The tail on the G. A small hesitation before each surname, where he has looked something up.\n\nOne man. For four thousand letters a month. When does he sleep? Nobody sells that much paper. Try the bleachfields.',
    goals: [ask('merrial', 'Ask Merrial Dunstan', 'You can borrow Tuesday\'s. I\'d want it back. He says he\'s got a good place by the stove.\n\nHe never felt the cold, my Rob. It was me that did.'), ask('annis', 'Ask Annis Rooke', 'Take that one. No, not that one, that\'s the one about my hands. Take the one about the weather.\n\nIf he\'s done something wrong, you can tell him I\'ll be very angry. Tell him in those words, he\'ll know I\'m still here.')], pay: { gear: ['ring', 'neck'] },
  },
  whose_shirt: {
    level: 21, name: 'Linen Rag, Best White', giver: 'purl', after: ['same_hand'],
    text: 'Paper\'s rag, my love, did nobody tell you? This is lovely stuff. Army issue. There\'s so much of it. You\'d think they\'d want them back.\n\nCut me six bales, will you? There\'s spiders. And look at the collars.',
    calls: 'Mind the vats! They used to only bubble!',
    wait: 'Mind the vats. They used to only bubble.',
    done: 'Red thread. They\'re all named. So they come down the river as shirts, and they go up to the Letter Office as paper. And then off home by the post.\n\nI\'d like to think I\'d have said something, if I\'d let myself add it up.',
    goals: [use('rag_bale', 6, 'Bales gone through', 'bleachfields')], pay: { gear: ['chest', 'shoulders'] },
  },
  the_list: {
    level: 22, name: 'Goods in Transit', giver: 'thrip', after: ['whose_shirt'], weight: 0.8,
    text: 'It was me that wrote to the Justice. I\'m sorry.\n\nThey sent the list three winters ago. "Please notify." I couldn\'t have it in the room with me. Mr. Skeat has it, at the old Customs House. Would you?',
    calls: 'He\'ll want to know if it\'s dutiable! Say it isn\'t! I don\'t think it is!',
    wait: 'He\'ll want to know if it\'s dutiable. Say it isn\'t. I don\'t think it is.',
    done: 'Four thousand one hundred and twelve. I do them all, once a month. I know who\'s got a cough.\n\nI waited for one of them to write back and say, when\'s he coming home? I had an answer ready. I thought they simply hadn\'t noticed.',
    goals: [ask('skeat', 'Ask Horatio Skeat for the parcel', 'Item: one list, folded, rec\'d from a clerk in distress. Held pending duty. I did not open it. I weighed it.\n\nIt\'s on the high side, for paper. I made a note of that.'), see('Take it back to Aubrey Thrip')], pay: { gear: ['ring', 'wrists'] },
  },
  last_letter: {
    level: 24, name: 'Dear Mother', giver: 'hester', ender: 'thrip', after: ['true_roll'],
    text: 'It was the second letter. He said thank you for the socks. Tom! He never thanked me for a sock in his life.\n\nWould you ask that young man for one more? The one where he says goodbye.',
    calls: 'He needn\'t put in commas! Not for this one!',
    wait: 'He needn\'t put in commas. Not for this one.',
    done: 'They all did, didn\'t they? They\'ve been queuing since morning, all down the steps, and nobody\'s shouted. A man brought me a pear.\n\nI\'ve done Mrs. Pole\'s. I spelled it the way he would have. I think I\'ll just write till I\'m done.',
    goals: [see('Ask Aubrey Thrip')], pay: { gear: ['neck', 'trinket'] }, weight: 0.8,
  },
};
