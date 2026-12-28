import { aura, coins, foes, gear, goods, heal, hurt, lore, luck, may, reveal, text } from '../write.ts';

/** The Elderwood: nothing here belongs to anybody, it is only lent. The Host has come to measure it for planks. */
export const ELDERWOOD_FINDS = lore({
  region: 'elderwood',
  boons: ['barkskin', 'rested', 'might', 'blessed_long'],
  sets: [
    {
      id: 'elderwood_survey', name: 'A Survey of Standing Timber', kind: 'page',
      blurb: 'The Host sent a man to count the trees. He was good at it, and he had a little hammer. He sent a report every day, to begin with.',
      parts: [
        'To the Quartermaster. I have the honour to report that I have counted the first acre. 41 trees, all sound. I have marked them with the hammer. A squirrel followed me all day, and made what I can only call remarks.',
        'To the Quartermaster. Second acre, 38. When I went back to the first to check my figure there were 42. I will put it down to the light.',
        'To the Quartermaster. I have to report 44 in the first acre. None of them is a young tree. The new ones have my mark on already. I have asked my assistant whether this is a joke. He says that he thought it was mine.',
        'To the Quartermaster. My assistant has gone home. He left a note to say that he had seen a tree take its hat off. I did not know that he drank. There are 51, and they stand rather closer round the tent.',
        'To the Quartermaster. I would like to be sent another hammer. I know where mine is. I would rather not say how high up.',
        'To whoever reads these. I had a long talk with one last night, about boards. I said, it is nothing personal. It asked me what I was made of. I told it. It said that it could use some of that too, and it was nothing personal.',
        'I do not count any more. They count. I am one, they tell me. It is very restful to be a small number.',
        'To the Quartermaster, from the assistant. I went back for him after all. I found the tent, and his boots in it, side by side. There are 52.',
      ],
      whole: 'Eight reports. You look round. The tree you have been leaning on to read them has a mark on it, about as high as a man would reach with a little hammer. It is on the inside of the bark.',
      gives: [coins(1.5), gear('rare', 'back')],
    },
    {
      id: 'elderwood_roots', name: 'Names Under the Moss', kind: 'stone',
      blurb: 'People here take the name of the tree they live in. Before that they had stones. If you scratch the moss off, they will tell you who asked whom to dinner first.',
      parts: [
        '"We came in out of the rain. The tree said nothing. We took that for a yes."',
        '"The rain has stopped. We have not gone. We have begun to feel that we ought to do something about the washing up."',
        '"Today it dropped a branch on Uncle. The branch was exactly as long as the hole in the roof. We have talked about it, and we think that it was a present."',
        '"We asked, what do we owe you? It took eleven years to answer. It said: company."',
        '"Uncle has died, and the tree has put out one yellow leaf, on his side. It is June."',
        '"Whoever comes after: say good morning. That is all the rent there is. If anybody tells you that there is more, he is not from the tree."',
      ],
      whole: 'You say good morning, aloud, feeling something of a fool. Nothing happens for a while, and then a leaf comes down and settles on your shoulder like a hand.',
      gives: [coins(1.2), gear('rare', 'trinket')],
    },
  ],
  yields: {
    herb: [{ id: 'lungmoss', name: 'Lungmoss', desc: 'It breathes. One gets used to that, they say in Thornglade.', worth: 58 }, { id: 'nightbell', name: 'Nightbell', desc: 'It only opens for people who are lost, so you must have been, a little.', worth: 62 }],
    ore: [{ id: 'amber', name: 'Tree Amber', desc: 'There is a fly in it who had plans for the afternoon.', worth: 76 }, { id: 'greenstone', name: 'Greenstone', desc: 'The roots bring it up in the spring, and look the other way.', worth: 66 }],
    fishing: [{ id: 'brownie', name: 'Shade Trout', desc: 'It has never seen the sun, and does not feel that it has missed anything.', worth: 30, eat: 0.7 }, { id: 'gudgeon', name: 'Leaf Fish', desc: 'It looks like a leaf until it is in the pan.', worth: 26, eat: 0.65 }],
    bees: { id: 'limehoney', name: 'Lime Honey', desc: 'From seventy feet up. The bees bring it down to about here, and then they cannot be bothered.', worth: 44, eat: 0.75 },
    fruit: [{ id: 'cob', name: 'Cobnuts', desc: 'You and the squirrels have an understanding. You understand that these were theirs.', worth: 20, eat: 0.55 }, { id: 'chanterelle', name: 'Yellow Caps', desc: 'These are the good ones. There is another sort that looks the same for the first hour.', worth: 24, eat: 0.6 }],
  },
  beasts: {
    old_mossback: { name: 'Mossback', title: 'Has Been Asleep', kind: 'brute', level: 17, body: 'bear', scale: 1.7, tint: ['#5f7a45', 0.5], abilities: ['e_ground_slam', 'e_maul_swipe', 'e_rend'], trophy: { name: 'A Piece of Mossback', desc: 'There are two kinds of fern growing on it, and a very small tree.' } },
    the_seamstress: { name: 'The Seamstress', title: 'Everything in Its Place', kind: 'swift', level: 19, body: 'silkmother', scale: 1.15, tint: ['#c9c2d8', 0.35], abilities: ['e_net', 'e_venom_spray', 'e_web_shot'], school: 'nature', trophy: { name: 'Unfinished Coat', desc: 'All silk, beautifully cut, with six arms. It is nearly your size.' } },
  },
  texts: {
    heart: [
      text('The Hole It Left', {
        place: 'windfalls', thing: 'f_nest',
        text: 'Every root on this heap has a hole to go with it. This hole is as long as a barn, and it is empty, and there is nothing lying beside it.\n\nWhat there is, is a row of marks in the soft ground, each of them the width of a cartwheel, a long stride apart. They go off to the north. By the fifth it had got the hang of it.',
        choices: [
          may('Fill the hole in', 'You do as much as one can with a boot. About noon there is a shadow, and a good deal of earth comes down past you, all at once, and is patted flat. When you turn round there is a tree there. There was a tree there before, you tell yourself. There are eleven hundred.', [aura('barkskin'), coins(0.3)]),
          may('Follow the marks', 'They go round in a ring and come back. It had only wanted to see what was on the other side. It did not find it, and it is not pleased that somebody has noticed.', [foes(['elderwood:windfall', 'elderwood:windfall'], [coins(1), gear('uncommon')], 'The larger one lies down in the hole of its own accord, on its left side, as it used to stand. Between the roots is what the storm had buried under it.')], { note: 'They are quite fresh' }),
          may('Lie down in it', 'It is out of the wind, and warm, and exactly the shape of something that was here for three hundred years and never once had to be anywhere. You are late for everything afterwards, and do not mind.', [aura('rested'), heal]),
        ],
        after: 'It is still empty. Somebody has put a kettle in the lee of it.',
      }),
      text('In and Out', {
        place: 'moss_gate', thing: 'f_notice',
        text: 'There is a stool on this side and a stool on that one, and a book between them on a chain. Two columns, "IN" and "OUT," two different hands, three hundred years of it.\n\nThe last page has only one line. On the left it says: "In: 1." On the right, beside it, in the other hand: "No. Out: 1."\n\nBoth of the stools have been knocked over.',
        choices: [
          may('Sign under "In"', 'You go through. It is a wood on the other side as well, but the birds have stopped, politely, as they do when somebody has come home. All day long nothing that you meet asks what you are doing here.', [aura('rested'), reveal(3, 900)]),
          may('Sign under "Out"', 'You go through. It is very much the same wood. You feel at once that you have left something on the stove. When you put your hand in your pocket to be sure of your key, there is somebody else\'s in it, on a good ring.', [gear('uncommon', 'ring')]),
          may('Walk round it', 'There is no wall. There never was one. You go round the left pier with your hands in your pockets, and three hundred years of gatekeepers get up from wherever they had been lying.', [foes(['elderwood:emptied'], [coins(1.2), gear('rare')], 'When it is over you pick up both the stools, and set them side by side, on the same side. It took you a while to decide which.')], { note: 'It is not as if anybody could stop you' }),
        ],
        after: 'The stools are side by side. In the book it says, across both columns: "Come and gone."',
      }),
      text('The Fifth Night', {
        place: 'burning_ground', thing: 'f_dice',
        text: 'The stool has one leg, so that whoever goes to sleep on it falls off. Whoever sat here has not fallen off. He has sat through the first night, the second, the third and the fourth, with his eyes open, and there is moss on his shoulders.\n\nOn the ground he has scratched what he was telling it, so as to stay awake. It is mostly about a girl called Dorrit. It ends in the middle of a sentence.',
        choices: [
          may('Take the fifth night', '"Go on," says the clamp, about two in the morning, very low, the way a fire talks. You do not know how it went on. You make it up. She said yes, there was a boat, it had blue shutters. In the morning the charcoal is the best there has been in years, and he has gone home.', [coins(0.9), aura('rested')]),
          may('Wake him', 'You touch his sleeve. He does not move. The tapping does, that you had taken for the wood cooling.', [foes(['elderwood:deathwatch', 'elderwood:deathwatch'], [coins(0.9), gear('uncommon')], 'They had been keeping him company, in their way. "Is it done?" he says, and falls off the stool, and sleeps until Thursday.')], { note: 'There is a ticking' }),
          may('Look what is burning', 'You open it a hand\'s breadth. Under the turf there is a smooth place on the wood, with moss glued over it, and under the moss a hole, as round as a coin. That was never a windfall. You put the piece in your bag. Somebody ought to see it.', [reveal(4, 1100), coins(0.4)]),
        ],
        after: 'The stool is lying on its side. That is as it should be.',
      }),
      text('Paid by the Belt', {
        place: 'ringed_acre', thing: 'f_notice',
        text: '"RATES. Oak, 4 copper the belt. Beech, 3. Under two spans, nothing. NOT TO BE FELLED. They fall by themselves, about the third year, and then it was the wind."\n\nThe axe is in the block, good as new. The last tree has a belt that goes only half of the way round. He had stopped, and laid down his coat, folded, and walked off. His wages are still in the pocket.',
        choices: [
          may('Bridge the half that is cut', 'You know how, or you have seen it done: green twigs, thin end up, bark over the bark. It takes nine. When you press in the last one something goes up past your fingers, cold and quick, and keeps on going up for quite a long time.', [aura('blessed_long'), coins(0.3)]),
          may('Take down the rates', 'They come out of the tents. It is not as if they minded about the paper, they say. It is only that one would have to write it out again.', [foes(['elderwood:ringer', 'elderwood:bark_stripper'], [coins(1), gear('uncommon')], 'On the back of the rates is a list of the streets in Dawnhold that will be lit by spring. There are a great many. It is a nice clear hand.')], { note: 'They are at supper' }),
          may('Send him his wages', 'There is an address on the pocket. A carter takes them. What comes back is a hat full of cobnuts and no letter, and pressed into the bottom of it a leaf, quite green.', [goods('stew', 1), gear('uncommon', 'back')]),
        ],
        after: 'The axe is still in the block. Something has begun to grow out of the handle.',
      }),
      text('Laid for Two', {
        place: 'deep_fern', thing: 'bench',
        text: 'A slab for a table, with a cloth of moss that has been brushed. Two cups, two plates, and a dish with a leaf over it.\n\nAll the way here the ferns had something behind them. It went when you went, and stood when you stood, at about the length of an arm. On the farther side of the table a second place has been trodden down, and it is very large.',
        choices: [
          may('Sit down, and say "After you"', 'The ferns opposite part, a little, and a chair that is not there creaks. You are passed the salt. Nobody speaks. It is trout, and it is very good. When you look up from it the other plate is clean as well, and you have a whole wood behind you for the rest of the day.', [heal, aura('might')]),
          may('Look under the leaf', 'One does not look under the leaf before everybody is sitting. You were never told that, and it is being explained to you now.', [foes(['elderwood:moss_bear'], [coins(1), gear('uncommon')], 'It had got out the good cups, too. You wash them. It is the least that you can do.')], { note: 'It does smell of trout' }),
          may('Put something of yours in the dish', 'You leave it half of your bread and go. After sixty paces something is laid across the path in front of you, wet, still flapping, the way a cat would do it. Next to it lies what was inside of the last one.', [goods('stew', 2), coins(0.5)], { costs: { goods: { bread: 1 } } }),
        ],
        after: 'The cups are upside down on the cloth. There is one more of them than there was.',
      }),
      text('The Rake', {
        place: 'greenfall', thing: 'f_basin',
        text: 'It leans on a heap that comes up to your knee. The handle has been worn through twice and mended twice. On it are cut the names of the people who have had it, one under the other, forty-one of them, and the last is "Perkin, till Michaelmas."\n\nMichaelmas was some time ago. The leaves come down at the pace at which they always come down.',
        choices: [
          may('Rake for an hour', 'You get a patch clear, about as big as a tablecloth. Underneath there is a floor, tiles, blue and white, with a pattern that goes on under the leaves in every direction. Then it is covered again. You had very nearly seen what it was a picture of.', [coins(0.6), reveal(3, 900)]),
          may('Cut your name under Perkin\'s', '"Oh, thank goodness," says a small round man, and gets out of the heap, and shakes himself, and gives you his gloves, and is over the hill before you can ask until when.', [gear('uncommon', 'hands'), aura('might')]),
          may('Look up', 'You look for the tree. You have a stiff neck by the time that you see it, and it is none that you know, and it had been trying not to be noticed. So had all that lives in it.', [foes(['elderwood:lamp_moth', 'elderwood:lamp_moth'], [coins(1), gear('uncommon')], 'You have lost it again. You could swear that it was just there. In your hood is a leaf as long as your arm, and it is still warm.')], { note: 'It must come from somewhere' }),
        ],
        after: 'The rake leans on the heap. The patch you cleared is under there somewhere.',
      }),
      text('Net, Gross and Tare', {
        place: 'spill', thing: 'f_strongbox',
        text: 'They weigh every barrel before it goes on board. "FISH OIL," it says on the lids. Mossmouth has not landed a fish since spring.\n\nThe scale is honest. It is the third column in the clerk\'s book that is odd. Net, gross, and then, in quite another hand, very small: "What it had been." Oak, two hundred and six. Oak, ninety. Lime, three hundred and forty, "and it had a swing on it."',
        choices: [
          may('Weigh one, and write it in', 'You do not know what to put in the third column. You hold your ear to the wood. "Beech," you write, "a hundred and seventy, and owls." The clerk comes by, reads it, and shuts the book very gently. He pays you what he has been putting by for his own passage.', [coins(1), aura('rested')]),
          may('Pull out the bung', 'It comes out slowly, and it is the colour of a good afternoon. All of it comes out. Then it stands up.', [foes(['elderwood:quick_resin'], [coins(1), gear('rare')], 'It ran off towards the trees, what there was left of it, and not down to the sea at all. There is something lying in the empty barrel that had been in there since before there was a Company.')], { note: 'It is quite warm' }),
          may('Change the lids about', 'It takes no time. By spring a street in Dawnhold will try to light its lamps with herring. You would give something to be there. Somebody from Mossmouth has been watching you, and he would as well, and does.', [coins(0.8), goods('stew', 1)]),
        ],
        after: 'Today\'s column has a line in it for every barrel. There are a great many owls.',
      }),
      text('The Blank One', {
        place: 'named_wood', thing: 'f_ribbons',
        text: 'It stands at the end, where the two rows come together. Its disc has been polished until it is as thin as a leaf, and there is no name on it.\n\n"For somebody who will want one," said the woman with the spade, when you asked. "We always have one ready. It would be dreadful, wouldn\'t it, to be new, and have to wait."',
        choices: [
          may('Hang something on it for somebody', 'You think of a person. You need not say who. There is a bit of ribbon in your pocket that you had been keeping for no reason, and that turns out to have been the reason. The leaves go over quietly, all the way down both the rows.', [aura('blessed_long')], { again: 60 }),
          may('Wipe the discs', 'There are thirty-eight, and you read every one of them aloud as you go, because it seems wrong not to. "Present," says nobody. At the last one a small tin box has been pushed out between two roots, as one pushes a plate across a table.', [coins(0.7), gear('uncommon', 'trinket')]),
          may('Look for the tap', 'There is one in the back of it, low down, where a person would not look. They had not even waited until somebody was under it. The man who comes round with the pail takes his hat off, and then he sees your face.', [foes(['elderwood:tapper', 'elderwood:tapper'], [coins(1), gear('uncommon')], 'You take out the tap, and close the hole with your thumb until it has stopped. It takes about as long as it would with a child.')], { note: 'The bark is wet behind' }),
        ],
        after: 'The disc is still blank. Somebody has given it another polish.',
      }),
      text('Where One Is Missing', {
        place: 'rent_table', thing: 'f_basin',
        text: 'Three hundred spoons, in order of size, from the one for salt to one that you could dig with. Every one of them is from a kitchen in Rootholm. Every one of them is so clean that you can see the sky in it, upside down.\n\nIn the second row, tenth from the left, there is a gap. The dust has been swept out of it. A great many small feet have stood here, and looked at it.',
        choices: [
          may('Put your own spoon in it', 'It is too long by a finger. They have moved the whole row along by a finger before you have straightened your back, and nobody has made a sound. Something the size of a cat, with a light in it, holds out to you a receipt. It is a twig. It is bent double.', [aura('barkskin'), gear('uncommon')], { costs: { coins: 0.2 } }),
          may('Take one, to make a second gap', 'You have hardly got it up your sleeve when all the lights come on.', [foes(['elderwood:landlord', 'elderwood:small_change'], [coins(1.1), gear('uncommon')], 'You put the spoon back. The small ones that are left stand round and watch you do it, and one of them moves it over by the breadth of a hair.')], { note: 'Nobody is looking' }),
          may('Count them', 'It comes to two thousand, if a teaspoon is ten and a ladle a hundred, and if you had been told that somebody had taken two thousand of something. You have. It is not a collection, then. It is a bill.', [reveal(4, 1000), coins(0.4)]),
        ],
        after: 'There is no gap in the second row. There is one in the third.',
      }),
      text('Call the Next Witness', {
        place: 'ivy_court', thing: 'f_carved',
        text: 'You had only meant to look round. But you have come in between the railings, and that is where the witness stands, and it has got very quiet.\n\nThe jury are twelve stones, and they had been leaning, and are not leaning now. Up on the bench there is nothing but roots and ivy. All the same somebody clears his throat, and it takes the whole of the hill to do it.',
        choices: [
          may('Tell the truth', 'You say what you know. You say who signed, and for how many, and that everybody had been hungry, and that your own coat has wooden buttons. It is not a long statement. "Thank you," says the ivy. Nobody has ever said it like that before.', [aura('might'), reveal(4, 1100)]),
          may('Refuse to say anything', 'You are within your rights. Contempt is within theirs.', [foes(['elderwood:distrainer', 'elderwood:landlord'], [coins(1.1), gear('rare')], 'The last of them, before he goes out, writes down your name, and that you may go. He writes "for now" as well, but he has very small handwriting.')], { note: 'They have a bailiff' }),
          may('Speak for the other side', '"My lord," you say, "they ate that winter." It is out before you know it. One of the twelve falls over, slowly, on its face. There is a recess. When you come out from behind the arch a sack of something has been left on the step, for costs.', [coins(0.9), gear('uncommon', 'neck')]),
        ],
        after: 'Eleven of the stones stand straight. The twelfth is still thinking about it.',
      }),
      text('The One That Does Not Weep', {
        place: 'weeping_rows', thing: 'f_notice',
        text: 'Forty by forty, and a tap in each, and a tally board at the end of the row. "Row 9, tree 31," it says, and then a nought for every day since they put the tap in. Under that, "Deeper." Under that, "Deeper." Under that somebody has written, "It is laughing at me," and the foreman has written, "Trees do not," and there the board stops.',
        choices: [
          may('Listen at number 31', 'You put your ear to it. Somebody is in there, humming, with his boots off, by the sound of it, and he has quite a good fire. "They will be here till spring," he says. "I have got plenty in." A small door that you had taken for a knot is open by the breadth of a hand.', [heal, luck([2, 'He gives you what he has just taken out of the pan.', goods('stew', 2)], [1, 'He gives you a jug with a cloth on it. It is for when it gets dark, he says, and that it does.', aura('blessed_long')])]),
          may('Pull the tap out', 'It is in up to your elbow. When it comes, it comes with a noise that everybody hears who is paid to.', [foes(['elderwood:tapper', 'elderwood:company_shot'], [coins(1.1), gear('uncommon')], 'You go along the whole of row nine while you are about it. It does not take as long as one would think, once one has got into the way of it.')], { note: 'The foreman is just over there' }),
          may('Chalk up a good day', 'You write "40 gallons" and sign it with a squiggle. They will leave number 31 alone for a week, and dig up half of the row to find out what it has got that the others have not. There is a bonus. You collect it. It has a squiggle to be collected against.', [coins(1)]),
        ],
        after: '"31," it says. "Closed for repairs." You do not know the hand.',
      }),
      text('Somebody Listening', {
        place: 'speaking_stones', thing: 'f_basin',
        text: 'You lay your ear against the first, as they had told you, and it is the sea. You lay it against the next, and that is not the sea. That is the noise that somebody makes who is holding his breath so as not to miss anything.\n\nAll nine of them have turned towards the middle, and the middle is where you are.',
        choices: [
          may('Tell them something you have told nobody', 'It is not a big thing. You had carried it for so long that you had taken it for a part of you. The stones do not say a word. That is what they are for. Going down, you feel the way one does without a rucksack.', [aura('rested'), aura('blessed_long')], { again: 60 }),
          may('Tell them a joke', 'It is the one about the miller. For a while there is nothing. Then, from quite a long way off, and under your feet, and for much longer than it deserves, somebody laughs, and all that had been roosting in the hill comes out.', [foes(['elderwood:hollow_bats', 'elderwood:hollow_bats'], [coins(1), gear('uncommon')], 'Every now and then, for the rest of the evening, one of the stones says "Miller," quite softly, and sets off the others.')], { note: 'It is the one about the miller' }),
          may('Ask them what they have heard', 'Everything, it turns out. You get about a minute of it: a cart, a christening, two men burying something and one of them counting the paces. You write down the paces.', [reveal(5, 1200), coins(0.4)]),
        ],
        after: 'They have turned away, a little, as people do who have been told something. The second on the left is still listening.',
      }),
      text('By the Yard', {
        place: 'silk_water', thing: 'crates',
        text: 'It is a very good shop. The bolts lie in order of width, the corners are square, there is a brass measure let into the edge of the table. There are only two things about it. There is nobody to serve you, and all the goods are bandages.\n\nThe ones at the back are done up already, by the size. A card hangs on every parcel. "Better," say the cards. "Better. Better. Nearly."',
        choices: [
          may('Buy a yard', 'You lay down your money. It is measured, twice, over nothing, by nothing, and cut, and folded, and tied with a red thread. You put it on a place that has been hurting since you were twelve years old. You had forgotten that it did not always.', [heal, aura('blessed_long')], { costs: { coins: 0.2 } }),
          may('Open the one marked "Nearly"', 'He is pink and rested, and he has been told not to talk. He points. Matron is coming, he points, with both hands.', [foes(['elderwood:stitcher', 'elderwood:bobbin', 'elderwood:bobbin'], [coins(1.1), gear('uncommon')], '"Six weeks," he says, when you have got him to the road. "Not a day\'s work, and three meals. I am not saying that I would have stayed." He looks back, twice.')], { note: 'It said "Nearly"' }),
          may('Straighten the bolts', 'One of them was out by a thread. You could not have left it. When you step back there is a needle in your lapel, bone, with an eye you can hardly see, and you did not put it there. You are being told that you have good hands.', [gear('uncommon', 'hands'), coins(0.3)]),
        ],
        after: 'The bolts are square. On the last parcel but one the card now says "Discharged."',
      }),
      text('Washing Day', {
        place: 'moth_lofts', thing: 'f_ribbons',
        text: 'They hang on all seven floors, folded lengthwise, and turn a little in the draught. If you did not know, you would think that somebody large had a great many grey shirts.\n\nBelow stands a basket with pegs in it. There is a slip of paper under the pegs: "In before the dew, please. They get so heavy. I cannot manage the ladder now."',
        choices: [
          may('Take them in', 'You go up with the basket, floor by floor. They are as light as breath, and you lay them over your arm, and they let you. You are at the fourth before one opens an eye. It looks at you, and shuts it. At the bottom there is a cup of something hot, and it is still too hot to drink.', [aura('rested'), coins(0.6)]),
          may('Shake one out', 'One does that, with shirts.', [foes(['elderwood:lamp_moth', 'elderwood:lamp_moth', 'elderwood:lamp_moth'], [coins(1.2), gear('uncommon')], 'You sneeze silver for a week. It does not wash off, and in the dark it is really rather becoming.')], { note: 'It has a crease' }),
          may('Leave a light at the foot of the ladder', 'You would have thought that they would all come down to it. They do not. They wait. An old woman comes along the path in her stockings, looks up, and says, "Oh, that is much better, now I can see who is missing." It is number eleven. She tells you where he goes.', [reveal(4, 1100), gear('uncommon', 'back')]),
        ],
        after: 'They are all out again, and the basket is empty. It is a good drying day.',
      }),
      text('Count the Rings', {
        place: 'stumps', thing: 'f_strongbox',
        text: 'You begin at the edge. Three thin ones, that was the three dry years. A fat one, that was the year your mother was born. A black one. You are at a hundred and ninety, and you have not got as far as your hand is broad.\n\nIn the very middle there is a hole, no bigger than a walnut. It had been round something. Now there is a draught coming out of it.',
        choices: [
          may('Count to the end', 'Six hundred and eleven. You say it aloud, as somebody ought to know. In Rootholm, when you tell them, a man goes and fetches a book, and turns back, and back, and shows you a line. "Planted, one acorn," it says. "Hoping for the best."', [coins(0.6), aura('rested'), reveal(2, 900)]),
          may('Look into the hole', 'It is dark in there, and it goes down farther than the roots do. You have the feeling that one gets on a doorstep when somebody is standing just behind the door. Then the draught stops, because something is in the way of it.', [foes(['elderwood:stump_light', 'elderwood:stump_light'], [coins(1.1), gear('rare')], 'You put your thumb over the hole until it is quite quiet, and then a stone, and then a second stone on the first.')], { note: 'It is only a small hole' }),
          may('Push an acorn into it', 'You have one in your pocket. Everybody has, by the time that they have got here. It fits as if it had been measured. You feel silly, and stand there, and nothing whatever happens, and then for a good while you go on standing there.', [aura('blessed_long')]),
        ],
        after: 'There is a green thing in the middle, as long as a finger. It has two leaves, and holds them like somebody who is balancing.',
      }),
      text('It Is Just Over There', {
        place: 'sea_stones', thing: 'f_basin',
        text: 'Seven stones, each with a mouth, and all of them open, and one can hear the tide go in and out of them. "Come in," says the one in the middle, "sit down, we have such a view," and it does not mean you. It has been saying it to the sea, twice a day, since before there was anybody to overhear.\n\nThe sea has been getting nearer. It is an ell a year, they say. It is shy.',
        choices: [
          may('Answer for the sea', '"I should love to," you say, in as deep a voice as you have, "only I have not a thing to wear." There is a silence. Then all of the seven begin to talk at once, and you go away on tiptoe. You would not wish to be there when it comes out, but you have never heard anybody so happy.', [aura('blessed_long'), coins(0.3)]),
          may('Reach in', 'It is wet, and goes a long way back, and there are teeth, but they are shells. Behind the shells is all that people have ever put in there to be told their fortune. Somebody lives on the interest.', [foes(['elderwood:rain_toad', 'elderwood:hollow_bats'], [coins(1.3), gear('uncommon')], 'You leave it one copper, for your own fortune. "Yes," says the mouth, after a time, "but not the way you think."')], { note: 'It is a very old mouth' }),
          may('Carry a cup from the mouth down to the sea', 'It is farther than it looked. You pour it in at the edge, and feel that you have delivered a letter. When you turn round there is a bottle at your heels that had not been there, and in it is an answer, but it is in waves.', [reveal(5, 1300), gear('uncommon', 'neck')]),
        ],
        after: '"Such a view," says the one in the middle. It has an oyster on its lip.',
      }),
      text('Not at Home', {
        place: 'swallowed_tower', thing: 'f_bell',
        text: 'There is a bell pull beside the door, and it goes in under the bark, and up. Beside it is a brass plate that the oak has already got by one corner: "DR. AMORY SLACK. ASTRONOMER. NO HAWKERS."\n\nYou pull. A long way overhead something tinkles. The lit window opens, and closes again. "He says to tell you that he is not at home," says a voice, "and that he has not been for ninety years, and kindly mind the step."',
        choices: [
          may('Ask what he is looking at', 'There is a scuffle. "Well, he cannot see a thing, can he, there is a *tree*," says the voice, quite altered. "Every night. Leaves. I have charted every one of them. Do you know that there is one that *moves*?" It goes on for some time. Afterwards a rolled chart comes down on a string.', [reveal(6, 1400), aura('rested')]),
          may('Pull it again', 'You ought not to have. It is connected to more than the bell, by now.', [foes(['elderwood:emptied', 'elderwood:hollow_bats'], [coins(1.2), gear('rare')], '"There," says the voice, when the leaves have stopped coming down. "Now you have woken *it*." The window shuts, and a purse is thrown out of it, for the breakages.')], { note: 'He is in. You saw him' }),
          may('Leave a card', 'You write your name on a piece of bark and push it under the door. In the evening it comes back, by owl. "Dr. Slack regrets," it says. "Thursday?" There is something with it to be going on with.', [gear('uncommon'), coins(0.3)]),
        ],
        after: '"HE IS WORKING," it says on the door. The ink is quite fresh.',
      }),
      text('Notice to All Hands', {
        place: 'heart_ground', thing: 'f_notice',
        text: '"KINDLY do not whistle in the Tree. KINDLY stamp your boots before going in, and on coming out. The Company is not aware of any humming. Hands who hear their name called from below are KINDLY requested not to go and look, as it only encourages it."\n\nUnderneath there is a list for signing. The first forty have signed on the line. After that they have signed lower and lower, as if the paper had been sinking.',
        choices: [
          may('Whistle', 'It is only a few notes. In the root of the tree, a long way in, something takes up the tune, and does it better, and knows the second verse. All the men on the ground have put down what they were carrying.', [foes(['elderwood:cooper', 'elderwood:lampman'], [coins(1.3), gear('rare')], 'The rest of them have gone, and have left the pay chest standing. It has stopped, in there. It would like to know how it ends. You do not know how it ends.')], { note: 'KINDLY do not' }),
          may('Stamp your boots', 'You do it properly, left and right, on the root as on a doormat. It is quiet. Then, from below, you hear somebody else stamp his, left, and right, and come one step up. You have good manners and good legs, and you use both of them.', [aura('barkskin'), reveal(4, 1100)]),
          may('Write a notice of your own', '"All hands may go home," you write, "with pay," and sign it the way that they do, with a flourish. You are over the hill before the first of them has read as far as "home." The second of them shakes hands with the tree. The third shakes hands with you, and there is something in it.', [coins(1.2)]),
        ],
        after: 'The notice has been put up again. Somebody has added, "and kindly do not answer."',
      }),
      text('The Last But One', {
        place: 'dim_edge', thing: 'marsh_lantern',
        text: 'The bench looks north. There is nothing there to look at, that is the point of it: the trees go on, but the daylight does not. Somebody has sat here often enough to wear the plank down. On the arm of it, one under the other, he has cut how many lamps he could still see. "Nine. Nine. Eight. Eight. Six."\n\nSomebody has hung a cloth over the last of them. Under the bench is a can. There is oil in it for one lamp.',
        choices: [
          may('Light the nearest', 'It does not want to, and then it does. Seven. It makes a round place in the dark, not large, about the size of a kitchen. All the way back you have it behind you, and it is a surprising thing to have.', [aura('blessed_long'), coins(0.4)]),
          may('Take the cloth off the last', 'Somebody had not wanted to look at it any more, and it was not the lamp. It has been standing quite close, with its hands folded, waiting to be able to see you too.', [foes(['elderwood:thin_shade', 'elderwood:dusk_stalker'], [coins(1.3), gear('rare')], 'You put the cloth back. It is a kitchen cloth, with a blue border, and the name of somebody\'s house in Rootholm in the corner.')], { note: 'It is only a cloth' }),
          may('Sit down for a while', 'You had meant to watch it. It is very restful. You count the lamps, and make it seven, and then somebody sits down beside you, to the left, and makes it seven as well, out of the corner of your eye. "Good," he says. "Two of us have got it, then." When you look round there is his coat.', [gear('uncommon', 'back'), aura('shaken')]),
        ],
        after: '"Seven," it says on the arm of the bench, in your own hand. Below that it says "Seven" again, and you have not been here since.',
      }),
    ],
    wagon: [
      text('Saw Wagon', { says: 'Forty two-handed saws in greased paper. The horses have been unhitched and are eating ferns nearby. As for the men, there are forty new saplings round the wagon, in two rows, standing up very straight.' }),
      text('Lamp Oil Wagon', { says: 'By some accident every barrel has been drilled, from below, by something with small teeth and a grudge. The strongbox was under the driver. He has taken the seat with him.' }),
    ],
    courier: [text('Courier, Wrapped', { says: 'He hangs at about head height, done up like a parcel, with his boots sticking out. Whoever lives here does not eat paper. His last order is to find out what happened to the last courier. You look a bit further along the branch.', gives: [coins(0.45), reveal(3, 1100)] })],
    hollow: [
      text('Between Two Roots', { says: 'The tree has grown round it, as one closes a hand. You wait. You say please. It would be a lie to say that the root moves, but you do get the box out.', gives: [coins(0.35), gear('uncommon')] }),
      text('Rabbit Hole, Large', { says: 'It goes down further than any rabbit has business to. There is a small table, laid for four, and a biscuit tin. You take the tin. You put the lid back on the jam.', gives: [coins(0.65)] }),
    ],
    view: [
      text('A Hole in the Leaves', { says: 'There are not many places where one can see out. People from Rootholm come here once a year, look at the sky, say that it is very big, and go home.' }),
      text('Leaning Trunk', { says: 'It fell against its neighbour two hundred years ago and has been leaning there ever since, like a man at a bar. You walk up it. The whole wood goes past underneath, breathing.' }),
    ],
    shrine: [
      text('The Lamp in the Bole', { says: 'Somebody has cut a small door in the bark and put a lamp behind it. They asked first. You can tell, because it has not healed over.' }),
      text('The Good Morning Stone', { says: 'One says good morning to it. That is the whole of it. It is worn quite hollow with good mornings, and yours goes in with the rest.' }),
    ],
    spring: [text('Root Water', { says: 'It drips out of the end of a root, a drop at a time, into a stone somebody has hollowed. One has to wait until there is enough. By then one has generally stopped being thirsty, and in a better mood.' })],
    notice: [text('Felling Notice', {
      text: '"BY ORDER. All trees marked with a white hand are to be felled. All persons living in trees marked with a white hand are to be out by Tuesday." The post is a sapling. It has been told to hold this up, and it has started to grow leaves over it.',
      choices: [
        may('Help the leaves along', 'You fold a few of them over it. By next week it will only be a tree. Something above you says "Hm," a long way up, and drops you a present, rather hard.', [coins(0.3), gear('common')]),
        may('Wash the white hands off the trees', 'It takes an hour, a hatful of water and a sleeve. At the ninth tree you hear them coming back with the pot.', [foes(['@man', '@man'], [coins(0.5)], 'You use up what was left in their pot on their own wagon. It is a small thing, and they will be days explaining it.')]),
      ],
    })],
    hermit: [
      text('The Man in the Wrong Tree', {
        text: '"I got the letter on a Monday," he says. "It said, come home, we have kept your tree. So I came home. This is not my tree. I have been here for a year, and it has been so nice about it that I do not know how to say it."',
        who: { name: 'Linden, Properly Ash', title: 'In the Wrong Tree', look: 'folk_carter' },
        choices: [may('Tell him that the tree knows', 'You both look at it. It drops a nut on his head, quite gently. "Oh," he says. He gives you what he had packed for the journey.', [gear('uncommon')]), may('Sit under it for a while', 'It is not your tree either. It does not seem to mind at all.', [aura('rested')], { again: 30, open: true })],
      }),
      text('Grandmother Quiet', {
        text: 'She puts a finger to her lips. After some time she takes it away again, and says, "It was going to say something. It has been going to since Thursday. You have to be here, or it will think that nobody wants to know."',
        who: { name: 'Grandmother Quiet', title: 'Listening to an Oak', look: 'folk_huntress' },
        choices: [may('Listen with her', 'It takes until the light goes green. What it says is not a word. But you do know, afterwards, where one or two things are.', [reveal(5, 1200)]), may('Bring her nuts, so that she can stay', '"Cobs," she says, "how lovely," and does not look away from the oak. She pushes something towards you with her foot. It was somebody\'s who could not wait.', [gear('uncommon')], { costs: { goods: { 'elderwood:f_cob': 4 } }, note: 'Four Cobnuts' })],
      }),
    ],
    tinker: [text('Nothing Made of Wood', {
      text: '"I had a chair on the cart the first time I came here," she says, "and they all stood round it with their hats off. So now it is tin. Tin, glass, wool, and whatever this is." She holds it up. Nobody knows.',
      who: { name: 'Fenella Tin', title: 'Tin, Glass, Wool', look: 'folk_peddler' },
      choices: [
        may('A draught in a tin flask', '"Do not leave it in the sun," she says, and you both look up, and laugh.', [goods('potion', 2)], { costs: { copper: 80 }, again: 20, open: true }),
        may('Something with no wood in it', '"The handle is bone," she says. "Bone they do not mind. They say it is honest."', [gear('uncommon')], { costs: { coins: 0.9 } }),
        may('Whatever this is', 'It hums when you point it at certain things, and it stops when you point it at others. You go round once with it, and give it back.', [reveal(5, 1300)], { costs: { copper: 30 } }),
      ],
    })],
    deserter: [text('Axeman, Retired', {
      text: '"One of them looked at me," he says. "You will say that a tree cannot look. I would have said so too. I put down the axe, and I said, right, that is me." He has built a hut entirely out of what had already fallen down, and he tells you so twice.',
      who: { name: 'Bram Two-Strokes', title: 'He Only Got as Far as Two', look: 'folk_miner' },
      choices: [
        may('Buy what he was paid in', '"They gave us the best of everything," he says, "so that we would not think." It is indeed very good.', [gear('uncommon')], { costs: { coins: 0.65 } }),
        may('Ask where the others are felling', 'He tells you where, and then, quickly, "But some of them have got children."', [reveal(4, 1300)]),
      ],
    })],
    runaway: [text('A Girl up a Tree', {
      text: '"I am not here," says somebody, fairly high up. "I am from the third house in Thornglade, and they are measuring it. They measured my bed. I bit one of them. Is he dead?"',
      who: { name: 'Girl Up a Tree', title: 'Not Here', look: 'folk_child' },
      choices: [
        may('Tell her that he will live', '"Oh," she says. You cannot make out whether that is a good or a bad oh. She throws you down what she got out of his pocket when she was at it.', [coins(0.5)]),
        may('Throw her up some bread', 'You are not a good thrower. The tree is, it turns out, a good catcher. From up there she can see everything, and she tells you, chewing.', [reveal(5, 1200)], { costs: { goods: { bread: 1 } }, note: 'A loaf' }),
      ],
      after: 'There is nobody up there, says somebody, fairly high up.',
    })],
    quarrel: [text('Neighbours', {
      text: 'His tree has put a branch in at her window. Her goat has eaten his tree. "He did it on purpose," she says, and she means the tree. "It was a bite," he says, "it has got forty thousand leaves." The goat chews.',
      who: { name: 'Hazel of the Third Beech', title: 'It Came In at Her Window', look: 'folk_farmwife' },
      choices: [
        may('The branch may stay', 'She thinks about it. "It does keep the draught out," she says. He has to give you something for the goat. You do not see why, but it is evidently how it is done.', [coins(0.4)]),
        may('The goat was right', 'The goat looks as though this had never been in any doubt. He pays. The tree draws in its branch by about an inch, over the next year or so.', [coins(0.4)]),
        may('Ask the tree', 'All four of you wait. It takes about an hour. Then something pats her on the head, through the window, very shyly. "Well," she says. "It could have said."', [coins(0.3), aura('barkskin')]),
      ],
      after: 'She has hung a lamp on the branch. The goat is on the roof.',
    })],
    riddle: [text('The Door in the Oak', {
      text: 'There is a face in the bark, with its eyes shut. Without opening them it says, very slowly:\n\n"The older I get, the more of these I have, and nobody can count them until I am dead. What are they?"',
      choices: [
        may('Rings', '"That," says the oak, "was quick." It is not used to quick. A piece of bark swings open on a hinge that nobody made.', [coins(0.7), gear('uncommon')]),
        may('Regrets', 'The oak thinks it over. "No," it says at last. "Those are the woodpeckers." It is asleep before you have thought of a second answer.', [coins(0.15)]),
        may('Leaves', '"One can count leaves," says the oak. "One only has to be patient. I have a hundred and nine thousand, and you are standing on one."', [coins(0.15)]),
      ],
      after: 'It is asleep. It snores in the bass, about once a minute.',
    })],
    snare: [text('Net in the Fern', {
      text: 'It went up when it was trodden on, as nets do, and now it hangs in a beech, and it says "Excuse me." Inside is a large, polite man with a very small bow.',
      choices: [
        may('Cut him down', 'He lands on the fern. "I set it for the Host," he says, "and then I heard somebody coming, and I hid." He shows you two others, so that you do not hide in them.', [coins(0.35), reveal(3, 900)]),
        may('Leave him up there, and wait for the Host', '"That is rather a good idea," he says. You are both very quiet. It works at the first go.', [foes(['@man', '@man'], [coins(0.5), gear('uncommon')], '"I have never been bait before," he says from above, delighted. "Is it always like that?"')]),
      ],
    })],
    grave: [
      text('Under the Smallest Tree', { text: 'It is an ash, no higher than your knee, with a collar of white stones round it, and on a strip of tin: "RUEBEN. He will be big in about eighty years."', kin: { who: 'elderwood:petra', word: 'How high is it? Show me. That much? In four years?\n\nHe was never tall. He used to stand on a crate to shave. Tanners do not get a tree, you know, they said that it was the smell. So I took one, and I planted it at night where nobody goes. To your knee. Well. He would be so pleased with himself. Here.' } }),
      text('Lamp and Boots', { text: 'A pair of boots side by side, and a lamp between them, out. "HAKE THE YOUNGER. Went north to see what had become of the last one who went north."', kin: { who: 'elderwood:jorun', word: 'You found the boots. He must have taken them off, then. He always took them off when he was going to sit down for a good long time.\n\nWas there any oil left in the lamp? None. Then he sat up with it to the end. That is all I wanted to know. That is how I brought him up. Take this, I have two of them, and there is only me.' } }),
    ],
    idol: [text('The Green Man\'s Hat', {
      text: 'Somebody has hung a hat on a stump, a long time ago, and the stump has become the sort of person who would wear it. The hat is on the ground now, with the hollow side up. People have put things in.',
      choices: [
        may('Put something in the hat', 'The stump does not nod, exactly.', [aura('barkskin')], { costs: { coins: 0.2 }, again: 60 }),
        may('Take what is in the hat', 'It is mostly acorns. It is not all acorns.', [coins(0.75), luck([1, 'All round you the wood stops, the way a room does.', aura('shaken')], [1, 'A root has you by the ankle. It lets you think about it for a while.', hurt(0.25)])], { note: 'He is only a stump' }),
        may('Put the hat back on him', 'It fits as if it had never been off. Something large and green goes through the leaves above you, that might be the wind, and might be relief.', [heal, aura('might')]),
      ],
    })],
    beast: [text('Mossback', { foe: 'elderwood:f_old_mossback', says: 'He had been lying there for so long that there was a path over him. In the hollow where he slept is all that people had dropped while they were stepping over the big green rock.', gives: [gear('rare'), coins(0.5)] }), text('The Seamstress', { foe: 'elderwood:f_the_seamstress', says: 'She had taken their measurements first. She kept the buttons in one jar, the rings in another, and the wedding rings in a third.', gives: [gear('rare'), coins(0.55)] })],
    captive: [text('An Old Man in a Cage', { who: { name: 'Old Man of the Yew', title: 'In a Cage', look: 'folk_monk' }, says: '"The cage is oak," he says. "I have been talking to it since yesterday. It would have let me out by about Friday." He pats the bars when he goes. He gives you what he has in his beard, and it is a surprising amount.', gives: [coins(0.6), reveal(2, 1000)] })],
    cellar: [text('House Without a Tree', { says: 'They cut it down with the family still upstairs. You can see where the kitchen was, it is a ring on the ground. Under the flat stone by the stove is what they were going to pay the Host with, if the Host had asked.', gives: [coins(0.4), gear('uncommon')] })],
  },
});
