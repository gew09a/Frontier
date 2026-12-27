import { across, aura, coins, foes, gear, goods, hurt, lore, luck, may, reveal, text } from '../write.ts';

/** Jadewater: it rains, and everything belongs to whoever is minding it. The Host has sent eleven inspectors to have that stopped. */
export const JADEWATER_FINDS = lore({
  region: 'jadewater',
  boons: ['swiftness', 'barkskin', 'blessed_long', 'rested'],
  sets: [
    {
      id: 'jadewater_shop', name: 'While You Were Out', kind: 'page',
      blurb: 'Somebody in Verdance was asked to mind a shop for ten minutes. These were on the counter, for the owner, held down with a stone. The rain got them, one after the other.',
      parts: [
        'Dear Mr. Pell, a lady came for string. I said that you would be back in ten minutes. She has taken the string and left a fish. I have put the fish in the drawer for string.',
        'Dear Mr. Pell, it is Thursday. I have sold a hat. I did not know what they cost, so I asked him what he would like to pay for it, and he cried a little, and told me about his wife. I hope that is all right.',
        'Dear Mr. Pell, the ground floor has gone under. I have moved you up a floor. There was a tenant there, and he says that he does not mind, and could he have some string.',
        'Dear Mr. Pell, I have had to order more hats. I signed for you. I have been getting rather good at your signature. I think that it leans more to the left since you have been away.',
        'Dear Mr. Pell, a man came today and asked for the owner, and I said, "Speaking." It was out before I knew. I have gone hot and cold about it all afternoon. He only wanted string.',
        'Dear Mr. Pell, somebody has been standing across the street, in the rain, for an hour, with a bag, looking at the sign. I know who it is. He has seen the hats. He has just taken off his own, and put it on again, and gone away. He was smiling. I have left the lamp on, all the same.',
      ],
      whole: 'There is no shop in Verdance called Pell\'s. There is one called Ten Minutes. They have very good hats, and one can pay in fish.',
      gives: [coins(1.5), gear('rare', 'head')],
    },
    {
      id: 'jadewater_rainstones', name: 'Rain, Lent', kind: 'stone',
      blurb: 'Two countries had one rain between them. These stones say who had it, and for how long, and where somebody forgot to bring it back.',
      parts: [
        '"FROM THE DRY SIDE, ONE SEASON OF RAIN, ON LOAN. In good condition. To be watered daily. (That is a joke.)"',
        '"RECEIVED WITH THANKS. It is very wet. We had not known that it would be so wet."',
        '"THEY HAVE NOT COME FOR IT. It is getting into the beans. We have written."',
        '"NO ANSWER. We have grown rather fond of it. The children have a name for every kind. There are forty kinds."',
        '"IF THEY COME: say that we have taken good care of it. Say that it is not here. Say that it was like this when we found it."',
      ],
      whole: 'It is raining on all five of them. You stand there with your hat in your hand and it runs down your neck. Kind number seventeen, by the feel of it.',
      gives: [coins(1.2), gear('rare', 'back')],
    },
  ],
  yields: {
    herb: [{ id: 'sleepleaf', name: 'Sleepleaf', desc: 'Eleven people have found out what it does. They are doing well, thank you, and have not woken up.', worth: 100 }, { id: 'rainorchid', name: 'Rain Orchid', desc: 'It holds exactly one cup. Somebody drinks it at night.', worth: 108 }],
    ore: [{ id: 'jade', name: 'River Jade', desc: 'Green, cool, and a little bit warm on the side that was looking at you.', worth: 126 }, { id: 'bellbronze', name: 'Bell Bronze', desc: 'If one drops it, somebody two valleys away looks up.', worth: 114 }],
    fishing: [{ id: 'lungfish', name: 'Walking Fish', desc: 'It was on its way somewhere. It had a very determined look.', worth: 50, eat: 0.75 }, { id: 'lanternfish', name: 'Lampfish', desc: 'One can read by it. One feels bad about eating it, but not very.', worth: 54, eat: 0.8 }],
    bees: { id: 'fighoney', name: 'Fig Honey', desc: 'It does not set. Nothing does, here.', worth: 78, eat: 0.8 },
    fruit: [{ id: 'mango', name: 'Wild Mango', desc: 'There is no way of eating one with dignity. That is why people here go off by themselves.', worth: 40, eat: 0.7 }, { id: 'breadnut', name: 'Breadnuts', desc: 'It is not bread and it is not a nut. It means well.', worth: 36, eat: 0.65 }],
  },
  beasts: {
    second_uncle: { name: 'Second Uncle', title: 'He Has Views', kind: 'brute', level: 29, body: 'giant_ape', scale: 1.35, tint: ['#c96f35', 0.4], abilities: ['e_hurl_rock', 'e_ground_slam', 'e_rally'], trophy: { name: 'Second Uncle\'s Umbrella', desc: 'One large leaf, neatly trimmed. He had been keeping it folded.' } },
    the_hem: { name: 'The Hem', title: 'It Goes All the Way Round', kind: 'swift', level: 31, body: 'serpent_giant', scale: 1.6, tint: ['#2f9a7a', 0.4], abilities: ['e_venom_spray', 'e_sweep_round', 'e_lunge'], school: 'nature', trophy: { name: 'A Yard of the Hem', desc: 'Green, with gold, and not one seam. Somebody will want it for a wedding.' } },
  },
  texts: {
    heart: [
      text('The Thursday Concert', {
        place: 'gardens', thing: 'f_page',
        text: 'There is a small bandstand among the melons, and chairs in rows before it, and all of it stands in two feet of water after a wet night. The band went home for a dry pair of socks. That was eleven years ago. The music is still on the stand, with a stone on it.\n\nIt is Thursday. There is a frog on every chair. They are looking to the front. One in the first row has been keeping a place free for somebody, with a leaf.',
        choices: [
          may('Play something', 'There is a triangle. You do what you can. Nobody stirs until it is over. Then there is a pause, and then, from the back, one after another, they all say the same thing, and it is the kindest noise that you have ever heard.', [aura('blessed_long'), coins(0.4)]),
          may('Sit down on the free chair', 'It was not free. There was a leaf on it.', [foes(['jadewater:barker', 'jadewater:barker'], [coins(1.1), gear('uncommon')], 'He has got his place, and he has got his leaf. He takes something out from under the chair that has been lying there since the interval, and pushes it across to you.')], { note: 'It is being kept for somebody' }),
          may('Turn over the page', 'They have been on page four for eleven years. You take off the stone, and turn over, and put it back. There is a stir. Somebody has been wanting to know how it goes on.', [coins(0.6), aura('rested')]),
        ],
        after: 'Page seven. They have begun to hum.',
      }),
      text('The Tenth Step', {
        place: 'landing', thing: 'f_notice',
        text: 'There are nine steps down to the boats, and a heap of luggage by every one of them. "WAIT HERE," says a board. "THE BOAT IS EXPECTED." There are nine labels tied to nine handles. The ink has run, but the knots are good.\n\nYou count them again on your way down. One, two, three. There are ten. The tenth is broad, and green, and a bit rounder than the others, and somebody has put down a hatbox on it.',
        choices: [
          may('Take the hatbox off it', 'You do it as one takes a cup from somebody who has gone to sleep in his chair. It opens an eye. It shuts it again. In the evening the hat is standing on the topmost step, dry, and next to it lies a fish.', [aura('blessed_long'), goods('trout', 2)]),
          may('Go down to the tenth', 'One should always count.', [foes(['jadewater:mirejaw'], [coins(1.1), gear('uncommon')], 'You get your boot back, and then somebody else\'s boot, and a very good umbrella, and a carpet bag. It had been a step for a long time.')], { note: 'It was nine a moment ago' }),
          may('Carry the luggage up again', 'To the shelter, in nine heaps, in the same order. If the boat does come, they are going to need a minute longer. They will be glad to have something to complain about.', [coins(0.6), aura('barkskin')]),
        ],
        after: 'There are nine. The hat has gone.',
      }),
      text('Not to Touch', {
        place: 'stilt_roots', thing: 'f_basin',
        text: 'The trees stand in a ring here, on tiptoe, with their roots drawn up, as one stands when a mouse has gone under the skirting board. In the middle there is a small round pool, quite black.\n\nPeople have done the same. There is a rail with shoes on it. They took them off to wade across, and then they thought better of it, and climbed up somewhere, and sent for them. In the pool something turns over, slowly, and lies on its back.',
        choices: [
          may('Scratch its stomach', 'You use a long stick. There is a silence. Then the water begins to purr, right out to the edge, and all round you, one after another, very carefully, the trees put down their feet.', [aura('blessed_long'), aura('barkskin')]),
          may('Put your foot in', 'You only want to know how deep it is. So does it.', [foes(['jadewater:leech', 'jadewater:leech', 'jadewater:leech'], [coins(1.1), gear('uncommon')], 'You are standing on a root, on tiptoe, with your skirts up, so to speak. From here one sees what people have dropped in their hurry.')], { note: 'The trees would not' }),
          may('Take the shoes to where they belong', 'You find eleven of the owners. The twelfth pair is very small, and very old. You put it back on the rail, with the toes to the wood, so that one can step into them from the tree.', [coins(0.6), reveal(3, 1200)]),
        ],
        after: 'All of the trees are standing properly today, but for one. It is new here.',
      }),
      text('Everybody\'s Luggage', {
        place: 'punctual_shore', thing: 'crates',
        text: 'She was to take everybody home, all sixty of them, in one go. They sent the luggage on ahead to meet her. Then she went down out there, within sight of the beach, on time.\n\nIt has all been put in rows, by name, and the names have been painted again since. "C. HATCH. NOT WANTED ON VOYAGE." "T. VOSS, WITH CARE." Low Palms has never said a word about it to anybody. But somebody comes and turns the boxes, so that they do not get damp on the one side.',
        choices: [
          may('Turn a row of them yourself', 'You do the ten in front. When you have finished you see that there are footmarks beside yours, bare ones, a good many, of all sizes. They must come here at night, all of them, and each of them thinks that nobody knows.', [aura('blessed_long'), coins(0.4)]),
          may('Look into one of them', 'You have got as far as the string.', [foes(['jadewater:salvor', 'jadewater:salvor_gun'], [coins(1.1), gear('uncommon')], 'It was a summer coat, a pair of gloves, and a present for somebody, with the ribbon still on. You tie it up again as it was. What the two of them had on them you do not tie up again.')], { note: 'Salvage is a trade here' }),
          may('Ring the bell', 'Once. It is quite a small sound, for all that sea. In Low Palms somebody stops in the middle of a word. In Verdance somebody looks up, and says, "What was that?" and nobody tells her.', [reveal(4, 1300), aura('rested')]),
        ],
        after: 'They have all been turned. There is one more, with your name on it, quite small. "WANTED ON VOYAGE."',
      }),
      text('The Place Card', {
        place: 'courts', thing: 'f_page',
        text: 'It is laid for the summer, for the whole family, with the good glasses. On a still day after rain one can see it from the edge, under the water, and on a dry one, like this, one can walk in and look at it. Everything is in its place. There is sand in the salt cellars.\n\nThe cards have been written by hand. "Aunt." "Aunt." "Uncle, who does not hear on the left." At the end there is one more plate, a little apart, and a card with nothing on it.',
        choices: [
          may('Sit down there', 'You keep your elbows in. The light goes to and fro on the ceiling, which is not there any more. At some time somebody on your left passes you something, and you say thank you, and pass it on. You could not have said what it was. It was very good.', [aura('blessed_long'), aura('rested')]),
          may('Use the wrong fork', 'You are told so.', [foes(['jadewater:stayer', 'jadewater:stayer_novice'], [coins(1.1), gear('uncommon')], 'They have sat down again, and wiped their mouths, and begun to talk about somebody who is not there. Your place has been cleared. There was something under the plate, as there is for a guest.')], { note: 'You feel that you are being watched' }),
          may('Write a name on the card', 'You think for a moment. Then you write the name of somebody who would have liked it here, and never got anywhere. You turn the glass the right way up.', [reveal(3, 1200), coins(0.4)]),
        ],
        after: 'There are crumbs by the last plate.',
      }),
      text('And a Rest', {
        place: 'knuckles', thing: 'f_basin',
        text: 'There is a drum in the palm of the hand. It has a waist, and a skin that has been mended with another skin. The rock all round it has been polished by people sitting on it, and they were not people.\n\nThe old one is here. He looks at you, and then he beats it: two, and two. And then he holds up his hand, flat, and waits, and it is quite still, right out over the trees. He looks at you again. He would like to know whether you heard that.',
        choices: [
          may('Nod', 'He shuts his eyes for a moment. Then he moves over. You sit there until it is dark. Two, and two, and the hand. By the end you are listening only for that, and it seems to you that it is what the rest of it is for.', [aura('blessed_long'), aura('barkskin')]),
          may('Beat it yourself', 'You do the two and two very nicely. You forget the hand. There is a groan from the whole of the rock.', [foes(['jadewater:knuckle_ape', 'jadewater:ape_thrower'], [coins(1.1), gear('uncommon')], 'He takes your wrist, and holds it up in the air, and waits, and then lets go of it. There, says his face. That was not so hard. They have brought you a melon.')], { note: 'They are all listening' }),
          may('Mend the skin', 'There is a tear at the edge, no longer than a finger. You have gut, and a needle. He holds the light for you, although there is no light. When he tries it, it is a shade lower, and he looks as one does who has found an old coat.', [coins(0.6), aura('rested')]),
        ],
        after: 'Two, and two. You hold up your hand before you have thought about it.',
      }),
      text('The Comfortable Chair', {
        place: 'drowsing_wood', thing: 'f_notice',
        text: '"PLEASE DO NOT SIT DOWN," says the first board. "REALLY," says the second. "I ONLY WANTED TO SEE WHETHER" says the third, and that is all.\n\nThere are armchairs. They are made of moss, or moss has been made of them. They are all just the right height. There is one with a small table beside it, for one\'s book, and the light falls from the left. On the arm there is a hat, and under the hat, if one looks closely, somebody is smiling.',
        choices: [
          may('Wake him up', 'It takes an hour, and all the names that you know. It was the right one in the end. He looks about, and asks how long, and you tell him, and he says "Oh, dear, the eggs." He walks as far as the road with you, holding on to your sleeve.', [aura('blessed_long'), coins(0.6)]),
          may('Sit down, only for a moment', 'It is even more comfortable than you had thought. There is somebody who tucks you in.', [foes(['jadewater:strangler', 'jadewater:fever_moth'], [coins(1.1), gear('uncommon')], 'You have moss up to your chin. You stand up, which is the hardest thing that you have done for years. Behind you the chair is still warm, and in the seat is everything that has ever slipped out of people\'s pockets.')], { note: 'You have been standing all day' }),
          may('Put a thistle on every seat', 'You need gloves, and a good hour. It is not a friendly thing to do, and it looks rather nice. You write a fourth board. "SEE?"', [aura('barkskin'), reveal(3, 1000)]),
        ],
        after: 'The chair is free. There is a card on the seat. "Gone home. Mind the thistle."',
      }),
      text('The Fleet', {
        place: 'gutters', thing: 'candle_boats',
        text: 'They built nine of them, as wide as streets, for more rain than anybody had ever seen. It was not enough. One can walk in them now, between the showers. On the walls are marks, with dates, and the last of the marks is over your head.\n\nAt the end of each lies a fleet. It has been folded out of paper, hundreds and hundreds, all sizes. The lizardfolk children let them go at the top, on every feast day. On each there is a word. It is always the same. "BACK?"',
        choices: [
          may('Write "SOON", and carry one up again', 'It is a long way up. You put it in at the top, where it begins. It turns round once, and then it goes, very upright. You run along beside it for a bit, and then you stand there with your hands on your knees, laughing, and quite wet.', [aura('blessed_long'), aura('swiftness')]),
          may('Clear them out', 'They are holding back rather more than one would think.', [foes(['jadewater:loose_water', 'jadewater:loose_water'], [coins(1.1), gear('uncommon')], 'It has gone by. Somewhere below there is a splash, and an apology. It has left you what had been stuck behind the paper for two hundred years.')], { note: 'Something is leaning on them' }),
          may('Unfold one', 'It is a page out of an account book. "Received, one rain, in good order, to be called for." It has been signed for on the one side. On the other there is only a line. You fold it up again exactly as it was.', [reveal(4, 1300), coins(0.3)]),
        ],
        after: 'There is a new one, right in front. It is made of quite another sort of paper. "SOON," it says.',
      }),
      text('The Mat', {
        place: 'stair_mouth', thing: 'f_carved',
        text: 'It is a hole in the ground, quite round, with steps in it, and it goes down into the dark for longer than you can hear a pebble. Somebody has swept it. There is not one leaf. There is a rack with six brooms, by age, and a mat, and a rail for shoes.\n\nThe mat has been beaten this morning. There is a word woven into it. You take it for "WELCOME", until you see that you are standing on the wrong side of it. It is for people who come up.',
        choices: [
          may('Wipe your boots', 'First the left and then the right, and you do the heels as well. There is a sound from below, a good way down, like a very large person who has been holding her breath, and is not doing so any more.', [aura('blessed_long'), coins(0.4)]),
          may('Drop another pebble', 'You count. At eleven somebody down there says "Tut."', [foes(['jadewater:hooded', 'jadewater:spitter'], [coins(1.1), gear('uncommon')], 'They have brought back the pebble. They have brought back all the pebbles, in a bowl, and with them a few other things that people had wanted to hear fall.')], { note: 'Somebody has just swept there' }),
          may('Sweep the last step again', 'It did not need it. But you take the oldest of the brooms, which has hardly any straw left. It knows the way by itself, round the corner, and under the edge. When you hang it up it is still swinging a little.', [aura('rested'), aura('barkskin')]),
        ],
        after: 'There are slippers on the rail, in your size.',
      }),
      text('The Jug', {
        place: 'terraces', thing: 'f_basin',
        text: 'They used to do the lamps up here, all thirty of them, step above step, on the feast of oil. One could see it from the sea. Then there was a year with no oil in it, and then another, and by now one says only that they are resting.\n\nOn the stone at the top stands a jug. You tip it. There is something in it still, as much as would go into a thimble. A thumb mark in the dust on the handle shows that somebody comes up here every year, and tips it, and puts it back.',
        choices: [
          may('Light one', 'The one at the top, next to the jug. It takes a while, and then it stands there, very straight. You go down in the dark. When you turn round at the bottom you see it, and then, far off, on another hill, there is one too. You had not known that there was a hill.', [aura('blessed_long'), reveal(4, 1400)]),
          may('Fill the jug', 'You have some oil on you. It is not good oil. You had hardly put in the stopper when somebody came who had been smelling it for quite some time.', [foes(['jadewater:lamp_beetle', 'jadewater:lamp_beetle', 'jadewater:lamp_beetle'], [coins(1.1), gear('uncommon')], 'There is half of it left. That is fifteen lamps. You leave the jug where it stood, with the thumb mark to the front.')], { note: 'It has a very strong smell' }),
          may('Trim the thirty wicks', 'You go along with a knife, step by step. It is no use to anybody. But if there should be oil one year, they will be the best-kept lamps in the country, and all of them will catch at the first go.', [aura('rested'), coins(0.4)]),
        ],
        after: 'There is a second thumb mark on the handle. It is yours.',
      }),
      text('River, Miscellaneous', {
        place: 'sluices', thing: 'f_notice',
        text: 'They have taken a river to pieces here. It comes in at the top, and goes through the troughs, and through the sieves, and then it lies there in heaps, and each of the heaps has its label. "RIVER, COARSE." "RIVER, FINE." "RIVER, FROGS." Only the jade goes into the tent.\n\nThe last heap is quite small, and nobody has known what to do with it. "RIVER, MISCELLANEOUS." You bend down. It is a kind of glitter, and a smell of evenings, and a sound, very low, like somebody going past.',
        choices: [
          may('Put it back in', 'You take it in both hands, and open them over the water. It does not splash. Below the last of the sieves, where up to now it was only something wet going downhill, there is a river. You see a man with a shovel stop, and look at it.', [aura('blessed_long'), coins(0.5)]),
          may('Kick over the labels', 'There is a form for that, it turns out, and you have not filled it in.', [foes(['jadewater:season_man', 'jadewater:season_shot'], [coins(1.1), gear('uncommon')], 'He is sitting in RIVER, FINE, and letting it run through his fingers. "Do you know," he says, "I have never actually touched it." You leave him there.')], { note: 'The foreman is particular' }),
          may('Swap two of the labels', 'It is not much. "RIVER, FROGS" is now in the tent, and has been weighed, and entered. In the evening you can hear them right down in Verdance, out of the strongroom, one after the other.', [coins(0.6), aura('swiftness')]),
        ],
        after: 'The last heap has gone. On the label somebody has written: "RETURNED TO SENDER."',
      }),
      text('The Marble', {
        place: 'leaning_house', thing: 'f_dice',
        text: 'It has seven storeys, and it has been leaning since before anybody\'s grandmother. There is a board with the odds. The spring is favourite. Benches have been put up on the side where one is going to see it best, and not on the other.\n\nOutside the kitchen door stands the table, and on the table a marble. It rolls. It comes to the edge, and thinks, and goes back again. Somebody has cut a small groove for it, all the way round, over the years, just by letting it.',
        choices: [
          may('Turn the table round', 'You take one end of it. The marble stops. It has never done that. It lies there in the middle, and you can see the sky in it, and the house, quite straight. Then you turn it back, since that is how they know what the house is doing.', [aura('blessed_long'), coins(0.4)]),
          may('Lean on the wall, on the other side', 'You had only wanted to give it a hand. There are people who have money on this.', [foes(['jadewater:stayer', 'jadewater:plank_spider'], [coins(1.1), gear('uncommon')], 'There was a creak, and everybody was quiet, and then it had not fallen after all. They are paying out on that. It is a side bet. Apparently you have won it.')], { note: 'You are on the wrong side of it' }),
          may('Put your money on "Never"', 'It is right at the bottom, in small letters, and the chalk has never been touched. The bookmaker looks at you for a long time. Then he takes your coin, and turns, and says to the house: "Did you hear that?"', [gear('rare', 'ring')], { costs: { coins: 0.5 } }),
        ],
        after: 'It is still rolling. "Never" has come in to evens.',
      }),
      text('Dropped', {
        place: 'falls', thing: 'f_basin',
        text: 'The rain comes in over the hills here, and this is the first place where she can put anything down. So she does. It lies in the pool in the mornings, whatever one can lose in the rain: hats, umbrellas, a kite, a letter with only the "yours" left on it, the second half of a good many conversations.\n\nSomebody fishes it out, and hangs it up to dry, in rows. There is a book. "ONE GLOVE. ONE SIGH. HALF OF A SONG (HUMMED)."',
        choices: [
          may('Look for something of your own', 'It takes a while. It is on the third rail, between two umbrellas, and it is smaller than you remember. You had been quite sure that somebody had taken it. You put it in your pocket, and walk up and down a little, with your hand on it.', [aura('blessed_long'), reveal(3, 1000)]),
          may('Finish the song', 'You know the other half. You had always thought that it was the first.', [foes(['jadewater:loose_water', 'jadewater:spitter'], [coins(1.1), gear('uncommon')], 'They had only come to listen, and did not know how one does that. The pool is quite still. She has put down something else, very gently, right at your feet.')], { note: 'Something in the pool is listening too' }),
          may('Hand in something you have found', 'One button, brass. It is entered. You are given a receipt, and a cup of something hot, and a seat under the roof, and you listen to it come down.', [aura('rested'), coins(0.5)]),
        ],
        after: '"ONE BUTTON," says the book. "CALLED FOR."',
      }),
      text('The Mould', {
        place: 'loud_house', thing: 'f_carved',
        text: 'This is where they cast the tenth. The mould has been left standing, so that one can come and be pleased about it. Beside it, under a cloth, are the nine small ones that they made first, to see how it is done. They are all a little wrong, and somebody has thrown away none of them.\n\nThere is a line on the inside of the mould, where it came out on the bell, back to front. You hold up your knife, and read it in the blade. "MINE," it says. It had to be cast twice. The first time it came out as "OURS".',
        choices: [
          may('Scratch it as it was at first', 'It is only sand. You do it with the point of your knife, back to front, and it takes you three goes to get the R right. If they ever make another, there is going to be some surprise.', [aura('blessed_long'), coins(0.4)]),
          may('Ring one of the small ones', 'It is a dear little sound, like a spoon in a glass. Everybody in the house has stopped talking.', [foes(['jadewater:bell_spear', 'jadewater:bell_singer'], [coins(1.1), gear('uncommon')], 'You put it back under the cloth. It goes on for a bit, all by itself, in there, and the eight others join in. The singer is lying on his back, and beating time with one finger.')], { note: 'It is the wrong sort of bell' }),
          may('Sit down on the stool', 'One sees it very well from here. It is worn on both sides. So he does not sit here to be pleased. He sits here as one sits by somebody\'s bed, a little forward, with his elbows on his knees.', [reveal(3, 1200), aura('rested')]),
        ],
        after: 'Somebody has smoothed out the sand. He has left the O.',
      }),
      text('Ninth Floor', {
        place: 'temple_yard', thing: 'f_bell',
        text: 'What one takes for the ground is the roof. There are chimneys. There is a line with washing on it. The boats have been made fast to the gables. The other eight floors are underneath, waiting for the water to go down.\n\nThere is a row of bell pulls by the last step, one under the other, each with a small brass plate. "NINTH: Bells." "EIGHTH: Lamps." "SEVENTH: Nets." They go right down to the ground. "FIRST: The Rain. Please ring twice."',
        choices: [
          may('Ring twice', 'You hear it go down, floor by floor, for a long time. Nothing. Then you hear steps, just as slowly, coming up. They stop behind the door. "He is not here yet," says somebody, very politely. "Would you care to wait?"', [aura('blessed_long'), reveal(4, 1400)]),
          may('Ring at all of them, and run', 'You have not done that for twenty years. You have not got any faster.', [foes(['jadewater:bell_spear', 'jadewater:bell_spear'], [coins(1.1), gear('uncommon')], 'They have got you by the collar, and then it turns out that they had been going to do it themselves for years. One of them shows you where one hides.')], { note: 'You are too old for that' }),
          may('Take in the washing', 'It is going to rain. It is always going to rain. You fold it, and lay it on the step, with a stone on it. It is nine shirts, and one of them is so small that it must have been hanging there for two hundred years.', [coins(0.6), aura('rested')]),
        ],
        after: 'There is a card under the lowest pull. "BACK SHORTLY."',
      }),
      text('One Boot on Either Side', {
        place: 'last_wet_stone', thing: 'f_basin',
        text: 'It rains up to here. There is a stone, and it is dark on the one half and light on the other, and the line is as sharp as if somebody had folded it. On the left there are ferns. On the right there are thorns, and a row of empty jars.\n\nSomebody has put up two small tables, one on each side, so that they just touch. There is an umbrella over the left one. There is a plate on each, and a cup. The left cup has run over. In the right one lies a dead fly.',
        choices: [
          may('Push the full one across', 'Only by a hand. It stands there in the sun, and does not know what to do with itself. Then the whole line bends a little, as when somebody leans forward to hear better, and one drop falls on the wrong side. It makes a sound like a word.', [aura('blessed_long'), coins(0.5)]),
          may('Stand with one boot on either side', 'One has to have done it. The left one has begun to fill up. It is not only rain that keeps to the line.', [foes(['jadewater:loose_water', 'jadewater:hooded'], [coins(1.1), gear('uncommon')], 'You empty out your left boot, on the right side. It is gone before it has touched the ground. A jar has rolled up against your foot. It is not empty, it is full of silver, and there is a note: "For the water. When there is some."')], { note: 'Your left side is getting wet' }),
          may('Fill the jars', 'All eleven. You hold them out into the rain, one after another, at arm\'s length, and stand them back on the dry side in their row. Then you go away. It is better if there is nobody to thank.', [aura('barkskin'), aura('swiftness')]),
        ],
        after: 'The two cups are standing side by side, in the middle. Both of them are half full.',
      }),
    ],
    wagon: [
      text('Wagon of Umbrellas', { says: 'The Host has sent nine hundred umbrellas, black, for the use of inspectors. Every one has been opened, by the wind, and has got away. They are in the trees, from here to the river, like bats. What did not get away is the cash box.' }),
      text('Inspector\'s Wagon', { says: 'He was sent to find out who owns what. There is a very long form. On the first page he has got as far as "Wagon", and under "Owner" there are nine names, in nine different inks, and all of them say that they are only minding it.' }),
    ],
    courier: [text('Courier, Softened', { says: 'It says "Keep Dry" on his satchel. He has done what he could: he has put it on his head, and then his hat over it, and then his coat. Inside, it is quite dry. It is an order to report on the weather.', gives: [coins(0.5), reveal(3, 1200)] })],
    wreck: [text('Half a Ferry', { says: 'She used to go across. The river moved, and now there is nothing on the one side to go to, and there is no water on the other. The fare box is full. People went on paying, for some time, just to sit in her.', gives: [coins(0.7)] })],
    hollow: [text('A Drain With Steps', { says: 'The people who built it thought of everything, including where one would put down one\'s things while one was seeing to the drain. There is a shelf. On the shelf are somebody\'s things.', gives: [coins(0.35), gear('uncommon')] })],
    bones: [text('Somebody\'s Great-Grandmother', { says: 'A serpent as long as a street, or what is left when two hundred years of rain have been through her. Orchids grow in her in the right order, large to small. You take a scale. It comes off as if it had been waiting for you to ask.', gives: [coins(0.5)] })],
    view: [
      text('Above the Leaves', { says: 'There is a top to it. One had stopped believing that. The jungle steams away to the sea in every kind of green, and eleven black umbrellas are going round over it, slowly, in the warm air.' }),
      text('The Dry Spot', { says: 'By some accident of the rock there is one place, the size of a chair, where it does not rain. People come a long way to sit in it. One is asked not to stay for more than ten minutes, and to leave it dry.' }),
    ],
    shrine: [
      text('The Lent Lamp', { says: 'There is a label tied to it: "Belongs to the Temple. Being looked after." The label has been written anew by eleven different people. You fill it up, and tie a better knot.' }),
      text('The Ape\'s Chapel', { says: 'Somebody with large hands has arranged the stones, and put a mango in front. It is a different mango every day. Whoever it is for has not been seen to complain.' }),
    ],
    spring: [text('The Dry Water', { says: 'It comes out of the rock, and people here say that it is the only water in all the country that did not fall on anybody first. It tastes of nothing at all. You had forgotten what that is like.' })],
    notice: [text('Declaration of Ownership', {
      text: '"BY ORDER. Everything has an owner. Persons in possession of things that belong to somebody else are to hand them in." Under it, in a heap, is all that has been handed in so far: nine orders like this one.',
      choices: [
        may('Hand this one in as well', 'You put it with the others. Somebody has been putting a coin with each, for storage. You are only minding it, but you take over the storage.', [coins(0.45)]),
        may('Mind the post for ten minutes', 'It turns out that that is all it takes. Two men come and ask you, very respectfully, whether you would let them put up another one. You are the owner. You say no.', [foes(['@man', '@man'], [coins(0.55)], 'You are still the owner. It is not much of a post, but one gets attached.')]),
      ],
    })],
    hermit: [
      text('She Is Holding a Rope', {
        text: '"Would you hold this for a moment?" she says, and then she looks at the rope, and at you, and does not give it to you after all. "No," she says. "Somebody said that to me." The rope goes up into the leaves. "I have never dared to look what is on the other end."',
        who: { name: 'Fifth of Ropes', title: 'Only for a Moment', look: 'folk_farmwife' },
        choices: [may('Hold it, while she eats', 'She has not had both hands free for nine years. She eats two bowls and does her hair. Then she takes it back, quite firmly. "It is mine, you know," she says, surprised. She pays you for the time.', [coins(0.6)], { costs: { goods: { stew: 1 } }, note: 'A stew' }), may('Follow the rope, and look', 'You climb up for a good while. On the other end there is a man, holding a rope. "Is she still there?" he says. When you come down you tell her that it is tied to something solid.', [gear('uncommon'), aura('rested')])],
      }),
      text('The Sleeper\'s Brother', {
        text: 'He is sitting next to somebody who is asleep in the moss, with a bell in his hand. "If I nod off, I am to ring it," he says. "I have been thinking about that. There is something the matter with it." He yawns, and you yawn.',
        who: { name: 'Amos Wake', title: 'Wide Awake', look: 'folk_trapper' },
        choices: [may('Take a watch', 'He is asleep before he has finished thanking you. You ring the bell at sunset, and he sits up, and is a new man. "I dreamt where everything was," he says.', [reveal(6, 1400)]), may('Leave him your strongest draught', '"She will be so pleased," he says, "when she can tell me to go to bed." He gives you what they had with them. "We were going to a wedding," he says.', [gear('uncommon')], { costs: { goods: { potion: 2 } }, note: 'Two draughts' })],
      }),
    ],
    deserter: [text('Inspector, Eleventh', {
      text: '"I am the eleventh," he says. "I was sent to find out what had become of the ten." There is a hammock, and nine more behind it. "They are all quite well. We have worked out that if one does not report, they send somebody with fresh coffee."',
      who: { name: 'Inspector Lumm', title: 'Eleventh of Eleven', look: 'folk_corporal' },
      choices: [may('Buy something out of the baggage', '"Ten sets of everything," he says, "and one shirt between us."', [gear('uncommon')], { costs: { coins: 0.7 } }), may('A bag of coffee', '"There is always another inspector," he says.', [aura('swiftness')], { costs: { copper: 120 }, again: 25, open: true }), may('Read the reports', 'There are ten of them, and they have not been sent. They are by a long way the best thing that has been written about this country.', [reveal(6, 1500)])],
    })],
    quarrel: [text('Who Is Minding the Goat', {
      text: 'He was asked to mind the goat. He asked her to mind it for a moment. She asked a boy, and the boy has gone home. That was in spring. "She is not mine," says the one. "She is certainly not mine," says the other. The goat has had two kids since then. Nobody has mentioned the kids.',
      who: { name: 'Third of Baskets', title: 'It Is Not Her Goat', look: 'folk_farmwife' },
      choices: [
        may('Then it is his goat', '"Oh no," he says. But his hand is on her neck, and it has been there for some time. He pays you, and says that he will only keep her until somebody comes.', [coins(0.45)]),
        may('Then it is her goat', '"I would have to have a fence," she says at once, and looks at the ground, and you can see that she has had the fence worked out since the summer.', [coins(0.45)]),
        may('Take the goat', 'You put your hand out. They are both in front of her before you have finished. It is quiet for a bit. "A kid each," he says. "And her on alternate days," she says.', [coins(0.4), reveal(3, 1000)]),
      ],
      after: 'There is a fence with two gates in it.',
    })],
    riddle: [text('The Face in the Fig', {
      text: 'The tree has eaten the temple, and has left the face for last. It opens its mouth, and rain runs out, and after the rain:\n\n"I am given to you and everybody else uses me more than you do. You cannot leave me at home. You will be known by me when you are gone. What am I?"',
      choices: [
        may('Your name', '"And may I have it?" says the face. You tell it. It says it over, twice, to be sure, and gives you something in return, for safe keeping.', [coins(0.75), gear('uncommon')]),
        may('Your umbrella', '"One can leave that anywhere," says the face. "One always does."', [coins(0.15)]),
        may('Your debts', '"Not here," says the face. "Here one is only minding them."', [coins(0.15)]),
      ],
      after: 'It says your name again as you go by. It has got it right.',
    })],
    snare: [text('Pit With Spikes', {
      text: 'Somebody has dug it for tigers. There are no tigers here. There is an inspector in it, between the spikes, standing very upright, with his umbrella up.',
      choices: [
        may('Pull him out by the umbrella', '"I shall have to put this in my report," he says. Then he looks round at it all, the leaves, the light, the rain, you. "No," he says. "I shan\'t." He leaves you the umbrella money.', [coins(0.5)]),
        may('Ask who owns the pit', 'He looks down at the form. He looks up at you. It dawns on him. "I do," he says slowly. "I am in possession of it." You have never seen anybody so pleased. He tells you where the others are.', [coins(0.35), reveal(3, 1000)]),
      ],
    })],
    grave: [
      text('Diver\'s Stone', { text: '"SHE WENT DOWN FOR THE NINTH." There are nine pearls set into it, badly. Nobody has touched them, and there is an ape sitting next to it with a stick to see to that.', kin: { who: 'jadewater:lew', word: 'Did the ape let you read it? Then you are all right. He bit me.\n\nShe always said, one more. I was in the boat with the rope. She gave it two pulls, and that means, I have got something. Not three. Three is, pull me up. So I waited. I have gone over that a good deal.\n\nThere were nine in her hand. Here. She would have had a word for you, for coming all this way in the wet.' } }),
      text('The Late Tenant', { text: '"GROUND FLOOR." That is all it says, and there is a foot of water over it. One reads it by leaning over the side of the bank.', kin: { who: 'jadewater:jossel', word: 'You have been to see old Birch! He would not move up. I raise houses, that is all I do, I said to him, Birch, let me give you a floor. He said, I have paid for this one.\n\nI put the stone there myself. I thought, he would not want to be on higher ground than he had paid for. Every year I go and move it up a bit, and I tell him it is subsidence. Take this, it was in his attic. He never knew he had one.' } }),
    ],
    idol: [text('The Lost Property', {
      text: 'It is a serpent, coiled, in green stone. In the middle of the coils is a dry place, and that is where people here put whatever they have found. It is full. Nobody has ever come to ask for any of it.',
      choices: [
        may('Put in something you have found', 'You have found a good deal lately. The coils are warm. Afterwards the rain falls next to you.', [aura('barkskin')], { costs: { coins: 0.2 }, again: 60 }),
        may('Ask for something back', 'You say that it was yours. You describe it. You even have a story to go with it.', [luck([1, 'Nothing objects. It fits. You very nearly believe it yourself.', gear('uncommon')], [1, 'The coils have closed a little. You leave your story there, and some of your sleeve.', hurt(0.35), coins(0.3)])], { note: 'It is listening' }),
      ],
    })],
    beast: [text('Second Uncle', { foe: 'jadewater:f_second_uncle', says: 'From the trees all round comes a long, low hoot, and it does not sound sad. It sounds like people who have had to listen to him at dinner. He had a cupboard, or anyway a hole. Everything in it was somebody else\'s.', gives: [gear('rare'), coins(0.5)] }), text('The Hem', { foe: 'jadewater:f_the_hem', says: 'You follow it for a long time to find out where it stops. Where it stops there is a hollow, and in the hollow is what was too shiny to be swallowed.', gives: [gear('rare'), coins(0.55)] })],
    captive: [text('A Lamplighter in a Cage', { who: { name: 'Lamplighter', title: 'In a Cage', look: 'folk_monk' }, says: '"They asked me whose lamps they were," she says. "I said, I only light them." It has got dark while she was in there, and she is out and off up the steps before you have got the door open properly. She throws you her purse over her shoulder, so as to have both hands free.', gives: [coins(0.7), reveal(2, 1000)] })],
  },
});
