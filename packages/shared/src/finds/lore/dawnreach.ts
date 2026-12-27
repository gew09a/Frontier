import { across, aura, coins, foes, gear, goods, heal, lore, luck, may, reveal, text } from '../write.ts';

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
    heart: [
      text('Present', {
        place: 'muster_fields', thing: 'f_page',
        text: 'They stand in ranks, at arm\'s length, and every one of them has a name, on a tape, sewn on over the heart. Somebody takes great trouble with them. The straw is changed in the spring.\n\nIn the last rank there is a gap. Two wooden feet are standing in it, side by side. The tape hangs on the next man\'s button. Where the name should be it says "Present".',
        choices: [
          may('Stand in the gap', 'You only want to see what it is like. You look straight to the front. It becomes remarkably quiet in your head. After a while somebody goes along behind you and puts your collar straight, and when you turn round there is nobody there who could have done it.', [aura('rested'), aura('barkskin')]),
          may('Call the roll', 'There is a book on the desk. You read out the first name, as loud as you can, because one feels that one ought to. "HERE," it says.', [foes(['dawnreach:straw_recruit', 'dawnreach:straw_recruit'], [coins(1), gear('uncommon')], 'You read on to the end of the page, since they have waited for it so long. Nobody else answers. There is a column for remarks, and on every line of it stands the same word: "Punctual."')], { note: 'There is a book on the desk' }),
          may('Look for the one who has gone', 'There is a straw in the grass every yard or so. You follow them over the hill. He is sitting by the road with his hat on his knee, looking at the lights of Fairlode. You sit down beside him for a bit. Neither of you says anything.', [reveal(4, 1200), coins(0.4)]),
        ],
        after: 'There is no gap. The tape says "Present".',
      }),
      text('The Fifth Chimney', {
        place: 'burnt_farms', thing: 'f_basin',
        text: 'Five houses burnt down here in one night, one after the other, from left to right. Everything out of them stands on the grass in front, in its place: the table, the bench, the clock. They have even laid for supper.\n\nThere is smoke coming out of the fifth chimney. It is not that sort of smoke. It is onions.',
        choices: [
          may('Knock on the chimney', 'There is a pause. "We are burnt down," says somebody from below. You say that you can smell it. A hand comes up out of the hearth with a bowl in it, and then, after some thought, with a spoon.', [heal, goods('stew', 2)]),
          may('See if there is anything left', 'Two other people have had the same idea. They have brought receipts, already filled in.', [foes(['dawnreach:forager', 'dawnreach:forager_bow'], [coins(1), gear('uncommon')], 'Out of the hearth comes applause, from about six people, rather muffled. Then somebody pushes up a sack. "For the noise," he says. "We were running out of reasons."')], { note: 'You are not the only one' }),
          may('Wind up the clock', 'It has stood at ten to three since that night, so as to look right. You wind it. It strikes, and all along the row, under the ground, one hears people say: "Good heavens, is that the time?"', [aura('blessed_long'), coins(0.5)]),
        ],
        after: 'It is Friday. It smells of fish.',
      }),
      text('Private Nash, H.', {
        place: 'hop_gardens', thing: 'f_basin',
        text: 'There is a door in the hops, and behind it a room, and in the room a table, laid for breakfast. An egg, a spoon on the right, and a card with a name. Then there is another door. You have gone through several of them before you notice that all the eggs are still warm.\n\nHe lays for four thousand every morning. He gets as far as nine rooms.',
        choices: [
          may('Sit down and eat it', 'It is a very good egg. When you have finished you turn the shell over in its cup, as one does, so that it looks whole. You have the feeling that Private Nash would have done that too.', [heal, aura('rested')]),
          may('Clear the table', 'You have three plates on your arm when the orderlies come in. They have been told that nobody gets up from here until everybody has come.', [foes(['dawnreach:forager', 'dawnreach:forager'], [coins(1.1), gear('uncommon')], 'You do the washing up. It is not your washing up. Under the last plate lies an envelope: "For whoever does this."')], { note: 'You hear somebody counting spoons' }),
          may('Lay one more', 'There is one table that has nothing on it yet. You do it as you have seen it done: plate, egg, spoon on the right. You have no card, and so you write one. "COOK." You hope that he will see that it is for him.', [aura('blessed_long'), coins(0.4)]),
        ],
        after: 'There is a tenth room. Somebody has sat down in it, and eaten.',
      }),
      text('The Lowest Nail', {
        place: 'letter_elm', thing: 'f_page',
        text: 'It is white with them, as far up as a man can reach, and they stir when there is no wind. They have been put up with whatever there was, horseshoe nails, hat pins, a fork. Some have been here for three winters, and one can only still read the "Dear".\n\nThe lowest nail is at the height of your knee. It has gone in crooked. There are no words on that one. It is a house, with everybody in it, and one window has been left empty and has a cross on it, so that he will find it.',
        choices: [
          may('Hang it higher', 'You take the ladder, and put it where nothing else is hanging yet, as high as you can get, with its face to the road. If one knows what one is looking for, one sees it from the second milestone.', [aura('blessed_long'), reveal(3, 1000)]),
          may('Read one of the others', 'You should not have. Up there somebody thinks so too.', [foes(['dawnreach:letter_crow', 'dawnreach:letter_crow', 'dawnreach:letter_crow'], [coins(1.1)], 'They have dropped half a nest. You smooth them all out, and put them back, all but one. It was an envelope with money in it, and there was no name on it, on either side.')], { note: 'You are being watched' }),
          may('Draw an answer', 'You have a pencil. You draw a man, and put him at the cross, and give him a hat, since you cannot do hair. It takes four goes before he smiles. You hang him on the lowest nail.', [coins(0.5), aura('rested')]),
        ],
        after: 'There is a new one on the lowest nail. The man has got a dog.',
      }),
      text('Whose Turn It Is', {
        place: 'long_leave', thing: 'f_notice',
        text: 'Forty men sleep here in a ring with their boots on, and round them goes a string with tins on it. In the middle is a fire that makes no smoke. Over it hangs the kettle. It has been mended so often that there cannot be much left of it.\n\nThere is a list. "MONDAY, Harris. TUESDAY, Cobb. WEDNESDAY, Harris (owes)." It goes back for a year and a half. At the bottom somebody has written: "Whoever goes home first gets the kettle." Nobody has been crossed out.',
        choices: [
          may('Put the kettle on', 'It takes its time, and then it sings. There is a stirring in the willows, all round. Nobody comes out. But one of them has begun to whistle along with it, and he goes wrong in one place, and he goes wrong there every time.', [aura('blessed_long'), coins(0.3)]),
          may('Touch the string', 'You had only wanted to see what had been in the tins.', [foes(['dawnreach:provost_man', 'dawnreach:provost_man'], [coins(1.1), gear('uncommon')], 'They have been looking for this place for a year, and all they needed was somebody to ring. A hand comes out of the willows, with a mug. It is not your turn, says the hand. But still.')], { note: 'It can be heard a long way off' }),
          may('Put yourself down for Thursday', 'It is a good feeling, to be down for something. When you have gone a little way you find a parcel in your pocket, with half a loaf in it, and one sock.', [goods('bread', 3), aura('rested')]),
        ],
        after: 'Harris did the Thursday. "Owes," it says beside your name.',
      }),
      text('The Side That Is Down', {
        place: 'customs_house', thing: 'f_carved',
        text: 'They weighed whole barges here, with the horse. On the left was what you had, and on the right what the King said that you had. It has not moved for three years.\n\nOne side is down, and there is nothing on it. You walk round it, and look underneath. A plate on the beam says what was weighed here last. "Letters, sundry, undeliverable: 4,112." They have been taken off since then. It has not come up again.',
        choices: [
          may('Put something on the other side', 'You try stones, and then a cart, and in the end you get up on it yourself. It does not stir. Then you put a hand on the empty one, only to steady yourself, and it comes up, as light as anything, and stays there.', [aura('blessed_long'), coins(0.4)]),
          may('Scratch off some of the rust', 'Under the rust is an arrow, and the arrow points across the yard. They print money there, better than the real, and they have heard you scratching.', [foes(['dawnreach:paper_runner', 'dawnreach:press_hand'], [coins(1.1), gear('uncommon')], 'They have left their bag. What is in it is not worth a penny. The bag is excellent.')], { note: 'Somebody is working over there' }),
          may('Stand on it yourself', 'It has always been honest. It says what it thinks. Then the pointer trembles, and goes back by about an ounce. You know precisely what that was, and you do not believe that you will miss it.', [aura('swiftness'), aura('rested')]),
        ],
        after: 'It is level. There is a sparrow on the left side, and that is enough to make it move.',
      }),
      text('In the Rain, by Tradition', {
        place: 'crown_hill', thing: 'f_carved',
        text: 'Eleven of them were crowned here, on this chair, with nothing over their heads, and it always rained. For dry years there is a scaffold behind it, with a barrel. A man was paid to stand up there and be the weather.\n\nThe last of the statues is holding a handkerchief. Under the seat somebody has put a hot-water bottle. It is stone cold. It has been there for four years.',
        choices: [
          may('Sit down on it', 'It is a hard chair. You look out over everything there is. After a minute you feel a drop, and then another. You turn round. There is nobody on the scaffold.', [aura('blessed_long'), aura('might')]),
          may('Climb up, and be the weather', 'The barrel is full. You pour, with some feeling. It runs down over the chair, and over the steps, and over somebody who had been asleep behind them.', [foes(['dawnreach:kennel_hound', 'dawnreach:kennel_hound'], [coins(1), gear('uncommon')], 'They shake themselves, all over you. And then they sit. Somebody once taught them to do that whenever it rains up here.')], { note: 'Something is asleep behind the chair' }),
          may('Fill the hot-water bottle', 'You make a small fire for it. Then you put it back under the seat, with your scarf round it. One does not know. He may only be late.', [aura('rested'), coins(0.4)]),
        ],
        after: 'It has been raining here. Nowhere else.',
      }),
      text('To All Livestock', {
        place: 'slow_meadows', thing: 'f_notice',
        text: 'The notices have been put up at the height of a cow. "TO ALL LIVESTOCK. This meadow will be under water from the 1st inst. until further notice. Kindly make your own arrangements. By order."\n\nThirteen of them stood here and read it. One can see that by the prints: side by side, quite close. Then they turned round, all together, and went up to the farmhouse, and in at the front door.',
        choices: [
          may('Go up after them', 'They are on the first floor. They took the stairs. All thirteen of them look round when you put your head in, and go on chewing. The farmer is lying in bed in the middle, and says that he has never been so warm.', [aura('blessed_long'), goods('stew', 2)]),
          may('Write "SORRY" underneath', 'You do it on every one. When you have got to the last of them something gets up that had been lying in the ditch. It can read as well. It has been waiting for that for three years.', [foes(['dawnreach:standing_water', 'dawnreach:meadow_toad'], [coins(1.1), gear('uncommon')], 'It had swallowed a purse, a milking stool, and a good deal of correspondence. You leave it the stool.')], { note: 'The ditch is listening' }),
          may('Take them down', 'They are good planks. You lay them end to end from the road up to the farm, with the writing underneath, and they just reach.', [coins(0.6), aura('swiftness')]),
        ],
        after: 'There is only one left. Something has licked it quite clean.',
      }),
      text('Lowe', {
        place: 'promised_acres', thing: 'f_carved',
        text: 'They have staked out every one of them. LAMB, J. LANE. LARKIN. One acre each, upon his return. It is all thistles, as far as one can see, in very straight lines.\n\nBut one has been dug. There are beans in it, and onions, and a house made of straw, with a door that must have come from somewhere. The stake has been painted: LOWE. He is standing at the end of the row, with a hoe. He is made of straw as well.',
        choices: [
          may('Hoe a row with him', 'He shows you how he does it. It is all in the back, and he has not got one. You do beans until it is dark. When you go he takes off his hat, and some of his head comes with it, and he gives you an onion.', [aura('barkskin'), coins(0.4)]),
          may('Tell him that it is not his', 'He looks at the stake. He looks at you. It is some time before you notice that the neighbours have come to the fence.', [foes(['dawnreach:straw_settler', 'dawnreach:straw_settler'], [coins(1.1), gear('uncommon')], 'He is sitting on his doorstep. He has pulled up the stake, and turned it round, and is trying to write something on the back. You do it for him. "OCCUPIED."')], { note: 'He has a hoe' }),
          may('Ask him about Lowe', 'He goes in, and comes out with a box. A pipe, a pair of spectacles, a letter nobody has opened. He has been keeping them dry. You may hold it for a minute. Then he would like to have it back.', [aura('blessed_long'), reveal(3, 1000)]),
        ],
        after: 'Two have been dug now. The other stake says LARKIN.',
      }),
      text('The Ninth Swan', {
        place: 'terraces', thing: 'f_nest',
        text: 'There are nine swans along the walk, clipped out of box, and very like. The gardener is paid a penny a swan. You look at them, one after the other, as one is meant to, with your hands behind your back.\n\nThe ninth looks at you.',
        choices: [
          may('Walk on', 'It puts its head back under its wing. It has got five eggs, and it makes a very good hedge, and nobody up here would dream of looking closely. You go on to the end of the walk, with your hands behind your back.', [aura('blessed_long'), coins(0.4)]),
          may('Mention it to a footman', 'He is shocked. "Madam counts them," he says. "There have always been nine." Then he calls another footman, since it is quite clear which of you is wrong.', [foes(['dawnreach:footman', 'dawnreach:footman'], [coins(1.1), gear('uncommon')], 'It has not stirred through any of this. As you go by you see that its neck has exactly the same curve as the others, only better.')], { note: 'There is one by the fountain' }),
          may('Clip the other eight', 'There are shears in the bench. You turn eight heads by a quarter, so that all of them look at one. People will walk here a good deal faster from now on, and she will have some peace.', [gear('uncommon'), aura('swiftness')]),
        ],
        after: 'There are fourteen now. Five of them are quite small.',
      }),
      text('Nine Times Through', {
        place: 'bleachfields', thing: 'f_basin',
        text: 'There are nine vats. The first is as clear as water, and the last is nearly black. A shirt goes in at the one end and comes out at the other, and then it is white, and has never belonged to anybody.\n\nOne of them has been through nine times. It is lying on the board, with salt beside it, and lemon, and a brush that has been worn right down. It is a small stain, on the left, no larger than a penny. It has got paler. It has not got smaller.',
        choices: [
          may('Try it once more', 'Cold water, and your thumb, and patience. It does not come out. But there is something behind it, on the inside, sewn flat into the seam. "Ned. Mind you do not get this dirty. Mam."', [aura('blessed_long'), coins(0.4)]),
          may('Tip out the last vat', 'It goes off across the grass. It is a long time until it is empty, and then one sees that it is not.', [foes(['dawnreach:vat_slough', 'dawnreach:vat_slough'], [coins(1.1), gear('uncommon')], 'What is left on the grass is buttons, a hat full of them, brass, with a nine on each.')], { note: 'It is thicker at the bottom' }),
          may('Put a patch over it', 'You use a piece of your own lining. It is quite neat. You sew it down on three sides only, so that it is a pocket. If somebody had it on, he could put something in it.', [aura('rested'), aura('barkskin')]),
        ],
        after: 'It is not on the board any more. Somebody is wearing it.',
      }),
      text('In Your Own Hand', {
        place: 'cloister', thing: 'candle_cluster',
        text: 'They have good chairs here, and a white cloth, and somebody has trimmed the ivy. Between the arches stand the lamps, in rows. They are all out. On every one hangs a paper ticket.\n\n"The time at the lake," says one. "What I said to Father." "Percy." You turn over a few more. The next is in your own handwriting. It says: "You will not want to know."',
        choices: [
          may('Light it', 'It takes at the first match. It is a summer evening, in a kitchen, and somebody says a thing that you would have given a great deal not to hear. It is quite short. You stand there for some time. Then you notice that you can also smell the bread.', [aura('blessed_long'), aura('might')]),
          may('Leave it, and light "Percy"', 'It burns up very bright. "BISCUITS!" says something in it, with complete conviction. And from the back a cross voice would like to know who is at the lamps.', [foes(['dawnreach:lamp_bearer', 'dawnreach:lamp_bearer', 'dawnreach:usher'], [coins(1.1), gear('uncommon')], 'Percy is still going. You put him in the west window, where one can see him from the road.')], { note: 'It is very quiet in here' }),
          may('Take off all the tickets', 'You burn them. Now nobody can ask for a particular one, neither to keep it from somebody nor to have it put down to his account. It will not stop them. It will give them a dreadful evening.', [coins(0.6), aura('swiftness')]),
        ],
        after: 'There is a ticket on the nail, without a lamp. "Gone home," it says, in your own hand.',
      }),
      text('Good Evening', {
        place: 'landings', thing: 'f_notice',
        text: 'There is a table with a cloth on it, a candle, a decanter and one glass. A card is leaning against the glass. "GOOD EVENING. We should be obliged if you would sit here with your back to the river until you hear an owl. Do help yourself."\n\nBehind you somebody puts down something heavy, with great care.',
        choices: [
          may('Sit down, with your back to it', 'It is very good port. They go to and fro behind you in their socks. "Mind the visitor," somebody whispers. The owl, when it comes, is not a good owl. There is an envelope under the glass that was not there before.', [coins(0.8), aura('rested')]),
          may('Look round', 'There are six of them, with a crate, each on one leg. Nobody moves. "Oh, that is a pity," says the one with the lantern, and one can hear that he means it.', [foes(['dawnreach:night_bargee', 'dawnreach:barge_gunner'], [coins(1.1), gear('uncommon')], 'It was boots. Each pair had been soled again, and in each of them somebody had put a sprig of lavender.')], { note: 'They have asked you so nicely' }),
          may('Do the owl', 'You do it too early, and much too well. There is a rush, and a splash, and somebody apologises. When you turn round the bank is empty, but for a boat with its lamp still warm.', [gear('uncommon'), coins(0.3)]),
        ],
        after: 'The card has been changed. "GOOD EVENING. We have a new owl."',
      }),
      text('The First Monday, at Ten', {
        place: 'the_chase', thing: 'f_bell',
        text: 'The King came every autumn, on the first Monday, at ten. There is his chair, and his table, and his gun, loaded, in oilcloth. He has not been for four years.\n\nA path goes round it all, and it was not made by people. They still come. They walk round the chair, and stand about, and then they go home again. On the seat lies an antler, as one leaves a card.',
        choices: [
          may('Sit there, and wait', 'Towards ten it grows quiet. Then they come out from under the trees, forty of them, and stop, and look. You raise a hand, as one does from a carriage. The one in front bends his head. You are not he. But you will do for this year.', [aura('blessed_long'), reveal(3, 1200)]),
          may('Fire the gun into the air', 'It makes a noise like a cupboard falling downstairs. They have been waiting for that for four years. They come from all sides.', [foes(['dawnreach:chase_stag', 'dawnreach:chase_stag'], [coins(1.1), gear('uncommon')], 'The others have gone off with their heads up, quite another sort of animal. One had not known that somebody could miss being missed.')], { note: 'It is loaded' }),
          may('Take the shot out of it', 'You put in barley sugar. If he should come, after all, and be out of practice, it is going to be much the nicest Monday for everybody.', [coins(0.5), aura('rested')]),
        ],
        after: 'There is a second antler on the seat. They are a pair.',
      }),
      text('Three Rings', {
        place: 'beacon', thing: 'f_page',
        text: 'It has burnt once. The log is still in its box. "Third of the month. Lit at nine, by order of nobody, because I could see it. Burned until four. No answer from the city. Lit again. No answer. They will have seen it."\n\nThat was three years ago. The poplars that stand between here and the city are all of one age. One has come down, and you count its rings. There are three.',
        choices: [
          may('Saw a gap', 'It takes all day and two blisters. Five of them, in the middle. When the last is down there is the whole city, with its lamps, as near as anything. On a wall over there somebody gets up from a chair.', [aura('blessed_long'), coins(0.4)]),
          may('Climb one, and look', 'You are nearly at the top when you see that you are not the first. There are boards up here, and a good pair of glasses, and a gentleman who is paid to write down whether anybody looks.', [foes(['dawnreach:usher', 'dawnreach:reader'], [coins(1.1), gear('uncommon')], 'There are three years in his notebook, and on every page of it one word: "Nobody."')], { note: 'Something creaks up there' }),
          may('Write something in the log', 'You put down the date, and the wind, and that there is nothing to be seen for trees. Then you write that you looked. It seems to you that the next one ought to know that somebody did.', [reveal(4, 1300), aura('rested')]),
        ],
        after: 'There is one more line in the log. "Seen." It is not the ink that they use up here.',
      }),
      text('Not Quite Out', {
        place: 'lampwater', thing: 'candle_cluster',
        text: 'Somebody has been fishing them out, and has stood them along the edge, in rows, to dry. Nearly all of them are dead. On a still night, they say, the lake gives a little light back, and nobody knows to whom.\n\nOne is not quite out. It is no more than the end of a cigar. If you put your hands round it you can hear that it is counting. "Ninety-eight," it says. "Ninety-nine." Then there is a pause, and a very small voice calls: "Coming!"',
        choices: [
          may('Say "Here I am"', 'There is a shriek of joy, quite thin, as of somebody who has been looking behind every curtain for years. Then it burns up, and is off across the lake, over the water, at a run. On the other side a window is lit.', [aura('blessed_long'), reveal(3, 1200)]),
          may('Keep the wind off it', 'You go round it with your coat held open. That is how you come to be looking the wrong way. Some of those that are quite out would like to have it too.', [foes(['dawnreach:put_out', 'dawnreach:put_out'], [coins(1.1), gear('uncommon')], 'It has gone on counting the whole time. It has got to four hundred and six.')], { note: 'The wind is getting up' }),
          may('Give it a drop of oil', 'A thimbleful. "One," it says, a great deal louder. "Two." The one next to it clears its throat.', [coins(0.5), aura('barkskin')]),
        ],
        after: '"Ninety-nine," it says. Somebody is giggling behind the reeds.',
      }),
      text('The Grey One', {
        place: 'keep_fields', thing: 'f_basin',
        text: 'The path to the Keep is as straight as a rule. At every pace there is a stone, on either side, and they are white. They are done on Fridays. There is a bucket for it, and a brush with a number.\n\nHalf-way along on the left is one that is grey. They have painted round it. For three years, every Friday, forty men have gone past that stone on their knees, and nobody has said a word about it.',
        choices: [
          may('Paint it', 'You already have the brush in your hand. Then you see that something has been scratched into it with a nail. "W. ABEL. DRUMMER. 15." You put the brush back, and set the bucket straight.', [aura('blessed_long'), coins(0.4)]),
          may('Kick it out of the line', 'It is a small thing to do. There is a sound of forty pairs of heels.', [foes(['dawnreach:ninth_foot', 'dawnreach:ninth_foot'], [coins(1.1), gear('uncommon')], 'They had put it back before they lay down. One of them is still wiping it with his sleeve.')], { note: 'You are being looked at' }),
          may('Do the next one instead', 'You do it properly, twice, with all the strokes going one way. A sentry has been watching you. "That is how he did them," he says, to nobody in particular, and looks to his front.', [aura('rested'), aura('might')]),
        ],
        after: 'There is a flower by the grey one. On Friday they went round that, too.',
      }),
      text('The Way South', {
        place: 'saint_orrins', thing: 'f_ribbons',
        text: 'There were forty beds here. They have been carried off, but one sees where they stood, because the floor is lighter there. People still lie down in those places. They are careful about the edges.\n\nThey all ask the same thing, and so the Sister has put up a post with one arm. SOUTH. It has been polished quite smooth. They cannot read it any more. They only want to lay a hand on it. And somebody has turned it round.',
        choices: [
          may('Turn it back', 'It goes stiffly. When it is where it was there is a sound behind you, all down the room, of people letting out their breath. Then, one after another, they get up, and put on their boots.', [aura('blessed_long'), coins(0.5)]),
          may('Wait for whoever did it', 'He comes at dusk. He was a captain. "They are to go north," he says. "I have not countermanded it." He lays his hand on the post, and the hand is shaking.', [foes(['dawnreach:dead_captain'], [coins(1.2), gear('uncommon')], 'He had the order in his glove. It is in pencil. "As soon as possible," it says. It does not say what.')], { note: 'It will be somebody of rank' }),
          may('Lie down in one of the places', 'You fit. The stone is warm. To the left and right of you somebody moves over by an inch. You have not slept in a room with other people since you were a child.', [aura('rested'), heal]),
        ],
        after: 'It points south. Somebody has hung a glove on it, so that one finds it in the dark.',
      }),
      text('Lost Property', {
        place: 'last_mile', thing: 'f_strongbox',
        text: 'The milestones get smaller. SIX. FIVE. The last is no higher than your ankle. It says nought, and the road goes on all the same.\n\nThere is a table with gloves. People take them off here, to count, and then they forget them. They have been put in pairs, by size. In front lie three that nobody has been able to match. You look at them for some time. They have six fingers.',
        choices: [
          may('Count yours', 'Ten. You count again, and there are ten. The third time you do it aloud, and somebody beside you counts along with you, in quite a friendly way, and goes on to twelve.', [foes(['dawnreach:man_in_the_road'], [coins(1.1), gear('uncommon')], 'You count them once more. Ten. You decide that from now on you are going to leave it at that.')], { note: 'It is getting dark' }),
          may('Leave yours', 'You put them down with the others. Whoever comes from the other side will have cold hands, you think. And your own are warm for all the rest of the day.', [aura('blessed_long'), coins(0.4)]),
          may('Shake hands with one of the three', 'It is a good glove, lined. You feel rather foolish. It closes, very gently, as one does with somebody who is a good deal smaller, and then it gives you back your hand, and there is something in it.', [gear('uncommon', 'hands'), reveal(2, 900)]),
        ],
        after: 'There are four with six fingers now. The fourth is knitted, and quite new.',
      }),
      text('Sign Here', {
        place: 'last_convoy', thing: 'f_notice',
        text: 'Forty carts, with the brakes on. They were told to wait here for the signature. Somebody goes along the row every evening, and greases the axles, and pats the place where the horse was.\n\nThe paper is under a stone on the first of them. "Received in good order: bread, boots, blankets, for the Ninth of Foot." There is a line for it, and nobody has signed. The pencil is on a string. It has been sharpened so often that it is as short as a tooth.',
        choices: [
          may('Sign', 'You write your name. It is not quite correct. Behind you there is a click, and then another, all down the row. Forty brakes. Nothing moves, there is nobody there to move it. But they had been so tired of holding on.', [aura('blessed_long'), coins(0.4)]),
          may('Look what is in the carts', 'Bread, boots, blankets. And under the blankets, side by side, those to whom it was all to be delivered. They had come to fetch it themselves.', [foes(['dawnreach:footsore', 'dawnreach:footsore'], [coins(1.1), gear('uncommon')], 'They have each taken a blanket. They have left the pay chest, and a note on it, in a very round hand. "Not hungry, thank you."')], { note: 'One of the covers is breathing' }),
          may('Grease the axles', 'It is a thing one can do without thinking. Round, and round, and wipe. At the twentieth you notice that somebody is doing the other side. You do not look across. You finish at the same time.', [aura('rested'), aura('swiftness')]),
        ],
        after: 'The paper has gone. Under the stone lies a receipt.',
      }),
    ],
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
