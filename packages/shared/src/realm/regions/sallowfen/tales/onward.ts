import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who sends one on: to the villages of this country that nobody spoke of, and over its border. Errands, all of them: they never go stale, and nothing waits for them. */
export const ONWARD: Readonly<Record<string, TaleDraft>> = {
  no_eels: {
    level: 12, name: 'No Eels on Tuesday', giver: 'abel', ender: 'pim', weight: 0.4,
    text: 'Tuesdays I get Osk Weir\'s eels, from Bellwater. This Tuesday there weren\'t any. Well. I\'ve known nothing come before.\n\nOnly he\'s never late, he hasn\'t the conversation for it. Would you ask the boy? The boy does the talking.',
    calls: 'Ask the boy! Not Osk! You\'ll be there till Thursday!',
    wait: 'Bellwater, southwest. Ask the boy. If you ask Osk you\'ll be there till Thursday.',
    done: 'He hasn\'t got any! He\'s stopped pulling the traps up, he just sits there and listens to them!\n\nIt isn\'t his back. I asked. I asked eleven different ways.',
    goals: [see('Ask after the eels at Bellwater')], pay: { goods: { potion: 2 } },
  },
  four_pages: {
    level: 13, name: 'Four Pages About Barley', giver: 'olwen', ender: 'ambrose', minLevel: 12, weight: 0.4,
    text: 'A gentleman at Peat Landing has written me four pages, with the word "barley" nine times. The fen, he says, is about to be dry.\n\nI have the only dry floor in it. Go and see what he knows. Do not buy anything.',
    calls: 'Do not buy anything!',
    wait: 'West, at Peat Landing. Do not buy anything. He will say that you needn\'t.',
    done: 'The lady in the tower! She read all four? And she asks what I know. My dear friend, one does not know. One invests.\n\nYou came by the road, so you\'ve seen it. I don\'t say look at it. I say picture it.',
    goals: [see('See the gentleman at Peat Landing')], pay: { goods: { potion: 2 } },
  },
  right_boot: {
    level: 13, name: 'Still Only a Right', giver: 'jessamy', ender: 'harriet', minLevel: 12, weight: 0.4,
    text: 'One boot came down the river, with me in it. A right.\n\nThere\'s a Moll in Mudhaven sells left ones, and never says where from. They\'ll not talk to us, out there. Take it with you, and see if anybody looks at it twice.',
    calls: 'It\'s a right one! Don\'t let them sell you it back!',
    wait: 'Mudhaven, out west, where the ground gives up. It\'s a right boot. Size of my hand.',
    done: 'That\'s never a Reedwick boot. That\'s tiny. Who wears that?\n\nOh. Well, nobody here lost a baby in a boot, we\'d know, we shout about everything. But Moll looked at it twice, and she\'s gone round the back to blow her nose.',
    goals: [see('Show the boot in Mudhaven')], pay: { goods: { potion: 2 } },
  },
  long_and_thin: {
    level: 14, name: 'Sharp Since Tuesday', giver: 'rafe', ender: 'ansel', minLevel: 13, weight: 0.4,
    text: 'Ansel Oar\'s chisels. He does the faces, for the posts, out east where they lay people. They\'ve been sharp since Tuesday, and he\'s not come.\n\nHe always comes. Take them over, would you? Handles first.',
    calls: 'Handles first!',
    wait: 'East, where the posts are. Carry them handles first. I\'ve had to say that before.',
    done: 'Handles first. Somebody\'s told you.\n\nI haven\'t been carving. I\'ve been going round them of an evening with my hand out, like a man in a dark house. There\'s faces here that I know I finished, and I can\'t find the noses.',
    goals: [see('Bring Ansel Oar his chisels')], pay: { goods: { potion: 2 } },
  },
  bottle_man: {
    level: 14, name: 'Mind the Bottles', giver: 'pell', ender: 'matthias', minLevel: 13, weight: 0.4,
    text: 'A man up the beach throws bottles in the sea. Every evening, one. They come back in, and I run over them with the sledge.\n\nI\'d like him to know where they go. You tell him. I\'d make a mess of it.',
    calls: 'Be nice about it!',
    wait: 'North, by the string. He\'s very polite. That\'s what makes it hard.',
    done: 'Under a sledge? How very uncomfortable for them.\n\nNo, I see what your friend means me to understand. I have a notion of it myself, in the mornings. By the evening it has generally gone, and I find that I have the paper out.',
    goals: [see('Speak with the man at Stringtown')], pay: { goods: { potion: 2 } },
  },
  no_oak: {
    level: 14, name: 'No Oak, With Regret', giver: 'wilkin', ender: 'hal', minLevel: 13, weight: 0.4,
    text: 'Hal Ladder asks for oak, every spring, and I send him a form. "No oak, with regret." That\'s eleven forms.\n\nIt came to me last night that he may be up to something. Take him this year\'s, and look at what he\'s standing on.',
    calls: 'Look at the legs!',
    wait: 'Southeast, where the houses are on legs. Look at the legs.',
    done: '"With regret." He\'s got a nice hand. I\'ve kept them all, they\'re under the short leg.\n\nDon\'t lean on that. You came to see what it\'s for? Look down. That was a cellar. That was a floor, and so was that.',
    goals: [see('Take the form to Hal Ladder')], pay: { goods: { potion: 2 } },
  },
  with_a_ribbon: {
    level: 16, name: 'It Used to Have a Ribbon On', giver: 'ansel', ender: 'elderwood:bettany', minLevel: 15, weight: 0.4,
    text: 'My alder comes from the Elderwood. It used to have a ribbon on. Somebody asked the tree, and it said yes.\n\nThis year it\'s come sawn, with a number. Would you go up and ask who\'s giving it away?',
    calls: 'Ask nicely! They like to be asked!',
    wait: 'North, past the downs, till you can\'t see the sky. There\'s a gate in a hedge. Ask there. Ask nicely.',
    done: 'A number? On an alder? No. We\'d have asked.\n\nI tied those ribbons. I\'ve still got the reel. I thought he\'d stopped wanting them. And all this while there\'s been timber going down that river, and nobody on this side gave it.',
    goals: [see('Ask at the gate of Thornglade')], pay: { goods: { potion: 2, stew: 1 } },
  },
  war_or_fair: {
    level: 18, name: 'A War, or a Fair', giver: 'marget', ender: 'dawnreach:hester', minLevel: 17, weight: 0.4,
    text: 'There\'s a war on up in Dawnreach. Or a fair. My cousin only heard the drums.\n\nI\'ve eleven coats here from up that way, all the one cut. There\'s a name in this one. Pole, of Fairlode. Go and ask if he wants it?',
    calls: 'If there\'s cake, it\'s the fair!',
    wait: 'Up through the downs and on north. You\'ll hear the drums. If there\'s cake, it\'s the fair.',
    done: 'That\'s my stitching. That\'s my boy\'s, I put a double knot in, he pulled at things.\n\nBut he can\'t have lost it down there. He\'s at the front, and that\'s north. He writes every week. He\'d have said, Mum, I\'ve lost my coat.',
    goals: [see('Ask for Pole in Fairlode')], pay: { goods: { potion: 2, stew: 1 } },
  },
};
