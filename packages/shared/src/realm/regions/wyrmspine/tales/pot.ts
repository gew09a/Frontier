import { ask, by, collect, defend, explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Drakewatch: who has which part of her, how much there is left, and a coal that has never been out. Levels 45 to 47. */
export const POT: Readonly<Record<string, TaleDraft>> = {
  whose: {
    level: 45, name: 'Whose Are You', giver: 'gerda', ender: 'marjory', weight: 0.4,
    text: 'Whose are you? Speak up. No, not your name, I\'ve no use for your name, whose are you? I\'m Short Rib. He\'s Short Rib. That one\'s Gristle, he married in. Nobody\'s? What, nobody\'s at all?\n\nWell, I can\'t put that, there isn\'t a box for it. You go up to Drakewatch, to Marjory Kell, she\'s got the book, she\'ll find you something. There was a man last year who turned out to be an Elbow.\n\nNext! Whose are you?',
    wait: 'Up the road, till it goes over her backbone. You\'ll feel it. Everybody thinks it\'s a step.',
    done: 'Nobody\'s. Let me see your hands. No. Let me see your teeth.\n\nI\'m sorry, my dear, there it is, you\'re Nobody\'s. It\'s nothing to be ashamed of. It only means that on the day she was shared out there wasn\'t anybody there to put a hand up for you. Everyone in this town has got a bit of her. That chair\'s Third Rib. That roof\'s Third Rib. You\'re standing on Hip, as a matter of fact, and they\'re very particular, so wipe your feet.',
    goals: [see('Speak with Marjory Kell')],
  },
  pot: {
    level: 45, name: 'The Everlasting Pot', giver: 'winnie',
    text: 'Sit down, you look like a wet Tuesday. That pot\'s been on since the day they found her. Seventy-one years. It\'s never been off the boil, and nobody\'s ever seen the bottom. My gran put in the first bone, and it\'s had one in every morning since, and you don\'t get soup like that by starting over.\n\nOnly the seams have all got padlocks on now, and I\'ve forty for supper and two inches in the pot. Seven good long bones, from the Last of Her, down the road. Ours have a ladle scratched on. I\'m not a fussy woman.',
    wait: 'If there\'s a beetle in it, all the better, but you never heard me say so.',
    done: 'That\'s the stuff. In you go, my darlings.\n\nNow you. Bowl. No, that\'s a saucer, a proper bowl. You eat that up, all of it. Everybody does who stops here, the coach driver, the tax man, everybody. There.\n\nGoes right down to your feet, doesn\'t it? That\'s her. You\'ll not feel the cold so much, now. Some people say that they dream. It\'s nothing to worry about, it\'s only ever flying.',
    goals: [use('soup_bone', 7, 'Good long bones', 'small_of_back')], pay: { goods: { pot_soup: 4, potion: 3 } }, weight: 0.9,
  },
  seams: {
    level: 45, name: 'What There Is Left', giver: 'marjory', after: ['whose'],
    text: 'This book says who has what. It doesn\'t say how much. And for three years now I\'ve had people coming in by the back door, very respectable people, Kidneys, asking if they could perhaps have next winter\'s a little early.\n\nWould you go down to the seams? You\'re Nobody\'s, so nobody will think that you\'re taking sides. There\'s a rod. Put it in as far as it goes, and read me the mark. Six of them. There\'ll be men about with sacks and lanterns, and they\'re thieves, and one of them\'s my nephew. Don\'t hit the tall one too hard.',
    wait: 'The rod, not your arm. A man put his arm in once. He said it didn\'t hurt, he said that it was just very interested.',
    done: 'Four foot. Three foot. And there\'s one here with a foot and a half, that\'s the Shoulders, and they\'ve got a wedding on.\n\nTwo winters, then. If we\'re careful. Nobody has ever said that out loud in this room. I\'d better sit here for a bit and get used to it.\n\nWhat\'s this that you\'ve put at the side? "Rod moved." You mean that you moved the rod.',
    goals: [use('marrow_seam', 6, 'Seams measured', 'small_of_back'), kill(['marrow_man', 'marrow_slinger'], 6, 'Marrow men seen off', 'small_of_back')], pay: { gear: ['legs', 'back'] },
  },
  corporal: {
    level: 46, name: 'Helps Himself', giver: 'marjory', after: ['seams'], hard: true, weight: 1.6,
    text: 'He was the watchman. Corporal Marrow. Thirty years he sat out there every night with a lamp and a stool, and saw to it that nobody took more than their share. And I went to look him up, and do you know, he hasn\'t got a share. He wasn\'t there when she was divided. He was on duty.\n\nNow he\'s got a gang, and they dig all night, and he\'s cleaned out four families. I\'d have given him something. There\'s half a Toe that nobody\'s ever claimed.\n\nHe charges in a straight line, and he\'s good with a net. Stop him. And see what he\'s done with it all, because it hasn\'t been sold.',
    wait: 'He\'ll say, "Who goes there?" He can\'t help it.',
    done: 'In barrels? The whole lot? Salted? "Shoulder, two. Kidney, one and a half." He\'s put our names on.\n\nHe was laying it by for us. He\'d sat there with his ear on her for thirty years, he knew that it wouldn\'t last, and he knew that there\'s not a soul in this town who\'d go short to save it. So he did it for us, and let us call him a thief.\n\nWell, I can\'t put that down as theft. What do I put it down as? I\'ve only got the two columns.',
    goals: [kill('corporal_marrow', 1, 'Corporal Marrow stopped', 'small_of_back')], pay: { gear: ['weapon', 'shoulders', 'waist'], rarity: 'rare' },
  },
  soap: {
    level: 45, name: 'Soap, Lamps, and a Bishop', giver: 'mungo',
    text: 'Soap! Lamp oil! It\'s all her, it\'s all good, and that one smells of violets. Not real violets, what do you want for tuppence?\n\nI\'m nearly out, though, and I\'ll tell you for why. When a vat goes off you tip it in the river. We\'ve always tipped it in the river. It goes down as far as the Marrow Run, and it sets. And this spring it got up. There\'s dozens of them, walking about, great white wobbling things. One\'s got buttons.\n\nIt\'s perfectly good tallow. It\'s just got ideas. Six tubs, please, and pick the hairs out if you\'d be so kind.',
    wait: 'Hold your breath and hit it in the middle. It\'s all middle.',
    done: 'Lovely, that\'ll strain. What\'s this? That\'s a button. That\'s a mitre. Who\'s lost a bishop?\n\nNo, no, it\'ll be one of the Bishop\'s old ones. He used to send them down to be rendered, he couldn\'t bear waste.\n\nI\'ll do you a bar for nothing. What would you like it to smell of? I can do violets, and I can do no violets.',
    goals: [collect('tallow', 6, 'Tubs of good tallow', 'marrow_run', 0.55)], pay: { gear: ['hands', 'ring'] },
  },
  alderman: {
    level: 46, name: 'Any Other Business', giver: 'mungo', after: ['soap'], hard: true, weight: 1.6,
    text: 'I wasn\'t going to mention it. There\'s a big one. It\'s got the chain on.\n\nAlderman Suet. Forty years on the council, never missed a vote. He was showing some visitors round the vats, and he leaned out to make a point. Well, you can\'t strain an alderman. So we tipped it, and we had a very nice service.\n\nAnd now he\'s down there at the bend, holding meetings. I\'ve heard him. "Any other business." And they all wobble. He was against everything when he was alive, and now he\'s carried a motion to come home. If that got up here it\'d go through on the nod.',
    wait: 'If he asks you to second it, say no.',
    done: 'The chain. Well, I\'m blessed. It\'s come up beautiful, you\'d never get it that clean with a brush.\n\nHe\'d passed eleven motions? What, scratched on the rock? Go on, what were they? "That the river be warmer." Ha! "That the minutes be read." "That somebody visit."\n\nOh, now. I wish that you hadn\'t told me that one. I\'d have been quite all right with the other ten.',
    goals: [kill('tallow_alderman', 1, 'The Alderman adjourned', 'marrow_run')], pay: { gear: ['neck', 'chest', 'offhand'], rarity: 'rare' },
  },
  coal: {
    level: 46, name: 'Never Been Out', giver: 'peg',
    text: 'You can look at it, but you can\'t touch. That\'s the Coal. My great-gran\'s dad got it out of her with the long tongs, on the first day, because he thought, that\'s a waste. It\'s never been out. Not once.\n\nI do the lighting. I get up at three, and I go round with the pan, and I light everybody\'s off it, forty stoves and the chapel. My arm aches. But you know what\'s funny? It never gets any smaller.\n\nIt only likes the one sort of wood, that\'s dragonthorn, that\'s off the Red Terraces. Would you get me eight? I\'m not allowed. There\'s a person up there.',
    wait: 'The black ones, that are red when you cut them. Say please to him. I don\'t know if it works.',
    done: 'You give it that end first. There! See how it sort of looks up?\n\nI talk to it. Dad says that\'s all right so long as it doesn\'t answer.\n\nYou can hold the pan if you want. No, out, out in front of you, and you\'ve got to walk as if you were late, but you mustn\'t run. First it\'s Mrs Shin, she gets cross. Then it\'s the chapel. And then it\'s all of them up the one side and all of them back down the other, and by the time you\'ve finished it\'s got light.',
    goals: [use('dragonthorn', 8, 'Dragonthorn cut', 'red_terraces')], pay: { gear: ['trinket', 'wrists'] },
  },
  worth_stealing: {
    level: 46, name: 'Something Worth Stealing', giver: 'winnie', after: ['pot'], weight: 0.8,
    text: 'Mind your feet, that\'s Nothing Yet. He got in at the scullery window eight weeks ago, he was the size of a cat. They don\'t have a name, you know, not until they\'ve stolen something. And he won\'t. He\'s too well brought up.\n\nI\'ve left out spoons. I left out a ham. He brought it back to me, he thought I\'d dropped it.\n\nIt wants to be something that he really wants, I think. Would you take him round a bit, and ask people what they\'ve got? It isn\'t right, a child that size and no name. You can\'t shout "Nothing" up the stairs.',
    wait: 'He\'ll carry your bag. Let him, it makes him happy. Then check your bag, he\'ll have tidied it.',
    done: 'Behind his back? In front of the Coal? Oh, the lamb.\n\nThen it isn\'t that he can\'t think of a thing. He\'s thought of it. And he knows very well that he mustn\'t.\n\nCome here, you. No, I haven\'t dropped it, it\'s a bun, it\'s for you. Eat it. Don\'t fold the. Oh, for heaven\'s sake, he\'s wrapping it up for later.',
    goals: [
      ask('mungo', 'Ask Mungo what he has got', 'Steal? From me? I\'d be honoured. There\'s the big lamp, there\'s the cash box, look, it\'s open. What\'s he doing? He\'s straightening my shelf. He\'s turned all the labels to the front. Can he come on Thursdays?'),
      ask('harbottle', 'Ask Harbottle Shin', 'He can have the anvil, if he can lift it. No, lad. No, I only meant. Well, I\'m blowed. He\'s polished it.'),
      ask('peg', 'Ask Peg Oster', 'He came all the way round with me this morning. He carried the pan. And he kept on looking in it, and then he\'d look at me, and then he put his claws behind his back, like that. He was holding on to them.'),
    ], pay: { gear: ['feet', 'head'] },
  },
  room: {
    level: 47, name: 'There Is Room', giver: 'osgood', after: ['seams'],
    text: 'We lay our own people in her, you know. In the chest, between the fourth rib and the fifth. It\'s dry, and there\'s always a bit of a draught, so nobody\'s ever stuffy.\n\nI\'ve Tom Shin on the trestles out there, the smith\'s brother, and I can\'t get through the words. It\'s the bats. I\'ve started three times. He\'s been very patient, but he was a butcher, he\'d have liked to be finished by dinner.\n\nWould you ring the little bell, and see to whatever comes? It\'s only the nine words. But I do like to leave a pause.',
    wait: 'Ring it gently. He\'d a head like a drum on him, all his life.',
    done: '"Here is one more of yours. There is room." And then I leave the pause.\n\nDid you notice it? Thirty years I\'ve stood there and said that there was room, and I\'ve stopped, and it\'s been so quiet that you could hear the wax.\n\nSomething went thump. Just the once. I thought, that\'s Tom, he\'s come off the trestles. It wasn\'t Tom. I put my hand on the rib, and it was as warm as a bread oven.\n\nI don\'t think that I\'ll bring it up on Sunday.',
    goals: [defend('bier', [['rib_bats', 'rib_bats'], ['bone_beetle', 'bone_beetle', 'bone_beetle', 'bone_beetle'], ['rib_bats', 'rib_bats', 'rib_bats']], 47, 'The service got through', 'the_ribs')], pay: { gear: ['shoulders', 'ring'] }, weight: 1.2,
  },
  palm: {
    level: 47, name: 'A Large Family', giver: 'jud', hard: true, weight: 1.6,
    text: 'There\'s a hand across the Cinderlands road. You\'ll have come under the thumb. Folk have always left a penny in it, for luck.\n\nAnd now the pennies are going, and so are the carts. There\'s a giantess moved in. Mother Knuckle, she\'s got rings on, they\'re cartwheels, and she reckons that it\'s her hand. She tells everybody\'s fortune, whether they want it or not, and then she charges a horse for it. She told mine. She said, "You will lose something." And then she took my wheel off.\n\nWhen she claps, get out from under. She can\'t see over her own front.',
    wait: 'Don\'t hold your hand out to her. Whatever she says. Put it in your pocket.',
    done: 'That\'s my wheel. That\'s my actual wheel, it\'s got the wobble!\n\nAnd she\'d been doing what? Reading it? The big one? What, sat there in the palm of it with a lantern, every night, all by herself?\n\nWell, go on, what\'s it say? She\'d chalked it up?\n\n"A long life. A large family."\n\nGet away. That\'s what they tell everybody.',
    goals: [kill('mother_knuckle', 1, 'Mother Knuckle moved on', 'open_hand')], pay: { gear: ['legs', 'weapon', 'trinket'], rarity: 'rare' },
  },
  high_road: {
    level: 47, name: 'Where the Hills Stop Breathing', giver: 'wilmer', weight: 0.5,
    text: 'You\'re a walker. I can tell, you\'ve got the socks. There\'s a road goes off down from the town to the west, and then up, and up again, till you\'re on top of Stormcrown with your hair stood on end. I don\'t drive it. The horses don\'t mind the lightning, but they can\'t abide being asked in.\n\nWhat I\'ve always wanted to know is, where does she stop? You get used to it, under the wheels, it sort of gives. And there must be a place where it\'s only a hill.\n\nWould you walk out that way till it feels like nothing, and stand there a bit, and tell me where it was?',
    wait: 'You\'ll know it. You\'ll feel as if somebody had taken a hand off your back.',
    done: 'By the bend? So that\'s all her, up to there? I\'ve been letting them graze on that.\n\nIt\'s queer, isn\'t it, when it stops. I felt it once when I was a lad, I\'d gone over to see about a mule. I stood there on ordinary ground, and I thought, well, this isn\'t very friendly.\n\nIf you do go on up there, take a hat you don\'t like.',
    goals: [explore('small_of_back', 'Where it is only a hill', { at: by('drakewatch', 'w', 205, { within: 90, want: 'road' }), r: 34 })], pay: { goods: { swift: 3, tooth_loaf: 3 } },
  },
  // ── One for each trade ──
  bit_lesson: {
    level: 47, name: 'It Isn\'t Strength', giver: 'ludlow', classId: 'warrior', weight: 1.2,
    text: 'I\'ll show you what I was shown. That\'s a bit. It goes in a drake\'s mouth. Everybody who comes to me wants to know how hard you\'ve got to push.\n\nYou don\'t push. Go down to the Molt, there\'s drakes there that have just come out of their skins, they\'re sore, and they\'re in a filthy temper. Wear one down, and then you walk up to it, with your hand open, slow, from the side that it can see you on. And you put the bit in, and you wait till it\'s stopped shaking. And then you take it out again and you go home. Two of them.',
    wait: 'If you feel brave you\'re doing it wrong. You\'re meant to feel sorry.',
    done: 'Did you talk to it? What did you say? No, go on, everybody says something.\n\nI said the days of the week. I\'d got one hand gone and my helmet was on fire, and I stood there with that great thing breathing on me, and I said, Monday, Tuesday. And by Friday it had put its head down.\n\nYou\'ll hold a line better now than any of them. That\'s all it is, a line. It\'s a lot of people who\'ve each got something going on, and they\'re waiting for somebody to say Wednesday.',
    goals: [useOn('Iron Bit', 'Open hand, slowly', 'weak', 'ridge_drake', 2, 'Drakes bitted, and let go', 'the_molt')], pay: { gear: ['weapon', 'chest'], ilvl: 49 },
  },
  ear_lesson: {
    level: 47, name: 'What She Dreams', giver: 'thessaly', classId: 'mage', weight: 1.2,
    text: 'Do you know what a spell is? It\'s something that you want, said so clearly that the world gets embarrassed and does it. Now. She\'s been dead for seventy-one years, and I can feel her wanting something. It comes up through the floor. I\'ve got a paper half written, it\'s called "A Residual", and that\'s as far as I ever get.\n\nPut your ear to her in three places. The Last of Her, the Marrow Run, and in among the Ribs. Don\'t listen for words, listen for the shape. And then come straight back and don\'t talk to anybody, it goes off like milk.',
    wait: 'Not hungry? Then you haven\'t been yet. You come back starving.',
    done: 'Shh. Don\'t tell me. Draw it.\n\nThe same, all three times. It\'s round, more or less. It\'s flat underneath. There\'s lines across the top, and that\'s steam.\n\nThat\'s not a residual. That\'s not a rune, either, I\'ve got a book of runes. I thought it\'d be a crown, or a mountain, or somebody\'s heart. Four thousand years old, the greatest thing that ever drew breath, and lying there wanting, so hard that it comes up through my floor.\n\nIt can\'t be that. It\'s got a crust.',
    goals: [explore('small_of_back', 'An ear to the Last of Her', { r: 24 }), explore('marrow_run', 'An ear to the Marrow Run', { r: 24 }), explore('the_ribs', 'An ear to the Ribs', { r: 24 })], pay: { gear: ['weapon', 'trinket'], ilvl: 49 },
  },
  skin_lesson: {
    level: 47, name: 'Whose Was It', giver: 'rowena', classId: 'ranger', weight: 1.2,
    text: 'Tracks. Anybody can do tracks, a track\'s just somebody telling you where they aren\'t. I want you to do coats.\n\nDragons go down to the Molt to change. They\'re shy about it, so mind your manners. And they leave the old one lying. Pace out five for me. How long, how wide in the shoulder, what colour\'s the lining, and what\'s it been leaning on? You can tell how somebody sleeps from the inside of their skin, and if you know how they sleep you\'ll know where to be standing at four in the morning.',
    wait: 'Inside, not outside. The outside\'s only what they want you to think.',
    done: 'Green lining, all scratched at the front. That\'s Weathercock, he sleeps on whatever he pinched last. The red one\'s Rattle. See how it\'s stretched? She sleeps in a ring. There\'s never anything in the ring.\n\nThat\'s two of the ridge lot, never mind them. And what did you say, brass? And no creases? None?\n\nThen he doesn\'t sleep. That\'s Farthing. He\'s meant to be off on the coast somewhere, that\'s what he told everybody. That\'s this month\'s skin.',
    goals: [use('old_skin', 5, 'Old skins paced out', 'the_molt')], pay: { gear: ['weapon', 'back'], ilvl: 49 },
  },
};
