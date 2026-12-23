import { kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Ballast, where they put a stone on it, and what that weighs at the other end. Levels 48 to 49. */
export const WEIGHT: Readonly<Record<string, TaleDraft>> = {
  weigh_in: {
    level: 48, name: 'Both Feet on the Plate', giver: 'berengaria', ender: 'dorcas', after: ['cut_clean'], weight: 0.5,
    text: 'Go and be weighed. No, I\'m serious, they\'ll not talk to you till you have been. Ballast, down in the south, they were quarrymen. When it tore, they put stones on the roofs so the roofs wouldn\'t go. Then they put some on the barn. That\'s twenty-six years ago, and they\'ve never stopped, and nobody can say it doesn\'t work, because there they still are.\n\nThey\'re two of my ropes behind. I\'ve written. Dorcas Plumb wrote back. She wrote "Busy".',
    wait: 'When you\'re asked for your weight, don\'t take anything off it out of vanity. They\'ve a scale.',
    done: 'Stand there. Both feet.\n\nThirteen stone, with the boots. Good boots. You can come in.\n\nFrom the Ropewarden. Two ropes. I know. Hands are on the wall. Wall won\'t stay. Tell her that, or don\'t. Sit. Not that chair. That one\'s light.',
    goals: [see('Report to Dorcas Plumb in Ballast')],
  },
  walls_walk: {
    level: 48, name: 'Whitewash', giver: 'hod', after: ['weigh_in'],
    text: 'Built it Monday. Good wall. Tuesday, gone.\n\nGets up at night. Goes about. Comes back a different shape, or doesn\'t. It\'s not stupid. It was a hill before, and nobody asked it.\n\nKnock six down. Then whitewash, one stroke, on the big stone. So I know which is mine. I\'ll carry them home. I\'ll carry them home again.',
    wait: 'One stroke. Not the small stones. The big one thinks it\'s in charge.',
    done: 'Six. That\'s the sheepfold. That\'s the pigs. That\'s my father\'s. He laid that corner. Look at it. Not a hair out.\n\nUsed to talk to it while he worked. I thought he was going soft. I don\'t talk to mine. I put them up and I go in.\n\nHm.',
    goals: [useOn('Bucket of Whitewash', 'One stroke', 'dead', 'walking_wall', 6, 'Walls marked', 'loose_ground')], pay: { gear: ['shoulders', 'chest'] },
  },
  ceiling: {
    level: 48, name: 'As Far Up As It Goes', giver: 'dorcas', after: ['weigh_in'],
    text: 'My husband\'s on the ceiling.\n\nNot a way of speaking. He was eleven stone. His brother went across, the night. He didn\'t say much about it. Then he said less. Then he was nine stone, and he ate the same. Seven at Easter. I had lead sewn in his coat. Last month I came in with the tea, and he was up by the lamp.\n\nThe farms on the Slant are empty. Every window has weights in it, iron, on a cord. Bring me six. I can\'t hang stones on him. It looks like a punishment.',
    wait: 'In the window frame, behind the board. Pull the cord. It comes out by itself.',
    done: 'Eighteen pound. That\'s got his feet down as far as the table.\n\nHe asked who fetched them. First thing he\'s said since harvest. I said, somebody with good boots. He said, is it raining out? I said no. He said, Rafe always hated the rain.\n\nThat\'s his brother. He said his name. I put him on the scale after, and I don\'t understand it. He was two pounds heavier, and I\'d taken the iron off.',
    goals: [use('sash_weight', 6, 'Sash weights', 'slant')], pay: { gear: ['waist', 'legs'] },
  },
  immovable: {
    level: 49, name: 'Moved Once', giver: 'hod', after: ['walls_walk'], hard: true, weight: 1.7,
    text: 'That\'s Immovable. Up the field. You\'ll have seen it and thought it was the field.\n\nMarker stone. Middle of the old parish. Older than walls. They put the line through it, the judge\'s line. Right through. And it got up.\n\nEverything that walks here walks after it. I can build till I\'m dead. Knock it down. It throws. When it draws the ring, stand close in, the middle\'s clear. I\'d come. I don\'t like to see a thing like that fall.',
    wait: 'Close in, when it draws. The middle\'s clear.',
    done: 'There\'s a cut in it. See. Straight as anything. Not with a chisel. They drew it on paper, and it went through the stone.\n\nI\'ve set it up again. Where it was. I said something to it first. I\'ll not tell you what. It\'s not moved.\n\nThe walls came back. All of them. They\'re standing about in the yard like cows.',
    goals: [kill('immovable', 1, 'Old Immovable laid down', 'loose_ground')], pay: { gear: ['shoulders', 'offhand', 'legs'], rarity: 'rare' },
  },
  lighten: {
    level: 49, name: 'Take Some Off', giver: 'dorcas', after: ['ceiling', 'roster'], weight: 1.2,
    text: 'I weigh things. It\'s what I\'m for. So I\'ve weighed it.\n\nNinety thousand ton, we\'ve put on this end. Every one of them so we\'d not go up. Now the Ropewarden sends to say there\'s people on the ropes. Holding. Then who\'s got that, at their end? If I put a stone on here, who\'s got it? I was up all night.\n\nI\'ve not told the village. They\'ll want to think about it, and they think slowly. There\'s six heaps on the Loose Ground nobody\'d miss. Take the top off them. I\'ll stand at the post and watch the rope.',
    wait: 'From the top, one at a time. If you feel light, sit down.',
    done: 'I\'d my hand on it. You took the first lot off, and it went slack, this much. A finger. I thought, that\'s it, I\'ve killed somebody.\n\nThen it came up. From the other end. And a bit more. They were doing it too. They\'d taken one of theirs off.\n\nWe went on like that till dark. One off, one off. Like two people getting up from a bench. Edric came out to look. On his feet. He held my arm, but that\'s just how he walks.',
    goals: [use('ballast_heap', 6, 'Heaps lightened', 'loose_ground')], pay: { gear: ['ring', 'back'] },
  },
};
