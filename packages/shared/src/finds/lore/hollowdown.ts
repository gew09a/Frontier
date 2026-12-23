import { aura, coins, foes, gear, goods, lore, luck, may, reveal, text } from '../write.ts';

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
        '"What I said was this: it is not the wolf you hear. They did not care for that, and they broke me up with hammers. The hammers had a white hand on the handle. That was the first time they came. They have been back since."',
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
    courier: [text('Clerk in a Ditch', { says: 'He has ink on his cuffs and a notch-stick up his sleeve, so he was one of the Host\'s counters. Whoever it was put his hat over his face, which was decent. The sums in his book do not come out, and there is money where they do not.', gives: [coins(0.45), reveal(2, 1200)] })],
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
