import { by, collect, explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The Evening Society, which meets at the old priory and never discusses it. Levels 20 to 24. */
export const EVENING: Readonly<Record<string, TaleDraft>> = {
  mislaid: {
    level: 22, name: 'A Small Forgetfulness', giver: 'lisle', ender: 'abney', after: ['the_list', 'dark_beacon'], weight: 0.9,
    text: 'My husband has mislaid our son. He asked me at breakfast whose room that was. He was perfectly cheerful.\n\nThe footmen on the Terraces carry black cards. Bring five, and speak to my cook. I find I can\'t.',
    calls: 'One would so much rather it weren\'t known I\'d had them hit!',
    wait: 'Black cards. The footmen are other people\'s. One would so much rather it weren\'t known I\'d had them hit.',
    done: '"The pleasure of your company, and one lamp." He\'s taken nine out of this house, and he comes home happy, and there\'s less of him.\n\nHe used to be frightened of geese. I told him so. He laughed. He didn\'t know what I was talking about.',
    goals: [collect('footman', 5, 'Black cards', 'terraces', 0.55), see('Speak with Mrs. Abney')], pay: { gear: ['ring', 'wrists'] },
  },
  three_nights: {
    level: 22, name: 'Tuesdays, Thursdays, Saturdays', giver: 'abney', ender: 'noll', after: ['the_list', 'dark_beacon'],
    text: 'He goes out of an evening with a lamp burning, the master, and he comes home happy, and there\'s less of him. So I followed the carriage, with a ladle.\n\nIt\'s the old priory, west. They go in with a light and come out without one. You go in, and read three of the tags. Then ask Noll Ember, he does the lamps.',
    calls: 'Don\'t let them give you anything to eat! I know the caterer!',
    wait: 'Don\'t let them give you anything to eat. That\'s not superstition. It\'s only that I know the caterer.',
    done: 'That\'s a good lamp, there\'s weeks in that. Who\'d put it out?\n\nThere\'s writing. "The gate." "The ninth of January." "Edmund." It\'s not the lamp they\'re putting out, is it? They\'ve only used the lamp to hold it by.\n\nSo somebody did tell them. They\'ve just had it seen to.',
    goals: [[explore('cloister', 'The garth of the old priory', { at: by('cloister', 'se', 55, { want: 'flat', within: 40 }), r: 30 })], [use('dead_lamp', 3, 'Tags read', 'cloister'), see('Take the tags to Noll Ember')]], pay: { gear: ['neck', 'trinket'] },
  },
  tapers: {
    level: 22, name: 'Good Evening', giver: 'noll', after: ['three_nights', 'dark_beacon'],
    text: 'They go about up there in a line, and no light in their lamps. One used to have the hat shop.\n\nHere\'s my taper. When you\'ve got one quiet enough to stand still, light it. Seven.',
    calls: 'Say good evening first! You light it, and somebody goes "oh"!',
    wait: 'Touch it to the wick and hold it there. Don\'t rush it. Say good evening first.',
    done: 'I saw them come down the hill. They weren\'t in a line. One had stopped to look at a cat.\n\nThe hat shop lady said, "My sister\'s dead." And I said, "Yes, I know, love." She was crying buckets. She\'d got her hat on right.',
    goals: [useOn('Noll\'s Taper', 'Lighting the lamp', 'weak', 'lamp_bearer', 7, 'Lamps lit again', 'cloister')], pay: { gear: ['chest', 'head'] },
  },
  vail: {
    level: 22, name: 'Any Objections', giver: 'addicott', after: ['tapers', 'dark_beacon'], hard: true, weight: 1.6,
    text: 'I told Alderman Vail that people are being emptied up at that priory. He asked if there was anything I\'d be glad to be rid of myself.\n\nMy constables asked me what it costs. So it\'s you.',
    calls: 'When he starts to speak, stop him! I got as far as the door handle!',
    wait: 'When he starts to speak, stop him. I mean it. I got as far as the door handle.',
    done: 'They generally thank you.\n\nI found his lamp. He\'d only the one, and it was still burning. The tag says, "What we are doing here." I suppose somebody had to know where the matches were.',
    goals: [kill('vail', 1, 'Alderman Vail slain', 'cloister')], pay: { gear: ['weapon', 'shoulders', 'neck'], rarity: 'rare' },
  },
  sunken: {
    level: 23, name: 'One With Something Nice In It', giver: 'kezia', after: ['walls'],
    text: 'There\'s a man brings the dead lamps up here in a cart, and splosh. If you light one while it\'s wet, you can see what\'s in it!\n\nI\'ve got a cramp. Would you do six? Along the edge.',
    calls: 'If your hand goes numb and somebody\'s holding it, let go!',
    wait: 'If your hand goes numb, that\'s normal. If it goes numb and somebody\'s holding it, let go.',
    done: 'Horrid. Horrid. That\'s a dog. That one\'s just a man in a doorway with a hole in his hat. I get such a lot of those.\n\nThis one! It\'s a kid eating a dumpling! Why would you throw that? I\'m putting it next to my bed.',
    goals: [use('sunken_lamp', 6, 'Lamps fished out', 'lampwater')], pay: { gear: ['waist', 'back'] },
  },
  hole_in_hat: {
    level: 23, name: 'Somebody Knocking', giver: 'kezia', after: ['sunken'], hard: true, weight: 1.6,
    text: 'That man with the hole in his hat? Well, he\'s out. Forty people threw him in, and they\'ve sort of run together. He\'s huge!\n\nHe goes round the lake and knocks at doors. He knocked at mine. It\'s a tent!',
    calls: 'Get in close! It\'s the cold all round him that gets you!',
    wait: 'He says something, when he knocks. It\'s always the same three words. I put the pillow over my head.',
    done: 'Did he say it? "Open the gate"? I\'d got it down as "over the gate". I thought he\'d lost a ball.\n\nThere was a lady on the road, in one shoe. She\'d suddenly remembered that somebody was at the door. I gave her my towel.',
    goals: [kill('gate_man', 1, 'The Man at the Gate let in', 'lampwater')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'rare' },
  },
  cloakroom: {
    level: 23, name: 'Matters Arising', giver: 'addicott', after: ['vail'], hard: true, group: 3, weight: 1.8,
    text: 'The real business is below, in the Undercroft. There\'s a Mistress Pym with a cloakroom. Keep hold of your things. And past her there\'s a committee of nine, that never disagreed.\n\nTake people who\'d notice if you weren\'t you.',
    calls: 'Interrupt them! They can\'t stand it!',
    wait: 'Tell each other something before you go in. Something only you\'d know. Then ask, on the way out.',
    done: 'She\'s had numbers on those hooks since before my mother was born.\n\nMy constables would like to be put on nights. I said, what\'s changed your mind? One of them said his dad had come home and asked where his brother was.',
    goals: [kill('pym', 1, 'Candour Pym stopped', 'cloister', { inside: 'undercroft' }), kill('unanimous', 1, 'The Unanimous divided', 'cloister', { inside: 'undercroft' })], pay: { gear: ['wrists', 'hands', 'waist'], rarity: 'rare' },
  },
  chair: {
    level: 24, name: 'Edmund', giver: 'lisle', after: ['cloakroom'], hard: true, group: 3, weight: 2.2,
    text: 'There is a lamp with my son\'s name on it. I have a card of my own, you see. I have decided that I\'d rather mind.\n\nPlease go down to the Chair, and end it, and see that everything is lit.',
    calls: 'He was afraid of moths, my son! You see, I\'m practising!',
    wait: 'He was afraid of moths. He was eleven before he\'d sleep with the window open. You see, I\'m practising.',
    done: 'The lights went on along the whole hill. Hugh sat on the stairs. He said, "We had a boy, Honor. Where is he?"\n\nSo now there are two of us to miss him. It is a great deal better than one.',
    goals: [kill('the_chair', 1, 'The Chair adjourned', 'cloister', { inside: 'undercroft' })], pay: { gear: ['chest', 'weapon', 'trinket'], rarity: 'rare' },
  },
};
