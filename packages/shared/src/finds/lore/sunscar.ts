import { aura, coins, foes, gear, goods, heal, hurt, lore, luck, may, reveal, text } from '../write.ts';

/** The Sunscar: one is born owing for a cup of water. The Host has bought the debt, and is finding out what that means. */
export const SUNSCAR_FINDS = lore({
  region: 'sunscar',
  boons: ['blessed_long', 'barkskin', 'might', 'rested'],
  sets: [
    {
      id: 'sunscar_receipts', name: 'Receipts for a Cup of Water', kind: 'page',
      blurb: 'Somebody has written down one cup of water, from hand to hand, for as long as he had paper. Each time it was given away, he had it signed for.',
      parts: [
        'RECEIVED, one cup of water, by a man on foot, at the third well. He could not pay. He signs with a cross, and he owes one cup.',
        'RECEIVED, one cup of water, by a camel driver. It is the same cup. The man on foot gave it to him, as he had fallen off. He says that this makes them quits. I have to look that up.',
        'RECEIVED, one cup of water, by a dog. The camel driver holds her paw. I have written it down. It is a debt like any other.',
        'RECEIVED, one cup of water, by an officer of the Host, who took it off the dog. He refuses to sign. In forty years nobody has ever refused to sign. I do not have a form for that.',
        'RECEIVED, one cup of water, by nobody. The officer poured it out on the sand, in front of us, to show whose it was. We all looked at the place for quite a long time. The dog lay down next to it.',
        'PAID IN FULL, by forty-one people, a camel and a dog, to an officer lying on his back at noon, eleven miles from the third well: one cup of water. He has signed. His hand shook. It is a very fair signature.',
      ],
      whole: 'You put the six of them together, edge to edge. There is a ring on each where somebody has stood a cup, and it is the same cup.',
      gives: [coins(1.5), gear('rare', 'neck')],
    },
    {
      id: 'sunscar_kings', name: 'The Eighth King', kind: 'stone',
      blurb: 'There are seven doors along the Tomb Road, and seven kings. These stones have been thrown out of the road by somebody, and set up again by somebody else, further and further off.',
      parts: [
        '"HERE LIES the first, who dug the wells." That is not on any list. The lists begin with the one who put lids on them.',
        '"HE HAD no crown. He had a rope and a bucket. They asked him what he wanted on his stone, and he said, how deep it was."',
        '"FORTY ELLS." That is all there is on this one, and under it, as if it had come to him later: "and sweet."',
        '"HIS SON sold the bucket."',
        '"IF YOU ARE THIRSTY, you are standing on it." It is dug as deep as a man here, in the lee of the stone, and at the bottom it is dark, and cool, and it is wet.',
      ],
      whole: 'You let your cup down on a string. It is sweet. You have a feeling that somebody would like to be told, and so you say it out loud: "Forty ells."',
      gives: [coins(1.2), gear('rare', 'weapon')],
    },
  ],
  yields: {
    herb: [{ id: 'stoneleaf', name: 'Stoneleaf', desc: 'It drinks once in eleven years, and it never talks about anything else.', worth: 114 }, { id: 'deadnettle', name: 'King\'s Balm', desc: 'They used it for embalming. It is also good for the hands.', worth: 120 }],
    ore: [{ id: 'saltglass', name: 'Storm Glass', desc: 'Where lightning has been, and thought better of it.', worth: 140 }, { id: 'turquoise', name: 'Blue of the Doors', desc: 'It is ground up for the front doors of kings. Evil is supposed to take it for sky, and go through.', worth: 134 }],
    fishing: [{ id: 'cavefish', name: 'Cistern Fish', desc: 'It is white, and blind, and has never heard about the desert.', worth: 58, eat: 0.8 }],
    bees: { id: 'thornhoney', name: 'Thorn Honey', desc: 'From a flower that opens for one night. The bees set an alarm.', worth: 90, eat: 0.85 },
    fruit: [{ id: 'date', name: 'Wild Dates', desc: 'Sweet, brown, a little sandy. The trees have names, and one says thank you.', worth: 44, eat: 0.7 }, { id: 'pricklypear', name: 'Prickly Figs', desc: 'You will be finding out about it for the rest of the day.', worth: 40, eat: 0.65 }],
  },
  beasts: {
    the_interest: { name: 'The Interest', title: 'It Adds Up', kind: 'brute', level: 31, body: 'scorpion_giant', scale: 1.25, tint: ['#8a2f2a', 0.45], abilities: ['e_venom_bite', 'e_sweep_round', 'e_heavy_blow'], hide: 'stone', trophy: { name: 'Sting, Still Dripping', desc: 'It had been four drops when you picked it up. It is nine now.' } },
    slow_thursday: { name: 'Slow Thursday', title: 'It Has Been Walking for a While', kind: 'brute', level: 34, body: 'sand_worm', scale: 1.15, tint: ['#e8d5a0', 0.4], abilities: ['e_eruption', 'e_drag_down', 'e_mudwave'], trophy: { name: 'Something\'s Milk Tooth', desc: 'As long as your arm. So that one was the child.' } },
  },
  texts: {
    wagon: [
      text('Wagon of Locks', { says: 'New ones, for the wells, with a white hand on each. The keys are in a different wagon. Somebody has had to sit down at that point, by the look of it, and laugh until the horses left.' }),
      text('Water Wagon, Full of Sand', { says: 'There is a hole in it the size of a finger. They had brought eleven barrels for four hundred men, and somewhere along the way it had got lighter, and they had been pleased. The officer\'s chest is still locked. The lock is hot.' }),
    ],
    courier: [text('Courier, Very Dry', { says: 'He has kept wonderfully. He is sitting against a rock with his legs crossed, and he is holding out a letter, politely, as if you had only been a minute late. It is about the budget for hats.', gives: [coins(0.55), reveal(3, 1300)] })],
    hollow: [text('Under the Lee of a Dune', { says: 'It has walked on by a yard this year, and has left bare what it had been sitting on: a caravan\'s supper, laid for nine, with the bread still in the cloth. The cash box had been under the cook.', gives: [coins(0.4), gear('uncommon')] })],
    wreck: [text('A Boat, Eleven Miles From Anything', { says: 'She is quite sound. She has her oars in. Someone\'s great-grandfather had moored her, properly, to a ring, when there was still something to moor her in, and nobody has had the heart to tell her.', gives: [coins(0.7)] })],
    bones: [text('What the Dune Was On', { says: 'The ribs go up like the arches of a hall, and there are swallows. It must have swum here. You stand in the middle of it, in the shade, the only shade for miles, and it seems a decent thing for it to have done.', gives: [coins(0.55)] })],
    view: [
      text('Noon Rock', { says: 'One climbs up in the morning and one comes down in the evening, because in between one cannot touch it. That leaves one with all day to look. By four o\'clock you have found the road that is not on the map.' }),
      text('The Last Wet Place', { says: 'One can see it raining, over there, on somebody else. People come up here with a chair. Nobody says much. There is a child who has asked what the noise would be like.' }),
    ],
    shrine: [
      text('The Full Cup', { says: 'It stands there, in the sun, full. It has always been full. Nobody has ever been seen to fill it, and nobody, however bad things were, has ever been known to drink it. You top it up by a thimble.' }),
      text('King Number Four\'s Doorstep', { says: 'The door is painted blue and it is a painting of a door. Someone sweeps the step. One leaves one\'s shoes. When one puts them on again they are cool.' }),
    ],
    spring: [text('The Unmarked Well', { says: 'There is no lid, no lock and no number. The people who come here say that they do not come here. You drink, and then you have not been here either.' })],
    notice: [text('Notice of Purchase', {
      text: '"The Host has bought up all debts of water in this country. You now owe the Host for every cup you have ever had." Underneath, in a careful, old-fashioned hand: "Very well. And what does the Host owe for its own?"',
      choices: [
        may('Work it out for them', 'It takes you the rest of the ink. Eleven thousand men, four years, three cups a day. You draw a line under it. It is more than the Host has got. Something heavy has been left behind the post for whoever finally did the sum.', [coins(0.55)]),
        may('Pull the post out', 'It leaves a hole. The hole fills up, from below. You look at it for a while, and so do the two men who have come to see who is pulling out posts.', [foes(['@man', '@man'], [coins(0.55)], 'You drink from the hole. So does a lizard. Nobody writes anything down.')]),
      ],
    })],
    hermit: [
      text('He Is Waiting for the Tide', {
        text: 'He has a chair, a line and a hat. In front of him are two hundred miles of sand. "It went out," he says. "My grandfather saw it go. He said to my father, sit there, and say when it is back." He looks at the float. "I do think that it was further off yesterday."',
        who: { name: 'Hamish Saltwater', title: 'High Water, Any Day', look: 'folk_fisher' },
        choices: [may('Sit with him for a turn of the glass', 'You do not see it, and nor does he. But you do hear something, a long way down. He nods. "There," he says.', [aura('blessed_long')], { again: 30, open: true }), may('Bring him two cistern fish', 'He holds them on his knees. He does not say anything at all. He puts one back on the hook, very carefully, and lets it down into the sand. Then he gives you his father\'s things. "I shall not be long now," he says.', [gear('uncommon')], { costs: { goods: { 'sunscar:f_cavefish': 2 } }, note: 'Two Cistern Fish' })],
      }),
      text('The Judge\'s Other Daughter', {
        text: '"I gave a cup to somebody who had not signed," she says. "My mother is a judge. She was very fair about it." There is a tent here, and a jar, and a line of people who came at night and have gone again. "It is only a small jar," she says. "It does not seem to know that."',
        who: { name: 'Sefa Thirty-Fathom', title: 'No Signature Required', look: 'folk_priestess' },
        choices: [may('Drink', 'You wait for her to take out the book. She does not take out a book.', [heal, aura('barkskin')], { again: 30, open: true }), may('Leave something for the jar', '"For whoever is next," she says. And because you have asked for nothing, she gives you what the last one insisted on.', [gear('uncommon')], { costs: { coins: 0.6 } })],
      }),
    ],
    tinker: [text('Shade by the Yard', {
      text: '"Sit," he says. "That will be two copper." You get up. "Standing up it is one," he says. "I have a wife and nine cousins." There is a great deal of cloth, and he has a tape round his neck. "It is honest shade. It moves with the sun, and I do not charge for the walking."',
      who: { name: 'Zeno Two-Cloths', title: 'Shade, and What Is in It', look: 'folk_peddler' },
      choices: [
        may('Pay, and sit', 'It is good shade. It has been darned. By the end of your two coppers\' worth you are somebody else.', [aura('rested')], { costs: { copper: 2 }, again: 20, open: true }),
        may('A sealed draught', '"Sealed by the Measure," he says, "or by somebody with the same ring."', [goods('potion', 3)], { costs: { copper: 180 }, again: 20, open: true }),
        may('What is under the lowest cloth', '"That was in a tomb," he says. "Then it was in another tomb. I think that it would like to get out more."', [gear('uncommon')], { costs: { coins: 0.9 } }),
        may('Who has been by', '"Sitting, or standing?" he says, and takes out the book.', [reveal(5, 1500)], { costs: { copper: 40 } }),
      ],
    })],
    deserter: [text('Private, Buried to the Neck', {
      text: 'There is a head in the sand. It says, "Good afternoon." It turns out that he has done it himself. "It is cooler," he says, "and no one looks for you down here. I put my things over there, under the flat stone, when I still had my hands out."',
      who: { name: 'Private Dunn', title: 'From the Neck Up', look: 'folk_corporal' },
      choices: [may('Buy his things', '"Just leave the money on my head," he says.', [gear('uncommon')], { costs: { coins: 0.7 } }), may('Dig him out', 'He looks at his feet for quite some time. He had been sure about eight of the toes. He tells you where the others are, and to mind where you step.', [coins(0.4), reveal(4, 1400)])],
      after: 'There is a dent in the sand, and a hat, for shade, for the next one.',
    })],
    quarrel: [text('A Goat Has Drunk It', {
      text: 'One cup had been lent, and it stood between them while they were writing the receipt. The goat drank it. "It was still yours," says the one. "It was already yours," says the other. The goat owes a cup of water, or she does not. It could be the most important case for eighty years.',
      who: { name: 'Mina Six-Fathom', title: 'It Was Already Hers', look: 'folk_magister' },
      choices: [
        may('It was hers', 'He breathes out. "Then I owe nothing," he says, and it strikes him that he has never said that before. He pays you so as to owe somebody something. He does not feel well without it.', [coins(0.5)]),
        may('It was his', '"Then I have never had it," she says, "and I am still thirsty." It is true. He looks at her. He goes to get another cup, and does not ask her to sign. You have been paid, and nobody notices you leave.', [coins(0.5)]),
        may('The goat signs', 'It takes some ink. It is a small, neat hoof. They hold the paper up, one on either side, and look at it. It will hang in a courtroom some day. She has taken it calmly. She is looking at the ink now.', [coins(0.4), aura('blessed')]),
      ],
      after: 'There is a queue. People have brought other goats.',
    })],
    riddle: [text('The King Up to His Chin', {
      text: 'Only the head is left above the sand, and it is as big as a house. It says, without moving anything, because it cannot:\n\n"The poor have it and the rich want for it. If you eat it you will die. My son left me it, when he had sold the rest. What have I got?"',
      choices: [
        may('Nothing', '"Nothing," says the king. "It is very light. It was the only thing I could take with me." It slides out from under his chin: what he had been leaning on.', [coins(0.75), gear('uncommon')]),
        may('Sand', '"You would think so," says the king. "But one can eat sand. One can eat a good deal of it."', [coins(0.15)]),
        may('Time', '"The rich have that," says the king. "They have mine."', [coins(0.15)]),
      ],
      after: '"Nothing," says the king again, contentedly.',
    })],
    grave: [
      text('Nine Cups', { text: 'It has no name on it. There are nine cups, upside down, in a row. People here can read that: nine who drank because she did not.', kin: { who: 'sunscar:bessa', word: 'Nine. Yes. I am eight.\n\nI am always eight, everybody has a laugh at it, she is eight and she always has been. I was the eighth. There was a well, and it had enough in it for nine, and we were ten. She said that she had drunk already. She was the only one of us who could count.\n\nI will stop being eight when somebody has given me a good reason. That was not a bad one. Here. She wore it on her arm.' } }),
      text('Camel', { text: '"BEAUTIFUL. SHE SPAT AT THE SULTAN." The stone is by far the best one along this road.', kin: { who: 'sunscar:dova', word: 'Did you walk all the way round it? It is polished at the back as well.\n\nI had an offer for her that very morning. A house, with a fountain. And he put out his hand, with all those rings. I have never been so proud of anybody.\n\nI have forty now, and they are all her granddaughters, and not one of them can spit. Take this. It was her bridle, the good part of it.' } }),
    ],
    idol: [text('The Lender', {
      text: 'He is made of salt, and sits with his hand out, and nobody knows any more whether he is asking or giving. People have settled for both. In the palm are coins, a camel\'s tooth, and a cup, dry.',
      choices: [
        may('Lend him something', 'The fingers do not close. But later, when it matters, you get it back, as something else.', [aura('might')], { costs: { coins: 0.25 }, again: 60 }),
        may('Borrow what is there', 'It is a loan. You say so aloud. You are quite clear about it.', [coins(0.85), luck([1, 'He is clear about it as well.', aura('shaken'), hurt(0.3)], [1, 'You have not gone ten steps before they come for the first instalment.', foes(['@dead', '@dead'], [coins(0.5)], 'You leave them one coin each. It seems to settle it.')])], { note: 'It is a loan' }),
        may('Fill the cup', 'It is most of what you had with you. The salt goes dark round the rim. It is the only thing, you suppose, that he could not have asked for, being salt.', [aura('blessed_long'), coins(0.3)]),
      ],
    })],
    beast: [text('The Interest', { foe: 'sunscar:f_the_interest', says: 'It had been a small scorpion, once, that somebody would not step on. It has been collecting since. The pile it was sitting on has been counted, you would swear to it, and entered in the sand in rows.', gives: [gear('rare'), coins(0.6)] }), text('Slow Thursday', { foe: 'sunscar:f_slow_thursday', says: 'The ground stops moving, and one notices only then that it had been. What it has eaten in the last hundred years comes to light: eleven saddles, a bandstand and a chest.', gives: [gear('rare'), coins(0.5)] })],
  },
});
