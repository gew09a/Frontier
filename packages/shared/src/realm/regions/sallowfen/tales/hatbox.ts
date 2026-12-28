import { explore, kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The box nobody has signed for (hollowdown/tales/hatbox.ts), in a country where whatever is put down belongs to whoever picks it up. */
export const HATBOX: Readonly<Record<string, TaleDraft>> = {
  hatbox: {
    level: 14, name: 'Don\'t Put It Down', giver: 'nib', ender: 'harriet', after: ['arrivals'], minLevel: 13,
    text: '"To the Keeper of the Gate. By hand." We\'ve forty gates. Not one has a wall.\n\nThe hurriers are waiting for you to set it down, so it\'s theirs. Move them on, and take it to Mudhaven. They voted against our law.',
    calls: 'Hold it up! If it touches the floor it\'s Wilkin\'s!',
    wait: 'Hurry Bend, and then over the mud to Wrong Harriet. Change arms if you have to.',
    done: 'Come to rest, my foot. Put it down where you like, it\'s yours here till there\'s been a show of hands.\n\nA gate, though. The old town had one. My gran voted to leave it open. She voted wrong.',
    cheers: 'Hands up who wants to know what\'s in it! No, nobody asked you!',
    goals: [kill(['hurrier', 'grappler'], 8, 'Hurriers moved on', 'hurry_bend'), see('Take the box to Mudhaven')], pay: { gear: ['wrists', 'feet'] },
  },
  hatbox_stair: {
    level: 16, name: 'The First Gate They Had', giver: 'harriet', ender: 'ines', after: ['hatbox'],
    text: 'Old Reedwick\'s out there with the sea in it. They left by the gate, and they\'d have left somebody to shut it, they\'re like that.\n\nHe\'ll be settled by now. They all are. Go and see if he\'s short of a hat.',
    calls: 'If he says it\'s his, make him spell it!',
    wait: 'Old Reedwick, when the water\'s down. If there\'s nobody, ask Ines Marchbanks at the Waiting. She has a list of everybody who\'s missing somebody.',
    done: '"Keeper, Gate. Looked for by: a hat." I\'ve written it in. I\'ve written in odder.\n\nI\'ve forty-three tents of people looking down a road. Somebody\'s looking down one for this. I\'d know them if I saw them.',
    cheers: 'Soup\'s at six! For both of you!',
    goals: [explore('old_reedwick', 'The old town gate', { r: 40 }), kill(['settled', 'late_passenger'], 8, 'The settled, settled again', 'old_reedwick'), see('Ask Ines Marchbanks')], pay: { gear: ['legs', 'shoulders'] },
  },
  hatbox_hurdles: {
    level: 17, name: 'Ninety-Nine of Them, Shut', giver: 'ines', ender: 'mercy', after: ['hatbox_stair'], hard: true, weight: 1.4,
    text: 'The river has a hundred mouths, and somebody\'s shut ninety-nine. That\'s ninety-nine gates by my count, and somebody keeps them.\n\nAsk them nicely if it\'s theirs. Then do the other thing. Don\'t go by yourself.',
    calls: 'I\'ve put you down as "expected back"!',
    wait: 'The Stopped Mouths, all hurdles. Then up the ladder to Mercy Kettle. She remembers it when it was open.',
    done: 'The hags keep those, my duck, and what would they do with a hat? They\'ve all that hair.\n\nA gate wants a hedge. You send it where there\'s a hedge. I had a hedge once. It floated off.',
    cheers: 'The other ear, my duck! That one\'s for show!',
    goals: [kill(['hurdle_man', 'fen_hag', 'elder_hand'], 8, 'Keepers of the hurdles', 'hundred_mouths'), see('Tell Mercy Kettle at the Stilts')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  hatbox_on: {
    level: 17, name: 'A Gate Wants a Hedge', giver: 'mercy', ender: 'elderwood:bettany', after: ['hatbox_hurdles'], minLevel: 15, weight: 0.4,
    text: 'There\'s a wood up the road, with a village in it, hedged. And a woman who minds it and talks to it. I like the sound of her.\n\nTake it there. Go carefully on the rungs, it\'s eleven down as well.',
    calls: 'Tell her it\'s from somebody who had a hedge!',
    wait: 'Up into the Elderwood, to Thornglade. Look for the hedge. The village is behind it.',
    done: 'Keeper of the Hedge. The Hedge. A gate\'s only where there isn\'t any.\n\nI\'ll send it up to Oda, in Rootholm. She knows whom one asks. Prickle, let go. Prickle likes string.',
    cheers: 'It\'s not you, it\'s the string!',
    goals: [see('Ask the keeper of the hedge')], pay: { goods: { potion: 2 } },
  },
};
