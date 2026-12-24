import { ask, by, collect, defend, explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The north road, the beacon, and four thousand one hundred and twelve names. Levels 21 to 24. */
export const ROLL: Readonly<Record<string, TaleDraft>> = {
  north_road: {
    level: 21, name: 'Aldercote Regrets', giver: 'addicott', ender: 'harle', weight: 0.5,
    text: 'Aldercote pays forty silver a quarter. This time I got a note. "No. Come and look." That\'s Tobias Harle. He once reported a forest fire in one word.\n\nI can\'t leave the gate. Would you go up there?',
    calls: 'Over the river bridge and north, till it\'s all firs! It gets cold!',
    wait: 'Two hours\' walk. It gets colder than it should. You\'ll see the lamps. They light them early.',
    done: 'She sent one.\n\nGood boots? You\'ll want them. Stay in tonight. Pike has a room at the back. If you hear marching, that\'s what I meant.',
    goals: [see('Find Warden Harle at Aldercote')], pay: { goods: { victory_pie: 3, bark: 1 } },
  },
  going_past: {
    level: 23, name: 'In Step', giver: 'harle', after: ['north_road'], minLevel: 21,
    text: 'They come out of the dark, up at the Last Mile. They don\'t want us.\n\nTrouble\'s what comes behind. Clear eight of those. Then stand by the old stone, and see which way it all walks.',
    calls: 'Cats. And a sort of man, big hat. If you can\'t see your hand, that\'s too far.',
    wait: 'North, along the road. If you can\'t see your hand, that\'s too far.',
    done: 'South. Yes.\n\nThey\'re not going to a fight, then. They\'ve been in one. Soldiers go to Saint Orrin\'s when they\'re hurt. I suppose nobody\'s told them that it burned down.',
    goals: [kill(['dusk_cat', 'man_in_the_road'], 8, 'The road cleared', 'last_mile'), explore('last_mile', 'The old stone on the north road', { at: by('waystone_42'), r: 26 })], pay: { gear: ['back', 'shoulders'] },
  },
  soles: {
    level: 23, name: 'Feet', giver: 'maudlin', after: ['north_road'], minLevel: 21,
    text: 'I\'d done his left foot before I noticed that he\'d no pulse. Well, you don\'t stop at one.\n\nHe says there\'s more. Bring me six worn soles, from Saint Orrin\'s. A boot\'ll tell you how far it\'s been.',
    calls: 'They\'ll not give them up for the asking! I did ask!',
    wait: 'They\'ll not give them up for the asking, I\'m afraid. I did ask.',
    done: 'Worn flat. Resoled with bark. Worn flat. Resoled with, what is that, a hymn book?\n\nThree years they\'ve been walking. They must have started the very day after. You\'d have to call a man by his name, to make him walk that far.',
    goals: [collect('footsore', 6, 'Worn soles', 'saint_orrins', 0.55)], pay: { gear: ['feet', 'legs'] },
  },
  dark_beacon: {
    level: 22, name: 'Before the Poplars', giver: 'nayle', ender: 'dole', weight: 0.7,
    text: 'YOU\'LL HAVE TO SPEAK UP! There\'s a ring for when they light the beacon. I can\'t find the beacon. There\'s a hill. There\'s trees.\n\nGo up there and look back, and see if you see me.',
    calls: 'NORTH! PAST THE DEER! I\'LL WAVE!',
    wait: 'NORTH. PAST THE DEER. I\'ll be waving on the hour.',
    done: 'He waved, did he? I\'ve been waving back for three years, he\'s never seen it.\n\nI lit it. You put that down. It burned from ten till five. And in the morning there was a man here with a tape measure, about some poplars.',
    goals: [explore('beacon', 'The top of Beacon Hill', { at: by('beacon', { want: 'high', within: 50 }), r: 28 }), see('Speak with whoever keeps it')], pay: { gear: ['trinket', 'head'] },
  },
  light_it: {
    level: 23, name: 'From Ten Till Five', giver: 'dole', ender: 'nayle', after: ['dark_beacon', 'the_list'], weight: 1.4,
    text: 'Then I\'ll light it again. Three years I\'ve turned that heap so it wouldn\'t rot.\n\nYou put the torch in, and keep them off until it\'s caught. There\'s some up here now who\'ll not like it.',
    calls: 'In low, at the back! It wants a minute to believe you!',
    wait: 'Get it in low, at the back. It wants a minute to believe you.',
    done: 'I SAW IT! So I rang it. It\'s like the noon one, only you stop, and that\'s the bit that means it.\n\nThey were all out on their roofs. I never saw so many people being so quiet.',
    goals: [defend('beacon_pyre', [['usher', 'lamp_bearer', 'lamp_bearer'], ['usher', 'reader'], ['usher', 'reader', 'lamp_bearer', 'lamp_bearer']], 23, 'The beacon lit', 'beacon')], pay: { gear: ['chest', 'waist'] },
  },
  walls: {
    level: 23, name: 'I\'ve Run Out of Wall', giver: 'lull', after: ['going_past'], minLevel: 21,
    text: 'Would you mind whispering? They give me their name, and I write it on the wall, and they lie down for a bit.\n\nAnd every evening up they get! Would you copy six pieces of wall?',
    calls: 'The charcoal\'s mine! If there\'s any in another hand, I\'d so like to know!',
    wait: 'The big charcoal ones are mine. If there\'s any in another hand, I\'d so like to know.',
    done: 'Nobody twice. That\'s something, isn\'t it? What does that say, there? "Sixth hour, called by Fairlode."\n\nThere\'s somebody reading out their names! And of course they get up. Wouldn\'t you, if you\'d been waiting?',
    goals: [use('name_wall', 6, 'Walls copied', 'saint_orrins')], pay: { gear: ['wrists', 'ring'] },
  },
  stand_down: {
    level: 23, name: 'Dismissed', giver: 'lull', after: ['walls', 'soles'], minLevel: 22,
    text: 'You can\'t tell a soldier to go in peace, he\'d want to know which column. When he\'s too tired to go on, you say his name, and "Dismissed", and you salute.\n\nWould you do seven? I start to cry.',
    calls: 'Name, dismissed, salute! He\'ll do it back! Don\'t look at his hand!',
    wait: 'Name, dismissed, salute. He\'ll do it back. Don\'t look at his hand, there isn\'t always one.',
    done: 'Did you see his shoulders? It\'s as though somebody\'s taken off a pack.\n\nThere\'s only four thousand one hundred and five to go. But there\'s one who won\'t have it. He goes round after us and gets them up again.',
    goals: [useOn('Discharge, in Brother Lull\'s Hand', 'Dismissing him', 'weak', ['footsore', 'still_aiming'], 7, 'Soldiers dismissed', 'saint_orrins')], pay: { gear: ['chest', 'hands'] },
  },
  sergeant: {
    level: 24, name: 'Close Up There', giver: 'lull', after: ['stand_down'], hard: true, weight: 1.8,
    text: 'Sergeant-Major Toll. He got them this far, in the dark. "They\'ll lie down when they\'re home, Brother." But nobody\'s ever going to open that gate.\n\nHe knows it. He can\'t tell them.',
    calls: 'Get in close, it\'s the only safe place! And tell him they were all present!',
    wait: 'Would you tell him they were all present? He\'d so like to hear it from somebody else.',
    done: 'All present. Oh, that was well done.\n\nIt\'s past six, and he hasn\'t shouted, and they\'ve just turned over. But it isn\'t him that wakes them. It\'s that drum in Fairlode. Somebody ought to read it to the end, and then say the word.',
    goals: [kill('toll', 1, 'Sergeant-Major Toll relieved', 'saint_orrins')], pay: { gear: ['weapon', 'offhand', 'legs'], rarity: 'rare' },
  },
  true_roll: {
    level: 24, name: 'The Roll of the Ninth', giver: 'thrip', ender: 'hester', after: ['light_it', 'sergeant', 'the_list'], hard: true, weight: 2.4,
    text: 'It has to be read. All of it, once, with the drum. And then one says "dismissed", and they can stop, and so can I.\n\nWould you beat it? Ask the Corporal first, on the Muster Fields. It\'s his drum.',
    calls: 'I\'ll do the reading! I\'ve sharpened a pencil! I don\'t know why!',
    wait: 'The Muster Fields. Speak to the Corporal first, it\'s his drum. I\'ve sharpened a pencil. I don\'t know why. I always do.',
    done: 'It took three hours. When he said "Pole, Thomas" I said "Yes". I didn\'t mean to. And then the woman next to me did it for hers, and after that it was every name.\n\nThere wasn\'t one surprised face in the whole four miles.',
    goals: [[ask('tarrant', 'Speak with Corporal Tarrant', 'The whole of it? To the end?\n\nI\'ve never got to the end. They only ever sent me the page for the day. I\'ll stand on your left. If the lads step off their posts, that\'s not them being bad, that\'s them wanting to hear.')], [defend('muster_drum', [['footsore', 'footsore'], ['usher', 'reader', 'footman'], ['footsore', 'footsore', 'still_aiming'], ['dead_captain', 'footsore']], 24, 'The true roll read', 'muster_fields')]], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 25 },
  },
};
