import { aura, coins, foes, gear, heal, hurt, lore, luck, may, reveal, text } from '../write.ts';

/** The Riven: fire, water, stone and air had it out here, and are not done. The Host is trying to screw it together again. */
export const RIVEN_FINDS = lore({
  region: 'riven',
  boons: ['might', 'swiftness', 'barkskin', 'blessed_long'],
  sets: [
    {
      id: 'riven_survey', name: 'Survey of the Riven, Abandoned', kind: 'page',
      blurb: 'Four surveyors were sent to make a map of it. It would not hold still. They went on for longer than one would think.',
      parts: [
        '"Point A to Point B: 400 yards. Checked: 412. Checked: 380. Hodge says that the chain is all right. Hodge has begun to look at the ground in a funny way."',
        '"Point B has gone. We have put down a new Point B."',
        '"Today it rained upwards for a quarter of an hour. We all agreed not to put it in the report. It is not in the report. This is only a note."',
        '"Hodge has gone across to the other side, to hold the rod. He was twelve yards away. He is about forty yards away now. He waves. We throw him his dinner."',
        '"Hodge: 90 yards. He has built a hut. He can still hear us, if the wind is asleep. We sing him the one about the miller."',
        '"Map finished. It is a drawing of Hodge. He is the only thing here that was where we had left it."',
      ],
      whole: 'On the back there is a measurement, in another hand, quite new: "Hodge: 38 yards. It is coming back. We have got the rope out."',
      gives: [coins(2), gear('rare', 'trinket')],
    },
    {
      id: 'riven_sides', name: 'What the Four Had to Say', kind: 'stone',
      blurb: 'Somebody has gone and asked them, one at a time, what it had all been about, and has written down the answers.',
      parts: [
        '"FIRE SAYS: they started it."',
        '"WATER SAYS: it all comes out in the end."',
        '"STONE SAYS: I was here first. STONE SAYS: I was here first. STONE SAYS"',
        '"AIR SAYS that it had only passed on what the others were saying."',
        '"I SAID: and what about the people who lived here? NOBODY SAID ANYTHING. It is the only time they were ever all quiet at once."',
      ],
      whole: 'It is not quiet now. But where you are standing, with your hand on the last one, it does go a little more softly, as it does in a house when somebody has remembered that there are children in it.',
      gives: [coins(1.6), gear('rare', 'weapon')],
    },
  ],
  yields: {
    herb: [{ id: 'fourleaf', name: 'Fourwort', desc: 'One leaf is hot, one is wet, one is hard, and the last one has blown away.', worth: 176 }, { id: 'riftmint', name: 'Rift Mint', desc: 'It is still falling when you have picked it.', worth: 172 }],
    ore: [{ id: 'riftopal', name: 'Quarrel Opal', desc: 'All four are in it, and in there, they get on.', worth: 226 }, { id: 'floatstone', name: 'Floatstone', desc: 'It goes up. Selling it by the pound has been a problem.', worth: 210 }],
    fishing: [{ id: 'skyherring', name: 'Air Herring', desc: 'You do not need a hook for it. You need a hat.', worth: 88, eat: 0.85 }],
    bees: { id: 'stormhoney', name: 'Quarrel Honey', desc: 'It is sweet, sour, hot and cold, in that order, and then it says sorry.', worth: 140, eat: 0.85 },
    fruit: [{ id: 'splitpear', name: 'Split Pears', desc: 'One half of it is ripe. The other half is on the other side.', worth: 68, eat: 0.75 }],
  },
  beasts: {
    the_misunderstanding: { name: 'The Misunderstanding', title: 'All Four at Once', kind: 'caster', level: 49, body: 'rift_warden', scale: 0.85, abilities: ['e_eruption', 'e_thunderclap', 'e_frost_ring'], school: 'arcane', hide: 'stone', trophy: { name: 'What Was Left of It', desc: 'It is quite small, when one looks at it calmly.' } },
    undertenant: { name: 'The Undertenant', title: 'It Moved In When It Split', kind: 'brute', level: 50, body: 'stone_elemental', scale: 1.4, tint: ['#5a4a6a', 0.4], abilities: ['e_ground_slam', 'e_rockfall', 'e_hurl_rock'], hide: 'stone', trophy: { name: 'A Doorstep', desc: 'It had been carrying it about with it. It had wanted one so much.' } },
  },
  texts: {
    heart: [
      text('Number Ten', {
        place: 'hawsers', thing: 'f_carved',
        text: 'There were twelve, and each is as thick as a cow. This one was cut in the spring, at night, by somebody who had thought about it for a long time. One would think that it would lie down.\n\nIt stands out over the grass, quite straight, with its end frayed, and it is pulling the other way. On the bar they have chalked up the days since then. Every morning somebody puts his hand on it, and says "I\'ve got you."',
        choices: [
          may('Put your hand on it', 'It hums. You had expected that it would pull you. It is more as if somebody a very long way off had felt it, and had shifted his grip, and gone on.', [aura('blessed_long'), aura('barkskin')]),
          may('Tie the end back', 'You have got one arm round it when you hear someone sharpen something. He says that it took him the whole of March.', [foes(['riven:line_cutter', 'riven:cutter_bow'], [coins(1.4), gear('uncommon')], 'You have got four strands of it round the post again. He did not try very hard, in the end. He has left his knife, and what he had been given for it.')], { note: 'Somebody is lying in the grass over there' }),
          may('Add a stroke', 'You look for the chalk. There are two hundred and sixty of them. On the last one somebody has drawn a very small boat. You make yours, and wet your thumb, and put a sail on it.', [coins(0.6), aura('rested')]),
        ],
        after: 'There is a new splice in it, a hand\'s breadth from the end. It has been made from the far side.',
      }),
      text('In Case Somebody Is Late', {
        place: 'last_fire', thing: 'f_basin',
        text: 'They sat up the whole of the first winter, with a fire, so that one could see it from across. Then somebody brought a window, against the wind. In the end they had all brought one, out of the houses that had stopped.\n\nThere are eighteen, and no two of them fit. On the sill are nine cups, turned up, and dry. "IT IS OPEN," says the board. The door stands a hand\'s breadth ajar. It has stood like that for twenty-six years.',
        choices: [
          may('Put a log on', 'It takes a moment. Then all the windows go up together, yellow and red and one of them green. A long way out, in the cloud, something small and yellow has answered. You blink. It is still there. Then the cloud shuts again.', [aura('blessed_long'), reveal(4, 1600)]),
          may('Drink out of one of the cups', 'You are cold, and there are nine of them. You have it at your lips when somebody asks whether you had been expected.', [foes(['riven:hearthless', 'riven:hearthless'], [coins(1.4), gear('uncommon')], 'They had only wanted to come in. They have not got one, that is their whole trouble. You have shown them the grate. Beside it lay what people have let fall while they were warming their hands.')], { note: 'Something is standing outside, looking in' }),
          may('Look through the crooked one', 'It has got a curtain rail yet, and pencil on the frame. "Peg, 4. Peg, 5. Peg, 6." You lay your hand on the wood above that, at the height of somebody of thirty-two, and it is quite warm there.', [aura('rested'), coins(0.5)]),
        ],
        after: 'There are ten cups on the sill. One of them has been used.',
      }),
      text('The Tenth Is Across', {
        place: 'arches', thing: 'f_notice',
        text: 'Cooper Street goes out on nine arches, and halfway over the tenth it stops. It has not been broken off. It is cut, along one line, through a paving stone and a saucer. There is a lamp at the end, and a bench.\n\nFrom the railing two lines go out into the cloud. There is washing on one of them. "PLEASE DO NOT PULL," it says, "WE ARE HOLDING THE OTHER END. Family Loam, Nos. 7 to 11." In small letters: "We think that they are too."',
        choices: [
          may('Climb up and sit on the bench', 'One sits with one\'s feet over nothing, and it is quite comfortable. Beyond the edge the cloud is lit up from inside, at about the height of a lamp. You had not noticed that you were whistling, until somebody over there got the second line right.', [aura('blessed_long'), aura('rested')]),
          may('Pull', 'Just a little. It goes tight, and it gives you a very sharp tug back. That has woken those who had been roosting on it.', [foes(['riven:line_vulture', 'riven:line_vulture'], [coins(1.4), gear('uncommon')], 'They had been on there for the socks. You have pegged everything back up, and the last of the pegs would not go in, for there was a coin in the seam.')], { note: 'They have asked you not to' }),
          may('Send something over', 'You have half a biscuit. You put it into the pocket of the apron that is hanging there, and let the line run. It comes back after a while with the pocket buttoned up. There are three buttons in it, and a "Ta".', [coins(0.7), aura('barkskin')]),
        ],
        after: 'There is another half to the saucer. It has been set down beside the first one, a finger\'s breadth away, and there is milk in both.',
      }),
      text('A Light Under the Door', {
        place: 'sundering', thing: 'f_ribbons',
        text: 'The house was in the other half. The stairs had been built by somebody\'s uncle, and they were good stairs, so they have stayed. They go up, twice round, to a landing, a bit of wallpaper and a bedroom door.\n\nIn front of it stand two slippers. There is a light under the door. When one goes round to the back there is only the back of a door, and the sky. "Mother is resting," says a slip of paper. "Since Tuesday."',
        choices: [
          may('Go up and knock, softly', 'You have gone up on your toes. "Is that you?" says somebody, not quite awake. You say that it is not. "Well, turn it down, will you," she says, "and tell him that I was not cross." The light goes out.', [aura('blessed_long'), reveal(3, 1200)]),
          may('Open it', 'One should not. There is wind behind it, and a very long way down, and somebody whom you have woken.', [foes(['riven:sleeper', 'riven:sleeper'], [coins(1.4), gear('uncommon')], 'You have got them to lie down again, one after the other. It is only the first half minute that is bad. You have closed the door from this side. Your hand was full of hairpins, and somebody\'s good earring.')], { note: 'It is not locked' }),
          may('Straighten the picture', 'It has been hanging crooked ever since. It is of two people on a bench, laughing, and it has been cut as well. One of them has got half a mouth. You hang it so that the edge is quite upright. He would be holding out his hand, there.', [aura('rested'), aura('barkskin')]),
        ],
        after: 'The slippers have been turned round, with their heels to the bed, so that one can step into them.',
      }),
      text('They Are Still Falling', {
        place: 'catch', thing: 'f_grave',
        text: 'They began on the evening when it happened, and they have not come down yet. The schoolmaster has put a mark on the lowest one. It falls by about a thumb\'s breadth in a year. He would like people not to hurry it.\n\nWhat blows over from across gets stuck between them. There is a chair up there, and a door, and a kite, and somebody\'s week of washing. On Mondays it is another week\'s washing. Nobody has ever seen it change.',
        choices: [
          may('Lie down under them', 'You lie on your back in the hollow, and look up, stone behind stone. It is like being in church, and very late. It will be nine hundred years before that one is here. You have not felt so safe for a long time.', [aura('blessed_long'), aura('barkskin')]),
          may('Throw a stone up', 'It goes up, and it stays. Then something comes down that had been quite happy there.', [foes(['riven:squall', 'riven:ledge_goat'], [coins(1.4), gear('uncommon')], 'You have never known how the goat had got up. You have also never seen anybody so pleased to be on the ground. With them came down a hatbox, a rake, and somebody\'s rent.')], { note: 'Everybody has to try that once' }),
          may('Fetch down the kite', 'It takes a long pole and most of an hour. On its tail are twelve bows, and on each bow there is a word, and you read them backwards. "Dad, we are all right. Peg has a tooth." You let out the string, and let it go again.', [aura('rested'), coins(0.6)]),
        ],
        after: 'There is a sheet on the line that was not there before. It says "A BIT TO THE LEFT". The schoolmaster has moved his bench.',
      }),
      text('Number Four', {
        place: 'faultworks', thing: 'f_winch',
        text: 'One goes down into One, Two and Three with a hammer. In Four one took one\'s shoes off. It was the best clear that there has ever been, blue in the middle, and it came up by itself.\n\nThey stopped hauling on a Tuesday, when the wheel would not turn. It had grown out of the shaft and round the rope. There is a man\'s hat in one of the large ones, quite a way in, and it is being raised, very politely, to somebody.',
        choices: [
          may('Hold your ear to it', 'It is not that one hears nothing. One hears that everything has been told to wait outside. Your own heart has gone down to a whisper. It is lovely. You notice that you have been standing there for some time, and that your feet are cold, and you shout.', [aura('blessed_long'), aura('might')]),
          may('Break a piece off', 'It is worth a week\'s wages. It comes off without a sound, and that is the worst thing about it.', [foes(['riven:settled_fire', 'riven:glass_beetle'], [coins(1.4), gear('uncommon')], 'It had been a fire once, and quite a cheerful one. For a moment, when it broke, it was again. You have got what it was sitting on, and the piece as well. It is quite an ordinary stone, now.')], { note: 'There is something in it, looking out' }),
          may('Whistle for him', 'You do it with two fingers. It goes all the way down, and comes back up in bits. In the large one there is a crack now as long as your hand. The hat has moved. It is a little nearer to the edge, and on somebody\'s head.', [aura('rested'), reveal(3, 1400)]),
        ],
        after: 'The hat is gone, and so is the front of that stone. Wet footprints lead off to the canteen.',
      }),
      text('Still Sitting', {
        place: 'hall_of_four', thing: 'f_page',
        text: 'He had it built so high that nobody should be able to interrupt him. Then he heard the four of them, for a whole summer, one by one, and he asked for a ruler. It is that one.\n\nThe line begins under it, and goes out of the door, and right across the country. It is very straight. On the sheet it says "Settled." Under it somebody has written with a different pen, small, and pressing hard: "Did anyone ask where people sleep? A.S."',
        choices: [
          may('Climb up and sit there', 'One sees a good way, from up there, and one sees no faces, only the partings in people\'s hair. There is a cushion. It is quite easy to be sure of things. You go down again, holding on with both hands.', [aura('blessed_long'), reveal(4, 1600)]),
          may('Call "Objection"', 'It is what one says. It is remarkable how many of them have been waiting for that.', [foes(['riven:usher', 'riven:pleader'], [coins(1.4), gear('uncommon')], '"Sustained," said somebody at the back. They have carried each other out. The fine had been paid in advance, by the look of it, and left on the rail.')], { note: 'It is very quiet in here' }),
          may('Read the marks on the ruler', 'There is a cat scratched into the wood, and "A.S.", and a row of notches where somebody has been bored. At the bottom, at the height of a child, stands: "Mine. If found please give back." You breathe on it, and rub it clean.', [aura('rested'), coins(0.6)]),
        ],
        after: 'The line has been scrubbed out, from the bench to the door. There is a bucket yet. Somebody has done it on her knees.',
      }),
      text('And No Wind', {
        place: 'lean', thing: 'f_carved',
        text: 'Everything leans that way. The grass does, and the fences, and the smoke. The tree has given up on the ground altogether and grows across. There has never been any wind here.\n\nThere is a swing on it. It hangs sideways, with the ropes tight, as if that were down. On the seat are the marks of a pair of shoes, quite small ones. "HOLD ON WITH BOTH HANDS," it says in the bark. "MUM IS LOOKING."',
        choices: [
          may('Swing', 'One has to take a run, and then one falls into it. The sky is on the left. Every time you go out as far as it goes, there is a moment when you weigh nothing, and somebody gives you a push, just here, between the shoulders.', [aura('swiftness'), aura('blessed_long')]),
          may('Let go', 'Not altogether. Only the one hand.', [foes(['riven:squall', 'riven:squall'], [coins(1.4), gear('uncommon')], 'You have got hold of a branch. They would have let you have a turn, they say, if you had asked. In the leaves, where everything ends up that anyone has lost here, you have found four purses and a wig.')], { note: 'It pulls' }),
          may('Lean the same way', 'You feel silly for a while. Then something in your back goes quite soft, and you stand there with the grass and the fence and the tree, at the same slant, and it is not falling at all. It is more like listening.', [aura('rested'), aura('barkskin')]),
        ],
        after: 'There is a second swing. It hangs beside the first, and leans the other way.',
      }),
      text('The Left Half', {
        place: 'split_temple', thing: 'f_basin',
        text: 'He was all in one piece when they went to bed. The cut goes from the top of his head right down through the step, as smooth as a table. He has kept the hand with the plate. The one that he blessed with is across.\n\nThe sermon is said to have been better on the right. They hold it on this side all the same, every seventh day, and stop after each sentence, for as long as somebody would need for saying "Amen" from a good way off.',
        choices: [
          may('Put something on the plate', 'There is a ladder for that. You leave what you have, and when you are down again you hear it move. It has slid across to the edge, and over. You wait. It is a long time before you hear somebody say thank you, and he sounds surprised.', [aura('blessed_long'), aura('rested')]),
          may('Lean against the smooth side', 'It is cold, and it fits. There is somebody on the other side of it, who had been leaning there too.', [foes(['riven:usher', 'riven:sleeper'], [coins(1.4), gear('uncommon')], 'There is no other side. You have looked. They had come round from the back, and one of them had walked there in his sleep. On the step was his collection for the roof.')], { note: 'You had only wanted a rest' }),
          may('Say the other half of a prayer', 'You wait until the wind drops. You only say every second line. It is a strange thing to do. By the third you know quite exactly how long the pauses have to be, for they have begun to have something in them.', [aura('barkskin'), coins(0.5)]),
        ],
        after: 'Something has been carved into the smooth side. It is the outline of a hand, held up, as if it had been laid there from behind.',
      }),
      text('How Much One Has', {
        place: 'loose_ground', thing: 'f_notice',
        text: 'The field walls walk at night. So in the morning they go round with the wheel, before breakfast, and see how much everybody has got. The dial has twelve marks. It is one mark to a cow.\n\n"Fell, 9. Was 11." "Widow Tamm, 14. Was 6. CONGRATULATIONS." On the last board somebody has written: "Mine is in Fell\'s kitchen." Nobody has had words about it for years. It all comes round again, they say. It once came round with a pig in it.',
        choices: [
          may('Push it round for them', 'It is heavy until it goes, and then it goes, and one trots. You have done four farms and a duck pond. At the last gate they give you bread, and an egg, and they show you the wall. It has got its foot in the lane, and pretends that it had always been there.', [aura('blessed_long'), coins(0.5)]),
          may('Turn the dial a bit', 'For the widow. She could do with a cow. There is a grating noise from over by the hedge.', [foes(['riven:walking_wall'], [coins(1.4), gear('uncommon')], 'It had been quite happy with where it was. You have come to an agreement about the lower meadow. Under where it had stood was a pot, and in the pot what somebody\'s grandfather had told nobody about.')], { note: 'It is being watched, out there' }),
          may('Read the oldest board', '"Threlkeld, 40. Was 40." It is from the last night. The whole farm is on it, and behind each field stands what was in it. Barley. Barley. Beans. Children, 3. Somebody has painted it over every spring, so that one can still read it.', [aura('rested'), aura('barkskin')]),
        ],
        after: 'The widow has got her cow. It walked over by itself, with a bit of wall on either side of it.',
      }),
      text('It Was in the Middle at Breakfast', {
        place: 'slant', thing: 'f_carved',
        text: 'They have put it up so that one can see from the kitchen how things are. When the bubble is in the middle, one may have soup. At three fingers it is bread and cheese. There is a list.\n\nJust now it is right up at one end. On the grass below lies a ball. It used to belong to a boy from the third house, and it is chained to a stone. "It is not that I do not trust it," he has written. "It is only that I have had seven."',
        choices: [
          may('Hold the plumb line', 'You hold it quite still. It hangs, and it does not point at your feet. It points at a spot a little beyond them, out there, over the edge. After a while you find that you have moved your feet.', [aura('blessed_long'), aura('barkskin')]),
          may('Push up the low end', 'You mean only a little. You have your shoulder under it, and it is going quite well, when the hill does it too.', [foes(['riven:walking_cairn', 'riven:ledge_goat'], [coins(1.4), gear('uncommon')], 'Everything has come to rest again, though not where it was. Up against the leg of the thing there lay, neatly sorted by weight, whatever people have dropped here since Easter.')], { note: 'There is a grumbling underneath' }),
          may('Undo the ball', 'You carry it up to the third house, and you both sit in the doorway, he at the top and you at the bottom, with your legs apart. You roll it to and fro until it gets dark. He has not lost one yet, that way round.', [aura('rested'), coins(0.5)]),
        ],
        after: 'The bubble is in the middle. In all the houses one can hear spoons.',
      }),
      text('Hot and Cold', {
        place: 'scald', thing: 'f_basin',
        text: 'HOT, says the one, and COLD, says the other, and each has got a board of its own, with reasons. They have never agreed on anything in between. In the tub it is quite pleasant.\n\nIt was like that every day for forty years. "She has let it run again!" "He has got no more feeling in him than a boot!" One could hear it as far as the quay. Everybody who has ever sat in there will tell you that there is no better bath.',
        choices: [
          may('Get in', 'You leave your boots on the edge. From the left comes something that would take your skin off, and from the right something that has been under ice, and round your middle they have just begun on whose turn it was in the year six. You go under up to your ears.', [heal, aura('blessed_long')]),
          may('Turn them both off', 'It goes quite still. It is only for a moment, and you had thought that it would do them good.', [foes(['riven:scaldling', 'riven:undertow'], [coins(1.4), gear('uncommon')], 'They were on you before you could say soap, and both from the same side. You have turned everything on again as far as it would go. It was the first thing that they have ever done together, they say. They are rather proud of it.')], { note: 'They have both stopped talking' }),
          may('Side with him', 'You say, loud, that a person needs it hot. You say to the other one that he is a boiled ham. You have got a gift for it. The steam goes up as high as a house, and somebody at the back claps.', [aura('might'), aura('rested')]),
        ],
        after: 'There is a third tap, between the two. It is a small one, and on it stands "SORRY". It does not look as if anybody had used it yet.',
      }),
      text('Low Water', {
        place: 'tideline', thing: 'f_bell',
        text: 'It used to lie off the bar, and it rang when there was a sea on. On the morning after, it was sitting here, a hundred and sixty metres up, with weed on it, and the lamp still burning. They have kept it filled.\n\nIt has been put on a chain, in case it should want to go. The crabs have moved in underneath. "LOW WATER," says the slate, "06:12." Every day somebody wipes that off, and looks out over the edge, and writes it down again.',
        choices: [
          may('Ring it', 'It has a good deep voice, and a crack in it. The rowing boats on the grass all lift their noses. A long, long way down something answers, slowly, and on the beat. You have never heard a sea sound pleased before.', [aura('blessed_long'), reveal(4, 1600)]),
          may('Loosen the chain', 'It would be a kindness, you think. It is not you who has been minding the anchor.', [foes(['riven:tide_crab', 'riven:tide_crab'], [coins(1.4), gear('uncommon')], 'They had only been afraid that it would leave without them. You have made it fast again, and shown them how. Among the shells was a sailor\'s belt, with the pay of a whole voyage sewn into it.')], { note: 'Something is sitting on it' }),
          may('Trim the lamp', 'You climb up with the can. On the inside of the glass someone has scratched a tally, and names beside it, of those who have been out and have not been in. There are forty-one. You turn it up as high as it will go. It has been seen from further.', [aura('rested'), aura('barkskin')]),
        ],
        after: 'The slate says "06:12. TURNING." It has been underlined, and the chalk is wet.',
      }),
      text('It Was the Other Way Round', {
        place: 'gate_field', thing: 'f_page',
        text: 'There is a gate with no wall to either side of it, and it is locked. This was the key. It is of good iron, and as high as a house, and whoever tried it was large, and was in a bad temper.\n\nIt has bent like a spoon. He has left it standing where it was, and there is a label on it, with a string, as one ties them to a trunk. "Turned it to the right. THEY WERE TURNING IT TO THE LEFT." Round about in the grass lie all the smaller ones.',
        choices: [
          may('Push against the bend', 'It does not give, of course. But you have found the place where he had his hands, and they are warm, and so you push as if there were somebody on the other side of it, pushing too. Perhaps one ought to take turns.', [aura('might'), aura('blessed_long')]),
          may('Try one of the small ones', 'You have picked up the shiniest. There had been a queue.', [foes(['riven:juror', 'riven:juror'], [coins(1.4), gear('uncommon')], 'They have been out for twenty-six years, and they still have not agreed on which way is left. You have let them have the shiny one. In return they have told you where the others put their hats.')], { note: 'Somebody has cleared his throat' }),
          may('Knock', 'It is silly, on a key. You do it all the same, three times, for it is polite. It hums, all the way up and round the bow. It stops. Then, when you have already picked up your pack, it hums again. Three times.', [aura('rested'), reveal(3, 1200)]),
        ],
        after: 'It has been bent back, by about a hand. On the label it says "AFTER YOU".',
      }),
      text('Where They Meet to Discuss It', {
        place: 'causeway', thing: 'f_notice',
        text: 'The one half has been built by the fire, and the other by the sea. It was to have been a bridge. They had agreed on that, in the good years, and on who should do which side, and on nothing else.\n\nThere is an arm\'s length missing at the top. Every morning they get as far as that, and there is a word, and then there is steam. "YOUR SIDE IS CROOKED," it says on the left, burnt in. On the right, in barnacles: "YOURS IS LATE."',
        choices: [
          may('Stand in between', 'You get it from both sides. You are too hot down the left and soaked on the right, and in the middle, right down the front of you, there is a strip as wide as a hand, where it is a morning in May.', [aura('blessed_long'), aura('barkskin')]),
          may('Tell the sea that it is right', 'You had not looked who was standing behind you.', [foes(['riven:underfire', 'riven:settled_water'], [coins(1.4), gear('uncommon')], 'You have said that there is a good deal to be said on both sides. It is the only thing on which they have ever agreed with anybody. Where they had stood there was glass, and in the glass a ring.')], { note: 'It is only fair to say so' }),
          may('Measure the gap', 'It is one hand and two fingers. There are marks there from yesterday, one hand and three, and from the day before. Somebody has been down here every evening with a bit of string, and he has not told either of them.', [aura('rested'), coins(0.6)]),
        ],
        after: 'It has closed. One would not get a sheet of paper in there. On both boards it says, very small, "Told you."',
      }),
      text('One Could Hear a Pin', {
        place: 'hush', thing: 'f_strongbox',
        text: 'It stood on a piano across the way, and it was as long as a hand. Then it stopped. That was on the evening itself, at one side, with the weight up, and it has grown since then, as things do in here that nobody interrupts.\n\nIt does not hang like that because of a spring. All round it lie pins, some hundreds of them. Everybody has heard that saying. Everybody has brought one. "THANK YOU," says the card, "WE DID HEAR IT."',
        choices: [
          may('Drop a pin', 'You hold it out, and let go. It takes its time. Then there is a sound like a cathedral door. A bird that has been hanging over the hill since the spring says "Oh," and falls off, and catches itself.', [aura('blessed_long'), reveal(4, 1600)]),
          may('Give the rod a push', 'It goes to the middle. It goes to the other side. "Tock," it says. You had no idea that so many people were asleep.', [foes(['riven:sleeper', 'riven:sleeper', 'riven:lamp_moth'], [coins(1.4), gear('uncommon')], 'You have caught it, and held it, and set it back exactly where it was. In the case with the key there was a tuning fork as well, and what the piano teacher had been saving up.')], { note: 'It moves quite easily' }),
          may('Hum to it', 'You do not dare to, at first. It is only a small tune, in three. You keep time with your foot. The rod has begun to tremble. It has not moved. But it knows the tune, and it is quite plainly waiting for the place where it comes in.', [aura('rested'), aura('barkskin')]),
        ],
        after: 'It is standing at the other side. Nobody heard it. The pins have all been picked up and put in a saucer.',
      }),
      text('All Forty Are Tight', {
        place: 'worlds_edge', thing: 'f_winch',
        text: 'They have brought them together here, on the one drum, and each has a label. "Loam, washing line." "Post, bell pull." "Tarn, cradle, do NOT let go." They go out over the edge and up into the cloud, and they are all tight.\n\nThat was twenty-six years ago. One would have thought that they would sag. There is always somebody sitting here, for the one or other of them gets a tug sometimes, about supper time. One tugs back. That is all that one knows.',
        choices: [
          may('Take hold of the one with the cradle', 'It goes up and down a little. You go along with it. After a while you see that it is not the wind. Somebody is rocking it over there, very slowly, with one foot, and thinking of something else. Whoever was in it will be taller than you.', [aura('blessed_long'), aura('rested')]),
          may('Wind it in by one click', 'One click could not hurt. It is not they who mind. There are those who have been waiting for just that sound.', [foes(['riven:line_cutter', 'riven:rift_drake'], [coins(1.4), gear('uncommon')], 'You have let it out again. All forty have had a shake, one after the other, from one end to the other, like a dog. Something has come down one of them, on a ring: a purse, and a card. "Not yet."')], { note: 'It is marked in red' }),
          may('Tie a knot in yours', 'There is a loose one, right at the end, with no label. You put a knot in it, as one does so as not to forget. You are only at the lamp when it gets a tug, and you run back. There are two knots in it.', [aura('barkskin'), coins(0.7)]),
        ],
        after: 'There are forty-one. The last one is new, and it has been made fast from over there. On the label it says "Hello?"',
      }),
      text('What About', {
        place: 'quarrel_down', thing: 'f_grave',
        text: 'All four of them, nose to nose, for twenty-six years. The one that is burning says that he was here first. The one with the weed says that he always says that. The large one has not said anything yet, he only breathes in. The fourth has got an answer to everything, and it goes over their heads.\n\nNobody can say any more what about. But if one of them stopped, one would have to hold on to something. So there are two benches, and one applauds.',
        choices: [
          may('Applaud', 'You had not meant to. But that last one was really good. All four of them have looked round, quite taken aback, and for a moment the ground went soft. Then the burning one says "And ANOTHER thing," and you sit down again.', [aura('blessed_long'), aura('might')]),
          may('Put in a word', 'You have an opinion as well. You have got as far as "I think".', [foes(['riven:hearthless', 'riven:undertow', 'riven:squall'], [coins(1.4), gear('uncommon')], 'It was the wrong moment, they said, all three. The large one said nothing, but he has moved his chin, and under it lay what has been thrown at them down the years. Most of it is quite good money.')], { note: 'You have listened to it for an hour' }),
          may('Listen to the large one', 'You put your ear to him. It takes a long time. It is the longest breath that you have ever heard, and right at the bottom of it you think that you can make out the beginning of a word. It could be "Well". It could also be "We".', [aura('rested'), aura('barkskin')]),
        ],
        after: 'The large one has said it. Nobody was there. The other three are standing with their mouths open, and on the bench lies a hat, as if someone had wanted to take it off.',
      }),
    ],
    wagon: [
      text('Wagon of Very Long Screws', { says: 'They are as long as a man, and as thick as an arm. "For the fixing of the Riven," says the bill. "Quantity: 9. If not enough, apply for more." One of them is in the ground. Somebody has turned it, and then has turned it back, very quickly.' }),
      text('Half a Wagon', { says: 'It was a whole one. It had been driven across at the wrong moment. The other half is over there, and one can see that the driver is getting on quite well: he has a fire going, and he is waving at you to help yourself.' }),
    ],
    courier: [text('Courier, Still Falling', { says: 'He goes by, and after a while he goes by again. It is a kind of loop, there are places like that here. "If you would not mind," he says, and next time round he holds out the satchel. The top letter is for the Keeper of the Gate. You have the feeling that he quite likes it.', gives: [coins(0.65), reveal(4, 1400)] })],
    hollow: [text('Where It Did Not Reach', { says: 'It has cracked all round this, on every side, and left it alone: twelve feet of grass, a bench, and a washing line. It is quite quiet in here. There is a box under the bench, and the lid is embroidered.', gives: [coins(0.6), gear('uncommon')] }), text('A Drawer in the Rock', { says: 'The land has opened like a chest of drawers, and in the third one down are somebody\'s things, folded, with lavender. You know that it was a cellar. All the same, you shut it after you.', gives: [coins(0.6), gear('uncommon')] })],
    cellar: [text('House in Two Halves', { says: 'The kitchen is on this side, and the bedroom is on that. They have put up a plank. Then they have put up a longer plank. Then there is a letter, on the kitchen table, with a stone on it: "I have gone round. If you have gone round too, one of us must stay where he is."', gives: [coins(0.7), gear('uncommon')] })],
    perch: [text('A Rock That Stays Up', { says: 'It has no reason to. One gets on to it from the side, with a jump, and it dips a little, like a boat, and then it takes you a yard higher, to be friendly. Somebody has moored a box to it.', gives: [gear('uncommon'), coins(0.45)] })],
    view: [
      text('Over the Crack', { says: 'One can see down through four colours, and in the last one there is something that moves. You do not lean over. You mark what is on this side. It moves, so you mark it again, a little farther to the left.' }),
      text('The End of the Road', { says: 'It comes up from the west, over the whole continent, past every inn and every toll, and here it stops, with quite a clean edge. Somebody has put a chair there. It is a very long way to have come. You sit down for a bit.' }),
    ],
    shrine: [
      text('Four Bowls', { says: 'One has a flame in it, one water, one a stone. The fourth is empty, and that is the one that you must not touch, because it is not really empty. One bows to each of them for the same length of time. They do notice.' }),
      text('The Plumb Line', { says: 'It is a string, with a lead on it, and it hangs straight. It is the only thing in the Riven that does. People come and stand next to it, until they do too.' }),
    ],
    spring: [text('Where Two of Them Get On', { says: 'Fire and water have a place where they meet, out of sight of the others. It steams a little. When one side gets too hot, the other nudges it. One is very welcome, as long as one does not say anything about it afterwards.' })],
    notice: [text('Work Order', {
      text: '"ITEM: the Riven. DAMAGE: split. REMEDY: to be closed. DATE OF COMPLETION:" and there follow eleven dates, all of them crossed out. The last entry reads: "Has anybody asked it?"',
      choices: [
        may('Ask it', 'You lie down, and put your mouth to the crack. You have not got to the end of the question when it has given you something: up it comes, on a breath of warm air, slowly turning.', [gear('uncommon')]),
        may('Sign it off as done', 'You put "Done" and a scrawl. You had not seen the inspectors. They have brought a ruler.', [foes(['@host', '@host', '@host'], [coins(0.9), gear('uncommon')], 'You measure it for them, with the ruler. It is not done.')]),
      ],
    })],
    hermit: [
      text('Hodge', {
        text: '"I hold the rod," he says. He is still holding it. "They will want it when they come back across. It has been forty yards, and it has been ninety." He has a hut, a hen and a rope. "It is thirty-eight today," he says. "I have shaved."',
        who: { name: 'Hodge', title: 'Point B', look: 'folk_miner' },
        choices: [may('Hold the rod for a while', 'He walks round his hut. He walks round it the other way. He lies down flat on his back and looks at the sky, with his arms out. "Right," he says. "Thank you." You find that you stand very firmly now.', [aura('barkskin')], { again: 30, open: true }), may('Sing him the one about the miller', 'You only know two verses. From across the gap, quite faint, three voices come in on the third. He turns away, to see to his hen. The hen brings you something.', [gear('uncommon'), aura('blessed_long')])],
      }),
      text('The Mediator', {
        text: '"I have got Fire and Water to sit down," she says. "Separate rooms, naturally. Stone has agreed to think about it. That was in my grandmother\'s day." She has a table with four chairs. One is scorched, one is wet, one is flat, and one keeps moving about.',
        who: { name: 'Ingrith Vale', title: 'There Is a Table', look: 'folk_priestess' },
        choices: [may('Take the minutes for her', 'You write down what they say. It is a lot of hissing, and one long rumble. When you read it out, there is a pause, and then something is said very quietly. "Oh," she says. "Oh, write that down."', [aura('might'), coins(0.4)], { again: 45, open: true }), may('Ask what it was about', '"It was about whose turn it was," she says. She looks out over it all, the whole country. "That is all it ever was," she says. She shows you how one gets round it.', [reveal(6, 1600)])],
      }),
    ],
    deserter: [text('The Man With the Big Spanner', {
      text: '"They gave me this," he says. It is as tall as he is. "They said: close it. I went down on a rope, I looked at it, and I came up again, and I handed in my papers." He considers. "It is not broken, you know," he says. "It is open."',
      who: { name: 'Fitter Bram', title: 'It Is Not Broken', look: 'folk_miner' },
      choices: [may('Buy what he had brought to fix it with', '"It is all good stuff," he says. "It is only that it was for the wrong job."', [gear('uncommon')], { costs: { coins: 0.8 } }), may('Ask to be let down on the rope', 'He lets you down. You hang there, over the fourth colour, and turn slowly, and it looks at you. When he has pulled you up again you have got your hat full of something, and you are both very cheerful.', [coins(0.9), aura('swiftness')])],
    })],
    quarrel: [text('Which Side of the Goat', {
      text: 'The goat had been standing across the crack when it opened. It is a very long one now, and it is not in the least put out. The front end is hers. The back end belongs to the man opposite. The milk, says the one. The feeding, says the other. It has bitten both of them, in the same week.',
      who: { name: 'Agathe Thole', title: 'The Front End', look: 'folk_farmwife' },
      choices: [
        may('It belongs to the front', '"Come on, then," she says, and it comes. The back comes too, with a noise like a cork. It is quite an ordinary goat. He is so astonished that he pays you.', [coins(0.65)]),
        may('It belongs to the back', 'He takes hold of the tail. It looks round. That had been all it was waiting for, that one of them should be there where it could see him. It hops over. She pays you, she is laughing so.', [coins(0.65)]),
        may('Let them each jump half', 'They look at each other across it. They have not done that since it opened. She holds out her hand. They have both landed on the goat, and it has borne it very well.', [coins(0.55), aura('blessed_long')]),
      ],
      after: 'They have put up a bench, on her side. It is for his side as well. The goat is lying under it, at its usual length.',
    })],
    riddle: [text('Four Mouths', {
      text: 'There are four of them in the one rock, and they take turns, and none of them will let another finish:\n\n"You can make me" "in a moment and" "it takes a lifetime to" "mend me. It needs two."',
      choices: [
        may('A quarrel', 'Nobody says anything. Then they all begin at once, and stop, and one of them says: "No, you go on." It is about the rarest thing that you could hear in this country. Something falls out of the third mouth.', [coins(0.9), gear('uncommon')]),
        may('A crack', '"That needs only one," says the first. "It was you," says the second. And off they go.', [coins(0.3)]),
        may('A child', 'There is a shocked silence. "It does need two," says the fourth.', [coins(0.35)]),
      ],
      after: '"After you," says the first. "Not at all," says the third. It might take.',
    })],
    grave: [text('Edge of the Garden', { text: '"SHE WENT OUT FOR THE WASHING." There is a pole here with half a line on it. The rest of the garden begins on the other side, and one can see the other pole. There is a sheet on it. It is still quite white.', kin: { who: 'sunscar:merle', word: 'And the sheet, is it still up?\n\nI had put it up. She said, leave it, Merle, I will take it in, it is going to rain. I went on shelling peas. It made no noise, you know. I had thought that there would be a noise.\n\nPeople ask me what I fish for. I tell them, nothing. I live by the water, because water closes. You put your hand in, and you take it out, and there is nothing to see. I like that about it. Here. You have come a long way with that.' } })],
    idol: [text('Balance', {
      text: 'It is one stone upon another, and another on that one, nine of them, right on the edge, and the top one is no bigger than an egg. There is a dish beside it. You find that you are holding your breath.',
      choices: [
        may('Leave something, and go on tiptoe', 'It has not moved. You have not moved it. You are, on the whole, rather pleased about that.', [aura('swiftness')], { costs: { coins: 0.25 }, again: 60 }),
        may('Put a stone on top', 'There are ten now. It sways. You sway. All round about it has gone quiet: fire, water, the lot. It stands. Somebody lets out a breath, and it was not only you.', [gear('uncommon'), aura('blessed_long')]),
        may('Take the dish', 'It was only the dish that had been holding it up.', [coins(1), hurt(0.35), luck([1, 'You hear it going down for a very long time.'], [1, 'Somebody had been fond of that.', foes(['@beast', '@beast'], [coins(0.5)], 'You build it up again. It takes you until evening. You can only find eight.')])]),
      ],
    })],
    beast: [text('The Misunderstanding', { foe: 'riven:f_the_misunderstanding', says: 'It comes apart: a flame, a puddle, a pebble, a breath of wind. They stay there for a moment, side by side. Then they go off, in four directions, and each of them looks back once. They have left what they had been fighting over.', gives: [gear('rare'), coins(0.6)] }), text('The Undertenant', { foe: 'riven:f_undertenant', says: 'Under it is everything that ever fell down there: ladders, lanterns, a plough, a cradle with a chest in it. It had arranged them. It had put a chair by the lantern.', gives: [gear('rare'), coins(0.65)] })],
    eyrie: [text('Nest on the Other Side', { says: 'It is a jump. Then one is there, and there are five chicks, who have never seen anybody arrive from that direction before. They open their beaks. There is a purse in the nest. You put a fish in every beak, that seems only fair.', gives: [coins(0.7), gear('uncommon')] })],
    captive: [text('A Rope Walker in a Cage', { who: { name: 'Rope Walker', title: 'In a Cage', look: 'folk_huntress' }, says: '"I take the post across," she says. "They wanted a bridge. I said, I am the bridge. They thought that I was being clever." She walks along the top of the cage, once, for the pleasure of it. There is a letter for you as well, she says, it is only a bit of money, and nobody has put who it is from.', gives: [coins(0.8), reveal(3, 1200)] })],
    bones: [text('It Fell Up', { says: 'The ribs are hanging there, twelve feet above you, quite in order, and turning a little. You throw up a rope, and shake it. What comes down, comes down slowly.', gives: [coins(0.7)] })],
  },
});
