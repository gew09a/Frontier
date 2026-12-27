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
      text('Twelve', {
        place: 'noon_slope', thing: 'f_notice',
        text: 'It is a sundial, as high as a house, and there is one hour on it. Nobody saw the need for the others.\n\nUnder the twelve hangs a card. "Today: grey, from about noon. Lasts as long as it lasts. No refunds. Kindly do not cheer, it is not that sort of thing." Somebody has cheered, once. It has been entered, with his name.',
        choices: [
          may('Wait for it', 'You sit in the second row. Nothing happens for a long time, and then it is not quite dark, and you can see that the woman beside you has brown eyes. She has seen it too, about yours. "There," she says, and it is over.', [aura('blessed_long'), coins(0.3)]),
          may('Scratch in a one', 'It is only a small stroke, to the right of the twelve. From behind the dial comes a sound like a great many wings making up their minds.', [foes(['gloamwood:soot_moth', 'gloamwood:soot_moth'], [coins(1), gear('uncommon')], 'By evening somebody has written beside your stroke: "We don\'t like to be greedy." It has not been rubbed out.')], { note: 'Somebody ought to' }),
          may('Read the entry', '"Cheered: Wilf Attlow, aged 6. Reason given: he was glad." He would be eighty now. A dozen other hands have written under it, small, one after the other, over the years. "So was I."', [aura('rested'), reveal(3, 900)]),
        ],
        after: 'There is a thin stroke to the right of the twelve. Somebody has hung a bench cushion under it, to keep the rain off.',
      }),
      text('Forty', {
        place: 'the_round', thing: 'f_strongbox',
        text: 'Post forty is the highest on the road. They say Lastlight could see it.\n\nThe lamp on it has been opened from the inside, like an egg. The glass lies all round in the grass, and every piece has been licked clean. There is a box at the foot for the oil money, and the lid does not quite shut, because there is a hand in it. It is only a glove. You look twice.',
        choices: [
          may('Put the oil money in', 'You drop a coin through the slot. It does not sound like a coin landing on other coins. It sounds like a coin being caught. "Ta," says the box. The road is a good deal shorter that day.', [reveal(4, 1000), aura('rested')]),
          may('Take the glove out', 'There was somebody on the other end of it after all.', [foes(['gloamwood:snuffer', 'gloamwood:snuffer'], [coins(1.1), gear('uncommon')], 'They had been collecting for years, the two of them, and had never spent any. It all smells of lamps.')], { note: 'It is a good glove' }),
          may('Climb up and look in', 'It is warm in there still, and quite round, and lined with wick. Whatever it was has left by the south side, and it was in no hurry. From up here you can see thirty nine posts. You count them again, going down, and there are forty.', [reveal(3, 1200), coins(0.4)]),
        ],
        after: 'The box is shut. There are two gloves on the lid, folded.',
      }),
      text('Two Hundred and Eleven', {
        place: 'high_numbers', thing: 'f_notice',
        text: 'Every shutter is nailed, and the nails are on the outside. It is a tall house, and it leans, as one does who is listening at a wall.\n\nNext to it, where the street stops, there is a doorstep. Only that. It has been scrubbed this morning, and there is a milk jug on it with a card. "Two, please. No. 212."',
        choices: [
          may('Fill the jug', 'You have some milk, or something that has been milk. When you look back from the corner the step is bare, and there is a light under it, as there is under a door.', [aura('blessed_long'), coins(0.5)]),
          may('Knock on the step', 'Low down, with one knuckle, as they do here. Three times comes back. So you did not begin it.', [foes(['gloamwood:knocker', 'gloamwood:thin_traveller'], [coins(1.1), gear('uncommon')], 'When it is quiet there is something left on the step: a key, with a 2 and a 1 and a 2 on it, and no house in the world.')], { note: 'It would only be polite' }),
          may('Draw out one nail', 'One, on the ground floor, by the hinge. You hold it in your hand. It has gone in from the outside, and somebody has hammered it flat again from the inside, to be sure. You put it back where it was.', [gear('uncommon', 'wrists')]),
        ],
        after: 'There are two jugs on the step now, both washed.',
      }),
      text('What Comes Up', {
        place: 'ashgarden', thing: 'f_carved',
        text: 'It is a stove, that is all. They fed it for eleven winters: doors, prams, a piano. It is all written on the iron with a nail, by weight.\n\nThe last line is scratched very small. "Self, 9 st 4. No, better not. There is the garden to do."\n\nIn front of it everything is raked, and in the beds stand cabbages, quite grey. If you touch one it stays on your finger.',
        choices: [
          may('Rake a bed', 'It takes an hour. A man you had taken for a scarecrow says, "Against the wind, not with it." Then he says, "That\'s better." It is the longest talk he has had since the piano.', [aura('rested'), coins(0.5)]),
          may('Eat a cabbage', 'It tastes of everything. There is a front door in it, and a Sunday, and somebody practising scales. You sit down for a while. You had not known that you missed any of that.', [heal, aura('barkskin'), hurt(0.1)], { note: 'It is a sort of cabbage' }),
          may('Open the stove', 'It has been out for eighty years. That is what they think.', [foes(['gloamwood:snuffed_wick', 'gloamwood:snuffed_wick', 'gloamwood:undertaker'], [coins(1), gear('uncommon')], 'At the very back, behind the grate, is a piano key, white, not even singed. He takes it from you with both hands.')]),
        ],
        after: 'One of the beds has been raked against the wind. Something in it has come up green, and he has put a jar over it.',
      }),
      text('The First Three', {
        place: 'mourners_row', thing: 'f_carved',
        text: 'They have stood here longest. They have been rained on for so long that they have begun to go over into stone, from the feet up, and by now it has got to the eyes.\n\nSomebody walks along the front of them with chalk. On the first it says "Any day now," on the second "Any day now," and on the third, in the same hand, "Any day."',
        choices: [
          may('Look where they are looking', 'You put your chin on the shoulder of the middle one. South, over the trees, very small, is a window with a lamp in it. You have to breathe out before you can see it. They have not breathed out in ninety years.', [reveal(4, 1400), aura('blessed_long')]),
          may('Finish the third one', 'You add the "now." It is not much. A long way along the line somebody sighs, and it goes from one to the next until it gets to the end, and comes back.', [coins(0.6), aura('rested')]),
          may('Push in at the front', 'They do not mind, it says on the map. That was the ones behind.', [foes(['gloamwood:thin_traveller', 'gloamwood:thin_traveller'], [coins(1.1), gear('uncommon')], 'You go to the back of the line. It seems only right. On the way you find what the last ones have put down, because it got heavy.')], { note: 'You are in a hurry' }),
        ],
        after: 'On the third it says "Any day now." It has been gone over twice.',
      }),
      text('The Chair', {
        place: 'black_tents', thing: 'f_notice',
        text: 'It has its back to you. The tent is open, and it is so black in there that it seems to be nearer than the canvas.\n\nOn the seat lies a card. "We thought that you might be tired." Under it, "We don\'t want anything." And at the very bottom, as if somebody had been unable to help it, "Is that a lamp you have there?"',
        choices: [
          may('Sit down', 'It is a good chair. Nobody comes. After a while you notice that several people are sitting in the grass round you, with their hands in their laps, and that you have been telling them about your mother. "Thank you," says one. "We used to have one of those."', [aura('blessed_long'), reveal(3, 900)]),
          may('Turn the chair round', 'Now it looks out, at you, and there is somebody in it.', [foes(['gloamwood:evening_voice', 'gloamwood:snuffer'], [coins(1.2), gear('uncommon')], '"You only had to say no," says the voice, a little hurt, and goes out. The cushion was full of other people\'s matches.')], { note: 'One likes to see who one is talking to' }),
          may('Write "Yes" on the card', 'You put your own lamp down on the seat, lit, and walk off without turning round. It takes some doing. At the edge of the camp somebody runs up behind you and gives it back. It has been cleaned.', [coins(0.5), aura('barkskin')]),
        ],
        after: 'The chair is there. There are two of them now, side by side, looking the same way.',
      }),
      text('Eleven Windows', {
        place: 'blind_church', thing: 'f_carved',
        text: 'They have done it properly. English bond, good lime, every joint struck. Eleven windows, and in each of them the pointing is on the other side.\n\nIn the lowest corner of the last one there is half a brick missing. That is where he passed out the trowel, so that nobody should say he had stolen it. On the handle it says: "Return to Pell and Sons."',
        choices: [
          may('Put your eye to the gap', 'It is dark, and then it is not. There is another eye. It is blue. "Oh, good," it says. "What time is it?" You tell it. There is a long pause. "What year?"', [reveal(4, 1000), coins(0.4)]),
          may('Pass the trowel back in', 'Fingers take it. You hear it scrape, twice, and then a brick is pushed out from the inside, very slowly, and falls in the grass. It is a beginning.', [aura('blessed_long'), gear('uncommon', 'hands')]),
          may('Knock out another brick', 'It comes away more easily than it should. Something had been leaning on it.', [foes(['gloamwood:grave_light', 'gloamwood:snuffer'], [coins(1.2), gear('uncommon')], 'The hole is as large as a cat. Through it falls a piece of what there is out here, grey, about as big as a handkerchief, on to a floor with no dust on it.')], { note: 'It is only a church' }),
        ],
        after: 'There are ten windows and a half.',
      }),
      text('Do Not Wake', {
        place: 'sleeping_firs', thing: 'f_notice',
        text: '"PLEASE DO NOT LEAN. PLEASE DO NOT SPEAK ABOUT AXES. The crutches are for its own good. It turned over in the spring of the year nine, and we lost the chapel."\n\nIt is breathing. You had taken it for wind. One breath takes about as long as it takes to read this, and the boughs come down, and go up.',
        choices: [
          may('Straighten a crutch', 'One of them has slipped. You put your shoulder under a bough as thick as a cow, and lift when it breathes in. It gives a little grunt. Down comes a cone, ninety years old, and as good as new.', [aura('barkskin'), coins(0.5)]),
          may('Hum something', 'You only know one song that is slow enough. You are at the third verse when you notice that the whole wood is keeping time. Nothing here minds you for the rest of the day.', [aura('rested'), heal]),
          may('Whisper "axe"', 'You wanted to see what happens. The boughs do not come down.', [foes(['gloamwood:burnt_out'], [coins(1.3), gear('rare')], 'It had been dreaming about that, evidently. The big one has not woken. It has turned its face to the other side, with a noise like a street being moved.')], { note: 'Who is to know' }),
        ],
        after: 'All the crutches are straight. Somebody has added to the notice: "Or whisper."',
      }),
      text('Every Thursday', {
        place: 'wake_garden', thing: 'f_ribbons',
        text: 'It is a yew, and it has been clipped into two people. One of them is lying down. The other sits beside him, bent forward a little, and has his hand.\n\nThere is a bunch of black ribbons on the hand, one for each year. Somebody has gone round the edges this morning with scissors. The one who is sitting has been let grow a bit about the shoulders. He would have, by now.',
        choices: [
          may('Sit with them for a candle', 'One is standing ready, in a saucer. You light it, and you sit until it is down. You do not have to say anything. That was how it began, you have heard. It was not a bad idea, to begin with.', [aura('blessed_long'), aura('rested')]),
          may('Trim the hedge', 'You take a leaf off his ear. Behind you somebody says, "Thursdays," in a very soft voice, and there is a click.', [foes(['gloamwood:trimmer', 'gloamwood:trimmer'], [coins(1.1), gear('uncommon')], 'They had been doing it so nicely. You find the shears afterwards, and put the leaf back as well as you can.')], { note: 'It is not Thursday' }),
          may('Tie on a ribbon', 'You have a bit of string. It is not black. You tie it on for somebody of your own. When you look again there is a yew leaf in your buttonhole, and you did not put it there.', [coins(0.4), gear('uncommon', 'neck')]),
        ],
        after: 'There is a bit of string among the ribbons, and somebody has made a proper bow of it.',
      }),
      text('Not Stars', {
        place: 'blackwater', thing: 'f_winch',
        text: 'There are lights in the lake, and somebody had the idea that one might fetch them out. It took nine men and a derrick.\n\nHere it hangs: a net as large as a hay cart, and in the net some sixty lamps, streaming with weed, every one of them dead the moment that it came up into the air. On the winch it says in chalk: "Never again. Sorry."',
        choices: [
          may('Let the net down', 'You take off the brake. It goes down very quietly. You stand there and look at the black water for a while, and then, a long way down, they come on, one after the other, like a street in the evening.', [aura('blessed_long'), coins(0.5)]),
          may('Wind it higher', 'You want to have a closer look. So has somebody else, it turns out. They have been holding on to the bottom of it.', [foes(['gloamwood:lampblack', 'gloamwood:white_bats'], [coins(1.1), gear('uncommon')], 'What was in the bottom of the net was not a lamp. It is a good deal older, and it cleans up well.')], { note: 'It is stiffer than it ought to be' }),
          may('Take one lamp down to the shore', 'You hold it under the water with both hands. "Ellen," you read on the base, and it lights, and shows you your own fingers. Then you let go. It knows the way.', [reveal(3, 900), aura('rested')]),
        ],
        after: 'The net is empty, and hung up to dry. The chalk has been wiped off.',
      }),
      text('The Large Knot', {
        place: 'roperies', thing: 'f_carved',
        text: 'All the ropes meet here, eleven of them, and somebody has tied them together so that nobody has to ask. It is as large as a cow. It has been polished by hands, up to the height of a tall man, and down to the height of a cat.\n\nIf one feels one\'s way round it there are words, in small knots. "You are here." A hand\'s breadth on: "So are we."',
        choices: [
          may('Shut your eyes and read it all', 'It goes on for a long time. It is who has married whom, and where the stream is deep. At the end is a loose piece of cord, for whoever comes next. When you open your eyes you know where eleven paths go.', [reveal(6, 1500)]),
          may('Tie your own name in', 'You are not good at it. Two different hands, neither of them yours, correct you as you go. "It\'s got a tail," somebody says kindly. "All the best ones have."', [aura('blessed_long'), gear('uncommon', 'waist')]),
          may('Pull the loose end', 'It was only a small end.', [foes(['gloamwood:gloam_stalker', 'gloamwood:gloam_stalker'], [coins(1), gear('uncommon')], 'You spend the rest of the hour doing it up again. An old man listens to you the whole time. "Under," he says now and then. "Under. No. Under."')], { note: 'What can come of it' }),
        ],
        after: 'Your name is in it. It has been retied, by somebody who knew how to spell it.',
      }),
      text('The First Year', {
        place: 'lantern_heaps', thing: 'f_basin',
        text: 'This is the oldest heap. It is as high as a house, and somebody has built a stair up it, and a rail, so that one can go and look for one\'s own.\n\nAt the bottom stands a basin with water and a cloth. "Please wash them before you say the name." There is a lamp lying beside it, half done. The base says "Mi." The rest is soot.',
        choices: [
          may('Wash it', 'It takes three waters. "Miriam." You say it, feeling foolish, and somewhere up in the heap, quite high, something shifts, the way somebody sits up in bed.', [aura('blessed_long'), reveal(3, 900)]),
          may('Go up and look for one', 'It is slow. They are packed like eggs. At about the year fifteen you find a "Rosa" and a "Little Rosa," wired together by the handles. You bring them down between you and the rail, and set them by the basin.', [coins(0.8), aura('rested')]),
          may('Take one from the bottom', 'One would not think that it made any difference.', [foes(['gloamwood:snuffer', 'gloamwood:masked'], [coins(1.2), gear('rare')], 'The heap had been two men deep, just there. They had been minding the door. You put the lamp back, and it holds.')], { note: 'There are so many' }),
        ],
        after: 'The basin has fresh water in it. "Miriam" stands at the top of the stair, where one can see it from the road.',
      }),
      text('Eleven in the Morning', {
        place: 'still_pool', thing: 'f_basin',
        text: 'One willow, in full leaf, with the sun on it. There has not been a sun here for ninety years. The light comes up out of the water, where it is late in May, and about eleven, and somebody has left a towel on a branch.\n\nIf you lean over you can see yourself. You look rather well. Behind you, in the pool, a woman is hanging out washing, and she waves.',
        choices: [
          may('Wave back', 'She takes a peg out of her mouth and says something. You cannot hear it. It might be "Lovely day." It might be "Is that you?" You nod. It seems to be the right answer to both.', [aura('blessed_long'), aura('rested')]),
          may('Put your hand in', 'It is warm to the elbow. Then it is held. It is quite a strong grip, for somebody who has only been dead since lunch.', [foes(['gloamwood:grey_hart', 'gloamwood:grave_light'], [coins(1.1), gear('uncommon')], 'When you get your hand back there is a peg in it. It is dry, and warm from the sun.')], { note: 'It looks like a very nice day' }),
          may('Drop a letter in', 'You write down what year it is, and about the dark, and that she might want to get the washing in. You fold it, and you hold it over the water. Then you put it in your pocket again. She has only just got it all up.', [coins(0.6), heal]),
        ],
        after: 'There is one sheet more on the line, in there. Out here a towel is missing from the branch.',
      }),
      text('One Pair', {
        place: 'curtains', thing: 'f_ribbons',
        text: 'Nine windows, and one pair of curtains for all of them, over the whole front of the house, on a rail as long as a ship. Red, with a fringe.\n\nBehind them there is dancing. By the cord hangs a card, engraved. "Mr Fairlight at home. Thursdays. The view is particularly fine today. Guests are begged on no account to look at it."',
        choices: [
          may('Pull the cord', 'They go back by about a yard. A waltz stops in the middle. Forty people in evening dress are looking at you, and past you, at the sky, and one by one their faces change. Then somebody draws them again, very gently, from the inside.', [reveal(4, 1000), coins(0.5)]),
          may('Look behind them from the side', 'There is no house. There is the rail, and the cloth, and the music. And the staff.', [foes(['gloamwood:footman', 'gloamwood:guest'], [coins(1.2), gear('uncommon')], '"You might have rung," says the footman, lying down. There is a tray, with your name on a card, and a glass of something that was poured before you were born.')], { note: 'It is only a yard to walk' }),
          may('Say what a fine afternoon it is', 'You say it aloud, to the cloth. "Isn\'t it?" says somebody at once, close by, and she sounds so glad that you stay and talk about the garden for a quarter of an hour. There is a garden, you tell her. There are swans.', [aura('rested'), gear('uncommon', 'back')]),
        ],
        after: 'There is a gap between the curtains now, as wide as a hand. Nobody has liked to mention it.',
      }),
      text('One Vat', {
        place: 'abbey_ground', thing: 'f_winch',
        text: 'The hoist is made for a vat the size of a cottage, and there is one hanging in it. It was on its way up when the order came to stop. Nobody ordered it down.\n\nIt has been turning ever since, a quarter to the left and a quarter to the right, and every time it comes round the chain gives out one note. From the hall behind the bricks somebody holds the same one.',
        choices: [
          may('Oil the chain', 'You have a little lard. It takes a while to work in. Then the note stops, and all at once you hear how loud it was. In the hall somebody goes on for a moment by himself, falters, and coughs.', [aura('blessed_long'), coins(0.6)]),
          may('Let the vat down', 'It comes down like a church. It is not empty.', [foes(['gloamwood:masked', 'gloamwood:evening_voice'], [coins(1.3), gear('rare')], 'They had slept up there, out of the draught. In the bottom of the vat is ninety years of resin, as clear as tea, with a bee in it.')], { note: 'The brake is rusty' }),
          may('Sing a third above', 'You find the note. It makes a chord, which was not in the plans. Nobody comes out. But along the wall, high up, somebody scratches at the mortar with a spoon, only a little, to hear better.', [reveal(3, 900), aura('rested')]),
        ],
        after: 'The vat hangs still. In the hall they have tried another note. They are not sure about it.',
      }),
      text('Please Push', {
        place: 'rent_office', thing: 'f_strongbox',
        text: '"RENT OFFICE. Hours 9 to 4. Please push." The brass has been polished by sleeves. The door has not been opened for ninety years, and people have gone on paying: a bent twig, once a quarter, through the slot.\n\nBy now it is looking out of the windows. It has lifted the roof at one corner. The door is as round as a sail.',
        choices: [
          may('Pay', 'You break a twig, and bend it, and try to put it in. It comes out again. You try it three times. Then you understand, and you take one out instead, and keep it. Nobody has ever been given change here before.', [aura('barkskin'), coins(0.7)]),
          may('Push', 'You push. It says so.', [foes(['gloamwood:old_clerk', 'gloamwood:old_clerk'], [coins(1.2), gear('rare')], 'It is some minutes before you can be seen again. Three hundred and sixty quarters of it have gone by you, down the steps. In the empty office stands a desk, and on it the bell has begun to ring.')], { note: 'It does say so' }),
          may('Read the small print', 'There is some, under the brass, where the sleeves did not get to. "Overpayments will be returned." You look up at the roof. Then you look round, at the wood, that has not put out a leaf since. You ought to tell somebody that.', [reveal(4, 1200), gear('uncommon', 'offhand')]),
        ],
        after: 'The door is flat again. The sign has been turned round, to "Closed," and under that somebody has bent a very small twig into a smile.',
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
