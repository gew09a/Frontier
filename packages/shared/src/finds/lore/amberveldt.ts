import { across, aura, coins, foes, gear, goods, heal, hurt, lore, luck, may, reveal, text } from '../write.ts';

/** The Amberveldt: grass to the horizon and nobody owns a wall. The Host has brought fences, and has to keep going back for them. */
export const AMBERVELDT_FINDS = lore({
  region: 'amberveldt',
  boons: ['swiftness', 'might', 'rested', 'barkskin'],
  sets: [
    {
      id: 'amberveldt_fence', name: 'The Fence, From Both Sides', kind: 'page',
      blurb: 'The Host sent a man to put a fence across the Amberveldt. It was to be two hundred miles long. He kept a diary, and somebody has written on the backs.',
      parts: [
        'Began today. Forty posts. The riders came and watched. One of them asked, very civilly, what it was. I said, a fence. He asked who was in it. On the back: "He could not tell us. We were worried for him."',
        'Forty posts. Yesterday\'s forty are gone. I have found them. They have been set up again half a mile off, in a circle, and there are people dancing in it. On the back: "They were just the right height."',
        'Forty posts, and guards. In the morning the posts are there, and the wire has gone, and so have the guards\' trousers. On the back: "We needed something to hang on the wire."',
        'I asked the old woman whether she understood what a fence is for. She said, "Of course. It is so that you know where you are." She looked at me then in such a way. On the back: "He cried, a little. We gave him a horse."',
        'I have worked out that if one builds a fence long enough, and it bends ever so slightly, one ends up where one began. I have eleven miles of it. On the back: "He is very happy. He is in it. We take him soup."',
        'Took it down today. Forty posts. It goes a great deal faster. On the back there is nothing, only the print of a hoof, and it has been signed.',
      ],
      whole: 'There are riders here who have a man with them who cannot ride. He is tied on. They will tell you that nobody can find water as he can: he always knows where he is.',
      gives: [coins(1.5), gear('rare', 'waist')],
    },
    {
      id: 'amberveldt_wind', name: 'Lies the Wind Told', kind: 'stone',
      blurb: 'The riders have no books. They say that the wind tells you things, and that most of it is lies, but good ones. When they hear a very good one they put up a stone.',
      parts: [
        '"IT TOLD ME THAT IT WAS NOT GOING FAR."',
        '"IT TOLD ME THAT THE GRASS WAS THE SEA ONCE, AND IS ONLY WAITING FOR US TO LOOK AWAY."',
        '"IT TOLD ME SHE HAD ASKED AFTER ME."',
        '"IT TOLD ME THAT MY HORSE COULD SPEAK, AND HAD BEEN TOO POLITE."',
        '"SHE HAD, THOUGH."',
      ],
      whole: 'You go back to the third one, and stand there for a bit with your hat off. The wind goes over the grass, and it leans down as if it wanted to tell you something. You are not going to repeat what it was.',
      gives: [coins(1.2), gear('rare', 'neck')],
    },
  ],
  yields: {
    herb: [{ id: 'goldwort', name: 'Goldwort', desc: 'For the wind. Not against it, the riders say, only for it.', worth: 94 }, { id: 'sweetgrass', name: 'Sweet Grass', desc: 'They plait it into the mane, and then it is a feast day.', worth: 90 }],
    ore: [{ id: 'veldamber', name: 'Red Amber', desc: 'It is what is left of a forest. The grass had a hand in that.', worth: 116 }, { id: 'ochre', name: 'Red Ochre', desc: 'For horses, faces and doors, for those who have got doors.', worth: 98 }],
    fishing: [{ id: 'mudfish', name: 'Waterhole Catfish', desc: 'It was all there was in that hole, and it had been drinking it.', worth: 46, eat: 0.75 }],
    bees: { id: 'steppehoney', name: 'Steppe Honey', desc: 'The nest is in the ground. One finds it with one\'s horse.', worth: 72, eat: 0.8 },
    fruit: [{ id: 'veldplum', name: 'Veldt Plums', desc: 'Dry, and dark, and they keep for ever, and you can throw them at people.', worth: 36, eat: 0.65 }, { id: 'groundnut', name: 'Ground Nuts', desc: 'Something else has dug them up for you. It is still looking.', worth: 34, eat: 0.65 }],
  },
  beasts: {
    the_laugh: { name: 'The Laugh', title: 'It Has Heard This One', kind: 'swift', level: 27, body: 'hyena', scale: 1.6, tint: ['#c08a3c', 0.4], abilities: ['e_rend', 'e_hamstring', 'e_rally'], trophy: { name: 'Jaw of the Laugh', desc: 'If you put it on a shelf, sooner or later somebody will tell it a joke.' } },
    standing_up: { name: 'Standing Up', title: 'It Had Been Lying Down', kind: 'brute', level: 29, body: 'mammoth', scale: 0.9, tint: ['#b98a45', 0.5], abilities: ['e_trample', 'e_ground_slam', 'e_boar_charge'], trophy: { name: 'A Tuft of the Horizon', desc: 'Everybody had thought that it was a hill. There was a stone on top.' } },
  },
  texts: {
    heart: [
      text('Thirty Summers', {
        place: 'the_lie', thing: 'f_page',
        text: 'Somebody has dug down through it, with a ladder and a rule. Every summer lies on top of the one before, as thick as a mattress, yellow, and quite dry. They have been labelled. "Last year." "The wet one." "The year the bridge went."\n\nAt the twenty-second there is a croquet hoop, still upright. At the twenty-sixth there is a straw hat, pressed as flat as a plate. The ladder ends at the thirtieth. It has not come to the ground. It is warm down there.',
        choices: [
          may('Climb down to the hat', 'You smell it before you get there: hot and sweet, a summer that nobody ever got up out of. You stay for as long as you dare. When you are at the top again it is evening, and there is grass in your ears that is older than you are.', [aura('blessed_long'), coins(0.4)]),
          may('Put a hand on the bottom', 'It is not only warm. There is somebody in it.', [foes(['amberveldt:stray_spark', 'amberveldt:stray_spark', 'amberveldt:stray_spark'], [coins(1), gear('uncommon')], 'You sat on the last of them until it was out. There is a hole in your trousers. There is also a purse down here, quite brown, with the coins stuck together.')], { note: 'It is warmer than it ought to be' }),
          may('Pour water down it', 'There is a barrel. It takes the whole of it, and that is enough for two summers. Far below something sighs, and it smells like washing day. Twenty-eight to go.', [aura('barkskin'), reveal(3, 1200)]),
        ],
        after: 'There is one rung more. "This year," says the label.',
      }),
      text('Counter Two', {
        place: 'the_ricks', thing: 'f_notice',
        text: 'It is a bank. Every rick has a number, and a roof, and somebody who has counted it. There are two counters. Over the first it says PAYING IN. Over the second it says PAYING OUT, and there is a cobweb across it.\n\nA form is lying there. "I wish to withdraw (NUMBER) straws, for the purpose of (PURPOSE)." Somebody filled it in once, a long time ago. "ONE," it says. "TO CHEW."',
        choices: [
          may('Pay something in', 'There is a straw on your sleeve. It is weighed, and entered, and you are given a receipt with a seal the size of a saucer. As you go out the man with the bucket salutes you. You are a customer.', [aura('blessed_long'), coins(0.5)]),
          may('Withdraw one', 'There is a silence. Somewhere a bell begins to ring.', [foes(['amberveldt:hay_thief', 'amberveldt:hay_thief', 'amberveldt:hay_thief'], [coins(1.1), gear('uncommon')], 'They had come about the same rick. They have been trying for years, they say, and nobody ever told them that there was a form.')], { note: 'It has not been done for years' }),
          may('Count one of them again', 'Number nine. Eleven thousand four hundred and six, it says. You get as far as three hundred, and then you lean against it, only for a moment. It is very soft, for money.', [aura('rested'), reveal(2, 900)]),
        ],
        after: '"BACK SHORTLY," it says at Counter Two. The cobweb has been dusted.',
      }),
      text('The Night Shift', {
        place: 'cold_forge', thing: 'f_basin',
        text: 'By day a woman stands at it, up to her knees, and makes hinges. The doors that they are for are waiting along the shore. At night, when she has gone home, the hammer goes on.\n\nYou look at what is lying on the anvil. It is not a hinge. It is a latch, very small, and filed so smooth that nobody could hurt himself on it. There is a whole row of them, for doors about as high as your knee. In the tongs there is a grey feather.',
        choices: [
          may('Finish it', 'You give it the last six strokes, and every one of them hisses. You lay it down beside the others. When you have gone a little way you hear, out over the water, very carefully, somebody shutting a door for the first time.', [aura('blessed_long'), coins(0.4)]),
          may('Wait for them', 'They come at eleven, in step, on very long legs. They do not care to be looked at while they work.', [foes(['amberveldt:lake_crane', 'amberveldt:lake_crane'], [coins(1.1), gear('uncommon')], 'One of them has left you its apron. It is good leather. It was made for somebody with no shoulders at all.')], { note: 'It is ten to eleven' }),
          may('Oil the hinges on the shore', 'Up the row, and down again. One after another they stop squeaking. In the end it is so quiet that you can hear the lake.', [aura('swiftness'), aura('rested')]),
        ],
        after: 'Out on the water stands a little house, on one leg. It has a door. The door is shut.',
      }),
      text('It Was There This Morning', {
        place: 'kettles', thing: 'f_basin',
        text: 'A family had its breakfast here this morning. One half of the table is standing on the grass, laid. The other half is laid as well, but there is nothing under it. The teapot is exactly on the edge.\n\nThe hole goes straight down, as round as a plate. Somebody has called something into it, and has written the answer on a board. "MOTHER ALL RIGHT. LANDED SOFT. SAYS IT IS COOLER. WANTS HER KNITTING."',
        choices: [
          may('Let down the knitting', 'It is on the chair. You let it down by the wool, and the wool runs, and runs. Then there are two tugs. You tie your end to the table leg. It is going to be a good long scarf by the time they have got her up.', [aura('blessed_long'), coins(0.4)]),
          may('Pour yourself some tea', 'Somebody is laughing. Three of them are sitting on the rim of the next one. They have been waiting for this all morning.', [foes(['amberveldt:laugher', 'amberveldt:laugher', 'amberveldt:laugher'], [coins(1.1), gear('uncommon')], 'They have gone home, wiping their eyes. The teapot is still standing. You do not know how.')], { note: 'It is on the far half' }),
          may('Put stakes round all of them', 'A stake, and string, and a rag on it so that one sees it. When you have done the last you stop, and think, and go back, and move the whole lot out by a yard.', [reveal(4, 1200), aura('barkskin')]),
        ],
        after: 'The table has been moved back a yard. A string goes down from it. Something is coming up. It is jam.',
      }),
      text('High Water, 4.12', {
        place: 'grass_sea', thing: 'f_lookout',
        text: 'There is a quay, and there are boats, tarred, with their oars in. There is a mast with a lamp on it. It is eleven miles from here to any water that would wet your ankles.\n\nThe grass comes in against the planks, long and slow, and goes out again. There is a board with the tides. "HIGH WATER, 4.12." You look at the sun. It must be about four.',
        choices: [
          may('Get in, and cast off', 'You feel very foolish until about twelve minutes past. Then there is something under the keel. You do not row. You lie on your back, and it goes by on both sides, hissing, and you are home before supper, from quite another direction.', [aura('blessed_long'), aura('swiftness')]),
          may('Fish', 'There is a rod in the second boat. The line is hardly out when you have a bite.', [foes(['amberveldt:veldt_runner', 'amberveldt:veldt_runner'], [coins(1.1), gear('uncommon')], 'You throw back the small one. The large one had swallowed a saddlebag.')], { note: 'Something is running out there' }),
          may('Light the lamp', 'It is not dark yet, but somebody may be late. A long way out, in the middle of all that gold, a hand comes up over the grass, and waves, and goes on.', [reveal(4, 1400), coins(0.3)]),
        ],
        after: 'One boat fewer. There is a wet rope on the bollard.',
      }),
      text('Kindly Take Off Your Boots', {
        place: 'lying_lion', thing: 'f_basin',
        text: 'It lies as cats lie, with its chin on its paws. It is a quarter of a mile long, and it is a hill. "KINDLY TAKE OFF YOUR BOOTS," says a board, and there is a rack for them.\n\nBetween the paws the ground is warm. It always has been. Somebody has put down a saucer, as large as a cartwheel, and it has been licked quite clean. What one takes for the wind comes every eleven seconds, and smells a little of fish.',
        choices: [
          may('Fill the saucer', 'It takes forty trips with a bucket, and a good-natured cow. You put down the last one on tiptoe. Nothing happens, of course. It is a hill. But all the rest of that day the ground hums, so low that one only feels it in one\'s teeth.', [aura('blessed_long'), aura('barkskin')]),
          may('Scratch it behind the ear', 'It is a long climb, and you use a rake. You have just found the right spot, and a whole valley has begun to stretch, when somebody comes who considers that that is his ear.', [foes(['amberveldt:quillmane', 'amberveldt:quillmane'], [coins(1.1), gear('uncommon')], 'It has turned its head a little to the other side. Strictly speaking that is a landslide. It has brought down all sorts of things.')], { note: 'It is a long way up' }),
          may('Lie down, and breathe with it', 'In, for eleven. Out, for eleven. You only meant to do it once or twice. When you wake you are further up than you were, and somebody has tucked you in, with a piece of turf.', [aura('rested'), heal]),
        ],
        after: 'The saucer is empty again. On the board somebody has added "HILL", with a question mark.',
      }),
      text('One Square Yard', {
        place: 'last_turn', thing: 'f_notice',
        text: 'They had their turn last year. It is black here as far as one can see, the ground, and the trees, and the ring where the tent stood. They have stayed to see it through. They have put a fence round a piece no larger than a tablecloth, and inside the fence it is coming up.\n\nIt is so green that it looks like a mistake. One can see that they have sat before it every evening, all five of them. A card hangs on the gate. "DO NOT CLAP. IT IS SHY."',
        choices: [
          may('Sit down, and look at it', 'It is grass. After a quarter of an hour one blade stands up, all at once, like somebody who has remembered something. You do not clap. You hold on to the edge of the bench with both hands.', [aura('blessed_long'), aura('rested')]),
          may('Look what is moving in the ash', 'You had taken it for a calf. It is small, and orange, and it has seen the green too.', [foes(['amberveldt:grass_fire'], [coins(1.1), gear('uncommon')], 'You have stamped it out, and ruined both of your boots. They bring you a chair. Then they go away, and talk, and bring you their best hat.')], { note: 'Something is moving in the ash' }),
          may('Give it some water', 'There is half a flask left. It goes in at once, with a noise like a thank you. The next day, they say, there was a daisy, and Grandfather had to go behind the wagon for a bit.', [coins(0.5), aura('barkskin')]),
        ],
        after: 'They have had to move the fence. It was standing on it.',
      }),
      text('Length of Stay', {
        place: 'red_fence', thing: 'f_page',
        text: 'There is a book at the gate, for visitors. It is beautifully kept. "NAME: Dapple. ACCOMPANIED BY: forty-one others. LENGTH OF STAY: a few days." That was nine years ago. Under REMARKS there is the print of a hoof.\n\nYou can hear them, three fences further in. They have good water, and good hay, and they have been asked whether there is anything else they would like. They are all standing on the side towards home, and along there the ground has been walked down into a ditch.',
        choices: [
          may('Sign them out', 'You do it properly, all forty-two, with the date and the time. "DEPARTED." You leave the book open, where one sees it. It is only paper. But it is the first thing in there that is going to have been true.', [aura('blessed_long'), coins(0.4)]),
          may('Lift the latch', 'It is well oiled. So are those who look after it.', [foes(['amberveldt:saddle_guard', 'amberveldt:saddle_archer'], [coins(1.1), gear('uncommon')], 'Dapple has come out. Only Dapple. She looks at the book, and eats the page, and goes back in to tell the others.')], { note: 'There is somebody at the gate' }),
          may('Read the remarks', '"Good hay. The company is mixed. I should like to go home now." You turn over. "I should like to go home now." It has been pressed in a little harder every year, and by the last page one can see the table through it.', [reveal(3, 1200), aura('might')]),
        ],
        after: '"NAME: Dapple. LENGTH OF STAY:" and then somebody has crossed out the line altogether.',
      }),
      text('The Mounting Block', {
        place: 'thorn_ride', thing: 'f_carved',
        text: 'It stands beside the ride, three steps up and three steps down, painted white. On the one side the steps have been worn hollow by boots. That is where one gets on. On the other side, where one gets off, they are as sharp as on the day when they were cut.\n\nThe horses are tied along the rail. All of them have a mark across the back where the hair no longer grows. They look at you, and they look at the block, and they look at you again.',
        choices: [
          may('Go up, and down on the other side', 'That is all. You do it once more, slowly, so that everybody can see. There is not a sound along the rail. One in the middle has shut its eyes.', [aura('blessed_long'), aura('swiftness')]),
          may('Let out a girth', 'Only by one hole. You hear it let out its breath. You hear the next one do it, and the next, and then a voice from the saddle would like to know who that was.', [foes(['amberveldt:saddle_guard', 'amberveldt:saddle_guard'], [coins(1.1), gear('uncommon')], 'They are sitting on the ground. It is years since they sat on the ground. One of them is patting it.')], { note: 'Somebody is still sitting on it' }),
          may('Rub them down with some grass', 'Each of them, across the back, where it is bare. It takes until the stars are out. As you go along the rail every one gives you a push with its head, and by the end you have been pushed right to the road.', [aura('rested'), coins(0.4)]),
        ],
        after: 'There is a scratch on the other side. It is from a hoof.',
      }),
      text('The Stone at the End', {
        place: 'long_wait', thing: 'f_carved',
        text: 'They come over the hill, one behind the other, as far as one can see. Everybody has his own, and puts it down when he has to go and look after something. "Back soon," it says on some of them. At the front there is a door. It is shut. There is nothing round it.\n\nNobody can tell you what it is for. That is not what one asks here. One asks "Who is last?" The stone at the end is quite small, and still warm.',
        choices: [
          may('Say "I am"', 'You put one down behind it. There is a stir, all the way up the line and over the hill, as of a great many people who have taken half a step. "Good morning," says somebody whom you cannot see. "It is coming along nicely."', [aura('blessed_long'), aura('rested')]),
          may('Go and open the door', 'It is not even locked.', [foes(['amberveldt:pusher', 'amberveldt:pusher_sling'], [coins(1.1), gear('uncommon')], 'They had had the same idea, and had been working up to it for years. There is another line behind the door. It is coming the other way.')], { note: 'You would be pushing in' }),
          may('Carry the last one to the front', 'It is only small. You put it down before the door and look round, and nobody says a word. But when you are back at the end, the whole two miles of them have turned a little, to see for whom you had done that.', [coins(0.5), reveal(3, 1200)]),
        ],
        after: 'The last stone says: "Behind the person with the boots."',
      }),
      text('Not Finished', {
        place: 'salt_licks', thing: 'f_notice',
        text: 'There are nine of them, each on a stone of its own, and all of them have been licked. It has taken a thousand years. One has a hole through which one sees the evening. One is a cow from the front, by somebody who had only ever seen a cow from the front.\n\nThe largest is in the middle, behind a rope. "NOT FINISHED," it says. In the grass before it there is a hollow, and a stool, where the critics sit.',
        choices: [
          may('Look at it for a long time', 'At first it is a lump. Then you walk round it. Then you sit down. It is the moment when one\'s mother comes back over the hill, and she is not hurrying, because nothing is the matter. It is also a lump.', [aura('blessed_long'), coins(0.3)]),
          may('Have a lick', 'It is very good salt. Behind you somebody clicks his tongue. It is not a tongue.', [foes(['amberveldt:lick_scorpion', 'amberveldt:lick_scorpion'], [coins(1.1), gear('uncommon')], 'You have altered it, one cannot deny that. There is a small flat place on the left. By the evening three cows are standing before it, and not one of them says anything.')], { note: 'There is a rope' }),
          may('Write a review', '"Strong, and rather dry," you write, and pin it to the rope. The next morning it is gone. It was on good paper.', [coins(0.5), aura('rested')]),
        ],
        after: '"NOT FINISHED." Under it somebody has licked, quite small: "NEARLY."',
      }),
      text('The Joke', {
        place: 'laughing_road', thing: 'f_basin',
        text: 'The wagon is never alone. They come along behind it, forty paces off, and when it stops they stop. There is a line in the dust, and behind the line are eight hollows, side by side, each as wide as somebody sits.\n\nThey have never crossed it. They sit there and look at the boxes, and now and then one of them begins, and it goes along the row. You sit down in one of the hollows, to see what they see. A wagon. Boxes. People, pulling. They are all going to the same place, and they are taking such care not to be late.',
        choices: [
          may('Laugh', 'You cannot help it. It goes on until your ribs hurt. The woman at the wagon turns round, and looks at you, and then she has to put down the rope and hold on to a wheel. "Oh dear," she says. "Oh dear. Yes."', [aura('blessed_long'), heal]),
          may('Step over the line', 'From their side. That makes it somebody\'s turn.', [foes(['amberveldt:laugher', 'amberveldt:laugher', 'amberveldt:laugher'], [coins(1.1), gear('uncommon')], 'They have gone back to the forty paces. One still has the hiccups. They have left you the best piece, as one does for somebody who has been good company.')], { note: 'They have all stopped laughing' }),
          may('Draw the line ten paces further back', 'With your heel, the whole length of it. They look at it, and they look at you. Then they get up, one after the other, and sit down again behind the new one, and one of them bows.', [coins(0.5), aura('barkskin')]),
        ],
        after: 'There are nine hollows.',
      }),
      text('Eleven Notes', {
        place: 'clay_ground', thing: 'f_carved',
        text: 'They went under standing, all at once, and the horns still stick out, two and two, rank behind rank, every one pointing to the water. A small hammer hangs on a post, by a string.\n\nYou tap the nearest. It rings. The next is a little higher. Somebody has tied red wool to eleven of them, here and there, over the whole field, and pinned a slip of paper to the post with eleven dots on it.',
        choices: [
          may('Play it', 'One has to run. The last is right at the other end. It is what one whistles in the evening, when one brings them in, so that they know that it is only oneself. When it has died away they are all standing a little easier.', [aura('blessed_long'), reveal(3, 1200)]),
          may('Tap one that has no wool on it', 'It is a deep one. It is not quite so empty as the others.', [foes(['amberveldt:clay_ram', 'amberveldt:clay_ram'], [coins(1.1), gear('uncommon')], 'They have gone back to their places, and pulled up the ground to their chins. In the hole lies a bell, and the week\'s money of whoever had been leading them.')], { note: 'It sounds occupied' }),
          may('Clean the clay out of a few', 'With a twig. You do one whole row. When the wind gets up in the evening it is not a ringing any more, along there. It is more like breathing.', [aura('rested'), coins(0.4)]),
        ],
        after: 'There is a twelfth piece of wool. It is a very long way off.',
      }),
      text('Quite Far Enough', {
        place: 'east_break', thing: 'f_notice',
        text: 'There are seven fences. The first is sound, and a few yards beyond it comes the next, and so on, and each has fewer rails. Somewhere among them the ground stops. The last of all one sees only as a line, a good way out, hanging, with a bird on it.\n\nOn every one of them is the year. And under the year, always in the same hand: "THAT IS QUITE FAR ENOUGH."',
        choices: [
          may('Help with the next one', 'An old man is digging holes for the posts, eight yards back. He gives you the other shovel. "My father began over there," he says, and points straight out into the air, where there is a cloud. You do four. He paints the year on.', [aura('blessed_long'), aura('barkskin')]),
          may('Lean over, and look', 'It is a long way down, and on the way down somebody has got a light in the window.', [foes(['amberveldt:loose_ground', 'amberveldt:edge_light'], [coins(1.1), gear('uncommon')], 'It has given back a bit. It came up with a crunch, and fitted. With it came half a garden, and a gatepost with somebody\'s savings in it.')], { note: 'It crumbles' }),
          may('Say it aloud', '"That is quite far enough." You say it as one says it to a dog. There is a silence. A pebble that had been going to fall thinks better of it.', [coins(0.4), aura('swiftness')]),
        ],
        after: 'There are eight. On the eighth it says: "WE MEAN IT."',
      }),
      text('The One That Is Out', {
        place: 'whistling_field', thing: 'f_ribbons',
        text: 'They have been put here so that the wind knows where it is. Each has its holes, and each has a note of its own, and all together they make about a quarter of a tune, over and over again. One of them is out.\n\nIt is not out by much. They have moved it, one can see that by the ground, a hand to the left, and a hand to the right, and once the whole way round. There is a bench, and a hat full of little corks. Somebody has given up a good many evenings to this.',
        choices: [
          may('Put a cork in the third hole', 'You do it without thinking. The next time it comes round it is right. It is so right that you find that you have a hand over your mouth. The wind stops. Then it goes back to the beginning, and this time it goes on to the end.', [aura('blessed_long'), coins(0.5)]),
          may('Blow into it yourself', 'It is louder than you had thought. Somebody hears it who has been looking for the way home since the spring.', [foes(['amberveldt:dust_devil', 'amberveldt:dust_devil'], [coins(1.1), gear('uncommon')], 'It has calmed down, and is going round your ankles, like a cat. In the middle of it are a hat, a love letter, and a small roof.')], { note: 'It carries a long way' }),
          may('Sing with the wrong one', 'There is nothing the matter with it. It is only in another song. You take the second voice. It is dark before the others notice, and then, one after another, they come in.', [reveal(3, 1200), aura('rested')]),
        ],
        after: 'It is out again. Somebody has hung a card on it. "WE HAVE GOT USED TO IT. PLEASE LEAVE."',
      }),
      text('Second', {
        place: 'the_straight', thing: 'f_carved',
        text: 'There is a wood of them along the finish, flags, and cups, and horses in stone, and on every one of them it says FIRST. Forty-one people live in Windrest, and forty-three of them have won here.\n\nBehind the last of the flags, low down in the grass, is a small post. One only finds it if one has dropped something. "SECOND," it says. There is a date on it, and a name, and the name of a horse. In front of it lies some clover, quite fresh.',
        choices: [
          may('Put it in the front row', 'You find a place for it between two cups. By the evening people have begun to stop there. "What, really second?" somebody says. "How did he do it?"', [aura('blessed_long'), coins(0.4)]),
          may('Say that you would race anybody', 'You only say it to yourself. One should not say that on the Straight.', [foes(['amberveldt:veldt_runner', 'amberveldt:veldt_runner'], [coins(1.1), gear('uncommon')], 'You have come in third. But you have come in. They wait at the post until you have got your breath back, and look politely the other way.')], { note: 'Something has pricked up its ears' }),
          may('Bring some more clover', 'A horse comes across, an old one, white about the nose. It eats the clover. Then it stands beside the post for a bit, on three legs, with its ears forward, as if there were still something to be seen down there.', [reveal(3, 1200), aura('rested')]),
        ],
        after: 'There are two now. "SECOND AS WELL," says the other.',
      }),
      text('Nearly', {
        place: 'feather_steps', thing: 'f_basin',
        text: 'What falls off here has generally been a horse. Somebody goes along the foot of it every spring, and puts everything in order. The saddles are over the rails, by size. The bridles are beside them. There is a box of shoes, in fours.\n\nAt the end hangs a saddle with wings. They have been sewn on, linen over cane, very neatly, and they have been mended twice. So it has been tried three times. There is a label on the girth. "NEARLY."',
        choices: [
          may('Sew up the tear', 'It is in the left one, near the tip. There is thread in the saddlebag, and a drawing of a horse, with a cloud underneath it. You make small stitches. It ought to hold for one more go.', [aura('blessed_long'), coins(0.4)]),
          may('Hold it out into the wind', 'You only hold out an arm. The wind takes a good deal of interest. So does somebody up on the third ledge.', [foes(['amberveldt:brand_kite', 'amberveldt:brand_kite', 'amberveldt:brand_kite'], [coins(1.1), gear('uncommon')], 'You have been a good eight feet up, and nobody saw it. Where you came down lies a saddlebag that nobody had ever found, since nobody had ever landed just there.')], { note: 'It pulls' }),
          may('Look for the horse', 'It is at the top, grazing, with its back to the edge. It is quite old, and has a strap mark round the middle. When it sees what you have in your hand it comes across at once, and stands sideways.', [reveal(4, 1400), aura('swiftness')]),
        ],
        after: 'There is a hook with nothing on it. The label is lying underneath. The "NEARLY" has been crossed out.',
      }),
      text('At Five', {
        place: 'cold_grass', thing: 'f_basin',
        text: 'There are nine posts in a ring, each higher than a man can reach, and by each of them is a rope, coiled, as thick as your arm. All round the snow has been trodden into a road. At every post it is a bit wider, as if somebody had been standing there for a while.\n\nThey do not live here any more. They come by at five, all the same. Nobody has asked them to. They stop, one at each post, for as long as it would take to put on a rope. Then they go on.',
        choices: [
          may('Be there at five', 'You stand at the third. You hear it first in your feet. There is frost in its wool, and it does not look at you. You lay the rope over its neck, and count to twenty, and take it off again. It breathes out. Your hat is quite wet.', [aura('blessed_long'), aura('barkskin')]),
          may('Tie the knot', 'You had only wanted it to stay a moment. But it has got used to not being led.', [foes(['amberveldt:unled_mammoth'], [coins(1.2), gear('uncommon')], 'It is on its feet again before you are. It waits until you have untied yourself. Then it goes on to the next post, a little more slowly.')], { note: 'It is much larger than you' }),
          may('Put down some hay', 'Nine heaps, one by each post. When they have gone eight of them have been eaten. The ninth has been pushed, very carefully, through the snow, to where your things are.', [coins(0.5), aura('rested')]),
        ],
        after: 'It is ten past five. Nine ropes, coiled the other way round.',
      }),
      text('Nobody Sent for It', {
        place: 'far_end', thing: 'f_bell',
        text: 'On this side there is snow, and on that side it is black, and the line between them might have been drawn with a rule. There are buckets along it, and wet blankets over the rails, and a table laid for tea. They watch here, turn and turn about. They have been doing it for sixty years.\n\nThe kettle is on. That is the only fire there is on this side. Over there, a good way off, something red gets up, and walks up and down a little, and looks across.',
        choices: [
          may('Take a watch', 'You are given a blanket and a mug. It is a long night. Towards three it comes quite close, right up to the line, and holds out its hands to the kettle. It had not occurred to you that it might be cold.', [aura('blessed_long'), aura('rested')]),
          may('Step over the line', 'It is only one step. Over there somebody has been waiting for years to be sent for.', [foes(['amberveldt:front_runner'], [coins(1.2), gear('uncommon')], 'It has lain down. It is not very large, when it lies down. In the ash are a ring, melted on one side, and a row of buttons.')], { note: 'It is looking this way' }),
          may('Wet the blankets again', 'They have frozen, and have to be broken first. You do the whole row, until you cannot feel your fingers. Then somebody puts a hot bun into each of your hands, and tells you that you may stop now.', [aura('barkskin'), goods('bread', 3)]),
        ],
        after: 'The line is a foot further over, on their side. Somebody has put a bun on it.',
      }),
    ],
    wagon: [
      text('Wagon of Fence Posts', { says: 'Four thousand posts, and nobody left to put them in. The oxen have gone to live with some other oxen. There is a tally: "Posts set: 11,000. Posts standing: 0." It is in very small writing. The petty cash is under it, untouched. He had been an honest man.' }),
      text('Wagon in a Circle', { says: 'The tracks go round it, forty times at least. They had been told that the riders attack in circles, and they had thought it over. The riders had never come. They had only wondered, from the top of a rise, what it was for.' }),
    ],
    courier: [text('Courier Without a Horizon', { says: 'He had asked somebody how far it was, and they had said, "To the end of the grass." He has got quite a long way. He has written down the days, on his sleeve, and the sleeve is full, and he has begun on the other.', gives: [coins(0.5), reveal(4, 1400)] })],
    hollow: [
      text('Where Something Had Been Lying', { says: 'The grass has been pressed flat, in the shape of an animal as big as a barn, and it is still warm. In the middle are the things one gets under one when one lies about: a saddle, a kettle, somebody\'s strongbox, quite flat.', gives: [coins(0.7)] }),
      text('Dry Wallow', { says: 'In the rains it is a pond, with everybody in it. Now it is cracked like an old plate, and in the largest crack is what somebody dropped while they were getting out of the way.', gives: [coins(0.35), gear('uncommon')] }),
    ],
    cellar: [text('A House, for Some Reason', { says: 'Somebody had come from a country with walls, and put four of them up here, and lived in between. You can see the marks where the horses came to look in. Under the floor there are nine years\' savings and a paper: "It is very nice, but where does one put it all?"', gives: [coins(0.5), gear('uncommon')] })],
    view: [
      text('A Horse High', { says: 'It is the tallest thing for forty miles: as high as a horse. If one stands on it, and is on a horse, one can see tomorrow, the riders say. You can see a good part of this evening.' }),
      text('Spirit Poles', { says: 'Each rider ties on a hair from his horse when he goes. When he comes back he looks for it. There are thousands, and they are all blowing the same way. They point at something.' }),
      text('Where the Grass Leans', { says: 'It lies over in long streaks, as if somebody had stroked it. One of the streaks goes against the wind. You mark that down.' }),
    ],
    shrine: [
      text('The Saddle on a Post', { says: 'It is for a horse who died. The rider is buried somewhere, people are not quite sure. One puts one\'s hand on the pommel, and it is as warm as if somebody had only just got off.' }),
      text('Grandmother Wind', { says: 'It is three poles, with rags, and a stone to sit on. She is not in. She is never in. You may say it all the same, she will get it off the grass.' }),
    ],
    spring: [text('Nobody\'s Waterhole', { says: 'There is a lion on one side, and an antelope on the other, and in the middle a rider, filling his hat. They all look up at you. They all look down again. You find that there is a place left, just your size.' })],
    notice: [text('A Post in the Middle of the Grass', {
      text: '"TRESPASSERS WILL BE PROSECUTED." There is nothing round it for forty miles. It is the only post of the fence that the riders have left standing. They bring their children to see it.',
      choices: [
        may('Walk round it', 'You go right round it once. A small girl on a very large horse has been watching you. She claps. She has got something for you, for those who have done it. There seem to have been a good many.', [coins(0.4), reveal(2, 1000)]),
        may('Wait for somebody to be prosecuted by', 'They come over the rise in step, four of them, very red in the face, with a ladder, to put up another.', [foes(['@man', '@man', '@man'], [coins(0.6), gear('uncommon')], 'You lay the ladder down in the grass. By evening somebody will have found out what it is good for.')]),
      ],
    })],
    hermit: [
      text('The Man Who Walks', {
        text: '"I had a horse," he says. "We went everywhere. One day she stopped, and looked round at me, and I saw that I had never asked." He walks now. She goes along beside him, with no bridle on, and she has got his hat.',
        who: { name: 'Temur On Foot', title: 'And She Has His Hat', look: 'folk_carter' },
        choices: [may('Walk with them for a while', 'Nobody says anything. After about a mile you notice that you have stopped hurrying. After two, that you are going much faster.', [aura('swiftness')], { again: 25, open: true }), may('Plait some sweet grass for her', 'She holds still for it. You would not have thought that you could plait. When it is done she goes a little way off, and digs at the ground, and it is something that he had lost nine years ago. "So that is where it was," he says to her. She looks at the view.', [gear('uncommon')], { costs: { goods: { 'amberveldt:f_sweetgrass': 3 } }, note: 'Three Sweet Grass' })],
      }),
      text('She Is Selling the Horizon', {
        text: '"One copper," she says, "and you can have it from there to there." She holds up two fingers, and you look between them. "People laugh. And then they pay, and they go off with their piece, and I see how they walk."',
        who: { name: 'Sarnai the Elder', title: 'From There to There', look: 'folk_huntress' },
        choices: [may('Buy a piece', 'It is yours. You look at it for a while, between your own two fingers. It has got something in it that you had not seen before you owned it.', [reveal(5, 1600)], { costs: { copper: 1 } }), may('Buy one for somebody else', 'She does not ask who. She holds up the two fingers, and waits, and you tell her how wide. "That is a big one," she says. She gives you the copper back, and something with it. "He paid for yours," she says.', [gear('uncommon')], { costs: { coins: 0.4 } })],
      }),
    ],
    tinker: [text('Mobile Market', {
      text: '"The town was here on Tuesday," he says. "You have missed it by two days. I am the rest." It is a wagon, a stove, and a rug spread out on the grass. "They always leave me behind. Somebody has to tell people where it went."',
      who: { name: 'Batu Last-Wagon', title: 'He Is the Rest', look: 'folk_peddler' },
      choices: [
        may('A draught of something white', '"It is milk," he says. "It was."', [goods('potion', 3)], { costs: { copper: 150 }, again: 20, open: true }),
        may('Something from under the rug', '"I was keeping that for the next town," he says. "But that is in the other direction."', [gear('uncommon')], { costs: { coins: 0.9 } }),
        may('Where the town has gone', 'He wets a finger, and holds it up. "There," he says. "Unless they have thought better of it." He tells you what you will pass.', [reveal(5, 1600)], { costs: { copper: 30 } }),
      ],
    })],
    deserter: [text('Fence Guard Number Nine', {
      text: 'He has a very good tent, no trousers, and a sash that he has made into a kite. "I was to guard the wire," he says. "They came at night. They were so quiet. I felt somebody undoing my belt, and I thought, if I say something now, it will be embarrassing for everybody."',
      who: { name: 'Private Coe', title: 'It Would Have Been Embarrassing', look: 'folk_corporal' },
      choices: [may('Buy the rest of his kit', '"They left me all of it," he says. "They had only wanted the trousers. They are flying them somewhere."', [gear('uncommon')], { costs: { coins: 0.7 } }), may('Let him have a go with the wind', 'You hold the string while he runs. It goes up. It goes up a very long way, white hand and all, and from up there, he says, one can see everything, and then he lies on his back and tells you all of it.', [reveal(6, 1700), aura('rested')])],
    })],
    quarrel: [text('How Many Horses', {
      text: '"Three horses for the goat," says the one. "It is a very good goat." "Two horses, and it is a goat," says the other. They have been at this since sunrise. There is a crowd. Three weddings have been arranged round the edges. Neither of them has got a horse.',
      who: { name: 'Oyun of the Long Rein', title: 'Three Horses', look: 'folk_farmwife' },
      choices: [
        may('Three', 'There is a groan, and a cheer, and a lot of small coins change hands behind you. She strikes his palm. He owes her three horses. She knows that he has not got any. It has been a wonderful morning, she says. You get your share.', [coins(0.5)]),
        may('Two', 'There is a cheer, and a groan. "Robbery," she says, with shining eyes. "Same time tomorrow?" You get your share.', [coins(0.5)]),
        may('Offer four', 'Everybody goes quiet. They look at you, and you can see that you have done something that will be told in tents. She puts the rope into your hand. You have no horses either. You give the goat a scratch, and hand the rope on to him, as a gift. Nobody can say a word for quite some time.', [coins(0.4), aura('blessed_long')]),
      ],
      after: 'They have gone round to the other side of the goat, and begun again.',
    })],
    riddle: [text('Head on a Spear', {
      text: 'It is made of clay, and it has a horse\'s mane, and the riders ask it things before they set out. It would sooner do the asking:\n\n"I run all day over the grass and never leave a track. I can knock down a rider, and a child can shut me out with a blanket. I have never been home."',
      choices: [
        may('The wind', 'It blows in at your collar and out at your sleeves, as a friend might. The spear has bent, all the way to the ground, and shows you where to dig.', [coins(0.75), gear('uncommon')]),
        may('A horse', '"Some of those have been home," says the head.', [coins(0.15)]),
        may('The Host', '"They leave tracks," says the head. "Posts, mainly."', [coins(0.2)]),
      ],
      after: 'Its mane blows about. You could swear that it winks.',
    })],
    grave: [
      text('He Rode In', { text: 'It is a mound, with a horse\'s skull on it, looking north. "HE WAS NOT ONE OF US. HE RODE IN AMONG THEM ALL THE SAME." A button lies on it, from a Highmarch coat.', kin: { who: 'highmarch:tobi', word: 'Horn, or silver? Horn. With a chip out of it.\n\nThat was off my brother\'s coat. He only went down there to sell a horse. There are two hundred riders who tell a story about a mad highlander who charged a whole company with a bill of sale in his hand. I had it from a trader. I laughed till I cried. I thought, there is somebody else as daft as Bram.\n\nVerse seventy, that is me. He would have had a whole song. Take this. He got a good price for the horse.' } }),
      text('Fence Builder', { text: '"HE PUT IT UP. HE TOOK IT DOWN. THE GRASS IS VERY GOOD HERE." Forty posts stand round it in a ring, and they have flowers in the top.', gives: [coins(0.15), aura('rested')] }),
    ],
    idol: [text('The Stone Horse', {
      text: 'Nobody carved it, it only happens to be one. Every rider rubs its nose when he goes by, and it has got no nose left. There is a hollow in the back with coins in it, for the fare.',
      choices: [
        may('Pay the fare', 'It does not move. But you do, later on, and for a good long time you have the feeling that you are being carried.', [aura('swiftness')], { costs: { coins: 0.2 }, again: 45 }),
        may('Take the coins, and get off without paying', 'You have barely turned round when you hear hooves. There is only the one stone horse here.', [coins(0.8), luck([1, 'It is behind you for a mile. It stops when you stop.', aura('shaken')], [1, 'It is riders, and they have only been dead for a couple of hundred years.', foes(['@dead', '@dead'], [coins(0.5)], 'You rub what is left of the nose, to be on the safe side.')])]),
      ],
    })],
    beast: [text('The Laugh', { foe: 'amberveldt:f_the_laugh', says: 'It stops in the middle. All over the grass, one after another, the others stop as well, and you can hear them thinking it over. In the den is everything that it had ever found funny.', gives: [gear('rare'), coins(0.5)] }), text('Standing Up', { foe: 'amberveldt:f_standing_up', says: 'The horizon settles down again. There is a whole meadow growing on its back, and in the meadow is a camp that somebody had pitched there one evening, and which had been gone in the morning.', gives: [gear('rare'), coins(0.6)] })],
    captive: [text('A Rider in a Cage', { who: { name: 'Rider', title: 'In a Cage', look: 'folk_huntress' }, says: 'She goes ten steps, and stops, and does it again in the other direction, only because she can. "They asked me where our land begins," she says. "I could not make them see what was wrong with the question." She whistles. The horse had been standing behind the tent the whole time. It has something for you in the saddlebag.', gives: [coins(0.7), reveal(3, 1200)] })],
    bones: [text('An Old Migration', { says: 'There are nine of them, one after the other, large to small, as if they had only stopped for a moment. The grass comes up through the ribs. Somebody has taken care to tie a rag round the neck of the smallest one.', gives: [coins(0.5)] })],
  },
});
