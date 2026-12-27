import { aura, coins, foes, gear, heal, hurt, lore, luck, may, reveal, text } from '../write.ts';

/** The Gloam: where it does not get light. The Host likes it here. Nobody can count them, and their own quartermasters cannot either. */
export const GLOAMWOOD_FINDS = lore({
  region: 'gloamwood',
  boons: ['rested', 'blessed_long', 'barkskin'],
  sets: [
    {
      id: 'gloamwood_dark', name: 'Things to Do in the Dark', kind: 'page',
      blurb: 'A primer, written for children who have never seen daylight, by somebody who had. It has been taken apart and the pages hung up along the paths, at the height of a child\'s hand.',
      parts: [
        'A is for Afternoon. That is when it is yellow. Ask your grandmother what yellow was like. If she cries, get her a cup of tea, and ask her again.',
        'C is for Counting. If you are lost, stand still and count. If somebody else is counting as well, stop.',
        'H is for Hand. Hold one. If you find that it is colder than it was, let go of it, politely.',
        'L is for Lamp. A lamp is not a light. A lamp is somewhere that you can put one. You are a lamp.',
        'S is for Shadow. When it was light everybody had one, and it did what you did. These days they please themselves. Be civil to yours.',
        'W is for When. When it comes back, it will hurt your eyes. Do not shut them. Somebody has gone to a great deal of trouble.',
      ],
      whole: 'There are twenty more letters, and they are not here. On the back of W somebody has begun to write them in, in chalk. The hand is a child\'s. "Y is for Yellow. It is like when somebody says your name."',
      gives: [coins(1.5), gear('rare', 'trinket')],
    },
    {
      id: 'gloamwood_wicks', name: 'The Snuffer\'s Confession', kind: 'stone',
      blurb: 'Five stones, far apart, all cut by the same hand. One has to read them with one\'s fingers. Whoever cut them had put out the last lamp on the north road, and was paid for it.',
      parts: [
        '"IT WAS ONE LAMP. They said that it was only the one."',
        '"THEY PAID ME IN SILVER. I went to look at the silver, and I could not see it."',
        '"I WENT BACK TO LIGHT IT AGAIN. I had my flint, and I had my hand on the very post. It would not take. I tried till my hands bled. There was something in there already."',
        '"IT IS NOT DARK. Dark is nothing. This is sitting down."',
        '"HERE IS THE SILVER. If anybody has a use for it. Buy oil."',
      ],
      whole: 'The silver is there. You take it, and you will buy oil, or at any rate you will think about it every time you do not.',
      gives: [coins(1.8), gear('rare', 'ring')],
    },
  ],
  yields: {
    herb: [{ id: 'wickroot', name: 'Wickroot', desc: 'It burns with no flame, and it is warm. Children in Dimhollow are given a piece to hold.', worth: 134 }, { id: 'paleweed', name: 'Paleweed', desc: 'It has given up being green. Nobody could tell.', worth: 128 }],
    ore: [{ id: 'nightiron', name: 'Night Iron', desc: 'You find it with your hands. It is where they are suddenly not there.', worth: 158 }, { id: 'glowstone', name: 'Ember of Nothing', desc: 'There is a light in it, very small, on its way out. It has been on its way out for ninety years.', worth: 170 }],
    fishing: [{ id: 'blindcarp', name: 'Blackwater Carp', desc: 'It is quite blind. It comes when one hums.', worth: 66, eat: 0.8 }],
    bees: { id: 'moonhoney', name: 'Black Honey', desc: 'The bees go by smell. It is very good, and best not looked at.', worth: 104, eat: 0.85 },
    fruit: [{ id: 'puffball', name: 'Pale Caps', desc: 'They are safe if they do not whisper.', worth: 52, eat: 0.7 }, { id: 'grayberry', name: 'Greyberries', desc: 'They used to be red. They still taste red.', worth: 48, eat: 0.7 }],
  },
  beasts: {
    good_evening: { name: 'Good Evening', title: 'It Says So', kind: 'caster', level: 38, body: 'lantern_eater', scale: 0.85, tint: ['#6f5aa8', 0.45], abilities: ['e_shadow_bolt', 'e_dread', 'e_candle_flick'], school: 'shadow', trophy: { name: 'Somebody\'s Last Lamp', desc: 'It is still lit. It had swallowed it whole, and had not known what to do next.' } },
    the_dog: { name: 'The Dog', title: 'He Followed Somebody Home', kind: 'swift', level: 40, body: 'gloam_stalker', scale: 1.7, tint: ['#23202e', 0.5], abilities: ['e_pounce', 'e_rend', 'e_wail'], school: 'shadow', trophy: { name: 'A Collar, Very Large', desc: 'It says REX, and an address. The street has been under the trees for ninety years.' } },
  },
  texts: {
    heart: [
      text('The Blunt End', {
        place: 'unlit_tree', thing: 'f_notice',
        text: '"Works order. Fairlight and Co., Chandlery. One tree. Bore to the heart, by Friday."\n\nUnder it, in a smaller hand, a column. "Bit 1, blunt. Bit 2, blunt. Bit 3, best steel, blunt. Bit 4, not found."\n\nThere is not a mark on the bark. There is a dent in the wheel, about as high up as a man\'s forehead.',
        choices: [
          may('Lean on the wheel', 'It goes round four times, quite easily. Then you see that the bar is standing still, and that it is you who are going round. When you stop there are people sitting on the benches. They have brought cushions.', [foes(['gloamwood:trimmer', 'gloamwood:sitter'], [coins(1.2), gear('rare')], 'They had bit 4, in a cloth, as one keeps a tooth. "It bit back," says the last of them, and shuts his eyes.')], { note: 'It is meant for six' }),
          may('Take the bar off its trestles', 'It lies down in the grass like a large man who has changed his mind. A moment later something small comes down on your hood and rolls off. It is a twig. You have the idea that it was meant kindly, and that it was aimed.', [aura('barkskin'), coins(0.4)]),
          may('Lean on the tree', 'It is not cold. It is not warm either. For ninety years everybody who came here has wanted something of it, and it has said no to each of them. You do not want anything. It seems to notice.', [aura('rested'), heal]),
        ],
        after: 'Somebody has turned the works order over. On the back it says: "Friday, then."',
      }),
    ],
    wagon: [
      text('Wagon Full of Candles', { says: 'The Host had meant to go through here properly. Eleven thousand candles, and one box of matches, and the box is open, and there is one left in it. Whoever it was, he sat here with that and could not decide.' }),
      text('Wagon, Still Warm', { says: 'The reins are over the rail and the seat is warm. There is half a sandwich. You go through the load, and all the time you have the feeling that the driver is sitting there, waiting for you to have done.' }),
    ],
    courier: [text('Courier With a String', { says: 'He had tied a string to the last lamp post, and paid it out behind him, like a sensible man. You follow it back a little way to see. It is not tied to a post now. Something is holding the other end, and it gives a small tug.', gives: [coins(0.6), reveal(3, 1200)] })],
    hollow: [text('Under the Roots, by Touch', { says: 'A button. A cold thing, that you let go of. A box. A hand, but it is only a glove. The box, then. You do not hang about. The glove had been warm.', gives: [coins(0.4), gear('uncommon')] })],
    view: [
      text('Noon Stool', { says: 'If one sits here at midday, exactly, and has a bit of luck with the clouds, then for the length of a breath one can see one\'s own knees. There are the marks of a great many people\'s elbows.' }),
      text('Ladder Against Nothing', { says: 'It goes up through the branches, forty rungs, and at the top there is a small platform, and you put your head out, and there are stars. You had forgotten about them. They have not moved. Somebody has written on the rail: "Told you."' }),
    ],
    shrine: [
      text('The Lamp That Is Not Lit', { says: 'It has been trimmed and filled, and the glass has been polished. Nobody has lit it. That is what it is for: so that there is one that could be.' }),
      text('Saint of the Second Match', { says: 'The first one always goes out. He holds his hand round nothing. If you put your own hand there it is a good deal warmer than it has any right to be.' }),
    ],
    spring: [text('The Pool That Has Not Heard', { says: 'It is about four in the afternoon in there. You wash your face in it, and for as long as it is wet you can see everything twice: once as it is, and once in October.' })],
    notice: [text('A Notice Nobody Can Read', {
      text: 'You go over it with your thumb. "BY ORDER," it says, and a good deal more, in raised letters, as they have had to learn that up here. Underneath somebody has added in small, neat knots: "We tie ours."',
      choices: [
        may('Undo it', 'It comes off the post, and you hear them coming, because one hears everything here. They are holding hands, and one of them is counting.', [foes(['@man', '@man'], [coins(0.6)], 'You stop, and count. There were two of them. There had been three voices.')]),
        may('Read the knots', 'It goes on round the back, and down the post, and away into the wood, a line of knots at the height of your hand. It tells you where a good many things are. The last one says: "Let go now."', [reveal(5, 1200)]),
      ],
    })],
    hermit: [
      text('She Sells Yellow', {
        text: 'There is a cloth over the table, and on the cloth a jar. "It is the last of it," she says. "I had it off my grandmother. You may have a look, for nothing, but only the once. People get so that they cannot leave."',
        who: { name: 'Granny Marigold', title: 'The Last of the Yellow', look: 'folk_farmwife' },
        choices: [may('Have a look', 'She takes the lid off. She puts it on again. You have to sit down. "I know," she says. "I know."', [aura('blessed_long'), heal]), may('Give her honey for it', '"That will do very nicely," she says. "It is the same thing, you know, only slower." You do not get the jar. You get what came with it.', [gear('uncommon')], { costs: { goods: { 'gloamwood:f_moonhoney': 2 } }, note: 'Two Black Honey' })],
      }),
      text('The Other Man at the Fire', {
        text: 'There is a fire, a small one, with a tin round it. There is a man at it. "Sit down," he says. "Do not mind him." You look where he is looking. There is nobody there. "He does not talk much," he says. "But he was here first."',
        who: { name: 'Lorne Hask', title: 'And Friend', look: 'folk_miner' },
        choices: [may('Say good evening to both of them', 'There is a pause. "He says that you are the first one," says the man. He moves up a bit. Something is put into your hand, and it is not he who has put it there.', [gear('uncommon')]), may('Warm your hands', 'It is a good fire. You notice that there are three shadows. You put your hands closer.', [aura('rested')], { again: 30, open: true })],
      }),
    ],
    deserter: [text('Sentry, Relieved', {
      text: '"I was relieved," he says. "At midnight, by the book. He said the word and I said the word. He took my place. And I got back, and there was the whole company asleep, and nobody had been sent." He is wearing two coats. "He is still standing there, as far as I know. He is very good."',
      who: { name: 'Private Loomis', title: 'Relieved, by Somebody', look: 'folk_corporal' },
      choices: [may('Buy one of the coats, and what is in it', '"It is his," he says. "I have the feeling that he will not be cold."', [gear('uncommon')], { costs: { coins: 0.7 } }), may('Stay till he has gone to sleep', 'It takes him about four seconds. He talks. He knows where everything is in this wood, asleep, and he has a different voice.', [reveal(5, 1300)])],
    })],
    dicer: [text('Dice, by Ear', {
      text: '"I throw, you throw, and we listen," she says. "One gets to hear a six. It is a fat sort of sound." The cup is leather, so that nobody is woken. "If you hear three dice, do not say so. It has never yet won."',
      who: { name: 'Thea Thrum', title: 'She Can Hear a Six', look: 'folk_peddler' },
      choices: [{ text: 'Throw for 1 silver', costs: { copper: 100 }, gives: [{ t: 'dice', stake: 100 }], says: '', open: true, again: 0 }, { text: 'Throw for 5 silver', costs: { copper: 500 }, gives: [{ t: 'dice', stake: 500 }], says: '', open: true, again: 0 }, { text: 'Throw for 20 silver', note: 'You can hear her smile', costs: { copper: 2000 }, gives: [{ t: 'dice', stake: 2000 }], says: '', open: true, again: 0 }],
    })],
    quarrel: [text('It Is a White Goat', {
      text: '"It is a white goat," says the one. "It is a black goat," says the other. They have been neighbours for forty years, and they have had the goat for nine. Neither of them has ever seen it. The goat has not said anything.',
      who: { name: 'Number Fifty-One', title: 'It Is White', look: 'folk_farmwife' },
      choices: [
        may('It is white', '"I knew it," she says. "It has a white sort of voice." He pays up without a word. When you go, you hear him say, quietly, close to the goat, "Never you mind."', [coins(0.5)]),
        may('It is black', '"There," he says. She pays. She says that she would have liked it to be white, that was all, there ought to be something.', [coins(0.5)]),
        may('Strike a light', 'It is only for a second. The goat is brown, with one white ear. They have both seen it. They have both seen a good deal more than that: they have seen each other. "You have got old," she says. "You have not," says he.', [coins(0.4), aura('blessed_long')]),
      ],
      after: 'They have gone indoors. The goat is still here. It is brown, you remember, with one white ear.',
    })],
    riddle: [text('Something in a Tree', {
      text: 'You do not see a face. You only notice that there is one, by the way the bark is listening. It says, very close to your ear:\n\n"The more of me there is, the less you see. I live in every cupboard. You close your eyes against me, and I am there already."',
      choices: [
        may('The dark', '"Hello," it says. And as nobody else has ever said that to it, it goes back a little way, to show you what it had been standing in front of.', [coins(0.8), gear('uncommon')]),
        may('Fear', '"I am often taken for her," it says. "She is taller."', [coins(0.15)]),
        may('Fog', 'It does not say anything. You have the impression that it is a little hurt.', [coins(0.15)]),
      ],
      after: '"Good night," it says. One gets the feeling that it is a joke, and that it has been saving it.',
    })],
    grave: [
      text('Lamp Number Two Hundred and Twelve', { text: 'It is a post, with no lamp on it, cut off at the height of a man\'s chest. "SHE WENT TO SEE WHY IT WAS OUT."', kin: { who: 'gloamwood:dob', word: 'You have been out as far as that? By yourself?\n\nThere are two hundred and eleven. Everybody will tell you that, we have a rhyme. I am the one with the ladder. I had a mate, and she said, Dob, there is one out, and I said, there is not, that is the end of the street. She said, there is, though. She went to look.\n\nSo there was a two hundred and twelve. Thank you. I will put it in the rhyme. Take this, it is for climbing.' } }),
      text('A Quiet Man', { text: 'The letters are so shallow that you have to wet your finger. "HE DID NOT LIKE A FUSS."', kin: { who: 'gloamwood:sibbie', word: 'Forty years, and he never raised his voice, and then one evening he did not come in, and I called, and Wat called. And you know, I heard him. He was out there, quite near, and he said, "It is all right, Sib. I will be along."\n\nThat was my father. I did not tell anybody, because of what he had said. He did not like a fuss.\n\nHere. It is his. It is time that somebody made one.' } }),
    ],
    idol: [text('Somebody Under a Sheet', {
      text: 'It is about as high as a person. There is a sheet over it, and there are candles before it that have never been lit, and a dish. People in the wood say that one should not lift the sheet, and that one should not have wondered.',
      choices: [
        may('Put something in the dish', 'The sheet breathes in, and out. It is only the wind. There has not been any wind here for ninety years.', [aura('barkskin')], { costs: { coins: 0.25 }, again: 60 }),
        may('Take the dish', 'You have it. You have turned round. There is something lying on your shoulder, and it weighs about as much as a hand.', [coins(0.9), luck([1, 'You count to twenty. It takes itself off again, a finger at a time.', aura('shaken'), hurt(0.25)], [1, 'You are not going to count.', foes(['@dead', '@dead'], [coins(0.5)], 'You put the sheet back straight. You do it without looking.')])]),
        may('Straighten the sheet', 'It had slipped, at the one side. You tuck it in, as one would for anybody. After a while something says, quite low, and as if it were out of practice: "Thank you."', [aura('blessed_long'), coins(0.4)]),
      ],
    })],
    beast: [text('Good Evening', { foe: 'gloamwood:f_good_evening', says: 'It says it once more, politely, and then all the lamps it had ever eaten come on together. You can see the wood, for one breath: it is green. You can also see where it kept the people\'s things.', gives: [gear('rare'), coins(0.55)] }), text('The Dog', { foe: 'gloamwood:f_the_dog', says: 'He had followed somebody home, ninety years ago, and there had been no home there. He had gone on looking after what they had dropped on the way. He had it all in one place, with his nose on it.', gives: [gear('rare'), coins(0.55)] })],
    captive: [text('A Lamplighter\'s Boy in a Cage', { who: { name: 'Lamplighter\'s Boy', title: 'In a Cage', look: 'folk_child' }, says: '"They wanted me to tell them where the road is," he says. "I said, it is where it is light." He gives you a stub of candle that he has had in his cheek, and the purse of the one who had asked him. "He put his hand in," he says.', gives: [coins(0.7), reveal(2, 1000)] })],
  },
});
