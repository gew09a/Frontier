import { aura, coins, foes, gear, goods, heal, lore, luck, may, reveal, text } from '../write.ts';

/** Skerrow: the sea takes and the widows count. The Host taxes wrecks, and has lost four tax boats doing it. */
export const SKERROW_FINDS = lore({
  region: 'skerrow',
  boons: ['blessed_long', 'barkskin', 'swiftness'],
  sets: [
    {
      id: 'skerrow_log', name: 'Log of the Last Tax Boat', kind: 'page',
      blurb: 'The Host sent a cutter to collect from the wreckers. She was called the Punctual. The pages have been blowing about on the tops for a year.',
      parts: [
        'Wind west. All well. The men do not care for the way the people on the quay waved to us. They waved the way one waves to a hearse.',
        'Wind west. We have hailed a fishing boat, and asked where the wreckers are. The man said, "Where are you?" I told him. He said, "There, then," and rowed off quite fast.',
        'Wind west, more of it. There is a light on the cape. The chart says that the light has been out for eleven years. The chart is ours, and I shall go by the light.',
        'It was not the light.',
        'We are on a beach. People came down with lanterns, blankets and a very large kettle. They were kindness itself. They have the brass off her already. One of them asked what size I take in boots.',
        'I have resigned, on the back of a tax return. They have given me a hull to live in, and a widow is teaching me to knit. I am told that I have been reported lost with all hands. I count them every night. They are all here.',
      ],
      whole: 'Six pages, and the writing gets better all the time. In Wrackstead there is a hull with a brass plate on the door, polished. It says PUNCTUAL.',
      gives: [coins(1.5), gear('rare', 'hands')],
    },
    {
      id: 'skerrow_ropes', name: 'The Rope Walk Stones', kind: 'stone',
      blurb: 'Along the cliffs stand stones with a hole through them, for the ropes that hold the roofs down. Every widow who tied one cut a line beside the hole.',
      parts: [
        '"Tied by Joan, for a man who said he would be back by Friday. He did not say which."',
        '"Tied by Joan again. It is the same man. It is another Friday."',
        '"Tied by Bess. Mine came back. I am tying it anyway, one gets into the way of it."',
        '"Tied by nobody\'s widow. I like the view."',
        '"Tied by Joan, for herself. He is home, and he has got used to somebody else\'s cooking. If the wind wants the roof, it knows where it is."',
      ],
      whole: 'You pull at the last knot, to see. It holds. Whatever became of Joan, she knew how to tie one.',
      gives: [coins(1.2), gear('rare', 'waist')],
    },
  ],
  yields: {
    herb: [{ id: 'scurvy', name: 'Sailor\'s Cress', desc: 'It keeps your teeth in. After that it is up to you.', worth: 64 }, { id: 'thrift', name: 'Cliff Thrift', desc: 'It lives on nothing, in a wind, and looks well on it. Widows have it on their hats.', worth: 68 }],
    ore: [{ id: 'saltpyrite', name: 'Fool\'s Silver', desc: 'Every boy in Gannet Haven has found his fortune once.', worth: 78 }, { id: 'bluelias', name: 'Blue Slate', desc: 'There is something curled up in it that had been going somewhere.', worth: 72 }],
    fishing: [{ id: 'codling', name: 'Rock Codling', desc: 'It fights. They all do up here.', worth: 32, eat: 0.7 }, { id: 'mackerel', name: 'Striped Mackerel', desc: 'To be eaten the day it is caught, or given to somebody one does not like.', worth: 30, eat: 0.7 }],
    bees: { id: 'linghoney', name: 'Ling Honey', desc: 'So stiff that one has to ask it twice.', worth: 48, eat: 0.75 },
    fruit: [{ id: 'gullegg', name: 'Gulls\' Eggs', desc: 'Green, spotted and pointed at one end, so that they roll round instead of off.', worth: 28, eat: 0.6 }, { id: 'samphire', name: 'Rock Samphire', desc: 'It grows just where one has to lean out.', worth: 26, eat: 0.55 }],
  },
  beasts: {
    aunt_salt: { name: 'Aunt Salt', title: 'She Has the Best Rock', kind: 'brute', level: 19, body: 'crab_giant', scale: 1.7, tint: ['#e6ddcb', 0.45], abilities: ['e_sweep_round', 'e_ground_slam', 'e_dirty_cut'], hide: 'stone', trophy: { name: 'Aunt Salt\'s Better Claw', desc: 'One could moor a boat to it. Going by the marks, somebody did.' } },
    the_late_cat: { name: 'The Late Cat', title: 'Went Down With the Petrel', kind: 'swift', level: 21, body: 'gloam_stalker', scale: 1.35, tint: ['#6d8a97', 0.45], abilities: ['e_pounce', 'e_hamstring', 'e_screech'], school: 'frost', trophy: { name: 'Bell off a Ship\'s Cat', desc: 'It says PETREL, and it rings by itself about ten minutes before the weather turns.' } },
  },
  texts: {
    wagon: [text('Wagon of Left-Hand Oars', { says: 'The Host had ordered two hundred oars. They got them, all for the same side. It took the quartermaster a day at sea, going round and round, to see it. He left them here, and his dignity, and the petty cash.' })],
    courier: [text('Courier on the Cliff Path', { says: 'He was told that there was a short cut. There is. The gulls have been very thorough, but they have no use for sealing wax. Under the seal is a list of every light on the coast, with a price behind each for putting it out.', gives: [coins(0.45), reveal(3, 1200)] })],
    hollow: [text('Blowhole, Dry at Low Water', { says: 'The sea keeps its loose change down here. It has been tidy about it: coins on the left, buttons on the right, and at the back something with an edge that it did not want to be cut on.', gives: [coins(0.35), gear('uncommon')] })],
    view: [
      text('Widow\'s Seat', { says: 'There is a dip in the stone, polished, about as wide as a skirt. One sees every sail for thirty miles. There are three today. You find you are counting them, and that you have started to hold your breath.' }),
      text('The Pilot\'s Finger', { says: 'A stone finger on the very edge, pointing out to sea. If one looks along it there is nothing. If one looks along it the other way, there is a good deal.' }),
    ],
    shrine: [
      text('Lamp for Whoever It Is', { says: 'There used to be names under it. There got to be so many that somebody has painted them over, and written: "All of you."' }),
      text('The Dry Saint', { says: 'He holds a towel. No other saint in the world has thought of that, people say here, and they leave him things that are warm.' }),
    ],
    notice: [text('Price of Wreckage', {
      text: '"BY ORDER. A third of every wreck is due to the Host." Somebody has nailed a third of a rowing boat to the post. It has been sawn very exactly.',
      choices: [
        may('Take the notice down, and leave the boat', 'It is a fair answer, and somebody went to some trouble over it. There is a purse nailed up inside the bows, for whoever got the joke.', [coins(0.4)]),
        may('Wait for whoever comes to read the boat', 'They stand before it for some time. One of them has brought a ruler.', [foes(['@man', '@man'], [coins(0.5)], 'The one with the ruler had written down: "One third. Correct." You leave him the ruler.')]),
      ],
    })],
    hermit: [
      text('The Man Who Talks to Seals', {
        text: '"They do not say much," he says, "but they do listen, and that is more than she did." Forty round heads look at you out of the surf, all at once. "She is well," he says to them. "It is only somebody."',
        who: { name: 'Ephraim Slack', title: 'In Conversation', look: 'folk_fisher' },
        choices: [may('Say good evening to the seals', 'Nobody has ever been listened to like that. You get quite far into it. When you have done, one of them brings you a fish.', [goods('skerrow:f_codling', 2), aura('rested')], { again: 30, open: true }), may('Ask what they have seen', 'He asks them, and they look at one another. "There, and there," he says. "And they do not like the one in the bay, she takes their rock."', [reveal(4, 1200)])],
      }),
      text('Second Mate, Second Life', {
        text: '"I was lost with the Patient Anne," she says, "and I thought, well, that is one way to stop." She has a hut, a goat and a good roof with forty stones on it. "You have not seen me. Nobody has. It is lovely."',
        who: { name: 'Ruth Mainbrace', title: 'Lost With All Hands', look: 'folk_huntress' },
        choices: [may('You have not seen her', '"Sit," she says, "since you are not here." She gives you what she was going to give to the first person who did not ask.', [gear('uncommon')]), may('Share your loaf with nobody', 'Nobody thanks you, and nobody pours you something out of a brown jug.', [heal, aura('might')], { costs: { goods: { bread: 1 } }, again: 40, open: true })],
      }),
    ],
    deserter: [text('Off the Punctual', {
      text: '"We were to put the light out," he says, "and I had the bucket. And there is this old fellow up there, and he says, \'Mind the top step.\' So I minded it. And I put the bucket down, and he made tea." He has been here for a year. "I do Tuesdays," he says.',
      who: { name: 'Marine Tolliver', title: 'He Does Tuesdays', look: 'folk_corporal' },
      choices: [may('Buy his kit', '"The boots are dry," he says. "They are the only part of it that ever was."', [gear('uncommon')], { costs: { coins: 0.65 } }), may('Ask about the other lights', 'He tells you which of them are lights, which are wreckers, and which one is nobody at all, and to stay away from that one.', [reveal(4, 1300)])],
    })],
    quarrel: [text('Whose Is the Whale', {
      text: 'It came in on the parish boundary. The head is in Wrackstead and the tail is in Gannet Haven, and there is a goat standing in the middle, on top, and it will not come down. "Whoever has the head has the whale," says the one. "It came tail first," says the other.',
      who: { name: 'Annis Bilge', title: 'She Has the Head', look: 'folk_farmwife' },
      choices: [
        may('The head has it', 'They shake hands on it, across the whale. It takes some doing. You are given a tooth, and it turns out that one can spend it.', [coins(0.45)]),
        may('The tail has it', '"Then he can have the smell as well," she says, and pays you, and goes off upwind.', [coins(0.45)]),
        may('Ask who it is that has not eaten', 'They both go rather quiet. After a while he sends a boy to fetch the widows, with buckets, all of them, both sides. You are given soup. So is the goat.', [goods('stew', 2), aura('rested')]),
      ],
      after: 'There is a good deal less whale. The goat has moved to the next highest thing.',
    })],
    riddle: [text('The Listening Rock', {
      text: 'It has a hole through its head, and the wind talks through the hole:\n\n"I have a neck and no head, I go down full and I come back empty, or I do not come back, and then I have something to say. What am I?"',
      choices: [
        may('A bottle', '"With a letter in it," says the wind, and the rock gives up what it has been keeping dry in there for you, or for somebody.', [coins(0.7), gear('uncommon')]),
        may('A sailor', '"That is not kind," says the wind. It drops, and for a moment one can hear the sea.', [coins(0.15)]),
        may('A bucket', '"No," says the wind. "But I see how you got there."', [coins(0.15)]),
      ],
      after: 'It only whistles now. It is quite a cheerful tune.',
    })],
    grave: [
      text('Nobody, Kindly', { text: '"A MAN. HE HAD A BLUE THREAD IN HIS DARNING." Somebody has laid a skein of it on the stone, and put another stone on that, so that it does not blow away.', kin: { who: 'skerrow:una', word: 'Blue thread. In the heel or in the toe?\n\nIn the heel. Then that is my darning. I do them for the whole quay, you know, I do four hundred pairs a winter. I never know which are theirs. I have been asked at every door whether I would know mine, and I say of course.\n\nThank you. I will go round tonight and look who has asked for blue. Here. Mind the wind.' } }),
      text('The Exciseman\'s Brother', { text: '"H. QUINCE. HE WAS ON THE OTHER SIDE." There is a small keg on the grave. It is empty, and it has been polished.', kin: { who: 'skerrow:quince', word: 'I beg your pardon? No. No, I have no brother. I am an officer of the Crown, and he ran brandy.\n\nIs the keg still there? I do that on Sundays. If you tell anybody, I shall have to fine you. This is confiscated goods, take it away, I do not want to see it.' } }),
    ],
    idol: [text('The Figurehead', {
      text: 'She came off a ship that nobody knew, and people here have set her up with her face to the sea and a scallop shell in her lap. She has had a great many coats of paint. There is money in the shell, and a set of teeth.',
      choices: [
        may('Put something in the shell', 'She looks out over your head, as she looks over everybody\'s. The wind goes round you for the rest of the hour, and not through.', [aura('barkskin')], { costs: { coins: 0.2 }, again: 60 }),
        may('Take the money, and leave the teeth', 'The shell is wet, and it was not a moment ago.', [coins(0.75), luck([1, 'Somewhere below, something says your name, and gets it nearly right.', aura('shaken')], [1, 'They come up the path in a row, dripping, and they want it back.', foes(['@dead', '@dead'], [coins(0.3)], 'They go down very politely, one after the other. You put the last one\'s hat back on.')])], { note: 'She is looking the other way' }),
        may('Turn her round to see the land for once', 'It takes your whole weight. You could swear that she is smiling. On the way back you have the wind behind you, wherever you go.', [aura('swiftness')]),
      ],
    })],
    beast: [text('Aunt Salt', { foe: 'skerrow:f_aunt_salt', says: 'Every seal on the coast is looking at you. Then they all go up on her rock together, a little at a time, as if somebody might change their mind. What she has been sitting on is yours.', gives: [gear('rare'), coins(0.5)] }), text('The Late Cat', { foe: 'skerrow:f_the_late_cat', says: 'She was drowned with the Petrel, and was having none of it. In the place where she slept is one thing from every sailor who ever fed her.', gives: [gear('rare'), coins(0.5)] })],
    runaway: [text('Under the Upturned Boat', {
      text: 'The boat has feet. There are six of them, in three sizes. "We are not wreckage," says the largest pair, "so you cannot tax us." The smallest pair stands on tiptoe, to be taller.',
      who: { name: 'Three Under a Boat', title: 'Not Wreckage', look: 'folk_child' },
      choices: [
        may('Give the boat a stew', 'It goes in under the edge, and there is a silence. Then the boat tells you, with its mouth full, everything that can be seen from under a boat.', [reveal(5, 1200)], { costs: { goods: { stew: 1 } }, note: 'A stew' }),
        may('Walk with them to the next hut', 'You must look strange, the four of you, or rather the one of you and the boat. Someone opens the door before you have knocked.', [coins(0.45)]),
      ],
      after: 'There is a boat here. It is only a boat.',
    })],
  },
});
