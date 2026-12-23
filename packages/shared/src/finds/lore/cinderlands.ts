import { aura, coins, foes, gear, goods, heal, hurt, lore, luck, may, reveal, text } from '../write.ts';

/** The Cinderlands: the Kiln is here, and everything the Host does begins behind that hill. People sweep their roofs, and go on. */
export const CINDERLANDS_FINDS = lore({
  region: 'cinderlands',
  boons: ['barkskin', 'might', 'blessed_long', 'rested'],
  sets: [
    {
      id: 'cinderlands_shifts', name: 'Shift Report, Forge Nine', kind: 'page',
      blurb: 'The forges of the Kiln never go out, and there is somebody who writes down that they have not. These blew over the wall with the ash.',
      parts: [
        'Night shift. Nine hundred helmets. Fire steady. Nothing to report. A new man has asked where the helmets go. I said, on heads.',
        'Night shift. Nine hundred helmets. The new man has asked how many heads there are. I told him that it was not our department. I have been thinking about it since.',
        'Night shift. Eight hundred and ninety-nine helmets. One came back. It has a hole in it, and it is one of mine, I know my rivets. I put down the hole as "wear".',
        'Night shift. Nine hundred. The Potter came through. Everybody looked at the floor, and so did I. I can report on the shoes: they were old, and there was clay on them. They stopped beside me. They went on.',
        'Night shift. I have done the sum. It is every head there is, and then four hundred over. I asked what the four hundred are for. The foreman said, "Small ones."',
        'Night shift. The fire has gone out. I report that it has gone out because I have put it out. It took nine buckets. It is very quiet. One can hear the other forges listening.',
      ],
      whole: 'Six reports. From here one can see the smoke of the Kiln, forty columns, side by side. You count them. Thirty-nine.',
      gives: [coins(1.6), gear('rare', 'head')],
    },
    {
      id: 'cinderlands_depths', name: 'How Deep It Was', kind: 'stone',
      blurb: 'After every fall of ash somebody sets a stone with a line on it, to say how high it came. The first ones stand on hills now, and used to be on roofs.',
      parts: [
        '"TO THE SILL. We shook the tablecloth."',
        '"TO THE EAVES. We got out by the window, and it was the best barley in forty years."',
        '"TO THE CHIMNEY. We climbed out, and thanked her, and sowed."',
        '"OVER THE CHIMNEY. There were eleven of us, and we are nine. We have sown. One does."',
        '"NOTHING. Nothing. Nothing. It is the ninth year of nothing. The barley is a hand high. Somebody has put a tap in her. We are told that we should be grateful."',
      ],
      whole: 'There is a bowl in front of the last one, turned up. Somebody has emptied the rain out of it, and set it straight, so that it is ready.',
      gives: [coins(1.2), gear('rare', 'chest')],
    },
  ],
  yields: {
    herb: [{ id: 'fireweed', name: 'Fireweed', desc: 'First there is ash, and then there is this, and only after that are there people.', worth: 150 }, { id: 'cindermoss', name: 'Cinder Moss', desc: 'You can put it in your boots. It goes on being warm for a week, and then it wants to go home.', worth: 156 }],
    ore: [{ id: 'sulphur', name: 'Yellow Vent', desc: 'It smells of what it is for.', worth: 172 }, { id: 'obsidian', name: 'Her Glass', desc: 'You could shave with it. You could also shave a wall.', worth: 184 }],
    fishing: [{ id: 'boiledbass', name: 'Boiled Bass', desc: 'You catch it where the red meets the sea. It is done.', worth: 74, eat: 0.85 }],
    bees: { id: 'smokehoney', name: 'Smoke Honey', desc: 'These bees do not mind smoke. That is worth knowing before, and not after.', worth: 118, eat: 0.85 },
    fruit: [{ id: 'ashsquash', name: 'Ash Squash', desc: 'It is as big as a child, and it grew in three weeks. Do not ask it to stop.', worth: 58, eat: 0.75 }],
  },
  beasts: {
    uncle_soot: { name: 'Uncle Soot', title: 'He Lives in the Flue', kind: 'swift', level: 42, body: 'drake', scale: 1.1, tint: ['#2a2426', 0.55], abilities: ['e_fire_breath', 'e_dive', 'e_rend'], school: 'fire', trophy: { name: 'Uncle Soot\'s Better Wing', desc: 'It comes off on your hands. It comes off on everything.' } },
    second_helping: { name: 'Second Helping', title: 'It Came Up Again', kind: 'brute', level: 45, body: 'magma_brute', scale: 1.15, tint: ['#5a1f1a', 0.35], abilities: ['e_ground_slam', 'e_cinderfall', 'e_hurl_rock'], school: 'fire', hide: 'stone', trophy: { name: 'A Heart, Still Hot', desc: 'You carry it in a bucket. There is somebody in Cinderwell who could cook on it for a year.' } },
  },
  texts: {
    wagon: [
      text('Wagon From the Kiln', { says: 'It was loaded in the greatest forge there is, and it got four hundred yards. The axle has a flaw in it, hidden, very neat, with a rivet put over it, and the rivet has been signed. Somebody in there is not on their side.' }),
      text('Wagon of Small Helmets', { says: 'They are very well made. They would fit somebody of eight or nine. You take what was in the driver\'s box, and then you go back and turn the wagon over, and let it all go down the slope into the red, and you stay until it has stopped making a noise.', gives: [coins(0.7)] }),
    ],
    courier: [text('Courier, Outbound', { says: 'Every order there is starts from here. This one did not get far. He has opened his collar, sat down facing away from the smoke, and folded the paper into a small boat. If one flattens it out again there are eleven villages on it.', gives: [coins(0.6), reveal(4, 1300)] })],
    hollow: [text('A Bubble in the Rock', { says: 'It is round, and as smooth as the inside of an egg, and somebody has sat in it, out of the ash, until the ash was over. They have left the place tidy, with a chest, a chair, and a slate: "For the next. It stops after about two days."', gives: [coins(0.45), gear('uncommon')] })],
    cellar: [text('Roof at Ground Level', { says: 'One does not go in by the door any more. It is down there somewhere, under eleven years. One goes in by the chimney. They had laid the table before they left, and they had turned the plates over, so as not to have to wash them.', gives: [coins(0.5), gear('uncommon')] })],
    view: [
      text('Where One Sees the Kiln', { says: 'Walls, and inside them walls. A road, with a line of carts on it, that does not move and does not stop. It lies there in the crater like a boot in a bowl. You mark what lies between here and there. There is rather a lot of it.' }),
      text('Sweep\'s Perch', { says: 'From here they watch her, in turns. She has a small white cloud today, tilted over one ear. "She looks well," somebody has written on the rail. And under it, in another hand: "Too well."' }),
    ],
    shrine: [
      text('The Tipped Hat', { says: 'It is a post, with a hat on it. One tips one\'s own to it, in the direction of the mountain. Everybody does. You see an officer of the Host look round, and do it too, quite fast.' }),
      text('The Aunt on the Shelf', { says: 'People here have their dead made into jugs, and the best jug stands by the road, so that everybody can have a drink out of her. "She liked company," says the label.' }),
    ],
    spring: [text('Bath, Nearly', { says: 'It is just as hot as one can bear, and then somebody comes and bears it a little hotter. There are pegs for clothes. The people who sit in it nod at you. You could not say, afterwards, which side they had been on.' })],
    notice: [text('By Order of the Potter', {
      text: '"EVERYTHING IS CLAY." That is all. There is no signature, and there is a thumb print in it, in the wood, as if the wood had been soft.',
      choices: [
        may('Put your own thumb in it', 'It fits. You had rather that it had not. When you have your thumb back it takes a while to feel like yours, and you can hit a good deal harder with it.', [aura('might')], { again: 60 }),
        may('Break it over your knee', 'It breaks like a plate. It is hollow. You hear boots, and somebody shouting a number.', [foes(['@man', '@man', '@man'], [coins(0.7), gear('uncommon')], 'The number was yours, it turns out: they had a sheet, with a drawing. It is not a bad likeness. They have got the nose wrong.')]),
      ],
    })],
    hermit: [
      text('He Makes Bad Pots', {
        text: 'There is a wheel, and a man at it, and round him some three hundred pots, and every single one is crooked. "I was good at it once," he says. "I had an apprentice who was better. He could not stand it if anything was crooked." He looks across at the smoke. "I do these for him," he says.',
        who: { name: 'Old Tobiah', title: 'Three Hundred Bad Pots', look: 'folk_miner' },
        choices: [may('Take a crooked one', '"Mind," he says, "it leaks." It does, and yet it is never empty. You drink from it, and you put it back with the others, because you see that it does not like to be on its own.', [heal, aura('blessed_long')], { again: 30, open: true }), may('Ask him what the apprentice was afraid of', 'He takes his hands off the wheel, and what was on it falls down. "Of that," he says. He gives you something the boy had made for him: straight, beautiful, not a mark on it. "I never liked it," he says.', [gear('uncommon')])],
      }),
      text('The Woman Who Waves', {
        text: '"He is on the Thursday boat," she says. "They say that it was years ago. It has got a flag on it, and I wave, and somebody waves." There is no boat. There is a good deal of steam, and in the steam, for a moment, something does move, from side to side.',
        who: { name: 'Mrs. Gullwright', title: 'He Is on the Thursday Boat', look: 'folk_farmwife' },
        choices: [may('Wave as well', 'Your arm gets tired sooner than hers. She gives you a sandwich. She has made two, every Thursday, for a very long time, and it is the first that anybody has eaten.', [goods('stew', 2), aura('rested')], { again: 30, open: true }), may('Ask what else one sees from here', '"Oh, everything," she says. "But who looks?" She has, it turns out.', [reveal(5, 1400)])],
      }),
    ],
    deserter: [text('Stoker, Third Class', {
      text: '"I was inside," he says. "There is one road in. There is not one out, they do not tell you that. I came out with the slag." He has no eyebrows. "I will tell you what is the worst about it. It is very well run. The soup is good."',
      who: { name: 'Stoker Finn', title: 'He Came Out With the Slag', look: 'folk_miner' },
      choices: [may('Buy what came out with him', '"That was meant for a captain," he says. "It has a flaw. I put it there. You will not be the one it was meant for, so I will tell you where, and you can have it seen to."', [gear('uncommon')], { costs: { coins: 0.7 } }), may('Ask about the walls', 'He draws them for you, one inside the other, until there is no room left in the middle. "There," he says, and puts his finger on it, and it burns him, only a drawing in the ash, and he sucks his finger. He can show you a great many other things. That one he does not draw again.', [reveal(6, 1600)])],
    })],
    quarrel: [text('Whose Aunt Is It', {
      text: 'There is a jug between them, and by the custom of the country it is somebody\'s aunt. "She said that I was to have her," says the one. "She said that I was to have the jug," says the other. A goat is drinking out of her, and nobody has noticed.',
      who: { name: 'Petronel Latch', title: 'She Was to Have Her', look: 'folk_farmwife' },
      choices: [
        may('To her, the aunt', 'She takes her, and wipes her mouth. "You always did go with whoever shouted," she says to the jug, with great affection. He pays you. He says that it was never about the jug.', [coins(0.55)]),
        may('To him, the jug', '"And what am I to talk to?" she says. He thinks about it. He says that she might come on Sundays. She says that she might.', [coins(0.55)]),
        may('Point out the goat', 'There is a dreadful silence. Then they both say, in the same voice, "Oh, she would have LOVED that," and have to hold on to each other. You are paid by whoever can still find a pocket.', [coins(0.45), aura('blessed_long')]),
      ],
      after: 'She stands between them, on a cloth. They have given her a daisy. The goat has eaten the daisy.',
    })],
    riddle: [text('A Mouth in the Lava', {
      text: 'It ran down here, and it had something to say, and it went hard in the middle of it. One can just make it out:\n\n"I eat everything that I am given and I am still hungry. Give me a drink, and I am dead. They keep forty of me behind that hill, and not one of them has ever been let out to play."',
      choices: [
        may('Fire', '"Yes," it says, and there is a glow in it, far down, that is very glad to be asked after. Something slides out over its lip. It is warm.', [coins(0.8), gear('uncommon')]),
        may('The Host', '"They are only fed to me," it says.', [coins(0.2)]),
        may('A child', '"Forty of them," it says slowly. "Behind the hill. Yes. You had better go and look." It does not say another word.', [reveal(3, 1200), coins(0.1)]),
      ],
      after: 'It has gone hard again. One hears it ticking as it cools.',
    })],
    grave: [
      text('Three Hundred and Twelve', { text: 'It is a list, on a slab, and it goes on round the back. At the end: "AND THE GARRISON, WHO STAYED TO DIG." One name has been cut out again with a chisel, very recently, and beside it: "Not dead. Out at the time."', kin: { who: 'cinderlands:ruta', word: 'I did that. With his chisel. I know that it is not allowed.\n\nThey had put me on it, because I ought to have been there. I was out. I had gone to borrow an egg. Every year they read them all out, and when they get to me I say "Here," and people look at one another. Eleven years.\n\nDid it look all right? You could still see that there had been a name? Yes. Good. I would not want them to think that I had not been one of them. Take this. It was in the house, and I was not.' } }),
      text('A Forge Man', { text: 'It is an anvil, standing on end. "HE COULD MAKE ANYTHING. HE WOULD NOT."', kin: { who: 'cinderlands:kester', word: 'You read that? I did not think anybody ever got out as far as that.\n\nThey came for the two of us, and showed us a drawing, and he said, "I know what that is for," and put his hands behind his back. And I said, "I will do it." So I am here, and he is there. I make very good blades. Everybody says so.\n\nTake this. It is his. I have never sold it. I tell people that it is not finished.' } }),
    ],
    idol: [text('Something That Has Been Fired', {
      text: 'It is a person, life size, in clay, and baked, and glazed, and it has a bowl. It has got the hands exactly right. Whoever made it had looked at hands for a long time and had not cared about the face.',
      choices: [
        may('Put something in the bowl', 'The hands do not move. It is only that you had been sure that they were lower.', [aura('barkskin')], { costs: { coins: 0.25 }, again: 60 }),
        may('Take what is in the bowl', 'It rings, like a cup that has been flicked. It goes on ringing.', [coins(0.9), luck([1, 'It is some time before you can close your fingers again. They had wanted to stay as they were.', aura('shaken'), hurt(0.25)], [1, 'Someone has heard.', foes(['@man', '@man'], [coins(0.5)], 'When you look back, the bowl is full again. It is the same money. You leave it.')])]),
        may('Give it a face', 'You use your thumb and a little wet ash. It is not much of a face. It looks surprised, and then you see that it is you who has made it look surprised, and it was going to be something else, and you stay until it is something else.', [aura('blessed_long'), coins(0.5)]),
      ],
    })],
    beast: [text('Uncle Soot', { foe: 'cinderlands:f_uncle_soot', says: 'He falls like a chimney. In Slagholm forty fires that have smoked for years will start to draw tonight, and nobody will know why. In his flue is what he took off roofs: weathercocks, a bell, somebody\'s chest.', gives: [gear('rare'), coins(0.55)] }), text('Second Helping', { foe: 'cinderlands:f_second_helping', says: 'It stops, and cools, and there it is, a rock like any other, with one hand out. What it had walked through is in it, like currants: rings, buckles, and one thing that has not even gone black.', gives: [gear('rare'), coins(0.55)] })],
    captive: [text('A Sweep in a Cage', { who: { name: 'Sweep', title: 'In a Cage', look: 'folk_warden' }, says: '"I went up to look into theirs," she says. "I do not care whose it is, a chimney is a chimney. It wants doing." She blows on her brush. "Do you know what they have in there? Nothing. It has never been swept, and it is quite clean. I did not like that." She pays you, and shakes hands, and now you have it too.', gives: [coins(0.75), reveal(3, 1100)] })],
  },
});
