import { aura, coins, foes, gear, heal, hurt, lore, luck, may, reveal, text } from '../write.ts';

/** Stormcrown: the Host wanted the mountain because it is the highest. It has had iron helmets struck, with their owners in them, ever since. */
export const STORMCROWN_FINDS = lore({
  region: 'stormcrown',
  boons: ['swiftness', 'might', 'blessed_long'],
  sets: [
    {
      id: 'stormcrown_summit', name: 'Notes From the Third Expedition', kind: 'page',
      blurb: 'The first Sir Ranulf, grandfather of this one, had a man along to write down his third expedition. The first two had come back without one, and people had been free to ask questions.',
      parts: [
        'First day. Sir Ranulf has made a speech. There are nine of us, and two mules, and a crate marked GLORY, which holds the sandwiches.',
        'Third day. We are above the clouds. Sir Ranulf calls it "conquering". The mules look over the edge, and one of them has been sick.',
        'Fifth day. We have been overtaken by an old woman with a basket. She said good morning. Sir Ranulf has asked me to leave that out.',
        'Seventh day. The crate marked GLORY is empty. Sir Ranulf made another speech. One could hear that he was hungry, he kept saying "ripe".',
        'Ninth day. We are at the top. We have planted the flag. There was a chair there already. The old woman was just folding up her washing.',
      ],
      whole: 'There is a sixth page, but it is only a drawing. It is of an old woman in a chair, asleep, with a flag stuck in the ground beside her, and somebody has hung a sock on it.',
      gives: [coins(1.5), gear('rare', 'feet')],
    },
    {
      id: 'stormcrown_struck', name: 'Struck Here', kind: 'stone',
      blurb: 'In Highanvil it is a matter of politeness to put up a stone where one was hit, with the date, and any remarks.',
      parts: [
        '"STRUCK HERE, on a Monday. I was only going for milk."',
        '"STRUCK HERE, on the Tuesday. I had come to see where it was he had been struck."',
        '"STRUCK HERE. I had just said, it never hits the same place twice."',
        '"NOT STRUCK HERE. I waited for nine hours. One hears so much about it."',
        '"STRUCK HERE, together. We were holding hands. We had been going to say something, and now we did not have to."',
      ],
      whole: 'You put your hand on the last one. It is warm, and all your hair stands up, and for a moment you have the feeling that somebody was just about to say something to you too.',
      gives: [coins(1.2), gear('rare', 'ring')],
    },
  ],
  yields: {
    herb: [{ id: 'cloudwort', name: 'Cloudwort', desc: 'It has its roots in the air. It has to be tied down in the bag.', worth: 158 }, { id: 'edelgrass', name: 'White Edelgrass', desc: 'People have died to bring it home to somebody. The goats have it for breakfast.', worth: 164 }],
    ore: [{ id: 'sparkquartz', name: 'Spark Quartz', desc: 'If you rub two together, you find out why nobody does.', worth: 188 }, { id: 'skyiron', name: 'Sky Iron', desc: 'It came down from further up. That is saying something.', worth: 200 }],
    fishing: [{ id: 'tarnling', name: 'Rain Trout', desc: 'It falls in the spring. Do not look up with your mouth open.', worth: 80, eat: 0.85 }],
    bees: { id: 'skyhoney', name: 'Summit Honey', desc: 'There is a bee up here. There is one.', worth: 126, eat: 0.85 },
    fruit: [{ id: 'crowberry', name: 'Crowberries', desc: 'Black, sour, and all there is.', worth: 62, eat: 0.75 }],
  },
  beasts: {
    eldest: { name: 'The Eldest Lamb', title: 'She Never Came Down', kind: 'caster', level: 44, body: 'storm_elemental', scale: 1.35, tint: ['#8fa6d8', 0.4], abilities: ['e_thunderclap', 'e_spark', 'e_eruption'], school: 'arcane', hide: 'bare', trophy: { name: 'A Fleece of the Eldest', desc: 'It rains a little if you shake it. Children would like it, and laundresses would not.' } },
    miss_rook: { name: 'Miss Rook', title: 'She Collects', kind: 'swift', level: 46, body: 'roc', scale: 0.95, tint: ['#3a4668', 0.45], abilities: ['e_dive', 'e_screech', 'e_rend'], trophy: { name: 'Miss Rook\'s Spectacles', desc: 'They are a professor\'s. She had been wearing them.' } },
  },
  texts: {
    heart: [
      text('Whatever You Can Spare', {
        place: 'iron_gate', thing: 'f_notice',
        text: 'Highanvil had written down to the valleys for iron. "Whatever you can spare." They got eleven bedsteads, a plough, two bells, and four hundred and six spoons. It all went up between two ladders, and it does the work of a mile of spikes.\n\nIt ticks a little, like a stove. On each of the spoons is the name of a house. "IF YOUR HAIR STANDS UP, SIT DOWN," says the board, and someone has set out a cushion.',
        choices: [
          may('Hang something of yours on it', 'You have a buckle that you never liked. You put it on a hook between a ladle and a child\'s fork. That night there is thunder over a house that you know, a long way off, and then there isn\'t.', [aura('blessed_long'), coins(0.4)]),
          may('Take a spoon', 'It comes off quite easily. It had been keeping something in.', [foes(['stormcrown:stray_squall'], [coins(1.2), gear('uncommon')], 'You have hung the spoon back. It was from Nether Staithe, and it had been somebody\'s christening one. There was a purse behind it, for the cook.')], { note: 'It ticks faster when you reach out' }),
          may('Sit down on the cushion', 'Your hair goes up, and the ticking goes up with it, and then something passes over you that is as wide as a street. When you open your eyes your boots are smoking, and the cushion is quite cool. Someone has thought about this.', [aura('barkskin'), aura('rested')]),
        ],
        after: 'There are four hundred and seven spoons. The new one is from here.',
      }),
      text('Stormcrown Is a Hole', {
        place: 'school', thing: 'f_carved',
        text: 'It used to stand on the headmaster\'s desk, and it was the size of a head then. Each time it was struck it came back a bit larger. Nobody wrote that down, for it was in the holidays.\n\nWhere the school is there is a hole with a black rim. The lightning goes in there. It comes out in the sea, a hand\'s breadth from the edge of everything. Beside it a child has written, very small: "Here too?"',
        choices: [
          may('Turn it', 'It takes both hands and a shoulder. All the countries go by, and you look for yours, and it is much further round than you had thought. When it stops, something in the hole says "Present."', [aura('blessed_long'), reveal(3, 1200)]),
          may('Put your arm in', 'You get as far as the elbow. Then somebody shakes hands with you.', [foes(['stormcrown:spark', 'stormcrown:spark', 'stormcrown:spark'], [coins(1.2), gear('uncommon')], 'They had been kept in. They have shown you what else was in there: two caps, a sandwich of the year nine, and the prize money.')], { note: 'There is whispering in it' }),
          may('Answer the question', 'You find a stub of chalk and write "Yes" beside it. It is not a lie. You are here, and so are the others. The next morning there will be four more names, in four hands.', [aura('rested'), coins(0.5)]),
        ],
        after: 'Under "Here too?" there is a whole class now. The last line says "Sit down, please."',
      }),
      text('Noted as a Nuisance', {
        place: 'observatory', thing: 'f_page',
        text: 'The roof came down in one piece, with the telescope in it, and rolled as far as here. The astronomer came after it with the book. He was not going to lose a night.\n\nIt has been looking at the same stone ever since. "First night. Grey. Close. Does not twinkle." Then nine years of that. On the last page he has underlined something twice. "IT HAS MOVED."',
        choices: [
          may('Look through it', 'It is a stone. It is a very good stone, and you had never really looked at one. There is a small red spider on it, as large as a horse, and she looks back. You both go on with what you were doing.', [aura('blessed_long'), reveal(3, 1000)]),
          may('Go round and see to the stone', 'He was quite right.', [foes(['stormcrown:scree_walker'], [coins(1.2), gear('uncommon')], 'It had been trying to get out of the picture for nine years. It only wanted to be asked. Under it lay the lens cap, and somebody\'s wages.')], { note: 'It is a little nearer than it says in the book' }),
          may('Write down tonight', '"Cloudy," you put, for it is. Then you see that he has got a column for that, and that it is ruled in a different ink, very straight, with little hearts. He must have liked them, in the end.', [coins(0.6), aura('rested')]),
        ],
        after: 'The telescope has been turned by a hand\'s breadth. It has got a new stone. "Second object," says the book. "Lovely."',
      }),
      text('Pike, Private', {
        place: 'rod_ridge', thing: 'f_page',
        text: 'There are four hours to a watch, and twelve to stand them. Betha wanted one of them to sleep in for once, so she put a coat on a mast, and a bucket under the hat.\n\nHe has been struck more often than all the others together. They have given him a number, and then a name, and since the winter he draws pay. "Pike. Never late. Never complains." His soup is on the bench. It is empty.',
        choices: [
          may('Stand a turn beside him', 'You hold up your weapon and feel rather foolish. Then it comes, white, and it goes to him, and not to you. It is quite bright enough to see that he has moved the bucket a little, so as to be between.', [aura('barkskin'), aura('blessed_long')]),
          may('Bring him another bowl', 'You turn round to get the ladle. When you look back, somebody is sitting on the bench with the spoon already in his hand.', [foes(['stormcrown:spark', 'stormcrown:spark', 'stormcrown:stray_squall'], [coins(1.2), gear('uncommon')], 'So that is who has been having it. You have put the bowl down again, further to the left, and told Betha. She says that she knows. She makes twice as much on Thursdays.')], { note: 'Something is licking its lips' }),
          may('Read what is sewn into the collar', 'There is a patch in it for every hit, all in different hands. On the last one: "This was mine. I have three children. Thank you, Pike." It is a good coat. You button it up.', [coins(0.5), aura('rested')]),
        ],
        after: 'There is a second mast. It has a scarf on. On the list it says: "Pike, Mrs."',
      }),
      text('Something at Home', {
        place: 'cloud_camp', thing: 'f_ribbons',
        text: 'This is where people stop and look up. Then they remember something. They put down what they have brought, for it is heavy, and they write on it why, for they are honest.\n\n"The stove." "My knee." "I had promised to be back for the plums." "It is higher than on the picture." There are nine hundred of them. At the very bottom is a small one, of leather, seventy years old. "Not today. H. V."',
        choices: [
          may('Put something down', 'You do not turn round. But there is something that you have carried since the coast, and you do not need it, and you could not say what it is. You write "This." It is a good deal easier uphill after that.', [aura('swiftness'), aura('blessed_long')]),
          may('Go through the pockets', 'They have been left, after all. That is what somebody else had thought, too, and he had started from the back.', [foes(['stormcrown:rain_thief', 'stormcrown:rain_thief'], [coins(1.2), gear('uncommon')], 'They had only been looking for bottles. You have made them put the socks back in pairs. One of the sacks said "For whoever goes on," and you do.')], { note: 'There is a rustling on the other side' }),
          may('Lift the small one', 'It has a strap mended with string, and a halter in it. No label could be more wrong. He did not go home. He sat here for a night, and in the morning he went up without it.', [aura('rested'), coins(0.6)]),
        ],
        after: 'One of them is missing, and in its place lies a note: "Came back for it. The stove was off."',
      }),
      text('A Cupful', {
        place: 'dry_camp', thing: 'f_carved',
        text: 'They have walked for two months to get it. It is a small one, and it had got away from its mother. On the first day it cried, and that made nearly a bucket. Now it has stopped.\n\nUnder it stands a barrel, and on the barrel is a board. "Tamsin, four. Old Harl, two. Mother says she isn\'t thirsty." The strokes are teaspoons. The ladle hangs beside it, and it is quite dry.',
        choices: [
          may('Pour in what you have got', 'Your bottle holds more than you had thought. It rings on the bottom of the barrel, and the whole camp puts its head out. Nobody comes nearer. An old man takes his hat off, and holds it upside down, from habit.', [aura('blessed_long'), aura('rested')]),
          may('Loosen the net', 'It is one knot, and it is a good one. You have it nearly undone when somebody asks you quite quietly what you think you are doing.', [foes(['stormcrown:cloud_netter', 'stormcrown:well_singer'], [coins(1.2), gear('uncommon')], 'You have not let it go. You have not hurt them more than you had to. The knot is looser now, and nobody has tied it again, and they have asked you to take something for the trouble.')], { note: 'They are asleep. Most of them' }),
          may('Tell it something', 'You tell it about rain. How it sounds on a tin roof, and the smell. It listens with its left ear. Then there is a drop, and another one, and a small girl comes running with a cup.', [coins(0.4), aura('barkskin')]),
        ],
        after: 'The net is hanging open. There is a bigger one over it now, all by herself, and she is letting down on the whole camp.',
      }),
      text('Whites on a Monday', {
        place: 'widow_tarn', thing: 'f_basin',
        text: 'Tirza washes the sky. It gets grey, she says, with everything that people say about it, and one cannot leave that hanging about. She does the whites on a Monday.\n\nIt goes in at the back as a cloud. It is turned through twice, and it comes out in front, flat, and one can fold it. There are eleven in the basket for the lowlands. "MIND YOUR FINGERS," says the frame. Somebody has not. There is a very flat glove.',
        choices: [
          may('Turn the wheel for her', 'It is like turning a mill with a cow in it. Halfway through it sighs. Then it goes quite easily, and what comes out is so white that you have to look away, and smells of the first morning of the holidays.', [aura('blessed_long'), aura('might')]),
          may('Look at what came out of it', 'That is in the tub, and it is all black. "I would not stir that," says somebody, and you have the stick in your hand already.', [foes(['stormcrown:mutter', 'stormcrown:mutter'], [coins(1.2), gear('uncommon')], '"Typical," it said, right to the end. You have poured it out where nobody lives. There was a ring in it, and a tooth, and eleven years of small change.')], { note: 'It is muttering' }),
          may('Fold one', 'Corner to corner, and then again. When you have got it small enough for a pocket, it is still as heavy as an afternoon. You put it with the others. She has not said anything, but she has turned the pile so that yours is on top.', [coins(0.6), aura('rested')]),
        ],
        after: 'There is a pair of socks through the mangle. They belong to somebody up on the Top, says the ticket, and he is to wear the other ones.',
      }),
      text('It Turns by Itself', {
        place: 'drying_ground', thing: 'f_ribbons',
        text: 'One hangs it out, and the wind does the rest. In May it turned so fast that it went, with the pole, and they had to fetch it back from the next valley. Everything on it was dry.\n\nThe pegs are as long as an arm. There is a bit of a gale still on it, and an evening, and one sock with a hole that belongs to nobody. It creaks. If one stands under it for long enough one begins to go round too.',
        choices: [
          may('Take the evening down', 'It is a bit damp at the hem yet. You put it over your shoulders while you look for the basket, and for as long as that takes, all the birds stop, and somebody a long way off lights a lamp.', [aura('rested'), aura('blessed_long')]),
          may('Hold on to a rope, and jump', 'You go round once, and you laugh. You go round twice. On the third time you see that you are not the only one who has had that idea.', [foes(['stormcrown:gale_harpy', 'stormcrown:roc_chick'], [coins(1.2), gear('uncommon')], 'She says that it was her turn. You have settled it by who fell off first. Round the foot of the pole lies what has flown out of people\'s pockets.')], { note: 'Something is already sitting on it' }),
          may('Darn the sock', 'You can do it, for somebody once showed you. It takes a while, going round like that. When you hang it up again the other one is there beside it. You are quite sure that it was not there before.', [coins(0.5), aura('barkskin')]),
        ],
        after: 'It is turning the other way today. On the line hangs a coat, and there is somebody in it, asleep.',
      }),
      text('Not Sent', {
        place: 'hanging_floors', thing: 'f_page',
        text: 'Each has a hook, and each has a label, in a round hand. "Mossmouth, the harbour, 3 October. All of it." "Stanmoor, 14 June, hail like fists. It was a school day." "Nether Staithe, spring tide, both banks."\n\nThey are not old. They only have not been. The last one is quite pink. "Highanvil, on a wedding. They would not have minded. I had only wanted to see it a bit longer."',
        choices: [
          may('Read them all', 'It takes until your neck is stiff. There are forty places in there that you have been to, and slept well in. You think of somebody up here with a pen, and cold fingers, being careful with the names.', [aura('blessed_long'), coins(0.4)]),
          may('Give one a push', 'It swings, and knocks against the next one, and that one had been looking for something to be angry about.', [foes(['stormcrown:hail_ewe', 'stormcrown:stray_squall'], [coins(1.2), gear('uncommon')], 'You have got them back on their hooks. You have even got the right label on each. You think so, at least. You would keep out of Stanmoor for a while.')], { note: 'It is only a small push' }),
          may('Take the pink one down for a moment', 'There is nobody about. You let it out as far as the edge, on its chain, and for as long as you can hold it the whole of the valley is the colour of the inside of a shell. Then you wind it in again. Down there somebody will talk about it for years.', [aura('rested'), reveal(4, 1400)]),
        ],
        after: 'The pink one is gone. On the hook hangs a label, in the same hand: "Sent. She only gets married the once."',
      }),
      text('Two Over One, and Then Up', {
        place: 'folds', thing: 'f_carved',
        text: 'A dry stone wall is only stones that have agreed. For seventy years these stayed where they had been put, one over two, two over one, and kept in what they were told to. Then nobody came to count.\n\nThis one has got up to have a look for him. It has got the gate in its mouth, for one does not leave a gate behind. It stands with its head to the south-east. That is where the kettle is.',
        choices: [
          may('Say "He is all right"', 'You say it quite loud, for one does not know where it has its ears. A stone settles, somewhere in the middle, and then all the others do, one after the other. It has not lain down. But it has let its shoulders sink.', [aura('blessed_long'), aura('barkskin')]),
          may('Try to get the gate off it', 'It is a perfectly good gate, and somebody will be wanting it. It is no use pulling. It takes you up as well.', [foes(['stormcrown:fold_wall'], [coins(1.2), gear('uncommon')], 'It was another one, from the row behind, who had thought that you meant him. They are all rather on edge. Under where he had lain was the shepherd\'s tin.')], { note: 'It has seen you looking' }),
          may('Put a stone back', 'There is one missing, low down on the left. You find it in the grass, and you turn it until it says yes. It takes your hand along a little way, as a dog does. Then you have it back.', [coins(0.6), aura('rested')]),
        ],
        after: 'The gate has been hung up again, at the end of the row. The wall lies beside it with one eye open. There is a fresh hand of oil on the hinge.',
      }),
      text('About to Begin', {
        place: 'stone_choir', thing: 'f_carved',
        text: 'They have breathed in. That was before there were people. The one in the middle is the bass, and the little one at the end has been told to watch the stick.\n\nThere is a stick, and a box to stand on. Lucas Thole has stood on it every morning for eleven years with his arm up. He has never brought it down. He came up here for the quiet, and he would not like to be the one.',
        choices: [
          may('Lift the stick', 'All five of them look at you. It is not that they move. The wind stops, right across the mountain. You stand there, and your arm grows heavy, and you have never in your life been listened to like that. Then you lower it, very slowly, to the side.', [aura('blessed_long'), aura('might')]),
          may('Bring it down', 'Somebody had to. It is one note, and it is so low that you only see it, in the puddles. Not all of them had been asked to sing.', [foes(['stormcrown:choir_stone'], [coins(1.2), gear('uncommon')], 'He came in a bar too early, and he knows it. The others have not begun. They are being very nice about it. In the hole where he stood lay the collection of some years.')], { note: 'You are not a musician' }),
          may('Hum the first note for the little one', 'You give it to him, quite low, as one does. The small stone takes it, and holds on to it, thin and a bit flat. Then he runs out of breath, for the first time since the world began. He is very proud.', [aura('rested'), aura('barkskin')]),
        ],
        after: 'There are six of them now. The new one is not very tall. He is standing at the back, with his hands over his ears, smiling.',
      }),
      text('One Milks From the Left', {
        place: 'near_cloud', thing: 'f_basin',
        text: 'This is Marigold. She has to be done at five and at five, or else she kicks, and then it hails in Mossmouth. She stands in the frame because of the wind. Her bell is on so that one can find her in herself.\n\n"FROM THE LEFT," says the board. "Warm hands. Talk." Under it Ilka has written what Marigold likes to hear about. It is a short list. Turnips, the sea, and that she is not the fat one.',
        choices: [
          may('Milk her', 'You warm your hands, and you tell her about turnips. It comes in long cold strings and rings in the pail. When you put your forehead against her side there is nothing there, and it leans back.', [aura('blessed_long'), aura('rested')]),
          may('Try it from the right', 'You wanted to know. Now so does Mossmouth.', [foes(['stormcrown:unmilked'], [coins(1.2), gear('uncommon')], 'It was not Marigold. She was as good as gold. It was her sister, who had been standing behind her, waiting to be asked. You have done her as well. It made two pails.')], { note: 'She has looked round at you already' }),
          may('Drink from the pail', 'It tastes of tin, and of that one morning in the year when one opens the door and it is all green. You have some on your chin. She makes a sound that is not very polite. You think that she is pleased.', [heal, aura('barkskin')]),
        ],
        after: 'The pail is full. On the board it says "THANK YOU", and in smaller letters: "Not so much about turnips."',
      }),
      text('Who Gets What', {
        place: 'long_drive', thing: 'f_notice',
        text: 'This is where they go down in the spring, and the post says which goes where. "Mossmouth, Tuesdays, soft." "Stanmoor, after the hay. NOT BEFORE." "Nether Staithe, a lovely wet one, for May." Each arm has a drop hung on it, or a sun.\n\nThe lowest is quite new, and the paint has run. "The Dry Camp. I am so sorry." There are fifty-five years of arms at the foot of it, sawn off, for places that are not there any more.',
        choices: [
          may('Look for your own village', 'You find it. It is right at the top, and the wood is quite worn. "Not at night," it says, "she cannot sleep when it does." You do not know who that was. You hold on to the post for a moment.', [aura('blessed_long'), coins(0.5)]),
          may('Turn an arm the other way', 'Only to see. Nothing at all happens for as long as it takes to grin.', [foes(['stormcrown:unmilked', 'stormcrown:stray_squall'], [coins(1.2), gear('uncommon')], 'They were halfway to Stanmoor, and it is before the hay. You have headed them off, and turned the arm back, and greased it. Nobody has seen. In the ditch lay a drover\'s purse.')], { note: 'It turns quite easily' }),
          may('Hang a sun on Mossmouth', 'There is one over, on a nail. They have had a hard year with the hail. You put it on, a bit crooked. Three days later the whole of the fishing fleet will take its shirt off, and nobody will know why.', [aura('rested'), aura('swiftness')]),
        ],
        after: 'There is another arm, and it points straight up. "Himself," it says. "A dry day, for once."',
      }),
      text('Up Here', {
        place: 'last_pitch', thing: 'f_page',
        text: 'That is what each of the flags says. The lowest is at the height of one\'s knee. "Up here! Osric Bale." It has a tin of biscuits beside it, and one can see that he had thought about it for a long time.\n\nThe highest is a hand\'s breadth below the top, and has its back to it. "Up here. Sir R. Peake (nearly)." Then there is only stone. On the very top, where nobody has been, a snail is sitting.',
        choices: [
          may('Climb up and look', 'It takes the whole of an hour and one of your nails. There is a view, and one could cry. There is also a saucer. Somebody has been bringing the snail a bit of lettuce.', [aura('blessed_long'), reveal(4, 1600)]),
          may('Pull one of the flags out', 'It was in the way. He had been holding on to it. He had only sat down for a moment.', [foes(['stormcrown:nearly_there', 'stormcrown:nearly_there'], [coins(1.2), gear('uncommon')], 'You have told them that this is it, and that they are up. They have shaken hands with you, and with each other. Then they went down, quite quickly, for there was soup.')], { note: 'It is rather stiff' }),
          may('Have a biscuit with Osric\'s flag', 'They are stale, and there is a picture of a lake on the lid. It is not so bad, down here. One can see one\'s own tent. You leave him the last one, and move the flag up by one stone.', [aura('rested'), coins(0.5)]),
        ],
        after: 'There is a new flag, on top. "I was up here before," it says. It is a very small one, and slightly sticky.',
      }),
      text('She Lets One Go Every Spring', {
        place: 'ledges', thing: 'f_nest',
        text: 'It went into the rock like a nail into cheese. It is as high as a church, and it hums when the wind is in the west. Hers are longer, says Wilfred Orme. This was one of the soft ones, from below the neck.\n\nShe eats here, because of the view. There is half a cart, and some ribs, and three bells that she has spat out. She does not like bells. On the cart it still says "FRESH EG".',
        choices: [
          may('Lay your hand on the quill', 'It is warm, and it is pulling a little, upward, as a kite does. You take a step to the side without meaning to. For the rest of the day your feet are not quite sure about the ground.', [aura('swiftness'), aura('blessed_long')]),
          may('Ring one of the bells', 'You had read that. You read it again while you are lying behind the cart.', [foes(['stormcrown:roc_chick', 'stormcrown:roc_chick'], [coins(1.2), gear('uncommon')], 'It was only the small ones. They are as large as a barn door, and they are afraid of bells. You have found the driver\'s cash box, and a boot, and in the boot a note that he has gone home on foot.')], { note: 'She does not like bells' }),
          may('Look for the pear tree', 'It is not there. But on the edge, in the lee, lies a pear stalk, and it has been laid on a bit of moss. There are nine others beside it, in a row, by size. One would not have thought it of her.', [aura('rested'), coins(0.6)]),
        ],
        after: 'There are two of them now, side by side, a hand\'s breadth apart. One can walk through. It feels as if one were being looked after.',
      }),
      text('The Fourteenth of April', {
        place: 'overdue', thing: 'f_notice',
        text: '"Nether Staithe, 14 April." It does not say which year. She should have gone down with the others, and the salt had run out, so she could not let down. She has been kept back until it comes.\n\nThey have put girths on her, and eight ropes. One of them has begun to give. She has gone so dark that the birds go to bed when they fly under her. If one stands quite still one hears her hold her breath.',
        choices: [
          may('Slacken a girth by one hole', 'It takes your whole weight. There is a long, long sound, like somebody taking off their boots, and then there is a small rain, exactly as wide as the two of you. It lasts for as long as it takes to say thank you.', [aura('blessed_long'), aura('rested')]),
          may('Tighten the loose rope', 'You mean well. You have one foot against the peg when she lets go of what she had been holding on to.', [foes(['stormcrown:unmilked', 'stormcrown:hail_ewe'], [coins(1.2), gear('uncommon')], 'That was only what had been in the corners. She is no lighter for it, but you are. In the wet grass lay fifty-five years of what people drop when they look up.')], { note: 'She has begun to hum' }),
          may('Tell her that it will not be long', 'You do not know that. But you have seen the salt, or you have heard of somebody who has. You say the name of the place to her, Nether Staithe, and what the river looks like. She has gone a little lighter along one edge.', [aura('barkskin'), coins(0.5)]),
        ],
        after: 'The ropes are lying on the grass, coiled. On the label someone has written: "14 April. A bit late. They cried."',
      }),
      text('Where It Rained', {
        place: 'hammerhead', thing: 'f_page',
        text: 'From up there one sees all of it. The wind sock is his, and so is the ladder, as far as it goes. Below stands a table with the valleys on it, drawn by somebody who had never been there, and on the valleys lie blue beads.\n\nOne bead is one day. Most of the places have a handful. There is one in the south that has none, and round it the paper is worn quite thin. A finger has gone there, again and again.',
        choices: [
          may('Put a bead there', 'You take it from the edge, from where the sea is, for the sea has enough. It rolls a little and then it lies. That evening a man in the south will go out to look at his well, and hear something, and call his wife.', [aura('blessed_long'), coins(0.4)]),
          may('Climb to where the ladder ends', 'It ends where the courage did, and it was not a small courage. Up there somebody turns over in his sleep, and he takes his ledge with him.', [foes(['stormcrown:scree_walker', 'stormcrown:scree_walker'], [coins(1.2), gear('uncommon')], 'You are down again, and so is a good part of the hill. On top of the heap lies his spyglass, and in the case is what he had put by for new boots.')], { note: 'It is a bit loose at the top' }),
          may('Count your own valley', 'Eleven days in the year seven, and a dry June. It is all quite right. There is one bead that is not blue. It is a clear one, on a Thursday, over one house, for a quarter of an hour. You remember that. You had wondered.', [aura('rested'), reveal(3, 1200)]),
        ],
        after: 'The place in the south has nine beads. The tenth is standing on the edge of the table, as if somebody had wanted to have it in his hand once more.',
      }),
      text('A Stone for Every Night', {
        place: 'crown', thing: 'f_carved',
        text: 'There is the chair. He put down a stone each night when he had counted them, and when he had enough he put the chair on top, so as to see better. That is twenty-six thousand. One can see where his knees went. From there on the stones are smaller.\n\nThe kettle is warm. Four hundred and eleven, he said, every night. And then he looked along the grass a second time, and he said, "One short." He never looked under the hat.',
        choices: [
          may('Sit in the chair', 'One sees every roof there is. They are all dry, or they are just wet enough. You had never thought that somebody might be doing that. You count, only because one does. Four hundred and eleven. And one.', [aura('blessed_long'), reveal(5, 2000)]),
          may('Put a stone down for tonight', 'You look about for a good flat one, and there is one behind you, and it is a good deal larger than you had thought. It has got a neighbour.', [foes(['stormcrown:thunderhead'], [coins(1.2), gear('uncommon')], 'He had only come to be counted. Nobody had, that day. You have said a number, and he has gone and lain down with the others. You have laid your stone, and under the place there was a tin.')], { note: 'It is getting dark' }),
          may('Make the tea', 'You know where everything is, after a minute. You put it by the arm of the chair, on the left, where the ring is worn into the wood. There are two cups. The second one has never been used. You rinse it all the same.', [aura('rested'), aura('barkskin')]),
        ],
        after: 'There are two chairs. On the line hangs a pair of socks, and they match.',
      }),
      text('Take Hold', {
        place: 'anvil_ground', thing: 'f_winch',
        text: 'The ring is as thick as a man, and it is older than the rope. The rope is older than you. It goes straight up, and at the other end is a bull. He was a dowry once. He has not rained for fifty-five years, and he does not know anybody any more.\n\nIn the rock before the ring there are two hollows, side by side, as long as a pair of boots. Somebody has stood there. "TAKE HOLD," says the board, "IF I AM NOT HERE."',
        choices: [
          may('Stand in the hollows, and take hold', 'They fit. They would fit anybody by now. It pulls so that your teeth sing, and you hold on, for as long as you can, and that is not very long. When you let go somebody behind you says "I\'ve got it," and there is nobody.', [aura('might'), aura('blessed_long')]),
          may('Call him by his name', 'You call up "Red!" as one calls in a cow. It goes very quiet. Then he answers, and it is not only he.', [foes(['stormcrown:thunderhead', 'stormcrown:spark', 'stormcrown:spark'], [coins(1.2), gear('uncommon')], 'It was the wrong name. That is what the others call him. But he had looked, for a moment, and the rope went slack, and three years\' worth of things came down it.')], { note: 'He is listening. One can tell by the rope' }),
          may('Splice the worn place', 'It is at the height of your chest, where the hands go. You have seen it done. You put in what you have, a bootlace, and a bit of your sleeve. Up there he shifts his weight, and it holds.', [aura('barkskin'), coins(0.6)]),
        ],
        after: 'There are more hollows in the rock. There are nine pairs now, one behind the other. Some of them are quite small.',
      }),
    ],
    wagon: [text('Wagon of Iron Helmets', { says: 'Four hundred iron helmets for the mountain, with a spike on top, for the look of it. The driver had one on. It is a good-looking scorch, all the way down him, and out at the boots. The cash box is of wood, and is quite well.' })],
    courier: [text('Courier, Out of Breath', { says: 'He was told that it was at the top. It was at the next top. He has lain down at the fourth one with his head on the bag, and there is a small brown cloud asleep on his chest. It is raining on him, very gently. The bag is dry.', gives: [coins(0.6), reveal(3, 1200)] })],
    hollow: [text('Snow Hole', { says: 'They have dug it properly: a bench, a shelf, a hole for the smoke. "Here for the night," is scratched in the wall, forty-one times. The last time they had only got as far as "Here". What they had been carrying is on the shelf.', gives: [coins(0.45), gear('uncommon')] })],
    perch: [text('As Far as One Gets', { says: 'It is not the top. One finds that out when one gets here. There is a box for those who have to sit down for a bit, at that point, and look at something that they can manage.', gives: [gear('uncommon'), coins(0.35)] })],
    bones: [text('Something That Fell a Long Way', { says: 'Ribs, and a great deal of sky in between. It must have flown over, once, and thought that it would just stop here for a moment. Nobody has moved a thing. They hang their washing on it.', gives: [coins(0.6)] })],
    view: [
      text('Over the Clouds', { says: 'It is a sea, and it is white, and there is a man walking about on it with a crook. You rub your eyes. He is still there, and he has just counted something, and is not happy with it.' }),
      text('The Whole Continent', { says: 'There it all is. It would fit on a table. In the north-east forty threads of smoke are standing up, quite straight, side by side, as if somebody had planted them. You had not thought that one could see it from everywhere.' }),
    ],
    shrine: [
      text('Lightning Bell', { says: 'It has no clapper, it is rung from above. One stands under it for a moment, and thinks about whatever one has put off. Then one generally goes and does it.' }),
      text('The Shepherd\'s Stool', { says: 'It has one leg, so that he should not go to sleep. He has not been for a long time. Somebody has knitted it a sock.' }),
    ],
    notice: [text('Rules of the Mountain', {
      text: '"BY ORDER. Lightning is to be reported to the officer on duty." The rest of it is ash. So is the officer on duty, there are his boots.',
      choices: [
        may('Finish the notice for him', '"In person," you write. You empty out his boots, and set them side by side. The money was in the left one.', [coins(0.5)]),
        may('Stand where he stood', 'You stand there. The hair on your arms stands as well. Somebody below shouts: "He is doing it wrong!"', [foes(['@beast', '@beast'], [coins(0.6), gear('uncommon')], 'They go out like lamps. From below comes a scatter of applause, and a number, held up on a board. It is an eight.')]),
      ],
    })],
    hermit: [
      text('He Teaches a Cloud to Sit', {
        text: '"Sit," he says. It is a small one, about as big as a cow. It rains on his boots. "Good boy," he says. "We are at the very beginning," he tells you. "I have been here for six years."',
        who: { name: 'Absalom Peat', title: 'At the Very Beginning', look: 'folk_monk' },
        choices: [may('Say "sit"', 'It sits. The two of you look at each other. "It has never," he says, and his voice goes. He gives you what he had been going to give to the cloud, for when it had passed.', [gear('uncommon')]), may('Let it rain on you for a bit', 'It is warm. You had had no idea how much of the way here you had still had on you.', [heal, aura('rested')], { again: 30, open: true })],
      }),
      text('The Other Climber', {
        text: '"Everybody asks me when I got to the top," she says. She is knitting. "I got as far as this. It has a wall behind it, and the sun in the morning. I thought, what is the matter with this?" It is a very long scarf.',
        who: { name: 'Lettice Moor', title: 'What Is the Matter With This?', look: 'folk_huntress' },
        choices: [may('Sit down next to her', 'There is nothing the matter with it.', [aura('blessed_long')], { again: 30, open: true }), may('Ask who has been past', 'She has their names, all of them, and when they went up, and in nine cases when they came down. "One waves," she says. She knows where they left their things.', [reveal(5, 1300), coins(0.2)])],
      }),
    ],
    deserter: [text('The One Without a Helmet', {
      text: '"There were forty of us," he says, "and I had lost mine. I was to be flogged for it on the Friday. On the Thursday there was a bit of weather." He looks at his hands. "They are all still standing up there," he says. "I went round and closed their eyes."',
      who: { name: 'Private Ambler', title: 'He Had Lost His', look: 'folk_corporal' },
      choices: [may('Buy something that is not iron', '"It is all leather," he says, "and bone, and wood. I have gone right off the other."', [gear('uncommon')], { costs: { coins: 0.7 } }), may('Give him your hat', 'He turns it round and round. It has not got a spike. He puts it on, and shuts his eyes, and nothing happens. It goes on not happening. He tells you where all of the rest is lying.', [reveal(5, 1300), coins(0.3)])],
    })],
    quarrel: [text('Whose Weather', {
      text: '"It is over my roof," says the one. "It came out of my field," says the other. It is a cloud, a small one, quite black, and they have each got a rope on it. The goat has got a rope on it as well. No, the goat has eaten one of the ropes.',
      who: { name: 'Jory Tray', title: 'Over His Roof', look: 'folk_farmer' },
      choices: [
        may('It is his', 'He leads it off, talking to it. It goes along on its string, and looks back. He pays you. Her beans, she says, had been a nuisance anyway.', [coins(0.55)]),
        may('It is hers', 'She takes the string off it. "It knows where it lives," she says. It goes and rains on him, thoroughly, for about a minute. Then it goes home. You are paid for the minute.', [coins(0.6)]),
        may('Give it some salt', 'It comes down to you, and takes it out of your hand. It weighs nothing at all, and it is trembling. When you look round, they have both let go. "We had been shouting," she says. "They do not like that."', [coins(0.45), aura('swiftness')]),
      ],
      after: 'It is lying down between the two houses. They walk round it on tiptoe.',
    })],
    riddle: [text('The Choir Stone', {
      text: 'It has got its mouth open. It has had it open for four thousand years, and is still waiting for the others. You are close enough to hear what it is going to be:\n\n"I speak all languages and I never learned one. I have the last word, always, and I have never once had the first."',
      choices: [
        may('An echo', '"An echo," says the stone, and "an echo," says the next one, and it goes off along the ridge from one to the other, until you can only just hear it. It is what they had been waiting for. Something is handed down to you.', [coins(0.8), gear('uncommon')]),
        may('Thunder', '"It does have the first," says the stone. "You have not been here long."', [coins(0.15)]),
        may('My mother', 'There is a pause. "Mine too," says the stone.', [coins(0.25)]),
      ],
      after: 'It takes a breath. It is about to begin.',
    })],
    grave: [text('Lightning, Aged Nine', { text: '"SHE RAN AHEAD." It is a flat piece of iron, and it has melted at the one corner, and set, like the corner of a page that somebody has turned down.', kin: { who: 'stormcrown:marten', word: 'Twelve times, and I have never minded it. People think that is brave. Everybody has a good laugh about it, Marten Sole, struck twelve times.\n\nThe first was hers. I was holding her hand. It went through her and into me, and it left me here. So I go back and stand in it. I think, one of these days it will remember that it has forgotten something.\n\nTurned down, you say? The corner? Then she has only stopped reading for a moment. Here. Take it. She would have run after you with it.' } })],
    idol: [text('The Rod', {
      text: 'It is a rod of iron as high as a mast. People put a coin in the bowl, and lay a hand on the rod, and count to nine. Nobody will tell you what happens at ten. They say that nobody has ever told them.',
      choices: [
        may('Pay, and count to nine', 'At seven your teeth begin to hum. At nine you let go. The world has gone very sharp round the edges.', [aura('might')], { costs: { coins: 0.25 }, again: 60 }),
        may('Pay, and count to ten', 'Eight. Nine.', [luck([1, 'Ten. "Well," says somebody, "it is about time." There is nobody there. You have got something in your hand.', gear('uncommon'), hurt(0.5)], [1, 'Ten. You are lying down. You have been lying down for some time. You can remember every single birthday you ever had.', hurt(0.5), aura('blessed_long')])], { costs: { coins: 0.25 } }),
        may('Take the money', 'The bowl is of iron as well. You had not thought of that.', [coins(0.9), hurt(0.4)]),
      ],
    })],
    beast: [text('The Eldest Lamb', { foe: 'stormcrown:f_eldest', says: 'She ought to have been in the valleys sixty years ago. She goes now, all at once, and somewhere far down there a field gets wet that had given up on it. What she had been carrying about in her comes down here: hats, mostly, and one good thing.', gives: [gear('rare'), coins(0.55)] }), text('Miss Rook', { foe: 'stormcrown:f_miss_rook', says: 'The ledge is as neat as a parlour. Watches on the left, medals on the right, and a row of small flags that say "First". There are nineteen of them.', gives: [gear('rare'), coins(0.6)] })],
    eyrie: [text('Nest Made of Flags', { says: 'They are all the same flag. Every expedition had brought one, and somebody had need of something soft. There are three eggs in it, and somebody\'s chronometer, still going, being sat on.', gives: [coins(0.6), luck([2, 'Nobody is at home.'], [1, 'Somebody comes home, and she has seen what you are doing from a long way off.', foes(['@beast'], [coins(0.4)], 'You wind the chronometer, and put it back under the eggs.')])] })],
  },
});
