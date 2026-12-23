import { collect, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Wrecks by appointment: what the Black Pennant is paid for, and since when it does only half of it. Levels 18 to 21. */
export const THURSDAY: Readonly<Record<string, TaleDraft>> = {
  soup: {
    level: 18, name: 'A Column for Soup', giver: 'quince', after: ['calendar'],
    text: 'I can\'t leave the soup alone. So I borrowed a telescope. They\'ve a kettle on that beach you could wash a horse in. And there are stores, under tarpaulins, and a whole row of boats, and it\'s far more boats than one would want for looting.\n\nI\'ve got a theory, and it\'s keeping me awake. Would you look under the tarpaulins for me? Five or so. If it\'s cutlasses, I shall be so relieved.',
    wait: 'Lift the corner, look, put it back. I was very well brought up.',
    done: 'Blankets. Socks. Bricks, for warming the feet. A sling for somebody with a broken leg. And this was on a slate. "Halcyon, fourteen off, all dry, one cat."\n\nThey take them off! They row out into that, in the dark, in those little boats, and they fetch everybody off, and the cat, and only then do they let her go on the rocks. I\'ve been frightened of those people for two years.\n\nWhy is there dust on the blankets?',
    goals: [use('dry_blanket', 5, 'Tarpaulins lifted', 'wreckers_beach')], pay: { gear: ['chest', 'back'] },
  },
  lusk: {
    level: 18, name: 'Never a Minute Late', giver: 'quince', after: ['soup'], hard: true, weight: 1.6,
    text: 'The last line on that slate is a year old. After that they\'ve only written down the cargo. So until last spring the crews came off, and since last spring nobody has troubled to say that they did.\n\nThere\'s a mate called Lusk, who goes about with a watch. I expect he knows where fourteen men and a cat have got to. He comes at one in a dead straight line, I\'m told, and he can\'t bear to be kept waiting. I\'d go at ten past.',
    wait: 'He\'ll be looking at his watch. It isn\'t rudeness. Well, it is.',
    done: 'It\'s stopped, his watch. It says ten past. Oh, dear. I didn\'t mean it as a joke.\n\nHe\'d a contract on him. "To lose such ships as are named, the crews to be taken off first, dry, and brought to the usual place." So it was never the Pennant\'s own idea, somebody pays for it. "For the Box, A. T."\n\nAnd somebody has put a line through "first". And later on, in a different ink, through "dry".',
    goals: [kill('mr_lusk', 1, 'Mr Lusk kept waiting', 'wreckers_beach')], pay: { gear: ['weapon', 'head'], rarity: 'rare' },
  },
  tar: {
    level: 18, name: 'It Had a Dog on Monday', giver: 'keelson',
    text: 'This house leaks. They all leak, they\'re upside down, it\'s not what they were built for. I want tar, and there\'s none to be bought. The Pennant boil it for themselves, over by the Crack, and they don\'t sell.\n\nFive barrels. And put down some of what got loose. They let a pot boil over in the spring, and it went off along the beach on its own, and it\'s been growing. It had a dog on Monday. You can\'t burn it. Well, you can. I did. It came after me, on fire. I wouldn\'t do that.',
    wait: 'If the ground\'s shiny, that isn\'t ground.',
    done: 'Oh, that\'s the real thing. Smell that. That\'s my dad coming in at the door.\n\nThe dog\'s back, by the way. Walked in last night, black all over, and sat down on the wife\'s chair. He\'s still on it. He\'ll be on it till we burn the chair. She says that it\'s an improvement, he used to wander.',
    goals: [use('tar_barrel', 5, 'Barrels rolled off', 'deep_mouth'), kill('tarling', 6, 'Spilt tar scraped up', 'deep_mouth')], pay: { gear: ['legs', 'waist'] },
  },
  did_not_fit: {
    level: 19, name: 'Work Below', giver: 'jonty',
    text: 'I\'ll tell you where they are. I\'m not proud of it, I held the lantern. The crews used to be fetched off, and given ten shillings and a different name, and sent home round the back. And that costs. So the Captain said, why send them anywhere? There\'s work below.\n\nShe\'s got a harbour inside the cliff. There\'s men in there breaking up ships by candlelight, and they\'re chained at night. The bosuns have the keys, up by the Crack. Get four. And if anybody asks who told you, it was somebody taller.',
    wait: 'They wear them on the belt. You can hear them coming. They think it\'s impressive.',
    done: 'Four. Right. I\'ll go and do it. No, I will. I\'ll go in round the back, at dinner time, and I\'ll undo whoever I can reach.\n\nI never wanted to hurt anybody. That\'s what they all say in there, did you notice? It\'s a whole cliff full of people who never wanted to. I thought, if I said it out loud to somebody, I\'d hear what was wrong with it.\n\nAnd I did. So that\'s annoying.',
    goals: [collect('pennant_bosun', 4, 'Bosuns\' keys', 'deep_mouth', 0.65)], pay: { gear: ['wrists', 'shoulders'] },
  },
  singing: {
    level: 19, name: 'She Goes On Singing', giver: 'jonty', after: ['did_not_fit'], hard: true, group: 3, weight: 2,
    text: 'I got eleven out. I\'d have got more, only you have to go over the decks, and there\'s one with a figurehead on it. Off the Constant Heart, she is. The ship\'s gone off somewhere without her, and she\'s climbed down. She sings. It\'s a hymn, it\'s quite nice, and then you notice that you\'ve walked to the rail.\n\nI had wax in my ears. That wasn\'t cleverness, I always have. You\'d want to be a few, so there\'s somebody to catch hold of your belt. There\'s about thirty men in the hold behind her.',
    wait: 'In at the Crack, and down. When it starts to sound like your mother, shout.',
    done: 'Thirty-four! There\'s one of them had a birthday in there. They came up out of that hole, and they all stood about, and you could see that they didn\'t know what to do about the sky.\n\nI gave them the tent. I gave them the hat as well, they\'re passing it round. It\'s a good hat. It\'s all I ever got out of piracy, that and the cough.',
    goals: [kill('figurehead', 1, 'The Figurehead stopped singing', 'deep_mouth', { inside: 'wreckers_deep' })], pay: { gear: ['chest', 'legs', 'ring'], rarity: 'rare' },
  },
  thrice: {
    level: 20, name: 'That\'s Not a Saying', giver: 'jonty', after: ['singing', 'lusk'], hard: true, group: 3, weight: 2.2,
    text: 'Maren Thrice. She was a proper captain once. She lost a ship with everybody on it, and walked up the beach by herself. So she got another one, and lost it, and walked up the beach. After the third she stopped learning people\'s names.\n\nShe used to fetch the crews off, for the Box. She was good at it. Then there was a night when it was too rough, so she left them, and nobody said a word, and the money was the same. I saw her look at the money. Take friends. She doesn\'t stay down the first time. That\'s not a saying.',
    wait: 'Have her on dry boards for the last one. The sea always hands her back.',
    done: 'What did she say? She must have said something.\n\n"Did they all get off." She\'d ask that every night, going round with the lamp. I always thought she meant us.\n\nI\'m going to go down and tell the lads. And then I suppose I\'m not a pirate. What do you have to do to be just a person with a boat? Is there a form?',
    goals: [kill('captain_thrice', 1, 'Captain Thrice gone down', 'deep_mouth', { inside: 'wreckers_deep' })], pay: { gear: ['weapon', 'trinket', 'shoulders'], rarity: 'rare' },
  },
  come_out_even: {
    level: 21, name: 'Come Out Even', giver: 'thole', after: ['thrice', 'accounts'],
    text: 'I hear that you\'ve been to see the Captain. I\'m not going to ask, dear, I\'m only going to say that she was a hard worker, and I ought to have read her reports more carefully. I did notice that the soup went down.\n\nIf it\'s to stop, it has to stop with nobody owed. The Pennant has been paid since the spring for bringing off men who weren\'t brought off, and I should like that back. They\'ve got it on them, the ones at the Crack, in our own purses. I hem them myself. Six purses.',
    wait: 'Black, with a drawstring. There\'s a little anchor on the corner. I\'m rather pleased with the anchor.',
    done: 'That\'s the widows, up to the end of the quarter. And that\'s the owners\' penny, to go back, for every ship that was only pretending. And three weeks\' candles.\n\nLook. There\'s nothing at the bottom. I\'ve done this sum every night for nineteen years, and I\'ve never had nothing at the bottom.\n\nI\'d better put on my bonnet and go and see Mr Quince. He\'s been so patient. Do you know if they let one knit?',
    goals: [collect(['pennant_hand', 'pennant_gunner', 'pennant_bosun'], 6, 'The Box\'s purses', 'deep_mouth', 0.55)], pay: { gear: ['neck', 'hands'] },
  },
};
