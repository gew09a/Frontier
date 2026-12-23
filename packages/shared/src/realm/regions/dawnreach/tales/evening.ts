import { by, collect, explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The Evening Society, which meets at the old priory and never discusses it. Levels 20 to 24. */
export const EVENING: Readonly<Record<string, TaleDraft>> = {
  mislaid: {
    level: 20, name: 'A Small Forgetfulness', giver: 'lisle', ender: 'abney', weight: 0.9,
    text: 'One doesn\'t like to speak of it, so you will be good enough not to remember that I did.\n\nMy husband has mislaid our son. Not the boy himself. Our son is with the Ninth. My husband has mislaid that we had one. He asked me at breakfast whose room that was, at the end of the passage. He was perfectly cheerful. He\'s put his fishing things in it.\n\nHe goes out three evenings a week. There are cards, black, no name, the footmen on the Terraces carry them. I should like to see a few. And then speak to my cook. I find I can\'t.',
    wait: 'Black cards. The footmen are other people\'s. One would so much rather it weren\'t known I\'d had them hit.',
    done: 'She sent you to me, did she? Well, it\'s about time that somebody did.\n\nGive me those. "The pleasure of your company, and one lamp." It\'s always one lamp. He\'s taken nine out of this house since Michaelmas, and he comes home and he\'s hungry, he\'s happy, and there\'s less of him. I\'ve been cooking for that man for twenty years. He used to be frightened of geese. I told him so the other day. He laughed. He didn\'t know what I was talking about.',
    goals: [collect('footman', 5, 'Black cards', 'terraces', 0.55), see('Speak with Mrs. Abney')], pay: { gear: ['ring', 'wrists'] },
  },
  three_nights: {
    level: 21, name: 'Tuesdays, Thursdays, Saturdays', giver: 'abney', ender: 'noll', after: ['mislaid'],
    text: 'I followed the carriage. In my slippers, with a ladle. West over the river, up to the old priory, and there\'s forty carriages in the grass, and not one lit. Good families. I could\'ve told you who by their horses.\n\nThey go in with a lamp burning, and come out without it. I got as far as the wall. I didn\'t like how nice it smelled.\n\nYou go in. Stand in the garth, where the well was, and look about. There\'s lamps lying everywhere, and there\'s something tied on them. Read me three. Then take it to Noll Ember, he does the street lamps. If anyone knows about lamps, it\'s Noll.',
    wait: 'Don\'t let them give you anything to eat. That\'s not superstition. It\'s only that I know the caterer.',
    done: 'Let\'s see them. That\'s a good lamp. That\'s Fairlight\'s best, that is, there\'s weeks in that. You couldn\'t get tallow to hold so much as a headache. Who\'d put out a lamp with weeks in it?\n\nThere\'s writing. "The gate." "Her face when I told her." "Edmund."\n\nIt\'s not the lamp they\'re putting out, is it? They\'ve only used the lamp to hold it by.',
    goals: [[explore('cloister', 'The garth of the old priory', { at: by('cloister', 'se', 55, { want: 'flat', within: 40 }), r: 30 })], [use('dead_lamp', 3, 'Tags read', 'cloister'), see('Take the tags to Noll Ember')]], pay: { gear: ['neck', 'trinket'] },
  },
  tapers: {
    level: 21, name: 'Good Evening', giver: 'noll', after: ['three_nights'],
    text: 'There\'s some of them go about up there in a line, all with a lamp in their hand, and no light in it. I went up to one. I said good evening. She used to have the hat shop.\n\nIf you put out one thing you\'re lighter. If you put out ten you\'re happy. I think these ones went on. I think they put out the lot, and there was nobody left in there to say when.\n\nSo here\'s my taper. When you\'ve got one quiet enough to stand still, light it. The lamp. That\'s all. I\'ve done it all my life, it\'s always the same. You light it, and somebody goes "oh".',
    wait: 'Touch it to the wick and hold it there. Don\'t rush it. Say good evening first.',
    done: 'Seven! I saw them come down the hill. They weren\'t in a line. One had stopped to look at a cat.\n\nThe hat shop lady came by. She said, "My sister\'s dead." And I said, "Yes, I know, love." And she said, "I know it too," and she went on home. She was crying buckets. She\'d got her hat on right.',
    goals: [useOn('Noll\'s Taper', 'Lighting the lamp', 'weak', 'lamp_bearer', 7, 'Lamps lit again', 'cloister')], pay: { gear: ['chest', 'head'] },
  },
  vail: {
    level: 22, name: 'Any Objections', giver: 'addicott', after: ['tapers'], hard: true, weight: 1.6,
    text: 'I went to Alderman Vail about it. Who else would I go to, he\'s on the Watch Committee. I said, sir, there\'s respectable people being emptied up at that priory. He was so nice. He offered me a chair, he said he\'d see to it, he asked if there was anything I\'d be glad to be rid of myself.\n\nI\'ve been thinking about it since. That\'s what bothers me. There\'s a list.\n\nHe\'ll be up there tonight. I\'ve four constables and I sent them home, because all four of them asked me what it costs. So it\'s you.',
    wait: 'When he starts to speak, stop him. I mean it. I got as far as the door handle.',
    done: 'Did he say anything? They generally thank you.\n\nI found his lamp. He\'d only the one, on his own desk, and it was still burning. The tag says, "What we are doing here." He\'d got it all ready, and he never put it out. He\'d have been so much happier. I suppose somebody had to know where the matches were.',
    goals: [kill('vail', 1, 'Alderman Vail slain', 'cloister')], pay: { gear: ['weapon', 'shoulders', 'neck'], rarity: 'rare' },
  },
  sunken: {
    level: 22, name: 'One With Something Nice In It', giver: 'kezia', minLevel: 20,
    text: 'So they put them out down there at the priory, and then they\'ve got a dead lamp, haven\'t they, and they can\'t have it in the house, so there\'s a man brings them up here in a cart, and splosh.\n\nI fish them out! If you get it lit again while it\'s still wet, you can see what\'s in it, just for a second, like a face at a window. I\'ve had funerals. I\'ve had somebody falling off a roof. I had a wedding once, and I thought, who\'d throw that away? And then I saw who was at the back.\n\nI\'ve got a cramp. Would you do six? Along the edge will do, there\'s thousands.',
    wait: 'If your hand goes numb, that\'s normal. If it goes numb and somebody\'s holding it, let go.',
    done: 'Horrid. Horrid. That\'s a dog. Horrid. Oh, that one\'s just a man standing in a doorway with a hole in his hat. I get such a lot of those. It must be forty people threw him away.\n\nThis one! Look, quick! It\'s a kid eating a dumpling. Why would you throw that? He\'s so happy. He\'s got gravy on his chin.\n\nI\'m keeping that. I\'m putting it next to my bed.',
    goals: [use('sunken_lamp', 6, 'Lamps fished out', 'lampwater')], pay: { gear: ['waist', 'back'] },
  },
  hole_in_hat: {
    level: 23, name: 'Somebody Knocking', giver: 'kezia', after: ['sunken'], hard: true, weight: 1.6,
    text: 'You know that one I get so many of? The man in the doorway, with the hole in his hat? Well, he\'s out.\n\nI think it\'s because there\'s forty of him. If you throw a thing in once it stays down. But forty people all threw in the same man, on the same night, and I suppose they\'ve sort of run together. He\'s huge! He\'s all made of snow. He walks round the lake, and wherever there\'s a wall or a bit of a door he stops, takes his hat off, and he knocks.\n\nHe knocked at mine. He was ever so civil. I\'d have let him in, only it\'s a tent.\n\nDon\'t stand off from him, it\'s the cold all round him that gets you. Get in close.',
    wait: 'He says something, when he knocks. It\'s always the same three words. I put the pillow over my head.',
    done: 'He\'s gone? Did he say it? "Open the gate"? I\'d got it down as "over the gate". I thought he\'d lost a ball.\n\nThere was a lady stood on the road just now, in one shoe. She\'d walked here all the way from the city. She said she\'d suddenly remembered that somebody was at the door. I gave her my towel.',
    goals: [kill('gate_man', 1, 'The Man at the Gate let in', 'lampwater')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'rare' },
  },
  cloakroom: {
    level: 23, name: 'Matters Arising', giver: 'addicott', after: ['vail'], hard: true, group: 3, weight: 1.8,
    text: 'Vail was the deputy. I asked who the Chair is. I\'ve asked eleven people who sat in the same room as him, and they\'ve gone all smooth and said they really couldn\'t say.\n\nThe real business is below, in the Old Undercroft. There\'s a cloakroom, with a Mistress Pym. Keep hold of your things. She takes them off you, and I don\'t only mean your coat. And past her there\'s a committee of nine, that never had a disagreement. They do it all in one voice. Interrupt them, they can\'t stand it.\n\nTake people who\'d notice if you weren\'t you.',
    wait: 'Tell each other something before you go in. Something only you\'d know. Then ask, on the way out.',
    done: 'Nine of them. And Pym. She\'s had numbers on those hooks since before my mother was born.\n\nMy constables have come back in. They\'d like to be put on nights. I said, what\'s changed your mind? One of them said his dad had come home from work and asked where his brother was.',
    goals: [kill('pym', 1, 'Candour Pym stopped', 'cloister', { inside: 'undercroft' }), kill('unanimous', 1, 'The Unanimous divided', 'cloister', { inside: 'undercroft' })], pay: { gear: ['wrists', 'hands', 'waist'], rarity: 'rare' },
  },
  chair: {
    level: 24, name: 'Edmund', giver: 'lisle', after: ['cloakroom'], hard: true, group: 3, weight: 2.2,
    text: 'I\'m told there is a lamp with my son\'s name on it. I\'ve known that for some time. I have a card of my own, you see. I had it in my glove when we first spoke. I thought, if I went on Saturday, I needn\'t mind any more about Tuesday.\n\nI have decided that I\'d rather mind.\n\nNobody can tell you who sits in the Chair. He had himself put out first. It\'s the kind of thing one admires, until one thinks. He\'ll call on the members, and he\'ll make it very dark. Please go down there, and end it, and see that everything is lit. Everything. I know what I\'m asking for. So will they, by morning.',
    wait: 'He was afraid of moths. He was eleven before he\'d sleep with the window open. You see, I\'m practising.',
    done: 'All over the city. I sat at the window. First one house, and then along the whole hill, the lights going on, and people coming out on their steps in their nightclothes and looking at each other.\n\nHugh came down at four. He sat on the stairs. He said, "We had a boy, Honor." I said yes. He said, "Where is he?"\n\nWell. So now there are two of us to miss him. It is a great deal better than one.',
    goals: [kill('the_chair', 1, 'The Chair adjourned', 'cloister', { inside: 'undercroft' })], pay: { gear: ['chest', 'weapon', 'trinket'], rarity: 'rare' },
  },
};
