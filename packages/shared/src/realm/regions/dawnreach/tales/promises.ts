import { collect, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What the city pays with. Levels 19 to 22. */
export const PROMISES: Readonly<Record<string, TaleDraft>> = {
  to_the_gate: {
    level: 18, name: 'Name and Business', giver: 'coyle', ender: 'addicott', weight: 0.4,
    text: 'You\'ll be for Dawnhold. Everyone is, there\'s nothing else at the end of that road.\n\nTwo bridges, and then the walls. Before the second bridge there\'s a wet bit with people in it, that\'s the Drip. Buy a pie there, not up the hill, it\'s half the price and it\'s the same pigeon.\n\nCaptain Addicott has the gate. Give her this horseshoe from me. She lent me one in the bad winter. It\'s not the same one, but she\'ll see I\'ve thought of it.',
    wait: 'North. If you\'ve got wet feet, you\'re nearly there.',
    done: 'From Sander? He still owes me the horse.\n\nName. Business. I\'m to ask whether you\'re a deserter, and I\'m to write down that you said no. Good. If you want work there are doors over there with paper on. If you want honest work, come back and ask me at the end of my shift.\n\nWhat? No, my shift doesn\'t. That was the joke.',
    goals: [see('Report to Captain Addicott')],
  },
  change: {
    level: 19, name: 'Payable Upon Victory', giver: 'brack', ender: 'groat',
    text: 'You\'ve no Promises on you? My dear, take one! It says so here: "The Countinghouse promises to pay the bearer one silver, upon victory." Everybody has them. The whole city is up to its neck in good faith.\n\nNow some wretch is making his own. That\'s not faith, that\'s stationery. They\'re run in at night from the old Customs House, by lads with satchels.\n\nGet me six, and take them to Ottilie Groat across the square. I\'d like to know how she tells them apart. I can\'t. I\'ve tried, with a lens. It has been a very quiet worry.',
    wait: 'West, off the Fairlode road. The satchel is the thing to look at. And then the knife, I suppose.',
    done: 'Oh, now. Oh, look at that. Look at the shading on the crown! Somebody\'s done that by hand, with a needle, in the wrong light, for love.\n\nTell them apart? It\'s easy. The real ones are smudged. The Countinghouse prints with a potato, practically. These are how they\'d look if anyone meant it.',
    goals: [collect('paper_runner', 6, 'Forged Promises', 'customs_house', 0.55), see('Take them to Ottilie Groat')], pay: { gear: ['wrists', 'trinket'] },
  },
  nothing_to_declare: {
    level: 20, name: 'Nothing to Declare', giver: 'pell', after: ['change'],
    text: 'I have the honour to be the last officer of His Majesty\'s Customs on the west road. Every cart for the war was weighed in this house, and entered. I had to leave in some haste, on account of the forgers. They moved in on a Thursday. We are closed Thursdays.\n\nMy ledgers are inside. Five would do, the last five years. I don\'t ask it for myself. There is a column that isn\'t added up, and I\'ve lain awake over that column.',
    wait: 'Brown, with red corners. If one is propping up a table, take that one first.',
    done: 'Thank you. Thank you, they\'re damp, but they\'re all here. Now. Powder, blankets, flour, forty carts a week. Thirty. Twelve.\n\nAnd then nothing. From the ninth of January, three years ago, not one cart. I remember it. I sat at the window with my pen ready. I thought that they\'d found a shorter road.\n\nWhat have they been eating? Who has been paying for what, then?',
    goals: [use('duty_ledger', 5, 'Ledgers brought out', 'customs_house')], pay: { gear: ['legs', 'head'] },
  },
  farthing: {
    level: 20, name: 'Pays on Demand', giver: 'groat', after: ['nothing_to_declare'], hard: true, weight: 1.6,
    text: 'I found his window! He\'s got a counter at the back of the Customs House, with a little bell. You bring him one of his Promises, and he gives you a silver for it. A real one, I tested it, I tested the bell too.\n\nDo you see what that means? The Countinghouse pays when we\'ve won. He pays on Wednesdays. The only honest bank in this city is run by a forger.\n\nBrack\'s sent word that he\'s to be stopped, and Addicott\'s got nobody. I hate this. Mind the lamp oil, he throws it. And if there\'s a copper plate, wrap it in something soft.',
    wait: 'Gentleman Farthing, he calls himself. He\'ll be polite. So was his crosshatching.',
    done: 'This is it. Oh, he\'s signed it. Tiny, in the laurel. "J. Farthing, late of the Mint."\n\nHe worked for them! They let him go, when they changed over to the potato.\n\nThere were eleven people at his counter, you say, waiting, with their notes in their hands? What did they do? They went home. Of course. What else does one do?',
    goals: [kill('farthing', 1, 'Gentleman Farthing stopped', 'customs_house')], pay: { gear: ['offhand', 'ring', 'weapon'], rarity: 'rare' },
  },
  writs: {
    level: 21, name: 'Served in Person', giver: 'crabbe', after: ['nothing_to_declare'],
    text: 'I have before me the accounts of an army that has bought nothing for three years. I have the accounts of a War Fund that has spent, in that time, a great deal. I should like the two to meet.\n\nThese are writs, five, on five respectable houses along the Terraces. They must be put into the door by hand. The post doesn\'t answer: I have sent them by post, and each time I had a very civil note back, to say they couldn\'t think what it was about.\n\nThe footmen will be rude. You may be rude to the footmen.',
    wait: 'East, above the river. In at the door, and say "served". You have to say it. It\'s the only part I enjoy.',
    done: 'Served, five. And what did they say?\n\n"How kind." All of them? Not one was angry.\n\nI have been thirty years on the bench, and I know what it looks like when people are lying. They blink. These don\'t. They\'re as clear as water. I\'m not afraid of thieves, but I will tell you frankly that I don\'t care for that at all.',
    goals: [use('front_door', 5, 'Writs served', 'terraces'), kill(['footman'], 6, 'Footmen put aside', 'terraces')], pay: { gear: ['shoulders', 'chest'] },
  },
  east_road: {
    level: 20, name: 'The Far End of the Terraces', giver: 'coulter', weight: 0.6,
    text: 'I\'ve a coach that ought to go east, up into the Highmarch. Grass and stone, clans, they buy our salt. I\'ve not sent it since midsummer. The driver came back from the Terraces and said the hounds had followed him to the last lamp and sat down in the road, all in a row, like people at a play.\n\nWalk it for me, as far as the old stone where the road leaves the river. If you get there with both legs, my horses will. If you want to go on over, do. They count heads up there. It\'s a good place to have one.',
    wait: 'The stone\'s past the last of the big hedges. Mind the swan. It\'s box, but it looks at you.',
    done: 'Clear to the stone? And hounds, but they let you by if you hit them. That\'s hounds for you.\n\nI\'ll put the grey on it. He\'ll complain, but he likes hills. If you go up there yourself, tell them the salt\'s coming, and it\'s the same price as it was.',
    goals: [explore('terraces', 'The stone on the Highmarch road', { at: { by: 'waystone_46' }, r: 24 })], pay: { gear: ['feet', 'back'] },
  },
  his_receipt: {
    level: 22, name: 'Value for Money', giver: 'brack', after: ['farthing', 'three_nights'],
    text: 'Now this is comical. I was going through my desk and I found a receipt. "One lamp, put out, in full. Forty gold." It\'s from an Evening Society, up at the old cloister. And it\'s my signature!\n\nI don\'t in the least mind forty gold. But I like to know what I\'ve bought. There\'s a number: seven hundred and three. I suppose they have shelves.\n\nWould you see if you can find it? Have a look at the ushers, they carry the good ones about, I\'m told. Get me three, and I\'ll see which has my name on.',
    wait: 'Seven hundred and three. It\'s sure to be something silly. A birthday, or a mistress.',
    done: 'This one. Well, let us have a light.\n\nHe\'d a hole in his hat. The Colonel. He stood where you are, with snow on him, and said, it\'s lost, Brack, it\'s all lost, there\'s nobody left up there. And I thought of the paper. God forgive me, I thought, forty thousand of them, payable upon.\n\nI told them to shut the gate. It was me that said it.\n\nPut it out, please. No, quickly. Is that forty again? I have it here, I have it here in my hand.',
    goals: [collect(['usher'], 3, 'Numbered lamps', 'cloister', 0.6)], pay: { gear: ['waist', 'neck'] }, weight: 1.1,
  },
};
