import { aura, coins, foes, gear, goods, heal, hurt, lore, luck, may, reveal, text } from '../write.ts';

/** The Wyrmspine: badlands, bones, and the people who came for the dragons and have mostly been one's introduction to them. */
export const WYRMSPINE_FINDS = lore({
  region: 'wyrmspine',
  boons: ['might', 'barkskin', 'swiftness'],
  sets: [
    {
      id: 'wyrmspine_slayer', name: 'How to Kill a Dragon, First Draft', kind: 'page',
      blurb: 'A gentleman wrote a book on it. He thought that he would do the last chapter on the spot. The pages have come down all over the hills, a little brown at the edges.',
      parts: [
        '"CHAPTER ONE. The dragon is a stupid animal." Beside it, in pencil: "Check this."',
        '"CHAPTER TWO. It is best to approach when it is asleep. You can tell that it is asleep by its eyes being shut." In pencil: "One of its eyes."',
        '"CHAPTER THREE. The shield. Any good shield will do." In pencil: "Which burn least? Ask Harold." Under that: "Ask somebody else."',
        '"CHAPTER FOUR. It cannot speak." In pencil: "It says that is what they tell people."',
        '"CHAPTER FIVE. It has read chapters one to four. It is of the opinion that I have a gift, but want a subject."',
        '"CHAPTER ONE. How to Make Tea for a Dragon. By the author. One will need a very large pot."',
      ],
      whole: 'On the back of the last one there is a claw mark, quite small and neat, where somebody has corrected the spelling.',
      gives: [coins(2), gear('rare', 'offhand')],
    },
    {
      id: 'wyrmspine_warnings', name: 'Last Warnings', kind: 'stone',
      blurb: 'The guides put up a warning stone wherever somebody would not listen. There are not many guides any more, and a good many stones.',
      parts: [
        '"NOT THIS WAY."',
        '"I SAID NOT THIS WAY."',
        '"HE SAID THAT HE KNEW WHAT HE WAS DOING. This is where he had got to."',
        '"HERE THE GUIDE WAS PAID IN ADVANCE. Always be paid in advance."',
        '"HERE THE GUIDE WENT IN AFTER THEM ALL THE SAME."',
      ],
      whole: 'There is no stone after that one. It is a good hand, very even, the same on all of them, except on the last, which somebody else has cut, slowly, who was not used to it.',
      gives: [coins(1.5), gear('rare', 'shoulders')],
    },
  ],
  yields: {
    herb: [{ id: 'scalewort', name: 'Scalewort', desc: 'It grows where one of them has lain. It lies down when you come near.', worth: 170 }, { id: 'bitterthorn', name: 'Rib Thorn', desc: 'You pick it with tongs, or once.', worth: 166 }],
    ore: [{ id: 'bonechalk', name: 'Dragon Chalk', desc: 'Everything that you write with it sounds a little angry.', worth: 196 }, { id: 'emberstone', name: 'Gizzard Stone', desc: 'They swallow them for the digestion. It has been through a good deal.', worth: 214 }],
    fishing: [{ id: 'saltgudgeon', name: 'Badland Gudgeon', desc: 'The brook has water in it for one week. This is what waits in the mud for that.', worth: 84, eat: 0.85 }],
    bees: { id: 'ribhoney', name: 'Skull Honey', desc: 'The bees live in an eye socket. They look out of it at you.', worth: 134, eat: 0.85 },
    fruit: [{ id: 'dragonfig', name: 'Badland Figs', desc: 'Red, prickly, and worth it.', worth: 66, eat: 0.75 }],
  },
  beasts: {
    old_landlady: { name: 'The Landlady', title: 'It Is Her Hill', kind: 'brute', level: 48, body: 'drake', scale: 1.35, tint: ['#7a3b2a', 0.45], abilities: ['e_fire_breath', 'e_tail_sweep', 'e_trample'], school: 'fire', hide: 'stone', trophy: { name: 'The Landlady\'s Rent Book', desc: 'She could not write. There is a bite out of it for everybody who has paid.' } },
    picky: { name: 'Picky', title: 'She Leaves the Buttons', kind: 'swift', level: 49, body: 'roc', scale: 1.1, tint: ['#b08a5a', 0.5], abilities: ['e_dive', 'e_rend', 'e_screech'], trophy: { name: 'A Jar of Buttons', desc: 'She had them sorted.' } },
  },
  texts: {
    heart: [
      text('A Door for Every Family', {
        place: 'small_of_back', thing: 'f_carved',
        text: 'This is the last piece that nobody has been through yet. It is as thick as a chapel, and it is red at the cut end, and warm. The saw has been left in. Nobody has said that he is the one who stopped.\n\nEach family has a door in it, and on every door is a lock. "Third Rib." "Knuckle, by marriage." On the last one it only says "Ours." Smoke comes out of a pipe at the top. Somebody has moved in.',
        choices: [
          may('Lay your hand on the cut', 'It is about as warm as a loaf. You had thought that you would mind. Then you feel it, low down, very far apart, and you take your hand away before you have counted to two.', [aura('blessed_long'), aura('barkskin')]),
          may('Knock at "Ours"', 'You have knocked at the wrong one. It is always the wrong one. There was no need to knock, at that one, it says, one only had to push.', [foes(['wyrmspine:marrow_man', 'wyrmspine:marrow_man'], [coins(1.3), gear('uncommon')], 'They have gone back in, and pulled it shut behind them. On the mat lay a week\'s housekeeping, and a list, with "salt" on it eleven times.')], { note: 'Something in there is chewing' }),
          may('Pull the saw out', 'It takes a good while, a hand\'s breadth at a time. The cut closes behind it like a mouth. You hang it on its nail. From now on they will have to ask one another who is to begin again.', [coins(0.7), aura('rested')]),
        ],
        after: 'There are chalk marks now, all the way round, with a date at each. The last one lies behind the cut. It is for next spring.',
      }),
      text('To Keep the Knights Off', {
        place: 'red_terraces', thing: 'f_notice',
        text: 'If one plants potatoes the size of a sheep, crows are of no account. Ploughshare has had three of these since the spring. They came with lances, straight across the beans.\n\nSo he has put one up himself, out of a roof, two boilers and the thing off a chapel door. He has got the feather right. He has never seen one from the front for very long. Since then they turn round at the hedge. "There\'s one here already," they say.',
        choices: [
          may('Stand to attention', 'You do it without thinking. The wind goes into the helmet, and the head comes round, and it nods. One would go a good way for a nod like that.', [aura('might'), aura('blessed_long')]),
          may('Look in under the visor', 'It is warm in there, and there is straw, and it is all quite tidy. It would be a shame if nobody lived in it.', [foes(['wyrmspine:quill_cat', 'wyrmspine:quill_cat'], [coins(1.3), gear('uncommon')], 'It was the one with the kittens. You have closed it again. At the bottom, in the left boot, lay three knights\' worth of small change, and he will not be wanting that.')], { note: 'It is looking back' }),
          may('Take a potato', 'You roll it as far as the wall. Then you look round. A good way off, over the top of the terrace, there is an eye, and it has been there all the time. It shuts, and opens again. You think that it was a yes.', [heal, aura('rested')]),
        ],
        after: 'He has a small one beside him now, about the size of a squire. It is holding his other glove.',
      }),
      text('It Is Polite to Look the Other Way', {
        place: 'the_molt', thing: 'f_ribbons',
        text: 'They come here when it begins to itch. That is private. So there is a screen, with poppies on it, and a pair of slippers, and one hangs the old one over the top when one has got out of it.\n\nThis one has still got its elbows in. "ONE MOMENT," says the bit of paper. Two horns stand out over the edge, and on the other side four fingers have hold of it. They are quite new and rather pink. They have gone very still.',
        choices: [
          may('Look the other way', 'You turn round, and you study a stone. Behind you there is a long tearing, and a sigh that lays the grass flat. Then something rough and warm is put over your shoulders. When you look, there is nobody. It is a very good fit.', [aura('barkskin'), aura('blessed_long')]),
          may('Look round the edge', 'You are not proud of it. Neither is she.', [foes(['wyrmspine:ridge_drake'], [coins(1.3), gear('uncommon')], 'You have both said that you are sorry. She had only just got out, and it smarts, and she had thought that you were her aunt. She has left you what had been under the skin since she was small.')], { note: 'You have been asked not to' }),
          may('Pass the slippers in', 'You push them round the side with one foot, and you look at the sky. One goes, and then the other. "One is obliged," says somebody, very high up, in a voice that does not get used much.', [aura('rested'), coins(0.6)]),
        ],
        after: 'There is another one hanging over it. It is not as large, and it has a patch on one knee.',
      }),
      text('Third Vat', {
        place: 'marrow_run', thing: 'f_carved',
        text: 'It fell off its wheels in the wet year, when they had been told to hurry. What was in it ran as far as here, and then it was evening, and it set.\n\nThere are four boots in it, and a hat. They say that nobody was in them. They say it rather quickly. A child has stuck a wick into the highest part, for it would have been a pity, and somebody has been coming by to light it, every night since.',
        choices: [
          may('Light another one', 'You find a bit of string, and a place that will hold it. The flame goes thin and tall. All round you the whole of the hill begins to shine a little, from the inside, a warm yellow, right down to where the boots are.', [aura('blessed_long'), reveal(4, 1400)]),
          may('Pull at one of the boots', 'It gives. It gives the way that a boot gives with a foot in it.', [foes(['wyrmspine:tallow', 'wyrmspine:tallow'], [coins(1.3), gear('uncommon')], 'They had been waiting for somebody to help them off with those. They went down to the river to wash. In the left boot was the pay for the third shift, all of it, and quite clean.')], { note: 'Nobody was in them' }),
          may('Press your hand into it', 'It is soft yet, where the light is. You leave a hand there, and beside it you find another, and a small one, and one with three fingers. Somebody has scratched a date under each. You take a nail, and you do it too.', [coins(0.6), aura('rested')]),
        ],
        after: 'The hat has gone. In its place there is a hollow, with a bald spot.',
      }),
      text('No Day Is Ever Sunday', {
        place: 'hatchery_yard', thing: 'f_notice',
        text: 'Whitewash, geraniums, and a dial with six days on it. The hand goes from Saturday to Monday with a click. There is a small scratch between the two, where somebody has tried to get a knife in.\n\n"VISITORS WELCOME ON SUNDAYS," says the board. "PLEASE FORM A QUEUE." There is a rail for it. The grass along it has been worn away by one pair of feet, quite small ones, going up and down.',
        choices: [
          may('Hold the hand back', 'You climb on to the box, and you hang on to it with both arms when it wants to click. It pulls like a calf. For as long as you can keep it up it is not Saturday any more, and it is not Monday. A door has opened somewhere. Then you hear someone run.', [aura('blessed_long'), aura('swiftness')]),
          may('Knock', 'A small window goes up beside the door. "It is not Sunday," says somebody. You say that it never is. It seems that there is a procedure for that.', [foes(['wyrmspine:provident_nurse', 'wyrmspine:provident_man'], [coins(1.3), gear('uncommon')], 'The procedure was the back stairs. You have filled in the form as well, under Complaints, and in the space for the day you have put "Yes".')], { note: 'You had been told' }),
          may('Water the geraniums', 'They are of tin. The one on the left is not. It has been brought from somewhere in a cup, and turned to the light, and it has got a ribbon round it with a number. Two hundred and seven. You give it what you have.', [aura('rested'), coins(0.6)]),
        ],
        after: 'On the dial there is a seventh day now, in pencil, between the two. The hand hangs a little when it gets there.',
      }),
      text('It Will Rain', {
        place: 'rope_walk', thing: 'f_winch',
        text: 'Nine of them, and each was once a part of how she lifted one foot. They have been hanging here since the first autumn, to dry. They make the best rope there is. One has to talk to it.\n\nIt is about to rain. One can tell, because they have gone tight. The washing has been taken in, and the man who was asleep on the lower one lies over there in the bushes. "PLEASE DO NOT TWANG," it says.',
        choices: [
          may('Twang one', 'You had to. It goes through the soles of your feet, and out over the hills, and from every one of them something hums back. It takes a long time to be over. You have a feeling that somebody has turned round in bed.', [aura('blessed_long'), aura('might')]),
          may('Tie the washing line up again', 'It had come off at one end. You are stretching for the hook when the middle one goes tight, and the frame shakes, and out of the top beam falls who had been living there.', [foes(['wyrmspine:night_borer', 'wyrmspine:night_borer'], [coins(1.3), gear('uncommon')], 'They had thought that it was the wood. You have put the line up, and what was on it. There was a sock with money in it, and nobody has come to ask.')], { note: 'It is getting dark over there' }),
          may('Lean against the thick one', 'It is warm. It gives, a little, and then it lifts you, so slowly that you only notice it at your heels. When it sets you down again you are standing straighter than you have for years.', [aura('barkskin'), aura('rested')]),
        ],
        after: 'It has rained. They are hanging quite loose, and swinging, all nine of them in step.',
      }),
      text('Then He Sat Down', {
        place: 'knobs', thing: 'f_carved',
        text: 'That is the thirtieth. One can count them, if one starts at the town. Somebody had thought that he would find out how long she was. He had a stool with him, and a bucket of chalk.\n\nHe has drawn the number very large and very neat. Under it are all the others, in fives. Then the chalk stops. The stool is turned round, with its back to the hill. From here one sees all that is still to come. It is more than thirty.',
        choices: [
          may('Sit down as well', 'It is a good stool. You look along the hills, one behind the other, as far as the smoke of the last village, and each of them has the same small rise in the middle. After a while you find that you are breathing more slowly, to match.', [aura('rested'), aura('blessed_long')]),
          may('Go on and count', 'Thirty-one, you write, with a piece of his chalk, on the next one. The next one did not want to be written on.', [foes(['wyrmspine:hoodoo'], [coins(1.3), gear('uncommon')], 'It was only a stone. It had been counted wrong once already, by a clerk, and it has not forgotten that. In the hollow under it lay the bucket\'s owner\'s sandwiches, and his fee.')], { note: 'The next one looks different' }),
          may('Read what is scratched under the seat', '"I was going to be quite pleased with it," it says. "But I have been sitting here since noon. It is a back. One ought to put something over it." There is a blanket, folded, and it is a very small one.', [aura('barkskin'), coins(0.5)]),
        ],
        after: 'The number has been rubbed out. It says "Loaf" there now, in the same neat hand. Nobody knows what is meant by it.',
      }),
      text('Pennies In It', {
        place: 'open_hand', thing: 'f_basin',
        text: 'Four fingers and a thumb, across the road from the Cinderlands, and it lies there palm up. People have left pennies in it, from the first day. One does that with an open hand.\n\nNobody has ever taken any out. They say that it is quite safe. They also say that in the hard winter a boy did, and in the morning the third finger stood a little further in than it had. Everybody has looked at the third finger. You look at it too.',
        choices: [
          may('Put one in', 'It rolls down among the others, and it goes on for longer than it should. When it lies still there is a sound as if somebody had said "There." You feel that something has been got straight that had been rather crooked.', [aura('blessed_long'), aura('rested')]),
          may('Take one out', 'Only to look. It is a very old one, and it has a dragon on it, asleep. Behind you all five of them creak.', [foes(['wyrmspine:leftover'], [coins(1.3), gear('uncommon')], 'It had closed as far as your hat. You have put the penny back, and one of your own on top. As it opened again something fell out of the sleeve, if one can call that a sleeve.')], { note: 'There is nobody about' }),
          may('Hold on to the thumb', 'It is as thick as a tree, and quite smooth at the height of a child. A lot of people must have done that. You stand there and hold on, and nobody has to say anything. After a while you can go on.', [aura('barkskin'), coins(0.4)]),
        ],
        after: 'There is something in the palm that is not a penny. It is a boy\'s mitten, and it has been darned.',
      }),
      text('As in a Church', {
        place: 'the_ribs', thing: 'f_grave',
        text: 'One walks down the middle, and it gets quieter with every pair. They have put their dead in here. There was room, and it keeps the rain off, and somebody said that she would not mind company.\n\nThey hang a lamp up when somebody is carried in. On the stones it says whose they are. "Third Rib." "Second Rib, and never let one forget it." One has only a drawing on it, of a loaf. When the wind comes from the west all four pairs breathe in.',
        choices: [
          may('Walk down the middle', 'You take off your hat. You count your steps, forty-four, and at the end you turn round. The arches stand one inside the other, and at the far end is the day, very small. It is not a sad place. You had not expected that.', [aura('blessed_long'), aura('rested')]),
          may('Read out a name', 'It is the custom. One picks one that has gone faint, and one says it loud. You had not known that they answer.', [foes(['wyrmspine:marrow_man', 'wyrmspine:rib_bats', 'wyrmspine:rib_bats'], [coins(1.3), gear('uncommon')], 'He had only wanted it pronounced properly. You have said it again, with the stress on the second half. He has lain down, and left you his good buckle.')], { note: 'It is very quiet' }),
          may('Trim the lamp', 'You let it down on its chain, and clean the glass, and there is a fresh wick in the box, and a note. "Thank you. It is my turn on Friday, but my knee." When it is up again it lights the whole of the inside of her, red and gold.', [aura('barkskin'), coins(0.6)]),
        ],
        after: 'On the stone with the loaf there lies a crumb. It is warm.',
      }),
      text('During the Soup', {
        place: 'scorched_tents', thing: 'f_page',
        text: 'There were thirty hunters, and this. It throws a bolt as long as a tree through a church door at half a mile. It had been pointed at the hills since Monday, and four of them had sat up with it every night.\n\nShe came in low, on a Thursday, during the soup. It is still pointing at where she was. The bow hangs down on both sides like the ears of a tired dog. "Did not get to fire," it says in the book. "Soup was good."',
        choices: [
          may('Lift one of the arms', 'It is only iron. But you put your shoulder under it, and you hold it up for a while, the way that it had been meant. Then you let it down again, slowly. You have the feeling that it has thanked you, and that it would rather be left.', [aura('might'), aura('blessed_long')]),
          may('Look into the kettle', 'It is still there. It has set, with a spoon in it. Someone had wanted to come back for that.', [foes(['wyrmspine:leftover'], [coins(1.3), gear('uncommon')], 'You have agreed that he can have the soup, and you the spoon. It is silver. On the handle stands a name, and under it, in another hand, "best cook we had".')], { note: 'Something has stirred it lately' }),
          may('Read the rest of the book', 'There are thirty names in it, and behind each it says "home", and the day. She had burnt the tents, and the wagon, and the shoes. She had not touched one of them. On the last page: "We did count. Twice."', [aura('rested'), coins(0.6)]),
        ],
        after: 'Someone has hung a bird box on the end of the bolt. It is taken.',
      }),
      text('With Its Hat Off', {
        place: 'burnt_watch', thing: 'f_nest',
        text: 'She took the roof off in one go, and put it down beside the tower, upside down. She is a tidy person. It had been a pointed one, so she has stuck two beams under it, and now it rocks.\n\nThere is moss in it, and somebody\'s best quilt, and in the quilt an egg. It is quite cold. All round stand cradles, in rows, with nothing in them. It is the only place for miles around where nothing has been burnt.',
        choices: [
          may('Rock it', 'It creaks like any other. You do it a little longer than you had meant to. High up on the wall sits something large and red, with its chin on its claws, and you only see it when it closes its eyes.', [aura('blessed_long'), aura('rested')]),
          may('Tap on the shell', 'One does that. One taps, and one listens. Somebody else had been listening too.', [foes(['wyrmspine:red_bearer', 'wyrmspine:red_bearer'], [coins(1.3), gear('uncommon')], 'One had been told to see to it that nobody did, they said. You have not done it again. They have let you go, and one of them has pressed something into your hand, and looked the other way.')], { note: 'It is very quiet in there' }),
          may('Pull the quilt up', 'It had slipped. It has got a name stitched into a corner, but not the name of anybody small. "Matron Ember." You tuck it in at the sides, and under the thick end, as one does. It is a draughty place.', [aura('barkskin'), coins(0.6)]),
        ],
        after: 'The egg lies the other way round. Somebody has put a hot brick under it, and a second quilt on top.',
      }),
      text('Fourpence', {
        place: 'slayers_tomb', thing: 'f_notice',
        text: 'That is the sword. He slew Herself with it, with one thrust, and there he lies. His grandson sells the tickets. "FOURPENCE. CHILDREN HALF PRICE. SQUIRES FREE. KINDLY DO NOT SIT ON THE SWORD."\n\nIt is thirteen paces long. He was, one gathers, of about middle height. The dent halfway up is from the bridge at Ribgate, where they brought it through. It has never been in anything softer than that.',
        choices: [
          may('Pay your fourpence', 'You get a ticket, and it has a picture on it. On the picture he is standing on her head. You keep it, for on the back somebody has written in pencil, very small: "She was already dead. He was very polite about it."', [aura('blessed_long'), reveal(3, 1200)]),
          may('Try to lift it', 'Everybody has a try. There is a mark, for how far. You bend your knees, and something in the plinth says "Oh, not again."', [foes(['wyrmspine:carrion_judge', 'wyrmspine:carrion_judge'], [coins(1.3), gear('uncommon')], 'They have been marking people down for years. You have got a four, and a six for the shouting. In their nest there were eleven tickets, a wig, and quite a sum in fourpences.')], { note: 'There is a row of birds on the crossguard' }),
          may('Put a flower with him', 'There are some there already, and they are fresh. She brings them, says the boy at the rail, the old lady from the bakery, every Friday. He had been the only one who took his hat off to her. No, not to the old lady.', [aura('rested'), aura('barkskin')]),
        ],
        after: 'It has been cleaned. The plate says "HE CAME TOO LATE" now, in gold. One has to pay sixpence.',
      }),
      text('It Is Always the Same One', {
        place: 'long_jaw', thing: 'f_basin',
        text: 'Five of them, and each is as high as a house. The second from the left has been polished. It is always that one. There is a ladder, and a bucket, and a brush with a handle like an oar.\n\nSpindle does it herself, at night, when she thinks that nobody is about. She does not hold with tidying. But their mother had been very particular, and nobody else ever got that one clean. In the fourth there is a lamp, so that she can see.',
        choices: [
          may('Do a bit of it for her', 'You get up there with the brush, and you go round and round, and it smells of chalk and of peppermint. Behind you, a long way up, somebody lets her breath go. "You have missed a bit," she says. You had.', [aura('blessed_long'), aura('rested')]),
          may('Start on the one beside it', 'It would look so much nicer. That is what the beetles say too. They have been at that one since the spring.', [foes(['wyrmspine:bone_beetle', 'wyrmspine:bone_beetle'], [coins(1.3), gear('uncommon')], 'You have got them out of it with the handle. What they had carried in there: buttons, a thimble, and the whole of a collection plate.')], { note: 'It is brown right through' }),
          may('Sit in the one with the lamp', 'One fits in there nicely, with one\'s knees up. It is out of the wind, and somebody has scratched five short lines at the height of one\'s hand, each a bit higher. They were measured here, all of them. The youngest never stood still.', [aura('barkskin'), coins(0.6)]),
        ],
        after: 'The third one has been done as well. Rather badly, in long strokes, as if somebody had used his chin.',
      }),
      text('Shh', {
        place: 'counterpane', thing: 'f_ribbons',
        text: 'They are low round hills, and they lie in rows, like a quilt. They go up. A while later they go down. One gets used to it. This is the end of the row where the face is.\n\n"SHH," says the board. People have put a blanket over him, as far as they could reach, and they go by here in felt. He has been asleep for three hundred years, they say. The lid is shut tight. It is a shade too tight, if one has ever had children.',
        choices: [
          may('Whisper something to him', 'You tell him a thing that you have not told anybody. It does not take long. He breathes in, and he breathes out. But the lashes have moved, and there is something at the corner that shines. You are quite sure that he will not pass it on.', [aura('blessed_long'), aura('rested')]),
          may('Pull out the one that tickles', 'There is a lash, and it has turned in. It would drive one mad. You take hold with both hands. Not everybody who sits on a sleeper is asleep.', [foes(['wyrmspine:tender_drakeling', 'wyrmspine:tender_drakeling'], [coins(1.3), gear('uncommon')], 'You have settled it without raising your voice, all three of you. It was rather a strain. The lash is as long as a lance, and there were things hanging in it.')], { note: 'You will have to be very quiet' }),
          may('Tuck him in', 'The blanket has slid down again. You pull it up as far as the brow, and you put a stone on the corner. The whole row of hills sinks by a hand\'s breadth. Somewhere, a good way down the valley, a tail has been put away.', [aura('barkskin'), coins(0.5)]),
        ],
        after: 'The blanket has been turned over, so that the dry side is up. There is nobody here who is tall enough for that.',
      }),
      text('It Won\'t Be Long', {
        place: 'waiting_room', thing: 'f_carved',
        text: '"It won\'t be long," said the Reader, and turned it round, and went in to ask. That was seventy-one years ago. It is as high as a house, and it is held together with four of somebody\'s smaller bones.\n\nThe sand is nearly all still at the top. There is one grain in the neck that has got stuck. Everybody here has seen it. There is a chair, and there are some papers. One would only need to knock, but nobody has liked to.',
        choices: [
          may('Knock on the glass', 'You do it with one knuckle. The grain turns, and glints, and falls. It takes as long to come down as it takes to think of everybody who might have been waiting for that. Then the next one has got stuck.', [aura('blessed_long'), aura('swiftness')]),
          may('Ask who is next', 'There is a rustling. They have all been sitting here for some time, and each has got a different idea about that.', [foes(['wyrmspine:pale_bearer', 'wyrmspine:pale_bearer'], [coins(1.3), gear('uncommon')], 'One had been before one, they said, both of them. You have let them go in together. Behind the chair lay what people have let fall while they were asleep.')], { note: 'All of them have looked up' }),
          may('Read one of the papers', '"HERSELF DEAD," it says. "Doctors baffled. Funeral to be brief." Somebody has done the crossword. Seven down was "patience", and he had put "pudding", and it fitted as well.', [aura('rested'), coins(0.6)]),
        ],
        after: 'Two grains lie at the bottom that were not there before. Someone has put a cushion on the chair.',
      }),
      text('A Hollow for Each', {
        place: 'egg_vault', thing: 'f_grave',
        text: 'One used to put them here, the ones that did not hatch. Each has a hollow of its own, and before it a small stone with nothing on it, for they had not had time to be called anything.\n\nSomebody comes and dusts them. There is a mop, and a bucket. The empty ones are not a mistake, he says, if one meets him. One came and took three of them back, in the spring, and has not brought them yet. He has kept the hollows clean, in case.',
        choices: [
          may('Light a candle', 'There is one at the end of each row, and you light them all. The shells are not grey, with a light behind them. One is green, and one is red like a leaf that one holds up to the sun. In the corner one something has moved. It was the flame. You think so.', [aura('blessed_long'), reveal(3, 1200)]),
          may('Take one down and hold it', 'It is lighter than it looks. It is cold, and you put it inside your coat, and stand there. You had not seen that you were being watched.', [foes(['wyrmspine:ridge_drake'], [coins(1.3), gear('uncommon')], 'She had thought that you were one of those from the yard. You have put it back, the right way round, and she has looked at your coat, and at you. Then she went. Something lay there where she had stood.')], { note: 'Nobody has said that one may' }),
          may('Write something on a stone', 'You have thought about it for a while. Then you write "Early riser." On the next there is something already, in a hand that is not yours. "Would have been good at sums." You go along the row. There are eleven of them.', [aura('rested'), aura('barkskin')]),
        ],
        after: 'One of the hollows that had been empty has a pair of very small, very scorched slippers in it. They are for somebody with four feet.',
      }),
      text('The Fork to the Left', {
        place: 'the_table', thing: 'f_carved',
        text: 'One comes through here on the way to supper. The fork is on the left and the knife on the right, with the edge turned in, as one learns it. They go into the rock as deep again as they stand out.\n\nIt is a funeral. One goes up slowly, and one comes back slower. There is a napkin hanging on the fork, and it has been used by somebody who cried into it. "PLEASE WAIT TILL EVERYBODY HAS SAT DOWN," it says, at a height where you have to lean back.',
        choices: [
          may('Go through between them', 'You wipe your boots first. You could not say why. On the other side the wind is quite warm, and it smells of bread, and something in you that has been hungry since you were eight sits up straight.', [aura('blessed_long'), heal]),
          may('Turn the knife the other way', 'It is wrong. Anybody can see that. It wants to be a hand\'s breadth further round. Third Door has been watching you do it, and he has a cloth over his arm.', [foes(['wyrmspine:pale_bearer', 'wyrmspine:pale_reader'], [coins(1.3), gear('uncommon')], 'One is obliged, he said, but one had measured it. You have turned it back again together. Then he counted the spoons, in front of you, and then he gave you one.')], { note: 'It is very heavy' }),
          may('Say who you are', 'There is no one here. But it is a door, of a kind, and one ought to. "Whose are you?" says the wind, or somebody has taught it to. You think about it. You say the names of those you would share your last loaf with. That seems to do.', [aura('rested'), aura('barkskin')]),
        ],
        after: 'There is a third thing between the two now. It is a spoon, and it is only as large as yours.',
      }),
    ],
    wagon: [
      text('Wagon of Chains', { says: 'It is a chain for a dragon. It would hold one, too. It took twelve oxen to bring it up here, and one evening to find out that one has to get it on first. The cash box is still under the seat. The seat is a little way off.' }),
      text('Catering Wagon', { says: 'Sheep, forty, "for the animal". So it says on the bill. The driver has added: "It says that it would rather have the oxen. It says so quite politely." There is a tip in the box, in very old gold.', gives: [coins(0.9)] }),
    ],
    courier: [text('Courier, Well Done', { says: 'One can see that he had been running, and about where he stopped. The bag is of dragon hide, somebody at headquarters had been thinking. There is not even a corner singed. "Urgent," it says. "Under no circumstances let it know that we are coming."', gives: [coins(0.65), reveal(3, 1200)] })],
    hollow: [
      text('Between Two Ribs', { says: 'They come together overhead, like a chapel. Somebody had thought so too, there are four benches, and a plate for the collection. Nobody had wanted to take it with them, when they had to go so suddenly.', gives: [coins(0.55), gear('uncommon')] }),
      text('Eggshell', { says: 'It is as big as a hut, and somebody has used it as one: bed, hook, a small stove. On the inside is written, at about the height of a child: "I have grown up and gone out. Be back for supper." It does not say whose writing it is.', gives: [coins(0.6), gear('uncommon')] }),
    ],
    cellar: [text('The Dragon Slayers\' Arms', { says: 'It was an inn. It was a good place for one: they all paid in advance, and nobody ever ate breakfast. Down in the cellar the bags are in a row, with tickets on, left until called for. You call for them.', gives: [coins(0.7), gear('uncommon')] })],
    perch: [text('A Tooth to Sit On', { says: 'One climbs up by the jaw. On the top there is a cushion, a spyglass, and a box: somebody had sat up here to count them as they went out, and as they came in. On the last evening the count was right. It had always been one short. He has underlined it.', gives: [gear('uncommon'), coins(0.4), reveal(3, 1200)] })],
    view: [
      text('Along the Spine', { says: 'From here one can see what it is. You had thought that they were hills. There is the head, over there, on its arms, and the tail goes three times round Wyrmspine and off the map. One marks the shoulder. One goes quietly.' }),
      text('Where They Fly at Evening', { says: 'You count seven. They go once round, slowly, and one of them drops something, and another catches it. You had been told a great many things about dragons. Nobody had said that they play.' }),
    ],
    shrine: [
      text('The Helmet Pile', { says: 'Everybody who has got out again puts his helmet on it. There are eleven. There is a very large space round about, with plenty of room, in case there should be more.' }),
      text('A Scale, Set Upright', { says: 'It is as high as a door, and somebody has polished it. One looks at oneself in it. One looks braver than one is. It holds for quite some time.' }),
    ],
    spring: [text('Where She Drinks', { says: 'The water is hot, because somebody has breathed on it. There is a print beside it that you could lie down in. You do, afterwards, for a moment. It is just the right depth.' })],
    notice: [text('Reward', {
      text: '"DRAGON. For its head: 1000 gold. For its whereabouts: 10 gold. By order." It is badly charred. Below it, burned in, in capitals a foot high: "I AM AT HOME. COME ABOUT THE TEN GOLD."',
      choices: [
        may('Claim the ten gold', 'There is a box on the post, for claims. There really is money in it. Nobody had yet got this far with the form: under "whereabouts" you put "behind me", because by then she is, and she reads it, and snorts, and goes.', [coins(0.8), aura('shaken')]),
        may('Take it down', 'It is not she who minds. They come running from three sides. They get paid by the notice.', [foes(['@host', '@host', '@man'], [coins(0.8), gear('uncommon')], 'High above you somebody has been watching. You are nearly sure that it was a laugh. It has left a warm place on the hill.')]),
      ],
    })],
    hermit: [
      text('She Is Knitting for One', {
        text: '"It is a scarf," she says. "She gets a sore throat. Well, you would." It goes over the ridge, and down, and you cannot see the end of it. "I came up here to be eaten, you know. They had drawn lots. She said, what, again? And then she asked if I could do cable stitch."',
        who: { name: 'Ottilie Brand', title: 'She Had Been Drawn by Lot', look: 'folk_farmwife' },
        choices: [may('Hold the wool', 'It is good for your nerves. You are told who is related to whom, up there, and who is not speaking to whom. She has a kettle on. It has been put on by somebody with a very sure aim.', [aura('barkskin'), goods('potion', 1)], { again: 30, open: true }), may('Ask what they do with the gold', '"They sleep on it," she says. "It is for the back. They do not care for it. You could just ask." She calls something up the hill. After a while a small landslide comes down, politely, a little to one side of you.', [coins(0.9)])],
      }),
      text('The Last Guide', {
        text: '"I take people up," he says. "I tell them, not this way. They go this way. I used to bring them down again." He has a chisel, and a stone half done. "I will do yours, if you like," he says, "while you wait. It comes cheaper."',
        who: { name: 'Merrin Stope', title: 'Paid in Advance', look: 'folk_warden' },
        choices: [may('Have it done', 'You tell him your name. He cuts it. He leaves a space after it, and he gives you the stone to carry. "Nobody has ever died with it in his bag," he says. "They would have to set it up themselves."', [aura('might'), gear('uncommon')], { costs: { coins: 0.4 } }), may('Go the way he says', 'He looks at you. He puts down the chisel. "Do you mean that?" he says. He draws you all of it, every path, and has to stop and blow his nose.', [reveal(6, 1700)])],
      }),
    ],
    deserter: [text('Chain Bearer', {
      text: '"There were sixty of us to the chain," he says. "The sergeant said, on three. We put it on her. She was asleep. And then she woke up, and she looked at it, and at us, and do you know, she was so disappointed." He is wearing one link of it as a belt. "I was the one who had the key," he says.',
      who: { name: 'Private Orrick', title: 'He Had the Key', look: 'folk_corporal' },
      choices: [may('Buy something that will not melt', '"Tested," he says. "That was in the fire with the captain. It is the captain that is missing."', [gear('uncommon')], { costs: { coins: 0.75 } }), may('Ask where she is now', '"She is where she likes," he says, and one can see how glad he is about it. He tells you where everything else is, so that you can walk round it.', [reveal(6, 1500), coins(0.3)])],
    })],
    quarrel: [text('Who Killed It', {
      text: 'It is a very large skull. The one has his foot on it. The other has his foot on it too, farther up. "Mine," says the one. "It had been dead for four thousand years," says a third. That is their guide. Nobody listens to her. A goat lives in the skull, and it has looked out twice.',
      who: { name: 'Sir Bertram Coyle', title: 'His Foot Is Farther Up', look: 'folk_reeve' },
      choices: [
        may('Sir Bertram', 'He is so pleased that he pays you twice. The other one is pleased as well: now he is the friend of somebody who has killed a dragon. They go down arm in arm.', [coins(0.65)]),
        may('The other one', '"Really?" he says. He goes quite white. He had not counted on that at all. Sir Bertram shakes his hand, and says he had rather thought so. You are paid.', [coins(0.6)]),
        may('The goat', 'It has come out. It puts a foot on Sir Bertram. The guide laughs until she has to sit down. She has not laughed up here for eleven years, she says, and she pays you out of her own pocket.', [coins(0.5), aura('blessed_long')]),
      ],
      after: 'The goat has got the skull to itself again. It has put on weight.',
    })],
    riddle: [text('The Sleeper\'s Ear', {
      text: 'It is a hole in the hill, and it is as warm as a stable. You bend down to it, and then you hear that it is not an ear. It is talking in its sleep:\n\n"I have a mountain and I may not spend it. I lie on it, and it is hard. If I give it away I am light. Why do I not give it away?"',
      choices: [
        may('Because it is a hoard', '"A hoard," it mutters. "Yes. That was the word." It turns over. You are thrown on your back, and a good deal of loose change comes with you.', [coins(1), gear('uncommon')]),
        may('Because you are asleep', 'There is a very long silence. "Am I?" it says, in quite another voice. You leave. You take with you whatever had been lying nearest.', [coins(0.4), aura('swiftness')]),
        may('Because nobody asked', '"Do you?" it says. You ask. It breathes out, and it is as if it had put something down.', [coins(0.6), aura('blessed_long')]),
      ],
      after: 'It breathes in. It takes about as long as it takes you to walk by.',
    })],
    grave: [text('Two Swords and a Ladle', { text: '"HE WENT UP TO KILL ONE. HE STAYED TO COOK FOR IT. IT DID THE DIGGING." It has been dug very deep, with four strokes. There are fresh sheep\'s bones on it, laid out in a pattern, by somebody who had meant well.', kin: { who: 'stormcrown:betha', word: 'It dug it?\n\nThat was my Alwin. He could not have killed a hen, he used to turn their heads away. He went because they had laughed at him, down in the camp. And I said, go, then. I said that. And I put the ladle in, because I was so angry that I took the first thing I could find.\n\nAnd it ate up. Every day, I should think, he was very particular about that. Here, this is for you. And there is soup. There is always too much soup, I still do it for two.' } })],
    idol: [text('Small Dragon, Brass', {
      text: 'It is about as big as a cat. It has a dish between its paws. Slayers put something in it on the way up. On the way down nobody has ever taken it out again, because there it gets a little complicated.',
      choices: [
        may('Put something in', 'It is warm to the touch. It purrs, or else that is a stone, falling, a long way off.', [aura('might')], { costs: { coins: 0.25 }, again: 60 }),
        may('Take what is in it', 'It has got hold of your sleeve. You had not seen it move.', [coins(1), luck([1, 'You pull. It costs you a sleeve, and a bit.', hurt(0.35)], [1, 'It is not that one that you should have been looking at.', foes(['@beast', '@beast'], [coins(0.5)], 'The brass one has got its eyes shut again. It is smiling. It always was.')])]),
        may('Scratch it under the chin', 'Nothing. You feel silly. It is only an hour later that you find it, in your bag, on top, still warm: something that you had certainly not had in there.', [gear('uncommon')]),
      ],
    })],
    beast: [text('The Landlady', { foe: 'wyrmspine:f_old_landlady', says: 'She lays her head down on her front feet, like somebody who has at last got the last of the guests to bed. What they owed her is all there underneath: helmets, purses, a very small gold crown.', gives: [gear('rare'), coins(0.7)] }), text('Picky', { foe: 'wyrmspine:f_picky', says: 'She has kept a very clean nest. On one side is what she had liked. On the other is what she had not: armour, coin, and the good sword of somebody who must have tasted of it.', gives: [gear('rare'), coins(0.6)] })],
    eyrie: [text('Too Big for a Bird', { says: 'It is made of ship\'s timbers, and it is a long way from here to a ship. There is an egg in it, and it is knocking. You knock back. There is a pause, and then it does it again, only differently, and rather pleased.', gives: [coins(0.7), luck([2, 'You take what is lying about, and leave it knocking.'], [1, 'It is not only the egg that has heard you.', foes(['@beast'], [coins(0.4)], 'You tuck the egg up again. It has stopped knocking. It is listening.')])] })],
    captive: [text('A Dragon\'s Maid in a Cage', { who: { name: 'Dragon\'s Maid', title: 'In a Cage', look: 'folk_huntress' }, says: '"I do her teeth," she says. "They wanted to know which ones are loose." She has told them the wrong ones. She counts out what she thinks that she is worth, and it is a good deal too little, and she tells you where not to go, and when.', gives: [coins(0.75), reveal(3, 1200)] })],
    bones: [text('One of the Small Ones', { says: 'It is as long as a barn, and it was a child: the bones have not grown together at the ends. Round it lie stones that somebody has brought from far away, blue ones, with their noses. There are nine that have come loose. You take one. You put it back. You take the coins that others have left.', gives: [coins(0.7)] })],
  },
});
