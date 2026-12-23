import { kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Those who are in the song, and what they think of it. Levels 22 to 24. */
export const CAIRNS: Readonly<Record<string, TaleDraft>> = {
  fourth_man: {
    level: 22, name: 'And the Fourth Man Fell', giver: 'tobber', after: ['whole_song'], minLevel: 21,
    text: 'You\'re alive. Lovely. Could you do something for us? Tobber, verse twenty-two. I\'m the fourth man at the ford. "And the fourth man fell." That\'s it. That\'s all I\'ve got. And every night, somewhere, some fool with a mug in his hand gets as far as twenty-two, and up I get, and down I go.\n\nSixty years! My BACK! And the others have forgotten that they can do anything else. You couldn\'t lay a few of them down for me, could you, properly? They\'ve got to be tired first. And then say, "And that\'s the end of the verse." They only want to hear that from somebody who sounds as if he means it. Six.',
    wait: 'Not in a sing-song. If you do it in a sing-song they\'ll join in.',
    done: 'Oh, listen to that. Nobody clanking. I\'d forgotten that there were crickets.\n\nIt won\'t last. There\'s a christening at Galehold on Saturday, and they always do the ford at a christening. I ask you.\n\nYou\'re not in it, are you? The song? Don\'t. They\'ll tell you that you live for ever, and it\'s true. They don\'t tell you what as.',
    goals: [useOn('The End of the Verse', 'Saying it, and meaning it', 'weak', ['sung_dead', 'sung_archer'], 6, 'Verses brought to an end', 'seven_cairns')], pay: { gear: ['waist', 'back'] },
  },
  eleven_years: {
    level: 23, name: 'Eleven Good Years', giver: 'tobber', after: ['fourth_man'], minLevel: 22,
    text: 'I\'ve been lying here thinking. You do. I went at the ford, that\'s sixty years back. And old Marrick on my left was the first of any of us, everybody says so, they\'re quite stuck up about it down that end.\n\nOnly I\'ve never looked at the date. You can\'t, from here, it\'s on the outside. So would you go round and read us six? And do me the sum. How long after the wedding was the first one?\n\nI want to know what they were all doing in between.',
    wait: 'Under the lichen. Just rub it. Marrick\'s ticklish, take no notice.',
    done: 'Eleven years after. The FIRST one\'s eleven years after?\n\nSo for eleven years nobody was dead. They\'d lost a bride and a bull, and they were cross about it, and that was all. They were cross at each other over a hedge. That\'s not a feud, that\'s a parish!\n\nAnd what\'s that date there, down the side of verse one? When did the Ledders first bring it out?\n\nSame year. Oh, you\'re joking. Same spring.\n\nI had bees. I had eleven hives.',
    goals: [use('cairn_stone', 6, 'Dates read off the cairns', 'seven_cairns')], pay: { gear: ['legs', 'ring'] },
  },
  kell: {
    level: 24, name: 'He Likes It', giver: 'tobber', after: ['eleven_years'], hard: true, weight: 1.7,
    text: 'There\'s one of us who likes it. Kell the Bold! Verses one to eight. He\'s up before they\'ve even started. He\'s got a pose. And lately he\'s not been waiting to be sung, he gets up by himself and does the whole eight, out loud, and of course we\'ve all got to get up and do our bits round him. "And forty foemen fell." Who do you think does that? That\'s us. There\'s nine of us. We go round the back and fall again!\n\nSomebody\'s got to tell him that it\'s finished. He rushes, he cuts wide, and then he takes a great breath and does the top note. Don\'t let him get to the top note. I\'ve known birds drop.',
    wait: 'He was a very ordinary man, you know. He sold gates.',
    done: 'He\'s stopped. He\'s actually stopped.\n\nI went and sat with him for a bit. I thought somebody ought to. He said, "Was I any good?" I said, "You were terrific, Kell." He said, "I can\'t remember what I did it for." I said, "Gates, mostly."\n\nAnd he said, "I made good gates." And he went off like a lamb.',
    goals: [kill('kell', 1, 'Kell the Bold taken off', 'seven_cairns')], pay: { gear: ['weapon', 'shoulders', 'offhand'], rarity: 'rare' },
  },
};
