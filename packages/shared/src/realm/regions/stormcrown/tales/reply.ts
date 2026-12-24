import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/**
 * What the Host does on the Stormcrown, and to whom. For thirty years people have come up here to complain, and nobody has
 * answered. Now somebody has: the complaint has been received, and it will be dealt with. Levels 43 to 47.
 */
export const REPLY: Readonly<Record<string, TaleDraft>> = {
  wrote_back: {
    level: 43, name: 'We Have Received Yours Of', giver: 'osgood', after: ['pane_seventeen'], minLevel: 40, weight: 1.2,
    text: 'They wrote back! "Yours will be dealt with." Only it\'s not from him upstairs, it\'s the Host. They\'ve put a light at the first step, and a man who writes down names.\n\nI\'m not one to make a fuss. Would you?',
    calls: 'I wouldn\'t like them to think that I was complaining!',
    wait: 'I wouldn\'t like them to think that I was complaining.',
    done: 'I\'ve got their book. "Tilley, 43rd, glass, bears a grudge." I don\'t! I\'ve only got a list.\n\nHe\'d put a line under it. "Useful." I don\'t know why, but that\'s the bit I don\'t care for.',
    goals: [hold('first_step_beacon', 'The First Step Beacon put out')], pay: { gear: ['back', 'neck', 'hands'] },
  },
  a_cup_a_day: {
    level: 43, name: 'A Cup a Day', giver: 'sabeen', after: ['calves'], minLevel: 40, weight: 1.3,
    text: 'A man came, with a clean coat. "There is work. A cup a day." Eleven of us cut stone, on a meadow southwest.\n\nMy cousin brings half of it to my daughter. He walks slowly, so as not to spill. End it.',
    calls: 'They will not stop when you shout! Take away the hammers!',
    wait: 'They will not stop when you shout. They have been told that who stops gets nothing. Take away the hammers.',
    done: 'He has slept for two days. There was a barrel, where the man with the coat sat. It had been full the whole time.\n\nMy daughter asked why he did not give it to them. I always knew an answer. This time I said, "Drink."',
    goals: [hold('chisel_meadow', 'Chisel Meadow shut')], pay: { gear: ['hands', 'legs', 'offhand'] },
  },
  brown_with_barley: {
    level: 44, name: 'It\'s Brown, It\'s Got Barley In', giver: 'betha', after: ['four_hours'], minLevel: 41, weight: 1.3,
    text: 'There\'s no wood. It always blows in, whole trees! And now the Host\'s got a yard, southeast, Windfall, and a board. "What falls is the Host\'s."\n\nI\'ve had four struck lads, and gave them their soup cold. I\'m not having it.',
    calls: 'Take the barrow! If it\'s got leaves on, leave it, it spits!',
    wait: 'Take the barrow. If it\'s got leaves on, leave it, it spits.',
    done: 'That\'s a boil. That\'s the best noise there is. I\'ve turned his board round. "What falls, come and get it."\n\nThere was a door in with it, painted blue. I\'ve stood it up behind the tent. They knock on it when they come back.',
    goals: [hold('windfall_yard', 'Windfall Yard shut')], pay: { gear: ['chest', 'waist', 'trinket'], goods: { watch_soup: 3 } },
  },
  basket: {
    level: 44, name: 'Nine Times a Night', giver: 'nan', after: ['touch_ground'], minLevel: 41, weight: 1.2,
    text: 'Eleven years I\'ve stood on the roof with a spoon, and never once. Now soldiers have put a basket on a pole, up north, and it gets struck nine times a night! A basket!\n\nI\'ve never begrudged anybody theirs. But that\'s queue-jumping.',
    calls: 'Don\'t touch the pole! Or do! No, don\'t!',
    wait: 'Don\'t touch the pole. Or do! No. Don\'t, I\'d never hear the end of it.',
    done: 'I went up last night and stood where it had been, with the spoon. And it came! It went, "Oh," and the whole hill was white.\n\nIt hit the basket. It was lying there next to me. They\'ve been so kind about it.',
    goals: [hold('cloud_foot_beacon', 'The Cloud Foot Beacon put out')], pay: { gear: ['wrists', 'head', 'ring'] },
  },
  pear_tree: {
    level: 45, name: 'Tied to a Pear Tree', giver: 'gundel', ender: 'wilfred', after: ['arrived'], minLevel: 42, weight: 1.3,
    text: 'There\'s sixty soldiers on that ledge to the northwest, and they\'ve tied everything down, to a pear tree. It\'s in fruit.\n\nWilfred Orme, on the ledges, has asked after one for three years. Cut it loose, and tell him.',
    calls: 'Look what\'s on the end of a rope before you cut it!',
    wait: 'If you cut a rope, look first what\'s on the end of it. Then stand back.',
    done: 'With a bit off, on the left, where the swing was? That\'s her! She\'s got eleven pears on.\n\nI\'d thought that I\'d take her home. But there\'s a view here, and she\'s got her feet down. I\'ve asked Gundel to put, "Found."',
    goals: [[hold('tied_down', 'The camp Tied Down cut loose')], [see('Tell Wilfred about the tree')]], pay: { gear: ['feet', 'shoulders', 'back'], goods: { cloud_cheese: 3 } },
  },
  out_of_breath: {
    level: 45, name: 'When They\'ve Got Their Breath', giver: 'talla', after: ['about_enough'], minLevel: 42, weight: 1.4,
    text: 'We\'ve had visitors. Sixty, in iron, and not one could speak. I gave them tea. They\'ve come to deal with Hanno, and count the beasts, for the war.\n\nThey\'re camped down the hill till they\'ve got their breath.',
    calls: 'He waved to them! He thinks that they\'ve come about the dog!',
    wait: 'He\'s not heard a word of it. He waved to them. He thinks that they\'ve come about the dog.',
    done: 'Off down the hill, bumpety-bump. He says, "They\'d very good manners. Nobody said a word."\n\nI\'ve washed sixty cups. Who sent them, dear? What complaints? Oh, you needn\'t. I can see that you know. Have a biscuit.',
    goals: [hold('thin_air', 'The camp Thin Air cleared')], pay: { gear: ['legs', 'chest', 'neck'] },
  },
  withdrawn: {
    level: 47, name: 'Cannot Be Withdrawn', giver: 'winifred', after: ['wrote_back', 'out_of_breath'], minLevel: 44, weight: 2.4, hard: true, group: 3,
    text: 'We have withdrawn it, all forty-four complaints. The reply: "Passed to the Rodman, for Thursday." He keeps lightning in jars, at the Rodhouse. One sends it up to the person concerned.\n\nHe is ninety-three! That it be stopped. Carried.',
    calls: 'It\'s Wednesday! I only mention it!',
    wait: 'It\'s Wednesday. I only mention it.',
    done: 'It went straight up, and lit the whole mountain, and one could see right to the top. There\'s a light in a window there. There\'s washing.\n\nMr Voss said, "Is that all it is?" Is there any other business? No? I believe that\'s the first time.',
    goals: [hold('rodhouse', 'The Rodhouse taken')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 48 },
  },
};
