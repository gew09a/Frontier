import { explore, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/**
 * The thread through the Highmarch: how did it really go? The song has ninety-nine verses and no end. Barto Ledder rules one a sheet of twelve lines, one asks round, and
 * everybody signs for another ending: a cut throat, a loft, a bear, a slack ribbon, two people in a shop book who went up and were never written down again. The twelfth line is what
 * happened. "True. Not commercial."
 * Most of the pages are what this country had to tell already (hall.ts, feud.ts, exact.ts, verses.ts, so.ts); these are the ones between them. It goes round in three loops through
 * Stanmoor: the south at 20 and 21, the north from 22 to 24, down the east side and home at 24 and 25, and then the Ring, and a table at the Falls. What lies beside the way waits for
 * the page that has led one past it.
 */
export const ENDING: Readonly<Record<string, TaleDraft>> = {
  hundredth: {
    page: 2, level: 21, name: 'Where It Stops', giver: 'hedda', ender: 'barto', after: ['whole_song', 'nine_cows'], minLevel: 20, weight: 0.6,
    text: 'Throat, loft, bear. And now you want to know which, love? Nobody\'s ever wanted to know which.\n\nThere\'s ninety-nine verses, and then it just stops. Ask them who make it. The Ledders, down the south road, at the Bar.',
    calls: 'Don\'t let him measure you! You\'ll be in verse sixty by Friday!',
    wait: 'South, to where there\'s a pole across the road. Barto Ledder. Don\'t let him measure you.',
    done: 'An ending? My dear friend, we don\'t stock one! An ending is when they stop paying.\n\nYou go round and ask, and I\'ll rule you a sheet. Twelve lines, and they sign. The throat, the loft and the bear, that\'s one. People do like a bear.',
    cheers: 'If anybody says "happily", that\'s extra!',
    goals: [see('Ask Barto Ledder how it ends')],
  },
  ask_the_dead: {
    page: 3, level: 22, name: 'Somebody Who Died of It', giver: 'lisbet', ender: 'tobber', after: ['hundredth', 'two_sixty_fours'], minLevel: 20, weight: 0.6,
    text: 'Dad\'s ruled you a sheet. He ruled one for a goose, once.\n\nIf I wanted to know how it ended, I\'d ask somebody who died of it. There\'s one up at the Cairns who talks. Verse twenty-two. He\'ll be lying down.',
    calls: 'Don\'t hum on the way! You\'ll have the whole row up!',
    wait: 'North, by the Cairns. Look for one with a fire, lying down. Don\'t hum.',
    done: 'How it ended? I fell over. That\'s the whole of it, from where I was.\n\nBut that was years after. When those two went, nobody had died of anything. Put that down. "Nobody had died of anything." That\'s my mark. It\'s a bee.',
    goals: [see('Ask the fourth man at the Cairns')],
  },
  other_half: {
    page: 5, level: 22, name: 'The Half With the Ribbon', giver: 'bodil', ender: 'ulla', after: ['umpire', 'higher_wall'], minLevel: 21, weight: 0.6,
    text: 'You\'ve only heard the one side sing it. That\'s half a song, and it\'s the half with the shouting.\n\nMorrit and Ulla held the bride\'s train between them, at four and three. Take your sheet to Ulla Tolm, at Galehold, north-east.',
    calls: 'Don\'t tell her what Morrit said! I\'ve only the one whistle!',
    wait: 'North-east, and hold on to something. Don\'t tell her what Morrit said. I\'ve only the one whistle.',
    done: 'He pushed her in. She was my sister, and she swam like a brick. I\'m not upset.\n\nI was three. I had the end of the ribbon, and it went slack. That\'s what I know. The rest I\'ve only sung. Put that, if there\'s room.',
    goals: [see('Ask Ulla Tolm for the other half')],
  },
  what_they_bought: {
    page: 7, level: 24, name: 'Salt, One Bag', giver: 'uhl', ender: 'agna', after: ['was_there'], minLevel: 22, weight: 0.6,
    text: 'I was at the top, and they were at the bottom. There is a part that I did not see.\n\nThe people in the hole write down what they sell. They are good at it. Go south, by the falls. There is still a table. Then ask Agna Skarn what was sold that night.',
    calls: 'There were forty steps down. There are thirty-nine. One has gone.',
    wait: 'It is Craghollow. It is south, past the falls, and past a wheel that turns by itself.',
    done: 'Seventy-two years. Here. "Lamp, one. Blanket, one. Salt, one bag. Paid." And under it, "Two, going up. One bull, ditto."\n\nUp. And nobody\'s ever written them down again. That\'s a line left open. I can\'t have that in a book.',
    goals: [explore('clatter_falls', 'By the falls, past the table', { r: 34 }), see('Ask Agna Skarn for the old book')],
  },
  quorum: {
    page: 9, level: 25, name: 'Neither to Bring a Singer', giver: 'lisbet', ender: 'bodil', after: ['four_lines'], minLevel: 23, weight: 0.6,
    text: 'I can\'t sell that, and I don\'t want to. I can\'t say it, either. I\'m a Ledder. When I say something people feel for their purses.\n\nThere\'s one person both halls listen to, and she\'s got a whistle. Take it to Bodil.',
    calls: 'It\'s by Stanmoor! If you see Perrock, don\'t laugh at him!',
    wait: 'North, at the Ring. If you see Perrock on the way, don\'t laugh at him.',
    done: '"True. Not commercial." Nineteen years I\'ve kept the score, and nobody\'s told me what we were playing.\n\nRight. Both chiefs, here, and neither to bring a singer. And somebody who was there has to say it. They\'ll never believe a sheet.',
    goals: [see('Take the sheet to the umpire')], pay: { goods: { potion: 2, might: 1 } },
  },
  still_drowning: {
    level: 26, name: 'All Ninety-Nine, Over the Pass', giver: 'morrit', ender: 'amberveldt:lubin', after: ['wedding'], minLevel: 24, weight: 0.4,
    text: 'Barto\'s SOLD it! In the spring, over the pass, all ninety-nine verses, to a town made of hay! They\'ll be drowning my brother over there every night, with a chorus!\n\nHaysend. East. Go and make them STOP!',
    calls: 'And if they clap, tell them it was JAM!',
    wait: 'East, over the Proud Pass, and down till it\'s yellow. The man at the gate. Tell him it was jam.',
    done: 'The one with the bull? We\'ve only got as far as verse nine. Somebody lights a lamp in verse ten, so I had to take that one off them.\n\nAnd they didn\'t die? Neither of them? Well, I wish you\'d said. My wife\'s been wearing black.',
    goals: [see('Tell the gate at Haysend')], pay: { goods: { potion: 2, stew: 2 } },
  },
};
