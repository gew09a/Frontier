import { aura, coins, foes, gear, goods, hurt, lore, luck, may, reveal, text } from '../write.ts';

/** The Wyrmspine: badlands, bones, and the people who came for the dragons and have mostly been one's introduction to them. */
export const WYRMSPINE_FINDS = lore({
  region: 'wyrmspine',
  boons: ['might', 'barkskin', 'swiftness'],
  sets: [
    {
      id: 'wyrmspine_slayer', name: 'How to Kill a Dragon, First Draft', kind: 'page',
      blurb: 'A gentleman wrote a book on it. He thought that he would do the last chapter on the spot. The pages have come down all over the hills, a little brown at the edges.',
      parts: [
        '"CHAPTER ONE. The dragon is a stupid animal." Beside it, in pencil: "Check this."',
        '"CHAPTER TWO. It is best to approach when it is asleep. You can tell that it is asleep by its eyes being shut." In pencil: "One of its eyes."',
        '"CHAPTER THREE. The shield. Any good shield will do." In pencil: "Which burn least? Ask Harold." Under that: "Ask somebody else."',
        '"CHAPTER FOUR. It cannot speak." In pencil: "It says that is what they tell people."',
        '"CHAPTER FIVE. It has read chapters one to four. It is of the opinion that I have a gift, but want a subject."',
        '"CHAPTER ONE. How to Make Tea for a Dragon. By the author. One will need a very large pot."',
      ],
      whole: 'On the back of the last one there is a claw mark, quite small and neat, where somebody has corrected the spelling.',
      gives: [coins(2), gear('rare', 'offhand')],
    },
    {
      id: 'wyrmspine_warnings', name: 'Last Warnings', kind: 'stone',
      blurb: 'The guides put up a warning stone wherever somebody would not listen. There are not many guides any more, and a good many stones.',
      parts: [
        '"NOT THIS WAY."',
        '"I SAID NOT THIS WAY."',
        '"HE SAID THAT HE KNEW WHAT HE WAS DOING. This is where he had got to."',
        '"HERE THE GUIDE WAS PAID IN ADVANCE. Always be paid in advance."',
        '"HERE THE GUIDE WENT IN AFTER THEM ALL THE SAME."',
      ],
      whole: 'There is no stone after that one. It is a good hand, very even, the same on all of them, except on the last, which somebody else has cut, slowly, who was not used to it.',
      gives: [coins(1.5), gear('rare', 'shoulders')],
    },
  ],
  yields: {
    herb: [{ id: 'scalewort', name: 'Scalewort', desc: 'It grows where one of them has lain. It lies down when you come near.', worth: 170 }, { id: 'bitterthorn', name: 'Rib Thorn', desc: 'You pick it with tongs, or once.', worth: 166 }],
    ore: [{ id: 'bonechalk', name: 'Dragon Chalk', desc: 'Everything that you write with it sounds a little angry.', worth: 196 }, { id: 'emberstone', name: 'Gizzard Stone', desc: 'They swallow them for the digestion. It has been through a good deal.', worth: 214 }],
    fishing: [{ id: 'saltgudgeon', name: 'Badland Gudgeon', desc: 'The brook has water in it for one week. This is what waits in the mud for that.', worth: 84, eat: 0.85 }],
    bees: { id: 'ribhoney', name: 'Skull Honey', desc: 'The bees live in an eye socket. They look out of it at you.', worth: 134, eat: 0.85 },
    fruit: [{ id: 'dragonfig', name: 'Badland Figs', desc: 'Red, prickly, and worth it.', worth: 66, eat: 0.75 }],
  },
  beasts: {
    old_landlady: { name: 'The Landlady', title: 'It Is Her Hill', kind: 'brute', level: 48, body: 'drake', scale: 1.35, tint: ['#7a3b2a', 0.45], abilities: ['e_fire_breath', 'e_tail_sweep', 'e_trample'], school: 'fire', hide: 'stone', trophy: { name: 'The Landlady\'s Rent Book', desc: 'She could not write. There is a bite out of it for everybody who has paid.' } },
    picky: { name: 'Picky', title: 'She Leaves the Buttons', kind: 'swift', level: 49, body: 'roc', scale: 1.1, tint: ['#b08a5a', 0.5], abilities: ['e_dive', 'e_rend', 'e_screech'], trophy: { name: 'A Jar of Buttons', desc: 'She had them sorted.' } },
  },
  texts: {
    wagon: [
      text('Wagon of Chains', { says: 'It is a chain for a dragon. It would hold one, too. It took twelve oxen to bring it up here, and one evening to find out that one has to get it on first. The cash box is still under the seat. The seat is a little way off.' }),
      text('Catering Wagon', { says: 'Sheep, forty, "for the animal". So it says on the bill. The driver has added: "It says that it would rather have the oxen. It says so quite politely." There is a tip in the box, in very old gold.', gives: [coins(0.9)] }),
    ],
    courier: [text('Courier, Well Done', { says: 'One can see that he had been running, and about where he stopped. The bag is of dragon hide, somebody at headquarters had been thinking. There is not even a corner singed. "Urgent," it says. "Under no circumstances let it know that we are coming."', gives: [coins(0.65), reveal(3, 1200)] })],
    hollow: [
      text('Between Two Ribs', { says: 'They come together overhead, like a chapel. Somebody had thought so too, there are four benches, and a plate for the collection. Nobody had wanted to take it with them, when they had to go so suddenly.', gives: [coins(0.55), gear('uncommon')] }),
      text('Eggshell', { says: 'It is as big as a hut, and somebody has used it as one: bed, hook, a small stove. On the inside is written, at about the height of a child: "I have grown up and gone out. Be back for supper." It does not say whose writing it is.', gives: [coins(0.6), gear('uncommon')] }),
    ],
    cellar: [text('The Dragon Slayers\' Arms', { says: 'It was an inn. It was a good place for one: they all paid in advance, and nobody ever ate breakfast. Down in the cellar the bags are in a row, with tickets on, left until called for. You call for them.', gives: [coins(0.7), gear('uncommon')] })],
    perch: [text('A Tooth to Sit On', { says: 'One climbs up by the jaw. On the top there is a cushion, a spyglass, and a box: somebody had sat up here to count them as they went out, and as they came in. On the last evening the count was right. It had always been one short. He has underlined it.', gives: [gear('uncommon'), coins(0.4), reveal(3, 1200)] })],
    view: [
      text('Along the Spine', { says: 'From here one can see what it is. You had thought that they were hills. There is the head, over there, on its arms, and the tail goes three times round Wyrmspine and off the map. One marks the shoulder. One goes quietly.' }),
      text('Where They Fly at Evening', { says: 'You count seven. They go once round, slowly, and one of them drops something, and another catches it. You had been told a great many things about dragons. Nobody had said that they play.' }),
    ],
    shrine: [
      text('The Helmet Pile', { says: 'Everybody who has got out again puts his helmet on it. There are eleven. There is a very large space round about, with plenty of room, in case there should be more.' }),
      text('A Scale, Set Upright', { says: 'It is as high as a door, and somebody has polished it. One looks at oneself in it. One looks braver than one is. It holds for quite some time.' }),
    ],
    spring: [text('Where She Drinks', { says: 'The water is hot, because somebody has breathed on it. There is a print beside it that you could lie down in. You do, afterwards, for a moment. It is just the right depth.' })],
    notice: [text('Reward', {
      text: '"DRAGON. For its head: 1000 gold. For its whereabouts: 10 gold. By order." It is badly charred. Below it, burned in, in capitals a foot high: "I AM AT HOME. COME ABOUT THE TEN GOLD."',
      choices: [
        may('Claim the ten gold', 'There is a box on the post, for claims. There really is money in it. Nobody had yet got this far with the form: under "whereabouts" you put "behind me", because by then she is, and she reads it, and snorts, and goes.', [coins(0.8), aura('shaken')]),
        may('Take it down', 'It is not she who minds. They come running from three sides. They get paid by the notice.', [foes(['@host', '@host', '@man'], [coins(0.8), gear('uncommon')], 'High above you somebody has been watching. You are nearly sure that it was a laugh. It has left a warm place on the hill.')]),
      ],
    })],
    hermit: [
      text('She Is Knitting for One', {
        text: '"It is a scarf," she says. "She gets a sore throat. Well, you would." It goes over the ridge, and down, and you cannot see the end of it. "I came up here to be eaten, you know. They had drawn lots. She said, what, again? And then she asked if I could do cable stitch."',
        who: { name: 'Ottilie Brand', title: 'She Had Been Drawn by Lot', look: 'folk_farmwife' },
        choices: [may('Hold the wool', 'It is good for your nerves. You are told who is related to whom, up there, and who is not speaking to whom. She has a kettle on. It has been put on by somebody with a very sure aim.', [aura('barkskin'), goods('potion', 1)], { again: 30, open: true }), may('Ask what they do with the gold', '"They sleep on it," she says. "It is for the back. They do not care for it. You could just ask." She calls something up the hill. After a while a small landslide comes down, politely, a little to one side of you.', [coins(0.9)])],
      }),
      text('The Last Guide', {
        text: '"I take people up," he says. "I tell them, not this way. They go this way. I used to bring them down again." He has a chisel, and a stone half done. "I will do yours, if you like," he says, "while you wait. It comes cheaper."',
        who: { name: 'Merrin Stope', title: 'Paid in Advance', look: 'folk_warden' },
        choices: [may('Have it done', 'You tell him your name. He cuts it. He leaves a space after it, and he gives you the stone to carry. "Nobody has ever died with it in his bag," he says. "They would have to set it up themselves."', [aura('might'), gear('uncommon')], { costs: { coins: 0.4 } }), may('Go the way he says', 'He looks at you. He puts down the chisel. "Do you mean that?" he says. He draws you all of it, every path, and has to stop and blow his nose.', [reveal(6, 1700)])],
      }),
    ],
    deserter: [text('Chain Bearer', {
      text: '"There were sixty of us to the chain," he says. "The sergeant said, on three. We put it on her. She was asleep. And then she woke up, and she looked at it, and at us, and do you know, she was so disappointed." He is wearing one link of it as a belt. "I was the one who had the key," he says.',
      who: { name: 'Private Orrick', title: 'He Had the Key', look: 'folk_corporal' },
      choices: [may('Buy something that will not melt', '"Tested," he says. "That was in the fire with the captain. It is the captain that is missing."', [gear('uncommon')], { costs: { coins: 0.75 } }), may('Ask where she is now', '"She is where she likes," he says, and one can see how glad he is about it. He tells you where everything else is, so that you can walk round it.', [reveal(6, 1500), coins(0.3)])],
    })],
    quarrel: [text('Who Killed It', {
      text: 'It is a very large skull. The one has his foot on it. The other has his foot on it too, farther up. "Mine," says the one. "It had been dead for four thousand years," says a third. That is their guide. Nobody listens to her. A goat lives in the skull, and it has looked out twice.',
      who: { name: 'Sir Bertram Coyle', title: 'His Foot Is Farther Up', look: 'folk_reeve' },
      choices: [
        may('Sir Bertram', 'He is so pleased that he pays you twice. The other one is pleased as well: now he is the friend of somebody who has killed a dragon. They go down arm in arm.', [coins(0.65)]),
        may('The other one', '"Really?" he says. He goes quite white. He had not counted on that at all. Sir Bertram shakes his hand, and says he had rather thought so. You are paid.', [coins(0.6)]),
        may('The goat', 'It has come out. It puts a foot on Sir Bertram. The guide laughs until she has to sit down. She has not laughed up here for eleven years, she says, and she pays you out of her own pocket.', [coins(0.5), aura('blessed_long')]),
      ],
      after: 'The goat has got the skull to itself again. It has put on weight.',
    })],
    riddle: [text('The Sleeper\'s Ear', {
      text: 'It is a hole in the hill, and it is as warm as a stable. You bend down to it, and then you hear that it is not an ear. It is talking in its sleep:\n\n"I have a mountain and I may not spend it. I lie on it, and it is hard. If I give it away I am light. Why do I not give it away?"',
      choices: [
        may('Because it is a hoard', '"A hoard," it mutters. "Yes. That was the word." It turns over. You are thrown on your back, and a good deal of loose change comes with you.', [coins(1), gear('uncommon')]),
        may('Because you are asleep', 'There is a very long silence. "Am I?" it says, in quite another voice. You leave. You take with you whatever had been lying nearest.', [coins(0.4), aura('swiftness')]),
        may('Because nobody asked', '"Do you?" it says. You ask. It breathes out, and it is as if it had put something down.', [coins(0.6), aura('blessed_long')]),
      ],
      after: 'It breathes in. It takes about as long as it takes you to walk by.',
    })],
    grave: [text('Two Swords and a Ladle', { text: '"HE WENT UP TO KILL ONE. HE STAYED TO COOK FOR IT. IT DID THE DIGGING." It has been dug very deep, with four strokes. There are fresh sheep\'s bones on it, laid out in a pattern, by somebody who had meant well.', kin: { who: 'stormcrown:betha', word: 'It dug it?\n\nThat was my Alwin. He could not have killed a hen, he used to turn their heads away. He went because they had laughed at him, down in the camp. And I said, go, then. I said that. And I put the ladle in, because I was so angry that I took the first thing I could find.\n\nAnd it ate up. Every day, I should think, he was very particular about that. Here, this is for you. And there is soup. There is always too much soup, I still do it for two.' } })],
    idol: [text('Small Dragon, Brass', {
      text: 'It is about as big as a cat. It has a dish between its paws. Slayers put something in it on the way up. On the way down nobody has ever taken it out again, because there it gets a little complicated.',
      choices: [
        may('Put something in', 'It is warm to the touch. It purrs, or else that is a stone, falling, a long way off.', [aura('might')], { costs: { coins: 0.25 }, again: 60 }),
        may('Take what is in it', 'It has got hold of your sleeve. You had not seen it move.', [coins(1), luck([1, 'You pull. It costs you a sleeve, and a bit.', hurt(0.35)], [1, 'It is not that one that you should have been looking at.', foes(['@beast', '@beast'], [coins(0.5)], 'The brass one has got its eyes shut again. It is smiling. It always was.')])]),
        may('Scratch it under the chin', 'Nothing. You feel silly. It is only an hour later that you find it, in your bag, on top, still warm: something that you had certainly not had in there.', [gear('uncommon')]),
      ],
    })],
    beast: [text('The Landlady', { foe: 'wyrmspine:f_old_landlady', says: 'She lays her head down on her front feet, like somebody who has at last got the last of the guests to bed. What they owed her is all there underneath: helmets, purses, a very small gold crown.', gives: [gear('rare'), coins(0.7)] }), text('Picky', { foe: 'wyrmspine:f_picky', says: 'She has kept a very clean nest. On one side is what she had liked. On the other is what she had not: armour, coin, and the good sword of somebody who must have tasted of it.', gives: [gear('rare'), coins(0.6)] })],
    eyrie: [text('Too Big for a Bird', { says: 'It is made of ship\'s timbers, and it is a long way from here to a ship. There is an egg in it, and it is knocking. You knock back. There is a pause, and then it does it again, only differently, and rather pleased.', gives: [coins(0.7), luck([2, 'You take what is lying about, and leave it knocking.'], [1, 'It is not only the egg that has heard you.', foes(['@beast'], [coins(0.4)], 'You tuck the egg up again. It has stopped knocking. It is listening.')])] })],
    captive: [text('A Dragon\'s Maid in a Cage', { who: { name: 'Dragon\'s Maid', title: 'In a Cage', look: 'folk_huntress' }, says: '"I do her teeth," she says. "They wanted to know which ones are loose." She has told them the wrong ones. She counts out what she thinks that she is worth, and it is a good deal too little, and she tells you where not to go, and when.', gives: [coins(0.75), reveal(3, 1200)] })],
    bones: [text('One of the Small Ones', { says: 'It is as long as a barn, and it was a child: the bones have not grown together at the ends. Round it lie stones that somebody has brought from far away, blue ones, with their noses. There are nine that have come loose. You take one. You put it back. You take the coins that others have left.', gives: [coins(0.7)] })],
  },
});
