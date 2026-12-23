import { by, collect, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Over the top: giants who are proud of a road, and what one can see from there. Levels 23 to 26. */
export const PASS: Readonly<Record<string, TaleDraft>> = {
  long_feathers: {
    level: 23, name: 'Four Seconds', giver: 'kit', after: ['wet_loaf'], minLevel: 22,
    text: 'Can I trust you? You\'ve got trustworthy boots. Look. No, under the bed. Pull it right out. That\'s the left one, and THAT\'S the right one!\n\nI flew last spring. Four seconds. It\'s all in the wrist. The landing wants work, but I\'ve had them put straw down. What I\'m short of is the long ones, off the young marchwings, they get sewn in from the elbow. Six more. There\'s young ones up on the Gale Scarp falling off things all day, learning. I\'ve been watching how they do it. Mostly they do it wrong! Nobody laughs at THEM.\n\nDon\'t tell Gran. She thinks it\'s a cushion.',
    wait: 'Not the fluffy ones! If I go off that roof with fluffy ones I\'ll never hear the end of it. There\'ll be a verse.',
    done: 'SIX seconds! Did you see? I was going a bit sideways, and I went past the chapel window at about the height of the clock, and somebody inside said "Good morning"!\n\nAnd there was a bit, in the middle, just before the pigsty, when I wasn\'t thinking about the pigsty.\n\nIt\'s this shoulder. It\'s fine, it goes back in. Have you got any more thread?',
    goals: [collect('fledgling', 4, 'Long wing feathers', 'gale_scarp', 0.6)], pay: { gear: ['hands', 'back'] },
  },
  cannot_sit_there: {
    level: 25, name: 'You Can\'t Sit There', giver: 'dag', after: ['not_in_the_song'], minLevel: 24,
    text: 'There\'s no salt coming over the pass, no cloth, and no gossip, and I\'ll tell you whose fault it is. It\'s a Tolm carter\'s. There was a giant sat down up there for a breather. Five minutes, he\'d have been. And this lad drives up, and leans out, and says, "You can\'t sit there."\n\nWell, he can NOW. He\'s been there since April. And he\'s told the others, and they\'ve come and sat down as well, on principle.\n\nIt\'s no good asking them. They\'ve said they won\'t be moved, and they\'ve said it out loud, so they\'re stuck with it. Go and lose them an argument. Three of them. Give them a reason to get up that they can tell their mothers.',
    wait: 'Look UP at them. All the way. Then a bit further. It\'s half the battle.',
    done: 'And one of them said "Fair enough"? He got up, and dusted himself off, and said "Fair enough, that was a good one"? And off he went, whistling?\n\nYou see, that\'s all it ever wants. Any one of us could have done it in April. But we\'d all have had to be a bit shorter than him first.\n\nThere\'s been one cart through already. It was cloth. I\'ve had an hour\'s gossip, and I\'ve got to go and lie down.',
    goals: [kill('pass_giant', 3, 'Giants given a reason', 'proud_pass')], pay: { gear: ['chest', 'waist'] },
  },
  old_upright: {
    level: 26, name: 'He Won\'t Lose One', giver: 'dag', after: ['cannot_sit_there'], hard: true, group: 2, weight: 1.8,
    text: 'There\'s the one who started it. Old Upright. The rest have gone home to their dinners, and he\'s still sat in the middle of the road, and he\'s sent word down. He\'s not getting up for one. He\'s not getting up for a good one. He says that he told his grandson he\'d be there till the mountain moved.\n\nTake somebody with you. He brings the hill down on you, when he\'s cross, he\'s sitting on most of it.\n\nAnd see if you can lose him the argument, but only just, if you follow me. Leave him something. He\'s got to walk past all the others on the way home.',
    wait: 'If he asks who sent you, say it was the mountain. Say it was thinking of moving.',
    done: 'Flat on his back! Across the whole road! And what did he say?\n\n"I\'ve moved it." He\'d shoved it half a yard with his shoulders, going over, and he lay there looking up at it as pleased as a cat. "Tell the boy I moved it."\n\nI\'ve told the boy. I walked up there myself. He\'s about nine foot. He said, "I knew he would."',
    goals: [kill('old_upright', 1, 'Old Upright argued flat', 'proud_pass')], pay: { gear: ['weapon', 'legs', 'ring'], rarity: 'rare' },
  },
  the_yellow_side: {
    level: 25, name: 'It\'s Yellow', giver: 'dag', after: ['cannot_sit_there'], weight: 0.8, minLevel: 24,
    text: 'I went over once. When I was twenty. You come up through the rocks with your heart going like a drum, and you get to the top, and you look down the other side. And it\'s yellow. That\'s all. It\'s just yellow, all the way to the edge, with the wind going across it like a hand on a dog.\n\nI stood there for about an hour. And I thought, if I go down into that, I\'m not coming back. So I came back. I\'ve got a very nice inn.\n\nThe road\'s clear now. Go down, would you, right down, to where they\'ve got their tents. And tell me what it\'s like when you\'re IN it.',
    wait: 'They\'ll give you something to drink. It\'s off a horse. Say thank you.',
    done: 'It\'s taller than you think? You walk in, and it closes up behind you. And it hisses. And you can\'t see the mountains any more after the first day.\n\nSo they\'re not there. When you\'re in it, we\'re not there.\n\nForty years I\'ve had that at the back of my mind like a door I\'d left open. Well. That\'s a draught I can stop. What\'ll you have? No, put that away. I\'ve been.',
    goals: [{ t: 'explore', area: 'proud_pass', at: by('amberveldt_town'), r: 90, label: 'Down into the yellow' }], pay: { gear: ['feet', 'trinket'] },
  },
};
