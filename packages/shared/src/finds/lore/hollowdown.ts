import { aura, coins, foes, gear, goods, heal, lore, luck, may, reveal, text } from '../write.ts';

/** Hollowdown: sheep, hedges, a river that brings things down. The Host takes one in ten here and calls it counting. */
export const HOLLOWDOWN_FINDS = lore({
  region: 'hollowdown',
  boons: ['barkskin', 'might', 'rested', 'blessed_long'],
  sets: [
    {
      id: 'hollowdown_letters', name: 'Letters to the Lower Bank', kind: 'page',
      blurb: 'He was on this side of the river and she was on the other, and the ferry was not running. He put them in bottles. The river takes things where it likes.',
      parts: [
        'Dear Hester, the ferry is off again and they will not say till when. I have a bottle and I have a river, so here is a letter. If you get it, stand by the willow and wave something red. If you do not get it, never mind, as you will not know.',
        'Dear Hester, I saw no red. I saw a cow. I waved at the cow. We have a new tax, it is on windows, so I have bricked up the one that looks your way, and I sit outside instead. It is healthier.',
        'Dear Hester, they came for one in ten. Nine of us stood there being glad, and then we all looked at Tom Reddle\'s mother. I have not been able to look at her since, and I live next door.',
        'Dear Hester, I have tried swimming it. I would like to tell you I got half way. I got as far as the cold bit.',
        'Dear Hester, there was something red today! I waved for an hour. It was a man of theirs, with a flag, telling the barges to stop. He waved back. I think he was glad to have somebody to wave at.',
        'Dear Hester, your mother told my mother that you are married, in Oxcombe, to a man with a dry cellar. I wish you the joy of it. I will go on writing if it is the same to you. I have all these bottles.',
        'Dear Hester, I am one in ten now. They let me put my boots on. We go north, I am told it is warm there. If a bottle comes down the river with nothing in it, that is from me, because I will not have any paper.',
        'Dear whoever, I found this whole lot in the eel trap at Nether Staithe, all together, seven of them. I am not Hester. I waved something red, all the same, from the landing, on Sunday. I waved it till dark. Anstey Marl.',
      ],
      whole: 'That is all eight. You read them again in the right order. Anstey Marl still hangs a red cloth on the landing stage on Sundays, and if you ask her why, she says it is drying.',
      gives: [coins(1.5), gear('rare', 'neck')],
    },
    {
      id: 'hollowdown_aunts', name: 'What the Tenth Aunt Said', kind: 'stone',
      blurb: 'There are nine stones on the hill, and everybody knows that. There was a tenth, and she could not keep her mouth shut, so they took her round the county in pieces.',
      parts: [
        '"I am the tenth. My sisters stand on the hill and say nothing. I said one thing, and it was true, and look at me now."',
        '"Agatha is not asleep. She has only shut her eyes because of the wind. She has had them shut for nine hundred years, and it has got to be a habit."',
        '"The shepherds count us and get nine. Then they count their sheep, and get fewer, and blame us. I have seen who takes the sheep. It has two legs and a list."',
        '"The river used to run on the other side of the hill. It changed its mind in one night. That night somebody down there had asked it to."',
        '"Do not lean on my sister Maud. She is only leaning herself."',
        '"What I said was this: it is not the wolf that takes your sheep. They did not care for that, and they broke me up with hammers. The hammers had a white hand on the handle. That was the first time they came. They have been back since."',
      ],
      whole: 'Put side by side they make one stone about as high as a woman with her chin up. You leave the pieces where they are. She has seen more of the county than the other nine.',
      gives: [coins(1.2), gear('rare', 'ring')],
    },
  ],
  yields: {
    herb: [{ id: 'cureall', name: 'Shepherd\'s Cure-All', desc: 'It does for coughs, wives and foot rot. Merchants buy it by the handful.', worth: 34 }, { id: 'tansy', name: 'Bitter Tansy', desc: 'Keeps flies out of a kitchen and people out of a pie.', worth: 38 }],
    ore: [{ id: 'bogiron', name: 'Bog Iron', desc: 'It looks like something a cow has left. A smith will know better.', worth: 44 }, { id: 'whiteflint', name: 'White Flint', desc: 'Out of the chalk, with a skin on it. It cuts better than most knives and worse than one good one.', worth: 40 }],
    fishing: [{ id: 'chub', name: 'Wend Chub', desc: 'All bones and good intentions.', worth: 16, eat: 0.6 }, { id: 'pike', name: 'Old Pike', desc: 'It had a hook in it already, and a ring, and a look.', worth: 34, eat: 0.7 }],
    bees: { id: 'honey', name: 'Down Honey', desc: 'Clover and thyme, and one bee who would not leave.', worth: 26, eat: 0.7 },
    fruit: [{ id: 'sloes', name: 'Sloes', desc: 'They pull your whole face in. That is how you know it is working.', worth: 12, eat: 0.5 }, { id: 'crabapple', name: 'Crab Apples', desc: 'Small, hard, sour, and the only thing in the lane nobody has taxed.', worth: 11, eat: 0.5 }],
  },
  beasts: {
    old_nine: { name: 'Old Nine-in-Ten', title: 'He Takes the Rest', kind: 'swift', level: 11, body: 'wolf', scale: 1.45, tint: ['#e9e4d2', 0.4], abilities: ['e_hamstring', 'e_pounce', 'e_rally'], trophy: { name: 'Nine-in-Ten\'s Tail', desc: 'White as a tablecloth. Every shepherd in the county will want to see it, and three will cry.' } },
    hedgefather: { name: 'The Hedgefather', title: 'It Is His Hedge', kind: 'brute', level: 13, body: 'boar', scale: 1.7, tint: ['#4b3d2c', 0.45], abilities: ['e_boar_charge', 'e_trample', 'e_maul_swipe'], trophy: { name: 'Hedgefather\'s Tusk', desc: 'There is a gatepost still on it.' } },
  },
  texts: {
    wagon: [
      text('Fleece Wagon', { says: 'Two hundred fleeces, all with the white hand stamped on the skin, and mice in most of them. There is a tally tied to the tail: "From High Fold, freely given." Somebody has underlined "freely" until the paper tore.' }),
      text('Turnip Wagon', { says: 'The Host asked for corn and was sent turnips. They left them by the road to teach people a lesson. The people have come at night and taken the lesson home in sacks. What they missed is down between the boards.' }),
    ],
    courier: [text('Clerk in a Ditch', { says: 'He has ink on his cuffs and a notch-stick up his sleeve, so he was one of the Host\'s counters. Whoever it was folded his hands, left over right, and put his hat over his face, which was decent. The sums in his book do not come out, and there is money where they do not.', gives: [coins(0.45), reveal(2, 1200)] })],
    hollow: [
      text('Dew Pond, Dried Out', { says: 'Everybody\'s grandmother dropped something in here for luck and it was too deep to get it back. It is not deep now.', gives: [coins(0.7)] }),
      text('Badger\'s Side Door', { says: 'The badger has dug through somebody\'s hiding place and has thrown it out with the bedding. You are welcome to it. You are not welcome further in.', gives: [coins(0.3), gear('uncommon')] }),
    ],
    view: [
      text('Wind Seat', { says: 'From up here the lanes look like string that somebody dropped. You can see five smokes: two are kitchens, one is a smithy, one is somebody\'s barn, and one is nobody\'s business.' }),
      text('Shepherd\'s Stool', { says: 'There is a stone here worn to the shape of a man who sat and counted for forty years. It fits you. You count for a bit. There ought to be more.' }),
    ],
    shrine: [
      text('Saint Orla by the Lane', { says: 'She holds a little boat, and people have put a crumb in it. She was a ferrywoman, they say, before she was a saint, and she never charged for the dead.' }),
      text('The Lambing Lamp', { says: 'It is lit in the spring for anybody who is out late with a lantern and his arm in a ewe. Nobody has told it that it is not spring. It goes on.' }),
    ],
    notice: [text('Sheep Count', {
      text: '"BY ORDER. Every sheep to be shown. Every sheep not shown to be paid for. Every sheep shown to be paid for." Under it, in chalk: "How many sheep does it take to eat a quartermaster?"',
      choices: [
        may('Pull it off the post', 'The nails squeal like a pig. Two lanes further on somebody stops hammering, listens, and starts again somewhere else.', [coins(0.25), luck([2, 'You use the back of it to wrap your lunch.'], [1, 'They were not as far off as you thought.', foes(['@man', '@man'], [coins(0.4)], 'One of them had the hammer in his belt. You keep the nails.')])], { note: 'It is only paper' }),
        may('Answer the question', '"One," you write, "if it is hungry." It takes a load off your mind.', []),
      ],
    })],
    hermit: [
      text('The Man Who Counts Backwards', {
        text: '"I was a tallyman," he says. "Forty years. They asked me to count sheep and I counted sheep, and then they asked me to count people. So I thought, I will go and take some back off." He has got as far as six thousand and eleven. "It helps," he says.',
        who: { name: 'Eben Notch', title: 'Taking It Back Off', look: 'folk_farmer' },
        choices: [may('Count along with him', 'You do a hundred or so. He is right. It helps.', [aura('rested')], { again: 30, open: true }), may('Ask what he has counted out here', 'He tells you, and he does not have to look anything up.', [reveal(4, 1200)])],
      }),
      text('Aunt Comfort', {
        text: '"I am nobody\'s aunt," she says, "but if a woman of sixty lives up here with a big pot, people want something to call her." The pot smells of thyme. "It is mutton," she says. "Do not ask whose."',
        who: { name: 'Aunt Comfort', title: 'With a Big Pot', look: 'folk_farmwife' },
        choices: [may('Do not ask whose', 'It is the best thing you have eaten in this county. It has a mark on its ear.', [goods('stew', 2)], { again: 25, open: true }), may('Bring her a handful of herbs', '"Cure-all," she says. "You know what that cures? Mutton." She gives you what a man left her who could not pay, and she never says what for.', [gear('uncommon')], { costs: { goods: { 'hollowdown:f_cureall': 4 } }, note: 'Four of Shepherd\'s Cure-All' })],
      }),
    ],
    tinker: [text('Sells to Both Sides', {
      text: '"I sold them the rope," he says, "and I sold the lads the file. You will say that is no way to make a living. I will tell you, there is no other left." He has a horse called Partner.',
      who: { name: 'Jasper Quill', title: 'Rope, Files, Partner', look: 'folk_peddler' },
      choices: [
        may('A draught', '"Partner takes one every night," he says.', [goods('potion', 2)], { costs: { copper: 40 }, again: 20, open: true }),
        may('What the lads left as a pledge', '"They are not coming back for it," he says. He looks at the horse. "I will put it on the account."', [gear('uncommon')], { costs: { coins: 0.9 }, note: 'To wear, or to hit with' }),
        may('What both sides are up to', '"That is one price each," he says, and then he tells you for one.', [reveal(5, 1400)], { costs: { copper: 20 } }),
      ],
    })],
    deserter: [text('Third Company, Formerly', {
      text: '"I walked out with the washing," he says. "Two hundred shirts, and I just kept walking. Nobody stops a man with washing." There are a good many shirts about. "I also have one or two things that were in the pockets."',
      who: { name: 'Private Sallow', title: 'Walked Out With the Washing', look: 'folk_corporal' },
      choices: [
        may('One or two things', '"Somebody will have been in trouble for losing that," he says, rather pleased.', [gear('uncommon')], { costs: { coins: 0.65 } }),
        may('A shirt', '"Take it," he says. "It is a good shirt. It has only been in one battle, and it was at the back."', [aura('barkskin')], { costs: { copper: 15 }, again: 30, open: true }),
        may('Where the rest of the Third is', 'He draws it with a clothes peg. "There, and there. They will be cold."', [reveal(4, 1300)]),
      ],
    })],
    quarrel: [text('Two Brothers and a Hedge', {
      text: 'The hedge was on the line between them. Then the river moved, and the parson moved the line, and now it is four feet inside Gideon. Matthew has come to take his hedge back. He has brought a barrow. The goat is only there to see how it ends.',
      who: { name: 'Gideon Lark', title: 'It Is His Side', look: 'folk_farmer' },
      choices: [
        may('The hedge stays', 'Matthew looks at the barrow. "I will have the berries, then," he says, and Gideon says he can have the berries, and it turns out that it was about the berries.', [coins(0.4)]),
        may('The hedge goes', 'They dig up four yards of it before it starts to rain. Then they stand under what is left, both of them. You are paid by both, so that neither owes you.', [coins(0.5)]),
        may('Ask whose the goat is', 'They look at each other. Nobody has ever seen the goat before. By the time you leave they have agreed that whoever it belongs to is in for it.', [coins(0.2), reveal(3, 1000)]),
      ],
      after: 'They are leaning on the hedge, one on each side of it, talking about the goat.',
    })],
    // One for the middle of every place. New ones at the end: the number is part of the id.
    heart: [
      text('The Man in the Middle', {
        place: 'long_hedges', thing: 'f_notice',
        text: 'A stone man holds out his hand. The notice beside him has been altered so often that it is mostly nails.\n\n"IN, one penny. MIDDLE, one penny. OUT, one penny. Turning round counts as OUT."\n\nThere are nineteen pennies in the hand, and a button. The tollmen pay as well. You have watched two of them do it.',
        choices: [
          may('Pay him his penny', 'There is a click under your feet. Behind the statue a whole square of hedge swings back on a hinge, well oiled, and there is the road, forty paces off. A child of six could have shown you. There is a basket behind it, for the ones who find that out.', [gear('uncommon'), reveal(3, 900)], { costs: { copper: 1 } }),
          may('Empty the hand', 'A penny is a penny. All round you, behind the leaves, somebody stops whistling.', [foes(['hollowdown:tollman', 'hollowdown:toll_archer'], [coins(1.1), gear('uncommon')], 'The second one had the key to the takings on a string round his neck. He had been told not to lose it.')], { note: 'The hedge is listening' }),
          may('Shake the hand', 'It is quite a warm hand, for stone, and it gives yours a small squeeze. The pennies are still there afterwards. You count your own as well.', [aura('rested'), coins(0.2)]),
        ],
        after: 'The hand is open. The button is still in it. Nobody has come back for the button.',
      }),
      text('The Slate at the Fold', {
        place: 'sheepwalks', thing: 'f_notice',
        text: 'A slate, on a nail, for whoever counts them in at night. It has been five different hands, one under the other.\n\n"412. 412. 411, wind. 371. 340. We have moved the dogs in with them. 212. We have moved in with them. 80. 31. 12.\n\nIt comes over by the south wall. It waits until you have counted."',
        choices: [
          may('Count out loud, and wait', 'You say "Twelve," to nobody, in the voice of somebody who is going home now. The grass by the south wall lies down flat, and stays down.', [foes(['hollowdown:down_wolf', 'hollowdown:down_wolf'], [coins(0.9), gear('uncommon')], 'Under the south wall is what they have dragged there, and a good deal of it was never a sheep. You write "12" on the slate. It is the first time in a year that it says the same twice.')]),
          may('Mend the south wall', 'It takes the afternoon, and your fingers will not close until tomorrow. A dry wall wants two to build it. You are nearly sure there was somebody on the other side, handing you the right stones.', [coins(0.5), aura('barkskin')]),
        ],
        after: 'The slate says 12, in your hand, and under that 12 again, in somebody else\'s.',
      }),
      text('What Is Left for Her', {
        place: 'white_ewe', thing: 'f_basin',
        text: 'A bowl of milk with the skin still on it. A turnip, washed. A child\'s left boot. A note under a stone:\n\n"Thank you for Tuesday. It was very close. He has not said a word since but he is eating. We will keep the edges cut."\n\nAbove you, the length of a street, she lies on her hill and looks at the river.',
        choices: [
          may('Leave her something', 'You put it by the turnip and feel a fool, and then you do not. Nothing happens at all. It goes on not happening the whole way back, past two places where you had thought that something would.', [aura('blessed_long')], { costs: { coins: 0.2 }, again: 60 }),
          may('Stay the night, and see who mows', 'Nobody comes. You were awake the whole time. In the morning ninety paces of edge have been cut as clean as a collar, the milk is gone, and the scythe is leaning against your own boots, handle towards you.', [gear('rare', 'weapon')], { note: 'You will not see anybody' }),
          may('Drink the milk', 'It is very good milk. On the hill one of the curls is longer than it was. You are nearly sure.', [heal, coins(0.1)]),
        ],
        after: 'The bowl is full again. The boot has gone, and there is a right one.',
      }),
      text('Nine, Said the Stone', {
        place: 'nine_aunts', thing: 'f_carved',
        text: 'Agatha, Maud, Winifred, Old Beth, Young Beth, Hester, Prudence, the Quiet One, and Joan. Each has a hollow at the height of a hand, worn by hands.\n\nThe small stone in the middle has only one line on it, and that has been cut in again and again whenever it got shallow:\n\n"How many?"',
        choices: [
          may('Nine', 'You go round once more, to be certain, and lay your hand in every hollow. Nine. Joan is warm. When you come back to the small stone there is something lying on it that was not there, and it has been knitted.', [gear('rare', 'back')]),
          may('Ten', 'You counted ten. You did it properly, with a finger. The tenth was the one that had moved over to let you by, and it has wings.', [foes(['hollowdown:harpy', 'hollowdown:harpy_scold'], [coins(1.2), gear('uncommon')], 'There are nine now. In the grass where the tenth stood is everything it had not wanted anybody to count.')], { note: 'You are quite sure' }),
          may('Say that it is rude to ask', 'There is a silence, of the kind there is in a kitchen when somebody has come in with the right answer. All the rest of the day the wind is at your back.', [aura('rested'), reveal(3, 900)]),
        ],
        after: '"How many?" says the stone. It has been told. It likes to hear it.',
      }),
      text('The Larder', {
        place: 'wether_tor', thing: 'f_cairn',
        text: 'They are tidy. That is what one does not expect. Here the horns, by size. There the crooks, stacked, for the fire. And here a heap as high as your belt of sheep bells, and every clapper has been tied up with grass, with great care, by fingers as thick as your arm.\n\nThey do not like to be reminded.',
        choices: [
          may('Carry the bells down, tied', 'It takes four walks. High Fold hangs them along the churchyard wall, all of them, and unties them, and nobody goes in to supper until the wind has dropped.', [coins(1), reveal(2, 900)]),
          may('Untie one, and ring it', 'It is a very small bell. The whole hill stops chewing.', [foes(['hollowdown:tor_ogre'], [coins(1), gear('rare')], 'He had come to see which one had got away. In his bag was his own dinner, which you leave him, and somebody\'s good gloves, which you do not.')], { note: 'You can hear them breathing from here' }),
          may('Take a crook out of the stack', 'There is a name burned into it. When you ask in High Fold, his wife says he always leaned on the left, and look, so he did. She gives you his tea.', [coins(0.4), goods('stew', 2)]),
        ],
        after: 'The horns are still in order. Somebody has started a new heap, beside the old one, and has put one bell on it.',
      }),
      text('The Sluice', {
        place: 'millrace', thing: 'f_winch',
        text: 'Three mills on one ditch, and the ditch is full to the lip, and not one of the wheels goes round. It all hangs on this one gate. The chain is good. The oak is good.\n\nWhat holds it shut is on the far side, under the water, and is holding on with both hands.',
        choices: [
          may('Wind the gate up', 'It comes up a hand\'s breadth at a time. Then it comes up all at once, with everything that was hanging from it.', [foes(['hollowdown:osier_bogling', 'hollowdown:osier_croaker'], [coins(1), gear('uncommon')], 'One after the other the three mills begin to turn. There is nothing between the stones, and has not been since autumn. It is a wonderful noise.')]),
          may('Ask what it wants', '"Quiet," says the ditch. "Three of them, day and night, for two hundred years. We only wanted to hear what it was like." You sit on the wall together for a bit. It is like rain a long way off.', [aura('rested'), reveal(3, 900)]),
          may('Leave it a loaf on the beam', 'A hand comes up, feels along the beam, finds the loaf, and pats the place where it has been. Something is put there instead, rather wet.', [gear('uncommon')], { costs: { goods: { bread: 1 } } }),
        ],
        after: 'The gate stands where you have left it. There are crumbs on the beam.',
      }),
      text('The Last Basket', {
        place: 'osiers', thing: 'f_nest',
        text: 'They made cradles here, and coffins, and everything one carries in between. This was the last one on the bench. It is as big as a cart, nobody can say what it was for, and it has been worked from the inside. There is no end to be seen where the weaver came out.\n\nIt creaks, as willow does when it dries. It creaks in time.',
        choices: [
          may('Cut it open', 'He is quite small, and was very much alone, and he had been at it since the first frost. It is what is underneath him that gets up.', [foes(['hollowdown:unclaimed', 'hollowdown:unclaimed'], [coins(1), gear('uncommon')], 'The weaver has got as far as Nether Staithe, they tell you later. He makes very shallow baskets now, with a great many handles.')]),
          may('Work in the last rod', 'You are no weaver, but you can see where it goes: there is only one place left. The creaking stops. It says "Thank you," the way one does when somebody has shut a door.', [aura('blessed_long')]),
          may('Say good evening', '"Is it?" says somebody. "Already?" A hand comes out between the rods and gives you a small round basket with a lid. "For the road," it says. "I have got plenty."', [luck([2, 'There are eggs in it, still warm.', goods('stew', 2)], [1, 'There is money in it, and a list of who has not paid.', coins(0.8)])]),
        ],
        after: 'It has grown a hand\'s breadth since you were here.',
      }),
      text('The Front Row', {
        place: 'gallows_rise', thing: 'f_strongbox',
        text: 'The benches are numbered. The ones in front have cushions, or had. At the end of the first row stands a box with a painted lid:\n\n"LOST PROPERTY. Hats, gloves, children, to be fetched before dark."\n\nBelow, somebody has been keeping a tally of good days and wet ones, up to a Thursday two years ago. That day has been left blank.',
        choices: [
          may('Open the box', 'Thirty-one left gloves, a set of teeth, an opera glass, and a ticket for the front row. It has your name on it. It is an ordinary sort of name. You put everything back but the glass, and what was wrapped in the gloves.', [coins(0.6), gear('uncommon', 'hands')]),
          may('Sit down in the front row', 'You sit. After a while the bench behind you fills up. Nobody speaks. A bag of nuts is handed along, and you take one, because one does. When you look round there is only the view, and it is the best in Hollowdown.', [aura('shaken'), reveal(5, 1200)], { note: 'Best seats' }),
          may('Cut the ropes down', 'All three. They had been waiting for the next one, and you have got up on the boards by yourself.', [foes(['hollowdown:ghoul', 'hollowdown:ghoul'], [coins(1.3)], 'You throw the ropes in the river. By evening the crows have moved to the church, where they are a nuisance, and everybody is delighted.')]),
        ],
        after: 'The benches are empty. You do not turn your back to them, all the same.',
      }),
      text('The Wrong Lamp', {
        place: 'barge_graves', thing: 'lamp_post',
        text: 'A good lamp. You can turn it. One way it says to a barge at night: here is the bend, keep left. The other way it says: straight on, all is well, and there is the sandbank.\n\nThe post is worn bright on that side. On the other are eleven marks, one for each barge, and under the last of them somebody has cut, very small: "Sorry."',
        choices: [
          may('Turn it the right way', 'It squeals. It has not gone that way in a long time, and there are people here who know the sound.', [foes(['hollowdown:low_water_man', 'hollowdown:low_water_netter'], [coins(1), gear('uncommon')], 'That night a barge comes round the bend with her bell going, and keeps left. Somebody on her waves, not at you, only at the lamp.')], { note: 'They will hear it' }),
          may('Take the oil out', 'No lamp at all is better than that one. It is good oil. You are paid for it in Nether Staithe, by weight, and nobody asks where it is from. They shake your hand for rather a long time.', [coins(0.9)]),
          may('Cut your name under theirs', 'You are not sure why. When you have done it, you see that there are others, all the way round, and that they are all from people who had nothing to do with it.', [aura('rested'), reveal(2, 900)]),
        ],
        after: 'Keep left, says the lamp. It says it to the reeds, and the reeds do.',
      }),
      text('The One That Was Paid For', {
        place: 'pennyfield', thing: 'f_grave',
        text: 'All the others have a number. This one has a stone, with a border of leaves, and one word on it: "PAID."\n\nUnderneath there is a slot, as on a poor box. It is quite full. Behind the stone the grass has been trodden down by a great many people who came at different times and stood in the same place.',
        choices: [
          may('Put in a penny for the next one', 'You hear it fall much further than it ought to. Somewhere to the left a number has got a name. It is not a long one. By the evening you have remembered whose it was.', [aura('blessed_long')], { costs: { copper: 1 }, again: 60 }),
          may('See who it is', 'There is nobody in it. There never was. There is the money, a whole parish of it, put by against the day. It has a watchman, and he was paid as well.', [foes(['hollowdown:penny_shade'], [coins(1.6)], 'He held out his hand at the end. You put a penny in it, and he shut it, and that was all he had been waiting for.')], { note: 'It is a very full slot' }),
          may('Straighten the numbers', 'Two hundred and six. You do it row by row until it is too dark to read them. Nothing touches you on the way out, and there are things about that could have.', [coins(0.3), aura('barkskin')]),
        ],
        after: '"PAID," says the stone. Somebody has laid a dandelion on it.',
      }),
      text('The Harbourmaster\'s Book', {
        place: 'old_bed', thing: 'f_notice',
        text: 'The river left two winters ago. The harbourmaster did not. His book lies open under a roof of its own, and he has written it up every evening, in ink, and signed.\n\n"No ships. No ships. Wind west, no ships. No ships. Asked the river to reconsider. No ships."\n\nYesterday it says: "One."',
        choices: [
          may('Look for the ship', 'She is in the third berth, and she is dry, and she was not there when you came. They are bringing something ashore. They are surprised that anybody is up.', [foes(['hollowdown:unclaimed', 'hollowdown:drowned_pilgrim'], [coins(1), gear('rare')], 'You enter it in the book: arrived, one. Unloaded, one. Departed. You have never seen a harbour look so pleased.')], { note: 'Third berth' }),
          may('Pay the harbour dues', 'You have no ship. It does not matter, there is a line for that. When you put the pen down there is a stamped paper in your hand which says that you may lie here as long as you like, and go out with the tide.', [aura('rested'), reveal(4, 1000)], { costs: { coins: 0.1 } }),
          may('Write "No ships"', 'It takes a weight off somebody. You can hear him turn over in bed, above the warehouse, and pull up the blanket. The lamp goes out. There is a purse under the book, for the relief.', [coins(0.6)]),
        ],
        after: '"No ships," it says for today, and then, in another ink: "Company."',
      }),
      text('The Bell on the Grass', {
        place: 'abbey_water', thing: 'candle_cluster',
        text: 'She came down through three floors and has stood here ever since, up to her lip in the turf, with nothing the matter with her. Somebody lights candles. Round her rim it says, in letters as long as your finger:\n\n"ORLA IS MY NAME. I CALL THEM IN."\n\nAt dusk one hears a bell from under the water. She is the only one they ever had.',
        choices: [
          may('Knock on her', 'You use one knuckle. It goes through your boots and down the hill and out across the river, and everybody who was ever told to come when she calls gets up and comes.', [foes(['hollowdown:bell_walker', 'hollowdown:bell_walker'], [coins(1.1), gear('rare')], 'They had been so quick about it. The second one still had his spoon. When it is quiet again, you put your hand on her until she has stopped.')], { note: 'Only once' }),
          may('Put your ear against her', 'Somebody is singing in there, a long way in, the evening office, all the parts. They stop. "Is that somebody?" they say. "Tell them we are only wet." You go about for the rest of the day with it in your head.', [aura('blessed_long')]),
          may('Dig out one side of her lip', 'It is enough for the wind to get under. She does not ring. She hums, very low, whenever it is going to rain, and the brother who keeps goats over at Oxcombe has given you his second-best for it.', [gear('uncommon', 'neck'), coins(0.3)]),
        ],
        after: 'She is humming. It will rain, then.',
      }),
      text('Supper for Nine', {
        place: 'home_farms', thing: 'bench',
        text: 'It is laid outside, because of the smell indoors. Nine bowls, nine spoons, a loaf with a cloth over it. It is all quite fresh.\n\nThey have come home every evening since spring, across the top field, in the order they were buried. They sit down. Nobody eats. Then they get up and do the yard. Somebody lays for them, and washes up after, and has not told a soul.',
        choices: [
          may('Sit down in the ninth place', 'They come in and nobody says anything. They pass you the bread. You eat, since somebody ought to, and it is good bread, and the oldest one watches you until you have finished. Then he nods, and that is all the grace there is.', [heal, aura('rested'), coins(0.3)]),
          may('Clear the table before they come', 'You have got as far as the seventh bowl. The gate goes.', [foes(['hollowdown:unclaimed', 'hollowdown:ghoul'], [coins(1.1), gear('uncommon')], 'Only two had come in angry. The others stand at the gate for a time and look at the bare table, and then they go back up over the top field, by themselves, and do not come again.')], { note: 'They are never late' }),
          may('Lay a tenth place', 'You use your own bowl. In the morning it has been washed and put on the wall for you, with something in it, wrapped in the cloth. The kitchen curtain moves. You do not go and look.', [gear('uncommon'), reveal(2, 900)], { costs: { goods: { bread: 1 } } }),
        ],
        after: 'Nine bowls, upside down, in the sun. Somebody has cut a jug of flowers.',
      }),
      text('The Judges\' Table', {
        place: 'prize_field', thing: 'f_notice',
        text: 'The results are pinned up, and it has rained on them four summers long.\n\n"Sows: 1. Lady Marigold. Tups: 1. Himself. Cockerels: abandoned, the judge has gone home to lie down. Jams: 1. Mrs Coram, 2. Mrs Coram, 3. Withdrawn after words."\n\nThere is one rosette left over. On the back is written "For whoever turns up."',
        choices: [
          may('Pin it on', 'There is no wind, and all the same it sits quite straight. On the stands behind you somebody claps, politely, the way one does for a stranger, and then somebody else does.', [aura('might'), coins(0.3)]),
          may('Read the results out', 'You use the big voice. "First," you say, and every head in the field comes up. They have been waiting to hear it again. They come to collect.', [foes(['hollowdown:prize_sow', 'hollowdown:prize_cockerel'], [coins(1), gear('uncommon')], 'In the cashbox under the table is what the fair had taken by the third day, in very small coins, and a pair of good gloves that somebody had put down to clap.')], { note: 'They are very proud' }),
          may('Give first prize for jam to third place', 'You put "1" where it said "Withdrawn." It has been four years. When you come through Oxcombe there is a jar on the wall with your description on the label, and it is by a long way the best jam you have ever had.', [goods('stew', 3), aura('rested')]),
        ],
        after: 'The ink has run again, but the "1" is still there. Somebody has underlined it.',
      }),
    ],
    riddle: [text('The Tenth Aunt\'s Mouth', {
      text: 'It is only the lower half of a face, set up on the grass. When you stand before it, it says:\n\n"My flock has no wool and I never lose one, I drive them out at dusk and nobody has seen me fetch them in. Who am I?"',
      choices: [
        may('The night', '"The night," says the mouth, "and the stars, and there is always somebody who says bats." The stone shifts a little, the way one shifts to let somebody by.', [coins(0.7), gear('uncommon')]),
        may('A shepherd', '"Look at me," says the mouth. "Do I look as if I would ask you something as simple as that?"', [coins(0.1)]),
        may('Bats', '"Bats," says the mouth, to itself, for quite a long time.', [coins(0.1)]),
      ],
      after: '"It was the night," says the mouth. "I am not going to think of another one. I am in pieces."',
    })],
    snare: [text('Wolf Wire', {
      text: 'It was meant for a wolf and it has caught a sheepdog. She is lying quite still because she was told to, probably by somebody, probably some time ago.',
      choices: [
        may('Let her out', 'She shakes herself, looks you over, and goes and stands by something in the grass until you come and see. Then she goes home. You can tell by the way she runs that there is one.', [coins(0.35), reveal(3, 900)]),
        may('Let her out, and set it again', 'It is a good wire, and there are wolves. You make the loop larger. She watches you do it, and you find yourself explaining it to her.', [coins(0.35)]),
      ],
    })],
    grave: [
      text('T. Fletcher, Bowman', { text: '"T. FLETCHER. BOWMAN. STOOD WHERE HE WAS TOLD TO." There are a dozen arrowheads pushed into the earth round it in a ring. They are good ones, and all the same make.', kin: { who: 'hollowdown:tam', word: 'By the road? With my arrowheads round him? I sent those up with a carter two years ago, and I never knew if he had found the place.\n\nHe taught me to stand still. I always say that to people, stand where you are told to. I think I will stop saying it. Here, that was his.' }, gives: [reveal(1, 900)] }),
      text('Constance', { text: '"CONSTANCE. She Was Going To." There is no more to it than that. Somebody has planted a gooseberry, which wants pruning.', kin: { who: 'hollowdown:gaunt', word: 'Did somebody finish it? No. No, I ran out of money for letters. It was to say: she was going to open a shop with me. "Gaunt and Gaunt." I had the sign painted.\n\nI have still got the sign. I sell necessities, you know. She was going to do hats. Take this, she would have wanted you to look nicer.' } }),
      text('Ostler\'s Boy', { text: '"DAN, WHO WAS GOOD WITH HORSES." A horseshoe hangs on it, with the open end up, so that nothing runs out.', kin: { who: 'hollowdown:ned', word: 'Is the shoe the right way up? Good. They will turn them round, people, they think it looks better.\n\nThey took the horses, and he went along with them. Not because he had to. He said somebody had to go who knew that Biscuit does not like bridges. Have this. It was for his birthday.' } }),
    ],
    idol: [text('The Corn Lady', {
      text: 'She is made new every harvest out of the last sheaf, and nobody has dared to stop, so there is a good deal of her by now. Somebody has put a bowl in her lap. There is money in it, and a comb.',
      choices: [
        may('Give her something', 'She rustles. For the rest of the day you smell like a loaf, and nothing much can touch you.', [aura('barkskin')], { costs: { coins: 0.2 }, again: 60 }),
        may('Help yourself', 'It is mostly pennies. The straw closes behind your hand.', [coins(0.7), luck([1, 'Something in there has hold of your sleeve. It lets go. It only wanted you to know.', aura('shaken')], [1, 'You have straw down your neck for the rest of the week.'])], { note: 'Nobody would see' }),
        may('Comb her hair', 'You do what you can. It is not a thing you would like to be asked about. When you step back, she looks as if she had just thought of something nice.', [aura('rested')]),
      ],
    })],
    beast: [text('Old Nine-in-Ten', { foe: 'hollowdown:f_old_nine', says: 'He was taking one in ten long before the Host thought of it, and he took it from the Host as well. In the hollow behind him are eleven shepherds\' bells.', gives: [gear('rare'), coins(0.4)] }), text('The Hedgefather', { foe: 'hollowdown:f_hedgefather', says: 'He had a gate through one ear, or part of a gate. In the wallow is what he had rooted up, and he never did care for money.', gives: [gear('rare'), coins(0.5)] })],
    captive: [text('A Shepherd in a Cage', { who: { name: 'Shepherd', title: 'In a Cage', look: 'folk_farmer' }, says: '"They asked me how many sheep I had," he says. "I said, how many have you left me? It seems that is not how one says it." He gives you his crook money and walks off up the hill, whistling. After a while something whistles back.', gives: [coins(0.6), reveal(2, 1000)] })],
  },
});
