import { aura, coins, foes, gear, goods, heal, hurt, lore, luck, may, reveal, text } from '../write.ts';

/** The Sallowfen: whatever comes down the river belongs to whoever pulls it out. The Host has put a price on that as well. */
export const SALLOWFEN_FINDS = lore({
  region: 'sallowfen',
  boons: ['blessed_long', 'swiftness', 'rested', 'barkskin'],
  sets: [
    {
      id: 'sallowfen_ledger', name: 'The Drowned Ledger', kind: 'page',
      blurb: 'A toll clerk of the Host kept a book of everything the river brought past him. Then the river brought more than he could write down, and took the book.',
      parts: [
        'Day 1. Posted to the lower water. My orders are to write down what comes past, and to tax it. So far: one plank, one hat, one plank. I have taxed the planks.',
        'Day 9. A piano. It was playing when it came round the bend, on account of the waves. The sergeant took off his helmet. I did not know what rate to put it at.',
        'Day 16. One chair. One chair. One chair. One table. One chair. I believe that is a dining room.',
        'Day 23. People here wade out for these things with a rope round them. I said that it all belongs to the Host. An old woman gave me an eel and said, "There, there." I have taxed the eel.',
        'Day 31. A cradle. It was empty, and dry inside, which means that somebody had taken the child out. I choose to put it down like that. The sergeant asked to see the page, and he did not say anything.',
        'Day 40. I am told to be quicker. The river is not. I have begun to leave out the planks. I have begun to leave things out.',
        'Day 47. The sergeant came past today. I knew his boots. I have put him down as "one plank". That is to say, I have not taxed him.',
        'Day 48. I am going to wade out for the next one, whatever it is. I have asked the old woman for a rope.',
      ],
      whole: 'The clerk got his rope. In Mudhaven there is a man who writes very small, and he goes in deeper than anybody, and he keeps nothing for himself but hats.',
      gives: [coins(1.5), gear('rare', 'waist')],
    },
    {
      id: 'sallowfen_stiltstones', name: 'High Water Marks', kind: 'stone',
      blurb: 'Every generation cut a line where the water came to, with a word or two for the next one, who built a little higher up and did not read it.',
      parts: [
        '"HERE, in my father\'s time. We thought that was all of it."',
        '"HERE. Father, you were wrong."',
        '"HERE, and we were on the roof, and we sang, and it went down on the Thursday. Sing something with a good many verses."',
        '"HERE. It was not the river. The river stood still, and something in it stood up. We have moved the pig."',
        '"I am cutting this one from a boat."',
        '"HERE. Nobody told us that there were stones. We found them when we were looking for a dry place to put ours."',
      ],
      whole: 'Six lines, each a good deal higher than the one before. You put your hand flat on the ground where the first is, and it comes away wet.',
      gives: [coins(1.2), gear('rare', 'feet')],
    },
  ],
  yields: {
    herb: [{ id: 'fever', name: 'Feverbane', desc: 'It grows where the fever comes from. Somebody was thinking.', worth: 48 }, { id: 'sallow', name: 'Yellow Sallow', desc: 'You chew the bark, and your head stops, and your teeth go green.', worth: 52 }],
    ore: [{ id: 'jet', name: 'Fen Jet', desc: 'Wood that has been thinking for a very long time. Widows wear it.', worth: 60 }, { id: 'bluebog', name: 'Blue Clay', desc: 'It is not worth digging for, say those who have found out where to dig for it.', worth: 54 }],
    fishing: [{ id: 'eel', name: 'Good Eel', desc: 'There are good eels and there are bad eels. This one did not look at you.', worth: 26, eat: 0.7 }, { id: 'bream', name: 'Mud Bream', desc: 'It tastes of exactly where it lives.', worth: 20, eat: 0.6 }],
    bees: { id: 'reedhoney', name: 'Reed Honey', desc: 'Dark, with a taste of smoke, though nobody has smoked it.', worth: 38, eat: 0.7 },
    fruit: [{ id: 'cloudberry', name: 'Fen Berries', desc: 'Orange, one to a stalk, and always one step further out than you would like.', worth: 18, eat: 0.55 }],
  },
  beasts: {
    auntie: { name: 'Auntie Under', title: 'She Was Here First', kind: 'brute', level: 15, body: 'mirejaw', scale: 1.4, tint: ['#7d8a4a', 0.4], abilities: ['e_drag_down', 'e_maul_swipe', 'e_mudwave'], trophy: { name: 'Auntie\'s Back Tooth', desc: 'As long as a hand. There is a boot nail stuck in it, and it was not the first.' } },
    lamplighter: { name: 'The Lamplighter', title: 'Follow Me', kind: 'caster', level: 17, body: 'moth_giant', scale: 1.7, tint: ['#e8c25a', 0.45], abilities: ['e_candle_flick', 'e_dread', 'e_screech'], school: 'arcane', trophy: { name: 'Lamplighter\'s Dust', desc: 'It glows for as long as you do not think about it.' } },
  },
  texts: {
    wagon: [
      text('Hurdle Wagon', { says: 'A load of hurdles for the river, by order of the Host, who have heard that this is how one stops it. They made them out of green willow. The hurdles have taken root, and so has the wagon.' }),
      text('Wagon in the Give', { says: 'They were told to keep to the left. It is written on a board: KEEP LEFT. The board has been turned round, going by the scratches, more than once. You can get at the back half.' }),
    ],
    wreck: [
      text('Half a House', { says: 'It came down in one piece as far as here: a front door, a hall, half a staircase. The coats are still on the pegs. You go through the pockets and you say sorry to each of them.' }),
      text('Eel Boat', { says: 'The nets are cut and laid out in a row, as a warning. It would be a better warning if they had taken the box from under the seat.' }),
    ],
    courier: [text('Courier, Kept', { says: 'Somebody has taken a good deal of trouble. His hands are folded, his collar is straight, and round his neck there is a label: "Came Wednesday. Letters read. Nothing in them." They have left him the letters and the money. They took the boots, and put that on the label too.', gives: [coins(0.45), reveal(2, 1200)] })],
    hollow: [
      text('Where the Peat Opened', { says: 'Turf holds on to things. There is a man\'s hat in here, a hundred years old, with the feather still up, and under the hat a pot, and in the pot what he had come out here to hide.', gives: [coins(0.35), gear('uncommon')] }),
      text('Sunk Chest', { says: 'It was tied to a float so that somebody could find it. The float has been eaten. You find it with your shin.', gives: [coins(0.7)] }),
    ],
    view: [
      text('Dry Hump', { says: 'It is nine feet high, and here that is a mountain. People get engaged on it. You can see the sea, or anyway somewhere that has stopped being land.' }),
      text('Old Mast', { says: 'Somebody has set up a ship\'s mast with pegs in it, far from any ship. From the ninth peg one sees which smokes are houses, and which are only the fen, thinking.' }),
    ],
    shrine: [
      text('Our Lady of the Rope', { says: 'She has a coil over her arm and wet feet. One does not pray to her for anything much. One tells her where one is going, so that somebody knows.' }),
      text('Nine Lamps', { says: 'One for each who went out and was not back for supper. Somebody keeps them all lit, and it is a different somebody every time. You trim the one that smokes.' }),
    ],
    spring: [text('Sweet Water', { says: 'All of it here is brown and tastes of boots, but this comes up clear out of the middle of it, as if it had nothing to do with the rest of the family.' })],
    notice: [text('What the River Brings', {
      text: '"BY ORDER. What the river brings is the property of the Host." Under it, scratched in with a knife, in many hands: "Come and get it." "Bring a towel." "It brought your sergeant, he is on the third shelf."',
      choices: [
        may('Tear it down and let it float', 'It turns round twice and sets off for the sea. By law somebody will now have to pull it out, and it will belong to them.', [coins(0.25)]),
        may('Wait and see who puts them up', 'You sit in the reeds with your feet in it. It takes as long as it takes to stop feeling them.', [foes(['@man', '@man'], [coins(0.5)], 'They had a whole boatload of notices. Now the river has them. It is only fair.')]),
      ],
    })],
    hermit: [
      text('The Man Who Married a Boat', {
        text: '"She does not say a great deal," he says, and pats her on the bow, "but she has never once been wrong about the weather." They have been together for thirty years. There was somebody else before that. "She sank," he says.',
        who: { name: 'Barnaby Thole', title: 'Husband', look: 'folk_fisher' },
        choices: [may('Pay your respects to the lady', 'You say that she has kept her lines. He goes red to the ears, and will not hear of you leaving without your supper.', [goods('trout', 3), aura('rested')], { again: 30 }), may('Ask him where the fishing is good', '"Ask her," he says. You ask her. He tells you what she says.', [reveal(4, 1200)])],
      }),
      text('Widow Lantry', {
        text: '"I put a lamp in the window for him," she says, "and I get moths. I get moths, and tax men, and now you. He was never any good at finding things." It is a very good lamp. One could see it from the sea.',
        who: { name: 'Widow Lantry', title: 'Leaves the Lamp On', look: 'folk_farmwife' },
        choices: [may('Fill the lamp for her', '"There," she says, "that will do till Sunday." She gives you his other coat. "It is only hanging there," she says.', [gear('uncommon')], { costs: { copper: 60 }, note: 'Oil is not cheap out here' }), may('Sit where he would sit', 'She does not say that you may, and she does not say that you may not. After a while she puts a bowl in front of you.', [heal, goods('stew', 1)], { again: 30, open: true })],
      }),
    ],
    tinker: [text('Shelf Stock', {
      text: '"All of it came down the river," she says, "so I never stole any of it. If you see something that was yours, I am very sorry, and it is eleven silver." She has nine left shoes and a good many teapots.',
      who: { name: 'Cheap Margery', title: 'It All Came Down the River', look: 'folk_grocer' },
      choices: [
        may('A draught, corked', '"It was corked when I got it," she says.', [goods('potion', 2)], { costs: { copper: 60 }, again: 20, open: true }),
        may('Something that has dried out', '"That one floated standing up," she says. "I thought, that is for somebody."', [gear('uncommon')], { costs: { coins: 0.9 } }),
        may('Ask what came down this week', '"The question," she says, "is what did not stop here."', [reveal(5, 1300)], { costs: { copper: 25 } }),
      ],
    })],
    deserter: [text('He Deserted Downhill', {
      text: '"I thought, water runs away, I will go where the water goes," he says. "And then you get here, and that is as far as it goes. Nobody tells you that." He is sitting on what he took. It is slowly going down.',
      who: { name: 'Corporal Mews', title: 'As Far as It Goes', look: 'folk_corporal' },
      choices: [
        may('Buy what he sits on', '"Quick, then," he says, and you both pull.', [gear('uncommon')], { costs: { coins: 0.6 } }),
        may('Show him the dry way', 'You draw it for him in the mud, and it fills up, so you draw it on his arm. He shows you where the others threw their packs away.', [coins(0.3), reveal(3, 1200)]),
      ],
      after: 'The box has gone down as far as the lid. He has gone, and he went to the left, which is right.',
    })],
    drover: [text('Post Punt', {
      text: '"I am not supposed to take people," he says. "I am only for letters. So I would have to stick a stamp on you." He looks as if he had always wanted to.',
      who: { name: 'Lem Stakes', title: 'Letters Only', look: 'folk_fisher' },
      choices: [may('Let him', 'It goes on your forehead. It is a second-class one.', [{ t: 'lift' }], { open: true, again: 0, note: 'To the nearest place with a roof' }), may('Ask who gets letters out here', '"More people than will admit to it," he says, and he tells you where they live.', [reveal(4, 1200)])],
    })],
    runaway: [text('Somebody in the Reeds', {
      text: 'You see the reed first, because it is breathing. Then the boy lets go of it, and comes up, and he is about nine. "Are they gone?" he says. You are not sure who he means. He is not sure either. "Everybody," he says.',
      who: { name: 'Boy With a Reed', title: 'Under Water, Mostly', look: 'folk_child' },
      choices: [
        may('Give him something hot', 'He holds it with both hands until it is cold, and then he eats it. He knows this water better than the eels do, and he tells you all of it at once, with his mouth full.', [reveal(5, 1300)], { costs: { goods: { stew: 1 } }, note: 'A stew' }),
        may('Say yes', '"Good," he says, and goes home, by the bottom.', [coins(0.15)]),
      ],
      after: 'There is one reed that stands a little straighter than the others. You leave it alone.',
    })],
    quarrel: [text('Finders and Finders', {
      text: 'It came down at noon: a goat, on a door. He saw the goat first and she saw the door first. By the law of the water each of them owns half of what there is, and the goat will not get off.',
      who: { name: 'Sal Ropewalk', title: 'It Is Her Door', look: 'folk_farmwife' },
      choices: [
        may('The goat goes with the door', '"Ha," she says, and pays you, and leads away the lot. He takes it well. "She will be sorry," he says. "I have met that goat."', [coins(0.4)]),
        may('The door goes with the goat', '"Then he can have it to sleep on," she says, "when his wife hears." He pays up. He has just thought of his wife.', [coins(0.4)]),
        may('Hang the door, and put the goat behind it', 'They think about it. A shed with two owners. Milk on Mondays, milk on Tuesdays. "And on Sundays?" they say, and both look at you. You go every Sunday, in theory.', [coins(0.3), goods('stew', 2)]),
      ],
      after: 'They are building something. The goat stands on the door and watches.',
    })],
    riddle: [text('The Mouth in the Bank', {
      text: 'There are a hundred stopped mouths in the fen, and this is the one that got the hurdle out. It says, wetly:\n\n"I have a bed and I never lie in it. I have a mouth and I never eat. I am never in the same place, and I have never left. Who am I?"',
      choices: [
        may('The river', '"Yes," it says. "It is only that people are so used to me." It gives you something it has had in its cheek for a long time.', [coins(0.7), gear('uncommon')]),
        may('A bad husband', 'There is a long, wet pause. "Go on," says the mouth. But you were only guessing.', [coins(0.15)]),
        may('The Host', '"They would like that," says the mouth, and shuts.', [coins(0.1)]),
      ],
      after: 'It gurgles. It is the kind of gurgle that has said what it wanted to say.',
    })],
    snare: [text('Eel Trap', {
      text: 'A basket with a door that only opens inwards. There is an eel in it and there is a hand in it. The hand belongs to an old woman who is lying flat on the bank and looks as though she had meant to.',
      choices: [
        may('Work her hand loose', '"I had him," she says. "I had him for two hours. He had me." She gives you the eel. She gives you more than the eel. "You did not see that," she says.', [goods('sallowfen:f_eel', 2), coins(0.35)]),
        may('Ask the eel to let go', 'It is worth a try, and it is the first time anybody has asked. She laughs so much that her hand comes out by itself.', [coins(0.4), reveal(2, 900)]),
      ],
    })],
    grave: [
      text('Kept, Not Claimed', { text: '"MAN, about fifty. Ferryman\'s hands. Came on the first of the ice. Kept, nine winters. Not claimed." Somebody has put a pole next to him, so that he has something to hold on to.', kin: { who: 'sallowfen:josiah', word: 'Ferryman\'s hands. Did it say which side the thumb was gone? No. No, they would not know to write that down.\n\nIt was the left. He taught me to pole. He went over to fetch a midwife, on the first of the ice, and I have rowed past there twice a day ever since. Take this. He would have charged you for it.' } }),
      text('Jonah Arkwright\'s Oar', { text: 'There is nobody under it. It is an oar stuck in the mud, and on the blade is burnt: "J. ARKWRIGHT, HARROW LANE. If found, please say so."', kin: { who: 'sallowfen:lysbet', word: 'You are the first who has said so. Everybody goes quiet, and looks at my shoes.\n\nAn oar is not a man, though, is it? An oar is only an oar. He had two. So there is another one somewhere, and he may very well be holding it. Thank you. No, take it, I came with more than I can carry.' } }),
    ],
    idol: [text('The Eel King', {
      text: 'Seven eels in blackened wood, with one crown between them. The bowl is full of water, and the coins are at the bottom of it. The water is deeper than the bowl.',
      choices: [
        may('Drop one in', 'It takes much too long to get to the bottom. Your feet are lighter after that, and for quite some time.', [aura('swiftness')], { costs: { coins: 0.15 }, again: 45 }),
        may('Reach down for them', 'Up to the wrist. Up to the elbow. Up to the shoulder.', [coins(0.8), luck([1, 'Something takes hold of your hand, in a friendly way, and shakes it.', hurt(0.2)], [1, 'Somebody down there is reaching up.', foes(['@dead'], [gear('uncommon')], 'It was only after its own money. You feel bad about that for nearly a mile.')])], { note: 'The bowl is this deep. The water is not' }),
      ],
    })],
    beast: [text('Auntie Under', { foe: 'sallowfen:f_auntie', says: 'People in the Stilts tell their children that Auntie Under will get them. They will have to think of something else now. In her there is most of a tax collector, and his bag.', gives: [gear('rare'), coins(0.5)] }), text('The Lamplighter', { foe: 'sallowfen:f_lamplighter', says: 'Forty people have followed that light. You find what they had in their hands, in a ring, as if they had put it down to clap.', gives: [gear('rare'), coins(0.5)] })],
    captive: [text('A Clerk in a Cage', { who: { name: 'Clerk of the Keep', title: 'In a Cage', look: 'folk_magister' }, says: '"They wanted the book with the names of everybody who has been kept," he says. "I told them that I had eaten it. That was a lie. I had only eaten A to F." He is a truthful man, and it has been bothering him. He pays you out of petty cash, and you have to sign.', gives: [coins(0.6), reveal(2, 1000)] })],
    bones: [text('What the Mud Gave Back', { says: 'The Give takes two miles to get across, and now you know who did not. It is as big as a chapel. A heron has set up in the skull, and is receiving visitors.', gives: [coins(0.45)] })],
  },
});
