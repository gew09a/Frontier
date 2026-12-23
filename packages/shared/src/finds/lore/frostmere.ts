import { aura, coins, foes, gear, goods, lore, luck, may, reveal, text } from '../write.ts';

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
