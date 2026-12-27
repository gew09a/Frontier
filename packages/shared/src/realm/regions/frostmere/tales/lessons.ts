import { by, defend, explore, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** One for each trade, and a barrel of oil for the neighbours. */
export const LESSONS: Readonly<Record<string, TaleDraft>> = {
  you_are_the_door: {
    level: 33, name: 'You Are the Door', giver: 'ingram', classId: 'warrior', after: ['arrivals'], weight: 1.2, minLevel: 31,
    text: 'Everybody\'s in a state about doors. What is a door? It\'s wide, it\'s in the way, and it doesn\'t have opinions. I have been all three since I was nine.\n\nThere\'s an empty house out in the Draughts with the wind going through it. Go and stand in the doorway. Things are going to want to come in. You\'re not cross with them. You\'re not anything. You\'re oak!\n\nIf you find that you\'re thinking, stop it. That\'s a draught.',
    wait: 'Feet to the frame, both sides. If there\'s daylight, eat more.',
    done: 'Did they get past? None of them? Turn round. Yes, you\'ve got it across the shoulders now, there\'s a sort of a grain to it.\n\nMy mother had seven of us in two rooms, and it was a bad street. She used to put me in the doorway of an evening with a blanket. I thought it was a treat. I was seventeen before I worked it out.\n\nHere. It\'s heavy. That\'s all that\'s good about it, and it\'s enough.',
    goals: [defend('open_doorway', [['rime_hog', 'rime_hog'], ['shore_wolf', 'shore_wolf', 'shore_wolf'], ['lake_bear']], 33, 'The doorway stood in', 'draughts')], pay: { gear: ['offhand', 'chest'], ilvl: 35 },
  },
  asked_nicely: {
    level: 33, name: 'It Has to Be Asked', giver: 'orfe', classId: 'mage', after: ['barrel'], weight: 1.2, minLevel: 31,
    text: 'You make fire as if you were cross with it. I watched you do it from the window. Fire will put up with that. A flame in a lamp will not. It is one flame, it is alone, and it has nine hours in front of it. It has to be asked.\n\nThere are dead lamps standing along the Neck, from when we still had a path there. Go and light five. No tinder. If you shout at one it will light, and in an hour it will be out. Then I shall know, because I shall be sitting here, counting.',
    wait: 'Closer. Lower your voice. It does not matter what you say, it matters that you would say it to a person.',
    done: 'One went in the seventh hour. That was your first, I think, you were still being clever. The others are burning now. I can see them from the step.\n\nPeople always ask me what the word is. There isn\'t one. My teacher told his about his bad knee. I say, "It\'s only till morning."\n\nWhat did you say to yours? No. Don\'t tell me. It went pink to the ears, that one on the end.',
    goals: [use('dead_lamp', 5, 'Lamps lit', 'neck')], pay: { gear: ['weapon', 'offhand'], ilvl: 35 },
  },
  other_arrow: {
    level: 33, name: 'Goose, Left Wing', giver: 'four', classId: 'ranger', after: ['to_lodge'], weight: 1.2, minLevel: 31,
    text: 'There\'s elk on the Hut Line with arrows in them. Old ones. They limp. Somebody shot, and it wasn\'t good, and it was getting dark, and they went home.\n\nFinish them off. Five. Quick, please. Then take the old arrow out and look at the feathers.\n\nI want to know what he used.',
    wait: 'Look at the feathers. The rest rots.',
    done: 'Grey goose. Left wing. Bound in red.\n\nYes.\n\nThat was three winters ago. I was hungry, and I was good, and I thought one could do it in that light. Five times I thought so.\n\nI\'ve sat here teaching people to hold their breath. Nobody\'s ever asked me what for. It\'s so you\'ve time to say no.',
    goals: [useOn('Skinning Knife', 'Taking out the old arrow', 'dead', 'rag_elk', 5, 'Old arrows taken out', 'hut_line')], pay: { gear: ['weapon', 'hands'], ilvl: 35 },
  },
  best_not_warm: {
    level: 33, name: 'The Blanket Pile', giver: 'ruffe', after: ['boatyard'],
    text: 'Bear. In the net store. On the nets.\n\nAnd three more up and down the Hut Line. Go and start on those. They used to sleep out on the ice. Now it\'s our things. Two at the Lodge lost a coat.\n\nI\'m a shopkeeper. I went in, and it opened one eye, and I said, "Sorry."',
    wait: 'Two would do. The others can hear about it.',
    done: 'Good. Mine\'s cleared off too, it must have heard. There\'s hair on everything. Somebody will want it, somebody always does.\n\nIt had made a nest. It had my wife\'s cardigan in there, right in the middle, folded. She has said that she doesn\'t want it back. She\'s said that twice, so I\'ve washed it, and I\'ve hung it where she\'ll see it.',
    goals: [kill('lake_bear', 2, 'Lake bears turned out', 'hut_line'), explore('hut_line', 'The far end of the line', { at: by('hut_line', 'n', 120, { want: 'flat' }), r: 34 })], pay: { gear: ['chest', 'waist'] },
  },
  goes_with_it: {
    level: 35, name: 'Somewhere Still Dark', giver: 'orfe', after: ['great_gran'], weight: 0.7, minLevel: 33,
    text: 'We have four hundred gallons of oil and too much daylight. I am told that in the Gloam, to the west, it is the other way about.\n\nI should like them to have it. Ruffe thinks I mean to sell it, and I have let him think so. Only I will not send good oil to people I know nothing of. Go as far as Candlecross for me. Look in at a window. Tell me how they carry a lamp.',
    wait: 'With two hands, or with one? And do they talk to it? One can tell everything from that.',
    done: 'They call it him? They have each of them a name?\n\nThen they are lamp people, and I need not explain anything to them. I shall send it all. I had thought that we were the last.\n\nYou look troubled. Is there something the matter with their lamps? No, tell me tomorrow. Let me have this today.',
    goals: [explore('moot_stone', 'A window in Candlecross', { at: by('gloamwood_town'), r: 90 })], pay: { gear: ['trinket', 'back'] },
  },
};
