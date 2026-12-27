import { ask, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who writes them. Levels 18 to 24. */
export const LETTERS: Readonly<Record<string, TaleDraft>> = {
  spelled: {
    page: 6, level: 21, name: 'Beautifully Spelled', giver: 'annis', ender: 'thrip', after: ['home'], weight: 0.6,
    text: 'There\'s a man in my kitchen who can\'t spell "kitchen". And I\'ve a hundred and fifty letters from him, and it\'s all commas.\n\nHe says he never sent one. They\'ve the Letter Office stamp on, up in Dawnhold. Would you ask who does? And show them Mrs. Pole\'s.',
    calls: 'Don\'t let him see it\'s about something!',
    wait: 'Through the hops, over the bridge, and in at the gate. Ask for letters. Don\'t let him see it\'s about something.',
    done: 'A letter? For the. But nobody has ever sent one back.\n\n"When are you coming home?"\n\nIs it the commas? I could leave out the commas. I\'m not red, it\'s the stove. Would you not leave that here, please? I shouldn\'t know which tray to put it in.',
    goals: [see('Ask at the Letter Office')], pay: { goods: { victory_pie: 2, potion: 1 } },
  },
  unstamped: {
    page: 3, level: 19, name: 'Not Enough Postage', giver: 'lark', after: ['roll_call'],
    text: 'North? There\'s no post goes north. You nail it to the elm, north-west, for somebody going up that way. Only there\'s hundreds, and the crows have started!\n\nCould you pull seven? I\'ll see what the others put on theirs.',
    calls: 'Pull the nail, not the letter! I\'ve got half of one here that says "Dear"!',
    wait: 'Pull the nail, not the letter. I\'ve got half of one here that says "Dear".',
    done: 'Right, so I know you\'re not meant to read them. I read them.\n\nThey\'ve all written about the weather. Not one of them asks him when he\'s coming home. It\'s the first thing you\'d ask! And yours is one line long, and it\'s that.\n\nThere\'s a Mrs. Rooke at Long Quern who gets hers the same day. Ask her where hers is.',
    goals: [use('nailed_letter', 7, 'Letters taken down', 'letter_elm')], pay: { gear: ['wrists', 'head'] },
  },
  postmistress: {
    level: 20, name: 'The Second Post', giver: 'lark', after: ['unstamped', 'whistle'], hard: true, weight: 1.6,
    text: 'It goes dark, and I think, that\'s a cloud, and the cloud takes the bag off my shoulder!\n\nShe\'s got a nest up by the elm, all envelopes. Three bags! I had to fill in a form for each one!',
    calls: 'She comes straight down, so look for the shadow! And cover your ears after!',
    wait: 'Highest bit, by the elm. If you\'re standing on somebody\'s birthday greetings, you\'re there.',
    done: 'All three? And they\'re dry!\n\nThe ones she was sitting on are all from the front. D\'you think they smell different? They do, a bit. They smell like the Letter Office. Ink and that peppermint he has.',
    goals: [kill('postmistress', 1, 'The Postmistress slain', 'letter_elm')], pay: { gear: ['trinket', 'weapon'], rarity: 'rare' },
  },
  same_hand: {
    level: 21, name: 'Comparison of Hands', giver: 'crabbe', after: ['spelled', 'dark_beacon'],
    text: 'This court has received a complaint. "Please look into the letters." The writer has gone over the word "please" twice.\n\nAsk Mrs. Dunstan in the Drip and Dame Isaura at the keep to lend me one each.',
    calls: 'You will not say what I suspect! And you\'ll remember that I haven\'t said it!',
    wait: 'Two specimens, from two households who have never met. I shall know in a minute.',
    done: 'The tail on the G. A small hesitation before each surname, where he has looked something up.\n\nOne man. For four thousand letters a month. When does he sleep? Nobody sells that much paper. Try the bleachfields.',
    goals: [ask('merrial', 'Ask Merrial Dunstan', 'You can borrow Tuesday\'s. I\'d want it back. He says he\'s got a good place by the stove.\n\nHe never felt the cold, my Rob. It was me that did.'), ask('isaura', 'Ask Dame Isaura Flint', 'Take the top one. He was a pupil. He has thanked me for a lesson, in very good order, with a semicolon.\n\nI never taught that boy a semicolon. I hit him with a stick. I thought that it was the war had done it.')], pay: { gear: ['ring', 'neck'] },
  },
  whose_shirt: {
    level: 21, name: 'Linen Rag, Best White', giver: 'purl', after: ['same_hand'],
    text: 'You want to know where a letter comes from, start with the paper. It\'s rag, my love, did nobody tell you? And this is lovely stuff. Army issue. You\'d think they\'d want them back.\n\nCut me six bales, will you? There\'s spiders. And look at the collars.',
    calls: 'Mind the vats! They used to only bubble!',
    wait: 'Mind the vats. They used to only bubble.',
    done: 'Red thread. They\'re all named. So they come down the river as shirts, and they go up to the Letter Office as paper. And then off home by the post.\n\nI\'d like to think I\'d have said something, if I\'d let myself add it up.',
    goals: [use('rag_bale', 6, 'Bales gone through', 'bleachfields')], pay: { gear: ['chest', 'shoulders'] },
  },
  the_list: {
    page: 7, level: 21, name: 'Goods in Transit', giver: 'thrip', after: ['spelled'], weight: 0.8,
    text: 'It was me. I\'m sorry. I do them all.\n\nThey sent the list three winters ago. "Please notify." I couldn\'t have it in the room with me. Mr. Skeat has it, at the old Customs House. Would you? I think that I\'d like to look somebody up.',
    calls: 'He\'ll want to know if it\'s dutiable! Say it isn\'t! I don\'t think it is!',
    wait: 'He\'ll want to know if it\'s dutiable. Say it isn\'t. I don\'t think it is.',
    done: 'Four thousand one hundred and twelve. I do them all, once a month. I know who\'s got a cough. Pole, T., that\'s page thirty-one.\n\nI waited for one of them to write back and say, when\'s he coming home? I had an answer ready. I\'ve had it ready for three years, and now I can\'t find it.',
    goals: [ask('skeat', 'Ask Horatio Skeat for the parcel', 'Item: one list, folded, rec\'d from a clerk in distress. Held pending duty. I did not open it. I weighed it.\n\nIt\'s on the high side, for paper. I made a note of that.'), see('Take it back to Aubrey Thrip')], pay: { gear: ['ring', 'wrists'] },
  },
  still_open: {
    page: 14, level: 24, name: 'Not to Be Written Down', giver: 'thrip', ender: 'amberveldt:lubin', after: ['last_letter'], weight: 0.6,
    text: 'There\'s one that I can\'t do. "Wessel, Haysend, the Amberveldt." They sent it back. They say that down there one doesn\'t write that sort of thing. One goes, and says it.\n\nI\'ve never said anything to anybody. Would you?',
    calls: 'And if you\'d sooner have hills, Jonquil says there\'s another war, in the Highmarch!',
    wait: 'South, till it\'s all hay. Tell the man at the gate.',
    done: 'Hob Wessel? Big ears? Owed me for a wooden leg.\n\nHOB WESSEL\'S DEAD! THREE YEARS AGO! NOBODY LIKED TO SAY!\n\nThere. That\'s how we do it here. They\'ll all come to their doors now, and shout back. You can have a cry yourself, if you want to. Hand your flint in first.',
    goals: [see('Say it at the gate of Haysend')], pay: { goods: { potion: 3, victory_pie: 2 } },
  },
  last_letter: {
    page: 13, level: 24, name: 'Dear Mother', giver: 'hester', ender: 'thrip', after: ['true_roll'], weight: 0.6,
    text: 'You needn\'t tell me what he looked like. You can tell me that he had his collar up.\n\nIt was the second letter I knew. He said thank you for the socks. Tom! Would you ask that young man for one more? The one where he says goodbye.',
    calls: 'He needn\'t put in commas! Not for this one!',
    wait: 'He needn\'t put in commas. Not for this one.',
    done: 'They all did, didn\'t they? They\'ve been queuing since morning, all down the steps, and nobody\'s shouted. A man brought me a pear.\n\nI\'ve done Mrs. Pole\'s. I spelled it the way he would have. I think I\'ll just write till I\'m done.',
    goals: [see('Ask Aubrey Thrip')], pay: { gear: ['neck', 'trinket'] },
  },
};
