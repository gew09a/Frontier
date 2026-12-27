import { ask, defend, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The clerk, the sum, and two hundred and eleven shutters. Level 41. */
export const WINDOWS: Readonly<Record<string, TaleDraft>> = {
  arrears: {
    level: 41, name: 'One Word', giver: 'hesper', after: ['unopened', 'your_lamp_please'], hard: true, group: 3, weight: 2.2,
    text: 'Ansgar Pell was the only one of us who saw that something was owed. He\'s at the top of the Abbey stairs.\n\nShow him the lease. Make him read the word he got wrong. And mind what\'s behind him.',
    calls: 'He\'ll ask for your number! You may say Three! I\'ll answer for it!',
    wait: 'He\'ll ask for your number. You may say Three. I\'ll be answerable for it.',
    done: 'He read it out himself, and he put down the pen. A hundred and thirty-one years old. I don\'t know what I\'d have said. I\'ve done my own twenty-two years with a pot of wax.\n\nI\'ve sent for his pen. I want it kept.',
    goals: [kill('pell', 1, 'Ansgar Pell read the line', 'abbey_ground', { inside: 'unlit_abbey' }), kill('arrears', 1, 'The Arrears written off', 'abbey_ground', { inside: 'unlit_abbey' })], pay: { gear: ['chest', 'head', 'shoulders'], rarity: 'rare' },
  },
  open_shutters: {
    level: 41, name: 'Every One of Them', giver: 'hesper', after: ['unopened', 'nine_faces'], hard: true, group: 2, weight: 2.4,
    text: 'Not one chink. I\'ve said that all my life. Tonight it\'s all of them, and the lamp facing out.\n\nOpen six in the High Numbers. Then put the lamp in the last window, and stay till he\'s burnt down. Not blown out. Burnt.',
    calls: 'I\'ve got wax all under my nails! I shall never get it out!',
    wait: 'I\'ve got wax all under my nails. I shall never get it out.',
    done: 'They came up the street, all those hats. Every one to his own window. I had Alys. She put up her hand to the glass. And then they\'d both gone.\n\nThere\'s not a light in the town. And I can see my hand. Why?',
    goals: [[use('shutter', 6, 'Shutters opened', 'high_numbers')], [defend('last_window', [['snuffer', 'snuffer', 'evening_voice'], ['gloam_stalker', 'gloam_stalker', 'gloam_stalker'], ['masked', 'wickcutter'], ['lantern_eater', 'soot_moth']], 41, 'He burned right down', 'high_numbers')]], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 42 },
  },
  ellis: {
    level: 41, name: 'Ellis', giver: 'annis', after: ['open_shutters'], weight: 0.9,
    text: 'You\'ve still got his lamp. I couldn\'t, not with the whole street out there. I did four trays of rolls. The rest of him\'s been outside since third candle.\n\nWould you put him on the sill?',
    calls: 'The left one! That was his side! I\'m just going to take my apron off!',
    wait: 'The left one. That was his side.',
    done: 'I\'d still got my apron on. And he said it. In one go! He said "Annis", like anybody. I thought, that\'s not him. And then he laughed at himself, and it was.\n\nI want it written down that he was brought back. I\'d better open up.',
    goals: [use('sill_52', 1, 'Ellis put in his own window', 'high_numbers')], pay: { gear: ['ring', 'neck'], rarity: 'uncommon' },
  },
  morning: {
    level: 41, name: 'More or Less', giver: 'hesper', ender: 'ferris', after: ['ellis'], weight: 0.6,
    text: 'There\'s a sort of a strip, over the lake. It isn\'t a lamp. I\'ve been round behind it, there\'s nobody holding it.\n\nAsk Granny Ure whether that\'s it. And look in at Nineteen, I can\'t get a word out of Ferris.',
    calls: 'Ure first! She\'s been waiting longest!',
    wait: 'Ure first. She\'s been waiting longest.',
    done: 'Hector took a breath, and I thought, oh, here we go. And he did it! It\'s a dreadful noise. It\'s like a gate. He was so surprised that he fell off.\n\nThere\'s ten Hectors buried under that run. I told them all what it was for.',
    goals: [ask('ure', 'Ask Granny Ure if that\'s it', 'That? No. No, that\'s not it. That\'s the colour that it goes before.\n\nBut it\'s going the right way about it. Somebody fetch me a chair, and put it on that wall.'), { t: 'talk', label: 'Look in at Number Nineteen' }], pay: { goods: { grey_bun: 5, potion: 3 } },
  },
};
