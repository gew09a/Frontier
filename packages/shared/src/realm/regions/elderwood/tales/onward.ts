import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who sends one on: to the villages of this country that nobody spoke of, and over its border. Errands, all of them: they never go stale, and nothing waits for them. */
export const ONWARD: Readonly<Record<string, TaleDraft>> = {
  bacon_door: {
    level: 15, name: 'Something Leaned on the Door', giver: 'agnes', ender: 'hollis', minLevel: 14, weight: 0.4,
    text: 'Hollis, out in the Deep Fern, knows every beast in the wood. He\'ll tell you so. He came in for bandage on Monday. A hare, he said.\n\nI\'ve sewn that man up for thirty rings. Take him some more, and look at his door.',
    calls: 'Look at the door!',
    wait: 'In the fern. Go by the road for as long as there is one.',
    done: 'Agnes worries. This is for a graze. I\'d have said it was hardly a bite at all, if I hadn\'t been there.\n\nMind the door. It opens the other way now. It\'s opened every way there is, since Sunday.',
    goals: [see('Take the bandage to Hollis')], pay: { goods: { potion: 2 } },
  },
  clean_stockings: {
    level: 16, name: 'She\'s Stopped Coming In', giver: 'mab', ender: 'ines', weight: 0.4,
    text: 'Ines rakes, up at Greenfall. She used to come down of a Thursday for a hot supper, with leaves in her hair, and nobody would say so.\n\nThat\'s three Thursdays. Take her a pie, and stay till she\'s put the rake down.',
    calls: 'Make her put the rake down!',
    wait: 'Up at Greenfall, it\'s hardly a step. Follow the sound of raking.',
    done: 'Is it Thursday? It can\'t be. I\'d got nearly to the edge.\n\nLeave it there, on the stump. No, that isn\'t the stump, that\'s just where they\'ve piled up. I\'ll eat it standing.',
    goals: [see('Take Ines her supper')], pay: { goods: { potion: 2 } },
  },
  ship_comes: {
    level: 17, name: 'It Comes Every Month', giver: 'sculley', ender: 'skerrow:quince', minLevel: 16, weight: 0.4,
    text: 'The ship comes every month! Only it didn\'t. I\'d said that it had, so then I couldn\'t very well ask.\n\nShe comes from Skerrow, up north, over the cliffs. There\'s a gentleman there from the Excise, who counts them. Has he got ours?',
    calls: 'She\'s got a green stripe! You can\'t miss her!',
    wait: 'North, where it\'s all cliffs. He\'ll be the one with the paper. She\'s got a green stripe. The ship.',
    done: 'A green stripe. Yes. She\'s on my list. I\'m afraid that it isn\'t the good list.\n\nYou\'re the first person in two years who has come here to ask me where a ship is. Everybody else tells me.',
    goals: [see('Ask the Excise about the ship')], pay: { goods: { potion: 2, stew: 1 } },
  },
  no_more_oil: {
    level: 19, name: 'Four Thousand Men, No Oil', giver: 'idony', ender: 'dawnreach:stiles', minLevel: 18, weight: 0.4,
    text: 'I\'d a standing order from Fairlode, over in Dawnreach. Lamp oil, for the garrison. Four thousand men. That\'s not an order, that\'s a pension.\n\nThen they\'d no more need of it. The men are still there. Ask what they do in the dark.',
    calls: 'Count the lamps, if you think of it!',
    wait: 'East, over the river. You\'ll see them before you see the town. Everybody says how still they stand.',
    done: 'Oil? No, no, we\'ve a contract now, with Fairlight. Splendid people. And the men are very good about the dark.\n\nThey never ask for anything, as a matter of fact. I\'ve always put it down to discipline.',
    goals: [see('Ask about the oil in Fairlode')], pay: { goods: { potion: 2, stew: 1 } },
  },
  fridays_pot: {
    level: 17, name: 'It\'s Friday, So There\'s a Pot', giver: 'agnes', ender: 'mab', minLevel: 16, weight: 0.4,
    text: 'It\'s Friday, so there\'s a pot. My husband went to the lake for reeds, and he stops at Mab\'s, in Rootholm. He\'ll be busy. He\'d have sent word, else.\n\nTake it up while it\'s hot? He likes the crust.',
    calls: 'Don\'t let him say he isn\'t hungry!',
    wait: 'Up the road to Rootholm, the Low Door. He sits by the window.',
    done: 'From Agnes. For Corwin. Put it down there, by the stool. No, the empty one. Well, they\'re all empty.\n\nIs it barley? I send the pot back empty every week, and I never say who ate it. Sit down, will you? I\'ve got to tell somebody.',
    goals: [see('Take the pot to Mab\'s')], pay: { goods: { potion: 2, stew: 1 } },
  },
};
