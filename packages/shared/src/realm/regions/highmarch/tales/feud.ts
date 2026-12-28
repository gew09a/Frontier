import { collect, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Two clans, one umpire, a wet loaf, and some young men who have read to the end. Levels 21 to 24. */
export const FEUD: Readonly<Record<string, TaleDraft>> = {
  umpire: {
    page: 4, level: 22, name: 'The Goat Is Still Disputed', giver: 'morrit', ender: 'bodil', after: ['nine_cows', 'ask_the_dead'], minLevel: 20, weight: 0.5,
    text: 'You\'ve knocked a Tolm over, so you\'ll have to go in the book!\n\nThe umpire\'s at the Ring, north, by the bridge. Tell her five cows and a shout.',
    calls: 'And that the goat is still disputed! She\'ll close her eyes for a bit!',
    wait: 'North, over the lake. Take her something to eat. She\'s paid by both of us, so she\'s hardly paid.',
    done: 'Five cows, one shout. I\'ll allow it. Bodil, umpire. Nobody under sixteen, nobody on the day of a funeral, and no edges.\n\nThat stone, standing by itself? There\'s thirty-one names on that. I don\'t give points for those.',
    goals: [see('Report to the umpire at the Ring')],
  },
  wet_loaf: {
    level: 22, name: 'The Worst Person in the Highmarch', giver: 'brannick', ender: 'esk', after: ['nine_cows', 'ask_the_dead'], minLevel: 20, weight: 0.6,
    text: 'I need an insult taken to Galehold, for Esk Tolm. She called me a wet loaf, in front of forty men!\n\n"You\'ve a voice like a gate, and I\'d know it anywhere." Say it to her face.',
    calls: '"I\'d KNOW it." Not "I know it"! Do you think it wants her hair in?',
    wait: '"I\'d know it anywhere." Not "I know it". "I\'d KNOW it."',
    done: '"I\'d know it anywhere." And that\'s an insult, is it? What did he look like when he said it? No. I don\'t care.\n\nStop there. I\'ll have to answer that. I shall want a better word than "loaf".',
    goals: [see('Insult Esk Tolm at Galehold')],
  },
  better_word: {
    level: 23, name: 'Something to Remember It By', giver: 'esk', ender: 'brannick', after: ['wet_loaf'], minLevel: 21,
    text: 'You send something with an insult, so he\'s to look at it every day. Five roof crow\'s feathers, off the Grazings, for that hat.\n\nAnd tell him he couldn\'t find his own feet in the dark.',
    calls: '"And you ought to have somebody with you!" What are you smiling at?',
    wait: 'Long ones. If they\'re short he\'ll think that I don\'t mean it.',
    done: '"You ought to have somebody with you." Was she angry? Was it the kind where she goes red just here?\n\nAnd five! You send one, in a dead fish, that\'s the custom. I\'ll need to sit down. I\'m going to need a much bigger insult.',
    goals: [collect('roof_crow', 5, 'Long black feathers', 'upper_grazings', 0.85)], pay: { gear: ['back', 'hands'] },
  },
  same_nine_cows: {
    level: 23, name: 'The Same Nine Cows', giver: 'ulla', after: ['other_half'], minLevel: 21,
    text: 'The Varrick have had nine of my cows, off the Upper Grazings! The red one\'s Duchess.\n\nBring me five. Leave the calves. The green on their ears comes off with spit.',
    calls: 'And shout "TOLM"! It\'s a short name, you\'ve got to lean on it!',
    wait: 'And shout "TOLM". It\'s a short name, you\'ve got to lean on it.',
    done: 'Five! Fat as bishops. Duchess was at the gate before I\'d got my boots on. She\'d let herself in.\n\nI\'ll deny this, but when they\'ve got her, over there, I ask people how she\'s looking.',
    goals: [use('painted_cow', 5, 'Cows led home, again', 'upper_grazings'), kill(['varrick_raider', 'varrick_seer'], 6, 'Varrick raiders knocked flat', 'upper_grazings')], pay: { gear: ['chest', 'waist'] },
  },
  higher_wall: {
    level: 22, name: 'Improper Masonry', giver: 'bodil', after: ['umpire'],
    text: 'There\'s a wall south of here, along the lake. Every night they pull a bit down, and every morning it\'s a yard higher.\n\nThe new stones have marks on. Copy me five, I want to know who to fine.',
    calls: 'Mind who\'s behind it! They call that "keeping an eye on it"!',
    wait: 'There\'s always somebody lying behind it, from one side or the other. They call that "keeping an eye on it".',
    done: 'Pictures. Two little men, fighting. The same two with a wall between. And here they\'ve got their backs against it, having their dinner.\n\nThat\'s no boundary. That\'s a neighbour who\'s had enough of the noise. But look at the size of the chisel.',
    goals: [use('wall_stone', 5, 'Mason\'s marks copied', 'march_wall')], pay: { gear: ['wrists', 'feet'] },
  },
  no_edges: {
    level: 25, name: 'No Edges', giver: 'bodil', after: ['quorum'], minLevel: 23,
    text: 'There\'s a camp up by the Cairns. Green lads and blue lads round one fire, at last! And they\'ve painted their faces red, and they\'ve been sharpening.\n\nFile down all you find, and knock some sense in.',
    calls: 'Both sides of the blade! Then try it on your thumb!',
    wait: 'Both sides of the blade. Then try it on your thumb. Then do it again.',
    done: 'Seventy-two years it took to put thirty-one names on that stone. There was enough here for one Tuesday.\n\nThey aren\'t wicked. They had it sung to them in the cradle. Nobody went back up to tell them it was a song.',
    goals: [use('edge_rack', 5, 'Racks of blades filed blunt', 'cairn_camp'), kill(['hothead', 'red_seer'], 8, 'Ninety-Niners knocked flat', 'cairn_camp')], pay: { gear: ['head', 'offhand'] },
  },
  gorrin: {
    level: 25, name: 'He Never Went In to Dinner', giver: 'bodil', after: ['no_edges'], hard: true, weight: 1.7,
    text: 'Gorrin Varrick has two brothers on that stone. Everyone else sings it, and goes in to dinner. He never went in.\n\nHe\'s got the big tent, up at the red camp. Stop him.',
    calls: 'When he\'s hurt he doesn\'t get slower! He gets surer!',
    wait: 'He\'ll tell you which verse you\'re in. You\'re not in any verse. You tell him that.',
    done: 'He came here once, about nine, and read the whole board, and asked me who\'s winning. I said it wasn\'t that sort of a game.\n\nAnd he stood there thinking, then what sort is it? I\'d nineteen years to go and tell him.',
    goals: [kill('gorrin', 1, 'Gorrin Varrick stopped', 'cairn_camp')], pay: { gear: ['weapon', 'chest', 'shoulders'], rarity: 'rare' },
  },
};
