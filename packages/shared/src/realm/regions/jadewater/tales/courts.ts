import { by, collect, explore, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The divers, the stone sweepers, and a table that has been laid for two hundred years. Levels 27 to 29. */
export const COURTS: Readonly<Record<string, TaleDraft>> = {
  how_long: {
    level: 27, name: 'Keep Counting', giver: 'cassia',
    text: 'Thirty-one. My brother went down at first light. Thirty-two. Perrin. A good diver does four minutes, that\'s two hundred and forty, and I count out loud so that they\'ve something to come up to. Thirty-four.\n\nIt wasn\'t this morning. I know it wasn\'t this morning. But I\'ve not stopped, and if I stop, then he\'s been down there for however long it is. Thirty-nine.\n\nThere are five lines still tied off by the Sunken Courts. Haul them in for me. One\'s his. Forty-one.',
    wait: 'Six hundred and eight. Were they heavy? Six hundred and nine.',
    done: 'Twelve. This one\'s worn through. Thirteen. That\'s a crab.\n\nThis is his. Fourteen. Look at the end of it. It\'s not cut. That\'s a knot. Somebody\'s untied him, and then they\'ve finished off the rope so that it wouldn\'t fray. Sixteen. We don\'t tie that one. I\'ve never seen that one. So there\'s somebody down there with hands. Seventeen.',
    goals: [use('dive_line', 5, 'Lines hauled in', 'courts')], pay: { gear: ['wrists', 'legs'] },
  },
  pairs: {
    level: 28, name: 'Matched Pairs', giver: 'dibber', after: ['how_long'],
    text: 'Eyes, friend. Everybody\'s after eyes. There\'s these big stone fellows in the Courts, they used to stand about with a broom, harmless as furniture, and they\'ve jade in the face. One\'s a nice little piece. A matched pair, that\'s a house, with a garden.\n\nThey\'ve turned a bit lively since we started on them. It isn\'t personal! They can\'t see who you are. Get me six. Go round behind, they swing at where you were.',
    wait: 'Matched, if you can manage it. Nobody wants two left ones. I\'ll take two left ones, but I\'ll sigh.',
    done: 'Oh, look at that. You could get lost in that one. Pop them on the tray.\n\nThat\'s odd. I\'d have sworn I put them down facing me. Turn that one round again, would you? No. No, they\'ve all gone back. What\'s over there? It\'s only the lake.\n\nHand me that cloth. There we are. What they can\'t see, hm? That\'s the trade, friend. That\'s all the trade there is.',
    goals: [collect(['court_ward', 'court_warden'], 6, 'Jade eyes', 'courts', 0.55)], pay: { gear: ['ring', 'neck'] },
  },
  put_back: {
    level: 28, name: 'Green Side Out', giver: 'tobit', after: ['pairs'],
    text: 'Sold eyes. Me too. Eleven pairs.\n\nThey swept. Before. Every night, the whole court, under water. Swept round us. Very careful. Now they\'re blind. They sweep what they bump into. Got Marsh. Got Little Dan.\n\nBought these back. Cost me the boat. Get one on its knees. Put them in. Green side out.',
    wait: 'Knees first. Then quick.',
    done: 'Watched. From the rock. It got up. Looked at its hands. Went and found the broom.\n\nI thought they were guarding something. That\'s why I didn\'t mind. You\'d think, stone fellow, something behind him, fair game. There\'s nothing behind them. They were told somebody\'d be back. They were keeping it nice.',
    goals: [useOn('Pair of Jade Eyes', 'Setting them in', 'weak', ['court_ward', 'court_warden'], 6, 'Wards given back their eyes', 'courts')], pay: { gear: ['shoulders', 'chest'] },
  },
  hostess: {
    level: 29, name: 'Is Everybody Comfortable', giver: 'cassia', after: ['put_back'], hard: true, weight: 1.8,
    text: 'Two. The stone ones have gone quiet, Tobit says. Three. So somebody could get down as far as the table. The deep divers talk about it, when they\'ve had a drink. There\'s a table laid. Five. There are people at it, they\'ve been at it since the builders left, and she goes round behind the chairs and asks is everybody comfortable.\n\nShe\'ll have asked Perrin to sit down. Seven. He\'s so polite. Our mother brought us up to be so polite. Go and see. If he\'s there, tell me that he\'s there, and tell me in one go. Eight.',
    wait: 'Nine. Don\'t sit. Ten. Whatever she says to you, you\'re expected somewhere.',
    done: 'In a chair.\n\nNo, it\'s all right. I\'m glad it was a chair. I thought he was under something. All this time I thought it was the dark, and something on top of him, and it was a chair, and somebody asking him was he comfortable.\n\nTen million, four hundred thousand and six. That\'s a silly place to stop. What do people do now? What do you do, when you\'re not?',
    goals: [[explore('courts', 'The laid table', { at: by('courts', { want: 'shore', within: 150 }), r: 34 })], [kill('hostess', 1, 'The Hostess laid to rest', 'courts')]], pay: { gear: ['weapon', 'neck', 'legs'], rarity: 'rare' },
  },
};
