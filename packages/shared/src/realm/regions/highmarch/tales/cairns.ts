import { kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Those who are in the song, and what they think of it. Levels 22 to 24. */
export const CAIRNS: Readonly<Record<string, TaleDraft>> = {
  fourth_man: {
    level: 22, name: 'And the Fourth Man Fell', giver: 'tobber', after: ['ask_the_dead'], minLevel: 20,
    text: 'Tobber, verse twenty-two. "And the fourth man fell." Some fool sings it, and up I get, and down I go.\n\nLay six of us down, here at the Cairns, and say it\'s the end of the verse.',
    calls: 'Not in a sing-song! They\'ll join in!',
    wait: 'Not in a sing-song. If you do it in a sing-song they\'ll join in.',
    done: 'Oh, listen to that. Nobody clanking. I\'d forgotten there were crickets.\n\nIt won\'t last. There\'s a christening on Saturday, they always do the ford at a christening. You\'re not in it, are you? The song? Don\'t.',
    goals: [useOn('The End of the Verse', 'Saying it, and meaning it', 'weak', ['sung_dead', 'sung_archer'], 6, 'Verses brought to an end', 'seven_cairns')], pay: { gear: ['waist', 'back'] },
  },
  eleven_years: {
    level: 22, name: 'Eleven Good Years', giver: 'tobber', after: ['fourth_man'], minLevel: 21,
    text: 'I went at the ford, that\'s sixty years back. Old Marrick on my left was the first of us.\n\nI can\'t see the dates from in here. Read me six?',
    calls: 'They\'re under the lichen! Marrick\'s ticklish, take no notice!',
    wait: 'Under the lichen. Just rub it. Marrick\'s ticklish, take no notice.',
    done: 'The first one\'s eleven years after the wedding? So for eleven years they were just cross. At each other, over a hedge. That\'s not a feud, that\'s a parish.\n\nAnd then the song came out. Same spring. I had eleven hives.',
    goals: [use('cairn_stone', 6, 'Dates read off the cairns', 'seven_cairns')], pay: { gear: ['legs', 'ring'] },
  },
  kell: {
    level: 24, name: 'He Likes It', giver: 'tobber', after: ['eleven_years', 'what_they_bought'], hard: true, weight: 1.7,
    text: 'One of us likes it. Kell the Bold! Up he gets, and we\'ve all to get up too. "And forty foemen fell." There\'s nine of us. We go round the back!\n\nTell him it\'s finished.',
    calls: 'Don\'t let him get to the top note! I\'ve known birds drop!',
    wait: 'He was a very ordinary man, you know. He sold gates.',
    done: 'I sat with him for a bit. He said, "I can\'t remember what I did it for." I said, "Gates, mostly."\n\nHe said, "I made good gates." And he went off like a lamb.',
    goals: [kill('kell', 1, 'Kell the Bold taken off', 'seven_cairns')], pay: { gear: ['weapon', 'shoulders', 'offhand'], rarity: 'rare' },
  },
};
