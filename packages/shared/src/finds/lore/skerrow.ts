import { across, aura, coins, foes, gear, goods, heal, lore, luck, may, reveal, text } from '../write.ts';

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
    heart: [
      text('The Green Ones', {
        place: 'wrack_line', thing: 'f_basin',
        text: 'Somebody has put green glass along the top of the wall, in order, with the best ones in the middle. After the seventh there is a gap. It rained in the night, and the wall is wet, except where somebody has been leaning on it with both elbows.\n\nThere are boots in the sand. They come up out of the water, stand about for a good while, and go back into it. The left one turns in a little.',
        choices: [
          may('Put one of yours in the gap', 'You find a blue one. It is not green, but it has been in the sea for a long time. The next morning it is gone as well. In its place lies a length of good rope with an eye spliced in it, just the size for a boy\'s hand.', [aura('blessed_long'), coins(0.4)]),
          may('Follow the boots', 'They go into the sea, and you go after them, up to your knees. There is a ledge out there under the water, as straight as a street. There is also somebody at home.', [foes(['skerrow:conger', 'skerrow:wrack_crab'], [coins(1), gear('uncommon')], 'On the ledge stands an oar, jammed in, with a red rag on it, so that one finds the way back in the dark. You leave it where it is.')], { note: 'They are fresh' }),
          may('Wipe them out', 'You do it with a branch, going backwards, as far as the water. You could not say why. Only that an Exciseman has been asking about boots.', [aura('swiftness'), reveal(3, 900)]),
        ],
        after: 'There are nine now. The gap is at the other end.',
      }),
      text('The House That Has Moved', {
        place: 'goat_rigs', thing: 'f_notice',
        text: 'It used to stand up there by the wall. One can see the place, with the doorstep and the flowers. That was before they tied all the goats to it, so as to know where they were.\n\nIt has come about twenty yards. There is a slate by the door. "MONDAY, a foot. TUESDAY, Father leaned against it. WEDNESDAY, a foot and a half."',
        choices: [
          may('Lean against it', 'You put your back to the wall next to Father. There is nothing to be seen, and nothing to be heard but chewing. In the evening it stands an inch higher up than it did in the morning. He shakes your hand. It is the first time that it has been two of them.', [aura('blessed_long'), coins(0.4)]),
          may('Cut the ropes', 'For a moment there is great surprise on all sides.', [foes(['skerrow:sea_goat', 'skerrow:sea_goat', 'skerrow:sea_goat'], [coins(1), gear('uncommon')], 'The house settles, with a sigh, and a plate falls. Where the front step has come up lies what Father had been keeping quiet about.')], { note: 'They are all looking at you' }),
          may('Tie a cabbage to the old doorstep', 'It is only a question of direction. All eleven of them turn round. When you look back from the road the house is going home, in jerks, with smoke coming out of the chimney.', [coins(0.6), aura('rested')]),
        ],
        after: '"THURSDAY," says the slate, "three feet. The other way."',
      }),
      text('The Fourth Egg', {
        place: 'gull_camp', thing: 'f_nest',
        text: 'They sit in rows up the rock, shoulder to shoulder, and all of them are looking down at the stone in the middle. One of them is standing on it. When you come in it stops, and waits until you have found a place.\n\nIn the nest beside you are four eggs. Three of them are green, with spots. The fourth is a doorknob. It has been sat on with great care.',
        choices: [
          may('Take the doorknob', 'It is warm. You put a round stone in its place. She looks at it, and at you, and sits down again. The knob belongs to a house in Wrackstead, where they have been climbing in at the window since March.', [coins(0.6), gear('uncommon')]),
          may('Say a few words yourself', 'You get as far as "Friends".', [foes(['skerrow:bonxie', 'skerrow:bonxie', 'skerrow:bonxie'], [coins(1.2)], 'There is a pause. Then somebody up in the last row begins to clap its feet, and it goes all the way round.')], { note: 'The floor is free' }),
          may('Sit on them for her', 'She looks at you for a long time. Then she goes off, rather stiffly, to get something to eat. You sit there for an hour. They move about a little, all but one. When she comes back she has brought you a fish.', [aura('rested'), goods('trout', 2)]),
        ],
        after: 'There are four. One of them is quite round.',
      }),
      text('The First Box', {
        place: 'widowhouse', thing: 'f_strongbox',
        text: 'It is a plain thing with a slot, no larger than a bread bin. "FOR THE ELEVEN," somebody has painted on it. Then the eleven has been altered to twenty-six, and the twenty-six to forty, and after that they have left room.\n\nThe tables are laid. On every saucer lies a length of black ribbon, ironed. The tea is still in the cups. It has been there for so long that one can see how much sugar each of them took.',
        choices: [
          may('Put something in', 'It falls a long way for such a small box. Behind you, all down the room, there is a rustling, as of forty people sitting up a little straighter. Then, quite distinctly, somebody puts down a cup.', [aura('blessed_long'), reveal(3, 1200)], { costs: { coins: 0.25 } }),
          may('Look underneath', 'The bottom has been sawn out, and there is a drawer, and in the drawer are receipts. "Received of the owners of the Swift, against her loss." You look at the date. It is the Tuesday before.', [coins(0.4), gear('uncommon')]),
          may('Drink the tea', 'It is cold, and very strong, and at the bottom of it is somebody who has been crying for some time.', [foes(['skerrow:keener', 'skerrow:keener'], [coins(1.1), gear('uncommon')], 'You have got the hiccups. On the saucer lies a ring. She must have taken it off to wash up.')], { note: 'Three spoons' }),
        ],
        after: 'One of the cups has been washed. It is standing upside down.',
      }),
      text('Number Thirty-One', {
        place: 'wreckers_beach', thing: 'f_basin',
        text: 'One could boil a pony in it. It has been scoured, there is water in it, and the fire underneath is laid, with a match beside it. Mugs hang all round, sixty of them, each with a number.\n\nBehind it are the blankets. They have been folded as one folds them in a hospital, with the corners in, and put in piles. You lay a finger on the top one. The dust is as thick as a penny.',
        choices: [
          may('Light the fire', 'It takes an hour to boil. Nobody comes up out of the sea. You drink a mug of it yourself, out of number thirty-one, with your back against the warm side, and you have seldom needed anything so much.', [aura('rested'), heal]),
          may('Shake out the blankets', 'That makes a cloud one can see for a mile. They come running, with hooks, and then one of them stops. "Those are the good ones," he says. "We do not do that any more."', [foes(['skerrow:pennant_hand', 'skerrow:pennant_gunner'], [coins(1.1), gear('uncommon')], 'In the last blanket somebody has sewn a pocket. In the pocket is half a crown, and a thank-you letter, in a language that you cannot read.')], { note: 'It is a dry day' }),
          may('Count the mugs', 'Sixty. Fifty-nine of them are dusty. One has been used this week, and it has been washed up, and hung on the wrong hook.', [coins(0.4), reveal(3, 1200)]),
        ],
        after: 'The water is still warm. One blanket has gone.',
      }),
      text('The Smallest of Them', {
        place: 'tarpot', thing: 'f_basin',
        text: 'The seventh pot lies on its side. What was in it has gone, and one can see where: black patches, each a bit smaller than the last, down to the edge of the water, and along it, and back.\n\nIn a bucket by the pot sits the smallest of them. It was not quick enough. It has made itself two eyes, with its thumb, and it is trying them out on you.',
        choices: [
          may('Carry it to the water', 'It holds on to your finger all the way. At the edge it stops, looks in, sees itself, and gets a tremendous fright. Then it is off, round the rock. Perhaps it was never tar. Perhaps somebody only boiled it.', [aura('barkskin'), coins(0.4)]),
          may('Put it in with the others', 'There is a silence in the next pot. Then there are a good many thumbs.', [foes(['skerrow:tarling', 'skerrow:tarling'], [coins(1.1), gear('uncommon')], 'It has got out again. It is sitting in its bucket, and has made itself a hat, after yours.')], { note: 'The next pot is very quiet' }),
          may('Mend the boat with it', 'There is a boat there, keel up, with a crack in it. It runs into that as if somebody had asked it to, and lies quite still, and shines. You would trust that boat to go anywhere. When you knock on it something knocks back.', [gear('uncommon'), aura('swiftness')]),
        ],
        after: 'The bucket is empty. There are thumb marks all round the rim.',
      }),
      text('The Seventh Lady', {
        place: 'bone_yard', thing: 'f_ribbons',
        text: 'There are nine of them, off the bows of nine ships, and they have been set up in a half circle with the tide coming in before them. All of them are looking out to sea. Somebody has done their cheeks.\n\nThe seventh is looking the other way. She has a hand up to her eyes. When you go and stand where she stands you see what she sees. It is washing on a line, a long way off, on a rock that is not on your chart.',
        choices: [
          may('Turn her round', 'She is heavier than she looks, and she does not help. When it is done you have rather a bad conscience about it. In the morning she is standing as she stood before.', [coins(0.6), aura('rested')]),
          may('Look where she is looking', 'You begin to count the lines, and leave off at sixty. It is nothing but socks. They are all men\'s.', [reveal(5, 1500)]),
          may('Look what they are standing on', 'Each of them has a sea chest under her, so as to see better. One is not locked. It is not empty either, whatever people here may tell you.', [foes(['skerrow:empty', 'skerrow:empty'], [coins(1.1), gear('uncommon')], 'They had only been asleep in it. Underneath it is all quite neat: a razor, a clean collar, and a ticket home that somebody had paid for.')], { note: 'Something turns over in there' }),
        ],
        after: 'They have all turned a little. It may have been the wind.',
      }),
      text('Thursday Week', {
        place: 'salt_chapel', thing: 'f_grave',
        text: 'You have never seen any so well kept. There are fresh flowers on every one of them. No two have the same date, and all of the dates are Thursdays.\n\nThe last one is open, and the stone is up already. It has six names on it, cut quite clean, and gilded. You read the date twice. It is Thursday week.',
        choices: [
          may('Write down the names', 'Six names and a ship. You give them to the first carter who is going south. A good while later somebody sends you a ham. There is no letter with it. It has been signed by six people.', [aura('blessed_long'), coins(0.6)]),
          may('Look what is in it', 'Gravel, in sacks, six of them, with the weights on. Somebody has been standing behind you for some time with his hat in his hand. He thinks that you have come for him.', [foes(['skerrow:ballast', 'skerrow:keener'], [coins(1.1), gear('uncommon')], 'He goes back in quite readily. You lay the turf over him, and then a flower, since everybody else has one.')], { note: 'Somebody is standing behind you' }),
          may('Change the date', 'It is soft stone. It does not take long to make a four out of a one. A person can do a great deal in thirty years, if nobody has told him.', [aura('barkskin'), reveal(2, 900)]),
        ],
        after: 'It has been filled in. The stone has gone, and so has the man with the gold paint.',
      }),
      text('Sixty Shirts', {
        place: 'deep_mouth', thing: 'f_notice',
        text: 'The wind that comes out of the crack has never been out of doors. It is warm and dry and smells of tar. They have put up a line across it, and then another, and now there are sixty shirts before the rock, all holding out their arms to you.\n\nThey have been marked in the collar, as if for school. SWIFT, it says. TWO BROTHERS. ANNA, OF DAWNHOLD. Those are not people. In one of the cuffs there is something hard.',
        choices: [
          may('See what is in the cuff', 'It is a strip of sailcloth, rolled up very small. "WE ARE FORTY AND HAVE HAMMERS. IF IT IS NOT TOO MUCH TROUBLE." And under that, in another hand: "Also socks."', [aura('blessed_long'), reveal(3, 900)]),
          may('Put one on, and go up to the door', 'It works very well, as far as the man with the list. He turns down your collar. "You are dead," he says. "Get back in."', [foes(['skerrow:pennant_hand', 'skerrow:pennant_hand'], [coins(1.1), gear('uncommon')], 'He had the list in his hat. You put a tick against every single name on it. It seems only right.')], { note: 'There is a man with a list' }),
          may('Take them in, it is going to rain', 'You fold sixty shirts. The woman who does them comes up with her basket while you are at the last. She stands there. She says that nobody has ever. Then she has to look for something in the basket.', [coins(0.6), aura('rested')]),
        ],
        after: 'Sixty shirts. Two of them have been pegged together by the sleeves.',
      }),
      text('Somebody Is Calling You', {
        place: 'needles', thing: 'f_ribbons',
        text: 'It is a whole market. Fish! Fresh fish! Mind your backs! Two for a penny! You come round the rock, and there are the stalls, and there is nobody there at all.\n\nIt has stopped. Then, from the stall at the end, somebody calls you in to supper. It is your name. It is exactly as she used to say it.',
        choices: [
          may('Say "Coming!"', 'You had not meant to. It is quiet for a bit. "Well, wash your hands, then," it says, rather less sure of itself. High up on the rock something with feathers blows its nose.', [aura('blessed_long'), coins(0.3)]),
          may('Go and see', 'You go. Of course you go.', [foes(['skerrow:harpy', 'skerrow:harpy_caller'], [coins(1.1), gear('uncommon')], 'Behind the stall is a nest, and it is lined with letters. None of them is for you. You look through all of them.')], { note: 'You know that it is not her' }),
          may('Call something back', 'You do the auctioneer from home. You do the two deaf sisters. There is a long silence. Then six rocks try it, one after another, and get it wrong, and you have to show them. They pay you out of what they have.', [gear('uncommon'), coins(0.4)]),
        ],
        after: '"Fish!" it calls. "Fresh fish! Wash your hands!"',
      }),
      text('Something on a Rope', {
        place: 'high_ling', thing: 'f_winch',
        text: 'Everything up here has been tied down: boats, a cart, a hayrick, a very surprised scarecrow, each of them between four posts, with good knots, and then again to be sure. He means well.\n\nIn the middle there is one post more. A rope goes up from it, straight up, into the cloud. You lay your hand on it. It is pulling.',
        choices: [
          may('Haul it in', 'Sixty fathoms. It comes down kicking. It is a kite as large as a door, made out of a nightshirt, and on its tail is a message. "STILL HERE. ONE GETS USED TO IT. SEND JAM."', [coins(0.6), gear('uncommon')]),
          may('Untie it', 'It is a very good knot, and you need your teeth. The rope goes up past you with a hiss, and is gone, and the cloud goes with it, rather fast, like somebody who has been let out of school. The sun comes out.', [aura('blessed_long'), aura('swiftness')]),
          may('Lie down for a moment', 'That is how he comes by people. You have hardly closed your eyes when there is a rope round one of your ankles, and something is licking the other.', [foes(['skerrow:ling_wolf', 'skerrow:ling_wolf'], [coins(1.1), gear('uncommon')], 'They had ropes on as well, bitten through. Before you go you pull the other knots tight. It would have worried him.')], { note: 'He worries about people' }),
        ],
        after: 'The rope goes up into the cloud. Somebody has tied a pot of jam to it.',
      }),
      text('Good Fences', {
        place: 'blowhole', thing: 'lamp_post',
        text: 'From this side it has been mended with string, and nails, and half a bedstead. It has been mended from the other side as well. What they use over there is dark and fine, and it has been plaited.\n\nThere is a door in it, and a bench on either side. On theirs are a ladder, a bucket, and a lamp that somebody has drunk. And a note, very correct. "WITH THANKS."',
        choices: [
          may('Sit down, and say good evening', 'Somebody sits down on the other bench. You talk about the weather. They have not got any. It is a long time until one of you stands up, and you have the feeling that both of you were being careful.', [aura('blessed_long'), reveal(4, 1200)]),
          may('Fetch the ladder', 'You have one leg over when you notice that it is evening on that side, and has been for years, and that they were only waiting for somebody to come and ask.', [foes(['skerrow:dim_shade', 'skerrow:dim_shade'], [coins(1.1), gear('uncommon')], 'You have the ladder, and the bucket. They have kept your shadow, up to the knee. It will have grown again by Thursday.')], { note: 'It is your neighbour\'s ladder' }),
          may('Lend them a light', 'You put it on the post, half over. A long hand comes and turns it up. For as long as there is oil in it you see a garden, very neat, with everything in it grey, and somebody standing there who has put on a hat for the occasion.', [gear('uncommon'), coins(0.3)], { costs: { copper: 60 } }),
        ],
        after: 'The ladder has come back. It has been mended with something dark.',
      }),
      text('Slippers, by Size', {
        place: 'drowned_stair', thing: 'f_basin',
        text: 'Somebody has put out all that one needs when one comes home wet. Lamps down the steps. Towels, folded. A hook for each of them, and under the hooks the slippers, in pairs, by size, with the names inked in.\n\nThey have been standing here for so long that a wren has nested in number nine. Only one pair is wet. It is the smallest.',
        choices: [
          may('Dry them at the fire', 'It takes an hour, with the toes to the heat. When you have put them back you see that you have set them down the other way about, so that one could step straight in. You leave them like that.', [aura('blessed_long'), coins(0.4)]),
          may('Wait, and see who wears them', 'He comes up with the tide. He does not look at you. He puts them on with great care, the left one on the right foot, and then he looks about for somebody to tell him that he has done it well.', [foes(['skerrow:empty', 'skerrow:empty'], [coins(1.1), gear('uncommon')], 'There was nothing in them but water. You rinse them out, and you do tell him, although there is nobody there to hear it any more.')], { note: 'The tide is coming in' }),
          may('Hang up your own cloak', 'There is one hook too many. You sit down. Somebody has laid a hot stone in the towel, and it is still hot. You think about that for a time, and then you leave off thinking.', [aura('rested'), heal]),
        ],
        after: 'Thirty-nine pairs, dry. The wren has four.',
      }),
      text('Nothing, Sixty Miles', {
        place: 'far_ness', thing: 'f_lookout',
        text: 'There is a railing, so that nobody falls into it, and a bench, so that one can be with it for a while. There are nine signs. NOTHING, says the first. NOTHING. NOTHING (MORNINGS ONLY). NOTHING, FORMERLY A ROCK.\n\nThe telescope takes a penny. It is an honest telescope. It has been pointed at the best part.',
        choices: [
          may('Put in a penny', 'It is magnificent. It goes from one side to the other, and there is no end to it, and after a time you notice that you have been breathing in step with it. Then the flap comes down. "Oh," you hear yourself say.', [aura('blessed_long'), aura('rested')], { costs: { copper: 20 } }),
          may('Put in a penny, and turn it round', 'Inland there is a hill, and a wall, and a man who is putting something under a stone. He looks round carefully on all sides. He does not look up.', [reveal(6, 1700)], { costs: { copper: 20 } }),
          may('Lean over the railing', 'It is further down than you had thought. There is a wind coming up it that has been under way for sixty miles, and it has not met anybody yet.', [foes(['skerrow:squall', 'skerrow:squall'], [coins(1.1), gear('uncommon')], 'When you have got your breath back you find that your pockets are full of sand, and of one or two things that had been on their way to somebody else.')], { note: 'The railing is not very high' }),
        ],
        after: 'There is a tenth sign. "NOTHING," it says. "SEEN BY," and then your name.',
      }),
      text('To the Left', {
        place: 'cape', thing: 'f_carved',
        text: 'It has been out for eleven years, and they still fly round it, to the left, as they did when there was a beam that one had to keep out of. The grass is worn where their shadow goes. One can walk on it like a path.\n\nOne of them is sitting on the wall beside you. It is very old, and it has no breath left. Every time the others come round it looks up, and you see that it is counting.',
        choices: [
          may('Walk round with them', 'To the left. On the second round you have got the step. On the fourth you look up, and they have come down to just above your head, all of them, grey and white, and not one makes a sound. You do nine rounds. Afterwards your feet do it by themselves.', [aura('blessed_long'), aura('swiftness')]),
          may('Go to the right', 'You had only wanted to know.', [foes(['skerrow:harpy', 'skerrow:harpy'], [coins(1.1), gear('uncommon')], 'It has been to the left for eleven years, and for two hundred before that. The old one on the wall looks at you, and then away, to spare you.')], { note: 'Nobody ever has' }),
          may('Hold up a lamp', 'You climb on the wall, and hold it out, and turn round slowly on your heel. It is a very small beam. They make room for it at once.', [coins(0.5), reveal(3, 1200)]),
        ],
        after: 'It is not on the wall today. There is one more going round.',
      }),
      text('The One With the Boot', {
        place: 'glass_sands', thing: 'f_carved',
        text: 'Where it strikes, the sand goes hard, and stays standing, thin and green, with its branches up. You go in among them as one goes into a china shop. They ring if one breathes.\n\nThe tallest is as thick as a man. At the bottom of it there is a boot, laced up. It was caught in the middle of a step. It is not running away. It is walking towards something.',
        choices: [
          may('Knock on it', 'It gives a note so low that you feel it in your knees. All the others take it up, the thin ones last. It goes on until the evening, and for all of that time you could say with your eyes shut where everything is.', [reveal(5, 1500)]),
          may('Go where it was going', 'Eleven steps, straight on. There is nothing there but sand, and so you dig. It is a glove, a child\'s, burnt as hard as a cup. The fingers are still closed round somebody\'s thumb, and the thumb has gone. You put it back exactly as it was.', [aura('blessed_long'), coins(0.4)]),
          may('Break off a piece', 'It makes a small sound. Then there is a larger one, and that is not the glass.', [foes(['skerrow:fulgur', 'skerrow:fulgur'], [coins(1), gear('uncommon', 'offhand')], 'You hold it against the light. There is a very small flash in it, on its way from one end to the other. It has not got there yet.')], { note: 'It was not made to be touched' }),
        ],
        after: 'If one puts an ear to it, it is still ringing. Somebody has polished the boot.',
      }),
    ],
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
