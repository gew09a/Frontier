import { aura, coins, foes, gear, goods, heal, hurt, lore, luck, may, reveal, text } from '../write.ts';

/** The Sunscar: one is born owing for a cup of water. The Host has bought the debt, and is finding out what that means. */
export const SUNSCAR_FINDS = lore({
  region: 'sunscar',
  boons: ['blessed_long', 'barkskin', 'might', 'rested'],
  sets: [
    {
      id: 'sunscar_receipts', name: 'Receipts for a Cup of Water', kind: 'page',
      blurb: 'Somebody has written down one cup of water, from hand to hand, for as long as he had paper. Each time it was given away, he had it signed for.',
      parts: [
        'RECEIVED, one cup of water, by a man on foot, at the third well. He could not pay. He signs with a cross, and he owes one cup.',
        'RECEIVED, one cup of water, by a camel driver. It is the same cup. The man on foot gave it to him, as he had fallen off. He says that this makes them quits. I have to look that up.',
        'RECEIVED, one cup of water, by a dog. The camel driver holds her paw. I have written it down. It is a debt like any other.',
        'RECEIVED, one cup of water, by an officer of the Host, who took it off the dog. He refuses to sign. In forty years nobody has ever refused to sign. I do not have a form for that.',
        'RECEIVED, one cup of water, by nobody. The officer poured it out on the sand, in front of us, to show whose it was. We all looked at the place for quite a long time. The dog lay down next to it.',
        'PAID IN FULL, by forty-one people, a camel and a dog, to an officer lying on his back at noon, eleven miles from the third well: one cup of water. He has signed. His hand shook. It is a very fair signature.',
      ],
      whole: 'You put the six of them together, edge to edge. There is a ring on each where somebody has stood a cup, and it is the same cup.',
      gives: [coins(1.5), gear('rare', 'neck')],
    },
    {
      id: 'sunscar_kings', name: 'The Eighth King', kind: 'stone',
      blurb: 'There are seven doors along the Tomb Road, and seven kings. These stones have been thrown out of the road by somebody, and set up again by somebody else, further and further off.',
      parts: [
        '"HERE LIES the first, who dug the wells." That is not on any list. The lists begin with the one who put lids on them.',
        '"HE HAD no crown. He had a rope and a bucket. They asked him what he wanted on his stone, and he said, how deep it was."',
        '"FORTY ELLS." That is all there is on this one, and under it, as if it had come to him later: "and sweet."',
        '"HIS SON sold the bucket."',
        '"IF YOU ARE THIRSTY, you are standing on it." It is dug as deep as a man here, in the lee of the stone, and at the bottom it is dark, and cool, and it is wet.',
      ],
      whole: 'You let your cup down on a string. It is sweet. You have a feeling that somebody would like to be told, and so you say it out loud: "Forty ells."',
      gives: [coins(1.2), gear('rare', 'weapon')],
    },
  ],
  yields: {
    herb: [{ id: 'stoneleaf', name: 'Stoneleaf', desc: 'It drinks once in eleven years, and it never talks about anything else.', worth: 114 }, { id: 'deadnettle', name: 'King\'s Balm', desc: 'They used it for embalming. It is also good for the hands.', worth: 120 }],
    ore: [{ id: 'saltglass', name: 'Storm Glass', desc: 'Where lightning has been, and thought better of it.', worth: 140 }, { id: 'turquoise', name: 'Blue of the Doors', desc: 'It is ground up for the front doors of kings. Evil is supposed to take it for sky, and go through.', worth: 134 }],
    fishing: [{ id: 'cavefish', name: 'Cistern Fish', desc: 'It is white, and blind, and has never heard about the desert.', worth: 58, eat: 0.8 }],
    bees: { id: 'thornhoney', name: 'Thorn Honey', desc: 'From a flower that opens for one night. The bees set an alarm.', worth: 90, eat: 0.85 },
    fruit: [{ id: 'date', name: 'Wild Dates', desc: 'Sweet, brown, a little sandy. The trees have names, and one says thank you.', worth: 44, eat: 0.7 }, { id: 'pricklypear', name: 'Prickly Figs', desc: 'You will be finding out about it for the rest of the day.', worth: 40, eat: 0.65 }],
  },
  beasts: {
    the_interest: { name: 'The Interest', title: 'It Adds Up', kind: 'brute', level: 31, body: 'scorpion_giant', scale: 1.25, tint: ['#8a2f2a', 0.45], abilities: ['e_venom_bite', 'e_sweep_round', 'e_heavy_blow'], hide: 'stone', trophy: { name: 'Sting, Still Dripping', desc: 'It had been four drops when you picked it up. It is nine now.' } },
    slow_thursday: { name: 'Slow Thursday', title: 'It Has Been Walking for a While', kind: 'brute', level: 34, body: 'sand_worm', scale: 1.15, tint: ['#e8d5a0', 0.4], abilities: ['e_eruption', 'e_drag_down', 'e_mudwave'], trophy: { name: 'Something\'s Milk Tooth', desc: 'As long as your arm. So that one was the child.' } },
  },
  texts: {
    heart: [
      text('In Case of Rain', {
        place: 'dry_side', thing: 'f_basin',
        text: 'It is made of nine oxhides, on legs as long as a ship\'s, and it runs down to a spout, and under the spout stands a cup. There is a rail for the queue. It was put up by somebody\'s grandfather, who had seen a cloud.\n\nOn a clear day one can watch it raining from here, over in Jadewater, about three miles off. People bring chairs. The cup is dusted once a week.',
        choices: [
          may('Dust the cup', 'Somebody has got there before you. It has been turned the right way up, and in the very bottom is a ring, no wider than a hair, where something has dried. You look at the sky for quite a while.', [aura('blessed_long'), reveal(3, 900)]),
          may('Stand under the spout', 'You do it for a joke. You put your head back and open your mouth. A tongue of dust comes down it, and then something that had been keeping cool in there.', [foes(['sunscar:thirst_beetle', 'sunscar:thirst_beetle'], [coins(1), gear('uncommon')], '"Did it?" shouts an old man from the back of the queue. You have to tell him that it did not. "Ah," he says. "But it came out of there, though? It works?"')], { note: 'There is nobody ahead of you' }),
          may('Pour a little in at the top', 'It is a crime, strictly. You climb up with your flask, and tip out one mouthful. It takes a long time. Then it goes "tock," in the cup, and every chair on the hill is suddenly empty.', [aura('rested'), coins(0.6)]),
        ],
        after: 'There is a hand painted on the cup now, over the top of it. Below there is a queue of eleven.',
      }),
      text('Everything That Went', {
        place: 'thorn_flats', thing: 'f_ribbons',
        text: 'There is not a bush here without a scrap on it, but this one has the most. Shirts, a flag, half a wedding. The wind brings them, from the caravans, and the thorns keep them.\n\nSomebody has been ironing. There is a stone, still warm, and a row of them hung out by colour, and to each of them is pinned a bit of bone with a number on it. It is how many people were in it.',
        choices: [
          may('Unpick one', 'It is a sleeve, blue. It takes you a long time, one thorn after the other, so as not to tear it. When it comes loose it blows out straight, and points. You go that way. It was right.', [reveal(4, 1200), coins(0.3)]),
          may('Take the flag', 'It has gone round the tree three times and has made a pocket. There was something in the pocket.', [foes(['sunscar:rope_snake', 'sunscar:rope_snake'], [coins(1), gear('uncommon')], 'It is the flag of a place that you have never heard of. It has a fish on it. You hang it up again, higher, where the fish can see.')], { note: 'It would make a good cloak' }),
          may('Hang up something of your own', 'You have a scarf. You tie it on by the knot that your mother used. If you are ever lost, you think, somebody will iron it. It is an odd thing to be comforted by.', [aura('blessed_long'), aura('rested')]),
        ],
        after: 'Yours has been ironed. The bit of bone on it has a 1, and a question mark.',
      }),
      text('Between the Toes', {
        place: 'the_feet', thing: 'f_carved',
        text: 'They come up to the shin. It is eleven yards from heel to toe, and from the shin up there is only sky, in the shape of a very large man.\n\nBetween the big toe and the next, where it is cool, somebody has cut a line into the stone, a hand high, and signed it. "I was going to do the face last. They have run out of money. I would like it to be known that he was going to be smiling."',
        choices: [
          may('Rub his heel', 'They all do, and it is as bright as brass. It is said to be good for blisters. You feel a fool. You have not got a blister all day.', [aura('barkskin'), coins(0.3)]),
          may('Look up where he was looking', 'You stand between his feet, with your back to the stone, and put your head back. He was looking over the hills, at Jadewater, and he would have been able to see it rain. So that is what he was going to smile at.', [reveal(5, 1500), aura('rested')]),
          may('Chisel off a toenail', 'People pay for it. It is ground up, for backs.', [foes(['sunscar:sand_scorpion', 'sunscar:bailiff_bird'], [coins(1.1), gear('uncommon')], 'It was under the nail that the bird had kept its summonses. There is one for the sculptor. It is two hundred years old, for a glass of water.')], { note: 'He has nine more' }),
        ],
        after: 'Under the signature somebody has drawn a face, quite small, and done it last. It is smiling.',
      }),
      text('Number One Oven', {
        place: 'red_bowl', thing: 'f_carved',
        text: 'The bowl is hot enough by noon to bake in, if one leaves the door open, and this is the door. The loaves go in on a paddle as long as a boat, and come out by themselves, more or less.\n\nThere is a tally on the wall. It is all loaves. Only right at the bottom it says: "One cup, for the dough. Borrowed. 1 cup. Still borrowed. I am going to pay it back when he asks."',
        choices: [
          may('Take a loaf out', 'You get it on the paddle, and lose it, and get it again. It is as heavy as a cat. The baker shows you how to hold it to your ear. It is supposed to sing, and it does.', [heal, aura('rested')]),
          may('Put your head in', 'You only want to see how far back it goes. It goes back to somebody.', [foes(['sunscar:dust_devil', 'sunscar:bailiff_bird'], [coins(1), gear('uncommon')], 'What had been in there was the draught, mostly. The loaves have come out the shape of its hands. They sell very well.')], { note: 'It is a dry heat' }),
          may('Pay the cup', 'You have one. You pour it into the dough trough and rub out the line. The baker does not say thank you, one does not, for water. She turns round and is very busy with a cloth.', [aura('blessed_long'), gear('uncommon', 'waist')]),
        ],
        after: 'The line at the bottom has gone. Above it, it says: "All paid. I do not know by whom."',
      }),
      text('Forty Buckets', {
        place: 'ribbon', thing: 'f_winch',
        text: 'It used to lift the river into the beans. It is as high as a house, with forty buckets, and every bucket has a lead seal on it, with the Measure\'s thumb.\n\nIt still goes round, when the river has a good day. Forty times it goes down, and comes up full, and cannot pour. One can hear it, from the fields. The people there have got used to not looking round.',
        choices: [
          may('Break one seal', 'You use the back of a knife. Next time it comes round it tips, and there is a noise in the trough that nobody has heard for a generation, and somebody\'s grandmother comes out of the beans with her apron held in front of her.', [aura('blessed_long'), coins(0.6)]),
          may('Turn it backwards', 'It gives everything back to the river, all at once. The officer in the reeds had been asleep.', [foes(['sunscar:officer', 'sunscar:crossbow'], [coins(1.1), gear('uncommon')], '"Forty buckets," he says. "Forty!" You look at the river. You point out to him that it is all still there. He had never thought of it like that.')], { note: 'It does not like it' }),
          may('Read the thumb', 'It is the same thumb on all forty, with a scar across it like a river with a bend. You have seen it before. It was on a glass, at the bar in Saltgate, belonging to a man who said that he had never been out here in his life.', [reveal(4, 1100), gear('uncommon', 'ring')]),
        ],
        after: 'One bucket is pouring. On its seal somebody has pressed another thumb, over the first. It is a child\'s.',
      }),
      text('The Anchor', {
        place: 'white_pan', thing: 'f_carved',
        text: 'It is as high as a house. It stands upright, with its arms in the salt, as if whatever it belonged to had only just gone below.\n\nThere are rings on the shank. They are of salt, each a finger wide, and lower down they are blue, and in the lowest there are shells. Somebody has scratched a mark at the top one, and a word beside it. "Tide."',
        choices: [
          may('Put your ear to it', 'It is hot. Then it is not. There is a long way in there, all downwards, and at the bottom something slaps against wood, twice, and somebody laughs. You had better not tell them that in Saltgate.', [aura('blessed_long'), reveal(3, 900)]),
          may('Sit in its shade', 'It is a yard wide, and it goes round. There is a groove in the salt where people have gone round with it, on their backsides, all day, for two hundred years. You do your turn.', [aura('rested'), heal]),
          may('Pull at the chain', 'It goes down into the salt, link after link, each as long as an arm. You give it a tug. You would have thought that it was fast.', [foes(['sunscar:laid_out', 'sunscar:laid_out'], [coins(1.1), gear('uncommon')], 'They had hold of the other end. One of them has a cap on, with a ribbon. The ribbon says "Homeward," or it did. You lay him down again with his feet to the water, wherever that is.')], { note: 'It is only a chain' }),
        ],
        after: 'There is another mark on the shank, a finger higher. It is wet.',
      }),
      text('You Again', {
        place: 'long_dunes', thing: 'f_carved',
        text: 'It is a face, as large as a cart, put together from bits of mirror on a mast. It moves a little in the wind. Whoever stands before it is there about four hundred times, and in no two of them does he have quite the same expression.\n\nAt the foot is written, in salt: "You are welcome. You have come a long way. You look tired. You will not find it."',
        choices: [
          may('Look at all of them', 'It takes a while. There is one, down on the left, who looks as though he had already been told how it ends. You decide to take his word for it. You are a good deal calmer when you go.', [aura('blessed_long'), aura('barkskin')]),
          may('Ask it what you are looking for', '"You," it says, in the voice of whoever was sitting behind it.', [foes(['sunscar:mirror_blade', 'sunscar:mirror_bow'], [coins(1.2), gear('uncommon')], '"You won," says the last of them, lying down, and it takes you a moment to see that he meant himself. They hang their masks up at night. There are two on the peg.')], { note: 'Everybody asks' }),
          may('Clean one of the pieces', 'It was dull. You breathe on it, and rub, and there is not you in it at all, but a wet street, with lamps, and somebody running with a newspaper over his head. Then it is you again, with a sleeve.', [reveal(4, 1300), coins(0.4)]),
        ],
        after: 'There is a new piece in it, down on the right. It is somebody from the back, going away. He looks quite pleased.',
      }),
      text('The Largest', {
        place: 'glass_field', thing: 'f_carved',
        text: 'Where it came down it has stayed: thirty feet of green glass, in branches, and at the end of every branch a drop that did not have time to fall. It rings, when a cloud goes over. There are no clouds. It rings all the same.\n\nRound the foot somebody has written the date, in the old reckoning, and "Tuesday," and "We were all out in it. We were WET."',
        choices: [
          may('Lick it', 'Everybody does, evidently. There is a clean place at the height of a tongue. It tastes of thunder, and a little of lemon. For an hour or so your shadow has a blue edge.', [aura('blessed_long'), heal]),
          may('Break off a drop', 'It comes away in your fingers with a small sound. The rest of it stops ringing.', [foes(['sunscar:burning_glass', 'sunscar:mirror_blade'], [coins(1.2), gear('rare')], 'You have put it back, with a bit of gum. It does not ring in quite the same key. "You did that," says one of them, not angrily. It is only how they talk.')], { note: 'It has hundreds' }),
          may('Stand where they stood', 'There are footprints, in glass, all round it, forty or fifty of them, and not one of them is standing still. You find a pair that fits you. It was a jump, to the left, with somebody by the hand.', [aura('rested'), reveal(3, 1000)]),
        ],
        after: 'There is a drop on the lowest branch that was not there before. It is not glass. It has not dried yet, either.',
      }),
      text('Threaded', {
        place: 'needles_eye', thing: 'f_winch',
        text: 'A hole in a rock, as high as a church door, and through it goes a rope as thick as a horse. On this side it has a knot in it. On the other it goes down into the sea, and it is not slack.\n\nIn Hook Harbour they will tell you that it has always been there. Somebody has hung a card on the knot. "Do not pull. It is holding something together."',
        choices: [
          may('Feel which way it goes', 'You lay your hand on it. It is pulled in a hand\'s breadth, and let out, and pulled in, quite slowly, about as often as somebody breathes who is sewing and has pins in her mouth.', [aura('blessed_long'), reveal(4, 1200)]),
          may('Pull', 'Only a little, to see.', [foes(['sunscar:frog', 'sunscar:lake_jaw'], [coins(1.1), gear('uncommon')], 'The rock behind you has moved over by a yard and there is a pleat in the beach. You push, for quite some time. It is never the same again.')], { note: 'It does say not to' }),
          may('Tie a second knot', 'The old one has slipped. You make a good one, under it, and draw it tight with your foot. Out at sea there is a sound like a thimble being put down.', [aura('barkskin'), gear('uncommon', 'hands')]),
        ],
        after: 'There are two knots. The card has been turned over. "Much obliged," it says. "Wait till you see the lining."',
      }),
      text('The Seventh Door', {
        place: 'tomb_road', thing: 'f_ribbons',
        text: 'It is as blue as a plate. All seven are, but this one is still tacky. There is a pot on the step, a brush across the pot, and in the dust the knees of somebody who has done the bottom panel.\n\nThere is a knocker, too, in the shape of a hand with a cup. Tied to it is a bundle of old labels. "Kindly leave outside. We have stopped." They are for milk.',
        choices: [
          may('Do the top panel', 'She cannot get up there any more. It takes three coats. When you come down there is a plate on the step with dates on it, and no one to be seen, and the seventh king has the best front door in the street.', [aura('blessed_long'), coins(0.6)]),
          may('Knock', 'You use the hand. The cup in it is not quite empty. Somebody comes, and he takes his time. He has got to find the bolt.', [foes(['sunscar:servant', 'sunscar:doorman'], [coins(1.2), gear('uncommon')], '"Not at home," he had said, very properly, and you could smell the rain on him. There is wet paint on the back of your sleeve. It does not come out.')], { note: 'One has never tried that' }),
          may('Count the doors', 'Seven, everybody says. You go along the street with your finger. Six, and this one. Then you step back to look at the rock, and there is a patch, to the right, that has been painted as well, very exactly, in the colour of rock.', [reveal(5, 1400), gear('uncommon', 'neck')]),
        ],
        after: 'The top panel has been done again. Whoever it was thought that you had left a brush mark.',
      }),
      text('Under Lock', {
        place: 'dry_wells', thing: 'f_notice',
        text: 'A lid with a chain round it, and on the chain a lock as large as a man. "WELL 9," it says on the notice. "CLOSED FOR YOUR SAFETY. There is nothing in it. Do not listen at the lid."\n\nThe ground in front of the lid has been worn smooth, by knees. The key stands beside it, on a trolley. It is very handsome. It is for another lock.',
        choices: [
          may('Listen at the lid', 'You kneel where they all do. It is quite a while. Then it goes "plip," as plain as anything, right down there in the nothing, and you stay on your knees till dark.', [aura('blessed_long'), reveal(3, 900)]),
          may('Try the key', 'It goes in, and it turns, all the way round, and round again. It winds something up. The notice had not said anything about that.', [foes(['sunscar:officer', 'sunscar:crossbow'], [coins(1.1), gear('uncommon')], 'It had been the alarm. It plays a little tune. Under the lid somebody has begun to hum it, in several voices, a bit flat.')], { note: 'It is the only one there is' }),
          may('Correct the notice', 'You have a bit of chalk. "There is nothing in it," you read, and you cross out one word. It is wonderful how much better that sounds. The next morning somebody has crossed it out on the other eight.', [coins(0.7), aura('barkskin')]),
        ],
        after: 'The notice is new. It is made of iron, and it says that the last one was a forgery. Under it lies a small bunch of reeds.',
      }),
      text('Not a Frog', {
        place: 'hook_shore', thing: 'f_notice',
        text: 'It is as large as a barn, and it sits, under a sheet, on the best part of the beach. "SALT," it says on a board. "This is a heap of salt." There is another one on the other side: "It is not a frog. By order of the harbour."\n\nThe sheet has two bumps at the top. When the wind goes round to the south one can see toes.',
        choices: [
          may('Lift the corner', 'It is of stone, very old, very green. It has the look of somebody who has been told a secret and has every intention of keeping it. Between its feet there is a spring, about as strong as a kettle, and it is as sweet as anything.', [heal, aura('blessed_long')]),
          may('Say "good evening" to it', '"Good evening," says something, not from under the sheet. From all round.', [foes(['sunscar:frog', 'sunscar:frog'], [coins(1.1), gear('uncommon')], '"We did tell you," says the harbourmaster, helping you up. "Didn\'t we tell him? There are no frogs." He has one in his hat.')], { note: 'One is polite to salt too' }),
          may('Tuck it in', 'The sheet has slipped. You pull it down over the toes and put a stone on the hem. A man who had been watching you from a boat takes his cap off, holds it to his chest, and puts it on again.', [coins(0.6), reveal(3, 900)]),
        ],
        after: 'The sheet has been darned. There is a third board, a small one, for children: "Ribbit is the noise that salt makes."',
      }),
      text('As You Were', {
        place: 'half_buried', thing: 'f_page',
        text: 'He is in it up to the chin, with his crown on, and he has the look of a man who has heard his name called in a waiting room.\n\nThey have dug him out as far as the collar, this year, and it has blown in again. On a page under a stone it says who did it, and for how many days, and, "I have told him that somebody will be with him shortly. I said that yesterday as well."',
        choices: [
          may('Dig', 'You go at it till the sun is down. You get as far as the second button. It is a very good button. "There," you tell him. It is not going to last the night, but it is a warm night, and he has his collar open.', [aura('barkskin'), coins(0.6)]),
          may('Tell him that he can go', 'It is what the look is waiting for. You say it quite loudly. Nothing happens. Then the sand begins to run, from the left shoulder.', [foes(['sunscar:buried_archer', 'sunscar:buried_archer'], [coins(1.2), gear('rare')], 'They had been standing behind him, at ease, for all that time, and he got up without giving the order. When it is quiet he is back in, up to the chin. He seems to have thought it over.')], { note: 'Somebody has to' }),
          may('Sit with him', 'You lean your back against his cheek. It is still warm from the day. After a while you tell him what there is new. He is a very good listener. He has the ear for it.', [aura('rested'), reveal(3, 1000)]),
        ],
        after: 'There is one more line on the page: "Somebody has been with him. He looks better."',
      }),
      text('The Forty First', {
        place: 'broken_stair', thing: 'f_cairn',
        text: 'Forty one steps, each as high as a table, and then only the view. It is a very good view. Halfway up there is a landing, and on the landing a pile of stones, and in the pile somebody\'s stick.\n\nIt says on it, burnt in: "Up here for the last time. 1st, 7th, 19th, 40th gone since I was a boy. It is the Table that is leaving. The stair is staying where it is."',
        choices: [
          may('Go up to the last one', 'You go on your hands and knees, from about thirty. Then you sit on the edge, with your legs over nothing, where seven kings have stood and waited for the eighth, and you can see a cup shining, on the Table, over there.', [reveal(6, 1600), aura('blessed_long')]),
          may('Put a stone on the pile', 'You choose a good flat one. The pile says something, in a gravelly sort of way, and shifts, to make room.', [foes(['sunscar:table_stone'], [coins(1.2), gear('uncommon')], 'It was the nineteenth, you think, from the moss. You help it back on to the pile, more or less. It has been wanting to go up again.')], { note: 'It is what one does' }),
          may('Take the stick back to somebody', 'He is sitting outside Last Shade, looking for it. "I left it there on purpose," he says. "So as not to be tempted." He turns it round. "Was it clear?" You tell him about the cup. He asks you to tell it again.', [coins(0.8), aura('rested')]),
        ],
        after: 'There is a stick in the pile, and it has a new line. "Well, once more."',
      }),
      text('For One', {
        place: 'kings_table', thing: 'f_basin',
        text: 'The stone is as high as a man can reach, and forty feet long, and it has been laid. One plate, one knife, one cup, right at the far end, and a chair cut out of the rock that nobody has ever sat in.\n\nAt this end, down by the ground, the stone is wet. It is no larger than a hand. There is a jar beside it, with a chip out of the rim, and a print in the dust of two old knees.',
        choices: [
          may('Put your hand over the wet place', 'It is what they do, over a cup. You stay like that. It is cool. Quite a long way in, on the other side of the stone, somebody swallows.', [aura('blessed_long'), aura('barkskin')]),
          may('Fill the jar', 'You pour in all that you have on you. It is a good deal, for here. When you look round there is an old woman on the path, and she has seen it, and she puts one finger to her lips, and then sits down, for the first time that day.', [coins(0.7), reveal(4, 1200)]),
          may('Drink from the king\'s cup', 'It is a long way up, and it is full to the brim. That is what they had set it out for.', [foes(['sunscar:officer', 'sunscar:doorman'], [coins(1.3), gear('rare')], 'It was salt. You might have thought of that. You have turned the cup over, on the plate, and the noise that it made is still going round among the hills.')], { note: 'He has not touched it' }),
        ],
        after: 'The cup has been filled again. The wet place is as large as two hands.',
      }),
    ],
    wagon: [
      text('Wagon of Locks', { says: 'New ones, for the wells, with a white hand on each. The keys are in a different wagon. Somebody has had to sit down at that point, by the look of it, and laugh until the horses left.' }),
      text('Water Wagon, Full of Sand', { says: 'There is a hole in it the size of a finger. They had brought eleven barrels for four hundred men, and somewhere along the way it had got lighter, and they had been pleased. The officer\'s chest is still locked. The lock is hot.' }),
    ],
    courier: [text('Courier, Very Dry', { says: 'He has kept wonderfully. He is sitting against a rock with his legs crossed, and he is holding out a letter, politely, as if you had only been a minute late. It is about the budget for hats.', gives: [coins(0.55), reveal(3, 1300)] })],
    hollow: [text('Under the Lee of a Dune', { says: 'It has walked on by a yard this year, and has left bare what it had been sitting on: a caravan\'s supper, laid for nine, with the bread still in the cloth. The cash box had been under the cook.', gives: [coins(0.4), gear('uncommon')] })],
    wreck: [text('A Boat, Eleven Miles From Anything', { says: 'She is quite sound. She has her oars in. Someone\'s great-grandfather had moored her, properly, to a ring, when there was still something to moor her in, and nobody has had the heart to tell her.', gives: [coins(0.7)] })],
    bones: [text('What the Dune Was On', { says: 'The ribs go up like the arches of a hall, and there are swallows. It must have swum here. You stand in the middle of it, in the shade, the only shade for miles, and it seems a decent thing for it to have done.', gives: [coins(0.55)] })],
    view: [
      text('Noon Rock', { says: 'One climbs up in the morning and one comes down in the evening, because in between one cannot touch it. That leaves one with all day to look. By four o\'clock you have found the road that is not on the map.' }),
      text('The Last Wet Place', { says: 'One can see it raining, over there, on somebody else. People come up here with a chair. Nobody says much. There is a child who has asked what the noise would be like.' }),
    ],
    shrine: [
      text('The Full Cup', { says: 'It stands there, in the sun, full. It has always been full. Nobody has ever been seen to fill it, and nobody, however bad things were, has ever been known to drink it. You top it up by a thimble.' }),
      text('King Number Four\'s Doorstep', { says: 'The door is painted blue and it is a painting of a door. Someone sweeps the step. One leaves one\'s shoes. When one puts them on again they are cool.' }),
    ],
    spring: [text('The Unmarked Well', { says: 'There is no lid, no lock and no number. The people who come here say that they do not come here. You drink, and then you have not been here either.' })],
    notice: [text('Notice of Purchase', {
      text: '"The Host has bought up all debts of water in this country. You now owe the Host for every cup you have ever had." Underneath, in a careful, old-fashioned hand: "Very well. And what does the Host owe for its own?"',
      choices: [
        may('Work it out for them', 'It takes you the rest of the ink. Eleven thousand men, four years, three cups a day. You draw a line under it. It is more than the Host has got. Something heavy has been left behind the post for whoever finally did the sum.', [coins(0.55)]),
        may('Pull the post out', 'It leaves a hole. The hole fills up, from below. You look at it for a while, and so do the two men who have come to see who is pulling out posts.', [foes(['@man', '@man'], [coins(0.55)], 'You drink from the hole. So does a lizard. Nobody writes anything down.')]),
      ],
    })],
    hermit: [
      text('He Is Waiting for the Tide', {
        text: 'He has a chair, a line and a hat. In front of him are two hundred miles of sand. "It went out," he says. "My grandfather saw it go. He said to my father, sit there, and say when it is back." He looks at the float. "I do think that it was further off yesterday."',
        who: { name: 'Hamish Saltwater', title: 'High Water, Any Day', look: 'folk_fisher' },
        choices: [may('Sit with him for a turn of the glass', 'You do not see it, and nor does he. But you do hear something, a long way down. He nods. "There," he says.', [aura('blessed_long')], { again: 30, open: true }), may('Bring him two cistern fish', 'He holds them on his knees. He does not say anything at all. He puts one back on the hook, very carefully, and lets it down into the sand. Then he gives you his father\'s things. "I shall not be long now," he says.', [gear('uncommon')], { costs: { goods: { 'sunscar:f_cavefish': 2 } }, note: 'Two Cistern Fish' })],
      }),
      text('The Judge\'s Other Daughter', {
        text: '"I gave a cup to somebody who had not signed," she says. "My mother is a judge. She was very fair about it." There is a tent here, and a jar, and a line of people who came at night and have gone again. "It is only a small jar," she says. "It does not seem to know that."',
        who: { name: 'Sefa Thirty-Fathom', title: 'No Signature Required', look: 'folk_priestess' },
        choices: [may('Drink', 'You wait for her to take out the book. She does not take out a book.', [heal, aura('barkskin')], { again: 30, open: true }), may('Leave something for the jar', '"For whoever is next," she says. And because you have asked for nothing, she gives you what the last one insisted on.', [gear('uncommon')], { costs: { coins: 0.6 } })],
      }),
    ],
    tinker: [text('Shade by the Yard', {
      text: '"Sit," he says. "That will be two copper." You get up. "Standing up it is one," he says. "I have a wife and nine cousins." There is a great deal of cloth, and he has a tape round his neck. "It is honest shade. It moves with the sun, and I do not charge for the walking."',
      who: { name: 'Zeno Two-Cloths', title: 'Shade, and What Is in It', look: 'folk_peddler' },
      choices: [
        may('Pay, and sit', 'It is good shade. It has been darned. By the end of your two coppers\' worth you are somebody else.', [aura('rested')], { costs: { copper: 2 }, again: 20, open: true }),
        may('A sealed draught', '"Sealed by the Measure," he says, "or by somebody with the same ring."', [goods('potion', 3)], { costs: { copper: 180 }, again: 20, open: true }),
        may('What is under the lowest cloth', '"That was in a tomb," he says. "Then it was in another tomb. I think that it would like to get out more."', [gear('uncommon')], { costs: { coins: 0.9 } }),
        may('Who has been by', '"Sitting, or standing?" he says, and takes out the book.', [reveal(5, 1500)], { costs: { copper: 40 } }),
      ],
    })],
    deserter: [text('Private, Buried to the Neck', {
      text: 'There is a head in the sand. It says, "Good afternoon." It turns out that he has done it himself. "It is cooler," he says, "and no one looks for you down here. I put my things over there, under the flat stone, when I still had my hands out."',
      who: { name: 'Private Dunn', title: 'From the Neck Up', look: 'folk_corporal' },
      choices: [may('Buy his things', '"Just leave the money on my head," he says.', [gear('uncommon')], { costs: { coins: 0.7 } }), may('Dig him out', 'He looks at his feet for quite some time. He had been sure about eight of the toes. He tells you where the others are, and to mind where you step.', [coins(0.4), reveal(4, 1400)])],
      after: 'There is a dent in the sand, and a hat, for shade, for the next one.',
    })],
    quarrel: [text('A Goat Has Drunk It', {
      text: 'One cup had been lent, and it stood between them while they were writing the receipt. The goat drank it. "It was still yours," says the one. "It was already yours," says the other. The goat owes a cup of water, or she does not. It could be the most important case for eighty years.',
      who: { name: 'Mina Six-Fathom', title: 'It Was Already Hers', look: 'folk_magister' },
      choices: [
        may('It was hers', 'He breathes out. "Then I owe nothing," he says, and it strikes him that he has never said that before. He pays you so as to owe somebody something. He does not feel well without it.', [coins(0.5)]),
        may('It was his', '"Then I have never had it," she says, "and I am still thirsty." It is true. He looks at her. He goes to get another cup, and does not ask her to sign. You have been paid, and nobody notices you leave.', [coins(0.5)]),
        may('The goat signs', 'It takes some ink. It is a small, neat hoof. They hold the paper up, one on either side, and look at it. It will hang in a courtroom some day. She has taken it calmly. She is looking at the ink now.', [coins(0.4), aura('blessed')]),
      ],
      after: 'There is a queue. People have brought other goats.',
    })],
    riddle: [text('The King Up to His Chin', {
      text: 'Only the head is left above the sand, and it is as big as a house. It says, without moving anything, because it cannot:\n\n"The poor have it and the rich want for it. If you eat it you will die. My son left me it, when he had sold the rest. What have I got?"',
      choices: [
        may('Nothing', '"Nothing," says the king. "It is very light. It was the only thing I could take with me." It slides out from under his chin: what he had been leaning on.', [coins(0.75), gear('uncommon')]),
        may('Sand', '"You would think so," says the king. "But one can eat sand. One can eat a good deal of it."', [coins(0.15)]),
        may('Time', '"The rich have that," says the king. "They have mine."', [coins(0.15)]),
      ],
      after: '"Nothing," says the king again, contentedly.',
    })],
    grave: [
      text('Nine Cups', { text: 'It has no name on it. There are nine cups, upside down, in a row. People here can read that: nine who drank because she did not.', kin: { who: 'sunscar:bessa', word: 'Nine. Yes. I am eight.\n\nI am always eight, everybody has a laugh at it, she is eight and she always has been. I was the eighth. There was a well, and it had enough in it for nine, and we were ten. She said that she had drunk already. She was the only one of us who could count.\n\nI will stop being eight when somebody has given me a good reason. That was not a bad one. Here. She wore it on her arm.' } }),
      text('Camel', { text: '"BEAUTIFUL. SHE SPAT AT THE SULTAN." The stone is by far the best one along this road.', kin: { who: 'sunscar:dova', word: 'Did you walk all the way round it? It is polished at the back as well.\n\nI had an offer for her that very morning. A house, with a fountain. And he put out his hand, with all those rings. I have never been so proud of anybody.\n\nI have forty now, and they are all her granddaughters, and not one of them can spit. Take this. It was her bridle, the good part of it.' } }),
    ],
    idol: [text('The Lender', {
      text: 'He is made of salt, and sits with his hand out, and nobody knows any more whether he is asking or giving. People have settled for both. In the palm are coins, a camel\'s tooth, and a cup, dry.',
      choices: [
        may('Lend him something', 'The fingers do not close. But later, when it matters, you get it back, as something else.', [aura('might')], { costs: { coins: 0.25 }, again: 60 }),
        may('Borrow what is there', 'It is a loan. You say so aloud. You are quite clear about it.', [coins(0.85), luck([1, 'He is clear about it as well.', aura('shaken'), hurt(0.3)], [1, 'You have not gone ten steps before they come for the first instalment.', foes(['@dead', '@dead'], [coins(0.5)], 'You leave them one coin each. It seems to settle it.')])], { note: 'It is a loan' }),
        may('Fill the cup', 'It is most of what you had with you. The salt goes dark round the rim. It is the only thing, you suppose, that he could not have asked for, being salt.', [aura('blessed_long'), coins(0.3)]),
      ],
    })],
    beast: [text('The Interest', { foe: 'sunscar:f_the_interest', says: 'It had been a small scorpion, once, that somebody would not step on. It has been collecting since. The pile it was sitting on has been counted, you would swear to it, and entered in the sand in rows.', gives: [gear('rare'), coins(0.6)] }), text('Slow Thursday', { foe: 'sunscar:f_slow_thursday', says: 'The ground stops moving, and one notices only then that it had been. What it has eaten in the last hundred years comes to light: eleven saddles, a bandstand and a chest.', gives: [gear('rare'), coins(0.5)] })],
  },
});
