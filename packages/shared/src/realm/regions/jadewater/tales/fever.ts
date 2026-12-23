import { ask, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** People who fall asleep in the wood, and who has been writing home for them. Levels 28 to 30. */
export const FEVER: Readonly<Record<string, TaleDraft>> = {
  bitterbark: {
    level: 28, name: 'It Starts With a Nap', giver: 'verity',
    text: 'Can you climb? Can you tell a grey tree from a grey tree with a snake on it? Good, you\'re hired.\n\nThey sit down in the wood south of here because it\'s warm, and somebody finds them with a smile on. They don\'t wake up. They don\'t die, either, not for months. Bitterbark makes them swallow, and if they swallow, I can feed them. Seven strips. Peel from the bottom. And if you catch yourself thinking what a nice place it is, bite your tongue. I mean with your teeth.',
    wait: 'Grey, smooth, and it smells of cellar. If your lips go numb, that\'s the right one.',
    done: 'Good, it\'s wet inside. Hold his head for me. No, underneath, like a cup. There, he\'s swallowed. That\'s a week you\'ve given him.\n\nI asked the Company for eleven mattresses and a case of this in bottles. They sent me the most civil letter. They couldn\'t see their way to it, they said, with the season so nearly over.',
    goals: [use('bitterbark', 7, 'Strips of bitterbark', 'drowsing_wood')], pay: { gear: ['hands', 'back'] },
  },
  moth_dust: {
    level: 29, name: 'The Same Dream', giver: 'verity', after: ['bitterbark'],
    text: 'Everybody tells me it\'s the damp. It\'s always the damp! If it was the damp then all of Verdance would be asleep. It\'s the ones with grey on the collar.\n\nIt\'s moths. They drink at the eyes. I\'ve seen it, I threw a chair. Now I want to know what\'s on the wings. Here\'s a jar. Knock one down and brush it before it blows away, you\'ve about a minute. Six of them, and hold your breath while you\'re at it. I\'ve only the one bed left.',
    wait: 'Don\'t breathe in. I know I\'ve said that. I\'ll say it to the next one too.',
    done: 'I put a grain of it on my tongue. It\'s all right, I had Ansel standing by with a bucket.\n\nIt isn\'t poison. I dreamed. I was somewhere very dry and very bright, and I\'d left something behind at home, and I was so worried about it that I was running. In shoes that weren\'t mine.\n\nThey all have that dream. They carry it, sleeper to sleeper, the way bees do. I\'d like to know who had it first.',
    goals: [useOn('Glass Jar', 'Brushing off the dust', 'dead', ['fever_moth'], 6, 'Wings brushed', 'drowsing_wood')], pay: { gear: ['head', 'wrists'] },
  },
  commas: {
    level: 29, name: 'Third Row', giver: 'adela', after: ['bitterbark'],
    text: 'I am looking for Thomas Lorrimer. He has been five years with the Company, and I am his wife. He writes on the first of every month. They are lovely letters. In this one he says that the orchids are out.\n\nThe doctor tells me I should sit down, and have I eaten. People keep on asking me that. There is a place at the edge of the wood with crosses in it, I saw it from the cart. Would you ask her for me? And then would you go and read them. I shall wait here, I have a great deal to go through again.',
    wait: 'He\'ll be in the third row, I expect. He never cared to sit at the front.',
    done: 'Third row. Yes. Thank you.\n\nThomas never used a comma in his life. He wrote as though he were running for a coach. And then one March there came a letter with eleven of them, and it asked how my mother\'s knee was.\n\nI\'ve known for four years. I didn\'t come for Thomas. I came to see who it was. Does she take sugar, do you know? She looks as if nobody\'s asked.',
    goals: [[ask('verity', 'Ask Doctor Stroud', 'Third row. Four years ago, in March. He\'d asked me to write and say that he\'d be late, so I wrote, and then she wrote back. She\'d knitted him something. What would you have done? I thought, one more, and then I\'ll tell her.')], [use('fever_cross', 5, 'Names read', 'drowsing_wood')]], pay: { gear: ['ring', 'back'] },
  },
  grey_lullaby: {
    level: 30, name: 'Something Rude', giver: 'verity', after: ['moth_dust'], hard: true, group: 2, weight: 1.8,
    text: 'I\'ve worked it out on the wall there. Thirty cases, and every one of them was picked up within a stone\'s throw of the same hollow. There\'s a moth in it. I\'ve only ever seen her from behind. I took her for a tarpaulin.\n\nShe comes out at night and beats her wings, very softly, and all the others go off and drink. In the morning I\'ve a new patient. I need her gone. Don\'t go by yourself. You\'ll want somebody with you who\'s willing to kick you.',
    wait: 'When she starts to hum, sing something rude. I\'m serious. It\'s the only thing in my notes that\'s underlined twice.',
    done: 'Bed four has opened his eyes. He asked for eggs.\n\nI had to go outside. I\'m fine. It\'s only that it\'s nine years of training and five of turning people over, and nobody ever told me what to do if one of them asks for eggs. I haven\'t got any eggs! Ansel\'s gone to see if there\'s a mule.',
    goals: [kill('grey_lullaby', 1, 'The Grey Lullaby slain', 'drowsing_wood')], pay: { gear: ['weapon', 'head', 'trinket'], rarity: 'rare' },
  },
  at_home: {
    level: 30, name: 'It Goes Up at the End', giver: 'ansel', ender: 'oda', after: ['moth_dust'], weight: 0.7,
    text: 'I sit with them when the doctor has her hour. They talk, did you know? It\'s always the same thing. It isn\'t words, or not ours, but bed two says it and then bed six says it, so I learned it, like a song. It goes up at the end. I think it\'s a question.\n\nI said it to Mr. Kesh, and he dropped an egg. He said ask the lady at the last wet stone, down the road where it stops raining. I\'m not allowed that far. Will you? I\'ve written it down how it sounds.',
    wait: 'You have to go up at the end. Otherwise it\'s just a noise.',
    done: 'Who taught you that? Say it again. No, don\'t, not the last word, not out loud.\n\nMy great-grandmother talked like that. "Is it raining at home?" And then a name. We don\'t say that name. It\'s been scratched off everything, they\'d fine you a cup for it. So how does a boy in a wet country come by it?\n\nIn their sleep. All of them? Then he\'s still asking. Oh, the poor man.',
    goals: [see('Find the lady at the last wet stone')], pay: { goods: { potion: 3, swift: 2 } },
  },
  jar_of_dust: {
    level: 30, name: 'There Is No Law About Dust', giver: 'oda', ender: 'ansel', after: ['at_home'], weight: 0.8,
    text: 'What does the boy want for it? For the question. You don\'t take a thing like that off a child and give nothing back.\n\nDust. He wants dust? We\'ve a law about most things over here, and I\'ve just been through all of them, and there isn\'t one. Four scoops, then, from my side, where it\'s never once been wet. Take my jar for it. I\'ve carried it up here every night for six years to catch a drop or two. It\'s had nothing but dust in it the whole time, if I\'m honest.',
    wait: 'Put the lid on before you go back over. Or you\'ll have brought him mud, and he\'s got mud.',
    done: 'Is that it? It\'s so quiet.\n\nLook, it just lies there, and then if you blow. Oh! Oh, that\'s brilliant. It\'s in my nose! I\'m going to show bed four. He\'s from somewhere with a road, and he said the thing he missed most was how you can see a cart coming before you can hear it.',
    goals: [use('dry_ground', 4, 'Scoops of dust', 'last_wet_stone')], pay: { gear: ['trinket', 'feet'] },
  },
};
