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
    heart: [
      text('The Long Stick', {
        place: 'long_acres', thing: 'f_carved',
        text: 'Every farm has a stick, to see how deep it lies. This one is for all of them, and higher than a house. "Nine fingers." "Three, and we lost the dog." "An arm. Good rye." Each year has its line, and each line has names.\n\nThe last notch is over your head. That is where the field was eleven years ago. Under it there is only wood, quite clean, and a great deal of it.',
        choices: [
          may('Cut a notch for this year', 'There is a knife on a string. You cut it where the ground is now, down by your knee. It looks a long way from the others. An old man has been watching you. "Put a name," he says. "It\'s lonely otherwise."', [aura('blessed_long'), coins(0.4)]),
          may('Dig at the foot of it', 'You wanted to see how far down it goes. Something down there wanted to see how far up.', [foes(['cinderlands:furrow_worm'], [coins(1.2), gear('uncommon')], 'It has left a tunnel as smooth as a sleeve. In it lay a purse, from the year of the nine fingers.')], { note: 'The ground is quite loose here' }),
          may('Read all the names', 'It takes an hour. There is a Threefall in it nine times, and he is always another one. Somebody has written "still here" behind the last. You look round. Nobody says anything. One of them lifts his hat.', [aura('rested'), aura('barkskin')]),
        ],
        after: 'There is a second notch this year. It is one finger higher. Somebody has carried it up from the river in his hat.',
      }),
      text('Please Do Not Lean On It', {
        place: 'pumice_fields', thing: 'f_notice',
        text: 'It is as large as a barn, and it stands on three milking stools. Two boys put it up there on a Sunday, for a bet. "PLEASE DO NOT LEAN ON IT," says a board, "IT GOES."\n\nThere is a rope round it with a peg on each side. That is because of the wind. In the spring of the year six it was in the next village, and they had to go and ask for it back.',
        choices: [
          may('Lift it', 'You take a deep breath, and you bend your knees. Then you are standing there with a barn over your head, and a whole school is looking at you with its mouth open. You put it down again very carefully. You walk differently for the rest of the day.', [aura('might'), aura('blessed_long')]),
          may('Let it go', 'You only wanted to see. It goes across two fields and a hedge, bouncing. Something had been asleep on the lee side of it.', [foes(['cinderlands:ash_kite', 'cinderlands:ash_kite'], [coins(1.2), gear('uncommon')], 'You have carried it back on one shoulder. The boys have made you a member.')], { note: 'The pegs are not in very deep' }),
          may('Look underneath', 'Somebody has written on the bottom of it, where nobody ever looks: "It is not heavy. Do not tell the little ones."', [coins(0.6), aura('rested')]),
        ],
        after: 'It is standing on two stools now. There is a new bet.',
      }),
      text('In the Lap', {
        place: 'smelters_camp', thing: 'f_basin',
        text: 'It is what was left over from four hundred years of iron, and nobody made it into anything. It has sat down by itself. One can see two feet, and two knees drawn up, and arms round them.\n\nIt is warm in the lap. They bring the ones there who cannot get warm any more. There is a blanket, and a mug on a nail, and a row of small shoes on the left foot.',
        choices: [
          may('Sit there for a while', 'It goes up and down a little, very slowly. That will be the ground. Somebody has scratched a word where one\'s hand lies, and you feel it before you read it. "Budge up."', [aura('blessed_long'), aura('rested')]),
          may('Throw something out for it', 'You have a stone in your boot. You put it on the heap with the others, as one does. The heap would like to know who asked you.', [foes(['cinderlands:slagjack', 'cinderlands:slagjack_slinger'], [coins(1.2), gear('uncommon')], 'They thought that you had come to take some away. People do, now, for paths. They have shown you which bits are good.')], { note: 'Something has moved down there' }),
          may('Tuck the blanket in', 'It has slipped. You put it round the knee again, and under. There is a coin in the fold, for whoever does it. It has been lying there for so long that it has left a mark.', [coins(1), heal]),
        ],
        after: 'There is another pair of shoes on the foot. They are yours, from when you were small. You do not know how.',
      }),
      text('The One They Clubbed Together For', {
        place: 'waiting_ground', thing: 'f_basin',
        text: 'Everybody here has a bowl. This one is for all of them, and it took nine wagons to bring it. They have been turning it towards the mountain, a little every spring.\n\nIt is swept every morning, so that what falls will be clean. There is a ladder, and a brush, and a list with turns. In the bottom lies one flake, as large as a thumbnail. It is under a glass.',
        choices: [
          may('Take a turn with the brush', 'It is Bettany\'s turn, but she has a cough. You sweep it from the rim down, as they show you. It rings while you do. All of them have stopped talking. When you climb out somebody gives you a seat in the second row.', [aura('blessed_long'), coins(0.4)]),
          may('Look at the flake', 'It is a bit of burnt paper. One can still read "with love". You put the glass back. The one beside you says, quite low, "We know. Don\'t tell him at the front."', [aura('rested'), reveal(3, 1000)]),
          may('Ask what it is for', 'It has gone very quiet. That is a question that somebody ought not to ask here, says one of them, and gets up.', [foes(['cinderlands:bowl_bearer', 'cinderlands:barefoot'], [coins(1.2), gear('uncommon')], 'They were sorry at once. It is the waiting, they say. They have told you what it is for, all three of them, and it was not the same thing.')], { note: 'They are all looking at you' }),
        ],
        after: 'The flake has gone. So has the one from the front. Somebody else is standing there now, looking up.',
      }),
      text('Not Relieved', {
        place: 'buried_bastion', thing: 'f_page',
        text: 'That is the parapet. The wall that belongs to it goes down for forty feet, and the town goes down along with it. A man is standing at the corner. He is of plaster, and he has been poured where he stood.\n\nHe has one hand on the bell rope. He had been told not to ring before Thursday. The page under the stone is the duty list. "Corner tower: Private Lusk. Till relieved."',
        choices: [
          may('Relieve him', 'You stand where he stood. You say it as one says it, loud, with your heels together. Nothing happens, of course. But when you look round, his other hand has come down from the salute. You are nearly sure that it was up.', [aura('blessed_long'), aura('barkskin')]),
          may('Ring the bell', 'It has been tied with good string, and the string has a seal on it. You have it off in no time. They have all been waiting for that.', [foes(['cinderlands:casting', 'cinderlands:casting'], [coins(1.2), gear('uncommon')], 'They stood at the wall for a moment with their faces up. Then they fell in, two and two. One of them has left you his pay.')], { note: 'It is a very loud bell' }),
          may('Write a name on the list', '"Till relieved." You put yours beside it, and the day. The next line has a name on it already, and so has the one after that. People have been doing it for ten years. The turns are an hour each.', [coins(0.5), aura('rested')]),
        ],
        after: 'Private Lusk has gone. On the list it says: "Stood down."',
      }),
      text('Number One', {
        place: 'black_forge', thing: 'f_carved',
        text: 'They cast it in iron, forty feet high, with lilies on it, because the mayor\'s wife had asked for lilies. It took a year. They let it down to her on nine chains, with a band.\n\nThis is what came up again. It has run, like a candle, and at the bottom it has set as it was dripping. One lily has kept its shape. "She drank it the same afternoon," it says, scratched in. "We played on."',
        choices: [
          may('Touch the lily', 'It is still a bit warm. On the inside somebody has cut two letters, very small, where nobody at the opening would have seen them. One of them is the smith. The other was not his wife.', [aura('blessed_long'), coins(0.4)]),
          may('Break a drop off', 'A foundry will always take iron. It comes off with a good clean crack, and out of the crack comes what has been keeping it warm.', [foes(['cinderlands:house_fire'], [coins(1.2), gear('uncommon')], 'It only wanted a grate. You have told it about one in Cinderwell, with nobody in front of it. It went off quite quickly.')], { note: 'It is glowing a little, in there' }),
          may('Hum what they played', 'You do not know it. You hum something, and the iron hums along, a long way down, and in the end it has got the tune and you have not. It was a waltz.', [aura('rested'), aura('swiftness')]),
        ],
        after: 'There is a second lily. It has come up out of the puddle.',
      }),
      text('Do Not Answer', {
        place: 'throat_road', thing: 'f_notice',
        text: 'The door has four bolts, and all of them are on this side. Over it they have put a horn, as long as a cart, with the narrow end at the height of one\'s ear. The sweeps used it, to hear how high she stood.\n\n"One long breath: go home. Two short: go home quickly. If she says a name: DO NOT ANSWER." Under it somebody has drawn a very small ear, listening.',
        choices: [
          may('Listen', 'At first there is only your own blood. Then you hear how large it is in there. It goes on, and on, and nothing is moving. It is the sound of a house after everybody has left. You take your hat off, without knowing why.', [aura('blessed_long'), reveal(4, 1400)]),
          may('Say good evening', 'It is only polite. It takes about as long as a stone would.', [foes(['cinderlands:cinderwick', 'cinderlands:cinderwick', 'cinderlands:cinderwick'], [coins(1.2), gear('uncommon')], 'They had been asleep on the ninth step. They thought that somebody was calling them in. You have shut the horn with your scarf, and got it back.')], { note: 'It is a very long way down' }),
          may('Oil the bolts', 'All four, and you try them, and leave them as they were. On the last one hangs a glove. It is a child\'s, and dry, and it is on the inside of the handle.', [coins(0.6), aura('barkskin')]),
        ],
        after: 'There is a chair in front of it now, and a rug. On the notice it says: "She has not said anything for a while. We take turns."',
      }),
      text('Eleven Times', {
        place: 'clinker_halt', thing: 'f_page',
        text: 'Somebody has cut it through like a cake, to see why it does it. There is a road on top. Under it there is a road. Each has its kerb, and its ruts, and once there is a milestone with the same number on it as the one above.\n\nIn the seventh is a wheel, with the hub still greased. In the ninth somebody has set two hands in the wet mortar, and a heart. The eleventh is the old one. It has flowers painted on the kerb.',
        choices: [
          may('Put in a stone', 'There is a place in the top layer, and the stone lies beside it. You knock it in with your heel. It holds. Then, quite slowly, it goes down by the thickness of a thumb. "That\'s it," says somebody behind you. "It does that. Once more."', [aura('blessed_long'), coins(0.5)]),
          may('Pull at the wheel', 'It is a good wheel. It has been lying there for thirty years, and something else has been lying behind it.', [foes(['cinderlands:cinder_hound', 'cinderlands:cinder_hound'], [coins(1.2), gear('uncommon')], 'There was a cart to it, and in the cart a strongbox. They had been guarding it. Nobody had ever told them that they could stop.')], { note: 'There is a draught from behind it' }),
          may('Look for the bottom', 'You lie down and look in under the eleventh. There is no ground. There is a good warm wind, and a very long way down, a light, and it is going along the road, the other way up.', [aura('barkskin'), reveal(3, 1200)]),
        ],
        after: 'There are twelve. They have painted flowers on the new kerb.',
      }),
      text('One Peg Each', {
        place: 'yellow_vents', thing: 'f_ribbons',
        text: 'It has built this itself, spout on spout, in yellow, and it adds a hand\'s breadth every year. A hat is sticking out of it, quite high up, with a feather. It belonged to a gentleman who had only stopped to look.\n\nBeside it hangs a line of clothes pegs. "FOR THE NOSE. ONE EACH. PLEASE RETURN." They have been bitten, most of them. One gets used to it.',
        choices: [
          may('Take a peg', 'It is like breathing through somebody else\'s house, but it is breathing. You can see a good deal more when your eyes are not running. There is a path, for example, and it has been swept.', [aura('barkskin'), reveal(4, 1200)]),
          may('Fetch the hat', 'It comes off with a pop. That was what had been keeping it shut.', [foes(['cinderlands:vent_ooze'], [coins(1.2), gear('uncommon')], 'It has got most of the hat. You have got the feather, and what was under the hatband. He had put his money there, to be safe.')], { note: 'It has grown over the brim' }),
          may('Do without', 'You stay for as long as you can. Everything goes yellow at the edges, and then it is rather pleasant, and you know the names of all your aunts. That is when one ought to leave. You leave.', [aura('might'), hurt(0.1)]),
        ],
        after: 'The hat has a new feather, and there is an umbrella beside it.',
      }),
      text('The Wave', {
        place: 'looking_glass', thing: 'f_carved',
        text: 'It came down over the beach one evening, as a wave does, and it stopped, as a wave does not. It is as clear as water, and it is glass, and it is higher than a house.\n\nThere is a table in it. It has a cloth on it, and four cups, and one of the cups is just falling over. The chairs have been pushed back. So they had time. Somebody has polished the outside, where one puts one\'s hands to look in.',
        choices: [
          may('Look for them', 'You go along it, very close, with your hands at your eyes. There is a spade, and a shoe. Then there are footprints, four pairs, running, and they run right out on the other side and up the beach. You let your breath go. It makes a round spot on the glass.', [aura('blessed_long'), aura('rested')]),
          may('Knock', 'It rings, from one end to the other. That is how one calls them to their supper.', [foes(['cinderlands:glassback', 'cinderlands:glassback'], [coins(1.2), gear('uncommon')], 'They had come out of the thick end, where it is green. One of them had a teaspoon in its back, set quite straight, like a jewel.')], { note: 'It is not quite solid at the bottom' }),
          may('Sit where they sat', 'There is a bench on this side, exactly opposite. You drink something out of your flask. After a while you notice that you have been holding it so that the fifth cup would be yours.', [aura('rested'), coins(0.5)]),
        ],
        after: 'The cup has fallen a little further. It has not reached the cloth yet.',
      }),
      text('Please Take Turns', {
        place: 'cold_shoulder', thing: 'f_nest',
        text: 'Five stoves, in a row, out on the bare hill, with their pipes up. There is no house to them. On top of every pipe somebody has put a perch, with a bit of carpet.\n\n"FOR THE DRAKES. PLEASE TAKE TURNS," it says, at a height where only a drake would read it. The wood is stacked by size. In the soot under the pipes are the prints of a great many cold feet, standing close together.',
        choices: [
          may('Put a log on', 'You do all five. For a good while nothing happens. Then there is a scrape on the tin, and a sigh, and a tail comes down over the stove door. It is blue at the tip. You do not look up. It would only be embarrassed.', [aura('blessed_long'), aura('barkskin')]),
          may('Move the one that never gets off', 'There is one of them, says the old man with the axe, who has been up there since Tuesday.', [foes(['cinderlands:gutter_drake'], [coins(1.2), gear('uncommon')], 'He had thought that it was his. You have hung the notice a bit lower. There is one up there now who is so small that he has to hold on.')], { note: 'He has got his claws in the carpet' }),
          may('Sleep behind the third stove', 'There is a hollow there, and straw. When you wake up you have been covered over, with something large and thin that has ribs in it. It is drawn back at once. Nobody says anything about it.', [aura('rested'), heal]),
        ],
        after: 'There is a sixth stove. It is quite a small one, and the perch is low.',
      }),
      text('Hats Off', {
        place: 'old_mother', thing: 'f_ribbons',
        text: 'One takes one\'s hat off to her. There is generally a wind. After the first forty they put up a post, with pegs, so that people could get them back, and nobody has ever come to get one.\n\nThere are bowlers on it, and bonnets, and a helmet, and a crown out of paper. Every one of them hangs with the inside to the mountain. It is so that she can see the names.',
        choices: [
          may('Hang up yours', 'You have to climb for it. From up there you can see her whole. She is not doing anything. She looks as somebody looks who has been told to sit still. You had meant to come down again at once.', [aura('blessed_long'), reveal(4, 1400)]),
          may('Try one on', 'The third from the left would suit you. It is warm. It is a good deal too warm.', [foes(['cinderlands:homeless_hearth'], [coins(1.2), gear('uncommon')], 'It had been sleeping in the crown. It has moved over into the helmet. There was a coin in the lining, for the journey.')], { note: 'It has been moving a little' }),
          may('Read the names', '"Miss A. Pardoe." "Property of." "If found." Right inside the paper crown, in crayon, it says: "I am sory I was fritened. You can hav this."', [aura('rested'), coins(0.4)]),
        ],
        after: 'The paper crown has gone. The others have all been turned a bit, as if somebody had been through them, looking.',
      }),
      text('On Nights', {
        place: 'glass_chapel', thing: 'f_basin',
        text: 'She is as high as the roof was. She has a blanket over her arm, and she is bending down a little, as one does. One can see the sun through her, and in the sun, where it falls on the beds, it is warm.\n\nBy each bed is a basin and a card. "Slept." "Slept." "Asked for his mother." The writing is the same on all of them. The last is dated two hundred years ago, and the ink on it is wet.',
        choices: [
          may('Lie down on one of the beds', 'Only to see. The light comes over you, very slowly, from the feet up. When it has got to your chin you hear a skirt go by. On your card it says: "Slept. Snores."', [aura('blessed_long'), aura('rested')]),
          may('Take the blanket', 'She has been carrying it for a long time. It is of glass, too, and as thin as breath, and they do not like to see her without it.', [foes(['cinderlands:pane_sister'], [coins(1.2), gear('uncommon')], 'She had only wanted to fold it. It has to be done by two, she showed you, corner to corner. There was something in the last fold.')], { note: 'You are being watched, kindly' }),
          may('Fill the basins', 'There is a pump in the yard. It takes nine trips. After the last you find that one of them has been used already. There is a towel beside it, warm, for you.', [heal, coins(0.6)]),
        ],
        after: 'There is a new card, on the bed by the door. It says "Expected."',
      }),
      text('The Other One', {
        place: 'foundry_yard', thing: 'f_winch',
        text: 'Two whistles on one boiler. The left one is for coming on. It shines, and one can hear it in Slagholm. The other is for going home. Something has built in it, twice.\n\nThere is a chain to each. The one has been worn thin by hands. On the other hangs a tag, "Out of order," and under that, much smaller, in pencil: "It isn\'t. I tried it. Nobody knew what it was."',
        choices: [
          may('Oil the other one', 'You do it with your last bit of dripping, and a feather. It will not blow without steam. But when you pull the chain, only a little, it goes "oh", quite low, as somebody does who has been spoken to by name.', [aura('blessed_long'), coins(0.5)]),
          may('Pull the left one', 'It takes your hat off. All over the yard doors open, and they come out in step, and look at the clock, and then at you.', [foes(['cinderlands:sluiceman', 'cinderlands:sluice_archer'], [coins(1.2), gear('uncommon')], 'They would like to know who has put the clock on. When it had been explained they stood about for a minute, with nothing to do. They did not seem to know how.')], { note: 'It is not time yet' }),
          may('Take the nest down', 'It is empty. It has been made of wire, and threads off a cuff, and a bit of a letter, "supper at", and it is so well made that you put it on the step, in the sun, and not in the bucket.', [aura('rested'), reveal(3, 1000)]),
        ],
        after: 'The tag has gone from the other chain. There is a clean patch on it, at the height of a hand.',
      }),
      text('The Small Beds', {
        place: 'low_kilns', thing: 'f_basin',
        text: 'It was built for pots as large as a man. The fire in it has been out since the spring, and it is lit. Somebody has set up beds in it, along the wall. They are matchboxes, with the drawers pulled out.\n\nThere is a light in every one of them. They have been told a story. The book lies in the door, open, held down with a spoon. It is a cookery book. "And then," says the page, "leave it to rise until morning."',
        choices: [
          may('Read on', 'You sit down in the door, with your back to the warm. "Take twelve eggs." There is a stir. They know this one. When you get to the oven they all pull their blankets up. By the end there are only two still burning.', [aura('blessed_long'), aura('rested')]),
          may('Count them', 'Thirty-nine. There ought to be forty, it says on the door. The fortieth is behind you, and it is not at all tired.', [foes(['cinderlands:house_fire', 'cinderlands:cinderwick', 'cinderlands:cinderwick'], [coins(1.2), gear('uncommon')], 'It had wanted a drink of water. One does not say yes to that, not here. It is in bed now, and is pretending.')], { note: 'One of the beds is empty' }),
          may('Shut the door a bit', 'There is a draught. You leave it open by a hand, because of the dark. They would never say so.', [aura('barkskin'), coins(0.5)]),
        ],
        after: 'There are forty. The book has been turned over. The next one is about jam.',
      }),
      text('Number Two', {
        place: 'red_seam', thing: 'f_carved',
        text: 'The first gate was of iron, and she drank it. So he thought: glass. She does not care for glass. This was the first one that he blew for her, forty feet by twenty, in one piece, red.\n\nIt has a crack in it, from the top corner down to his name. He has never thrown it away. It lies in straw, like something that is asleep, and he has written on the frame, in chalk: "I was in a hurry. E. Q."',
        choices: [
          may('Look through it', 'The mountain is on the other side, and in there it is evening, eleven years ago. Everything is red, and coming down, and it is quite quiet. There is a small boy looking up, with his mouth open. You step back. It is only the glass.', [aura('blessed_long'), reveal(3, 1200)]),
          may('Follow the crack with your finger', 'They have told you not to. It is what holds it.', [foes(['cinderlands:salamander'], [coins(1.2), gear('uncommon')], 'It had got in through the crack, and it was cooking there, very slowly, and was happy. It went off up the hill. It left you what it had been lying on.')], { note: 'It sings when you get near it' }),
          may('Put more straw under it', 'It has settled on the one side. You get your shoulder under it, and push. There is another line of chalk under there, where only somebody would see it who had done that. "Thank you."', [aura('barkskin'), coins(0.6)]),
        ],
        after: 'The crack has not got any longer. Somebody has put a date at the end of it, so as to be able to tell.',
      }),
      text('Back by Spring', {
        place: 'last_farm', thing: 'f_ribbons',
        text: 'They took the shutters in, and they swept, and they stood the maypole up already, so that there would be less to do. Eleven ribbons, one for every house. Each has been tied down with a pot. Under each pot is a key.\n\nThat was eleven springs ago. The ribbons were all sorts of colours. They are all grey now, but if one lifts a pot there is a hand\'s breadth of red under it, or of blue, as good as new.',
        choices: [
          may('Dance it', 'One needs eleven for it. You take one ribbon, and go round, and duck under where the others would be. It is a good deal further than one thinks. When you stop, two of the ribbons have been plaited.', [aura('blessed_long'), aura('swiftness')]),
          may('Take a key', 'It is for the house with the green door. It is swept. The table is laid. There is a fire in the grate, and it gets up when you come in.', [foes(['cinderlands:house_fire', 'cinderlands:house_fire'], [coins(1.2), gear('uncommon')], 'It had been keeping the place warm for them. It asked you when it would be spring. You have put the key back under the pot.')], { note: 'Somebody is at home' }),
          may('Wash one of the ribbons', 'It takes three pails. It is yellow. You hang it up again, and it goes out on the wind right over the roofs, and one can see it from the road.', [coins(0.6), aura('rested')]),
        ],
        after: 'All eleven have been washed. It was not you. One of the pots has been moved a bit, and there is no key under it.',
      }),
      text('The Sower', {
        place: 'far_ledge', thing: 'f_cairn',
        text: 'He was put up for the good soil, forty feet of him, with a bag and a big step. She has come up to his belt. He is still throwing. His hand is out over all that grey, and it is open.\n\nIn the palm there is a little ash, and in the ash something is standing up. It is as long as a finger. It is so green that one does not like to breathe on it. Somebody has put a stone on each side, against the wind.',
        choices: [
          may('Water it', 'You have half a flask. It is a climb, along the arm. You let it run down your finger, a drop at a time. Then you sit there for a bit with your legs hanging down, over all that nothing, next to it. It is good company.', [aura('blessed_long'), aura('rested')]),
          may('Look into the bag', 'It is full to the top, and it is shut with a knot. Something has been using it.', [foes(['cinderlands:ash_devil', 'cinderlands:ash_devil'], [coins(1.2), gear('uncommon')], 'When they had blown themselves out there was the seed, all over the ledge, as if somebody had thrown it. Well. Somebody has.')], { note: 'The bag is humming' }),
          may('Put your hand under his', 'It has a crack in the wrist. You take the weight for as long as you can. It is only stone, but you would swear that at the end he was the one who let go first.', [aura('barkskin'), coins(0.5)]),
        ],
        after: 'There are two of them. The second has come up by his belt, where he could not have thrown it.',
      }),
      text('Which Way the Wind Is', {
        place: 'sweepings', thing: 'f_page',
        text: 'What does not burn comes here: tiles, pots, and all the weathercocks of Slagholm, for the sweeps knock them off with their elbows. There are cocks, and ships, and a cow, and a gentleman with a pipe.\n\nAll of them are still turning. No two of them point the same way. There is a chair in front, and a book, in which somebody has been writing down for thirty years which way the wind is. "Yes," it says. "Yes." "Yes."',
        choices: [
          may('Turn one of them round', 'The ship was going backwards. You put her about with one finger. They all stop, for a moment, as people do at a table when somebody has dropped a spoon. Then the whole heap turns after her, with a long squeak, and points out to sea.', [aura('blessed_long'), reveal(4, 1200)]),
          may('Take the cow', 'Somebody in Slagholm has been asking after her. She is well down in it.', [foes(['cinderlands:slag_brute'], [coins(1.2), gear('uncommon')], 'It had been wearing her, up on the top, and had thought that it looked rather well. The widow has cried. "There she is," she said, "the old fool."')], { note: 'It is all rather loosely stacked' }),
          may('Write in the book', 'You lick a finger and hold it up. You write "Yes." You look at that for a while. Then you put "warm" after it.', [aura('rested'), coins(0.4)]),
        ],
        after: 'Under your line it says: "Warm. Agreed."',
      }),
      text('One Minute', {
        place: 'steaming_shore', thing: 'f_basin',
        text: 'The pot hangs on a beam as long as a mast. One man leans on the short end, and it goes out over the boil, and down, and everybody counts. "Fifty-eight. Fifty-nine." Then he sits down, and up it comes, and supper is done.\n\nThey have to count out loud, all of them. A long time ago somebody lost his place at forty. It is still hanging there, on a nail, as a warning. It was a hat.',
        choices: [
          may('Count with them', 'You all begin a little fast, and somebody holds you back. At thirty the whole beach is breathing together. At sixty there is a shout. You have never been so pleased about a turnip.', [aura('blessed_long'), heal]),
          may('Lean on the beam', 'You are not quite heavy enough. It goes up, with you on it, and out, and there you hang over supper, and supper has seen you.', [foes(['cinderlands:stone_crab', 'cinderlands:stone_crab'], [coins(1.2), gear('uncommon')], 'They have pulled you in with a boathook. You came up with three crabs. That has not been done before, and they have given you a line on the wall.')], { note: 'It is the one for heavy people' }),
          may('Try the hat', 'It has gone very soft. They have had it with mustard, they say, at weddings. They say it with perfectly straight faces.', [coins(0.6), aura('rested')]),
        ],
        after: 'There is a second nail. There is nothing on it yet, but they have looked at your hat.',
      }),
      text('Please Water', {
        place: 'allotment', thing: 'f_basin',
        text: '"PLEASE WATER. BACK SOON." He had put in three rows of beans, and a stick to each of them, and his hat on the last, for the birds. Then he went to see about a boat.\n\nEverybody who came by has watered them. They have, for eleven years. The sticks have been made longer, and then they were tied to masts. It is the only thing in this country that is higher than last year. The hat is right at the top.',
        choices: [
          may('Water them', 'The can is as large as a calf, and somebody has filled it, and gone on. You give each row the same. It goes down, and for a moment you think that you can hear them drinking. On the handle there is a dent where everybody\'s thumb goes.', [aura('blessed_long'), coins(0.4)]),
          may('Pick a bean', 'They are as long as your arm. Others have thought of that.', [foes(['cinderlands:soot_ram', 'cinderlands:soot_ram'], [coins(1.2), gear('uncommon')], 'They have had the bottom row. You have put up the fence again, and there was a parcel under the post, with string. "For whoever minds them."')], { note: 'Something is chewing' }),
          may('Leave a note for him', '"They are doing well," you write. "Your hat is all right. Mind your head when you come in." You think for a bit. "No hurry."', [aura('rested'), aura('barkskin')]),
        ],
        after: 'There is an answer under your note, in another hand. "He won\'t be long now."',
      }),
      text('To Save the Arm', {
        place: 'waving_point', thing: 'f_winch',
        text: 'One can see a ship from here for an hour and ten minutes. That is a long time to hold up an arm. So somebody made one, out of deal, on a post, with a rope to it.\n\nIt is as large as a door, and it has a cuff. "TWO PULLS, GOODBYE. ONE PULL, COME BACK." The rope for goodbye is new. The other has never been changed. It has been worn so thin, right through the middle, that it is hanging by three threads.',
        choices: [
          may('Two pulls', 'It goes over, and back, with a groan that one hears down to the harbour. There is no ship. But a long way out, where the sky begins, something small and white goes over, and back.', [aura('blessed_long'), reveal(4, 1400)]),
          may('One pull', 'You take it very gently, above the thin place. Somebody comes. It is not the one that anybody was thinking of.', [foes(['cinderlands:ash_kite', 'cinderlands:ash_kite', 'cinderlands:ash_kite'], [coins(1.2), gear('uncommon')], 'They had taken it for one of themselves. You have spliced the rope. It took an hour and ten minutes.')], { note: 'It is only three threads' }),
          may('Mend the cuff', 'Two buttons are missing. You have one. You sew it on where one would see it from out there.', [coins(0.5), aura('rested')]),
        ],
        after: 'The rope for "come back" is a new one. It has been worn already, a little, in the middle.',
      }),
      text('Thursday', {
        place: 'left_tents', thing: 'f_strongbox',
        text: 'The office opens on Thursday. It says so on the shutter, in good brass. Tickets are bought in advance. Most of them have bought theirs in advance, and have had them for years, in a tin.\n\nThe queue has grown a stove, and two marriages, and a school. The first in it is a man with a bag on his knees. It is Thursday. He knows that. He is looking at the shutter, and it is quite plain that he is the only thing that is holding it shut.',
        choices: [
          may('Knock at the shutter', 'It goes up by a hand. There is somebody in there, with an eyeshade. He looks at you, and past you, along all of them, and nobody moves. "Next Thursday, then," he says, not unkindly, and lets it down again.', [aura('blessed_long'), reveal(3, 1000)]),
          may('Buy a ticket', 'He has got one over, says the third in the queue, in a low voice, and his cousin has got a cudgel.', [foes(['cinderlands:slagjack', 'cinderlands:slagjack_slinger'], [coins(1.2), gear('uncommon')], 'It was quite a genuine ticket. It is for eleven years ago. You have found it a place on the wall, among the others.')], { note: 'It is very cheap' }),
          may('Hold his bag for a while', 'He does not let go of it at first. Then he does. He stands up, and stretches, and goes round the tent once, and when he comes back he has got some colour. "It\'s only pyjamas," he says.', [aura('rested'), coins(0.6)]),
        ],
        after: 'The man at the front has gone. His bag is still there, keeping his place.',
      }),
    ],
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
        choices: [may('Take a crooked one', '"Mind," he says, "it leaks." It does, and yet it is never empty. You drink from it, and you put it back with the others, because you see that it does not like to be on its own.', [heal, aura('blessed_long')], { again: 30, open: true }), may('Ask why crooked things upset him', 'He takes his hands off the wheel, and what was on it falls down. "Of that," he says. He gives you something the boy had made for him: straight, beautiful, not a mark on it. "I never liked it," he says.', [gear('uncommon')])],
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
      text('Three Hundred and Twelve', { text: 'It is a list, on a slab, and it goes on round the back. At the end: "AND THE GARRISON, WHO STAYED TO DIG." One name has been cut out again with a chisel, very recently, and beside it: "Not dead. Out at the time."', kin: { who: 'cinderlands:ruta', word: 'I did that. With a borrowed chisel. I know that it is not allowed.\n\nThey had put me on it, because I ought to have been there. I was out. I had gone to borrow an egg. Every year they read them all out, and when they get to me I say "Here," and people look at one another. Eleven years.\n\nDid it look all right? You could still see that there had been a name? Yes. Good. I would not want them to think that I had not been one of them. Take this. It was in the house, and I was not.' } }),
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
