import type { TaleDef, TaleGoal } from '../../../realm/tale.ts';
import type { NodeId } from '../../types.ts';
import { ALWAYS, OURS, UNTIL_OURS, war, type Pen } from '../write.ts';
import { BELLOWS, BOUGH, BRIDGE, LANTERN, MEADOW, SEAT, STAIR, THRESHOLD, WINDGATE } from './nodes.ts';

/**
 * What leads on after the first evening: the captain's map, which is a white sheet. No numbers any more, and nobody has to: whoever goes his own way meets it
 * again further on, because each piece asks only how the war stands. Where there is a choice, any of them will do, and the captain has something to say about it.
 */
const MIDDLE = [BELLOWS, BOUGH, BRIDGE] as const, GATES = [WINDGATE, LANTERN] as const;
const either = (or: string, mark: string, node: NodeId, label: string): TaleGoal => ({ ...war('ours', node, label), or, mark });

export const thread = ({ quest }: Pen): readonly TaleDef[] => [
  quest(STAIR, 'named', {
    name: 'Two Words on a White Sheet', giver: 'shore:marn', ender: 'front:captain', after: ['wagon_1'], open: OURS, leads: true, deeds: 30,
    text: 'The captain\'s got a map of this country. I\'ve seen it. It\'s a white sheet with a hole in it, and the hole is the portal.\n\nGo down and tell him to write us in. Gull Stair. Two words. He\'ll want to make it one.',
    calls: 'And tell him it\'s the end with the view!',
    wait: 'By the banner at the portal, with a white sheet and a very clean pen.',
    done: 'Gull Stair. There. One portal, one rock, and a line between them that you\'ve walked. I\'ve seen smaller countries, but only on cheese.\n\nThat leaves the rest of the sheet. Go and find out what\'s on it.',
    goals: [{ t: 'talk', label: 'Have Captain Merrow put Gull Stair on the map' }],
  }),
  quest(MEADOW, 'three_smokes', {
    name: 'Three Smokes', giver: 'shore:wil', ender: 'front:captain', after: ['counted'], open: OURS, theirs: MIDDLE, leads: true, deeds: 150, goods: { potion: 4, stew: 4 },
    text: 'For once it\'s good for something, being up here. I can see three smokes. The black one\'s iron. The blue one\'s timber. The third one smells of bread.\n\nPick one. There\'s no wrong one, we\'ll need all three. When our tents are standing there, tell the captain which.',
    calls: 'I\'d take the bread! But I\'m always hungry, it\'s the length!',
    wait: 'The Bellows, Underbough or Longbridge. Whichever you take, there\'s one of ours lying in the grass in front of it.',
    done: 'So that\'s where the line goes. I\'d drawn it somewhere else, in pencil. I always draw in pencil.\n\nTwo smokes left. They won\'t go out by themselves.',
    ends: {
      iron: { done: 'The Bellows. So we\'ve got fire, and something to hit in it. Holt hugged me. I didn\'t know she did that.\n\nI\'ve drawn a hammer on the map. Two smokes left. They won\'t go out by themselves.' },
      timber: { done: 'Underbough. Then we can build in something that isn\'t cloth. I wanted to draw one of the trees, and I ran out of paper.\n\nTwo smokes left. They won\'t go out by themselves.' },
      bread: { done: 'Longbridge. So people will eat next year. I told them, and nobody cheered. They all sat down.\n\nI\'ve drawn a loaf on the map. Two smokes left. They won\'t go out by themselves.' },
    },
    goals: [either('smoke', 'iron', BELLOWS, 'Take the Bellows, for iron'), either('smoke', 'timber', BOUGH, 'Take Underbough, for timber'), either('smoke', 'bread', BRIDGE, 'Take Longbridge, for bread')],
  }),
  quest(THRESHOLD, 'two_gates', {
    name: 'Two Gates in One Mountain', giver: 'front:captain', after: ['counted', 'three_smokes'], open: ALWAYS, ours: MIDDLE, least: 2, theirs: GATES, leads: true, deeds: 200, hard: true, goods: { potion: 5, stew: 5 },
    text: 'I\'ve got as far as the mountain. After that the sheet\'s white again. Very white.\n\nThere are two gates in it. Windgate\'s the upper one, and it blows. Cold Lantern\'s the lower one. There\'s a light in it, and nobody lights it. One will do.',
    calls: 'If you see who lights it, don\'t wave!',
    wait: 'One of the two. When it\'s ours, come and tell me which. I\'ll keep the pen wet.',
    done: 'Then we\'re through the mountain. I\'ve had to stick a second sheet to the first one.\n\nThere\'s only one thing on it so far, and I\'ve drawn it too big. Or I haven\'t.',
    ends: {
      wind: { done: 'Windgate. I\'ve written it very small, so that it doesn\'t catch.\n\nI\'ve had to stick a second sheet to the first one. There\'s only one thing on it so far, and I\'ve drawn it too big. Or I haven\'t.' },
      light: { done: 'Cold Lantern. And who lights it?\n\nYou didn\'t ask. No. I wouldn\'t have either.\n\nI\'ve had to stick a second sheet to the first one. There\'s only one thing on it so far, and I\'ve drawn it too big. Or I haven\'t.' },
    },
    goals: [either('gate', 'wind', WINDGATE, 'Take Windgate, the upper gate'), either('gate', 'light', LANTERN, 'Take Cold Lantern, the lower gate')],
  }),
  quest(SEAT, 'one_chair', {
    name: 'Eight Men and One Chair', giver: 'front:captain', after: ['counted', 'two_gates'], open: UNTIL_OURS, ours: GATES, least: 2, leads: true, deeds: 300, hard: true, goods: { potion: 6, stew: 6 },
    text: 'Eight warlords and one chair. I thought it was a joke, until I saw the chair. You can see it from the pass.\n\nTake the High Seat. Not alone. Take everybody who can stand, and then everybody who says he can. I\'ll be here with the pen.',
    calls: 'And don\'t sit in it! Everybody who sits in it stays!',
    wait: 'Its camps, its gate, its three streets, and then whoever\'s in the chair. In that order. I\'ve heard of people trying another one.',
    done: 'It\'s done? It\'s done. I had a speech for this. It was a good one, it had the word DAWN in it.\n\nNever mind. Orla Ashdown is up there with a broom, and says she\'s found something. Go and see what.',
    cheers: 'Somebody tell Harbin! Somebody tell everybody!',
    goals: [war('ours', SEAT, 'Take the High Seat')],
  }),
];
