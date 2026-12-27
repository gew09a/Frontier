import { by, collect, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What the city pays with. Levels 19 to 22. */
export const PROMISES: Readonly<Record<string, TaleDraft>> = {
  to_the_gate: {
    level: 20, name: 'Name and Business', giver: 'coyle', ender: 'addicott', after: ['home'], weight: 0.4,
    text: 'You\'ll be for Dawnhold. Two bridges, and then the walls. Buy a pie before the second bridge, not up the hill. It\'s the same pigeon.\n\nGive Captain Addicott this horseshoe. She lent me one in the bad winter.',
    calls: 'North! If you\'ve got wet feet, you\'re nearly there!',
    wait: 'North. If you\'ve got wet feet, you\'re nearly there.',
    done: 'From Sander? He still owes me the horse.\n\nI\'m to ask whether you\'re a deserter, and I\'m to write down that you said no. If you want honest work, come back at the end of my shift. What? No, my shift doesn\'t. That was the joke.',
    goals: [see('Report to Captain Addicott')],
  },
  change: {
    level: 21, name: 'Payable Upon Victory', giver: 'brack', ender: 'groat', after: ['the_list', 'dark_beacon'],
    text: '"The Countinghouse promises to pay the bearer one silver, upon victory." Now some wretch is making his own!\n\nThey\'re run in from the old Customs House, by lads with satchels. Get me six, and take them to Winifred Groat.',
    calls: 'Look for the satchel! And then the knife, I suppose!',
    wait: 'Out by the river bridge and down the bank. The satchel is the thing to look at. And then the knife, I suppose.',
    done: 'Oh, look at that. Look at the shading on the crown! Somebody\'s done that by hand, for love.\n\nTell them apart? It\'s easy. The real ones are smudged. These are how they\'d look if anyone meant it.',
    goals: [collect('paper_runner', 6, 'Forged Promises', 'customs_house', 0.55), see('Take them to Winifred Groat')], pay: { gear: ['wrists', 'trinket'] },
  },
  nothing_to_declare: {
    level: 21, name: 'Nothing to Declare', giver: 'skeat', after: ['change'],
    text: 'I am the last officer of His Majesty\'s Customs. The forgers moved into my house on a Thursday. We are closed Thursdays.\n\nMy ledgers are inside. Five would do. There is a column that isn\'t added up.',
    calls: 'Brown, with red corners! If one is propping up a table, take that one first!',
    wait: 'Brown, with red corners. If one is propping up a table, take that one first.',
    done: 'Powder, blankets, flour, forty carts a week. Thirty. Twelve. And then nothing. From the ninth of January, three years ago, not one cart.\n\nWhat have they been eating? Who has been paying for what, then?',
    goals: [use('duty_ledger', 5, 'Ledgers brought out', 'customs_house')], pay: { gear: ['legs', 'head'] },
  },
  farthing: {
    level: 21, name: 'Pays on Demand', giver: 'groat', after: ['nothing_to_declare'], hard: true, weight: 1.6,
    text: 'He\'s got a counter at the back of the Customs House! You bring him a Promise, and he gives you a real silver. The only honest bank in this city!\n\nHe\'s to be stopped. I hate this.',
    calls: 'He throws the lamp oil! And if there\'s a copper plate, wrap it in something soft!',
    wait: 'Gentleman Farthing, he calls himself. He\'ll be polite. So was his crosshatching.',
    done: '"J. Farthing, late of the Mint." He worked for them! They let him go, when they changed over to the potato.\n\nThere were eleven people at his counter, with their notes in their hands? They went home. What else does one do?',
    goals: [kill('farthing', 1, 'Gentleman Farthing stopped', 'customs_house')], pay: { gear: ['offhand', 'ring', 'weapon'], rarity: 'rare' },
  },
  writs: {
    level: 22, name: 'Served in Person', giver: 'crabbe', after: ['nothing_to_declare', 'dark_beacon'],
    text: 'An army that has bought nothing, and a War Fund that has spent a great deal. I should like the two to meet.\n\nThese are writs, for five houses on the Terraces. By hand. You may be rude to the footmen.',
    calls: 'In at the door, and say "served"! It\'s the only part I enjoy!',
    wait: 'North-east, up behind the city. In at the door, and say "served". You have to say it. It\'s the only part I enjoy.',
    done: 'And what did they say? "How kind." All of them?\n\nI know what it looks like when people are lying. They blink. These don\'t. I will tell you frankly that I don\'t care for that at all.',
    goals: [use('front_door', 5, 'Writs served', 'terraces'), kill(['footman'], 6, 'Footmen put aside', 'terraces')], pay: { gear: ['shoulders', 'chest'] },
  },
  east_road: {
    level: 21, name: 'Salt Uphill', giver: 'coulter', after: ['the_list', 'dark_beacon'], weight: 0.7,
    text: 'My coach ought to go east, into the Highmarch. The driver says that the hounds sat down in the road, like people at a play.\n\nWalk it for me, up to the first town. If you get there, my horses will.',
    calls: 'They\'ll look at your teeth and count you! It\'s only how they say hello!',
    wait: 'East gate, and keep the river on your right. Don\'t mind the box hedge with the eyes. It\'s a swan.',
    done: 'How many did they make it?\n\nI\'ll put the grey on. He likes a hill, he likes to look down on people. If you\'re up there again, you might mention that we didn\'t stop coming because of them.',
    goals: [explore('terraces', 'The first town of the Highmarch', { at: by('highmarch_town'), r: 70 })], pay: { gear: ['feet', 'back'] },
  },
  greys_relations: {
    level: 24, name: 'The Grey\'s Relations', giver: 'coulter', after: ['east_road', 'boots_north', 'true_roll'], weight: 0.7,
    text: 'That grey\'s from the Amberveldt, and I need six more. They don\'t sell horses. They laughed.\n\nGo as far as the town, watch somebody part with a horse, and tell me what it cost him.',
    calls: 'South road, then east, over the pass! When you can see too far, that\'s it!',
    wait: 'South road, then east, and up over the pass. When you can see further than you\'d like, that\'s it.',
    done: 'He gave him a horse for a story? And if it\'s a bad one? He takes the saddle back.\n\nWell, I\'ve driven a coach for thirty years, I\'ve had two births and a bishop. I\'ll take the grey along.',
    goals: [explore('slow_meadows', 'The first town of the Amberveldt', { at: by('amberveldt_town'), r: 80 })], pay: { gear: ['back', 'feet'] },
  },
  his_receipt: {
    level: 22, name: 'Value for Money', giver: 'brack', after: ['farthing', 'three_nights', 'dark_beacon'],
    text: 'I found a receipt. "One lamp, put out, in full. Forty gold." From the old cloister. And it\'s my signature!\n\nThe ushers carry the good ones. Get me three, and I\'ll see which is mine.',
    calls: 'Number seven hundred and three! It\'s sure to be something silly!',
    wait: 'Seven hundred and three. It\'s sure to be something silly. A birthday, or a mistress.',
    done: 'He\'d a hole in his hat. The Colonel. He said, it\'s lost, Brack, there\'s nobody left up there. And I thought of the paper, payable upon.\n\nI told them to shut the gate. Put it out, please. Is that forty again?',
    goals: [collect(['usher'], 3, 'Numbered lamps', 'cloister', 0.6)], pay: { gear: ['waist', 'neck'] }, weight: 1.1,
  },
};
