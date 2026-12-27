import { by, defend, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The Named Wood, where every tree is somebody, and what a lamp in Dawnhold is burning. Levels 16 to 18. */
export const PLANTED: Readonly<Record<string, TaleDraft>> = {
  a_good_spot: {
    level: 16, name: 'Within Talking Distance', giver: 'yarrow', after: ['notice'], weight: 0.9,
    text: 'This is Corm. The rest of him\'s a quince, carry it by the pot.\n\nHe wants to be by his mother. There\'s a hornbeam in the Named Wood, out west, that says Adela. Somewhere within talking distance.',
    calls: 'Firm him in with your heel! He won\'t mind it, he was a cobbler!',
    wait: 'If it\'s raining, that\'s good. If it isn\'t, wait a minute.',
    done: 'They never talked, not for thirty rings, it was over a wedding, and I believe a goat. They\'ve time now.\n\nYou\'ve got a face on you. It\'s the walk back, past the names. I do it with my eyes on my boots.',
    goals: [use('open_ground', 1, 'Corm planted by his mother', 'named_wood')], pay: { gear: ['neck', 'feet'] },
  },
  family_taps: {
    level: 16, name: 'Eye Level', giver: 'yarrow', after: ['notice'],
    text: 'There\'s forty-one of them tapped in the Named Wood. I\'ve forty-one doors to knock at tonight.\n\nPull six for me. There\'ll be men who\'ll say it\'s only a tree. Each one\'s got a name on.',
    calls: 'Turn it to the left! They squeak! And make them read the name first!',
    wait: 'Turn it to the left. They squeak.',
    done: 'Such small things. This one was in my mother.\n\nDo you know what I thought? I thought, was she any good? Did she burn bright? God help me. She\'d have laughed till she had to sit down.',
    goals: [use('family_tap', 6, 'Taps pulled', 'named_wood'), kill('tapper', 6, 'Tappers shown the names', 'named_wood')], pay: { gear: ['shoulders', 'chest'] },
  },
  grandfather: {
    level: 18, name: 'You Only Get the One', giver: 'wenna', after: ['clay'], minLevel: 18, weight: 1.3,
    text: 'There\'s the Grandfather, in the Named Wood. If we were ever in real trouble, one of us could knock, and he\'d have to answer. Only the once.\n\nI\'d call this trouble. Knock at the root, and stand there. They\'ll try to move you.',
    calls: 'Don\'t say what you want! He\'ll know what! It\'s whether, that\'s the question!',
    wait: 'Don\'t say what you want. He\'ll know what. It\'s whether, that\'s the question.',
    done: 'An acorn. Take what falls.\n\nBut there\'s no mast on any oak from here to the sea. So he\'s had that one put by. And it\'s warm, feel. That\'s being spoken to, that is. Right. Yarrow will have a pot.',
    goals: [defend('grandfather_root', [['tapper'], ['company_shot'], ['tapper']], 17, 'Stood there till he answered', 'named_wood')], pay: { gear: ['trinket', 'ring'] },
  },
  good_evening: {
    level: 18, name: 'Say Good Evening', giver: 'hew', after: ['family_taps'], weight: 0.8, minLevel: 17,
    text: 'My gran was a beech. They had forty gallons out of her. She\'s in the lamp by the gate of Dawnreach, a day east.\n\nOnly stop, if it\'s getting dark, and say good evening.',
    calls: 'You don\'t have to stay long. She never knew what to say to people either.',
    wait: 'You don\'t have to stay long. She never knew what to say to people either.',
    done: 'Yellow. She had a yellow shawl. And there were folk going home by it?\n\nThere were nine of us. She\'d stand in the door with a candle till the last one was in. I\'d say she\'d stay on for that.',
    goals: [{ t: 'explore', area: 'ringed_acre', at: by('dawnreach_town'), r: 70, label: 'The lamp at the gate in Dawnreach' }], pay: { gear: ['back', 'neck'] },
  },
};
