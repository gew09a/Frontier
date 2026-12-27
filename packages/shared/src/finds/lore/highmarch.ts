import { across, aura, coins, foes, gear, heal, lore, luck, may, reveal, text } from '../write.ts';

/** The Highmarch: everything here is a verse in somebody's song. The Host has asked to be in it, and been told how it ends. */
export const HIGHMARCH_FINDS = lore({
  region: 'highmarch',
  boons: ['might', 'barkskin', 'rested', 'swiftness'],
  sets: [
    {
      id: 'highmarch_hundredth', name: 'The Hundredth Verse', kind: 'page',
      blurb: 'The song has ninety-nine verses, and both clans will tell you that it is finished. Somebody has written another one, a line at a time, and then lost her nerve and thrown it off a hill.',
      parts: [
        '"And who washed up?" That is how I would start. Ninety-nine verses about one wedding, and not one of them says who washed up.',
        '"The table was for two hundred, and three got up to clear." I was one of the three. I was nine. Nobody has ever asked me what I saw, because I was carrying plates.',
        '"The Varrick threw the first cup and the Tolm threw the first cup." It is true. It was the same cup. They both had hold of the handle.',
        '"The bride had gone by then." She went out through the kitchen. She gave me her shoes to hold. She said, if they ask, you have not seen me. They never asked.',
        '"The ogre was the only one who cried." He was sitting on the step, he was too big to come in. He had brought a present, and it was a cow, and he had put a bow on her.',
        '"She lives in the south, and she keeps bees, and she is happy. And that is the end of the song." I shall not sing it. They would have to stop fighting, and then what would they do in the evenings?',
      ],
      whole: 'It scans, all of it. You hum it to yourself on the way down, and then you stop, because somebody at the next fire has lifted his head and is listening.',
      gives: [coins(1.5), gear('rare', 'shoulders')],
    },
    {
      id: 'highmarch_boasts', name: 'The Modest Stones', kind: 'stone',
      blurb: 'Every great deed has a stone in the Highmarch. A few of them were put up by people who were there.',
      parts: [
        '"HERE BRAM VARRICK HELD THE PASS AGAINST FORTY. It was foggy. There may have been four."',
        '"HERE ULF TOLM LIFTED THIS STONE. Then he put it down again, on his foot, and that is why it is here."',
        '"HERE THEY MADE PEACE. It lasted until lunch."',
        '"HERE GRETE SKARN KILLED A BEAR WITH A SPOON. It is quite true, I am Grete Skarn. It was a big spoon."',
        '"HERE NOTHING EVER HAPPENED. We came up here with the children on Sundays. It was the best place in all the world."',
      ],
      whole: 'You sit for a while by the one where nothing ever happened. It is a very good place. You can see that.',
      gives: [coins(1.2), gear('rare', 'wrists')],
    },
  ],
  yields: {
    herb: [{ id: 'arnica', name: 'Hill Arnica', desc: 'For bruises. In the Highmarch they plant it by the door.', worth: 80 }, { id: 'gentian', name: 'Blue Gentian', desc: 'They make a spirit of the root. It is why nobody can remember verse sixty.', worth: 84 }],
    ore: [{ id: 'hornstone', name: 'Griffon Quartz', desc: 'It has been under a nest for a hundred years, and it has taken on an expression.', worth: 96 }, { id: 'spoiliron', name: 'Spoil Iron', desc: 'What the shaft threw out before iron was dear.', worth: 88 }],
    fishing: [{ id: 'char', name: 'Tarn Char', desc: 'It is as cold as the water, and it goes on being cold in the pan for longer than is natural.', worth: 40, eat: 0.75 }],
    bees: { id: 'cloverhoney', name: 'Summer Grass Honey', desc: 'There are nine cows in it, somewhere.', worth: 62, eat: 0.8 },
    fruit: [{ id: 'bilberry', name: 'Bilberries', desc: 'You will have a blue mouth for two days, and everybody will know where you have been.', worth: 30, eat: 0.6 }],
  },
  beasts: {
    tenth_cow: { name: 'The Tenth Cow', title: 'Nobody Owns Up to Her', kind: 'brute', level: 23, body: 'ram', scale: 2, tint: ['#7a4632', 0.5], abilities: ['e_boar_charge', 'e_ground_slam', 'e_trample'], trophy: { name: 'Cow Bell, Dented', desc: 'It has a V on it, scratched out, and a T, scratched out, and then a V.' } },
    old_draught: { name: 'Old Draught', title: 'It Comes In Under the Door', kind: 'caster', level: 25, body: 'storm_elemental', scale: 1.15, tint: ['#dfeaf4', 0.5], abilities: ['e_thunderclap', 'e_frost_shard', 'e_spark'], school: 'frost', hide: 'bare', trophy: { name: 'A Jar With a Draught in It', desc: 'Leave the lid on. Your grandmother was right about draughts.' } },
  },
  texts: {
    heart: [
      text('The Gate Between', {
        place: 'home_grass', thing: 'f_bell',
        text: 'There is a gate between the two folds, with a latch on either side, for hands. Both of the latches have rusted up. Lower down, at about the height of a nose, the wood has been worn as smooth as a spoon.\n\nOn the left stands a pot of green paint, and on the right a pot of blue. In the mud are nine sets of prints that go through from left to right, and nine that go through from right to left. There is not one boot among them.',
        choices: [
          may('Open it, and stand aside', 'They come past at a quarter past eleven, one after another, without hurrying. Each of them nods to you. On the other side they have their ears done, and hold quite still for it, and go to bed. The grass is better over there on a Thursday.', [aura('blessed_long'), coins(0.4)]),
          may('Shut it, and sit down on it', 'There is somebody who is in charge of the gate. It is not one of the cows.', [foes(['highmarch:hill_ram', 'highmarch:hill_ram'], [coins(1), gear('uncommon')], 'On the post hangs what the raiders are paid, half of it in green and half in blue. The cows have never seen any of that. You buy them a block of salt, and keep the rest.')], { note: 'It is nearly eleven' }),
          may('Stir the two paints together', 'It makes a very pleasant colour, like the sea where nobody lives. You do all eighteen ears. In the morning both of the clans stand at the gate, and cannot say whose they are, and the cows have a long lie.', [reveal(3, 1000), aura('rested')]),
        ],
        after: 'There is a third pot of paint. Something has written on it, with a hoof.',
      }),
      text('The Crack', {
        place: 'broken_broch', thing: 'f_carved',
        text: 'Everybody knows who broke it. It depends on whom one asks. There are ladders on both sides, and so many banners have been put up here and torn down that the grass has turned a sort of grey.\n\nInside, where nobody ever goes, since that is not worth a point, the crack runs down from the top to the bottom. Beside it somebody has scratched a line, in a mason\'s neat hand. "Built too fast. Told them so."',
        choices: [
          may('Rub it out', 'You do it with your sleeve. Seventy years they have been at it, and it was the mortar. You do not think that either of them could bear that.', [aura('blessed_long'), coins(0.4)]),
          may('Put up your handkerchief', 'It looks very well up there. It counts as a banner, as it turns out.', [foes(['highmarch:tolm_raider', 'highmarch:tolm_slinger'], [coins(1.1), gear('uncommon')], 'You are in the book. For one night, it says there, the Broch was held by a third party, against everybody. You get what was in the hat.')], { note: 'There are ladders on both sides' }),
          may('Lean on it', 'Only a little. It groans, and settles, and shuts. One could not get a knife into it now. It is a perfectly sound tower which everybody has broken.', [aura('barkskin'), coins(0.5)]),
        ],
        after: 'The mason has been back. "It will hold," it says. "No thanks to you."',
      }),
      text('Odd Lines', {
        place: 'tollgate_tower', thing: 'f_basin',
        text: 'When one cuts a verse to length something is always left over. They do not throw it away here. It is all in the sacks: ends of lines, rhymes nothing was ever found for, eleven good ways of saying "axe".\n\nIf you put your ear to it, it mutters. "And nobody had brought the bread." "And she was right." "Rather a short man, when one stood next to him."',
        choices: [
          may('Put two of them together', '"And nobody had brought the bread, and she was right." You say it aloud. It is quite short. It is the only thing anybody has told you in this country that you would swear to.', [aura('blessed_long'), reveal(3, 1000)]),
          may('Take a handful', 'They count them at night.', [foes(['highmarch:chorus_man', 'highmarch:prompter'], [coins(1.1), gear('uncommon')], 'The prompter is still whispering, on his back, what you ought to be saying now. You say it. It goes very well.')], { note: 'They are not for sale' }),
          may('Turn the sack upside down', 'They are off over the wall in all directions. For weeks afterwards people in both of the valleys will stop in the middle of a sentence, and look surprised, and say something true.', [coins(0.5), aura('swiftness')]),
        ],
        after: 'It has been tied up again. "I was only passing," it says, quite clearly.',
      }),
      text('The Trowel', {
        place: 'march_wall', thing: 'f_carved',
        text: 'In front of the wall lies what two clans have pulled out of it with crowbars, in the dark, each of them very proud of it. It is small, and it is crooked. The wall has been put right. It goes along in courses, to the inch, as if somebody had drawn it in the air first.\n\nA trowel is lying on top. It is as long as your arm. Beside it there is a sandwich with one bite out of it, and the bite is as wide as a hat.',
        choices: [
          may('Hand up the stones', 'It is dark before anybody comes, and then it is darker. You pass them up, and a hand takes them. Nothing is said. When the last one is in there is a word, a long way over your head, like a barn door. "Level." You are absurdly proud.', [aura('blessed_long'), aura('barkskin')]),
          may('Finish the sandwich', 'Mutton, and a whole onion. You have got as far as the crust when you see that two people have been watching you, who came out with crowbars and would rather not have been seen.', [foes(['highmarch:tolm_raider', 'highmarch:varrick_raider'], [coins(1.1), gear('uncommon')], 'They have gone home by different ways, in each other\'s hats. You put back what they had pulled out. It is not level.')], { note: 'It is still warm' }),
          may('Read the marks on the stones', 'There is a small one on each. It says what was taken out, and when, and by whom, and with which hand. He has not put down what he thinks about it. He has only put it down.', [reveal(4, 1200), coins(0.3)]),
        ],
        after: 'It is a yard higher. There is a sandwich on it for you, with one bite out of it, to show how it is done.',
      }),
      text('Between Two Verses', {
        place: 'seven_cairns', thing: 'f_grave',
        text: 'There are seven of them, and they are not so much graves as beds. Before each stands a pair of boots with the laces undone, so that one can be in them quickly.\n\nIt is quiet at the moment. Somebody turns over. "What are they at?" says a hoarse voice under the stones. Far down in the valley there is a light in the hall. Very thin, through the wind, one can hear a mug being banged on a table.',
        choices: [
          may('Say "They have stopped"', 'It is not true, but they will be a minute. "Oh, thank goodness," says the hill, from seven places. And then you hear something that you have not come across in this country before. It is seven people doing nothing at all.', [aura('blessed_long'), coins(0.4)]),
          may('Sit down at their fire', 'There is one place free. It is free because somebody is just about to want it.', [foes(['highmarch:sung_dead', 'highmarch:sung_archer'], [coins(1.1), gear('uncommon')], '"Sorry," he says, and lies down again, with a hand in the small of his back. "Fourth line. It is the fourth line every time. You would not do up my boot?"')], { note: 'The third verse is nearly over' }),
          may('Put wool in the boots', 'There is plenty of it on the fences. You do all fourteen. If they have to get up, at least their feet need not be cold. In the last pair there is a knot that is sixty years old, and you leave that as it is.', [coins(0.5), aura('rested')]),
        ],
        after: '"What are they at?" says the hill. "Verse nine," says the hill. "Go back to sleep."',
      }),
      text('Grass', {
        place: 'summer_grass', thing: 'f_page',
        text: 'It comes up to the knee, white and blue and yellow, right over the hill, and it hums. Everybody who comes back from here, whichever clan he belongs to, says the same thing. Grass. Good grass.\n\nBehind each of the large rocks there is a bench for one, put so that one cannot be seen from any of the others. All of the seats are worn. On this one lies a helmet, open side up, and in it, between two pages of a cattle ledger, somebody has been pressing a gentian.',
        choices: [
          may('Put one in', 'You look round first. Then you pick a small blue one that nobody will miss, and lay it in quite flat. You find that you have been whistling. You stop. You go on up the hill, with the face of somebody who has seen some grass.', [aura('blessed_long'), aura('rested')]),
          may('Say aloud how beautiful it is', 'It carries. One after another, heads come up from behind the rocks, all of them very red.', [foes(['highmarch:varrick_raider', 'highmarch:tolm_raider'], [coins(1.1), gear('uncommon')], 'They have hardly touched each other. It was only to look like a fight. "Grass," says the one. "Good grass," says the other. They are picking the petals off one another\'s backs.')], { note: 'You are not alone here' }),
          may('Knock on the hives', 'There are eleven. You say good day at each, and that somebody has been asking after them. For a moment it is quite still. Then it goes on, all eleven together, and a little higher than before.', [coins(0.4), reveal(3, 1000)]),
        ],
        after: 'There are two helmets on the bench now, side by side. One is green, and one is blue.',
      }),
      text('Not Iron', {
        place: 'tips', thing: 'f_notice',
        text: '"NOT IRON", it says on the board, and there is no more to be said about it. Two hundred years of it, heap behind heap. The first are bare and grey. Then comes one with grass on it, and then heather, and on the very last there is a little wood, and a bench.\n\nThere is a line on the bench, in small plain letters. "Inga Skarn tipped here. It is coming on nicely."',
        choices: [
          may('Sit down for a bit', 'So it takes two hundred years, and then one can sit on it. That does not sound like much. But you look down over all the grey ones in front, this week\'s and last week\'s, and there is something about them now. They look like children before breakfast.', [aura('blessed_long'), aura('rested')]),
          may('Dig a little', 'There is bound to be something in it. There is. They had been wondering about that too.', [foes(['highmarch:gallery_kin', 'highmarch:gallery_fuse'], [coins(1.1), gear('uncommon')], 'In the end it was a button, and what they had found already. You let them have the button.')], { note: 'Something else is digging' }),
          may('Plant something on this week\'s', 'You have a rowan berry in your pocket, heaven knows since when. You press it in with your thumb. A woman with a barrow stops, and looks, and tips hers a yard further to the left.', [coins(0.5), aura('barkskin')]),
        ],
        after: 'There is a ring of small stones on the front heap, and a board. "NOT IRON. LEAVE ALONE."',
      }),
      text('Nine Boards', {
        place: 'upper_grazings', thing: 'f_notice',
        text: 'At the counting gate there are nine boards for nine cows. BUTTERCUP, says the first, and under that it says GORM, and under that BUTTERCUP. It is as thick as a thumb by now. One could take it off in slices.\n\nOn the ninth somebody has scratched something with a horn, rather low down. It cannot have been easy. "MOO," it says, and it has been underlined.',
        choices: [
          may('Paint that on all nine', 'You do it in blue, and then once more underneath in green. There is no arguing with it. The man who comes to change the names stands before it for a long time, and moves his lips, and then he goes home and has his dinner.', [aura('blessed_long'), coins(0.5)]),
          may('Count them', 'There are nine. You count again, because one of them has boots on.', [foes(['highmarch:varrick_raider', 'highmarch:varrick_seer'], [coins(1.1), gear('uncommon')], 'He has been a cow since Tuesday. It was not a bad week, he says. He would like to keep the bell.')], { note: 'One of them looks away' }),
          may('Scratch the ninth behind the ear', 'She leans on you with all that she has got. It is blue, that ear, and then it is green, and then blue, and quite far down there is a very small patch of brown.', [aura('barkskin'), aura('rested')]),
        ],
        after: 'It has been underlined twice.',
      }),
      text('The Falls Ran Red', {
        place: 'clatter_falls', thing: 'f_basin',
        text: 'It is laid for thirty-eight, and nobody has cleared away. There is moss in the glasses. Grass has come up between the plates. On two of the chairs there is still some ribbon. It is so loud here that all you can hear is that you are thinking.\n\n"And the falls ran red," says the song. By the head of the table is a flat stone with something dark on it, an old splash, as large as a door. There are paw marks in it.',
        choices: [
          may('Put a finger in it, and taste it', 'It is strawberry. It is seventy-two years old, and still quite sweet. You sit down on the end of a bench. You would like to tell somebody, and you are laughing so much that it is just as well that nobody can hear.', [aura('blessed_long'), coins(0.4)]),
          may('Drink to the bride and groom', 'You shout it, as one has to here. On both sides of the table there is a scraping of benches, as of people getting up, with some difficulty, because it is a toast.', [foes(['highmarch:sung_dead', 'highmarch:sung_dead'], [coins(1.1), gear('uncommon')], 'They have turned their glasses over, one on the left, and one on the right. They have left room for yours in between.')], { note: 'The glasses are full of rain' }),
          may('Clear the table', 'You stack the plates, all thirty-eight. Under the last one, at the head, is a slip of paper, folded very small. "Back stairs. Now. Bring a cheese."', [reveal(5, 1500), aura('rested')]),
        ],
        after: 'It is laid again, for two. There is a cheese on it.',
      }),
      text('The Spoon', {
        place: 'cairn_camp', thing: 'f_basin',
        text: 'Since they have been camping here together they have sharpened everything. The swords and the axes, that was the first evening. Then the spades, the tent pegs, the buckles, the rim of the kettle. They sit up at night, and one can hear it, like crickets.\n\nThere is soup in the pot. It is good soup, and it has been standing there for a long time. The spoon lies beside it. One could shave with it.',
        choices: [
          may('File it blunt', 'It takes all evening. Then you have some, and put it back in the pot. The first who comes by looks over his shoulder, and licks it, and shuts his eyes. He is about nineteen.', [aura('blessed_long'), heal]),
          may('Bang on the pot', 'One comes to dinner without one\'s sword. They have got out of the way of that.', [foes(['highmarch:hothead', 'highmarch:red_seer'], [coins(1.1), gear('uncommon')], 'He has dropped his verse. Somebody else wrote it out for him, with a blank where the name goes. He had filled it in already. You rub it out.')], { note: 'They have not eaten since yesterday' }),
          may('Sharpen the pencil', 'It is the one thing that they have forgotten. It is lying by the list, quite blunt. You put a good point on it. One of them might write home.', [coins(0.4), reveal(2, 900)]),
        ],
        after: 'There is a wooden spoon in it now.',
      }),
      text('Rocks, by Size', {
        place: 'gale_scarp', thing: 'f_carved',
        text: 'One can hear every word of it from here. They are at the second verse, down in Galehold. In front of the bench, which is made of two oaks, lie the rocks. The small ones are on the left: GUESTS. Then the middling ones: WHAT SHE WORE. On the right, by themselves, are two as large as a shed. THE BULL.\n\nThere is a tally on the bench, a stroke for every evening. Underneath is a second row, for the evenings when they have got it right. There is nothing in the second row.',
        choices: [
          may('Tell them the right number', 'You lean over and put your hands to your mouth, and at "forty guests" you bawl "THIRTY-EIGHT!" There is a silence down there. Behind you something very heavy lets out its breath, and puts down a small rock, quite gently.', [aura('blessed_long'), coins(0.5)]),
          may('Roll one down yourself', 'It is only one of the small ones. You had not asked.', [foes(['highmarch:march_ogre'], [coins(1.2), gear('uncommon')], 'He is sitting on the ground, and holding his elbow. "That was What She Wore," he says. "They had not got to that."')], { note: 'They belong to somebody' }),
          may('Offer him wool for his ears', 'He looks at it for a long time. It would do for one corner. He puts it in. It makes no difference, you can see that, but he nods. Then he holds a hand round your end of the bench, to keep the wind off.', [aura('barkskin'), aura('rested')]),
        ],
        after: 'There is a stroke in the second row. It is very small, and has a question mark after it.',
      }),
      text('Sixty In', {
        place: 'shaft_head', thing: 'f_notice',
        text: 'The wheel goes round. It has been going round for eleven weeks. The lamps are on their hooks, trimmed. On the board hang the tallies, sixty of them, brass, and they are all on the side that says IN.\n\nThat is not right. All sixty came up. They are sitting in the Prop with their hands on the table. None of them thought of turning his tally. And there is one more, a small one, with a ring to it, as one has it for a bird.',
        choices: [
          may('Turn the sixty over', 'It takes a while. You read the names as you go. In Craghollow, in the Prop, somebody puts down his mug, and says that it has got warmer, and they go home, one after the other.', [aura('blessed_long'), coins(0.4)]),
          may('Stop the wheel', 'You put a prop through the spokes, and it stops. What had been hanging on the other end was not the cage.', [foes(['highmarch:walking_spoil', 'highmarch:pit_bats'], [coins(1.1), gear('uncommon')], 'You take the prop out again, and it goes round. One feels better when it does, though you could not say why.')], { note: 'It has a load on' }),
          may('Whistle down the shaft', 'Softly, two notes, as one does. It is a long way down. And then, out of the dark, so clear that all of the lamps begin to ring, comes the third.', [reveal(4, 1200), aura('swiftness')]),
        ],
        after: 'Sixty are OUT. The small one still hangs on the other side. Somebody has polished it.',
      }),
      text('Next, Please', {
        place: 'giants_chair', thing: 'f_notice',
        text: 'It has a back, and two arms, and a cushion made of six hayricks, and from there one can see the whole of the Highmarch. On the right stand those who are waiting. You had taken them for rocks. Each of them has a slate in front of him, with a number.\n\nThey have been waiting since the spring before last. It does not seem to trouble anybody. By the chair lies one more slate, with nothing on it yet, and a piece of chalk as thick as your leg.',
        choices: [
          may('Take a number', 'You write FOUR, and stand in the row. The one beside you looks down, slowly, and moves over, so that you have the sun. You are there until the evening. It is a long time since you had such good company. Nobody has said a word.', [aura('blessed_long'), aura('barkskin')]),
          may('Sit down in it meanwhile', 'You only want to see whether one can. One can. One can also be seen very well from above.', [foes(['highmarch:crag_harpy', 'highmarch:crag_harpy'], [coins(1.1), gear('uncommon')], 'NUMBER ONE has come a step forward, and is holding his hand over the chair, as one does over a candle. When it is quiet he takes it away, and goes back to his place.')], { note: 'There is a queue' }),
          may('Shake up the cushion', 'That takes you a day. Under the fifth rick are a coin as large as a plate, a harp with two strings, and a sheep who had been wondering.', [coins(0.7), reveal(2, 900)]),
        ],
        after: 'NUMBER ONE is sitting. He has his eyes shut. The slate says FIVE.',
      }),
      text('Out of Kindness', {
        place: 'long_valley', thing: 'f_ribbons',
        text: '"THE VARRICK DO NOT CLAIM THIS VALLEY. They could. They leave it to the Tolm, who need it more." It is a handsome board. You walk in, and right through, and at the other end is another gate, with a board that is just as handsome. "THE TOLM WOULD NOT DREAM OF IT. Let the poor Varrick have it."\n\nIt is the best grass in the Highmarch. In the middle stands a table of stone, and on it lie two pairs of gloves, one opposite the other. They were taken off in a hurry, a long time ago.',
        choices: [
          may('Put them one into the other', 'As hands go. They stay like that. When you look back from the gate it is only a table in a field with something on it, and you could not say what is different. But you find that you are closing the gate very quietly.', [aura('blessed_long'), reveal(3, 1200)]),
          may('Lie down in the grass', 'It is so soft. That is why there is generally somebody lying in it.', [foes(['highmarch:hill_bear', 'highmarch:hill_bear'], [coins(1.1), gear('uncommon')], 'They have moved to the next hollow. The grass is still warm where they were, and in it is a purse, embroidered, an H and a T, in green and blue.')], { note: 'There is a hollow in it already' }),
          may('Swap the two boards', 'They are heavy, and it is a long way across, twice. They say just what they said before. But the next man who comes by sees his own handwriting on the other fellow\'s gate, and stands there, and his neck goes red.', [coins(0.5), aura('swiftness')]),
        ],
        after: 'There is a third board now, on the table. "AFTER YOU."',
      }),
      text('Item One', {
        place: 'north_gate', thing: 'f_carved',
        text: 'There it lies in the grass between them, in four pieces. It was to go on top. The two clans had put up the stones together, that first summer, and then somebody said, "Left a bit." It is on the first page of the book of the feud.\n\nNobody has ever looked at the underside. You lie down on your stomach. There is something carved there, quite small, where one would only have seen it in walking through.',
        choices: [
          may('Read it', '"MIND YOUR HEADS," it says, "AND BE NICE TO EACH OTHER." And two names, one of each. You leave the moss as it was. But you read it twice, so that there is somebody who knows.', [aura('blessed_long'), reveal(3, 1200)]),
          may('Push it a bit to the left', 'It does not stir. But it is a good two hundred years since anybody tried, and that has been noticed.', [foes(['highmarch:scree_wolf', 'highmarch:scree_wolf', 'highmarch:scree_wolf'], [coins(1.1), gear('uncommon')], 'They have been living underneath. It is dry there. With the bones is the mason\'s money, which nobody had liked to pay him before it was up.')], { note: 'It is hollow underneath' }),
          may('Walk through', 'There is nothing over you but sky. You duck all the same. You have gone ten steps before you notice that you are smiling at a perfect stranger, who happens to be coming the other way, and he at you.', [coins(0.4), aura('swiftness')]),
        ],
        after: 'It lies an inch further to the left. Beside it somebody has scratched "Thank you."',
      }),
      text('Number Fifty-Nine', {
        place: 'eyries', thing: 'f_nest',
        text: 'It is a whole slope of them, side by side, out of the wind. There is a helmet in every one, lined with down, and in every helmet lie two eggs. One has to admit that it is a good helmet. They have been very sensible about it.\n\nIn this one there is no helmet. There is a hat, a lady\'s, for Sundays, with cherries. It is much too small. She is sitting on it all the same, with a good deal of her on either side, and holding up her chin.',
        choices: [
          may('Tell her that it suits her', 'She turns her head a little to the left, so that one sees the cherries. Then she gets up for a moment, and lets you look. There are three.', [aura('blessed_long'), coins(0.4)]),
          may('Offer her yours', 'It is a question of pride. She does not settle that by herself.', [foes(['highmarch:fledgling', 'highmarch:fledgling'], [coins(1.1), gear('uncommon')], 'She has not taken it. But one of the small ones has, and is looking out from under the rim, like a recruit.')], { note: 'The neighbours are looking' }),
          may('See whose hat it is', 'There is a name in the lining. She had come up to ask after her husband when the pit fell in, and had put on something decent for it. You lay it back as it was. It has a better place than most hats.', [reveal(3, 1000), aura('rested')]),
        ],
        after: 'There are three of them, bald, and very pleased. One has got a cherry.',
      }),
      text('Remarks', {
        place: 'proud_pass', thing: 'f_page',
        text: 'There are six boards before one even gets there. EYES DOWN. NOT LIKE THAT EITHER. On both sides sits one of them, in stone, and you can feel on the back of your neck how large they are.\n\nOn a desk lies a book for remarks. "Very imposing." "I did not look." "I only looked at the feet. They are good feet." The last has been begun, and then the pen went straight across the page and over the edge.',
        choices: [
          may('Write something nice', '"Thank you for having me," you write. You cannot think of anything else. Something grinds over your head, and a little dust comes down. When you do look up, very quickly, the one on the left has gone rather pink.', [aura('blessed_long'), coins(0.4)]),
          may('Look up', 'Straight into the face. It is an honest sort of face.', [foes(['highmarch:pass_giant'], [coins(1.2), gear('uncommon')], 'He is sitting there rubbing his shin. "It is only," he says, "that one never knows what people are thinking." You tell him. He says that he had thought it would be worse.')], { note: 'You have been asked not to' }),
          may('Take down one of the boards', 'NOT LIKE THAT EITHER. You put it under the short leg of the desk. The wind blows through the gap. It is only one board, but the whole pass looks as though it had undone a button.', [coins(0.5), aura('barkskin')]),
        ],
        after: 'There is something under yours now, in letters as high as a hand. "COME AGAIN."',
      }),
      text('The Sheep', {
        place: 'cold_grazing', thing: 'f_carved',
        text: 'The hedges have been cut with a rule. They have corners. Behind them stand six sheep in a row, made of box and hay, with a stone before each.\n\n"The sheep," says the first stone. It is a sheep. "The sheep, as I saw it." That one is a bit larger. "The sheep, as it truly was." And so on. The last has horns like a cart, and teeth, and is standing on a heap of other sheep. "The sheep. I was there. KING UGMUND."',
        choices: [
          may('Scratch out the last line', 'You go at it with a nail. You have done "I was th" when somebody coughs behind the hedge, a long way up, and very low. "Thank you," it says. "We did not like to."', [aura('blessed_long'), coins(0.4)]),
          may('Say that it was even larger', 'There is a silence. Then the hedge comes towards you.', [foes(['highmarch:march_ogre'], [coins(1.2), gear('uncommon')], '"How much larger?" he asks, when he has got his breath back. You show him with your arms. He writes it down. You could bite off your tongue.')], { note: 'Somebody is behind the hedge' }),
          may('Clip it back', 'There are shears, as long as a cart. You do the horns, and then the teeth, and then a good bit all round. In the end it is a sheep. It looks as if it had put down something heavy.', [aura('rested'), aura('barkskin')]),
        ],
        after: 'Somebody has cleaned the first stone. "The sheep," it says, and below that, quite new: "It was."',
      }),
      text('This Morning', {
        place: 'ogre_ground', thing: 'f_carved',
        text: 'It is all on there, everything that has ever happened here, in the order in which it happened. There is a battle, as large as a hand. There is a lost shoe, as large as a battle. Somebody sneezes. You go along it for a quarter of a mile, and it gets later.\n\nThere is still dust on the last panel. A person is coming along by a wall. The person stops, and scratches one ear. You take your hand down.',
        choices: [
          may('Do something worth carving', 'You think about it for some time. Then you pick up a chisel that somebody has dropped, and lay it where he can reach it. The next day it is there, very small. A person picks up a chisel. It is a good likeness.', [aura('blessed_long'), coins(0.4)]),
          may('See what comes after it', 'After the last panel the stone is smooth. But round the corner it is not. There somebody has gone on, and he has got further than today.', [foes(['highmarch:ogre_mason'], [coins(1.2), gear('uncommon')], 'You are on it, as you are standing here now, out of breath, with a hand on the wall. Only that on the wall you have one button less. You look down. Then you hear it fall.')], { note: 'Somebody is hammering there' }),
          may('Look further back', 'You find your grandmother. She came by here once, in the spring of some year, with a basket. She did not do anything. She stood and looked at the view. It is all there, even the basket. You had never known that she had been anywhere.', [reveal(3, 1200), aura('rested')]),
        ],
        after: 'A person comes, it says. The person scratches the other ear.',
      }),
    ],
    wagon: [text('Wagon of Lowland Songbooks', { says: 'The Host had heard that people up here will do anything for a song, and sent four hundred, printed, in praise of the Host. Every page has been used. It must have been a cold night. The box they came in has a second bottom.' })],
    courier: [text('Courier, Sung At', { says: 'He asked the way of a Varrick and then of a Tolm. It took him nine days, and he has heard all of it, twice, in two versions. There is not a mark on him. In his bag is an order to find out what the song is about.', gives: [coins(0.5), reveal(3, 1200)] })],
    hollow: [text('Sheep Bield', { says: 'Four dry walls in a cross, so that there is always one corner out of the wind. In the fourth corner, under the sheep, there is a stone, and under the stone somebody has hidden what the Tolm did not get. Or the Varrick.', gives: [coins(0.35), gear('uncommon')] })],
    perch: [text('Pit Boy\'s Dare', { says: 'One climbs up here to prove something, and then there is nobody up here to prove it to. So they have started a box. Everybody puts in the best thing they have, and takes nothing, and signs. You take something, and you sign.', gives: [gear('uncommon'), coins(0.3)] })],
    view: [
      text('Piper\'s Stone', { says: 'He would play here in the evenings, and both halls would open a window, and each of them would think it was for them. You can see both windows. They are open.' }),
      text('The Whole of It', { says: 'Grass, stone, wind, and a road that goes up as if it had been told to. Two smokes to the north are having an argument.' }),
    ],
    shrine: [
      text('Saint of the Second Helping', { says: 'She is stout, and she has a ladle. One tells her how it went. She does not say that it could have been worse. She only looks as if there were more in the pot.' }),
      text('The Winter Lamp', { says: 'It stands where the path does. When the snow comes, this will be the only thing one can see. Someone has knitted it a cover, against the frost.' }),
    ],
    notice: [text('An Offer to Both Clans', {
      text: '"The Host proposes to settle the dispute between the Varrick and the Tolm by taking the Long Valley off both of them." It is the only paper in the Highmarch that both clans have ever signed. They have signed it with an axe.',
      choices: [
        may('Leave it up, it does them good', 'You straighten it. Behind it, wedged into the crack, is what each of them had put there for the other to find: two purses. They are exactly as heavy as each other. Each of them will be furious.', [coins(0.5)]),
        may('Sit down, and see who comes to read it', 'It is four men with a white hand on their sleeve, and a new one, on thicker paper.', [foes(['@man', '@man', '@man'], [coins(0.6), gear('uncommon')], 'From the ridge on the left there is applause. After a moment, from the ridge on the right as well, but louder.')]),
      ],
    })],
    hermit: [
      text('He Knows How It Really Went', {
        text: '"I was the priest," he says. "At the wedding. I have been up here for thirty years, because every time I go down somebody buys me a drink and says, \'Go on, then.\'" He looks at your hands. You have not got a drink with you.',
        who: { name: 'Father Osk', title: 'He Was There', look: 'folk_monk' },
        choices: [may('Do not ask', 'You talk about the weather. He gets quite tearful about it. "The weather," he says. "How lovely." When you go, he gives you something he was once paid to keep his mouth shut.', [gear('uncommon')]), may('Ask him the way instead', '"To where?" he says, delighted. "Ask me the way to anywhere."', [reveal(5, 1300)])],
      }),
      text('The Goat\'s Lawyer', {
        text: '"She has been stolen nineteen times," she says, "by both sides, and in all that time nobody has asked her. I am taking it to court." There is a large goat next to her, reading over her shoulder, or at any rate eating something with writing on it.',
        who: { name: 'Ragna Quill', title: 'She Acts for the Goat', look: 'folk_magister' },
        choices: [may('Sign as a witness', 'You have not seen anything. That, she says, will make you the best one she has. The goat gives you a look, and she gives you a fee, which is not how it usually goes.', [coins(0.5)]), may('Give the goat a handful of herbs', '"She accepts," says her lawyer. The goat gets up, goes behind the rock, and comes back with something she has evidently been keeping as evidence.', [gear('uncommon')], { costs: { goods: { 'highmarch:f_arnica': 4 } }, note: 'Four Hill Arnica' })],
      }),
    ],
    deserter: [text('Went for a Smoke', {
      text: '"I went out for a smoke," he says, "and there was this view." He makes a movement with his pipe. "I thought, I will go back in when it stops." That was in the spring. He has a small tent and a very large map case.',
      who: { name: 'Surveyor Finch', title: 'Waiting for It to Stop', look: 'folk_corporal' },
      choices: [may('Buy the officer\'s things', '"He had two of everything," he says. "In case he met himself."', [gear('uncommon')], { costs: { coins: 0.7 } }), may('Look at the maps', 'They are very beautiful. There is not one fort on any of them. "I must have forgotten," he says. But he can show you all the places where the light is good.', [reveal(6, 1500)])],
    })],
    quarrel: [text('Point Four Hundred and Twelve', {
      text: 'It is about the score. A Varrick has taken a Tolm\'s goat, but while he was doing it the Tolm fell over, laughing. "One point to us," says the Varrick. "It does not count if I am laughing," says the Tolm. They have been here since Tuesday.',
      who: { name: 'Isa Varrick', title: 'One Point Up', look: 'folk_huntress' },
      choices: [
        may('It counts', '"HA," says the Varrick, and it comes back from four different hills. The Tolm pays you, and says that he would do it again, it was worth it, you should have seen her face.', [coins(0.45)]),
        may('It does not count', '"Again, then," says the Varrick at once. She gives the goat back, and goes off thirty yards, and turns round. You are paid to count to a hundred.', [coins(0.45)]),
        may('Two points to the goat', 'There is a long silence. Then they both begin to laugh, and it takes them some time, and when they have finished he has given her the goat and she has given it back. "Do not tell anybody," they say.', [coins(0.4), aura('rested')]),
      ],
      after: 'The chalk on the stone says: Varrick 206, Tolm 206, Goat 2.',
    })],
    riddle: [text('The Stone Bard', {
      text: 'It was a menhir until somebody sang to it for a hundred years. Now it will not stop, but it is well brought up, and it lets one join in:\n\n"I am broken if you say my name. The clans have never met me. The snow brings me, and a baby takes me away."',
      choices: [
        may('Silence', 'The stone does not answer, and it is beautiful. Something slides out from under it, very gently, so as not to spoil it.', [coins(0.7), gear('uncommon')]),
        may('Peace', '"That too," says the stone. "But that would not have scanned."', [coins(0.2)]),
        may('Sleep', '"With a baby in the house," says the stone, "yes. But no."', [coins(0.15)]),
      ],
      after: 'It hums. If you listen for long enough it is verse forty-one.',
    })],
    grave: [
      text('The Man Who Let Go', { text: '"HE HELD THE ROPE AS LONG AS HE COULD." Someone else has cut underneath, much later, and very deep: "IT WAS LONG ENOUGH."', kin: { who: 'highmarch:kit', word: 'You read the second line? That was me.\n\nThey let me down for eggs, and the bird came, and he held on, with his hands like that, till I was over the ledge. Then he let go of his end. It was the wrong end to let go of. I fell four feet. I have told everybody that I flew.\n\nHere. He was wearing it. I never knew what to do with it, and it is too warm to be kept in a drawer.' } }),
      text('Verse Seventy-Three', { text: '"SHE IS IN THE SONG. She would have liked that. She would have said that they got the nose wrong."', kin: { who: 'highmarch:hedda', word: 'Verse seventy-three! "With a nose like a prow and an arm like a plough." That was my mother. She heard it once, at this table, and got up, and I thought, now somebody dies.\n\nAnd she sang the second half. She had a voice like a door.\n\nHere, drink this. And take that with you, it was hers. If anybody asks, the nose was perfectly ordinary.' } }),
    ],
    idol: [text('The Cairn of Luck', {
      text: 'Every man who goes over the pass puts on a stone, and every man who comes back takes one off. It is a good deal taller than a house by now. At the bottom there is a bowl, for those who had no stone.',
      choices: [
        may('Put something in', 'The whole heap gives a kind of a sigh, and settles. You feel as if you had already come back.', [aura('might')], { costs: { coins: 0.2 }, again: 60 }),
        may('Take a stone off the top', 'It is not yours. You find that out at once.', [luck([1, 'The next one down moves as well, and the next. You get out from under it, mostly.', { t: 'hurt', share: 0.4 }, coins(0.4)], [1, 'Underneath it is what somebody had with him who did not have time for a stone. You put yours back on.', gear('uncommon')])], { note: 'You did not go over any pass' }),
      ],
    })],
    beast: [text('The Tenth Cow', { foe: 'highmarch:f_tenth_cow', says: 'Everybody in the Highmarch says that there are nine, and they look at their boots when they say it. In the place where she stood is all that has been left on nineteen battlefields by people who saw her coming.', gives: [gear('rare'), coins(0.5)] }), text('Old Draught', { foe: 'highmarch:f_old_draught', says: 'It goes out like a candle, and for the first time since your grandfather\'s day it is quite still up here. In the grass lies what it had blown off people, sorted by weight.', gives: [gear('rare'), coins(0.5)] })],
    captive: [text('A Bard in a Cage', { who: { name: 'Bard', title: 'In a Cage', look: 'folk_peddler' }, says: '"They asked me to sing something about them," he says. "So I did." He sings it for you. It has eleven verses, and he had got as far as the third before they put him in here. You give him the key to keep. He gives you what the last people paid him to stop.', gives: [coins(0.7), reveal(2, 1000)] })],
  },
});
