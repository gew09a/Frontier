import type { FindKindId, FindText } from '../types.ts';
import { across, aura, coins, foes, gear, goods, heal, hurt, lift, luck, may, reveal, text, throwDice } from '../write.ts';

/**
 * What is told where a country has nothing better of its own. Nothing in here may name a place: it is read from the
 * swamp to the glacier. The Host is everywhere, and so are its wagons.
 */
export const COMMON: Readonly<Partial<Record<FindKindId, readonly FindText[]>>> = {
  wagon: [
    text('Wagon With a White Hand', { says: 'The axle went, and they left it. Somebody with neat writing has chalked on the tailboard: "Load signed for, wagon not." Whoever came first took the flour. Whoever came second was in a hurry.' }),
    text('Tax Wagon', { says: 'Forty little sacks, each with the name of a village, all of them slit. The names have been crossed off in order. The last one is not crossed off, and there is something in it.' }),
    text('Boot Wagon', { says: 'Four hundred left boots for the Host. The right ones must have gone by another road, so that nobody would steal them. Somebody has tried anyway, and gone off with two.' }),
    text('Wagon Without Horses', { says: 'The traces are cut, not broken. Two of them took the horses and went home, and one sat down and wrote a report about it. The report is still here. So is his dinner money.' }),
    text('Pay Wagon, Empty', { says: 'An iron chest with its lid off, bolted to the floor. Under the boards is what always falls through the boards. It has been a bad road for a long time.' }),
  ],
  wreck: [
    text('Somebody\'s Boat', { says: 'She came in on her side. The name has been scraped off the stern, and not by a rock. In the locker is what they did not want anybody to find with them.' }),
    text('Broken Lighter', { says: 'A flat boat, for a load too heavy to row and too dear to leave. The load is gone. The tally book is not, and there is coin in the back of it, one for each lie.' }),
    text('Hull in the Reeds', { says: 'Birds have the front half. They have lined it with somebody\'s good shirt. The buttons are silver, and birds have no use for buttons.' }),
  ],
  courier: [
    text('Courier, Face Down', { says: 'He had the ash-grey sash and good boots, and somebody has the boots now. The letters are still in his coat. One gives the places where the road is watched, with little marks. One is to his mother.', gives: [coins(0.3), reveal(3, 1200)] }),
    text('Courier in a Ditch', { says: 'She got as far as this and sat down out of the wind. The satchel is locked and the key is round her neck, so that is all in order. She would have liked that said.', gives: [coins(0.35), reveal(2, 1200)] }),
    text('Courier With No Horse', { says: 'The bird on his chest is not in any hurry. In the satchel: a list of who is late with what, and by how much. You could post it. You could also light a fire with it, and forty people would sleep.', gives: [coins(0.4)] }),
    text('Two Couriers', { says: 'One was carrying the order, and the other was carrying the order that cancelled it. They met here. Whatever was in it, they both meant it.', gives: [coins(0.45), reveal(2, 1200)] }),
  ],
  hollow: [
    text('A Hole With a Lid', { says: 'Turf on a frame of sticks, and under it a box, and in the box what a careful person puts by for a bad year. By the look of the lid it has been a bad year for some time, and nobody came.', gives: [coins(0.35), gear('uncommon')] }),
    text('Fox\'s Pantry', { says: 'Three hens, a glove, a silver buckle and somebody\'s left ear. The fox is a collector. Behind it all is a box that no fox brought here.', gives: [coins(0.3), gear('uncommon')] }),
    text('Where the Bank Fell In', { says: 'The rain has opened the bank like a drawer. There is a chest in it, on its side, and roots have gone in at the keyhole and come out with a coin each.', gives: [coins(0.6)] }),
    text('Bottom of the Gully', { says: 'Everything that rolls comes to rest here: a wheel, a sheep, a man with a strongbox. The wheel is the only one still in one piece. The box is nearly.', gives: [coins(0.4), gear('uncommon')] }),
    text('Under the Overhang', { says: 'Somebody has slept here, and more than once. There is a shelf, and a candle end, and a tin with a picture of the sea on it. There is a name scratched on the tin. It has been scratched out, kindly.', gives: [coins(0.45)] }),
  ],
  cellar: [
    text('Nobody\'s Farm', { says: 'The white hand is on the gatepost, so that everybody knows it was done properly. Under the kitchen are the jars. They had labelled them for next winter.', gives: [coins(0.3), goods('potion', 1), gear('uncommon')] }),
    text('Farm With Its Door On', { says: 'The house is gone, and the door stands there shut, with the key in it. Whoever left was a tidy person. Down in the cellar there is a note: "Take what you need. Shut it after you."', gives: [coins(0.4), goods('stew', 2)] }),
    text('The Late Paid', { says: 'On what is left of the wall somebody has kept account in chalk: eleven quarters paid, one owed. In the cellar behind the turnips is the twelfth, counted out, in a stocking. They were two days late.', gives: [coins(0.8)] }),
  ],
  cache: [
    text('Forked Stick', { says: 'Two feet down, the spade says something other than earth. It is all there, and it is wrapped in a coat that somebody will have missed in the cold.', gives: [coins(0.9), gear('uncommon')] }),
    text('Rag on a Stick', { says: 'A pot with a slate on it. Under the slate a second slate, with one word on it: "Sorry." Whoever owed it has paid it. You are not who they meant, but nobody else came.', gives: [coins(0.8), gear('uncommon')] }),
    text('The Place With the Stick', { says: 'First a dead cat, to put people off. Then a layer of stones, to put people off. Then a good box. You have seen banks with less thought in them.', gives: [coins(1), gear('uncommon')] }),
  ],
  chart: [
    text('Bottle With a Paper in It', { text: 'On one side is a bill for nails. On the other, in the same hand, but shaking:\n\n"{way}. Where the ground looks as if it had been asked a question. I have put a stick. I could not carry it and her both."' }),
    text('Corner of a Map', { text: 'Somebody has torn a map in four, and this is the quarter that nobody would want. There is a cross on it, and beside the cross:\n\n"{way}. Not under the stone. Everybody looks under the stone."' }),
    text('Paper Under a Rock', { text: 'It is folded very small and it has been wet.\n\n"{way}. If you are Nell, take it all. If you are not Nell, take half, and may it stick to your hands."' }),
    text('Bottle, Corked and Waxed', { text: 'A child\'s writing, or a man\'s who learned late.\n\n"{way} is what my da berried. He said wait till they are gone. I am eleven now. It is a forky stick."' }),
  ],
  perch: [
    text('Lookout\'s Seat', { says: 'Somebody sat here all one summer to see who was coming. There is a box, a tin cup, and a hundred and four scratches in the rock. The last scratch is longer than the others.', gives: [coins(0.4), reveal(4, 1100)] }),
    text('Top of Everything', { says: 'It takes both hands to get up here, and somebody has carried a box. In it are a pipe, a good knife and a paper: "If you have climbed this, you have earned it. I only did it for a bet."', gives: [gear('uncommon'), coins(0.2)] }),
    text('Signal Post, Given Up', { says: 'A pole, a rag and a box with three coloured lamps, two of them broken. The orders are inside the lid. Red is for the Host. Green is for all clear. Green has never been lit.', gives: [coins(0.45), reveal(3, 1100)] }),
  ],
  raft: [
    text('Raft on a Rope', { says: 'It has been tied up by somebody who knew knots. On it a box, in the box dry straw, in the straw a bottle and a purse. It is not a boat, it is a cupboard. You have to be wet to think of that.', gives: [coins(0.5), goods('potion', 1)] }),
    text('Ferry for One', { says: 'Four logs and a chair. Under the chair is a strongbox with "Fares" on it. Not many people came this way, but they all paid.', gives: [coins(0.65)] }),
  ],
  bones: [
    text('Something Large', { says: 'Whatever it was, it lay down here because it was tired, and nothing in the country was big enough to argue. You work a tooth loose. It takes both hands and an apology.', gives: [coins(0.45)] }),
    text('Ribs Like a Roof', { says: 'People have sheltered under them, there are old fires. Somebody has hung a horseshoe on the third rib. In the eye there is a wren\'s nest, and beside the wren\'s nest, a purse. You leave the wren.', gives: [coins(0.4)] }),
  ],
  notice: [
    text('Post With a White Hand', {
      text: '"BY ORDER. All carts to be shown at the next post. All bread over two loaves to be shown at the next post. The next post has been moved. Not knowing where is no excuse."\n\nUnder it somebody has written, very small, "Try up your own nose."',
      choices: [
        may('Tear it down', 'It comes off in one piece, with the nails. It is a small thing. From the hedge somebody claps, twice, and stops.', [coins(0.2), luck([2, 'Nobody saw. It is surprising how good that feels.'], [1, 'Somebody saw.', foes(['@host', '@man'], [coins(0.4)], 'They had a pot of paste with them, and forty more of the same. That is forty that will not go up.')])], { note: 'They do not like it' }),
        may('Add something underneath', 'It takes a while to think of anything as good. You settle for a drawing.', [], { note: 'You have a nail and a moment' }),
      ],
    }),
    text('Reward Offered', {
      text: '"REWARD. For news of the persons below, who have left without leave." There are eleven names, and then "and a dog". The reward is written in a different ink, and has been made smaller twice.',
      choices: [
        may('Take it with you', 'Eleven people will not be read out by name today. You put it with the kindling. The dog\'s name was Marrow.', [coins(0.25)]),
        may('Learn the names', 'You say them over until you have them. If you meet one, you can tell them they were worth nine silver, and then six, and then four.', [reveal(2, 900)], { note: 'Somebody may be close by' }),
      ],
    }),
  ],
  shrine: [
    text('Wayside Shrine', { says: 'There is room for one knee. Somebody comes here every day: the lamp is filled, and the step has been swept, and they have left the broom for the next one.' }),
    text('Shrine to Nobody Now', { says: 'The face has worn off, and so has the name. People still stop. It is a relief, they will tell you, to talk to somebody who has forgotten as well.' }),
    text('Little House With a Light', { says: 'It is no bigger than a hen coop, and it has a roof, a door and a light. You find that you have been standing up very straight for some days. You stop.' }),
  ],
  spring: [
    text('The Good Water', { says: 'It comes out of the ground as cold as a key. There is a cup on a chain, and the chain has been mended with wire, with string, and with somebody\'s hair ribbon.' }),
    text('Where Everybody Drinks', { says: 'Deer, dogs, the Host, whoever it is that the Host is after: going by the mud, they all come here, and nobody has ever hurt anybody within twenty steps of it.' }),
  ],
  ribbons: [
    text('Ribbon Tree', {
      text: 'Every twig has a rag on it. One tears it off whatever one is wearing, ties it on, and says what one wants, not too loudly. Most of them want somebody back. One wants a better class of cheese.',
      choices: [
        may('Tie one on, and pay for it', 'You put the coin in the crack where the coins go. Then you say it. It sounds smaller out loud, and easier.', [luck([3, 'The wind goes through all of them at once, and round you.', aura('might')], [3, 'Nothing happens. You feel better, though, and that has to come from somewhere.', aura('barkskin')], [2, 'Your feet feel like somebody else\'s, somebody younger.', aura('swiftness')], [2, 'You sleep for a moment, standing up.', aura('rested')])], { costs: { coins: 0.15 }, again: 45 }),
        may('Read what the others wanted', '"Rain." "No more rain." "Let him be late and not dead." "Let it be a girl." "Let it not be his." You put them back the way they were.', [], { open: true }),
        may('Take the coins out of the crack', 'There are quite a few. They are all warm.', [coins(0.6), luck([1, 'Nobody sees you do it. The ribbons have all stopped moving.', aura('shaken')], [1, 'You walk off rather quickly. Nothing comes after you, and it takes its time about it.', hurt(0.25)])], { note: 'Nobody is looking' }),
      ],
    }),
  ],
  view: [
    text('Stones on a Hill', { says: 'Whoever comes up puts a stone on. From here one can see who is cooking and who is on fire, and it is good to know the difference before one goes down.' }),
    text('Seat With a View', { says: 'Somebody has carried a bench up here, all by themselves, going by the language carved on it. It was worth it.' }),
    text('The Long Look', { says: 'You can see the way you came, and that it was not the shortest. You can also see three or four things that nobody has told you about.' }),
    text('Pole on a Hill', { says: 'The rag has worn to threads, the pole leans, and the whole country lies there like something spilt. You mark down what is worth the walk.' }),
  ],
  idol: [
    text('Somebody Old', {
      text: 'It is squat, and it has been here longer than the road. In its lap is a bowl, and in the bowl are coins, a tooth and half a biscuit. The eyes have been rubbed shiny.',
      choices: [
        may('Put something in', 'The bowl is warmer than it ought to be. For a while afterwards you have the feeling of somebody large walking next to you.', [aura('barkskin')], { costs: { coins: 0.2 }, again: 60 }),
        may('Take what is in the bowl', 'It comes away easily. The tooth is still warm.', [coins(0.7), luck([2, 'You are twenty steps off when the braziers go out, both together.', aura('shaken'), hurt(0.3)], [1, 'Somebody has been waiting a long time for somebody to do that.', foes(['@dead', '@dead'], [coins(0.4)], 'They fall down like washing. In the bowl there is half a biscuit.')])], { note: 'It is looking' }),
        may('Leave the biscuit where it is', 'Somebody has little enough and gave half of it. You find you are not the kind of person who would. That is good to know.', [], { open: true }),
      ],
    }),
  ],
  well: [
    text('Dry Well', {
      text: 'The rope has been cut, and pulled up, and cut again shorter. It has been dry for years, by the smell. If you say something into it, it comes back a little later than it should.',
      choices: [
        may('Let the bucket down on your own rope', '', [luck([3, 'It comes up heavy. A boot, a kettle, and in the kettle what somebody threw down there the night the Host came.', coins(0.6)], [2, 'It comes up with a doll in it. You put the doll on the edge, where somebody can see it.', coins(0.1)], [2, 'It comes up too easily. Something has let itself be pulled.', foes(['@dead'], [coins(0.5), gear('uncommon')], 'It had been holding on to that for a long time. Now you are.')])]),
        may('Drop a stone and count', 'One. Two. Three. Then not a splash, but a sort of "Oh."', [], { open: true }),
      ],
    }),
  ],
  bell: [
    text('Alarm Bell', {
      text: 'A bell on a post, so that those behind the hill know that somebody has come over it. The clapper is tied up with a sock. Beside it, on a board: "Ring only for the Host. NOT for sheep. NOT for a bet. This means you, Aldwin."',
      choices: [
        may('Ring it, and see who comes', 'It is a great deal louder than one would think.', [foes(['@man', '@man', '@man'], [coins(0.8), gear('uncommon')], 'Those were not the ones the bell is for, but it did bring them. From over the hill somebody rings back, once. It sounds almost cheerful.')], { note: 'Somebody will' }),
        may('Leave the sock where it is', 'You check the knot. It is a good knot. It is a good sock as well.', [], { open: true }),
      ],
    }),
  ],
  snare: [
    text('Hare in a Snare', {
      text: 'She has stopped pulling. She looks at you as if you were weather.',
      choices: [
        may('Let her go', 'She goes without a word, and on the way she runs, for a second or so, straight at something in the grass. You would never have looked there.', [coins(0.3), reveal(2, 800)]),
        may('Wring her neck', 'Dinner. It is not a crime. You take the wire as well, it is good wire.', [goods('stew', 1), coins(0.1)]),
      ],
    }),
    text('Somebody Else\'s Foot', {
      text: 'It was set for a deer. It has got a man, by the boot. He has been here since yesterday and he has decided to be cheerful about it. "Do not mind me," he says. "I am only the one who put it there."',
      choices: [
        may('Open it', '"I always thought it was a cruel thing," he says, rubbing his ankle. "And now I know." He gives you what he has on him, and tells you where he has put the others.', [coins(0.35), reveal(2, 800)]),
        may('Ask what it is worth to him', 'He tells you. It is quite a lot, and he hands it over. He does not say thank you, and you notice.', [coins(0.7)]),
      ],
    }),
  ],
  bees: [
    text('Bee Tree', {
      text: 'One can hear it from the path: a trunk full of small people with one opinion. The honey has run down the bark on the sunny side.',
      choices: [
        may('Reach in', '', [luck([2, 'You get an arm in up to the elbow and out again before the news has gone round.', goods('@bees', 3)], [2, 'They do not discuss it.', goods('@bees', 2), hurt(0.25)])], { again: 25, note: 'They will notice' }),
        may('Smoke them first', 'It takes patience and a wet handful of grass. They become thoughtful, and you become somebody with honey.', [goods('@bees', 2)], { again: 25, costs: { copper: 20 }, note: 'Tinder and a rag' }),
      ],
    }),
    text('Hum in a Dead Trunk', {
      text: 'The tree died years ago, and it has never been so busy. They go in at a knot, one after the other, and each stops at the door for a moment, as if there were a mat.',
      choices: [
        may('Break a piece off', '', [luck([1, 'It is still warm, and it tastes of every field for a mile.', goods('@bees', 3)], [1, 'It tastes of every field for a mile, and they saw you.', goods('@bees', 2), hurt(0.25)])], { again: 25 }),
        may('Take only what has dripped', 'There is a dish of bark under it. Somebody comes here and does it properly. You take half of that.', [goods('@bees', 1)], { again: 25 }),
      ],
    }),
  ],
  den: [
    text('Den', { says: 'They did not collect it on purpose. It is what is left over when one has finished with a traveller.', gives: [coins(0.5), gear('uncommon')] }),
    text('Where It All Ends Up', { says: 'Buckles, boots, a drum, a wedding hat. At the bottom is somebody\'s strongbox, with tooth marks. They tried.', gives: [coins(0.6), gear('uncommon')] }),
    text('Gnawed Heap', { says: 'You go through it with a stick. There were at least five of them, and one was a tailor. He carried his savings where a tailor would.', gives: [coins(0.7)] }),
  ],
  bait: [
    text('Chest by the Road', { says: 'It is a nice chest. It is in a nice open place, with nobody near. You have just time to think that.', gives: [foes(['@man', '@man', '@man'], [coins(0.7), gear('uncommon')], 'There was something in it after all. They had got tired of carrying it about, and put in what they took from the last one who stopped.')] }),
    text('Cart With One Wheel', { says: 'The wheel is lying beside it, and the axle is greased. Nobody greases the axle of a cart that has broken down.', gives: [foes(['@man', '@man'], [coins(0.55), gear('uncommon')], 'The cart is a good cart. They must have pulled that wheel off every morning and put it back every night. People will work very hard at not working.')] }),
  ],
  mound: [
    text('Barrow', { says: 'The stone moves as if it had been waiting for somebody to ask.', gives: [foes(['@dead', '@dead'], [coins(0.5), gear('uncommon')], 'You put the stone back. You put it back quite hard.')] }),
    text('Low Door', { says: 'Whoever was buried here was short, or was meant to bow on the way in. Somebody inside gets up.', gives: [foes(['@dead'], [coins(0.4), gear('uncommon')], 'There were cups for two. Only one had been used. You leave the other.')] }),
  ],
  eyrie: [
    text('Nest', { says: 'Branches as thick as an arm, wool, half a harness. And under the shells, because something shiny is something shiny, a good handful of what people had in their pockets.', gives: [coins(0.45), luck([2, 'Nobody is at home.'], [1, 'Somebody comes home.', foes(['@beast'], [coins(0.3)], 'It was only defending the furniture.')])] }),
    text('Big Nest', { says: 'One egg, still warm. You look at the egg. You look at the sky. You take the ring that lies next to it, and leave the egg out of it.', gives: [coins(0.55)] }),
  ],
  captive: [
    text('Cage by a Fire', { who: { name: 'Somebody\'s Uncle', title: 'In a Cage', look: 'folk_farmer' }, says: '"They were going to send me to the works," he says, and gets out one leg at a time, like a man leaving a bath. "I said I had a bad back. They said, so had the last one." He gives you what he had in his shoe.', gives: [coins(0.6), reveal(2, 900)] }),
    text('Cage With a Smith in It', { who: { name: 'A Smith', title: 'In a Cage', look: 'folk_smith' }, says: '"I made that lock," she says. "I told them it was no good." She takes it with her, to make a better one, for somebody else. What was on the guards she says is yours.', gives: [coins(0.4), gear('uncommon')] }),
  ],
  mired: [
    text('Cart Up to the Axle', { who: { name: 'Carter', title: 'Stuck Since Morning', look: 'folk_carter' }, says: 'It comes out with a noise like a kiss. "I have been pushing since breakfast," he says. "I should have said, when you came, that the horse is asleep." He pays, and he also gives you the thing he was sitting on to think.', gives: [coins(0.55), goods('stew', 1)] }),
    text('Wagon Going Nowhere', { who: { name: 'Carter', title: 'Between Two Places', look: 'folk_carter' }, says: '"One, two," she says, and on three she gets up and it turns out that was the trouble. "You will not tell anybody," she says. It costs her a bit, and she thinks it is cheap.', gives: [coins(0.65)] }),
  ],
  hunt: [
    text('Two Hunters', {
      text: '"It went in there," says the one. "It came out again," says the other, and shows you the arm. "Three of us set out. We would sooner be three again when it comes back. You would get the skin. We only want to be able to say that it is dead."',
      who: { name: 'Hunter', title: 'Out of Arrows', look: 'folk_huntress' },
      choices: [may('Let it come', '"Here it is," says the one, in a small voice.', [foes(['@beast', '@beast'], [coins(0.8), gear('uncommon')], '"That was it," says the one. "That was two of it," says the other. They pay you like people who will sleep tonight.')], { note: 'It is not far' })],
      after: '"We are going home now," says the one. "In a moment," says the other.',
    }),
  ],
  quarrel: [
    text('Two People and a Goat', {
      text: 'She bought the goat from him. He had stolen the goat from her. Both of these are true, it turns out, and it is a matter of which came first. Both have hold of the goat. The goat has hold of a hat.',
      who: { name: 'Woman With a Rope', title: 'It Is Her Goat', look: 'folk_farmwife' },
      choices: [
        may('It is hers', 'She takes the goat and gives you the money she was going to pay for it. He takes back the hat. "It was a bad goat," he says, to nobody.', [coins(0.4)]),
        may('It is his', '"There is no justice," she says, "but at least it is quick." He pays you what he got for the goat. You have the feeling that this will go on when you have left.', [coins(0.4)]),
        may('Ask the goat', 'You let go of everything and stand back. The goat considers. It goes over to neither, eats the rope, and sets off up the road, and after a moment they both run after it together, shouting advice.', [coins(0.25), reveal(2, 900)]),
      ],
      after: 'They have worked it out. You would rather not know how.',
    }),
  ],
  riddle: [
    text('The Stone That Asks', {
      text: 'It has a mouth and no eyes. When you stand in front of it, it says, in a voice like a cellar:\n\n"I am bought by those who do not want me and used by those who never know it. What am I?"',
      choices: [
        may('A coffin', '"Yes," says the stone, and it sounds put out. Something slides open at the bottom. "They nearly always say a mother-in-law."', [coins(0.6), gear('uncommon')]),
        may('A debt', '"No," says the stone, with a good deal of satisfaction. "Though I like it." It says nothing more, and you hear something go click that will not open now.', [coins(0.1)]),
        may('A bell', '"No," says the stone. "What would that even mean?" You hear something go click that will not open now.', [coins(0.1)]),
      ],
      after: '"I only have the one," says the stone.',
    }),
  ],
  rope: [
    text('Basket on a Line', {
      text: 'A frame, a drum and an arm, and out from the arm a line, over the edge and away. There is a basket for one. A card is tied to the handle: "It holds. Do not look down. If you have looked down, do not tell the next person."',
      choices: [
        may('Get in', 'You do not look down. You look at the handle. It is a good handle.', [across], { open: true, again: 0, note: 'To the other end of the line' }),
        may('Look what others have left in it', 'A mitten, a button, some money, and a letter that begins: "In case I am wrong about the knot." It was a good knot.', [coins(0.35)]),
      ],
      after: 'It is swinging a little. Somebody has been across.',
    }),
    text('Somebody\'s Way Over', {
      text: 'The line has been mended in eleven places, with eleven different knots, and beside each of them there is a rag with a name on it, so that one knows whom to thank. The basket has a cushion.',
      choices: [
        may('Get in', 'You count the rags as you go by. You thank all of them.', [across], { open: true, again: 0, note: 'To the other end of the line' }),
        may('Mend the twelfth place', 'You had not seen it until you looked. It takes a good quarter of an hour. When you put up your own rag, you find that there is something wrapped in the one beside it, for whoever would be next.', [gear('uncommon')]),
      ],
      after: 'Twelve rags, and one of them is yours.',
    }),
    text('The Goat Lift', {
      text: 'It says "GOATS" on it. Under that it says "ONE AT A TIME". Under that, in other writing: "And people, if it is quiet." It is quiet.',
      choices: [
        may('Get in', 'It smells of goat. Halfway over you hear yourself bleat, only to see what it is like.', [across], { open: true, again: 0, note: 'To the other end of the line' }),
        may('Look under the straw', 'Whoever used to take the goats over had taken money for it, and had thought that nobody would ever put a hand in there.', [coins(0.5)]),
      ],
      after: 'There is fresh straw in it. You have not seen who does that.',
    }),
  ],
  dicer: [
    text('A Table by the Road', {
      text: '"Two each," he says. "High one takes it. A draw is mine, or how would I eat? I have never cheated anybody. I have never had to. People will do it all by themselves."',
      who: { name: 'Man With a Table', title: 'Two Dice Each', look: 'folk_peddler' },
      choices: [throwDice(20), throwDice(100), throwDice(500, 'Your mother would not like it')],
    }),
  ],
  drover: [
    text('Cart With Room on It', {
      text: '"I am going that way anyway," he says, and does not say which way. "I would sooner have somebody beside me who can hit things. You can put your feet on the turnips."',
      who: { name: 'Drover', title: 'Going That Way', look: 'folk_carter' },
      choices: [may('Ride along', 'You put your feet on the turnips.', [lift], { open: true, again: 0, note: 'To the nearest place with a roof' }), may('Ask what he has seen', '"I look at the horse," he says. "But the horse looks at everything." He tells you what the horse has looked at.', [reveal(3, 1100)])],
    }),
  ],
  runaway: [
    text('Somebody Under a Bank', {
      text: 'She holds a kitchen knife the wrong way round. When she sees that you have no white hand on you, she turns it round, and puts it away. "They came for my brother," she says, "and he was out. So they said I would do."',
      who: { name: 'Runaway', title: 'Not Here', look: 'folk_farmwife' },
      choices: [
        may('Give her something to eat', 'She eats it all and then says, "I should have saved some." She has nothing to give you, so she tells you what she has seen from down here. People do not look down. She has seen a good deal.', [reveal(4, 1100), coins(0.15)], { costs: { goods: { bread: 1 } }, note: 'A loaf' }),
        may('Give her money for the road', '"I will pay it back," she says, and asks your name, and writes it on her hand. You think she might, too.', [aura('rested')], { costs: { coins: 0.25 } }),
        may('Say you saw nobody', '"Thank you," says the bank.', [], { open: true }),
      ],
      after: 'There is nobody under the bank. The grass has been put back.',
    }),
  ],
  hermit: [
    text('Somebody Who Likes It Quiet', {
      text: '"I came out here to be alone," he says. "That was four years ago. You are the first one who has not asked me why. You were going to. I saw your mouth. Sit down, then."',
      who: { name: 'Hermit', title: 'By Choice, Mostly', look: 'folk_monk' },
      choices: [may('Sit by the fire for a while', 'He does not say another word, and nor do you. It is the best conversation you have had for weeks.', [heal, aura('rested')], { again: 30, open: true }), may('Ask what there is about here', '"There," he says, and points. "There. And there, but not after dark."', [reveal(4, 1200)])],
    }),
  ],
  tinker: [
    text('Pedlar\'s Fire', {
      text: '"I have a permit," he says at once, and then sees that you do not want it. "Sit. Look. Touching is free as well. I have been to every village from here to the sea, and I can tell you that they all say they have the worst mud."',
      who: { name: 'Pedlar', title: 'Pots, Pins, a Little of Everything', look: 'folk_peddler' },
      choices: [
        may('A draught for the road', '"Do not ask what is in it. I do not know what is in it. It works on the horse."', [goods('potion', 2)], { costs: { copper: 60 }, again: 20, open: true }),
        may('Whatever is under the blanket', '"I had that from a lady who had it from a man who had no more use for it," he says.', [gear('uncommon')], { costs: { coins: 0.9 }, note: 'Something to wear or to hit with' }),
        may('Ask for the news', '"There is always something," he says, and there is.', [reveal(4, 1300)], { costs: { copper: 15 } }),
      ],
    }),
  ],
  deserter: [
    text('Man Without a Sash', {
      text: 'There is a stripe on his chest, where the sun has not been. "I had a sash there," he says. "I was a quartermaster\'s clerk. I know what everything costs, and one morning I added it all up. Do you want to buy something?"',
      who: { name: 'Deserter', title: 'Formerly in Stores', look: 'folk_corporal' },
      choices: [
        may('Something of the Host\'s', '"Never worn," he says. "By anybody who lived. No, that was a joke. We used to make a lot of those."', [gear('uncommon')], { costs: { coins: 0.7 }, note: 'At a price that says he is hungry' }),
        may('What the officers drank', '"It is for wounds," he says. "They had a lot of headaches."', [goods('potion', 2)], { costs: { copper: 50 }, again: 30, open: true }),
        may('Where the stores are', 'He thinks about it for as long as it takes to be ashamed of having thought about it. Then he draws it in the ashes.', [reveal(4, 1300)], { note: 'He owes them nothing' }),
      ],
    }),
  ],
  grave: [
    text('A Grave With No Name', { text: 'Three stones and a stick across. Somebody has scratched on the stick: "He was walking home. We did not know him. He had a nice face."', gives: [coins(0.1)] }),
    text('Soldier\'s Grave', { text: 'There is a white hand on it, and somebody has gone over the hand with a knife and put a flower in, not badly. Underneath: "He was fifteen. He gave me his bread."', gives: [coins(0.1)] }),
    text('The Dog\'s Grave', { text: '"GOOD DOG." The letters are a foot high. Then, smaller, as if somebody had come back the next day: "Best dog."', gives: [coins(0.1)] }),
  ],
};
