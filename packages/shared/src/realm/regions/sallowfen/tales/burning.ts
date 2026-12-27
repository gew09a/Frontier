import { hold } from '../../host.ts';
import type { TaleDraft } from '../../../draft.ts';

/**
 * What the Host does in the Sallowfen, and to whom. The Kiln burns peat. In the fen nobody is buried, one is laid in the
 * peat to keep. So where do the carts go? Levels 14 to 18, ending at Mudwall.
 */
export const BURNING: Readonly<Record<string, TaleDraft>> = {
  double: {
    level: 15, name: 'He Paid Double', giver: 'dorcas', ender: 'ansel', after: ['faces'], weight: 1.2,
    text: 'There\'s a buyer in a grey coat who pays double for my peat, and never turns one over. Everybody turns them over.\n\nHe\'s a camp out east, on the duckboards. Stop the carts, and get Ansel Oar to look. He lives hard by, and he\'d know them.',
    calls: 'Don\'t you turn any over! You\'d not know what you were looking at! Well, you would!',
    wait: 'Don\'t you turn any over. You\'d not know what you were looking at. Well, you would.',
    done: 'Three. In the first cart. One of them has plaits.\n\nIt goes north, all of it, to a fire that they never let out. I\'ll put these back tonight. I\'ve still got her post.\n\nYou needn\'t tell Dorcas about the plaits. I\'ll do that. She\'ll want to come and see where.',
    goals: [hold('duckboard_camp', 'The carts at Duckboard stopped')], pay: { gear: ['chest', 'hands', 'legs'] },
  },
  left_out: {
    level: 16, name: 'What He Left Out', giver: 'hal', after: ['plank'], weight: 1.5, hard: true,
    text: 'Shut that.\n\nThey\'ve a fort on stilts, out north-west. My father told them how it\'s done. And the day he died he laughed, and said, "I left one thing out." Take it, and look at the feet.',
    calls: 'Don\'t say anything to anybody! Just look at the feet!',
    wait: 'Look at the feet. Don\'t say anything to anybody. Just look at the feet.',
    done: 'It\'s the salt. You\'ve got to go down twice as deep, or the worm\'s in it by the second winter. It\'s the first thing he ever taught me.\n\nIt was leaning, was it? No, show me with your hand.',
    goals: [hold('stilt_fort', 'The Stilt Fort taken')], pay: { gear: ['weapon', 'offhand', 'feet'], rarity: 'rare' },
  },
  one_to_ten: {
    level: 15, name: 'One to Ten', giver: 'nib', after: ['false_lights'], weight: 1.5, hard: true,
    text: 'You were number eleven. Nobody\'s ever asked about one to ten.\n\nThey went over before breakfast, in a row, to Fort Leech, along the west dyke. They never came back. Fetch them home.',
    calls: 'Number six has got a goose under his arm! You\'ll know him by the goose!',
    wait: 'There was one with a goose under his arm. That\'s number six. You\'ll know him by the goose.',
    done: 'They came back over in the wrong order. I said, "One," and this old man says, "I think you\'ll find that I\'m a return."\n\nI\'ve ruled a column. It says "Home". Everybody got a bun. Number six gave half to the goose.',
    goals: [hold('fort_leech', 'Fort Leech taken')], pay: { gear: ['chest', 'weapon', 'trinket'], rarity: 'rare' },
  },
  penny_each: {
    level: 17, name: 'Looking, Per Head', giver: 'josiah', after: ['forty_blankets'], weight: 1.2,
    text: 'They\'ve barred the causeway. A penny if you\'re looking for one. Tuppence for two.\n\nI had a woman on Thursday with five. She\'d threepence. I could see her working out which.\n\nIt\'s north, where the road\'s narrow.',
    calls: 'I\'ll have the horse ready. I\'m not doing anything else.',
    wait: 'North, where the road\'s narrow. I\'ll have the horse ready. I\'m not doing anything else.',
    done: 'She went through this morning. All five. She didn\'t have to say them in any order.\n\nThat\'s the most I\'ve said since March.',
    goals: [hold('causeway_bar', 'The Causeway Bar lifted')], pay: { gear: ['wrists', 'waist', 'back'] },
  },
  dry_ground: {
    level: 15, name: 'The Only Dry Ground in the Parish', giver: 'ambrose', after: ['pegs'], weight: 1.2,
    text: 'I have surveyed eleven hundred acres here, and one of them is dry. It is a knoll, in the east. It has a thistle. I go there on my birthday.\n\nSoldiers have lit a beacon on my thistle.',
    calls: 'I grew up in a cellar! I should like you not to laugh!',
    wait: 'It\'s just high enough to see over the reeds. I had thought that I might build a bench.',
    done: 'It is quite dry. I took my shoes off.\n\nA person came by with a cow, and said, "Lovely and dry up there," and I moved over. The cow sat down as well. I shall have to tell the directors something.',
    goals: [hold('dry_knoll_beacon', 'The Dry Knoll\'s beacon put out')], pay: { gear: ['feet', 'neck', 'ring'] },
  },
  kindling: {
    level: 17, name: 'Eleven Posts', giver: 'ansel', after: ['likeness', 'double'], weight: 1.4,
    text: 'Yesterday I had eleven posts come back to me, chopped for kindling. It\'s good peat, under a grave. That\'s Josie Kettle. I did those ears.\n\nThey\'re at Blackspade Cuttings, south of here. I\'d like it if they stopped.',
    calls: 'If you find any more, lay them face up! They don\'t care to be face down!',
    wait: 'If you find any more of them, lay them face up. They don\'t care to be face down. You wouldn\'t.',
    done: 'The whole fen came, and carried them back in on doors.\n\nSome, nobody could be sure of. I\'ve stood their posts in a ring, looking in, and they can sort it out. I\'ve done Josie a new one. I got her ears right the first time.',
    goals: [hold('blackspade_cuttings', 'Blackspade Cuttings shut down')], pay: { gear: ['shoulders', 'legs', 'offhand'] },
  },
  my_spades: {
    level: 16, name: 'With My Spades', giver: 'dorcas', after: ['double'], weight: 1.4,
    text: 'I\'d forty cutters. I\'ve got twelve. The rest are on a line in the Long Trench, southeast, cutting straight for the Posts.\n\nAnd they\'ve got my spades. I know it\'s not the thing to mind about.',
    calls: 'They\'ll be too tired to run! You\'ll have to make it so there\'s no need to!',
    wait: 'They\'ll be too tired to run. You\'ll have to make it so that there\'s no need to.',
    done: 'Twenty-eight, and each one had brought his own spade. I said, "Take a week," and nobody went.\n\nThen Meg Trough got up, and took hers, and began to fill it in. From the Posts end. Nobody\'s asked what I\'m paying.',
    goals: [hold('long_trench', 'The Long Trench stopped')], pay: { gear: ['chest', 'waist', 'hands'] },
  },
  pumping: {
    level: 16, name: 'They Are Pumping the Sea', giver: 'harriet', after: ['wave_back'], weight: 1.4,
    text: 'Those idiots at the Sump have sixty people on a pump, and it goes round the back and in again! I watched a duck go round.\n\nSixty people, you great lump! What are you standing here for?',
    calls: 'It\'s the only place in the fen that\'s wetter than when they started!',
    wait: 'You can\'t miss it. It\'s the only place in the fen that\'s wetter than when they started.',
    done: 'There was a girl who couldn\'t stop. She was sat there with a mug, going up and down. So I did it as well, and we went slower, and slower.\n\nWhat are you looking at? I\'ve got soup in my eye.',
    goals: [hold('sump', 'The pumps at the Sump stopped')], pay: { gear: ['head', 'feet', 'back'] },
  },
  not_the_moon: {
    level: 17, name: 'It Isn\'t the Moon', giver: 'pim', after: ['third_bell'], weight: 1.2,
    text: 'He said a whole sentence! He said, "That\'s not the moon."\n\nIt\'s the soldiers\' light, south by the shore. The eels think it\'s time to get married, and they come right up the bank to it!',
    calls: 'If you pick one up, wet your hands first! He says that\'s manners!',
    wait: 'If you see any on the grass, they don\'t mind being picked up, only wet your hands first. He says that\'s manners.',
    done: 'It was dark as anything, and it was ages, and then the real one came up. And you could see them go. The whole water was sort of combed.\n\nAnd Osk said, "There." And he\'s let me have the good bucket.',
    goals: [hold('eel_light', 'The Eel Light put out')], pay: { gear: ['wrists', 'ring', 'neck'] },
  },
  dear_brother: {
    level: 17, name: 'Four Hundred, Facing the Sea', giver: 'matthias', after: ['bottles'], weight: 1.3,
    text: '"My dear brother. Four hundred soldiers are on the beach. At low tide they walk out up to their belts, and back. There is nothing out that way but Skerrow.\n\nA person has come. They have a sword."',
    calls: '"I think that they would like to be asked!" Would you? I\'ll leave a space!',
    wait: '"They have not come back yet. I have left a space."',
    done: '"The whistle has stopped. There are a great many boots on the beach, in pairs, and no one in them.\n\nOne asked me if the sea was always that cold. He was from the Downs, and he had only ever wanted to look at it."',
    goals: [hold('low_tide_lines', 'The Low Tide Lines broken up')], pay: { gear: ['chest', 'shoulders', 'back'] },
  },
  dropped_it: {
    level: 18, name: 'The One Who Dropped It', giver: 'mercy', after: ['short_reed', 'kindling', 'my_spades'], weight: 2.2, hard: true, group: 3,
    text: 'One girl felt the short reed too, my duck, and she ran. Sixty years ago.\n\nThey call her the Reedmaster now. She\'s in Mudwall, and she\'s shown those soldiers every channel we\'ve got.',
    calls: 'Take people with you! And if she looks at your hands, don\'t close them!',
    wait: 'Take people with you. She knows the water, and she\'ll use it. And if she looks at your hands, don\'t close them.',
    done: '"Tell her it was the left one." Yes. It was. Sixty years I\'ve told myself that she couldn\'t have known.\n\nThey\'ll lay her to keep. I\'ve told Ansel to do her at seventeen.',
    goals: [hold('mudwall', 'Mudwall taken')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 19 },
  },
};
