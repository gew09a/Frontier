import { aura, coins, foes, gear, goods, heal, hurt, lore, luck, may, reveal, text } from '../write.ts';

/** Frostmere: taiga, then tundra, then only weather. The Host wants the trees and the tusks, and had not been told about February. */
export const FROSTMERE_FINDS = lore({
  region: 'frostmere',
  boons: ['barkskin', 'rested', 'blessed_long'],
  sets: [
    {
      id: 'frostmere_stores', name: 'Stores, Fort Mitten', kind: 'page',
      blurb: 'The quartermaster of Fort Mitten sent the same list south every month. South sent something back every month. These are the copies.',
      parts: [
        '"Wanted: mittens, 300 pairs. Received: flags, 300." In the margin: "They are quite thick flags."',
        '"Wanted: mittens, 300 pairs. Received: one inspector, to see whether we need mittens." In the margin: "He has borrowed mine."',
        '"Wanted: mittens, 280 pairs. Received: a letter, congratulating us on the saving of 20 pairs."',
        '"Wanted: mittens, 210. Single ones will do, a good many of us have only the one hand to put in."',
        '"Wanted: nothing. An old woman came to the gate with a sledge. She said that it hurt her to look at us. She has knitted 210. They are red. Every one has a white hand on the back, she thought that we would like that."',
        '"Received: mittens, 300 pairs, grey, by order, and the red ones are to be burned. The men have burned the grey ones. It was a very good fire. Nobody took his mittens off for it."',
      ],
      whole: 'There is a note pinned to the last one, in the same hand: "We are going home by the lake. If anybody sees an old woman with a sledge, she is owed for the wool." There is money in it.',
      gives: [coins(1.7), gear('rare', 'hands')],
    },
    {
      id: 'frostmere_winters', name: 'Winters With Names', kind: 'stone',
      blurb: 'In Frostmere it is only the bad winters that get a name, and a stone to put it on. The good ones get forgotten, which is what they are for.',
      parts: [
        '"THE LONG ONE. We burned the chairs."',
        '"THE OTHER LONG ONE. We burned the table, and ate standing up, and got used to it."',
        '"THE ONE WITH THE BEAR. It wanted to come in. In the end we let it. It was warmer."',
        '"THE QUIET ONE. Nobody knows how that ended."',
        '"THE SHORT ONE. It was eleven days. She was born on the third and gone on the tenth, and it had begun to thaw."',
      ],
      whole: 'There is a pair of very small boots under the last stone. They are new. Somebody must put a pair there every spring, one size larger.',
      gives: [coins(1.3), gear('rare', 'back')],
    },
  ],
  yields: {
    herb: [{ id: 'frostcap', name: 'Frostcap', desc: 'It grows under the snow, and it has a small hat on, and nobody has told it that this is no life.', worth: 112 }, { id: 'reindeerlace', name: 'Hoof Lace', desc: 'A grey sort of moss. In a bad year it is dinner, in a good one it is stuffing for a pillow.', worth: 106 }],
    ore: [{ id: 'mammothivory', name: 'Old Ivory', desc: 'It was not taken from anybody who was still using it.', worth: 140 }, { id: 'bluetin', name: 'Blue Tin', desc: 'It cries out when you bend it. All tin does, but this one means it.', worth: 124 }],
    fishing: [{ id: 'icechar', name: 'Ice Char', desc: 'You cut a hole, and it looks up to see who it is.', worth: 56, eat: 0.8 }],
    bees: { id: 'pinehoney', name: 'Black Pine Honey', desc: 'It has to be cut with a saw. In your mouth it thinks better of it.', worth: 88, eat: 0.85 },
    fruit: [{ id: 'cloudberry', name: 'Cloudberries', desc: 'Orange, and out for about nine days in the year. People have stopped weddings for them.', worth: 44, eat: 0.7 }, { id: 'pinenut', name: 'Pine Nuts', desc: 'A squirrel had counted them.', worth: 40, eat: 0.65 }],
  },
  beasts: {
    mothers_ruin: { name: 'Old Four Tusks', title: 'Two Were Not His', kind: 'brute', level: 34, body: 'mammoth', scale: 1.2, tint: ['#6b5a4a', 0.35], abilities: ['e_trample', 'e_ground_slam', 'e_boar_charge'], trophy: { name: 'The Fourth Tusk', desc: 'It is a little yellower than the others. He had taken care of it.' } },
    white_silence: { name: 'Hush', title: 'You Did Not Hear It', kind: 'swift', level: 36, body: 'snow_wolf', scale: 1.35, tint: ['#e8f0f6', 0.4], abilities: ['e_pounce', 'e_rend', 'e_wail'], trophy: { name: 'Hush\'s Pelt', desc: 'It makes no sound, even if you drop a pan on it.' } },
  },
  texts: {
    heart: [
      text('Nine Quilts', {
        place: 'draughts', thing: 'f_ribbons',
        text: 'It was a very good door. It was oak, and three men could ride in side by side. Now they have sewn nine quilts together, and hung them up, and the wind comes in underneath, and round, and through the ducks.\n\nA needle is sticking in the hem, with a thread in it. On a scrap of paper it says, "Whoever is passing. We have run out of aunts."',
        choices: [
          may('Do a yard of hem', 'You sit on a bucket, and you sew. It is not your best work. A cow puts her nose through a gap and breathes on your hands, and holds the edge down for you with her chin.', [aura('blessed_long'), aura('rested')]),
          may('Look for the door', 'There are marks in the snow. Somebody has carried it off flat, and stopped twice to rest, and each time has put it down on straw.', [foes(['frostmere:house_porter'], [coins(1.2), gear('uncommon')], '"It\'ll be wanted," he said, "for the journey." He had a label for it all written out. You did not know what to tell him. You have kept the label.')], { note: 'They are very large marks' }),
          may('Shut the door', 'It is what one says, here. You say it, loudly, on your way in. Four people begin to laugh, and then one of them has to go and see to the hens. "We used to say that forty times a day," says the farmer. "You never think of it."', [coins(0.5), heal]),
        ],
        after: 'The hem is done, all the way along. The tenth quilt is only a child\'s, and hangs at the height of a cat.',
      }),
      text('Number Four Shed', {
        place: 'ice_sheds', thing: 'f_carved',
        text: 'They count the blocks every evening. There are always as many as there were. Only in the morning they are not where they were.\n\nToday it is a chair. A seat, a back, two arms, each arm made of eleven hundredweight, and all of it very neatly keyed together. In the seat is a hollow. Somebody has sat in it, long enough to melt it to his shape, and then has gone, and swept.',
        choices: [
          may('Sit in it', 'You are about as large in it as a cat. It is not as cold as you had expected. It is cold the way an old house is, with a clock in it. You find that you are thinking about your grandfather.', [aura('blessed_long'), aura('barkskin')]),
          may('Put a cushion in it', 'You make one, out of a sack and some sawdust. It is only a thought. In the evening they count. One short, they say. No, wait. It is outside, on the step, tied up with string, with a card on it.', [coins(0.7), reveal(3, 900)]),
          may('Take it apart', 'It is stock, after all. There is an order for Tuesday.', [foes(['frostmere:walking_block', 'frostmere:walking_block'], [coins(1.1), gear('uncommon')], 'They had only been lent. They got down off the back, the two of them, and stood in front of the seat. You have told the foreman that it is a very good chair.')], { note: 'It will be worse tomorrow' }),
        ],
        after: 'It has a table now, and on the table a cup, cut out of blue ice, with a saucer. It is about as large as a bath.',
      }),
      text('Drip Lane, No. 9', {
        place: 'stacks', thing: 'f_notice',
        text: 'A whole house, one thing on top of the other, from the cellar up, with straw between and a rope round it. There is a cradle, right in the middle, where nothing can knock against it. It is far better packed than you have ever packed anything.\n\nThe label is as large as a sheet. "FOR THE JOURNEY. This way up. The cat is in the airing cupboard. She has been fed."',
        choices: [
          may('Let the cat out', 'She has been fed. She is as round as a ball. She looks at you, and at the straw, and goes back in, and pulls the door to with one paw.', [aura('rested'), coins(0.4)]),
          may('Take something back to number nine', 'You get the kettle out without anything falling down. The woman in Drip Lane holds it in both arms. "It\'s been descaled," she says. She turns it round. "They\'ve mended the lid." Then she has to sit down, and there is nothing to sit on.', [aura('blessed_long'), gear('uncommon', 'hands')]),
          may('Cut the rope', 'It is their property. Somebody has to begin.', [foes(['frostmere:house_porter', 'frostmere:scullion'], [coins(1.2), gear('uncommon')], '"It\'s all got to be done AGAIN, now," said the small one, and burst into tears. She is about nine feet tall. You held the end of the string for her while she did the knot.')], { note: 'It is a good rope' }),
        ],
        after: 'There is a second label. "Kettle returned to No. 9, by request. Please ask, another time. We do not mind being asked."',
      }),
      text('High Water', {
        place: 'neck', thing: 'f_basin',
        text: 'A post, thirty feet high, with rungs and marks on it, and at the top, made fast with a proper hitch, a boat. She hangs by the nose. That is where the water was, in April, when he tied her up and went in to have his dinner.\n\nThere are more marks further down, one for every week, and by each a word. "Well." "Well, well." "Now then." The lowest is a hand above the mud and says only "Oh."',
        choices: [
          may('Get his dinner out of the boat', 'There was half of it left. There is a pasty, as hard as a brick, and a note in the lid. "Don\'t be long." You take it to him, over in Pikestead. He laughs until he has to hold on to the wall.', [aura('blessed_long'), coins(0.6)]),
          may('Cut a new mark', 'You stand there with your knife. The mud goes on for a hundred yards. You put it in as low as you can reach, and think about it, and beside it you write, "Someone is dipping."', [reveal(4, 1200), aura('rested')]),
          may('Let the boat down', 'You climb up and undo the hitch. She comes down all at once. Something had moved in.', [foes(['frostmere:gut_crow', 'frostmere:lake_bear'], [coins(1.1), gear('uncommon')], 'She has a hole in her now, as large as a bear, but she stands in the mud with her nose to the lake, like a dog at a door. He comes to look at her every evening.')], { note: 'She ought to be on the ground' }),
        ],
        after: 'There is a cushion in the boat, and a fishing rod. "In case," it says on the thwart.',
      }),
      text('Netmakers\' Corner', {
        place: 'roofless_shore', thing: 'f_bell',
        text: 'There was a ceiling, all winter, of ice, as high as a church, and the light came through it green. This is the last piece. It is still standing on its pillar, over the corner, like a table for somebody very large, and the street lamp hangs from it as it always did.\n\nThey come and stand under it at noon, the whole village, to eat. There are so many of them that the ones on the outside have an umbrella.',
        choices: [
          may('Stand under it', 'They move up for you. It is green in here, and quiet, and everybody\'s voice comes down again a moment later from above. "That was how it was," says a girl. "All the time. You could hear yourself be happy."', [aura('blessed_long'), aura('rested')]),
          may('Ring the lamp bell', 'It means high water. It is only what the cord is for.', [foes(['frostmere:knocker', 'frostmere:knock_caller'], [coins(1.1), gear('uncommon')], 'They had been living in the pillar. You apologise to the whole street. "No, no," they say. "It was nice to hear it." A piece the size of a plate has come off the edge, though, and everybody saw.')], { note: 'There is a cord' }),
          may('Pack snow round the pillar', 'You do it with your hands. It will not make any difference. After a time there are thirty people doing it with you, and somebody has begun to sing, very low, the way they do, so as not to wake the fish.', [coins(0.6), aura('barkskin')]),
        ],
        after: 'The pillar has a scarf round it, knitted, thirty feet long. Every house has done a yard.',
      }),
      text('The First of Them', {
        place: 'standing', thing: 'f_carved',
        text: 'She is the largest of the fourteen, and she has been standing for longest. There is ice from her knees to the ground. She looks at the water, where the ice was, over which they have always gone.\n\nThe Afterfolk have hung things on her tusks, one for each day, very light things: a feather, a bit of wool. In the fur on her shoulder somebody has plaited one single plait. It is so that she knows that it was not the wind.',
        choices: [
          may('Lean on her', 'You do not get far round her with your arms. It is like leaning on a hill that is thinking about something. A long while after, from very deep down, comes a sound, and it is not to you, but it does you good.', [aura('barkskin'), aura('blessed_long')]),
          may('Chip the ice off one foot', 'It takes all the edge off your knife. She lets you. Then she lifts it, by about a hand, holds it there, and puts it down again in exactly the same place. An old woman behind you says, "Oh." Nobody has seen that since spring.', [coins(0.8), reveal(3, 900)]),
          may('Look at the tusks', 'They are worth more than the village, somebody says, close behind you. You had not been thinking of that. He had.', [foes(['frostmere:ivory_man', 'frostmere:ivory_hook'], [coins(1.2), gear('uncommon')], 'She has not turned her head. But her trunk has come round, and it goes over your face, quite carefully, the way one reads a letter.')], { note: 'He has a saw' }),
        ],
        after: 'There is a new thing on the tusk, a button. It is off your coat. You had not missed it.',
      }),
      text('Exhibit A', {
        place: 'leaning_ice', thing: 'f_notice',
        text: '"EXHIBIT A," it says. "Blue ice, last of. Sworn to daily by the undersigned, in the presence of himself."\n\nIt is as high as a church, and it leans, and it is of a blue that one only knows from the insides of other people\'s eyes. There is a stool, and a ledger, and a man with a drip on his nose. From behind it comes a noise. He says that it is settling. It sounds just like a saw.',
        choices: [
          may('Swear to it', 'You put your hand on it, and say that it is there. He writes it down. It is the first time that there has been a second signature. He has to blow his nose, and he shows you the page again, twice.', [aura('blessed_long'), coins(0.5)]),
          may('Go round the back', 'There is a scaffold, and a lantern, and there are four of them.', [foes(['frostmere:bailiff', 'frostmere:bailiff_bow'], [coins(1.3), gear('rare')], 'They had a permit, with a seal on it. You look at the signature. You look round the corner, at the stool, at the ledger. You fold the permit very small and put it in your boot.')], { note: 'It is only settling' }),
          may('Look into it', 'Quite far in, where it is nearly black, there is somebody\'s footprint. It is about eleven feet long. She had stood here, once, to see how thick it was, before she said yes.', [reveal(4, 1300), aura('barkskin')]),
        ],
        after: 'There are nine signatures on the page. The props have been moved round to the back, and there is nobody sawing.',
      }),
      text('Leave It Cut', {
        place: 'hut_line', thing: 'f_strongbox',
        text: 'It stands on legs, for the snow. The woodpile beside it is higher than the hut, because that is the law: burn what is there, and leave more. For sixty years everybody has left a little more. One has to climb over it to get to the door.\n\nThere is a box on the step with tea in it, and a pencil on a string. "Seven. Two nights. Left: four logs. Whoever you were, that was good soup."',
        choices: [
          may('Split some wood', 'There is certainly enough. You do it all the same. You put four on the top, on your toes, and one more. From up there you can see the smoke of the next hut. Somebody is waving a pot.', [aura('rested'), aura('blessed_long')]),
          may('Make soup', 'You leave it on the hob, with the lid on, and "Eleven, one evening" on the paper. That is not your number. You have not got one. But you were the eleventh name on the page.', [heal, coins(0.5), reveal(3, 900)]),
          may('Take a log from the bottom', 'They are the dry ones.', [foes(['frostmere:trace_wolf', 'frostmere:rime_hog'], [coins(1), gear('uncommon')], 'It took an hour to come down, all sixty years of it, and there were things asleep in there. You stack it again till it is dark. It is not as high as it was. You have written that down too.')], { note: 'Nobody would do that' }),
        ],
        after: 'The pile has a flag on it now, for people who are looking for the hut.',
      }),
      text('Put Down for a Moment', {
        place: 'long_haul', thing: 'f_ribbons',
        text: 'Its runners are two pines. There are forty doors on it, upright, in felt, like books, and right at the front a front door with the lamp still burning over it. It has been put down in the ruts, and the rope, as thick as your leg, has been laid in a neat coil.\n\nA mitten is lying on the coil. One could keep a pig in it. In the snow is written, with a finger: "BACK IN A MINUTE." There is an inch of new snow in the letters.',
        choices: [
          may('Sweep out the letters', 'You do it with your sleeve, so that they can be read. It seems only fair. You are at the T when you notice that it has stopped snowing just here, and that something is standing over you, holding its hand out flat, like a roof.', [aura('blessed_long'), aura('rested')]),
          may('Knock at the front one', 'The lamp is burning, after all.', [foes(['frostmere:house_porter', 'frostmere:stove_crab'], [coins(1.2), gear('uncommon')], '"Nobody in," he had said, and he had really looked, first. He put the lamp straight when he fell. It is a small green one. You know the house that it belongs to.')], { note: 'It is only good manners' }),
          may('Lie down in the mitten', 'It is lined with something. You only meant to see. When you wake up it is an hour later, and somebody has folded the cuff over you, and there is a biscuit beside your head as large as a cartwheel.', [heal, coins(0.6)]),
        ],
        after: 'The mitten has gone. In its place there is a bun, on a clean board, and it says "SORRY, WAS LONGER."',
      }),
      text('Second Hymn', {
        place: 'stave_church', thing: 'f_bell',
        text: 'Four roofs, one over the other, tarred as black as a boat. It is full. It has been full for two hundred years, and they are at the second hymn, and nobody has got to the end of it, because there is always somebody who thinks that they are going to begin again.\n\nOn the bell rope hangs a card. "Late? So were we. Do not ring. Come in, and sit at the back, and move your lips."',
        choices: [
          may('Go in and move your lips', 'You sit in the last row. They all have their eyes on the same page. The one beside you, without turning his head, holds the book over a little, so that you can see. You had not known that it had a third verse.', [aura('blessed_long'), aura('barkskin')]),
          may('Say "Amen"', 'It is a good loud one. You had thought that it might help.', [foes(['frostmere:congregant', 'frostmere:cantor'], [coins(1.2), gear('uncommon')], 'There was one breath in there, from all of them, like a horse that is being unharnessed. Then the cantor gave the note again. But it was a good moment, while it lasted.')], { note: 'Somebody ought to' }),
          may('Read the numbers on the board', 'They are up beside the door, for whoever comes in. "2." Under it, "2." Under that somebody has written very small, in pencil, "there was smoke on the hill that night, and we all saw it."', [reveal(4, 1200), coins(0.4)]),
        ],
        after: 'There is a new number on the board. It is a 3. Somebody has put a question mark behind it.',
      }),
      text('Two Hands', {
        place: 'moot_stone', thing: 'f_carved',
        text: 'There are two hands in the stone. The one is an old woman\'s, square, with a crooked thumb. The other would cover a table. They were pressed in on the same evening, when the ground was still soft enough for that sort of thing, and between them, quite small, is a line of writing.\n\n"TILL THE ICE GOES OUT." Beside it on the one side is a wink. It is only a scratch. On the other side there is one too.',
        choices: [
          may('Put your hand in Ansa\'s', 'It fits, except for the thumb. For a moment you feel quite clever, and then, right behind that, you feel that somebody has seen it, and has been kind enough not to say so.', [aura('blessed_long'), reveal(3, 900)]),
          may('Lie down in the other', 'There is room for your hat. It is out of the wind, and the lines in it are as deep as furrows. You go along the longest with your finger. It does not come to an end. It goes over the edge, and down the back.', [aura('rested'), aura('barkskin')]),
          may('Scratch out the winks', 'It is nobody\'s business, you think. It is a contract.', [foes(['frostmere:old_cold', 'frostmere:shiver'], [coins(1.1), gear('uncommon')], 'You have only got one of them out, and that one was Ansa\'s. The other goes very deep. You could have sworn that it had been open, before.')], { note: 'It spoils it' }),
        ],
        after: 'There is a third hand on the stone, lower down. It is a child\'s, in chalk, and it is just about to wave.',
      }),
      text('Three Shelves', {
        place: 'pantry', thing: 'f_basin',
        text: 'On the lowest one could stable a horse. There are cheeses on it. On the second there are jars, each as large as a hay cart, with paper over them, and string, and the year. On the third there is only one thing, and one cannot see from here what it is.\n\nThere is a list. "Oss, 1 winter. Bilberries, 40 yr. Visitors: 60, for supper. Not to be opened till they go."',
        choices: [
          may('Put something back', 'There is a lid lying in the moss, as wide as a door. You roll it, and lean it, and heave. It drops on with a small clean sound, and far off somebody says "Thank you," and does not know to whom.', [aura('blessed_long'), coins(0.6)]),
          may('Taste the bilberries', 'You make a hole in the paper with your thumb. It is a very large jar, and you are not the first.', [foes(['frostmere:pantry_weevil', 'frostmere:scullion'], [coins(1.1), gear('uncommon')], '"I only had the ONE," said the scullion. She was blue to the elbows. So are you. You have agreed that it was the weevil.')], { note: 'Nobody would notice' }),
          may('Climb up and look', 'It takes most of the day. On the top shelf there is a doll. It is a wagon doll, of wood, about as long as your hand, with a painted face, and it has been put quite in the middle, with nothing near it, where no draught can get at it.', [reveal(5, 1500), aura('rested')]),
        ],
        after: 'There is a cross on the list, behind "Bilberries." Behind "Visitors" somebody has written, "Ask again."',
      }),
      text('The Largest Pair', {
        place: 'white_goods', thing: 'f_notice',
        text: 'They stand on end, by size, to save room. One walks in under the largest pair as one does into a church, and there is a ticket hanging from the middle. "LOT 1. 1,140 lb. Suit umbrellas."\n\nSomebody has written the name on them too, on the inside, where the men with the saw would not see it, in charcoal and in very good letters. "Oss\'s Second. She did not like bridges."',
        choices: [
          may('Turn the ticket round', 'On the back you write "NOT FOR SALE." You have to stand on a barrel. It holds things up for two days, while they look for whoever is in charge.', [coins(0.8), aura('rested')]),
          may('Read the names on the others', 'There are two hundred pairs. You go along with a lantern, and you say each of them aloud. "Third. Third\'s Small One. The One That Sneezed." At the end of the row you have no voice, and there is a woman there, who says, "I\'ll carry that."', [aura('blessed_long'), reveal(3, 900)]),
          may('Give it a push', 'You only wanted to know whether it would. It would.', [foes(['frostmere:ivory_man', 'frostmere:ivory_man'], [coins(1.2), gear('uncommon')], 'It went right along the row, like dominoes. It is going to take them a week to sort them out by size. One of them had his lunch under there.')], { note: 'It is not very well propped' }),
        ],
        after: 'Lot 1 has gone. There is a track, as if something had been dragged off to the north, and beside it, on both sides, small neat feet.',
      }),
      text('Mind Your Fingers', {
        place: 'upstairs', thing: 'f_carved',
        text: 'You had taken it for a tree. It is a newel post. There is a knob on it as large as a hay barn, and on the one side the varnish has gone, where a hand comes down on it every night on the way to bed.\n\nAt the bottom, at the height of your chin, there are teeth marks. They are quite small ones, for the size of the place. Somebody was cutting his first ones here, about a thousand years ago.',
        choices: [
          may('Polish the other side', 'You have a cloth. You do about a yard. That night there is a pause on the stair, just here, and then the steps go on, and a voice says, up at the top, "Well, SOMEBODY did."', [aura('blessed_long'), coins(0.6)]),
          may('Get up on the first step', 'One needs both hands, and somebody to push. Somebody is pushing.', [foes(['frostmere:scullion', 'frostmere:kettle_hand'], [coins(1.2), gear('uncommon')], '"Up you go," she had said, and meant it well. You were nearly in the airing cupboard. She has a bruise. You have a clothes peg, and it is five feet long.')], { note: 'It is only one step' }),
          may('Slide down the banister', 'You do it from the second landing. There has not been anything like it since you were seven. At the bottom you go through a drift, and a hedge, and another drift.', [aura('rested'), hurt(0.1), reveal(4, 1200)]),
        ],
        after: 'There is a line in the varnish now where somebody has slid. It is wide. It is a good deal wider than you.',
      }),
      text('The Ladle', {
        place: 'kettle_rim', thing: 'f_basin',
        text: 'It leans against the hill. The bowl of it would do for a duck pond, and has: there is a feather in it. Round it lie the onions. One has to walk round them. Somebody has begun to peel, and has gone away for a bit, to have a proper cry.\n\nOn the wall is a slate as large as a barn door. "Supper. Guests (60). Salt! Do they like it with dumplings? ASK."',
        choices: [
          may('Answer the slate', 'You stand on an onion. "Yes, please," you write. Then you see what it is that they have asked. You put, "With dumplings. On the side. Instead." You underline the last word three times.', [aura('blessed_long'), coins(0.7)]),
          may('Peel one', 'It is like taking the roof off a house. By the third layer you are in floods, and so is somebody on the far side of it, whom you cannot see. You go on like that together for some time. It is oddly nice.', [aura('rested'), heal]),
          may('Try the soup', 'You go up the handle, hand over hand, for one sip.', [foes(['frostmere:kettle_hand', 'frostmere:stove_crab'], [coins(1.3), gear('rare')], 'It wants salt. You say so, lying on your back, and the biggest of them stops, with the lid in his hand. He goes and fetches some. He is not angry. Nobody has ever told him.')], { note: 'It smells so good' }),
        ],
        after: 'It says "dumplings" on the slate, and there is a drawing of one, with an arrow, and beside it, for the size, a very small man.',
      }),
    ],
    wagon: [
      text('Sledge of Flags', { says: 'Three hundred flags, frozen into one flag. Somebody has slept in the middle of it, in a hole of just his size, and has got up again and gone. In the driver\'s box there is money for hay.' }),
      text('Wagon on the Ice', { says: 'They had wheels. Nobody had told them. It has been standing here since the autumn, on the lake, with a ring of water round it that gets a little wider every noon. You go out to it on your stomach.', gives: [coins(0.7), gear('uncommon')] }),
    ],
    courier: [text('Courier, Standing', { says: 'He is on his feet, and saluting, and has been for about two months. Whoever it was that he met, it was somebody important, or he had thought so. The letter is still under his arm. "Is it cold up there?" it says.', gives: [coins(0.6), reveal(3, 1300)] })],
    hollow: [
      text('A Fire, Still Warm', { says: 'Five beds in the snow, five cups, and one set of tracks going away. You go after them for a bit. After a hundred yards there are two sets. After two hundred there are five. You go back and take what they did not want to carry.', gives: [coins(0.5), goods('stew', 2)] }),
      text('A Bear\'s Second Home', { says: 'It is round, and smells of bear, and has been swept. The bear is at the other one. It has been given presents, by the look of it, by people who had come in by mistake and wished to seem polite.', gives: [coins(0.5), gear('uncommon')] }),
      text('Under the Roots', { says: 'The tree went over, and took its floor up with it, and there underneath is somebody\'s winter: nuts, dried fish, a blanket, and a purse. The nuts are in heaps of ten.', gives: [coins(0.45), goods('trout', 2)] }),
    ],
    cellar: [text('Chimney in a Drift', { says: 'It is the smoke hole of a hut, and the hut is down there, in the dark, with its table laid. There is a slate by the stove: "Gone to dig out the neighbours." There is another by the door. "Gone to dig out Ole."', gives: [coins(0.5), goods('stew', 2), gear('uncommon')] })],
    perch: [text('Widow\'s Pine', { says: 'It is the last tree. After this one there are not any more, all the way up. She used to climb it to see whether his sledge was coming, and she has left her stool, and a box, and a lamp that somebody keeps filling.', gives: [gear('uncommon'), coins(0.35), reveal(3, 1200)] })],
    view: [
      text('The End of the Trees', { says: 'Down there they stand, right up to the line, all of them, and not one has put a foot over it. They look as if they were waiting for you to come back and tell them what it is like.' }),
      text('Where the Herds Go By', { says: 'It takes them four days to go past. The old one walks in front, and she never looks round. Behind her comes a very small one, who does nothing else.' }),
    ],
    shrine: [
      text('The Candle Tree', { says: 'It is a fir, and there are candles on it, and they burn. Somebody comes out here at forty below to light them. There is no saint, and no name. It is only so that there is one.' }),
      text('Stove by the Road', { says: 'It is just a stove. It has a roof over it, and wood beside it, and a rule: you may use three logs, and you must cut four. The woodpile is as high as a church.' }),
    ],
    spring: [text('Red Monkeys\' Bath', { says: 'It steams. There are nine people in it up to their chins, with snow on their heads, and they turn out to be foxes. They make room. None of you mentions it.' })],
    notice: [text('Notice, Under Ice', {
      text: 'It is on a post, and there is a hand\'s breadth of ice over it. One can only read the top: "IT IS FORBIDDEN TO".',
      choices: [
        may('Breathe on it until one can read the rest', 'It takes a while. "FREEZE," it says. "ANY MAN FOUND FROZEN WILL BE CHARGED FOR THE BOOTS." Behind the board somebody has kept a tin, for the boots.', [coins(0.6)]),
        may('Lick it', 'You had wondered. Everybody does. It is while you are standing there, held by the tongue, that you hear them come up behind you, laughing.', [foes(['@host', '@host'], [coins(0.8), gear('uncommon')], 'You have got it back, most of it. For three days everything will taste of post.')]),
      ],
    })],
    hermit: [
      text('He Has Not Been Told', {
        text: '"Is it over?" he says. You ask what. "The war," he says. It takes some time to find out which one. It was over before you were born. He nods, for a long while. "I thought it had gone quiet," he says. "Who won?"',
        who: { name: 'Corporal Aske', title: 'It Had Gone Quiet', look: 'folk_warden' },
        choices: [may('Tell him that he did', 'He stands up. He has to hold on to the wall for it. "Well," he says, "then I can take these off." He takes off his boots. He has got a medal in one of them, that he had meant to send back.', [gear('uncommon'), aura('blessed_long')]), may('Relieve him', 'You say the words. He knows them all, and you do not, and he helps you. Then he sits down, and is asleep before he has got there. You stand there for an hour. Somebody ought to.', [aura('rested'), coins(0.3)], { again: 45, open: true })],
      }),
      text('She Keeps a Hole', {
        text: '"It wants to close," she says. "Every night. I come out with the axe, and then it is open again." You look into it. There is nothing in it but the lake. "Well, someone went in by it," she says. "He will want to know where."',
        who: { name: 'Marit', title: 'She Keeps It Open', look: 'folk_farmwife' },
        choices: [may('Take a turn with the axe', 'It is hard going. She has got soup. The two of you sit on the edge, with your feet hanging over the hole, as you would at a table.', [goods('stew', 2), aura('barkskin')], { again: 30, open: true }), may('Ask her what she has caught', '"Oh, one does," she says. She has a whole crate: spoons, a bell, a sword, a door. "They are not his," she says. "You may as well."', [gear('uncommon'), coins(0.3)])],
      }),
    ],
    deserter: [text('Nine Men in One Coat', {
      text: 'It is a very large coat. There are three faces at the neck, one above the other. "We had one each," says the top one. "We have made this. It is better. Do not say anything to Jakob, he is at the bottom, and he thinks that it is his turn."',
      who: { name: 'The Coat', title: 'Nine, They Say', look: 'folk_corporal' },
      choices: [may('Buy what is in the pockets', 'There are eighteen pockets. It takes them some time to agree which are whose.', [gear('uncommon')], { costs: { coins: 0.7 } }), may('Give them three pots of stew', 'There is a scuffle. The coat goes down on its knees. Somebody down there says "Thank you" in a voice that you had not heard before. "That was Jakob," says the top one, quite moved. They tell you everything they know, all at once.', [reveal(6, 1500), coins(0.4)], { costs: { goods: { stew: 3 } }, note: 'Three stews' })],
    })],
    quarrel: [text('Whose Hole in the Ice', {
      text: 'There are two men, and one hole, and it is the only one for a mile. It takes a day to make another. They have both got a line in it. There is one fish on both lines. A goat is standing a little way off, on its own piece of ice, and is drifting.',
      who: { name: 'Anders Holm', title: 'It Is His Hole', look: 'folk_miner' },
      choices: [
        may('He who dug it', '"Thank you," says Anders. "I dug it for my father," he adds, and moves over, and the other one, who is his father, sits down. You are given something for having listened.', [coins(0.5)]),
        may('The fish decides', 'You let it go. It goes straight down. Neither of them says a word for a good minute. "It has been that fish since Tuesday," says the older one, "every time."', [coins(0.45)]),
        may('Fetch the goat first', 'They both drop their lines. It takes three of you and a ladder, and when it is over everybody is wet, and nobody can remember what it was about, and there are now two holes.', [coins(0.5), aura('blessed_long')]),
      ],
      after: 'They sit back to back over the one hole. It is warmer like that.',
    })],
    riddle: [text('Man of Snow', {
      text: 'He has two coals and half a carrot, and he has not got much time, it is nearly noon. He says it quickly:\n\n"I am a roof and I am a road, and a window, and a lid. Walk on me and I will groan about it. In April I leave, without a word, and I take whoever is standing on me."',
      choices: [
        may('Ice', '"Thank you," he says, "I had so wanted somebody to get it." There is a drop on the end of his carrot. He tells you to look under his hat.', [coins(0.75), gear('uncommon')]),
        may('Snow', '"I should know," he says, "if it were about me."', [coins(0.15)]),
        may('Winter', '"That does not leave in April," he says. "Not here."', [coins(0.2)]),
      ],
      after: 'He is a little shorter. He seems very content.',
    })],
    grave: [text('Went Ahead to Light the Fire', { text: 'It is a heap of stones with a tinderbox on top. "HE WENT AHEAD TO LIGHT THE FIRE. WE NEVER FOUND THE FIRE EITHER." It is signed by five people and a dog.', kin: { who: 'highmarch:dag', word: 'With a tinderbox on it? A brass one, with a dent?\n\nI gave him that dent. We were six, and I had the bad foot, so he said, I will go on, and when you get there it will be warm. We never saw a light. We thought, he has lost his way. And then in the morning we found that we had all sat down to wait for him two hundred yards from the hut.\n\nWell. That is why there is a fire in here at all hours. People say, Dag, it is July. Here. That is for you. Sit by it a bit.' } })],
    idol: [text('The Giant\'s Doorstep', {
      text: 'It is a step. It is as high as you are. There is no house on it. People leave a coin, because it seems wise, and somebody has left a saucer of milk the size of a pond.',
      choices: [
        may('Leave a coin, and wipe your feet', 'You hear somebody very large breathe out, somewhere behind the weather.', [aura('barkskin')], { costs: { coins: 0.25 }, again: 60 }),
        may('Take the coins', 'You have both pockets full before you notice that it has got darker.', [coins(0.9), luck([1, 'It is only a cloud. It has a boot on.', aura('shaken')], [1, 'It is not a cloud.', foes(['@beast', '@beast'], [coins(0.5)], 'You put one coin back. It seems wise.')])]),
        may('Knock', 'You knock on the air above the step. "NOT TODAY," says somebody. Something is pushed out to you, over the edge, with one finger, as one does for a child.', [gear('uncommon')]),
      ],
    })],
    beast: [text('Old Four Tusks', { foe: 'frostmere:f_mothers_ruin', says: 'He goes down like a barn. The herd has come back. They stand round him, and each of them lays its trunk on the two that were his. The other two they push over to you.', gives: [gear('rare'), coins(0.55)] }), text('Hush', { foe: 'frostmere:f_white_silence', says: 'Only now can you hear the wind again, and that you have been shouting. In the lair there are bells: from sledges, from sheep, from a church. It could not stand them.', gives: [gear('rare'), coins(0.55)] })],
    captive: [text('A Trapper in a Cage', { who: { name: 'Trapper', title: 'In a Cage', look: 'folk_huntress' }, says: '"It is a good trap," she says, when she is out. She walks round it. "The hinge is wrong. I would have been out by Thursday." She takes the hinge. She pays for everything, she says, she always has, and tells you what else the Host has set out, and where.', gives: [coins(0.7), reveal(3, 1200)] })],
    bones: [text('An Old Tusker', { says: 'The ice gives him back a little at a time. It has got as far as the shoulder. He has still got buttercups in his mouth. You take only what has come loose.', gives: [coins(0.6)] })],
  },
});
