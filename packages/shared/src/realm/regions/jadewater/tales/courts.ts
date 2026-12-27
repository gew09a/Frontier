import { by, collect, explore, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The divers, the stone sweepers, and a table that has been laid for two hundred years. Levels 27 to 29. */
export const COURTS: Readonly<Record<string, TaleDraft>> = {
  how_long: {
    page: 5, level: 27, name: 'Keep Counting', giver: 'cassia', after: ['off_what'],
    text: 'Thirty-one. My brother went down at first light. Thirty-two. A good diver does four minutes. I count, so that they\'ve something to come up to.\n\nIt wasn\'t this morning. I know. Thirty-nine. Haul in the five lines by the Sunken Courts. Forty.',
    calls: 'Was one of them heavy? Forty-one!',
    wait: 'Six hundred and eight. Were they heavy? Six hundred and nine.',
    done: 'This one\'s his. Fourteen. It\'s not cut. Somebody\'s untied him, and finished off the rope, so it wouldn\'t fray.\n\nAnd there\'s the same knot on your tag. Sixteen. So somebody down there has hands. Ask Lew. Seventeen. He\'s seen them sweep.',
    goals: [use('dive_line', 5, 'Lines hauled in', 'courts')], pay: { gear: ['wrists', 'legs'] },
  },
  pairs: {
    level: 28, name: 'Matched Pairs', giver: 'dibber', after: ['how_long'],
    text: 'Eyes, friend. There\'s these big stone fellows in the Courts, harmless as furniture, and they\'ve jade in the face. A matched pair, that\'s a house, with a garden.\n\nThey\'ve turned a bit lively since we started on them. Get me six.',
    calls: 'Go round behind! They swing at where you were!',
    wait: 'Matched, if you can manage it. Nobody wants two left ones. I\'ll take two left ones, but I\'ll sigh.',
    done: 'Oh, look at that. Pop them on the tray.\n\nThat\'s odd. I\'d have sworn I put them down facing me. No, they\'ve all turned back. What\'s over there? It\'s only the lake.\n\nHand me that cloth. What they can\'t see, hm? That\'s the trade, friend.',
    goals: [collect(['court_ward', 'court_warden'], 6, 'Jade eyes', 'courts', 0.55)], pay: { gear: ['ring', 'neck'] },
  },
  put_back: {
    page: 6, level: 28, name: 'Green Side Out', giver: 'lew', after: ['how_long', 'pairs'],
    text: 'They sweep. The stone ones. Every night, the whole court, under water. We sold their eyes. Me too. Five pairs.\n\nNow they\'re blind. Got Abe. Got Little Dan. Bought these back. Cost me the boat. Get one on its knees. Put them in.',
    calls: 'Knees first! Then quick! Green side out!',
    wait: 'Knees first. Then quick.',
    done: 'Watched. From the rock. It got up. Went and found the broom.\n\nShowed it your tag. It looked. Held out its arm. Bent. Like this. Like there was a coat on it.\n\nNot guarding. Never were. That\'s the cloakroom.',
    goals: [useOn('Pair of Jade Eyes', 'Setting them in', 'weak', ['court_ward', 'court_warden'], 6, 'Wards given back their eyes', 'courts')], pay: { gear: ['shoulders', 'chest'] },
  },
  hostess: {
    level: 29, name: 'Is Everybody Comfortable', giver: 'cassia', after: ['put_back'], hard: true, weight: 1.8,
    text: 'Two. There\'s a table laid, down there. Three. The dead sit at it, and she goes round behind the chairs and asks is everybody comfortable.\n\nShe\'ll have asked Robin. Five. He\'s so polite. If he\'s there, tell me in one go. Six.',
    calls: 'Seven! Don\'t sit! Eight! Whatever she says, you\'re expected somewhere!',
    wait: 'Nine. Don\'t sit. Ten. Whatever she says to you, you\'re expected somewhere.',
    done: 'In a chair.\n\nNo, it\'s all right. All this time I thought it was the dark, and something on top of him. And it was a chair, and somebody asking him was he comfortable.\n\nTen million, four hundred thousand and six. What do people do now?',
    goals: [[explore('courts', 'The laid table', { at: by('courts', { want: 'shore', within: 150 }), r: 34 })], [kill('hostess', 1, 'The Hostess laid to rest', 'courts')]], pay: { gear: ['weapon', 'neck', 'legs'], rarity: 'rare' },
  },
};
