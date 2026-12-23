import { by, defend, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The Named Wood, where every tree is somebody, and what a lamp in Dawnhold is burning. Levels 16 to 18. */
export const PLANTED: Readonly<Record<string, TaleDraft>> = {
  a_good_spot: {
    level: 16, name: 'Within Talking Distance', giver: 'yarrow', after: ['notice'], weight: 0.9,
    text: 'This is Corm. He\'s not heavy. He was eighty-eight. Some of him\'s in the box, and the rest of him\'s a quince, that\'s the sapling, carry it by the pot and never by the stem.\n\nHe wants to be by his mother. There\'s a hornbeam in the Named Wood that says Adela on it, down past Mossmouth, where the ferns stop. Find him a spot within talking distance, and firm him in with your heel. You\'ll feel rude. He won\'t mind it, he was a cobbler.',
    wait: 'If it\'s raining, that\'s good. If it isn\'t, wait a minute.',
    done: 'So they can talk now. They never did, not for thirty rings, it was over a wedding, and I believe a goat. They\'ve time.\n\nYou\'ve got a face on you. What did you see down there? Taps. In the Named Wood? No. No, you\'ll have been looking at something else. Nobody\'d do that. You would have to walk past the names.',
    goals: [use('open_ground', 1, 'Corm planted by his mother', 'named_wood')], pay: { gear: ['neck', 'feet'] },
  },
  family_taps: {
    level: 16, name: 'Eye Level', giver: 'yarrow', after: ['a_good_spot'],
    text: 'I went and looked. I took my hat off going in, the same as always, and I walked along, and it was my hat I was thinking about. How silly I must look, holding it.\n\nThere\'s forty-one of them tapped. I\'ve forty-one doors to knock at tonight. I\'d like to be able to say it\'s been seen to. Pull six for me, and I\'ll do the rest when my hands are steadier.\n\nThere\'ll be men there who\'ll say it\'s only a tree. Each one\'s got a tin on it, with a name, at eye level. Ask them to read it to you first.',
    wait: 'Turn it to the left. They squeak.',
    done: 'Put them in the bowl here. Such small things.\n\nThis one was in my mother. I\'d it in my hand just now, and do you know what I thought? I thought, was she any good? Did she burn bright? God help me. She\'d have laughed till she had to sit down.',
    goals: [use('family_tap', 6, 'Taps pulled', 'named_wood'), kill('tapper', 6, 'Tappers shown the names', 'named_wood')], pay: { gear: ['shoulders', 'chest'] },
  },
  grandfather: {
    level: 17, name: 'You Only Get the One', giver: 'yarrow', after: ['family_taps'], weight: 1.3,
    text: 'There\'s a tree in there without a tin. He\'s the first who was ever planted, and he was old then. We say the Grandfather. The bargain was that if we were ever in real trouble, one of us could go and knock, and he\'d be bound to answer. But only the once.\n\nSo every reeve we\'ve had has said, is this it? Is this bad enough? And it never quite was. I don\'t believe Oda\'s even asked herself, and I don\'t care for that.\n\nKnock at the root. Then stand there. They\'ll come and tell you to move along.',
    wait: 'Don\'t say what you want. He\'ll know what. It\'s whether, that\'s the question.',
    done: 'You\'ve a lump coming up, there. Was that them? That was him?\n\nAn acorn. Take what falls. Well, that\'s all he\'s ever been known to say. But it\'s a poor year. There\'s no mast on any oak between here and the sea, I\'ve been up and looked. So he\'s had that one put by. And it\'s warm, feel.\n\nI\'d call that being spoken to. I\'ll find it a pot.',
    goals: [defend('grandfather_root', [['tapper', 'tapper'], ['tapper', 'company_shot'], ['tapper', 'cooper']], 17, 'Stood there till he answered', 'named_wood')], pay: { gear: ['trinket', 'ring'] },
  },
  good_evening: {
    level: 18, name: 'Say Good Evening', giver: 'hew', after: ['family_taps'], weight: 0.8, minLevel: 17,
    text: 'My gran was a beech. Third from the gate. They had forty gallons out of her, Yarrow\'s seen the book, and it says where they went. There\'s a town in Dawnreach, out east down that road, where the rivers come in. She\'s in the lamp by the gate.\n\nI don\'t want anything done. You can\'t pour it back. Only if you\'re over that way and it\'s getting dark, stop, and say good evening. She was very particular about good evening.',
    wait: 'You don\'t have to stay long. She never knew what to say to people either.',
    done: 'What\'s it look like?\n\nYellow. She had a yellow shawl. And you could see the step by it, and there were folk going home.\n\nThere were nine of us. She\'d stand in the door with a candle till the last one was in, and count heads. She\'d not think much of how she got there. But I\'d say she\'d stay on for that.',
    goals: [{ t: 'explore', area: 'moss_gate', at: by('dawnreach_town'), r: 70, label: 'The lamp at the gate in Dawnreach' }], pay: { gear: ['back', 'neck'] },
  },
};
