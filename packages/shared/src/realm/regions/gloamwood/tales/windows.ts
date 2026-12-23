import { ask, defend, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The clerk, the sum, and two hundred and eleven shutters. Level 41. */
export const WINDOWS: Readonly<Record<string, TaleDraft>> = {
  arrears: {
    level: 41, name: 'One Word', giver: 'hesper', after: ['unopened', 'your_lamp_please'], hard: true, group: 3, weight: 2.2,
    text: 'Ansgar Pell, Rent Clerk. He was forty-one when he walked out of here, and I\'ve read his minutes, and I\'d have liked him. He was the only one in the room who was right.\n\nHe\'ll be at his desk, at the top of those stairs. Show him the lease. They tell me he can\'t pass a document without reading it. Read him the word. Make him read it.\n\nAnd there\'s something behind him. Everything he struck off went somewhere, it must have. You can\'t rule a line under a thing like that, and have it come to nothing. I think you\'ll find that it\'s come to rather a lot. Take people with steady hands.',
    wait: 'He\'ll ask for your number. You may say Three. I\'ll be answerable for it.',
    done: 'He put the pen down. He read it out himself, and he put down the pen.\n\nA hundred and thirty-one. I don\'t know what I\'d have said to him. I\'ve done my own twenty-two years with a pot of wax.\n\nAnd the other thing, it went out? It came to nought. Yes, that\'s what a sum\'s supposed to do.\n\nThen there\'s nobody left who\'d stop us. I find that\'s a good deal more frightening.',
    goals: [kill('pell', 1, 'Ansgar Pell read the line', 'abbey_ground', { inside: 'unlit_abbey' }), kill('arrears', 1, 'The Arrears written off', 'abbey_ground', { inside: 'unlit_abbey' })], pay: { gear: ['chest', 'head', 'shoulders'], rarity: 'rare' },
  },
  open_shutters: {
    level: 41, name: 'Every One of Them', giver: 'hesper', after: ['arrears'], hard: true, group: 2, weight: 2.4,
    text: 'Not one chink. I\'ve said that every night of my life. Tonight it\'s all of them. Every house, and the lamp in the window, facing out. And then we\'re to stand back and hold our tongues, and God knows that\'ll be the hard part.\n\nThere\'s nobody living in most of the High Numbers. Open six of those for me. And then there\'s the last house, Two Hundred and Eleven, with its back to the trees. There\'s still some with lanterns on who haven\'t heard, and there\'s things that only see supper. Stay by that window until he\'s burnt right down. Not blown out. Burnt.',
    wait: 'I\'ve got wax all under my nails. I shall never get it out.',
    done: 'They came up the street. I couldn\'t help it, I counted. Hats, all those hats. Nobody had to ask for the number. Every one of them went to his own window and stood there, and looked in.\n\nI had Alys. She was as near as you are, with the glass between. She put up her hand to it. And the lamp went down, and she got more and more, I don\'t know how to put it. There. And then they\'d both gone.\n\nI\'ve a hundred and eighty-eight houses, and not a light in one of them. And I can see my hand. Why can I see my hand?',
    goals: [[use('shutter', 6, 'Shutters opened', 'high_numbers')], [defend('last_window', [['snuffer', 'snuffer', 'evening_voice'], ['gloam_stalker', 'gloam_stalker', 'gloam_stalker'], ['masked', 'wickcutter'], ['lantern_eater', 'soot_moth']], 41, 'He burned right down', 'high_numbers')]], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 42 },
  },
  ellis: {
    level: 41, name: 'Ellis', giver: 'annis', after: ['open_shutters'], weight: 0.9,
    text: 'You\'ve still got him. You were off holding a window for everybody else.\n\nI couldn\'t do mine. Not with the whole street out there. I had the shutter open, and I shut it again, and I did four trays of rolls.\n\nHe\'s been outside there since about the third candle. He\'s not looked in. He\'d think that I was busy.\n\nWould you do it? You put him on the sill. Turn him to the street, he likes to see who\'s going by. I\'m just going to take my apron off. I\'m just.',
    wait: 'The left one. That was his side.',
    done: 'I\'d still got it on. I meant to have changed.\n\nHe said it. He got there in one go! He said "Annis", straight out, like anybody. I thought, that\'s not him, he never could. And then he laughed at himself, and it was.\n\nHe\'s burnt right down. There\'s just the bit of wick, and your four gold is on the shelf there, for Corrie. No, you take it. I want it written down that he was brought back.\n\nI\'d better open up. They\'ll all be wanting bread. They\'ll want to see what it looks like.',
    goals: [use('sill_52', 1, 'Ellis put in his own window', 'high_numbers')], pay: { gear: ['ring', 'neck'], rarity: 'uncommon' },
  },
  morning: {
    level: 41, name: 'More or Less', giver: 'hesper', ender: 'ferris', after: ['ellis'], weight: 0.6,
    text: 'They\'re all out in the street, in their nightshirts, pointing at a wall. There\'s a sort of a, over the lake. A strip. It isn\'t a lamp. I\'ve been round behind it, there\'s nobody holding it.\n\nI don\'t care to announce a thing if I don\'t know what it is. There\'s only one person here who\'d know. Would you go and ask Granny Ure whether that\'s it?\n\nAnd look in at Nineteen on your way. Ferris Loam\'s sitting on the floor with his mouth open, and I can\'t get a word out of him.',
    wait: 'Ure first. She\'s been waiting longest.',
    done: 'He did it.\n\nHe got up on the rail. And he took the breath, and I thought, oh, here we go, and I put my hand out to steady the lamp. There wasn\'t one. And he did it! It\'s a dreadful noise. It\'s like a gate. He was so surprised that he fell off.\n\nThere\'s ten more of them buried under the run. I went down there after, on my knees, and I told them all. I told them what it was for.',
    goals: [ask('ure', 'Ask Granny Ure if that\'s it', 'That? No. No, that\'s not it. That\'s the colour that it goes before.\n\nBut it\'s going the right way about it. Somebody fetch me a chair, and put it on that wall.'), { t: 'talk', label: 'Look in at Number Nineteen' }], pay: { goods: { grey_bun: 5, potion: 3 } },
  },
};
