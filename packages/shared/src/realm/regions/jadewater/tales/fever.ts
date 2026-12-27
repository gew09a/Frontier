import { ask, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** People who fall asleep in the wood, and who has been writing home for them. Levels 28 to 30. */
export const FEVER: Readonly<Record<string, TaleDraft>> = {
  bitterbark: {
    level: 29, name: 'It Starts With a Nap', giver: 'blount', after: ['listen'],
    text: 'Can you climb? Good, you\'re hired. People sit down in the wood south of here, because it\'s warm, and they don\'t wake up.\n\nBitterbark makes them swallow, and then I can feed them. Seven strips. If it seems a nice place, bite your tongue.',
    calls: 'I mean with your teeth!',
    wait: 'Grey, smooth, and it smells of cellar. If your lips go numb, that\'s the right one.',
    done: 'Good, it\'s wet inside. Hold his head for me. There, he\'s swallowed. That\'s a week you\'ve given him.\n\nI asked the Company for mattresses. They couldn\'t see their way to it, they said, with the season so nearly over.',
    goals: [use('bitterbark', 7, 'Strips of bitterbark', 'drowsing_wood')], pay: { gear: ['hands', 'back'] },
  },
  moth_dust: {
    page: 8, level: 29, name: 'The Same Dream', giver: 'blount', ender: 'percy', after: ['listen', 'bitterbark'],
    text: 'Eleven sleepers, and one dream. They\'ve come to fetch somebody, they\'re asked for a ticket, and it\'s at home. It comes off the moths.\n\nBrush six. Show Percy the jars, up the road. He did the Company\'s sums. Who\'d pay to keep a guest?',
    calls: 'Don\'t breathe in! I\'ll say that to the next one too!',
    wait: 'Don\'t breathe in. I know I\'ve said that. I\'ll say it to the next one too.',
    done: 'You\'ve brought me dust? In jars? How many? No. Don\'t tell me, I\'d only enter it.\n\nDoctor Blount asks who\'d pay to keep a guest. Oh dear. I\'ve an awful feeling that I have seen the invoice.',
    goals: [useOn('Glass Jar', 'Brushing off the dust', 'dead', ['fever_moth'], 6, 'Wings brushed', 'drowsing_wood')], pay: { gear: ['head', 'wrists'] },
  },
  commas: {
    level: 29, name: 'Third Row', giver: 'adela', after: ['bitterbark'],
    text: 'I am looking for Thomas Lorrimer. I am his wife. He writes on the first of every month, lovely letters.\n\nThe doctor says that I should sit down. There are crosses by the wood. Would you ask her? And then would you read them?',
    calls: 'He\'ll be in the third row, I expect! He never cared to sit at the front!',
    wait: 'He\'ll be in the third row, I expect. He never cared to sit at the front.',
    done: 'Third row. Yes. Thank you.\n\nThomas never used a comma in his life. And then there came a letter with eleven of them, and it asked after my mother\'s knee.\n\nI\'ve known for four years. I came to see who it was. Does she take sugar?',
    goals: [[ask('blount', 'Ask Doctor Blount', 'Third row. Four years ago. He\'d asked me to write that he\'d be late, so I wrote, and she wrote back. She\'d knitted him something. I thought, one more, and then I\'ll tell her.')], [use('fever_cross', 5, 'Names read', 'drowsing_wood')]], pay: { gear: ['ring', 'back'] },
  },
  grey_lullaby: {
    level: 30, name: 'Something Rude', giver: 'blount', after: ['moth_dust'], hard: true, group: 2, weight: 1.8,
    text: 'Thirty cases, and every one of them was picked up by the same hollow. There\'s a moth in it. I took her for a tarpaulin.\n\nShe beats her wings, and the others go off and drink. Take somebody who\'s willing to kick you.',
    calls: 'When she starts to hum, sing something rude! I\'m serious!',
    wait: 'When she starts to hum, sing something rude. I\'m serious. It\'s the only thing in my notes that\'s underlined twice.',
    done: 'Bed four has opened his eyes. He asked for eggs.\n\nI had to go outside. Six years of training, and nobody ever told me what to do if one of them asks for eggs. Otho\'s gone to see if there\'s a mule.',
    goals: [kill('grey_lullaby', 1, 'The Grey Lullaby slain', 'drowsing_wood')], pay: { gear: ['weapon', 'head', 'trinket'], rarity: 'rare' },
  },
  at_home: {
    level: 31, name: 'It Goes Up at the End', giver: 'otho', ender: 'yssa', after: ['moth_dust'], weight: 0.7,
    text: 'They talk, you know. Bed two says it, and then bed six. It goes up at the end. I think it\'s a question.\n\nMr. Kesh says to ask the lady at the last wet stone. I\'m not allowed that far. Will you?',
    calls: 'You have to go up at the end! Otherwise it\'s just a noise!',
    wait: 'You have to go up at the end. Otherwise it\'s just a noise.',
    done: 'My great-grandmother talked like that. "Is it raining at home?" And then a name. Don\'t say it. It\'s been scratched off everything over here.\n\nIn their sleep? All of them? Then he\'s still asking. Oh, the poor man.',
    goals: [see('Find the lady at the wet stone')], pay: { goods: { potion: 3, swift: 2 } },
  },
  jar_of_dust: {
    level: 31, name: 'There Is No Law About Dust', giver: 'yssa', ender: 'otho', after: ['at_home'], weight: 0.8,
    text: 'You don\'t take a question like that off a child and give nothing back. What does he want for it?\n\nDust? We\'ve a law about most things, and not about that. Four scoops, then, from my side. Take my jar.',
    calls: 'Put the lid on before you go back over! He\'s got mud!',
    wait: 'Put the lid on before you go back over. Or you\'ll have brought him mud, and he\'s got mud.',
    done: 'Is that it? It\'s so quiet. Look, it just lies there, and then if you blow. Oh! Oh, that\'s brilliant. It\'s in my nose!\n\nBed four said the thing he missed most was how you can see a cart coming before you can hear it.',
    goals: [use('dry_ground', 4, 'Scoops of dust', 'last_wet_stone')], pay: { gear: ['trinket', 'feet'] },
  },
};
