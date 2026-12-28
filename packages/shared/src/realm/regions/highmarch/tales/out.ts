import { explore, find, kill } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Out to the places of the Highmarch that nobody had been sent to. */
export const OUT: Readonly<Record<string, TaleDraft>> = {
  tell_the_bees: {
    level: 25, name: 'You\'re Supposed to Tell Them', giver: 'tobber', after: ['fourth_man', 'wedding'], minLevel: 23, weight: 1.5,
    text: 'I\'d eleven hives, down on the Summer Grass. I was going to see to them on the Tuesday, only I was in the song on the Monday.\n\nYou\'re supposed to tell them, when somebody\'s died. Would you? There\'ll be bears.',
    calls: 'South, where it\'s green! Knock first! Three times, not hard!',
    wait: 'South of here, where it\'s green. Knock first. Three times, not hard.',
    done: 'And did they go quiet, and then start up again, a bit lower? That\'s right. That\'s what they do.\n\nWell. That\'s off my mind. That\'s the only thing I\'d left on.',
    goals: [explore('summer_grass', 'The bees, told'), kill('hill_bear', 6, 'Bears, sent off the honey', 'summer_grass')], pay: { gear: ['shoulders', 'neck', 'hands'] },
  },
  the_first_item: {
    level: 25, name: 'Item One', giver: 'bodil', after: ['higher_wall', 'wedding'], minLevel: 23, weight: 1.5,
    text: '"Item one, the lintel." Both clans put up two stones, north of here, and couldn\'t agree who\'d lift the one across.\n\nIs it still in the grass? How heavy is it? Mind the wolves.',
    calls: 'Don\'t lift it! That would be a point for somebody!',
    wait: 'Don\'t lift it. That would be a point for somebody.',
    done: 'But that\'s four people. Two at each end. So neither could have done it alone, and they both saw that, and they stood there.\n\nI\'ve written to both halls. "Bring gloves." They\'ve both written back, "Which end?" It\'s word for word.',
    goals: [explore('north_gate', 'The lintel, in the grass'), kill('scree_wolf', 8, 'Wolves, not in the complaint', 'north_gate')], pay: { gear: ['wrists', 'legs', 'offhand'] },
  },
  nobody_there: {
    level: 25, name: 'I\'m Nobody', giver: 'fenn', after: ['wedding'], minLevel: 23, weight: 1.5,
    text: 'The Long Valley, to the east, is the best grass there is. Both clans tell me that nobody\'s using it.\n\nWell, I\'m nobody. Find me a corner where the wind isn\'t, and no bear.',
    calls: 'Look for two rocks, with a stream behind! I\'m only guessing!',
    wait: 'Look for two rocks, with a stream behind. I\'m only guessing.',
    done: 'By the two rocks. Yes. I\'ve been up there eleven times. I only wanted to hear somebody else say it.\n\nMorrit said, "If it\'s not in the song, how will anybody know you\'re there?" I said, "There\'ll be smoke."',
    goals: [explore('long_valley', 'A corner where the wind isn\'t'), kill('hill_bear', 6, 'Bears, asked to move along', 'long_valley')], pay: { gear: ['back', 'head', 'ring'] },
  },
  verse_please: {
    level: 25, name: 'VERSE PLEASE', giver: 'barto', after: ['wedding'], minLevel: 23, weight: 1.5,
    text: 'I\'ve a commission! From a giant! It came through the window. "VERSE PLEASE".\n\nI must know where the client sits. It\'s that mountain to the east with a dent in it. Try it for me. There\'s harpies.',
    calls: 'Lean back! See where it catches you! That\'s where the pause goes!',
    wait: 'Lean back. See where it catches you. That\'s where the pause goes.',
    done: 'You can see both halls from the one seat? Then he\'s watched the whole feud! And nobody ever asked him, we were all shouting.\n\nI\'ve got the first line. "I was there, and I was sitting down." It\'s slow. But it\'s got weight.',
    goals: [explore('giants_chair', 'The chair, sat in'), kill('crag_harpy', 6, 'Harpies, kept off the client', 'giants_chair')], pay: { gear: ['chest', 'waist', 'trinket'] },
  },
  with_a_spoon: {
    level: 25, name: 'With a SPOON?', giver: 'hask', after: ['wedding'], minLevel: 23, weight: 1.5,
    text: 'A Skarn woman killed a bear with a SPOON! It\'s on a stone! What have I been DOING?\n\nIt\'s southeast, by Craghollow. Read me every word! And ask that lowlander with the verses if he\'s got hers!',
    calls: 'Was there a run-up? Find out if there was a run-up!',
    wait: 'Was there a run-up? Find out if there was a run-up!',
    done: '"It was a big spoon." That\'s all? And then I expect she went home and finished the soup.\n\nI\'ve sent my nineteen lads down to the kitchen, each to get a spoon. One\'s come back with a whisk. I\'m frightened of him.',
    goals: [find('stone_4', 'Grete Skarn, and her stone'), find('courier_2', 'The lowlander with the song')], pay: { gear: ['weapon', 'wrists', 'hands'] },
  },
  shut_it: {
    level: 25, name: 'Were You Born in a Gale?', giver: 'ulla', after: ['same_nine_cows', 'wedding'], minLevel: 23, weight: 1.6,
    text: 'I\'ve had a letter, about Gran\'s house at the north end. "There is nothing left of it but the door." See if it\'s shut.\n\nPick bilberries on the way, and gentian. You don\'t come with empty hands.',
    calls: 'If you hear somebody say "Wipe your feet", then wipe your feet!',
    wait: 'North. If you hear somebody say "Wipe your feet", then wipe your feet.',
    done: 'Shut. And a note. "Take what you need. Shut it after you." That\'s not her hand. That\'s whoever was stopping there. They\'d nothing left, and they stood out in the wind, and they shut the door.\n\nI\'m not upset. There\'s a draught.',
    cheers: 'WHO LEFT THAT OPEN?',
    goals: [find('fruit_7', 'Bilberries, not to come empty'), find('herb_2', 'Gentian, higher up'), find('cellar_2', 'The door, and whether it is shut')], pay: { gear: ['neck', 'back', 'shoulders'] },
  },
};
