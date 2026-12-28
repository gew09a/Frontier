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
    // One for the middle of every place. New ones at the end: the number is part of the id.
    heart: [
      text('The Lost Side', {
        place: 'drift', thing: 'crates',
        text: 'Doors with doors. Chairs with chairs. By noon it will all have gone up to the village, and somebody will be sitting on it.\n\nOne row has a rope round it and a card: "NOT SORTED." In it are a left boot, a birdcage with the door tied open, a school slate, and half a bed. Nobody has wanted to say what these belong with.',
        choices: [
          may('Sort them', 'You put the boot with the bed, and the slate with the birdcage, and it is as if you had said something out loud. The woman with the list comes over, looks, and writes it down. "That\'s the Pells, then," she says. "All four. Thank you. I didn\'t like to."', [coins(0.6), aura('blessed_long')]),
          may('Take the birdcage', 'There is a note in the bottom, under the seed: "He bites. He is called Admiral. Please." You leave the door as it was. Behind the crates somebody clears his throat. He had been going to have that.', [foes(['sallowfen:hurrier', 'sallowfen:grappler'], [coins(1), gear('uncommon')], 'They had a whole sack of things that nobody had wanted to sort. You carry it back to the row with the rope.')], { note: 'Somebody has had his eye on it' }),
          may('Leave something of your own', 'You find that you have a button to spare. You put it down in the row. It is entered as "button, one, present." Whoever comes to rest here is written down. It is more than can be said of most places.', [aura('rested'), reveal(3, 900)]),
        ],
        after: 'The row with the rope round it is empty today. The card has been turned over.',
      }),
      text('The Bull\'s Bed', {
        place: 'longreed', thing: 'f_nest',
        text: 'Somebody has laid the reed down in rings, from the inside, walking backwards. In the middle is a bed as big as a cartwheel, pressed quite flat, and round the edge, neatly, point outwards: eleven spoons, a church key and a glass eye.\n\nFrom somewhere very near comes a sound like a man blowing across a jug. It is not a large bird. It is just very sure of itself.',
        choices: [
          may('Answer him', 'You find an empty bottle, and you blow. There is a silence. Then he does it again, slightly lower. You go on like that for some time. When you leave, there is a twelfth spoon, and it has been put on your side.', [gear('uncommon'), aura('rested')]),
          may('Take the church key', 'It fits the poor box in Reedwick, as it turns out, and there is a good deal in there that has been waiting. But first he stands up. He does not come by himself.', [foes(['sallowfen:bittern', 'sallowfen:bittern'], [coins(1.1), gear('uncommon')], 'The one with the glass eye had it in his beak. You have put it back. It seemed to matter to him, which way it looked.')], { note: 'He is watching with the other one' }),
          may('Lie down in it', 'It is warm. Over you there is only reed, and in the reed a round piece of sky. Nobody in the world knows where you are. You had not known how much you had wanted that.', [aura('blessed_long')]),
        ],
        after: 'Twelve spoons. The bed has been turned a little, to have the sun.',
      }),
      text('What They Are Looking At', {
        place: 'lantern_island', thing: 'f_basin',
        text: 'You go round to the front, where nobody goes. It is a lamp. It is quite an ordinary one, off a barge, and it has gone out.\n\nThey do not seem to have noticed. Four rows of them are looking at it with their mouths a little open. In the bowl under it are the things they have given: a snail shell, a fish\'s ear bone, somebody\'s wedding ring.',
        choices: [
          may('Light it', 'It takes three matches. Behind you there is a sound like a wet cloth being wrung out, and it is all of them breathing in. Nobody looks at you. One at the back moves up, and pats the log.', [aura('blessed_long'), coins(0.3)]),
          may('Turn round, and be looked at', 'They look at you instead. It goes on for much too long. Then the one with the dish says something, and it is not "hush."', [foes(['sallowfen:pew_bogling', 'sallowfen:bogling_deacon'], [coins(1), gear('uncommon')], 'The others have not moved. They think that it was part of it. One of them is trying to do the last bit again, with a stick.')], { note: 'You are standing in the light' }),
          may('Take the ring back to somebody', 'There is a name in it, and there is a woman of that name in Reedwick who mends nets. She turns it round a few times. "I threw that in," she says. "On purpose." Then she puts it on, and gives you supper.', [coins(0.6), goods('stew', 2)]),
        ],
        after: 'It is lit. There are five rows now.',
      }),
      text('The Fourth Step', {
        place: 'cuttings', thing: 'f_carved',
        text: 'Seven steps down, each a hundred years, Dorcas says. On the fourth the cutter stopped, because there was a hand.\n\nHe is lying on his side with his knees drawn up. He has a day\'s beard. Round his neck is a cord with a very good knot, and somebody has tucked a hazel twig into his fist. Beside him in the wall is a second place, cut out ready, and there is nobody in it.',
        choices: [
          may('Close the turf over him', 'You wet it first. You lay it brown side up, because somebody once told you to. It goes down with a sigh, like a lid that fits, and all the rest of the day your own knees do not hurt.', [aura('barkskin'), coins(0.4)]),
          may('Look what is in the second place', 'It is only peat. It has been pressed quite smooth, from the inside. Then you see that one of the steps has an arm.', [foes(['sallowfen:peat_man', 'sallowfen:peat_man'], [coins(1.1), gear('uncommon')], 'The second one lay down by himself when it was over, in the place that was cut for him. He pulled the turf up to his chin.')], { note: 'It is about your size' }),
          may('Ask him about the twig', 'You feel a fool, in a hole, talking to a man who is six hundred. All the same you leave with the idea that it was for finding the way, and it is in your own hand, and it is pulling slightly to the left.', [reveal(5, 1200)]),
        ],
        after: 'Somebody has put a cap on the fourth step. It is Dorcas\'s good one.',
      }),
      text('The Chair on the Wrong Side', {
        place: 'folly', thing: 'f_page',
        text: 'The lamp room has one window. It does not look out to sea. It looks inland, over the reeds, to a low green rise with some willows on it, where nobody goes.\n\nWhere the light would have fallen, down here on the grass, stands one bench. The seat is worn through on the left. The first Reeve lit the lamp every night for thirty years, came down the stairs, and sat here until it was light.',
        choices: [
          may('Sit down on the right', 'You sit where nobody ever did. It gets dark. On the rise with the willows, quite small, somebody lifts a lamp, holds it up for as long as it takes to say one thing, and puts it down. Then you go to bed.', [aura('blessed_long'), reveal(3, 1200)]),
          may('Light the big lamp', 'It takes most of a can. The beam goes out over the fen like an arm. It is a long time since anybody has called them, and they were not far away.', [foes(['sallowfen:marsh_light', 'sallowfen:marsh_light'], [coins(1.1), gear('rare', 'offhand')], 'They went for the lamp, not for you. In the ash of the wick is what he had burned instead of oil, at the end: letters, all of them beginning "Dear Sabeth."')], { note: 'It can be seen for miles' }),
          may('Mend the seat', 'A plank off a boat, and six nails that you straighten on a stone. It does not match. You make the right side as deep as the left.', [coins(0.5), aura('barkskin')]),
        ],
        after: 'There are two worn places now. Yours is the shallow one.',
      }),
      text('Supper for a Voice', {
        place: 'bellwater', thing: 'candle_boats',
        text: 'Four tables, and on each of them covered dishes, still steaming. There is eel. There is eel in jelly. There is something under a cloth which has been put a little way from the others.\n\nIn the pool in the middle the water goes down, and then it comes up again, slowly, as if it were being breathed. Then it says "bong", and all the lids jump.',
        choices: [
          may('Take the dishes away', 'You carry four of them into the reeds, and tip them out. The water comes up, looks for its supper, and goes down again. It says "bong", but as one says "oh." You would swear that the next one is lighter by a pound.', [coins(0.5), aura('blessed_long')]),
          may('Eat something', 'It is the best eel in jelly you have ever had. You have finished the second dish when you notice that it has gone very quiet, and that the bearers have come back for the empties.', [heal, foes(['sallowfen:pew_bogling', 'sallowfen:pew_bogling', 'sallowfen:bogling_deacon'], [coins(1), gear('uncommon')], 'One of them had a spoon in his belt, with a dent in it from the lids. You sit down again. There was some left.')], { note: 'It smells wonderful' }),
          may('Look under the last cloth', 'It is medicine. There is a bottle, a spoon and a note in wet, careful letters: "FOR THE STOMAK. IT DO NOT WANT IT." So one of them has understood. You pour it in, all of it, and hold your breath.', [gear('uncommon'), reveal(2, 900)]),
        ],
        after: 'Three tables. One of the cloths has been folded.',
      }),
      text('The Rope', {
        place: 'hurry_bend', thing: 'f_winch',
        text: 'It goes from one bank to the other, a hand\'s breadth under the water, as thick as your leg. On this side is the winch. One turn, and it comes up as high as a ferryman\'s chest.\n\nSomebody has carved into the handle, in a good round hand: "WE NEVER SUNK NOBODY. WE HELPED." Under it is a tally, and it is longer than the handle, and goes on along the frame.',
        choices: [
          may('Cut it', 'You need the big knife, and a good while. When it goes, it goes like a whip, and takes both cranes along. For a moment nobody on the bend says anything at all. Then they do.', [foes(['sallowfen:hurrier', 'sallowfen:hurrier', 'sallowfen:grappler'], [coins(1.3), gear('rare', 'waist')], 'A barge comes round the bend with her lamp lit, and goes by. Nobody on board has any idea. The old man at the tiller waves.')], { note: 'They are having their dinner' }),
          may('Let it down to the bottom', 'It takes ninety turns. You take the handle off, and throw it as far as you can. It will be a week before anybody looks why nothing has come to rest.', [coins(0.6), reveal(3, 900)]),
          may('Read the tally', 'It has names, if you know how to look: a ferry has an F, a barge a B, and a family a little row of strokes that get shorter. You read the whole of it. In Reedwick you write it down for the Clerk, and he goes and stands by the window.', [aura('rested'), coins(0.4)]),
        ],
        after: 'The river goes by as if it had never been stopped by anybody.',
      }),
      text('Four Shillings', {
        place: 'give', thing: 'f_notice',
        text: 'The board has all the odds on it. "TO THE FIRST POST: evens. TO THE HAT: nine to one. TO THE THIRD AND BACK: ha ha."\n\nThere are thirty-one names, and thirty have a line through. The thirty-first is "Wrong Harriet, 1st husband", and it has a question mark. The pot is a jar with four shillings in it. It has been four shillings for eleven years.',
        choices: [
          may('Put money on yourself', 'They let you. They even hold your coat. You go out to the hat and back with your knees up, never standing still, and when you turn round your footprints have already gone. The man with the jar empties it on to the bench, with a face as if it were a tooth.', [coins(1), aura('swiftness')], { costs: { coins: 0.1 } }),
          may('Fetch the hat', 'It is quite a good hat. There is somebody under it. He is very much obliged, he has been there since Michaelmas, and he would like to come up. So would the crabs.', [foes(['sallowfen:cockle_crab', 'sallowfen:cockle_crab'], [coins(0.9), gear('uncommon', 'head')], 'His name is Wadlow. He has a cockle in every pocket. He says that one gets used to it, and that it was very quiet, and may he keep the hat.')], { note: 'It is nodding slightly' }),
          may('Put a line through the question mark', '"You don\'t want to do that," says a voice from the back. "She does that herself. Every year. She has not made up her mind." You give the chalk back. Somebody buys you a cup of something.', [aura('rested'), goods('stew', 2)]),
        ],
        after: 'Your name is on the board. It has no line through it, and people keep coming to look.',
      }),
      text('The One Without a Face', {
        place: 'posts', thing: 'f_carved',
        text: 'They are wound up like a shell. You go in at the end that was carved last week, and with every round they get older. The noses go. Then the mouths. In the middle there is only a stone, and it never had any of it.\n\nWhoever has walked in says the names from the outside to the inside, and is then supposed to say his own. There is a place to put your hand.',
        choices: [
          may('Say your own name', 'It is a small sound. All round you fifty-eight people who look rather alike seem to have been introduced to you. You walk out by the same way, and none of them lets a branch hit you in the face, and there is not one tree here.', [aura('blessed_long')]),
          may('Say somebody else\'s', 'You say one that you have not said aloud for a while. The stone gets warm, and stays warm for as long as you leave your hand there. That is all. You are quite a long time.', [aura('rested'), coins(0.5)]),
          may('Say "Against"', 'You do not know why. It was in the air. Seven posts out of the fifty-eight turn round to look at you, and two of them get up.', [foes(['sallowfen:peat_man', 'sallowfen:marsh_light'], [coins(1.1), gear('uncommon', 'neck')], 'They had wanted to know who it was. When they go back, they stand a little differently. Ansel sees it on Monday, and says nothing, and brings them each a new coat of oil.')], { note: 'It has not been said here for ninety years' }),
        ],
        after: 'The stone is still a little warm.',
      }),
      text('The Salt Nave', {
        place: 'standing_wood', thing: 'f_basin',
        text: 'They died standing up. There are two rows of them, as straight as if somebody had planted them so, and there is no wind in here, though the tops are moving.\n\nThe people from the Stilts come once a year and bring back a splinter of whatever they have cut. There is a bowl for it at the end. A card says: "We are sorry about the ladders."',
        choices: [
          may('Put in a splinter', 'You find one in your sleeve. You have no idea where it is from. When it touches the others, all the dead trees creak at once, from the door to the end, like people sitting down.', [aura('barkskin'), aura('rested')]),
          may('Break off something to burn', 'It is dry as bone, and white with salt, and it would burn blue. It comes away quite easily. It is the root next to it that minds.', [foes(['sallowfen:oak_root'], [coins(1.2), gear('rare', 'legs')], 'It lies down where it had been standing for a hundred years, and before it is quite still, it has put out one leaf. You put the branch back in the bowl.')], { note: 'It would keep you warm for a week' }),
          may('Take your hat off', 'You have no hat. You notice that you have put your hand up all the same. On the way out there are eleven rows, and on the way in there were ten.', [coins(0.4), reveal(3, 1000)]),
        ],
        after: 'There is a leaf in the bowl. It is green. Nobody has touched it.',
      }),
      text('One Afternoon', {
        place: 'oak', thing: 'f_carved',
        text: 'It came down whole, stood itself across the river, and for one afternoon there was no river. They walked over in their socks. You can still see the line, all along the bark, where people cut something in with whatever they had on them:\n\n"DRY." "ME TOO." "My father says this is not possible." "Annie + ". There it stops. That was at five past four.',
        choices: [
          may('Finish it', 'You think about it for some time, and then you cut a W, because it was a Wednesday. There was an Annie at the Stilts, it turns out, and she did marry a Walter, and could never say afterwards why she had looked at him twice.', [aura('blessed_long'), coins(0.4)]),
          may('Cut out a piece of the heart', 'It is as red as beef inside. It has not finished being a tree. Something behind it, among the doors and barrels, had been lying so still that you had taken it for a log as well.', [foes(['sallowfen:driftjaw', 'sallowfen:driftjaw'], [coins(1.1), gear('uncommon')], 'One of them had a sock in its teeth, striped, with a darn. You hang it on the rack with the others.')], { note: 'Something is lying very still' }),
          may('Walk across in your socks', 'There is water on both sides now, but nobody has told the oak. It holds quite still for you. On the other bank you sit down and put on your boots again, and they feel like somebody else\'s.', [aura('swiftness'), reveal(3, 1200)]),
        ],
        after: 'Next to the W somebody has cut, very small: "How did you know?"',
      }),
      text('Number Nine, Harbour View', {
        place: 'stringtown', thing: 'f_notice',
        text: 'It is a street. It has a name, on a post. The houses are all string, at the height of your knee, with a gap for the door, and in one of them somebody has already moved in: there is a table, two benches, and a front door, standing by itself, locked.\n\nThe plan is nailed up here. "Lots 1 to 40. Dry floors throughout. A View of the Harbour from Every Bedroom." Where the harbour is drawn, there is at present a crab.',
        choices: [
          may('Move the string by one yard', 'Every line, one yard to the west. It takes you till noon. They will not find it out for a week, and then they will have to begin again from the church, and there is no church.', [coins(0.6), aura('swiftness')]),
          may('Knock at the front door', '"One moment," says somebody. It opens. He has a napkin round his neck. He looks at you, and then at the wall you have just stepped over, and you can see that he minds.', [foes(['sallowfen:leveller', 'sallowfen:sapper'], [coins(1.1), gear('uncommon')], 'There were two plates. The potatoes are still hot. He had hung up a picture, on nothing at all, with a great deal of string.')], { note: 'There is a mat' }),
          may('Buy a plot', 'You are given a receipt, and a peg with your name on it. It is the only plot with a tree. When all this is over, and it will be, it is going to be yours, and there will be nobody left to tell them otherwise.', [gear('rare', 'ring')], { costs: { coins: 0.5 } }),
        ],
        after: 'Number nine has got curtains. They are string.',
      }),
      text('The Lamp on the Stairs', {
        place: 'old_reedwick', thing: 'candle_cluster',
        text: 'They left it a room at a time. First the kitchen, and one cooked upstairs. Then the stairs, and one moored at the window. You can see it on the spire: forks scratched in where somebody had tied up, one above the other, and the last one is under the bell.\n\nOn the top step of the Reeve\'s own staircase, which goes up to nothing, stands a candle, and it has been lit this evening.',
        choices: [
          may('Leave it burning', 'You put your hand round it until the draught has gone by. Below you, a long way down, somebody comes up one step. And one more. He has been looking for the light for ninety years, and tonight he has got as far as the landing.', [aura('blessed_long'), coins(0.4)]),
          may('Take it, to see by', 'You only want to look into the cellar. There are a good many people down there who had been doing quite well with the little light there was, and now it is going away.', [foes(['sallowfen:settled', 'sallowfen:late_passenger'], [coins(1.2), gear('uncommon')], 'You put it back. It takes you three matches, and your hand is not quite steady. On the step lies a purse, wet, with the strings done up in a bow.')], { note: 'They are used to it being there' }),
          may('Scratch in a fork of your own', 'You cut it where the water comes to on you when you stand on the ground. It is a good way under all the others. That is not a thing one had hoped to know.', [reveal(4, 1200), aura('rested')]),
        ],
        after: 'It is burning. There is a second one next to it, much shorter, that has just gone out.',
      }),
      text('The Shelf With Your Name', {
        place: 'keeping', thing: 'f_basin',
        text: 'It has all been dusted. "Chair. He had just stood up." "Chair. Hers." "Clock, right twice." "Clock, stubborn." You go along the shelves with your hands behind your back, as one does.\n\nNext to the font is an empty place, a hand\'s breadth wide, and the label is already there. It says what you look like. It is very accurate. Under it: "Not yet. No hurry."',
        choices: [
          may('Put something there', 'You leave a glove. When you look back from the end of the row, somebody very old is turning it over, and smelling it, and putting it down again the other way round, so that the fingers have more room.', [aura('blessed_long')]),
          may('Take the label off', 'You put it in your own pocket. It is the first time in ninety years that anybody has taken anything from here without asking, and they are all very quiet about it, and there are three of them, and they have been told not to run.', [foes(['sallowfen:fen_hag', 'sallowfen:hurdle_man'], [coins(1.2), gear('uncommon')], 'You still have the label. On the back is written: "Will say that he was only looking." You had been about to.')], { note: 'It is about you, after all' }),
          may('Ask for the chair', '"Whose?" says the shelf, or somebody behind it. You say that you do not know, but that somebody at the Waiting has one too many. There is some whispering. It is carried out for you as far as the willows, by nobody you can see, and it has been oiled.', [coins(0.7), goods('stew', 2)]),
        ],
        after: 'The label says: "Has been. Wiped feet."',
      }),
      text('To the Mill', {
        place: 'millpool', thing: 'f_trapdoor',
        text: 'The hatch goes down to where the sacks go. You can feel the stones through it, in your teeth.\n\nEverything here has a ticket, with a date a year and a day ago: a sack of combs, a sack of spectacles, a sack that is only marked "misc." On the last ticket somebody has crossed out the day, and written in one further on. And crossed that out as well. And again, all down the ticket and on to the string.',
        choices: [
          may('Write in another day', 'You make it next year. You make it the year after that. You are still writing when you notice that there is an old woman next to you, holding the string, so that it does not swing.', [aura('blessed_long'), coins(0.3)]),
          may('Open the sack', 'Spoons. Small ones. Each has a name on it. You have counted up to forty when the hoist comes down, and nobody has touched the rope. White hands take hold of the other end of the sack.', [foes(['sallowfen:grist_man'], [coins(1.2), gear('rare', 'hands')], 'He was only doing his work. You sit on the hatch for a while with the sack on your knees. In the end you carry it over to the Waiting, and there is one each, and nobody says anything.')], { note: 'It is not heavy' }),
          may('Put your weight on the brake', 'It is a lever as long as a boat, and it has not been moved since it was made. It gives by one inch. Under your feet for the length of one breath it is perfectly quiet. In the fen the birds stop too, and look round.', [aura('barkskin'), reveal(4, 1200)]),
        ],
        after: 'The ticket has a new day on it, and it is not in your hand.',
      }),
      text('Forty-Five Stones', {
        place: 'the_bar', thing: 'f_bottle',
        text: 'There is a river, and here it ends, and there is a beach, and there is nothing on it. No plank. No cork. Somebody has put down a stone every other year, to have something to count.\n\nBy the bench stand five bottles with letters in them, and a slate: "They come back. I throw them in in the evening, and in the morning they are standing here. In a row. They have been wiped. M. Orne."',
        choices: [
          may('Throw one as far as you can', 'It goes a good long way, and turns over once, and floats. You watch it until it is too dark. In the morning it stands on the bench. There is a second letter in it. It says: "Not that way. Sorry."', [reveal(5, 1500), aura('rested')]),
          may('Walk out to where they stop', 'The water is up to your chest, and there it is like a wall. It is leaning on you. It has been leaning for ninety years, and somebody is leaning back. She lets you feel how much.', [foes(['sallowfen:late_passenger', 'sallowfen:settled'], [coins(1.2), gear('uncommon')], 'They had only wanted to go out with the tide. When you stand on the beach again there is one wet footprint next to yours, and it is smaller, and it has bare toes.')], { note: 'It is not as deep as it looks' }),
          may('Put down a stone', 'You look for a flat one, and put it at the end, where next year\'s would go. When you come back past the slate, it says "CHEATING". And under that, smaller: "Thank you. It was getting on my nerves as well."', [aura('blessed_long')]),
        ],
        after: '"Four," says the slate. "There were five. I have not said anything. I have not dared to look."',
      }),
      text('Thirteen Lights', {
        place: 'hundred_mouths', thing: 'f_ribbons',
        text: 'Nineteen hurdles, each as high as a house, and the whole river leans on them. You can hear them hold.\n\nBehind stands a row of lamps, one for each of those who went to help. There is a name on every one, and under the name what she had been good at. "Jonquil. Ham." "Ada. Could whistle." In the middle is a gap, and somebody has already swept it.',
        choices: [
          may('Sit down in the gap', 'You only wanted to see what one sees from there. One sees the hurdles, from behind: every knot, a hundred thousand of them. And a second pair of hands is put over yours, quite cold, and shows you how the next one goes.', [aura('barkskin'), aura('blessed_long')]),
          may('Pull out one withy', 'It is only the one. The water comes through as thick as a finger, and as straight as a rod, and it is singing. Then the hurdle turns round.', [foes(['sallowfen:hurdle_man', 'sallowfen:hurdle_man'], [coins(1.3), gear('rare', 'back')], 'It goes on running. It is not much. But below the last hurdle, on ninety years of dry stones, there is this evening a puddle, and in it is a very small fish.')], { note: 'Nobody would miss it' }),
          may('Fill the lamps', 'You go along with the can. At the ninth somebody has put down a sandwich on a clean cloth, with a bite out of it. You leave that. They burn better, afterwards, all but the one in the middle, which there is not.', [coins(0.5), aura('rested')]),
        ],
        after: 'Thirteen, if you count the place that has been swept. Nobody does, out loud.',
      }),
      text('The Way Down', {
        place: 'swallow', thing: 'f_winch',
        text: 'Everything that ever got this far lies in a ring, turned the way it went round: boats, carts, one front door, somebody\'s chairs. The nearer to the middle, the closer they lie.\n\nIn the middle is the hole. The water does not fall into it. It goes down like somebody walking down stairs who has done it often. There is a rope on the winch, a new one, and it goes down as well, and it is not slack.',
        choices: [
          may('Wind it up', 'It is heavy, and then it is not. At the end is a bucket, and in the bucket stands a lantern, burning, quite dry, and a note: "Further than we thought. Send bread."', [gear('uncommon'), reveal(4, 1500)]),
          may('Call down', 'You call "Hello." It is a while. Then it says "Hello" in your own voice, from much further away than that, and after it, a little nearer, something that you did not say.', [foes(['sallowfen:standing_water'], [coins(1.3), gear('rare', 'feet')], 'It runs off, all of it, into the hole, and the last of it holds on to the edge for a moment with something like fingers. "Sorry," it says, in your voice. "I thought you wanted something."')], { note: 'It has very good manners' }),
          may('Send down bread', 'You tie it well. You let it down until your arms hurt. It is taken off with great care, as one takes something out of a child\'s hands. Then the rope is pulled, twice.', [aura('blessed_long'), coins(0.4)], { costs: { goods: { bread: 1 } } }),
        ],
        after: 'The rope is not slack. Now and then it is pulled, twice.',
      }),
    ],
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
      text: 'There are a hundred stopped mouths in the fen, and this is the one that worked its hurdle loose. It says, wetly:\n\n"I have a bed and I never lie in it. I have a mouth and I never eat. I am never in the same place, and I have never left. Who am I?"',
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
      text('Kept, Not Claimed', { text: '"MAN, about fifty. Ferryman\'s hands, one thumb gone. Came on the first of the ice. Kept, nine winters. Not claimed." Somebody has put a pole next to him, so that he has something to hold on to.', kin: { who: 'sallowfen:josiah', word: 'Ferryman\'s hands. Did it say which thumb? No. No, they would not know to write that down.\n\nIt was the left. He taught me to pole. He went over to fetch a midwife, on the first of the ice, and I have rowed past there twice a day ever since. Take this. He would have charged you for it.' } }),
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
    captive: [text('A Clerk in a Cage', { who: { name: 'Under-Clerk', title: 'In a Cage', look: 'folk_magister' }, says: '"They wanted the book with the names of everybody who has been kept," he says. "I told them that I had eaten it. That was a lie. I had only eaten A to F." He is a truthful man, and it has been bothering him. He pays you out of petty cash, and you have to sign.', gives: [coins(0.6), reveal(2, 1000)] })],
    bones: [text('What the Mud Gave Back', { says: 'The Give takes two miles to get across, and now you know who did not. It is as big as a chapel. A heron has set up in the skull, and is receiving visitors.', gives: [coins(0.45)] })],
  },
});
