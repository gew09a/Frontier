import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/**
 * What the Host does in the Gloam, and to whom. It counts. It counts heads in the dark, it calls the roll, it reads the town's
 * names out through the chinks, because here everybody says name and number to everybody. And those outside, whom nobody has
 * called anything for years, answer. Levels 37 to 41.
 */
export const ROLL: Readonly<Record<string, TaleDraft>> = {
  rows_a_to_f: {
    level: 37, name: 'Rows A to F', giver: 'hoskin', after: ['noon'], minLevel: 35, weight: 1.2,
    text: 'Rows A to F, all sold! It\'s soldiers. They stand back to back all night, in a camp north of here, and then they come in and cry.\n\nClear that camp? My regulars can\'t get a bench.',
    calls: 'One of them coughs first, and then they all do! You\'ll hear it!',
    wait: 'Somebody up there always coughs first, and then they all do. You\'ll hear it from the road.',
    done: 'All six rows back! One soldier still comes. He\'s got a plain coat on now, and when it\'s over he says thank you. Not to me. He says it to the noon.\n\nWe\'ve been selling it for thirty years. I\'d never have thought of that.',
    goals: [hold('back_to_back', 'The camp Back to Back cleared')], pay: { gear: ['back', 'feet', 'trinket'] },
  },
  my_hands: {
    level: 37, name: 'I Can See My Hands', giver: 'isbel', after: ['to_candlecross'], minLevel: 35, weight: 1.2,
    text: 'I can see my hands. I don\'t like it! Soldiers have put a great light on the rise, northwest, and the perch have gone mad.\n\nPut it out. I\'d sooner the fish couldn\'t see me coming.',
    calls: 'Breathe through a cloth! It\'s mostly wings!',
    wait: 'Northwest, up the rise. Breathe through a cloth. It\'s mostly wings.',
    done: 'There. That\'s better. Where are you? Say something. Good. The perch bite as though they\'d thought about it.\n\nI\'d never seen what colour the boat was. I\'ve painted it. In the dark, so I couldn\'t tell you. It\'s a great weight off me.',
    goals: [hold('moth_beacon', 'The Moth Beacon put out')], pay: { gear: ['hands', 'head', 'waist'] },
  },
  not_wet: {
    level: 39, name: 'It\'s Not Wet', giver: 'sibbie', after: ['his_face'], minLevel: 36, weight: 1.2,
    text: 'There\'s something coming in at the window. Wat says, "It\'s not wet." It\'s a light! Soldiers built it, on the hill, and it\'s on my stew.\n\nThe girl next door sat in it, and she\'s gone quiet.',
    calls: 'I\'ve hung a blanket up! It comes in round the edges!',
    wait: 'I\'ve hung a blanket up. It comes in round the edges. It\'s like a visitor who won\'t sit down.',
    done: 'She\'s better. She fell over the cat, and she swore at it, and her mother cried.\n\nHe asked if I\'d looked at him, when it was on. I said no. He said, "I looked at you. You\'re just where I thought you\'d be."',
    goals: [hold('only_light', 'The Only Light put out')], pay: { gear: ['neck', 'chest', 'ring'] },
  },
  heads: {
    level: 39, name: 'Forty-One Heads', giver: 'grizel', after: ['second_bend'], minLevel: 36, weight: 1.3,
    text: 'Somebody counted heads in here. In the dark! Nineteen in, and he got forty-one. He did Rob three times.\n\nSo we\'re to send twenty to that camp up north. That\'s everybody, and a mule!',
    calls: 'They\'ll count you as well! Duck!',
    wait: 'They\'ll count you as well. Duck.',
    done: 'Rob says he\'s the only man who\'s ever been called up three times and never gone.\n\nI\'ve kept their letter. It\'s in knots, very badly tied. Maudie says it reads, "Left here, forty, mind your head." I\'ve hung it over the bar.',
    goals: [hold('counted_twice', 'The camp Counted Twice cleared')], pay: { gear: ['legs', 'shoulders', 'offhand'] },
  },
  the_long_rope: {
    level: 39, name: 'If It Says Well, It\'s Mine', giver: 'maudie', after: ['mend_ropes'], minLevel: 36, weight: 1.3,
    text: 'There\'s a camp northwest, No Lamps. They\'ve taken my ropes, the long one to the well, too, and cut them up for tents!\n\nAnd Old Hew was halfway to the well. He\'s still standing there, with his hand out.',
    calls: 'Feel the tent ropes! If it says "well", it\'s mine!',
    wait: 'Feel the tent ropes before you cut one. If it says "well", it\'s mine.',
    done: 'That\'s the well, that\'s "mind your head". And that\'s one of theirs. It doesn\'t say anything! How do they stand it?\n\nI\'ve put in a new knot for Hew. "Wait here." It was a joke. But people do, and they come home in a better temper.',
    goals: [hold('no_lamps', 'The camp No Lamps cleared')], pay: { gear: ['wrists', 'hands', 'back'] },
  },
  here: {
    level: 39, name: 'How Many Answer?', giver: 'hobday', after: ['facing_south'], minLevel: 36, weight: 1.4,
    text: 'There\'s a camp northwest called Roll Call. Sixty men, sixty names. How many answer? Seventy-nine! And I\'m short, here in the Row.\n\nNobody\'s called them anything in so long. So they say, "Here." Get them back.',
    calls: 'They keep looking at their hands! Leave those ones be, if you can!',
    wait: 'They can\'t hold the pikes. They keep looking at their hands. Leave those ones be, if you can tell.',
    done: 'They\'re back! They\'re standing just where they stood. I took the sergeant\'s register, and I stood in front of them, and I said, "Good morning, everybody."\n\nI don\'t say that they answered. I say that there was a sort of shuffle.',
    goals: [hold('roll_call', 'Roll Call dismissed')], pay: { gear: ['chest', 'legs', 'trinket'] },
  },
  the_lawn: {
    level: 39, name: 'The Lawn Has Been Removed', giver: 'dorrance', after: ['at_home'], minLevel: 37, weight: 1.1,
    text: 'One regrets to say that the lawn has been removed. They cut it into bricks, just to the northwest, and burn it under a pot. The croquet hoops are for socks.\n\nI gave notice. I cannot stop minding.',
    calls: 'There are nine hoops and a peg. The peg is blue. One was always told.',
    wait: 'There are nine hoops and a peg. The peg is blue. One was always told that it was blue.',
    done: 'Nine. And the peg. How very good. I have put them in where they were, in the mud. I had a turn, with the umbrella.\n\nI believe that I went round in eleven. The family never did it under twenty.',
    goals: [hold('cold_turf_cuttings', 'The Cold Turf Cuttings stopped')], pay: { gear: ['feet', 'waist', 'ring'] },
  },
  gave_my_word: {
    level: 40, name: 'I Gave My Word', giver: 'sorley', after: ['not_burnt'], minLevel: 37, weight: 1.4,
    text: 'There\'s a yard to the northwest, tapping the trees again, right to the heart. What comes is black.\n\nThey\'d just begun to get better. I gave them my word that it was over.',
    calls: 'Pull the irons out slowly! And put your hand on the place!',
    wait: 'Pull the irons out slowly. And put your hand on the place, if you\'ve one free.',
    done: 'I\'ve been round with a bucket of clay. I said I was sorry. It\'s easier to say to a tree, and I need the practice.\n\nThere was one I couldn\'t reach. I said, "I\'ll come back on Thursday." I\'ve never had an appointment before.',
    goals: [hold('black_sap_yard', 'Black Sap Yard shut')], pay: { gear: ['hands', 'offhand', 'neck'] },
  },
  through_the_chinks: {
    level: 39, name: 'Don\'t Say Yours', giver: 'tilda', after: ['chinks'], minLevel: 37, weight: 1.7, hard: true,
    text: 'Don\'t say your name. There\'s a fort to the east where they only whisper. At night they put their mouths to the chinks. "Annis, Fifty-Two. Come outside, Annis."\n\nFour have gone. People go, if it\'s said nicely. Take that fort.',
    calls: 'They\'ll have yours by now! When they say it, say something rude!',
    wait: 'They\'ll have yours by now. When they say it, say something rude.',
    done: 'Hark at that! You can\'t hear yourself think! Tilda, Number One! They\'re home, the four of them. One would have stayed. It was years since anybody had asked for him.\n\nWell, that told us. We say good night to next door now. By name.',
    goals: [hold('whisper_fort', 'Whisper Fort taken')], pay: { gear: ['weapon', 'head', 'shoulders'], rarity: 'rare' },
  },
  forty_lamps: {
    level: 40, name: 'Cracked, but Steady', giver: 'hesper', after: ['whose'], minLevel: 37, weight: 1.8, hard: true,
    text: 'Fort Tinder, southwest of here, asked for the loan of forty lamps. I picked out the ones that smoke. I signed for it.\n\nAnd now I know what\'s in them. Forty people. Fetch them back.',
    calls: 'Don\'t run with them! Hold them level! I\'ll be at the gate!',
    wait: 'Forty. Don\'t run with them. Hold them level.',
    done: 'Thirty-nine, forty. All lit. And there\'s a bit of paper on every one. "Likes to be out of the wind." That\'s some boy with a pike. Nobody had told him. He\'d only looked.\n\nI\'m going to carry them round myself, and say who it is.',
    goals: [hold('fort_tinder', 'Fort Tinder taken')], pay: { gear: ['weapon', 'chest', 'legs'], rarity: 'rare' },
  },
  reads_already: {
    level: 41, name: 'He\'d Read It Already', giver: 'wilkin', after: ['deacon', 'through_the_chinks', 'forty_lamps'], minLevel: 38, weight: 2.4, hard: true, group: 3,
    text: 'The man who did our readings, in the dark, has gone over to the soldiers. He\'s got the Blind Keep, southeast of here, and he\'s reading out the whole town.\n\nWhoever he reads out is theirs. Stop him?',
    calls: 'Fingers in your ears, and hum! Take people who can\'t sit still!',
    wait: 'Put your fingers in your ears, and hum. Don\'t mind how it sounds. Nobody\'s going to ask you to do it twice.',
    done: 'It\'s quiet. Isn\'t it? Or have I still got a leaf in my ear? I\'ve got the book. I do a page a day.\n\nI\'m only saying hello. "Hello, Walter. Hello, Hob." There was a bit of room at the end. I put Susan.',
    goals: [hold('blind_keep', 'The Blind Keep taken')], pay: { gear: ['weapon', 'shoulders', 'neck'], rarity: 'epic', ilvl: 42 },
  },
};
