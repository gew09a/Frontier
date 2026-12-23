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
    text: 'Rows A to F, all sold, every noon since the autumn. You\'d think that I\'d be pleased.\n\nThey\'re soldiers. They\'ve a camp north of here, and they stand in it back to back, the whole night long, in a ring. Nobody cares to be the one with nothing behind him. And then they come in here, and they sit down, and it goes grey, and they cry. Forty of them. With their helmets on.\n\nMy regulars can\'t get a bench. And they pay with a paper! "Received, one hour." I\'ve two hundred of those. I\'ve had to put Nell\'s mother on a bucket.',
    wait: 'Somebody up there always coughs first, and then they all do. You\'ll hear it from the road.',
    done: 'Row C\'s free. They\'re all free! I\'ve put the ropes back.\n\nThere\'s one of them who still comes. He\'s got a plain coat on now, and he pays. It\'s only buttons, but he pays. He sits at the end of F, and when it\'s over he says thank you. Not to me. He says it to the noon.\n\nI\'d never have thought of that. We\'ve been selling it for thirty years.',
    goals: [hold('back_to_back', 'The camp Back to Back cleared')], pay: { gear: ['back', 'feet', 'trinket'] },
  },
  my_hands: {
    level: 37, name: 'I Can See My Hands', giver: 'isbel', after: ['to_candlecross'], minLevel: 35, weight: 1.2,
    text: 'Ketch, Sixty. I can see my hands.\n\nI don\'t like it! I\'ve fished off this jetty for thirty years, and I\'ve never once seen what I was doing. Now there\'s a great light on the rise, and all the moths in the wood go to it, and they burn, and they come down on the water like snow. The perch have gone mad. I\'ve had ninety since supper. They come up with their mouths open and they look at me.\n\nAnd I can see the boat. Nobody ever told me that it was that colour.\n\nIt\'s soldiers. It\'ll be so as to see who\'s out. Well, I\'m out. I\'d sooner it was between me and the fish.',
    wait: 'Northwest, up the rise. Breathe through a cloth. It\'s mostly wings.',
    done: 'There. That\'s better. Where are you? Say something. Good.\n\nThey\'ve stopped. It\'s one at a time now, and they bite as though they\'d thought about it.\n\nI\'ve painted the boat. I did it in the dark, so I couldn\'t tell you what it looks like. It\'s a great weight off me.',
    goals: [hold('moth_beacon', 'The Moth Beacon put out')], pay: { gear: ['hands', 'head', 'waist'] },
  },
  not_wet: {
    level: 39, name: 'It\'s Not Wet', giver: 'sibbie', after: ['his_face'], minLevel: 36, weight: 1.2,
    text: 'There\'s something coming in at the window. I said to Wat, "What\'s that?" He went and put his hand in it. He said, "It\'s not wet."\n\nIt\'s a light! They\'ve built it on the hill, so that they can see who\'s about. Well, it\'s on my stew. It\'s on the wall. There\'s a mark on that wall, I\'ve leaned on it every night for forty years and nobody\'s told me.\n\nAnd I could have turned round and had a look at him. He was just there. I went and stood in the pantry until he\'d gone up.\n\nThe girl next door sat in it the whole evening. Her mother says that she\'s gone quiet. You know what that is, where you come from.',
    wait: 'I\'ve hung a blanket up. It comes in round the edges. It\'s like a visitor who won\'t sit down.',
    done: 'Is it gone? Give me your hand. No, you\'re right, that\'s only air.\n\nShe\'s better, the girl. She fell over the cat, and she swore at it, and her mother cried.\n\nHe asked me if I\'d looked at him, when it was on. I said no. He said, "I looked at you." And I thought, well, there\'s forty years gone. And he said, "You\'re just where I thought you\'d be."',
    goals: [hold('only_light', 'The Only Light put out')], pay: { gear: ['neck', 'chest', 'ring'] },
  },
  heads: {
    level: 39, name: 'Forty-One Heads', giver: 'grizel', after: ['second_bend'], minLevel: 36, weight: 1.3,
    text: 'Somebody came in here on Tuesday and counted heads. He\'d soldier\'s boots on, and a nice clean voice. He went round the tables, and he put his hand on everybody, one, two, three.\n\nHe got forty-one. There were nineteen in! It\'s dark, and nobody thought to sit still. He did Rob three times. Rob kept moving, he says that he felt lucky.\n\nSo now I\'ve a letter, in knots, very badly tied. We\'ve forty-one heads, so we\'re to send twenty to that camp on the north side, for the winter. That\'s everybody! That\'s everybody and a mule!\n\nI went and said that there\'d been a mistake. They said it had been counted twice.',
    wait: 'They\'ll count you as well. Duck.',
    done: 'Rob\'s unbearable. He says that he\'s the only man who\'s ever been called up three times and never gone.\n\nI\'ve kept the letter. Maudie\'s had a proper feel of it. She says that it doesn\'t say forty-one at all. Whoever tied it put a bowline where he meant a hitch. It says, "Left here, forty, mind your head."\n\nI\'ve hung it up over the bar. It\'s the only sense they ever wrote.',
    goals: [hold('counted_twice', 'The camp Counted Twice cleared')], pay: { gear: ['legs', 'shoulders', 'offhand'] },
  },
  the_long_rope: {
    level: 39, name: 'If It Says Well, It\'s Mine', giver: 'maudie', after: ['mend_ropes'], minLevel: 36, weight: 1.3,
    text: 'You made those splices nicely. So I\'m sorry to say that they\'ve gone.\n\nThere\'s a camp to the northwest, and it\'s called No Lamps. They\'ve found out what a lamp fetches, so they haven\'t got any. They\'ve had to learn to go about in the dark. It\'s taken them a month and eleven broken legs.\n\nThen somebody had an idea, and came and took my ropes! The long one to the well, and two of the mule ones. They\'ve cut them up for tents. And Old Hew was halfway to the well. He\'s still standing there, at the last knot, with his hand out. He says that he\'s quite all right. He\'ll wait till it comes back.',
    wait: 'Feel the tent ropes before you cut one. If it says "well", it\'s mine.',
    done: 'That\'s the well, that\'s the well, that\'s "mind your head". And that\'s one of theirs. It doesn\'t say anything. It\'s just a rope! How do they stand it?\n\nIt\'s all up again. I\'ve put in a new knot for Hew, where he stood. It says "wait here". It was meant for a joke. But people do. They stop, and they stand about for a bit, and they come home in a better temper.',
    goals: [hold('no_lamps', 'The camp No Lamps cleared')], pay: { gear: ['wrists', 'hands', 'back'] },
  },
  here: {
    level: 39, name: 'How Many Answer?', giver: 'hobday', after: ['facing_south'], minLevel: 36, weight: 1.4,
    text: 'Hobday Fell, Two Hundred and Four! Here\'s a sum. There\'s a camp to the northwest called Roll Call. It has sixty men. The sergeant reads out sixty names, night and morning. How many answer?\n\nSeventy-four!\n\nI was so pleased. I did it again. Seventy-nine! And then I saw that I was short, here in the Row. They\'ve gone over there. Somebody stands up every night and calls out names. They aren\'t their names. But nobody\'s called them anything in such a long time. So they say, "Here."\n\nHe\'s written them down. He\'s given them pikes.',
    wait: 'They can\'t hold the pikes. They keep looking at their hands. Leave those ones be, if you can tell.',
    done: 'They\'re back! I\'ve done it from the left, and I\'ve done it from the right, and it comes out. They\'re standing just where they stood.\n\nI\'ve got the sergeant\'s register, it was in the mud. So I thought that I\'d try something. I stood in front of them, as I used to with the infants, and I opened it, and I said, "Good morning, everybody."\n\nI don\'t say that they answered. I say that there was a sort of shuffle.',
    goals: [hold('roll_call', 'Roll Call dismissed')], pay: { gear: ['chest', 'legs', 'trinket'] },
  },
  the_lawn: {
    level: 39, name: 'The Lawn Has Been Removed', giver: 'dorrance', after: ['at_home'], minLevel: 37, weight: 1.1,
    text: 'One regrets to say that the lawn has been removed.\n\nIt was a very old lawn. One rolled it on Wednesdays, in case the guests should care to look at it on the Thursday. None ever did. They have cut it into bricks, just to the northwest there, and they dry it, and they burn it under a pot. One went across with the umbrella and asked by whose leave. One was offered a brick.\n\nThere was a croquet set. They are using the hoops for socks.\n\nI gave notice. I know that I did. It is no concern of mine. I have been standing here since four o\'clock, and I cannot seem to stop minding.',
    wait: 'There are nine hoops and a peg. The peg is blue. One was always told that it was blue.',
    done: 'Nine. And the peg. How very good.\n\nIt will be sixty years before there is a lawn. I have put the hoops in where they were, in the mud. One could play. There is no ball, and there is nobody. I had a turn, with the umbrella.\n\nI believe that I went round in eleven. The family never did it under twenty.',
    goals: [hold('cold_turf_cuttings', 'The Cold Turf Cuttings stopped')], pay: { gear: ['feet', 'waist', 'ring'] },
  },
  gave_my_word: {
    level: 40, name: 'I Gave My Word', giver: 'sorley', after: ['not_burnt'], minLevel: 37, weight: 1.4,
    text: 'There\'s been no resin in this wood for eighty years. We took it all. The Company did, and I say "we", because I\'ve eaten off it.\n\nNow there\'s a yard to the northwest where it\'s dripping again. They\'ve gone in deeper. They\'ve put the irons right to the heart, and what comes is black, and it gives a dirty sort of light with no edge to it. They don\'t mind. It\'s only for barrels.\n\nThey\'d just begun to get better, you know, the trees. I\'d go round of an evening and put my hand on one, and it would be a little warm. I\'d told them that it was over. I gave them my word.',
    wait: 'Pull the irons out slowly. And put your hand on the place, if you\'ve one free.',
    done: 'I\'ve been round with a bucket of clay and the soup ladle. I said that I\'d been wrong, and that I was sorry. It\'s a silly thing to say to a tree. It\'s a good deal easier than saying it to people, and I need the practice.\n\nThere was one that I couldn\'t reach the top of. I had to say, "I\'ll come back for you on Thursday." I\'ve never had an appointment before.',
    goals: [hold('black_sap_yard', 'Black Sap Yard shut')], pay: { gear: ['hands', 'offhand', 'neck'] },
  },
  through_the_chinks: {
    level: 39, name: 'Don\'t Say Yours', giver: 'tilda', after: ['chinks'], minLevel: 37, weight: 1.7, hard: true,
    text: 'Tilda, Number One. No. Don\'t say yours. Not out loud.\n\nListen to that. Forty people in the Snug and nobody\'s saying a word! I\'ve counted heads, and I\'ve counted hats.\n\nThere\'s a fort to the east where two hundred men do nothing but whisper. And at night they come along the shutters, and put their mouths to the chinks, and it\'s, "Annis, Fifty-Two. Come outside, Annis." They know everybody! Of course they do. We shout it at each other all day long. We\'ve given them the whole town, with the numbers on.\n\nFour have gone out to them. If somebody says your name nicely, you do.',
    wait: 'They\'ll have yours by now. When they say it, say something rude.',
    done: 'Hark at that! You can\'t hear yourself think! Tilda, Number One! Go on, say yours, say it twice!\n\nThey\'re home, the four of them. They\'d been given a blanket and a form. One says that he\'d have stayed. It was the first time in years that anybody had asked for him.\n\nWell, that told us. So we do a round now, at second candle. Everybody goes out on the step and says good night to next door. By name. With the number.',
    goals: [hold('whisper_fort', 'Whisper Fort taken')], pay: { gear: ['weapon', 'head', 'shoulders'], rarity: 'rare' },
  },
  forty_lamps: {
    level: 40, name: 'Cracked, but Steady', giver: 'hesper', after: ['whose'], minLevel: 37, weight: 1.8, hard: true,
    text: 'I was asked for forty lamps. That was in the autumn. It\'s a fort, it\'s dark, and they\'d like the loan of forty. I\'m the Provost. I picked them out myself. I thought, not the good ones. The ones that smoke. I signed for it.\n\nAnd now I\'ve read what\'s on the bottom of mine, and I\'ve been sitting here with the list. "Smokes." "Gutters." "Cracked, but steady." I wrote that. Next to forty people.\n\nIt\'s called Fort Tinder, southwest of here. They\'ve put them along the wall, and they\'re letting them burn. Fetch them back. I\'ll be at the gate. I shan\'t be indoors until they are.',
    wait: 'Forty. Don\'t run with them. Hold them level.',
    done: 'Thirty-eight, thirty-nine, forty. All lit.\n\nThey\'ve been trimmed. Who did that? There\'s a bit of paper on this one. "Likes to be out of the wind." There\'s one on every one of them.\n\nSome boy with a pike. He can\'t have known, nobody had told him. Nobody had told me! He\'d only looked.\n\nI\'m going to carry them round myself. I\'m going to knock at every door, and I\'m going to say who it is.',
    goals: [hold('fort_tinder', 'Fort Tinder taken')], pay: { gear: ['weapon', 'chest', 'legs'], rarity: 'rare' },
  },
  reads_already: {
    level: 41, name: 'He\'d Read It Already', giver: 'wilkin', after: ['deacon', 'through_the_chinks', 'forty_lamps'], minLevel: 38, weight: 2.4, hard: true, group: 3,
    text: 'He used to do the readings. Before the lantern goes on, somebody reads to you, and that was him. There wasn\'t a light in the room, and I said, "How do you do it?" He said that he\'d read it already.\n\nThey call him the Wickless. He\'s gone over. We all used to say, "It isn\'t ours." And then one day he said, "So it\'s theirs." Somebody\'d asked him nicely. He\'s got the Blind Keep now, southeast of here, and a white hand on his gown, and he\'s reading for them. All the names in the town. The Elderwood\'s next.\n\nWhoever he reads out belongs to them. He does it ever so well! Take some people who can\'t sit still.',
    wait: 'Put your fingers in your ears, and hum. Don\'t mind how it sounds. Nobody\'s going to ask you to do it twice.',
    done: 'It\'s quiet. Isn\'t it? Or have I got a leaf in?\n\nI went in, afterwards. I walked into a table, and that\'s where the book was. Everybody\'s in it. So I\'ve been reading it. I\'m ever so slow, I do a page a day.\n\nI\'m not reading it out. I\'m only saying hello. "Hello, Walter. Hello, Hob." I put myself in at the end, there was a bit of room. And I put Susan.',
    goals: [hold('blind_keep', 'The Blind Keep taken')], pay: { gear: ['weapon', 'shoulders', 'neck'], rarity: 'epic', ilvl: 42 },
  },
};
