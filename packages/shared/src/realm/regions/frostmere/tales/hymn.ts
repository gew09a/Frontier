import { kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The Thankful, who came uninvited and are at the second hymn. Levels 33 and 34. */
export const HYMN: Readonly<Record<string, TaleDraft>> = {
  second_hymn: {
    level: 33, name: 'The Second Hymn', giver: 'lowe',
    text: 'Good afternoon! Lowe, relief preacher. I had a letter to say that this parish wanted a man, and here I am. It turns out the letter is two hundred and six years old. These things do get underneath other things.\n\nStill, there\'s a church, and it\'s full! I\'ve never had that. They\'re a little cold in their manner. They are on the second hymn. They began it on Tuesday.\n\nI don\'t like to interrupt. But if I knew which one it was, I could join in. There are hymn boards about in the snow. Would you bring me the numbers?',
    wait: 'If somebody hands you a book, take it, and say you\'re only looking.',
    done: 'A hundred and four, on every one. Let me see. "We Thank Thee for This Empty Land." Fourteen verses. "No hand but Thine, no hearth, no door, nor any man before."\n\nIt\'s rather fine. But it isn\'t so, is it? I\'ve been up that hill. There are steps in it that come to my chin, and they\'re worn in the middle.\n\nAnd they do sing it so very loudly. As if somebody had told them otherwise.',
    goals: [use('hymn_board', 5, 'Hymn boards read', 'stave_church')], pay: { gear: ['head', 'neck'] },
  },
  you_are_welcome: {
    level: 34, name: 'You\'re Welcome', giver: 'lowe', after: ['second_hymn'], weight: 1.1,
    text: 'I tried! I stood at the front and gave them "Good morning", and I was very nearly killed by a lady with a hymn book.\n\nBut I\'ve listened now, for nine days, and all it ever is is thank you. Fourteen verses, and again from the top. I thought of my aunt, who can\'t get off a doorstep. She says thank you, and one has to say the other thing back, or she starts afresh.\n\nI don\'t believe anybody ever has said it to them. They won\'t hear you while they\'re on their feet. But when one is down, lean over and say, "You\'re welcome." Clearly. My aunt is deaf as well.',
    wait: 'As if you meant it. I found that if I thought of somebody I liked, it went quite well.',
    done: 'It\'s thinner! The altos have gone altogether. One of the ones at the back said "Oh", quite distinctly, and lay down in the pew with her hat over her face.\n\nI ought to say, I\'m not certain that we had the right. It isn\'t my land. I\'ve been saying "you\'re welcome" on behalf of, well, somebody. I do hope that somebody won\'t mind.',
    goals: [useOn('A Civil Answer', 'Saying "You\'re welcome"', 'dead', ['congregant', 'cantor'], 7, 'Parishioners answered', 'stave_church')], pay: { gear: ['waist', 'shoulders'] },
  },
  gall: {
    level: 34, name: 'Obliged to Nobody', giver: 'lowe', after: ['you_are_welcome'], hard: true, weight: 1.6,
    text: 'There\'s one who won\'t have it. I get as far as "you\'re", and he shouts me down. Preacher Gall. He founded the place. I\'ve been reading his book, it was in the vestry, under a person.\n\nFor as long as he\'s on his feet he will go on getting the others up. I\'ve never had to depose anybody. I believe there\'s usually a committee.\n\nHe wails. If you can stop him in the middle of it, do. I don\'t think he was interrupted once in his life, and I don\'t believe he\'d know what to do.',
    wait: 'He\'s the one who isn\'t sharing his book.',
    done: 'It\'s so quiet. One can hear the snow.\n\nI\'ve read his last page. "Smoke on the hill again, a great fire, and a great voice singing at its work. There are some among us who would go up and ask for wood. I have forbidden it. We shall be obliged to nobody."\n\nThat was in November. He wrote right through November. They could see it the whole time.\n\nI think I\'ll stay on. It\'s a small parish. But it\'s so nice to be the one who puts the kettle on.',
    goals: [kill('preacher_gall', 1, 'Preacher Gall interrupted', 'stave_church')], pay: { gear: ['chest', 'weapon', 'ring'], rarity: 'rare' },
  },
};
