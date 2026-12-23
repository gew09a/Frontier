import { ask, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who writes them. Levels 18 to 24. */
export const LETTERS: Readonly<Record<string, TaleDraft>> = {
  spelled: {
    level: 18, name: 'Beautifully Spelled', giver: 'hester', ender: 'thrip', weight: 0.6,
    text: 'My Tom\'s with the Ninth. He writes every week. Look, that\'s his latest, "the men are in excellent spirits". Isn\'t that nicely put?\n\nTom couldn\'t spell "men". The schoolmaster used to send his slate home to me as a curiosity. And now it\'s all commas.\n\nI\'m not complaining. I\'d just like to know who\'s been teaching him, so I can thank them. It has the Letter Office stamp on, that\'s in Dawnhold, at the guildhall. Would you ask, if you\'re going up that way?',
    wait: 'Over the bridge, then north, and in at the gate. Ask for letters. Don\'t let him see it\'s about something.',
    done: 'Oh. Mrs. Pole. Yes, of Fairlode. I\'m sorry, is there something wrong with it? Is it the commas?\n\nI expect it\'s, I expect there\'s a schoolmaster in his company. That would be it. They do get up classes. Would you tell her he\'s working very hard? You needn\'t tell her I went red. It\'s the stove.',
    goals: [see('Ask at the Letter Office')], pay: { goods: { victory_pie: 2, potion: 1 } },
  },
  unstamped: {
    level: 19, name: 'Not Enough Postage', giver: 'lark', after: ['spelled'],
    text: 'So there\'s an elm, right, north-west, up on the rise, big ugly thing, and if you can\'t afford the penny you nail your letter to it, and somebody going north is meant to take it along. My gran did it. It\'s a nice idea. It\'s a stupid idea, nobody\'s going north, but it\'s nice.\n\nOnly I rode past and there\'s hundreds, and nobody\'s taken any, and the crows have started on them. I can\'t stop, I\'m on the clock. Could you pull seven? I\'ll put them in with mine and say I miscounted.',
    wait: 'Pull the nail, not the letter. I know it sounds obvious. I\'ve got half of one here that says "Dear".',
    done: 'Right, so I know you\'re not meant to read them. I read them.\n\nThere\'s one from a kid, one\'s from a man about a cow, and there\'s this lady who\'s written to her son every week, same as my regulars do. But she never once asks when he\'s coming home. None of them do. You\'d ask that, wouldn\'t you? It\'s the first thing you\'d ask.',
    goals: [use('nailed_letter', 7, 'Letters taken down', 'letter_elm')], pay: { gear: ['wrists', 'head'] },
  },
  postmistress: {
    level: 20, name: 'The Second Post', giver: 'lark', after: ['unstamped'], hard: true, weight: 1.6,
    text: 'Three bags! Three since harvest. I\'m going flat out along the ridge and it goes dark, and I think, that\'s a cloud, and the cloud takes the bag off my shoulder and leaves me sitting in a hedge.\n\nShe\'s got a nest up by the elm made out of post. I saw it. It\'s massive, it\'s all envelopes. She sits in it and she pulls one out and looks at it with one eye. Then she eats it or she tucks it in.\n\nShe comes straight down, so look for the shadow. And cover your ears after. Get me the bags. I had to fill in a form for each one!',
    wait: 'Highest bit, by the elm. If you\'re standing on somebody\'s birthday greetings, you\'re there.',
    done: 'You\'re joking. All three? And they\'re dry!\n\nI had a look at the ones she\'d kept, the ones she was sitting on. They\'re all from the front. She\'d torn up all the others, but not those. D\'you think they smell different? They do, a bit. They smell like the Letter Office. Ink and that peppermint he has.',
    goals: [kill('postmistress', 1, 'The Postmistress slain', 'letter_elm')], pay: { gear: ['trinket', 'weapon'], rarity: 'rare' },
  },
  same_hand: {
    level: 20, name: 'Comparison of Hands', giver: 'crabbe', after: ['spelled'],
    text: 'This court has received a complaint of forgery. It came by the ordinary post, unsigned, and it accuses nobody. It says "please look into the letters". It is in a very good hand, and the writer has gone over the word "please" twice.\n\nI require specimens. If a letter from the front is a true document, no two men will form their letters alike. Go to Mrs. Dunstan in the Drip, and to Mrs. Rooke at Long Quern, and ask each to lend one. You will be courteous. You will not say what I suspect, and you\'ll remember that I haven\'t said it.',
    wait: 'Two specimens, from two households who have never met. I shall know in a minute.',
    done: 'Give them here. Yes. The tail on the G. A small hesitation before each surname, do you see, where he has looked something up.\n\nOne man. If it\'s one man for these it is one man for all of them, and that\'s four thousand a month. When does he sleep?\n\nI\'ll need to know how it\'s done before I ask who. The paper, to begin with. Nobody sells that much paper. Try the bleachfields.',
    goals: [ask('merrial', 'Ask Merrial Dunstan', 'You can borrow Tuesday\'s. I\'d want it back. He says he\'s got a good place by the stove.\n\nHe never felt the cold, my Rob. It was me that did.'), ask('annis', 'Ask Annis Rooke', 'Take that one. No, not that one, that\'s the one about my hands. Take the one about the weather.\n\nIf he\'s done something wrong, you can tell him I\'ll be very angry. Tell him in those words, he\'ll know I\'m still here.')], pay: { gear: ['ring', 'neck'] },
  },
  whose_shirt: {
    level: 21, name: 'Linen Rag, Best White', giver: 'purl', after: ['same_hand'],
    text: 'Paper\'s rag, my love, did nobody tell you? You take linen, you rot it, you beat it, you lay it out. The better the shirt, the better the sheet. This is lovely stuff that\'s coming in. Army issue. I bleach it and the mill has it.\n\nWhat I can\'t get used to is there\'s so much of it. You\'d think they\'d want them back.\n\nCut me six bales, will you? I\'ve got spiders all over the tenter frames, and I can\'t get near. Have a look at the collars while you\'re in there. I always look.',
    wait: 'Mind the vats. They used to only bubble.',
    done: 'Red thread. They\'re all named. There\'s a woman\'s done hers in little flowers.\n\nSo they come down the river as shirts, and I do them, and they go up to the Letter Office as paper. And then off home by the post.\n\nI\'ve washed for this city for thirty years. I\'d like to think I\'d have said something, if I\'d let myself add it up. Give me that one, that\'s got a mend.',
    goals: [use('rag_bale', 6, 'Bales gone through', 'bleachfields')], pay: { gear: ['chest', 'shoulders'] },
  },
  the_list: {
    level: 22, name: 'Goods in Transit', giver: 'thrip', after: ['whose_shirt'], weight: 0.8,
    text: 'It was me that wrote to the Justice. I\'m sorry. I couldn\'t think how else to be asked.\n\nThey sent it three winters ago, one list, by a rider who\'d slept in a ditch. "Please notify." There\'s a form for it, with a gap for the name. I took the first one, a Mr. Abel, and I wrote "Dear Mother", and I thought, I\'ll do the notice tomorrow.\n\nI can\'t have it in the room with me. I gave it to Mr. Skeat, at the old Customs House, where the waters meet. He\'s the only person I know who would never look at a thing merely because it was there.',
    wait: 'He\'ll want to know if it\'s dutiable. Say it isn\'t. I don\'t think it is.',
    done: 'There they are. I\'d forgotten how small he wrote. There isn\'t a mark on it, look, except where I\'ve cried on the D\'s.\n\nFour thousand one hundred and twelve. I do them all, once a month. I know who\'s got a cough. I made up a dog for the Third Company.\n\nDo you know what I waited for? One of them to write back and say, when\'s he coming home? I had an answer ready. I never needed it. Nobody\'s asked. I thought they simply hadn\'t noticed.',
    goals: [ask('skeat', 'Ask Horatio Skeat for the parcel', 'Item: one list, folded, rec\'d from a clerk in distress. Held pending duty. I did not open it. I weighed it.\n\nIt\'s on the high side, for paper. I made a note of that.'), see('Take it back to Aubrey Thrip')], pay: { gear: ['ring', 'wrists'] },
  },
  last_letter: {
    level: 24, name: 'Dear Mother', giver: 'hester', ender: 'thrip', after: ['true_roll'],
    text: 'It was the second letter. I\'d like you to know that, since you went to such trouble. In the first there was a bit about soup, and I thought, well, maybe. But in the second he said thank you for the socks. Tom! He never thanked me for a sock in his life.\n\nI didn\'t tell anybody. I thought I was the only one, and everybody else had a boy.\n\nI\'ve got a favour to ask that young man. I can\'t write. Would you ask him if he\'d do one more? He\'ll know what kind. I want the one where he says goodbye.',
    wait: 'He needn\'t put in commas. Not for this one.',
    done: 'She did know. They all did, didn\'t they? They\'ve been round. They\'ve been queuing since morning, all down the steps, and nobody\'s shouted. A man brought me a pear.\n\nThey all want the same thing. Four thousand, I should think. I\'ve done Mrs. Pole\'s. I spelled it the way he would have.\n\nWould you take the lamp with you, when you go? It\'s light enough. I think I\'ll just write till I\'m done.',
    goals: [see('Ask Aubrey Thrip')], pay: { gear: ['neck', 'trinket'] }, weight: 0.8,
  },
};
