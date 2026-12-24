import { by, collect, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Over the top: giants who are proud of a road, and what one can see from there. Levels 23 to 26. */
export const PASS: Readonly<Record<string, TaleDraft>> = {
  long_feathers: {
    level: 23, name: 'Four Seconds', giver: 'kit', after: ['wet_loaf'], minLevel: 22,
    text: 'Look under the bed. That\'s the left one, and THAT\'S the right one! I flew last spring. Four seconds!\n\nI\'m four long feathers short. The young marchwings have them, up on Gale Scarp.',
    calls: 'Not the fluffy ones! And don\'t tell Gran! She thinks it\'s a cushion!',
    wait: 'Not the fluffy ones! If I go off that roof with fluffy ones I\'ll never hear the end of it. There\'ll be a verse.',
    done: 'SIX seconds! I went past the chapel window, and somebody inside said "Good morning"!\n\nAnd there was a bit, just before the pigsty, when I wasn\'t thinking about the pigsty. It\'s only this shoulder. Have you got any more thread?',
    goals: [collect('fledgling', 4, 'Long wing feathers', 'gale_scarp', 0.6)], pay: { gear: ['hands', 'back'] },
  },
  cannot_sit_there: {
    level: 25, name: 'You Can\'t Sit There', giver: 'dag', after: ['not_in_the_song'], minLevel: 24,
    text: 'A giant sat down on the pass for a breather. And a Tolm carter leans out and says, "You can\'t sit there."\n\nWell, he can now. Since April. With friends. Give three of them a reason to get up.',
    calls: 'Look UP at them! All the way! Then a bit further!',
    wait: 'Look UP at them. All the way. Then a bit further. It\'s half the battle.',
    done: 'He said "Fair enough", and dusted himself off? Any one of us could have done that in April. But we\'d have had to be a bit shorter than him first.\n\nThere\'s been a cart through. I\'ve had an hour\'s gossip, I\'ve got to lie down.',
    goals: [kill('pass_giant', 3, 'Giants given a reason', 'proud_pass')], pay: { gear: ['chest', 'waist'] },
  },
  old_upright: {
    level: 26, name: 'He Won\'t Lose One', giver: 'dag', after: ['cannot_sit_there'], hard: true, group: 2, weight: 1.8,
    text: 'Old Upright\'s still sat in the road. He told his grandson he\'d be there till the mountain moved.\n\nTake somebody. And lose him the argument, but only just. He\'s got to walk home past the others.',
    calls: 'He brings the hill down when he\'s cross! He\'s sitting on most of it!',
    wait: 'If he asks who sent you, say it was the mountain. Say it was thinking of moving.',
    done: 'Flat on his back, across the whole road! And he says, "I\'ve moved it." Half a yard, with his shoulders. "Tell the boy I moved it."\n\nI\'ve told the boy. He\'s about nine foot. He said, "I knew he would."',
    goals: [kill('old_upright', 1, 'Old Upright argued flat', 'proud_pass')], pay: { gear: ['weapon', 'legs', 'ring'], rarity: 'rare' },
  },
  the_yellow_side: {
    level: 25, name: 'It\'s Yellow', giver: 'dag', after: ['cannot_sit_there'], weight: 0.8, minLevel: 24,
    text: 'I went up the pass once. The other side\'s yellow, all the way to the edge. I thought, if I go down there I\'m not coming back.\n\nGo down for me. What\'s it like, IN it?',
    calls: 'They\'ll give you something to drink! It\'s off a horse! Say thank you!',
    wait: 'They\'ll give you something to drink. It\'s off a horse. Say thank you.',
    done: 'And you can\'t see the mountains any more? So when you\'re in it, we\'re not there.\n\nForty years I\'ve had that at the back of my mind, like a door I\'d left open. What\'ll you have? No, put that away. I\'ve been.',
    goals: [{ t: 'explore', area: 'proud_pass', at: by('amberveldt_town'), r: 90, label: 'Down into the yellow' }], pay: { gear: ['feet', 'trinket'] },
  },
};
