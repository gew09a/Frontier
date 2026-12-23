import { aura, coins, foes, gear, goods, heal, lore, luck, may, reveal, text } from '../write.ts';

/** Dawnreach: the capital says that the line holds. It is the Host's favourite sentence, and they pay for the bell rope. */
export const DAWNREACH_FINDS = lore({
  region: 'dawnreach',
  boons: ['might', 'blessed_long', 'rested', 'barkskin'],
  sets: [
    {
      id: 'dawnreach_drafts', name: 'Drafts of a Proclamation', kind: 'page',
      blurb: 'Somebody in the Office of the Marches was told to write up the peace with the Host so that it read like a victory. He threw his drafts out of the window of the coach.',
      parts: [
        '"Citizens! The line holds." No. They will ask, which line.',
        '"Citizens! By the wisdom of His Majesty, the Host will from now on be our guest." No. A guest goes home.',
        '"Citizens! You will have noticed men with a white hand on their sleeve. They are here to help with the harvest." Better. They do help. They help themselves.',
        '"Citizens! Nothing has changed." I like that. It is nearly true for everybody who is likely to read it.',
        'My daughter asked me what I do all day. I said, I find words for things. She said, like what? I said, for example, one does not say "taken". One says "called up". She said, "Is Peter called up?" I have thrown away a good deal of paper since.',
        '"Citizens. The line does not hold. There has been no line since the spring. If somebody you love has been called up, he has been taken. I have a list." This one I shall have to deliver by hand.',
      ],
      whole: 'He did deliver it. There is a trapdoor behind the Letter Office, and on Thursdays there is a queue at it, and at the head of the queue a clerk with ink on his cuffs, reading out names.',
      gives: [coins(1.5), gear('rare', 'head')],
    },
    {
      id: 'dawnreach_milestones', name: 'The Honest Milestones', kind: 'stone',
      blurb: 'When the King had the roads measured there was a mason who cut what he thought on the back of the stones, where the King would not see it. One has to walk round them.',
      parts: [
        'On the front: "DAWNHOLD, IX MILES." On the back: "It is eleven. He wished it to be nine."',
        'On the front: "BY THE KING\'S GRACE." On the back: "And by forty men with shovels, of whom two."',
        'On the front: "THE KING RESTED HERE." On the back: "So did we, once he had gone."',
        'On the front there is nothing. On the back: "This is the best one. They paid me for the others."',
        'On the front: "DAWNHOLD, I MILE." On the back: "Turn round. Look at that. You walked all of it."',
      ],
      whole: 'You turn round, and look at it. You have walked all of it.',
      gives: [coins(1.2), gear('rare', 'feet')],
    },
  ],
  yields: {
    herb: [{ id: 'poppy', name: 'Corn Poppy', desc: 'It grows best where the ground has been turned over in a hurry.', worth: 72 }, { id: 'camomile', name: 'Road Camomile', desc: 'The more one treads on it, the better it grows. It is on several coats of arms.', worth: 76 }],
    ore: [{ id: 'brickclay', name: 'King\'s Clay', desc: 'The whole capital is made of it. They are not proud of that, and it shows in the rain.', worth: 80 }, { id: 'musterlead', name: 'Muster Lead', desc: 'It was a bullet, and then it was a roof, and it does not mind what it is next.', worth: 86 }],
    fishing: [{ id: 'barbel', name: 'Moat Barbel', desc: 'It has eaten better than you have.', worth: 36, eat: 0.7 }, { id: 'carp', name: 'Royal Carp', desc: 'There is a ring through its lip, with a crest on it. It belongs to somebody. So does everything.', worth: 42, eat: 0.75 }],
    bees: { id: 'hophoney', name: 'Hop Honey', desc: 'Bitter at first, and then one would like to lie down.', worth: 54, eat: 0.75 },
    fruit: [{ id: 'quince', name: 'Quinces', desc: 'Hard as a debt. They want an hour in the pot, and an hour is what nobody has.', worth: 28, eat: 0.6 }, { id: 'cobloaf', name: 'Gleaned Corn', desc: 'What the reapers left. It is against the law, and it makes a good porridge.', worth: 26, eat: 0.6 }],
  },
  beasts: {
    his_majesty: { name: 'The Other Majesty', title: 'He Has the Antlers for It', kind: 'swift', level: 21, body: 'elder_stag', scale: 1.35, tint: ['#e8c670', 0.4], abilities: ['e_boar_charge', 'e_trample', 'e_ground_slam'], trophy: { name: 'A Crown, of Sorts', desc: 'Eighteen points. The other one only has twelve.' } },
    the_receiver: { name: 'The Receiver', title: 'Of All Things Dropped', kind: 'swift', level: 23, body: 'carrion_bird', scale: 1.9, tint: ['#3a3f5e', 0.45], abilities: ['e_dive', 'e_screech', 'e_rend'], trophy: { name: 'A Very Full Crop', desc: 'Two signet rings, a glass eye, and a medal for bravery that nobody has asked about.' } },
  },
  texts: {
    wagon: [
      text('Wagon of Medals', { says: 'Four thousand medals for the men of the Ninth, still in their straw. The clerk who had them struck did not know what for, so he had them struck with "For". There is a space behind it.' }),
      text('Wagon of Uniforms, Returned', { says: 'All washed, and pressed, and folded, and with the holes mended. There is a slip pinned to every one. "Next, please." You look through the pockets. You were brought up not to, but you do.' }),
    ],
    courier: [text('Courier With the Wrong Letter', { says: 'He had two letters in his bag, one for the Host and one for the King, and by the look of it he had read both. They are the same letter. He has sat down on a milestone to think about it, and somebody has come up behind him.', gives: [coins(0.5), reveal(3, 1300)] })],
    hollow: [text('Pay Sergeant\'s Hole', { says: 'He told the Ninth that the pay had been held up. It had not been held up. It had been dug in. You think of forty men in the willows, with one kettle.', gives: [coins(0.8)] })],
    cellar: [text('A Very Orderly Fire', { says: 'They had been given an hour, and a receipt. The receipt is nailed to what is left of the door: "One farm, used." In the cellar there is a table laid for the soldiers who were supposed to be stopping it.', gives: [coins(0.45), gear('uncommon')] })],
    view: [
      text('Gentleman\'s Prospect', { says: 'Somebody with money has had the hill raised by nine feet, so as to be able to see the capital, and has then had a hedge planted, so as not to have to. You look round the hedge.' }),
      text('Where the Poplars Stop', { says: 'From here one can see the beacon and the bell tower and the road. All three of them are supposed to tell you if anything is wrong. You look at them for some time.' }),
    ],
    shrine: [
      text('The Unknown Clerk', { says: 'Somewhere, somebody left a name off a list, on purpose, and never said so. People come and light a lamp to him. They do not know who he was. That is rather the point.' }),
      text('Our Lady of the Last Loaf', { says: 'She breaks it, and there is always one piece more than there are people. Children count. They have never caught her at it.' }),
    ],
    notice: [text('A Word From the Capital', {
      text: '"THE LINE HOLDS." It is on every post from here to the river, and it is printed on both sides, so that it can be read by those who are coming back.',
      choices: [
        may('Turn it over', 'It says the same on the other side. In between, where the paper has come apart, somebody has written, in pencil, very small: "Help."', [reveal(3, 1000), coins(0.15)]),
        may('Take it down', 'You are not the first. There are nine more under it, and a coin under each, stuck there with flour. It seems that somebody pays for this.', [coins(0.5)]),
      ],
    })],
    hermit: [
      text('The King\'s Double', {
        text: '"I used to stand on the balcony when he had a cold," he says. "Then he had a cold for four years. And one day I waved, and somebody at the back shouted, \'That is Harold from the bakery.\'" He still waves very well.',
        who: { name: 'Harold From the Bakery', title: 'Formerly His Majesty', look: 'folk_reeve' },
        choices: [may('Bow', 'He goes pink with pleasure. "Rise," he says, and then he does not know what one does next, so he gives you his gloves.', [gear('uncommon')]), may('Ask what one sees from a balcony', '"Hats," he says. "But if you look over the hats." He tells you what there is behind the hats.', [reveal(5, 1400)])],
      }),
      text('She Answers the Letters', {
        text: 'There is a tree full of them, and she has a table under it. "Nobody was answering," she says. "I am only a laundress. But I know what a mother would like to hear, and I can do most sorts of handwriting." There is a pile of forty for this morning.',
        who: { name: 'Adela Prim', title: 'Yours Ever', look: 'folk_farmwife' },
        choices: [may('Help her with the pile', 'You do nine. By the third you are any mother\'s son. "The socks fit," you write, and it is true for a moment. She makes you tea, and you find you can go on for a good deal longer than you thought.', [aura('rested'), heal], { again: 30, open: true }), may('Ask whether anybody writes back', '"This one," she says. It was sent to her as a pledge, for safe keeping, by somebody who has not come. She has waited a year and a day. "He would sooner that it was worn."', [gear('uncommon')], { costs: { coins: 0.5 }, note: 'For paper, ink and the post' })],
      }),
    ],
    deserter: [text('The Last of the Ninth', {
      text: '"We were four thousand," he says. "They set us up in the Muster Fields, and said, wait there. I went behind a hedge for a minute. I came out, and I did not like the look of it. They were all standing so very straight."',
      who: { name: 'Lance-Corporal Ede', title: 'Behind a Hedge for a Minute', look: 'folk_corporal' },
      choices: [may('Buy what he carried out', '"It was for the captain," he says. "He will not be cold."', [gear('uncommon')], { costs: { coins: 0.7 } }), may('Tell him that nobody is looking for him', 'He sits down. It turns out he has not sat down since. When he can speak he tells you where everything is, because he has walked round all of it, at night, looking for a way that did not go past them.', [reveal(5, 1400)])],
    })],
    quarrel: [text('Two Heirs and a Goat', {
      text: 'Their uncle has left them eleven fields, a mill, a town house and a goat, and they have settled the fields, the mill and the house in under an hour. "He always said that she was to be mine," says the one. "He said it to everybody," says the other.',
      who: { name: 'Crispin Vane-Hatt', title: 'He Said It to Him First', look: 'folk_magister' },
      choices: [
        may('She goes to the elder', 'The younger one looks at the goat for a long time, and signs. He gives you his watch. "It has stopped," he says, "but then what has not."', [coins(0.5)]),
        may('She goes to the younger', '"Take her," says the elder. "Take the mill as well. I only wanted to be asked." You are paid out of the mill.', [coins(0.55)]),
        may('Read the will again', 'You read it aloud. It says that the goat is to have the fields, the mill and the town house, and may keep on the two boys if they are civil. It says so quite clearly. Nobody had liked to mention it.', [coins(0.4), aura('blessed')]),
      ],
      after: 'They are standing on either side of the goat, hat in hand. She is thinking it over.',
    })],
    riddle: [text('The Old King\'s Head', {
      text: 'They took it off his statue and rolled it down here, and it has never got out of the habit of asking questions:\n\n"The more of me you take, the more of me you leave behind. I follow every army and I never catch up. What am I?"',
      choices: [
        may('Footsteps', '"Quite right," says the old King. "I had eleven advisers, and they all said \'glory\'." He lets you have what he was hiding from them.', [coins(0.7), gear('uncommon')]),
        may('Glory', '"You could have been an adviser," says the old King. It is not a compliment.', [coins(0.15)]),
        may('Debts', '"Those do catch up," says the old King, and shuts his eyes.', [coins(0.15)]),
      ],
      after: '"I have only the one left," says the old King. "The others were in the body."',
    })],
    grave: [
      text('Drummer Boy', { text: '"HE KEPT TIME." It is a small one. Two drumsticks are pushed into the earth, crossed, and somebody comes and oils them.', kin: { who: 'dawnreach:nayle', word: 'Oiled? Good. That is beeswax. It has to be beeswax, or they split.\n\nHe used to stand next to me when I rang the noon, and drum it, ever so quietly, on the rail. They said that they would only need him till the harvest. I ring it a little late now, every day. By about as long as he would have needed for the stairs. Take this. Nobody has noticed. You will not say.' } }),
      text('The Doctor\'s First', { text: '"MARY. HE DID WHAT HE COULD." There is a bottle on the stone, corked, with the dose still in it.', kin: { who: 'dawnreach:catchpole', word: 'You read that? I cut it myself, and I cut it badly. I was twenty-two and I had a book.\n\nIt was the right medicine, you know. I found that out nine years later. I was only an hour late with it. That is why I run, when somebody knocks. People laugh about it, they say, there goes Catchpole, near enough. Yes. Here. It has done me good, being asked.' } }),
    ],
    idol: [text('A Statue of the Taxpayer', {
      text: 'It was put up by subscription, after a war. He has empty pockets, inside out, in bronze, and a real hat, on the ground before him. Someone has to have a sense of humour. There is money in the hat.',
      choices: [
        may('Pay in', 'It rattles all the way down, and seems to go on for longer than a hat is deep. You feel solid, like somebody with a receipt.', [aura('barkskin')], { costs: { coins: 0.2 }, again: 60 }),
        may('Claim something back', 'You have not even straightened up when you hear a cough.', [coins(0.85), luck([1, 'It was only somebody who wanted to know whether there was any left.'], [1, 'It is two men with a white hand on the sleeve and a form.', foes(['@man', '@man'], [coins(0.4)], 'The form was for you. "Reason for claim." You write: "See above."')])], { note: 'You must have paid that much in your time' }),
      ],
    })],
    beast: [text('The Other Majesty', { foe: 'dawnreach:f_his_majesty', says: 'He goes down on his knees first, like somebody who has been brought up to it. Behind him, in the oak scrub, is where he had been keeping what fell off everyone he ever put to flight.', gives: [gear('rare'), coins(0.5)] }), text('The Receiver', { foe: 'dawnreach:f_the_receiver', says: 'It had an eye for what shone, and a claw for the rest. You have never seen so many wedding rings that did not belong to anybody.', gives: [gear('rare'), coins(0.6)] })],
    runaway: [text('A Clerk Under a Bridge', {
      text: '"I am on the list," he says. "I wrote the list. I put them down in alphabetical order, all week, and on Friday I got to P." He has ink on his hands up to the elbow. He looks as if he had tried to wash.',
      who: { name: 'Clerk, Letter P', title: 'Not at His Desk', look: 'folk_magister' },
      choices: [
        may('Give him a loaf and a direction', '"North," he says. "Yes. I never got as far as anybody in the north." He gives you the list. You burn it, and you both watch, and it does burn well.', [coins(0.3), reveal(4, 1300)], { costs: { goods: { bread: 1 } }, note: 'A loaf' }),
        may('Ask who comes after P', 'He tells you. He remembers all of them, Q to Z, with the street. You go round by one or two of them. They are out before it is dark.', [coins(0.6)]),
      ],
      after: 'Somebody has written on the bridge, neatly, in good ink: "Gone to lunch."',
    })],
    mired: [text('Coach With a Lady in It', { who: { name: 'Coachman', title: 'He Did Say So', look: 'folk_carter' }, says: '"I told her ladyship that the road was closed," says the coachman. "She said, not to her." From inside something is passed out through the window, in a glove, without a word. It is a good deal. "That is for not having seen her," says the coachman.', gives: [coins(0.8)] })],
  },
});
