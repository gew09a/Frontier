import { aura, coins, foes, gear, heal, lore, may, reveal, text } from '../write.ts';

/** The Pale Waste: a kingdom under the ice which has not been told that it is over. The Host digs it up for the bone. */
export const PALEWASTE_FINDS = lore({
  region: 'palewaste',
  boons: ['blessed_long', 'barkskin', 'might'],
  sets: [
    {
      id: 'palewaste_etiquette', name: 'At Table With the King', kind: 'page',
      blurb: 'It is a book of manners, for young persons who were to be presented at court. The court is still sitting, and somebody has been adding rules. The pages have come up through the ice one at a time.',
      parts: [
        '"One does not sit before the King sits. The King has not sat down since the snow began. One stands."',
        '"One does not remark that the soup is cold."',
        '"One does not begin before the King begins. If one\'s neighbour should fall forward, one does not notice. One passes the salt round him."',
        '"One does not ask what the time is. It is dinner."',
        '"One does not look at the empty chair. It is not empty. She is late."',
        '"If one should be the last still able to leave, one folds one\'s napkin, bows to the King, and goes out backwards, and does not run until one has shut the door."',
      ],
      whole: 'There is a napkin in the back of the cover. It has been folded into a small boat. Somebody did shut the door, then, and had the time to do that.',
      gives: [coins(1.8), gear('rare', 'chest')],
    },
    {
      id: 'palewaste_miles', name: 'Milestones of the King\'s Road', kind: 'stone',
      blurb: 'The road is forty feet down. The Host has had a shaft dug to every milestone, to see whether there was gold in it, and has thrown the stones out on the snow.',
      parts: [
        '"TO THE CITY, NINE MILES. Good cheer, traveller."',
        '"TO THE CITY, SEVEN MILES. Mind the ice."',
        '"TO THE CITY, FIVE MILES. The inn is shut. We are sorry about that."',
        '"TO THE CITY, THREE MILES. Turn round, if you still can. The mason."',
        '"TO THE CITY." There is no number. Somebody has scratched in the ice on it with a nail: "I live here. Where was I to turn round to?"',
      ],
      whole: 'It is quite still. A long way below your feet you can hear, very faintly, plates.',
      gives: [coins(1.4), gear('rare', 'feet')],
    },
  ],
  yields: {
    herb: [{ id: 'ghostlichen', name: 'Ghost Lichen', desc: 'It grows a finger\'s breadth in a hundred years. You have just had two centuries off it.', worth: 136 }, { id: 'coldrose', name: 'Rime Rose', desc: 'It is only frost. But it has a smell.', worth: 142 }],
    ore: [{ id: 'kingsglass', name: 'King\'s Glass', desc: 'Ice so old that it has forgotten how one melts.', worth: 162 }, { id: 'coffinsilver', name: 'Coffin Silver', desc: 'Handles, mostly.', worth: 170 }],
    fishing: [{ id: 'blindhalibut', name: 'Blind Halibut', desc: 'It has got no eyes. It has never been told that it is dark.', worth: 66, eat: 0.85 }],
    bees: { id: 'tombhoney', name: 'Tomb Honey', desc: 'Nine hundred years old, and not a thing wrong with it. The bees are in there too.', worth: 106, eat: 0.85 },
    fruit: [{ id: 'iceapple', name: 'Glass Apples', desc: 'They have been hanging on the tree since the evening it began. They taste of that afternoon.', worth: 54, eat: 0.75 }],
  },
  beasts: {
    lord_chamberlain: { name: 'The Lord Chamberlain', title: 'You Are Not on the List', kind: 'caster', level: 40, body: 'wight', scale: 1.3, tint: ['#a9c4d8', 0.45], abilities: ['e_dread_bolt', 'e_frost_ring', 'e_grave_grasp'], school: 'frost', trophy: { name: 'The Guest List', desc: 'Four hundred names, all of them crossed off as "present".' } },
    kings_hound: { name: 'The King\'s Best Hound', title: 'Still Fetching', kind: 'swift', level: 42, body: 'snow_wolf', scale: 1.5, tint: ['#8fb0c8', 0.55], abilities: ['e_pounce', 'e_frost_ring', 'e_rend'], school: 'frost', trophy: { name: 'A Ball, Very Old', desc: 'He had kept it in his mouth the whole time. He put it down in front of you at the end.' } },
  },
  texts: {
    heart: [
      text('Row Seven', {
        place: 'kitchen_garden', thing: 'f_notice',
        text: 'The ridge of the glasshouse has come up like the back of a whale. Through the panes one can see the tops of canes, tied, and labels.\n\n"Row 7. Sown for the birthday. To be ready by six." Under it, in the same careful hand, a line for every year since. "Not yet." "Not yet." The last is from this spring, and the ink is still a little shiny.',
        choices: [
          may('Breathe on the glass', 'You make a hole as large as a hand. Something green is leaning against the other side of it. It has been leaning there for some time, on the off chance.', [aura('blessed_long'), heal]),
          may('Water row seven', 'You have a flask. It goes in through a broken pane and freezes on the way down, in the shape of pouring. "That will do nicely, thank you," says somebody, from under the bench.', [coins(0.6), aura('rested')]),
          may('Pull one up, to see', 'It is a very good carrot. It is nine hundred years old, and somebody has been counting on it.', [foes(['palewaste:footman', 'palewaste:footman'], [coins(1.1), gear('uncommon')], 'You put it back, and tread the earth down. The label says "Not yet." Now it says, "Nearly, and then somebody pulled it up."')], { note: 'One wants to know' }),
        ],
        after: 'There is a new line under row seven: "Watered." It has been underlined.',
      }),
      text('Warm to the Hand', {
        place: 'low_town', thing: 'f_basin',
        text: 'There are eleven chimneys, and ten of them are cold. This one is warm. There are rungs in it, and a basket on a string goes down, and by the basket stands a saucer with somebody\'s tip in it: a button, a bent pin, a compliment, written out.\n\nIt smells of rolls. "Forty feet," says the string, in knots, "and mind the cat."',
        choices: [
          may('Let the basket down', 'You put in a coin and wait. The string twitches twice. Up comes a roll, hot, in a napkin, and your coin, and a note. "We are quite all right for money. Is it still?"', [heal, aura('rested'), coins(0.3)]),
          may('Write back', 'You turn the note over and write, "Yes. Still. But it is a fine evening." It goes down. After a while the whole chimney hums, a sort of tune, and you can hear a broom keeping time.', [aura('blessed_long'), reveal(3, 900)]),
          may('Take the tips', 'It is not much. It is nine hundred years\' worth of not much.', [foes(['palewaste:shawl_ram', 'palewaste:unseated'], [coins(1.1), gear('uncommon')], 'It turns out that the compliment was the part they minded about. You put it back in the saucer, face up. "Best rolls in the kingdom." It has been signed by the King.')], { note: 'Nobody is looking' }),
        ],
        after: 'Two baskets stand by the chimney now. On one it says "Rolls," and on the other, "News."',
      }),
      text('On the Hook', {
        place: 'kings_road', thing: 'f_winch',
        text: 'They had it nearly out. A coach, with a crest on the door, up to the windows in the light, and then whoever was winding stopped winding. The handle has been tied off with a scarf.\n\nThe blinds are down. On the step is a pair of gloves, laid side by side. There is a list on the door in chalk: "7th bell, 8th bell, 9th bell, Presently."',
        choices: [
          may('Wind it up', 'It is easier than it looks. It has been wanting to come. When it swings clear the door opens by itself, and there is nobody in there, and a great smell of violets, and somebody thanks you, from the seat.', [coins(0.8), aura('blessed_long')]),
          may('Lift the blind', 'They are all still sitting there, four of them, with a rug over their knees. They had been told that it would be ten minutes.', [foes(['palewaste:court_archer', 'palewaste:lady_in_waiting'], [coins(1.2), gear('uncommon')], '"One doesn\'t," says the lady, "as a rule," and draws the blind down again. She has left her muff on the sill. It is meant, you think, as a tip.')], { note: 'It is only a blind' }),
          may('Let it down again', 'You undo the scarf. You let it go slowly, hand over hand, forty feet, until the wheels are on the road. Then you hear the horses start, all four of them, as if there had been a green light.', [reveal(4, 1200), gear('uncommon', 'neck')]),
        ],
        after: 'The hook is empty. The scarf hangs on the handle, washed.',
      }),
      text('Halt', {
        place: 'old_gate', thing: 'f_notice',
        text: 'The arch is so low now that one has to bend. "Halt," say the towers, the left one a little after the right. Between them stands a board, with a space for the password, and it is filled in every evening and wiped off every morning.\n\nThis morning somebody was called away. It still says it, quite clearly, in chalk. It is "snow."',
        choices: [
          may('Wipe it off', 'You use your sleeve. "Pass," says the right tower, after a long time. "Pass," says the left. You have the feeling that you have been let in somewhere, and that it will be remembered.', [aura('blessed_long'), coins(0.5)]),
          may('Say it aloud', 'The towers are very quiet. Then it begins, only over the gate, only a little, in large slow flakes. They have been waiting for somebody to say it properly.', [foes(['palewaste:small_delivery', 'palewaste:late_delivery'], [coins(1.2), gear('uncommon')], '"Sign here," said the last of it, as it came apart. There really is a slip. You have put it where nobody is going to find it.')], { note: 'It is only a word' }),
          may('Say "Halt" back', 'There is a pause. You can hear them turn it over. Nobody has ever said it to them. "We are," says the left one in the end. "We have been. Is that not right?" You tell them that it is quite right.', [aura('barkskin'), gear('uncommon', 'shoulders')]),
        ],
        after: 'The board says "Turnip." Somebody has drawn one, to make quite sure.',
      }),
      text('Two Hundred and Six', {
        place: 'shafts', thing: 'f_carved',
        text: 'Every shaft has a number on a board. This one has a derrick as well, and a bell, and a line of notches in the post, one for each man that went down and one for each that came up. There are more that came up.\n\nThe last notch is not cut. It has been bitten.',
        choices: [
          may('Count them again', 'You go over it with a thumbnail. Eleven down, twelve up. Then you see that the twelfth has a name scratched beside it, quite small and very polite. "Up to the Sill. Only looking."', [reveal(4, 1100), coins(0.4)]),
          may('Ring the bell', 'Somebody down there rings back. It takes you a moment to remember that nobody has been down there since Friday.', [foes(['palewaste:bone_buyer', 'palewaste:bone_slinger'], [coins(1.1), gear('uncommon')], 'They had kept a bucket each, for themselves. You tip it all back down the hole. It takes a long time to land, and when it does, somebody says "Thank you," in several voices.')], { note: 'It is what it is for' }),
          may('Fill it in', 'It is the best part of an hour\'s work, and nobody has asked you. When you stand up there is a man beside you with a shovel, who has done the other half. "Presently," he says, and shakes your hand.', [aura('rested'), coins(0.7)]),
        ],
        after: 'There are two hundred and five. Somebody has put a flower bed on this one. It is only stones, but laid out nicely.',
      }),
      text('The Mat', {
        place: 'cold_stairs', thing: 'f_basin',
        text: 'The door to the family is as high as a house and has an uncle on either side, asleep on his feet. It has been swept. There is a mat, and beside the mat a basin for one\'s boots, and a card on a little stand.\n\n"The family receives between four and five. Please speak up. Please do not mention the dinner. She was not asked."',
        choices: [
          may('Wipe your feet', 'You do it thoroughly, the left one too. High up in the door, a small window opens. You are looked at through a glass on a stick. "That one may stay," says an old voice, "until he slouches."', [aura('blessed_long'), aura('barkskin')]),
          may('Mention the dinner', 'You only said that it must have been lovely.', [foes(['palewaste:lady_in_waiting', 'palewaste:court_archer'], [coins(1.2), gear('rare')], '"I have never," says the door, "been so." There is a sort of sob in it. Then something is pushed out under it, wrapped in tissue: her present, for the birthday. She had bought it before she knew.')], { note: 'It slips out' }),
          may('Straighten the left uncle', 'He has slid down a little. You put your shoulder under his epaulette. He is no weight at all. "Much obliged," he says, without waking up, and there is a coin in your hand, warm, with a king on it whom nobody has ever heard of.', [coins(0.8), reveal(3, 900)]),
        ],
        after: 'There are two cards now. The second one says: "He does not slouch."',
      }),
      text('The Dormer', {
        place: 'iced_hall', thing: 'f_cairn',
        text: 'It is only the top of a window, and one has to kneel. There are candles in it. They burn from the wick up, and the smoke goes down.\n\nIf one puts one\'s hands round one\'s eyes one can see the backs of a great many chairs, and somebody at the far end who is just about to say something. The sill is worn. There are two hollows in it, for elbows.',
        choices: [
          may('Knock', 'You use one knuckle. Four hundred heads do not turn. But a very young footman in the corner looks up, and sees you, and moves his fingers, just at the height of his trouser seam. It is a wave.', [aura('blessed_long'), coins(0.4)]),
          may('Stay until he says it', 'You wait. Your breath freezes on the pane, and you wipe it, and wait. His mouth is open. It gets dark. He has not said it yet when you have to go, but you could swear that he had got a little further.', [aura('rested'), reveal(4, 1000)]),
          may('Open the window', 'A crack, you thought. For the air.', [foes(['palewaste:court_fiddle', 'palewaste:unseated'], [coins(1.2), gear('uncommon')], 'It was the draught that they minded, you gather. You shut it again and stuff your scarf along the bottom. From below somebody passes you up another, better one.')], { note: 'It must be close in there' }),
        ],
        after: 'There is a cushion on the sill now, with two hollows in it already.',
      }),
      text('The Other Half', {
        place: 'breaking_edge', thing: 'f_strongbox',
        text: 'It was a house for a family of six. Half of it went on a Tuesday. In the half that is left there is half a table, laid for three, half a stair, and on the wall a very good picture of a boat, or of the front of one.\n\nUnder the stairs is a box with a lid. "Things we shall want," it says. "Do not lose this."',
        choices: [
          may('Take it to them', 'They live behind the third hill now, in something round. The woman takes the box on her lap and does not open it. "That was his idea," she says. "He was in the other half." You stay to supper. There are six plates.', [aura('blessed_long'), coins(0.6)]),
          may('Open it', 'There is a cork in it, a whistle, and a drawing of all of them, on dry land.', [foes(['palewaste:edge_crab', 'palewaste:edge_crab'], [coins(1), gear('uncommon')], 'They had thought that it was their half. You blow the whistle once, over the edge, when it is quiet. You wait for a bit. It is only what one does.')], { note: 'It might be something that spoils' }),
          may('Sit down at the table', 'You take the place at the end, with nothing beyond it but the air. It is a wonderful view. A plate slides a hand\'s breadth, by itself, towards you, and stops at the very edge of the wood. You eat what there is. There is salt.', [heal, aura('rested')]),
        ],
        after: 'The box has gone. In its place lies the front of a boat, carved, with a string on it.',
      }),
      text('Wrapped Up', {
        place: 'long_silence', thing: 'f_bell',
        text: 'It is to be rung when it stops. They had it cast for that, eight hundred years ago, and it was hung in good time, so as to be ready.\n\nThe wind kept touching it. Every time it hummed they all ran out with no hats on. In the end they wrapped it in quilts and tied it up with cord, and a grandmother sat down in front of it. There is a cushion there still.',
        choices: [
          may('Take your turn on the cushion', 'You sit, and you listen. It is not nothing. If one listens for long enough one can hear each of them land, and that every one of them is sorry.', [aura('blessed_long'), reveal(3, 900)]),
          may('Put your hand in under the quilts', 'It is cold, and quite smooth. It is humming, so low that you only feel it in your teeth. It has been doing it all the time. It has only been trying not to be heard.', [aura('barkskin'), coins(0.5)]),
          may('Ring it', 'You only gave it one push. All along the hill doors open.', [foes(['palewaste:snow_bearer', 'palewaste:snow_caller'], [coins(1.3), gear('rare')], 'Then there were forty people in the snow, in their socks, looking up. You had to tell them. An old man patted your arm. "It did sound well, though," he said. "I had always wondered."')], { note: 'Somebody has to' }),
        ],
        after: 'There is one more quilt round it. Somebody has embroidered on it: "Soon."',
      }),
      text('The First Evening', {
        place: 'blue_wall', thing: 'f_page',
        text: 'It is all there, one year on top of the other, and one can read it like a book, from the bottom. At the very bottom there is a line as thin as a tablecloth, quite white. That is the first evening. That was only meant to be pretty.\n\nSomebody has made a notch in the ice beside it and put a lamp there. Under the lamp lies a page, pressed flat.',
        choices: [
          may('Read the page', '"It has begun! It is just as he said, like feathers. The children are out on the steps with their mouths open. We are to go in at eight. I must find my other shoe." You put it back. It is not the kind of thing one takes.', [reveal(5, 1500), aura('blessed_long')]),
          may('Put your tongue out', 'It is nine hundred years old. It tastes of evening, and a little of violets. For a moment you are about six, and it is the first time.', [heal, aura('rested')]),
          may('Cut a piece out of it', 'For the Purser it would be worth a month\'s pay. He has said so.', [foes(['palewaste:heavy_delivery'], [coins(1.4), gear('rare')], 'It came for the piece. You gave it back, and it fitted it in again, with a thumb as large as you are, and stroked it smooth.')], { note: 'Nobody would miss a hand\'s breadth' }),
        ],
        after: 'The lamp has fresh oil. Beside the page lies a shoe, the left one, very small in the heel.',
      }),
      text('The Light on the Stairs', {
        place: 'skylights', thing: 'f_cairn',
        text: 'It is the top of the tallest spire they had, and there is still a good hundred feet of it, up here, in the weather. At the top is a window, and the light is on. It has been on since six o\'clock.\n\nThat was so that she would see it from the road. On the stones at the bottom people have left things: a candle end, a lucifer, a very small bottle of oil.',
        choices: [
          may('Leave a candle', 'You have an end somewhere. You put it with the others. It takes a moment, and then the light up there goes a little yellower, as somebody does who has sat up straight again.', [aura('blessed_long'), coins(0.5)]),
          may('Climb to the window', 'You get halfway. There is a ledge, and on the ledge a boy of about ten, blue at the edges, in livery. "I trim it," he says. "It\'s my first evening." He asks you whether you have seen a coach.', [reveal(6, 1600), aura('rested')]),
          may('Shout up that she is coming', 'You do not know why you did that. All the way down, under the ice, four hundred chairs are pushed back.', [foes(['palewaste:unseated', 'palewaste:unseated'], [coins(1.3), gear('rare')], 'You said that you had made a mistake. It is the bravest thing you have done this year. They were very nice about it, the ones who were left.')], { note: 'Somebody has to say it' }),
        ],
        after: 'The light is on. There is a second one, lower down, for the stairs.',
      }),
      text('Homeward Bound', {
        place: 'frozen_quay', thing: 'f_bell',
        text: 'She is called the Homeward. Her sails are set, her gangway is down, her bell has been polished. She has not moved for nine hundred years, and there are fresh flowers in the captain\'s window, made of paper.\n\nThe luggage stands on the quay in rows. "All aboard at eight," says a slate by the bell. "Ladies first. Kindly do not all run to one side."',
        choices: [
          may('Ring for departure', 'Two and one. You had thought that you would feel silly. Then somebody on deck, whom you cannot see, says "Let go forrard," in a perfectly ordinary voice, and a rope drops at your feet.', [aura('blessed_long'), coins(0.6)]),
          may('Carry something up', 'You take the nearest, a hat box. There is a chalk cross on the deck for it. When you turn round to get the next there are nine people behind you, each with a trunk, and none of them casts much of a shadow. It is done in no time.', [aura('barkskin'), gear('uncommon', 'back')]),
          may('Go through the luggage', '"Not wanted on voyage," it says on the first.', [foes(['palewaste:late_delivery', 'palewaste:unseated'], [coins(1.2), gear('uncommon')], 'It was mostly presents. They had all bought something, at the last minute, for the people at home. You strap it shut again. It is years before you can look at a hat box.')], { note: 'They will hardly be needing it' }),
        ],
        after: 'The slate says: "Waiting for the tide." There is a chalk line beside it, and it has been moved up by an inch.',
      }),
      text('Two Names', {
        place: 'the_rows', thing: 'f_grave',
        text: 'Two stones, taller than a door, and they lean against each other like two people coming home. On each there are two names: who it is, and under it, in chalk, who is being him just now.\n\nOn the left one it says "A drummer." The chalk says "Dorcas, until Easter." On the right it says "A cook, we think." Under that there is nothing at all. It is raining a little on it, frozen.',
        choices: [
          may('Write your name', 'You take the chalk. For the rest of the day you catch yourself tasting the soup and reaching for the salt. It is not a bad thing to be, a cook. Somebody in there had been very worried about a sauce.', [aura('blessed_long'), heal]),
          may('Beat something for the drummer', 'You use two sticks, on your own knee. You are not good. Under your feet, after eight bars, somebody puts you right. "Dorcas rushes as well," he says.', [aura('barkskin'), coins(0.5)]),
          may('Look what is between them', 'There is a gap, at the bottom, as wide as an arm.', [foes(['palewaste:bone_buyer', 'palewaste:no_rations'], [coins(1.2), gear('uncommon')], '"They\'re only stock," he had said, holding his sack. There were two names on the sack as well. You take it round to Bonechapel, and they sit up with it all night.')], { note: 'Somebody has been digging' }),
        ],
        after: 'There are two names in chalk now. The new one is yours, and someone has added: "Very conscientious."',
      }),
      text('The Head of the Table', {
        place: 'other_table', thing: 'f_dice',
        text: 'He has had it built out of the others. There are chairs in it from a nursery, a chapel, two inns and a court of law, and it goes up and up, and at the top is a seat with a cushion, as large as a bed.\n\nEverybody walks round it at some distance. On the lowest rung hangs a tag. "For him, when he is brought. To be sat in once. Then to be entered as firewood. 4 cwt."',
        choices: [
          may('Take one out', 'It is a child\'s, painted blue, with a duck. You pull. The whole of it gives a creak, and thinks, and stays up. There is a village by the sea where somebody has been standing at breakfast for three years.', [aura('blessed_long'), gear('uncommon', 'legs')]),
          may('Loosen the right leg', 'You are not going to say what you did. It holds. It will hold anybody up to about the weight of a king.', [coins(0.8), reveal(3, 900)]),
          may('Sit in it', 'It is a long climb, and it is the best view in the whole waste. You can see every chair turning round to look.', [foes(['palewaste:no_rations', 'palewaste:no_rations'], [coins(1.3), gear('rare')], '"That was the once," said the one with the ledger, when he could speak. He struck it out. You had not known that one could be glad to see a thing entered as firewood.')], { note: 'Somebody has to try it' }),
        ],
        after: 'There is a gap in it, low down, in the shape of a duck. Nobody has dared to report it.',
      }),
      text('Ten Minutes to Six', {
        place: 'cold_miles', thing: 'f_strongbox',
        text: 'The step is down. The lamps are lit, on both sides, and they are the only warm thing for eleven miles. In the snow before the step is a shoe, and a yard further on the mark of a foot that did not have one.\n\nOn the seat lies a parcel, a rug, and a small clock, and it goes. It says ten to six. The coachman has got down, to see where she has got to. That is him, over there, under the drift.',
        choices: [
          may('Follow the prints', 'They stop, and go on, and stop. Each time they stop somebody has turned right round, with her arms out. You had been going to be sad about it. It does not seem to be that sort of track.', [reveal(5, 1500), aura('blessed_long')]),
          may('Put the clock on an hour', 'It strikes seven. Far away, under the ice, somebody stops in the middle of a waltz.', [foes(['palewaste:late_delivery', 'palewaste:small_delivery'], [coins(1.2), gear('uncommon')], 'You put it back to ten to six. It is what everybody would have wanted. You wind it, while you are at it.')], { note: 'She is going to be late' }),
          may('Brush off the coachman', 'Under the snow he has a red nose and a rug to himself. "She\'ll only be a minute, sir," he says. "She\'s never seen any." You give him what is left in your flask. He holds it up, to her health.', [aura('rested'), coins(0.5)]),
        ],
        after: 'The clock says ten to six. There is a second shoe now, beside the first, put straight.',
      }),
      text('Which Nut', {
        place: 'kings_teeth', thing: 'f_winch',
        text: 'They have carved him as they think he looked: a crown, a coat with buttons, and a jaw one could drive a cart through. There is a lever at the back. In Bonechapel they will tell you that the mountains are his teeth, and the gap is from a nut.\n\nThere is one lying in front of him, of stone, as large as a sheep. On it, in very small letters: "Go on, then."',
        choices: [
          may('Work the lever', 'It takes your whole weight. He opens, he shuts, and there is a crack that you can hear come back from nine mountains. The nut is quite whole. He has lost another tooth. You put it in your bag, for luck.', [aura('barkskin'), coins(0.7)]),
          may('Look in his mouth', 'It is dry in there, and somebody has been keeping things in it.', [foes(['palewaste:bone_buyer', 'palewaste:bald_skua'], [coins(1.2), gear('uncommon')], '"I was only going to have the one," he says, holding his jaw. It is a very good jaw. It is somebody else\'s.')], { note: 'He is wide open' }),
          may('Knock on the nut', 'It is hollow. You put your ear to it. A very old man, or a very small one, says "Occupied." You beg his pardon. Later you find that he has put a walnut in your hood, an ordinary one, and it is the best you have ever eaten.', [heal, aura('blessed_long')]),
        ],
        after: 'He is smiling, with one tooth less. In Bonechapel they have already begun to say that it was always like that.',
      }),
    ],
    wagon: [
      text('Bone Wagon', { says: 'It is stacked as one stacks firewood: long ones, short ones, round ones on top. There is an invoice. "Bone, sorted, for glue. E. Pell, Purser." You unload it. It takes the rest of the light. Nobody pays you, and there is money under the seat.' }),
      text('Wagon of Shovels', { says: 'They had sent four hundred shovels, and forty men. They thought that the men would last longer. There is a shovel standing upright in the snow for each of them, in a very straight row, and one more, a little apart, for whoever it was that put up the others.' }),
    ],
    courier: [text('Courier Who Was Received', { says: 'He had come with a letter for the commander, and took a wrong door in the ice. He is sitting very upright. Somebody has put a napkin round his neck. It says, "The Twentieth may be released." On the back, in an old-fashioned hand: "His Majesty regrets."', gives: [coins(0.65), reveal(3, 1300)] })],
    hollow: [text('Ballroom Ceiling', { says: 'You have come down through a crack, and are standing on a chandelier. Under the ice below you they are all still there, with one arm up. You move along it very quietly, and take what has been hung on the candle arms: gloves, a fan, a purse.', gives: [coins(0.6), gear('uncommon')] })],
    cellar: [text('The Baker\'s', { says: 'It was a shop. The bread is in the window and it is as hard as the window. Under the counter is the slate, with who owed what. The King is on it, for eleven buns. Somebody has been down since, and has paid for the buns.', gives: [coins(0.8)] })],
    perch: [text('Top of the Bell Tower', { says: 'It comes up to your knee. The rest of it is down there. One can put one\'s hand in at the window and touch the bell, and somebody has used it as a cupboard, because nobody rings it. You take out what is in there without a sound.', gives: [gear('uncommon'), coins(0.45)] })],
    view: [
      text('Over the Shelf', { says: 'Out there it stops, and there is a green line, and then the sea, quite black. A piece the size of a town comes off as you are watching. It is about as loud as somebody shutting a book in the next room.' }),
      text('Streets Under the Ice', { says: 'When the sun is low you can see them from here: a square, a fountain, two rows of trees, and people. You find yourself looking for a street with somewhere to stay in it. You mark it down instead.' }),
    ],
    shrine: [
      text('The Late Queen\'s Lamp', { says: 'She was late, they say, on the evening when it began. She was out on the road. There is a lamp in the snow here, and it is burning, with nobody near it. It is standing where one would put it for somebody who was late.' }),
      text('A Hand, Held Out', { says: 'It comes up out of the ice as far as the wrist. It is of marble, one is nearly sure of that. People shake it as they go by. It has become quite warm.' }),
    ],
    spring: [text('The One Warm Place', { says: 'Nobody knows why. It is as big as a room, and there is grass in it, and a chair. You sit down. You hear somebody humming, in the next room, as people do when they are laying a table.' })],
    notice: [text('Invitation', {
      text: '"The pleasure of your company is requested. Dinner. Tonight." It has been nailed to a post, by the feel of it about nine hundred years ago, and the ink is wet.',
      choices: [
        may('Decline, with thanks', 'You write it underneath, as nicely as you can. The ink goes in. After a moment there comes up, in the other hand: "Another time, then." There is something behind the board, for your trouble.', [coins(0.6), aura('blessed_long')]),
        may('Accept', 'You have barely written it. They come up out of the snow, three footmen, in step, with their gloves on, to show you to your place.', [foes(['@dead', '@dead', '@dead'], [coins(0.8), gear('uncommon')], 'Under the last of them there is a card, with your name on it, and a number: four hundred and one.')]),
      ],
    })],
    hermit: [
      text('The Man Who Reads to Them', {
        text: '"They have only the one book down there," he says, "and it is about forks." He is lying on his stomach on the ice with a lamp, reading aloud, straight down. He has got to chapter nine. "They like the sailor. When I stop, they knock."',
        who: { name: 'Wendell Oaks', title: 'He Has Got to Chapter Nine', look: 'folk_monk' },
        choices: [may('Read for a while', 'You do the sailor. You do him with a voice. When you have come to the end of the chapter there is a pause, and then, from below, all together, four hundred pairs of gloves.', [aura('blessed_long'), heal], { again: 30, open: true }), may('Ask what they say', 'He puts his ear down. "They say, mind the third step," he says. "And there is a purse behind the clock. And they would like to know how it ends." He knows how it ends. He does not want to tell them.', [coins(0.7)])],
      }),
    ],
    deserter: [text('Digger Who Stopped', {
      text: '"I got down to a window," he says. "I rubbed it with my sleeve. There was a boy on the other side, about so high, with his nose on the glass. He had been looking out." He has thrown his shovel a long way off. "I breathed on it," he says, "and he drew a horse."',
      who: { name: 'Digger Sorrel', title: 'It Was a Good Horse', look: 'folk_miner' },
      choices: [may('Buy what he had dug up before that', '"Take it," he says. "Give me something for it, so that it is a sale. I cannot take it back down, I would have to look at him."', [gear('uncommon')], { costs: { coins: 0.6 } }), may('Ask him to draw you the horse', 'He draws it on the back of a pay slip. It has five legs. On the other side, he says, is where the other shafts are. He fills them in, at night. There are a lot of them, and he has only got his hands.', [reveal(5, 1500), aura('blessed_long')])],
    })],
    quarrel: [text('Precedence', {
      text: 'There are two of them, and one hole in the ice with a ladder in it, and they have been standing in front of it since the kingdom ended. "After you," says the Duke. "After YOU," says the other Duke. There is a goat with them. It has been dead as long as they have and is just as bored.',
      who: { name: 'The Elder Duke', title: 'By Eleven Minutes', look: 'folk_reeve' },
      choices: [
        may('By age', '"Eleven minutes," says the Elder Duke, and bows, and goes down. "He never could wait," says the Younger to you, wiping his eye. He gives you what he had meant to tip the footman.', [coins(0.6)]),
        may('Both together', 'It is not a wide ladder. You hear them all the way down: "Your elbow." "YOUR elbow." You have not often heard two people so happy. The hat that has been left up here is full of money.', [coins(0.7)]),
        may('The goat first', 'They look at each other. "It does have a title," says the Elder. "From our grandfather," says the Younger. It goes down like a bishop.', [coins(0.55), aura('blessed_long')]),
      ],
      after: 'There is nobody at the ladder now. From below there comes the sound of a chair being pulled out.',
    })],
    riddle: [text('The Footman', {
      text: 'He is standing by a door, and there is no wall. He has frost on his eyebrows. "One must ask," he says, "I am so sorry. It is only a form."\n\n"Everybody comes to me in the end, and nobody hurries. I set a place for kings, and for their cooks, and I have never sent a bill."',
      choices: [
        may('Death', '"Not tonight, though," he says at once, and he looks you over, and you would say that he is relieved. He gives you back your coat. You had not been wearing one. There is something in the pocket.', [coins(0.75), gear('uncommon')]),
        may('The King', '"He sends bills," says the footman.', [coins(0.2)]),
        may('Dinner', 'He consults his list. "So it is," he says, "but they do hurry for that."', [coins(0.2)]),
      ],
      after: '"We have your name," he says. "There is no hurry whatever."',
    })],
    grave: [text('Digger, Twentieth Company', { text: 'It is a shovel, and a bit of board. "HE ASKED IF WE COULD GO HOME. HE WAS TOLD: PRESENTLY." The date is six years ago.', kin: { who: 'gloamwood:elke', word: 'Presently. Yes. That is what they always said, and he used to do it for us, at table, with the voice. "Presently!" The children fell off their chairs.\n\nI plant things in the dark, and they tell me that they will not come up. I say: presently. I did not know that I had that from him until you stood there and said it.\n\nTake this. And if you go by there again, put a turnip on it. He could not bear flowers.' } })],
    idol: [text('A Throne, Out of Doors', {
      text: 'It has come up through the ice all by itself, and it is quite empty, and round it in the snow there are knee prints. There is a cushion on it, and on the cushion a plate, and on the plate there is money.',
      choices: [
        may('Kneel, and add to it', 'You hear, right by your ear, somebody say something pleasant about you to somebody else.', [aura('blessed_long')], { costs: { coins: 0.25 }, again: 60 }),
        may('Sit down on it', 'It fits rather well. For as long as you sit there you know the name of every single person under the ice. Then you get up, very quickly, and you have only kept the one.', [gear('uncommon'), aura('shaken')]),
        may('Take the plate', '"One does not," says somebody. You hear chairs.', [coins(1), foes(['@dead', '@dead'], [coins(0.4)], 'You have got the plate. It is a very fine one. It has always just been washed.')]),
      ],
    })],
    beast: [text('The Lord Chamberlain', { foe: 'palewaste:f_lord_chamberlain', says: 'He strikes the ice three times with his staff, and announces himself, and goes. He had been turning people away from that door for nine hundred years. The coats that they left with him are all here.', gives: [gear('rare'), coins(0.55)] }), text('The King\'s Best Hound', { foe: 'palewaste:f_kings_hound', says: 'He puts something down at your feet, and looks at you, and then at it, and then at you. You throw it. He goes after it, over the ice, a long way, until you cannot see him any more. In the snow where he had been lying is everything else that he had fetched.', gives: [gear('rare'), coins(0.55)] })],
    captive: [text('A Grave Keeper in a Cage', { who: { name: 'Grave Keeper', title: 'In a Cage', look: 'folk_monk' }, says: '"They had no idea whom they were digging up," he says. "I told them the names. All of them, every time, one after another, until they put me in here." He is hoarse. He has got one more in his hand, on a brass plate, and says it to you, and then he can stop.', gives: [coins(0.7), reveal(3, 1200)] })],
    bones: [text('Whale, on Dry Land', { says: 'The sea must have been here, or else the whale had wished to be presented. There is a sash round it, blue, with a star. You take a tooth, and you straighten the sash.', gives: [coins(0.6)] })],
  },
});
