import { collect, explore, kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The box nobody has signed for (hollowdown/tales/hatbox.ts), among people who knock first. */
export const HATBOX: Readonly<Record<string, TaleDraft>> = {
  hatbox: {
    level: 16, name: 'Until Somebody Says Yes', giver: 'bettany', ender: 'oda', after: ['by_your_leave'], minLevel: 15,
    text: 'It\'s for "the Keeper of the Gate", by hand. There\'s Moss Gate, out by itself, no wall to it. Stand in the middle, ask, and wait until somebody says yes.\n\nMind the bark strippers. They\'ll have that box for its lid.',
    calls: 'Wipe your feet! Both sides!',
    wait: 'Moss Gate, in the middle. If nobody says yes, ask the Reeve in Rootholm. She knows whom one asks.',
    done: 'Nobody said yes? No. Nobody has in three hundred and six rings. It\'s only manners to go on asking.\n\nMay I? There. I knocked, and something in there rolled over. It\'s expecting somebody.',
    cheers: 'Knock on it now and then! It must be dull in there!',
    goals: [explore('moss_gate', 'The middle of Moss Gate', { r: 30 }), kill(['bark_stripper', 'ringer', 'windfall'], 6, 'Strippers and windfalls', 'moss_gate'), see('Ask the Reeve of Rootholm')], pay: { gear: ['hands', 'head'] },
  },
  hatbox_string: {
    level: 17, name: 'String Is Rent', giver: 'oda', ender: 'serle', after: ['hatbox'],
    text: 'Oh dear. While we were talking, somebody has had your string. String is thread, you see, and thread is rent.\n\nIt\'ll be at Ivy Court by now, entered in evidence. Ask Matthias Serle if they may. He\'ll say that it depends.',
    calls: 'Hold the lid on until then!',
    wait: 'Ivy Court, and they won\'t give it back for asking. Then Counsel, by the fire on the north side.',
    done: 'In law a thing is delivered when the right hand takes it, and not before. Twenty-six years is nothing. I have a client who has been waiting since my grandfather.\n\nBut look at the wax. That is a judge\'s thumb. A court sent this.',
    cheers: 'A double knot! I advise a double knot!',
    goals: [collect(['landlord', 'distrainer'], 5, 'Lengths of string', 'ivy_court', 0.6), see('Consult Matthias Serle')], pay: { gear: ['waist', 'back'] },
  },
  hatbox_heart: {
    level: 19, name: 'Four Men and a Bar', giver: 'serle', ender: 'hild', after: ['hatbox_string'], hard: true, weight: 1.4,
    text: 'The Company has hung a gate at the Heart\'s Ground, where the road goes in at the root. There\'s a bar, and four men who say that they keep it.\n\nPut the question to them. I should bring a second.',
    calls: 'Let the record show that you asked first!',
    wait: 'The Heart\'s Ground, to the west. If it isn\'t theirs, there\'s one house after that with a lamp in the window. Ask there.',
    done: 'They\'d a gate and wages, and they went when you pushed. That\'s not a keeper. A keeper\'s somebody who\'d still be there if you\'d stopped paying them.\n\nLeave it by the lamp tonight. It can go on in the morning.',
    cheers: 'I shan\'t look in it! I\'ll knit!',
    goals: [kill(['company_shot', 'lampman', 'cooper', 'tapper'], 8, 'The Company at its gate', 'heart_ground'), see('Ask at the last lit window')], pay: { gear: ['weapon', 'legs', 'trinket'], rarity: 'rare' },
  },
  hatbox_on: {
    level: 19, name: 'Until It Stops Being Land', giver: 'jorun', ender: 'skerrow:quince', after: ['hatbox_heart'], minLevel: 16, weight: 0.4,
    text: 'North of here nobody keeps anything. I\'d go round by Skerrow. That\'s the end of a road, if you like, it goes until it stops being land.\n\nThere\'s an exciseman. He\'s written down everything that\'s come by in two years. Try him.',
    calls: 'Tell them Jorun\'s stopping! They\'ll have guessed!',
    wait: 'Up on the Goat Rigs, over the sea. He\'ll be the one with ink on his cuffs.',
    done: 'A parcel. Sealed. Twenty-six years on the road, and nobody has paid a penny on it?\n\nI\'m the Excise. I shall have to sit down.',
    cheers: 'Not on the goat! That\'s a goat!',
    goals: [see('Ask the exciseman on the coast')], pay: { goods: { potion: 2 } },
  },
};
