import { PLACES, type PlaceId } from '@frontier/shared';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Piece } from '../../vale/pieces.ts';
import { across, passing } from './passing.ts';
import { squareOf, type P } from './road.ts';

/**
 * Who comes up to one in Dawnreach, told like those of the Sallowfen (fenside.ts). Everybody here knows, and thinks that he is the only
 * one. None of them says it. One can stand still, and then they very nearly do. They go about, and look for whoever is on his own.
 */
const here = (p: PlayerEntity): boolean => p.level >= 18 && p.level <= 25;
/** They are met last: by then he knows what everybody knows. */
const late = (p: PlayerEntity): boolean => here(p) && p.level >= 22;
const town = (hub: string): P => squareOf('dawnreach', hub);
const place = (id: string): P => { const { x, z } = PLACES[`dawnreach:${id}` as PlaceId]; return { x, z }; };
const meeting = passing(here, 24);

/** Every letter there is says that they are well. */
const ALOUD: Piece = meeting({
  roams: true, id: 'aloud', title: 'Only the First Line', body: 'folk_farmer', name: 'An Old Man With a Letter', comes: 'An old man is coming towards you with a letter held out in front of him, the right way up, more or less',
  opens: [['You can read, can you? I\'ve not got my glasses.', 3000], ['I\'ve never had glasses. The woman next door does it for me, and she\'s away till Friday.', 4200], ['Only the first line. I can do the rest out of my head.', 3200]],
  goes: 'It\'s all right! I\'ll just look at it till Friday!', left: 'He is looking at it.',
  stands: 'He has put it into your hand. It is worn through where it folds',
  stays: [['That\'s the one where he\'s well. They\'re all the one where he\'s well.', 3800], ['What\'s it look like, the writing? Is it small?', 3200], ['He\'d a great big hand, my lad. Like a shovel. You could read it from the gate, if you could read.', 4600], ['Fold it up again for me. Where it goes. And you\'ve not said anything, have you? No.', 4000]],
  end: { good: 'He has put it back inside his hat. He has known it for three years, and now there are two of you.', bad: 'He will ask somebody else. He always asks for the first line.' }, share: 0.3, coins: 20,
}, () => across(town('fairlode'), place('letter_elm'), 186));

/** It is cried at noon, and somebody has to learn it. */
const NOON: Piece = meeting({
  roams: true, id: 'noon', title: 'As If One Were Holding It', body: 'folk_child', name: 'A Boy, Practising', comes: 'A boy is standing on the bank with his hands round his mouth, shouting at a field',
  opens: [['THE LINE HOLDS!', 2000], ['Was that loud? I\'m going to be crier. You\'ve got to say it as if it was you who was holding it.', 4400], ['Which line is it?', 2200]],
  goes: 'It DOES hold, doesn\'t it?', left: 'He is telling the next field.',
  stands: 'He has taken his hands down',
  stays: [['Miss Bray says that you mustn\'t think about it while you\'re shouting.', 3600], ['I did once. I went quiet in the middle.', 3000], ['And nobody looked up. I\'d sooner they had.', 3200], ['You can have one of these. They\'re for the throat. I don\'t think that it\'s my throat.', 3800]],
  end: { good: 'He is going home along the hedge. He is saying it over, in his ordinary voice, and it does not sound like the same thing.', bad: 'A long way behind you a field is being told that the line holds.' }, share: 0.3, coins: 18, goods: { potion: 1 },
}, () => across(town('fairlode'), place('burnt_farms'), 190));

/** Paper, payable upon victory. Everybody takes it, because everybody does. */
const ONION: Piece = meeting({
  roams: true, id: 'onion', title: 'One Onion, Upon Victory', body: 'folk_farmwife', name: 'A Woman With a Full Purse', comes: 'A woman is coming along with a purse so full of paper that it will not shut',
  opens: [['You couldn\'t change me this? One silver. Payable upon victory.', 3600], ['I\'ve a hundred and ten of them. I\'m really very well off.', 3200], ['I only want an onion.', 2200]],
  goes: 'Never mind! I\'ll wait for the victory! It can\'t be long!', left: 'She is counting them again.',
  stands: 'She has stopped counting',
  stays: [['The baker takes them. He gives them to the miller, and the miller gives them to me, for the washing.', 4600], ['And nobody\'s ever been the one who says no. I think about that, with one of them in my hand.', 4400], ['There. I\'ve torn it. Oh, that was lovely.', 3000], ['Here, you have it. I\'d got an onion all along.', 3000]],
  end: { good: 'There are two halves of a silver lying on the road. Nobody is going to pick them up.', bad: 'She has offered it to a milestone. It has not said no either.' }, share: 0.3, coins: 24,
}, () => across(town('long_quern'), place('hop_gardens'), 230));

/** The Corporal has only ever taught them the one. */
const LEFT: Piece = meeting({
  roams: true, id: 'left', title: 'He Only Taught Us the Left', body: 'hedge_strawman', name: 'Somebody Stiff', comes: 'Somebody is marching towards you, all by himself, with both arms straight out',
  opens: [['Left.', 1800], ['Left.', 1800], ['Left. He has only taught us the left.', 3400]],
  goes: 'Left. Left. Left.', left: 'He is going past again. It is a very wide circle.',
  stands: 'He has halted in front of you, and is waiting for the next word',
  stays: [['Right?', 2400], ['Oh.', 2000], ['Left. Right. Left.', 2600], ['It goes so much further.', 3400]],
  end: { good: 'He is marching away down the road in a perfectly straight line. One can see him for a very long time.', bad: 'In a quarter of an hour he will come by here again.' }, share: 0.3, coins: 12,
}, () => across(place('muster_fields'), place('hop_gardens'), 230));

/** One previous owner. */
const NINE: Piece = meeting({
  roams: true, id: 'nine', title: 'One Owner, Size Nine', body: 'folk_peddler', name: 'A Man With a Pair of Boots', comes: 'A man with a pair of boots round his neck is looking at your feet, and coming nearer',
  opens: [['Don\'t tell me. Nine. I\'ve a nine.', 2600], ['One owner. He hardly walked in them. Well. He walked there.', 3600], ['There\'s a name inside. That scratches out.', 2800]],
  goes: 'He\'ll not be back for them, you know!', left: 'He is holding them up against the light.',
  stands: 'He is holding one of them out to you',
  stays: [['Put your hand in. Go on. That\'s wool, that is. Somebody\'s knitted him a sole.', 4200], ['Let me have that a minute.', 2600], ['They do tell you never to put your hand in. It\'s the first thing they tell you.', 4000], ['I\'ve gone off these. Here, that was for my dinner. I\'m not hungry.', 3600]],
  end: { good: 'He is walking back the way he came. He has the boots on his arm, like a child, and is not calling out anything.', bad: 'He will have sold them by tonight. It is a good size, nine.' }, share: 0.3, coins: 26,
}, () => across(place('customs_house'), place('letter_elm'), 330));

/** Three evenings a week one can have a thing seen to. It leaves a hole of the same shape. */
const CLARA: Piece = meeting({
  roams: true, id: 'clara', title: 'Such a Weight Off', body: 'merchant', name: 'A Gentleman, Perfectly Happy', comes: 'A gentleman without a hat is strolling towards you, and beaming',
  opens: [['Good evening! It is evening? I\'ve had such a weight taken off me.', 3600], ['I couldn\'t tell you what it was. That\'s the beauty of it.', 3200], ['I\'ve a ring on, do you see? I wonder whom that\'s about.', 3200]],
  goes: 'It can\'t have been anything important!', left: 'He is turning the ring round and round, and smiling.',
  stands: 'He is holding out his hand, to show you',
  stays: [['It won\'t come off. I must have had it on for years.', 3200], ['There\'s a name inside. "Clara." Well, that\'s pretty. Do we know a Clara?', 4000], ['I keep on laying two cups.', 3200], ['Would you hold this? I think that I\'m late for something.', 3400]],
  end: { good: 'He has stopped smiling. He is walking towards the town, and he is walking faster and faster.', bad: 'He has bowed to a gate. It is the third time today, and he has been introduced each time.' }, share: 0.3, coins: 40,
}, () => across(place('cloister'), place('lampwater'), 215));

/** They hang those who go home, and are sick behind a tree. This one has found another way. */
const TRACE: Piece = meeting({
  roams: true, id: 'trace', title: 'No Trace', body: 'folk_corporal', name: 'A Man Looking for Somebody', comes: 'A soldier without a badge is coming towards you, and looks behind every tree on the way, twice',
  opens: [['Have you seen a man running? About my height.', 3000], ['In boots like these. Rather a face like mine.', 3000], ['I\'m to bring him in, you see. It\'s an order.', 2800]],
  goes: 'If you do see him, tell him that I went LEFT!', left: 'He has gone right.',
  stands: 'He has taken out a small book',
  stays: [['I\'ve been after him since Thursday. I\'m very thorough.', 3400], ['"No trace." I\'ve read it through several times. It\'s the best thing that I ever wrote.', 4000], ['If he\'d any sense he\'d be in Oxcombe by now, with his feet in a bucket.', 3800], ['Here. That\'s the reward. I don\'t think I ought to be the one who has it.', 3600]],
  end: { good: 'In his book it says that the man was last seen going the other way.', bad: 'He has put you down as a witness, name unknown, and very helpful.' }, share: 0.3, coins: 30,
}, () => across(place('hop_gardens'), place('long_leave'), 340));

/** They throw the lamps in when they are done with them, and what is in them is still in them. */
const GOOSE: Piece = meeting({
  roams: true, id: 'laughs', title: 'It Was at the Goose', body: 'folk_child', name: 'A Girl With a Lamp', comes: 'A girl is coming along the road very slowly, with both hands round a small light', meant: (p) => here(p) && p.level >= 20,
  opens: [['Don\'t BREATHE! You\'ll put her out!', 2600], ['It\'s my gran. I got her out of the lake. There\'s a bit in it where she laughs.', 4000], ['I\'ve got to get home with it before the oil\'s done.', 3000]],
  goes: 'You\'re making a WIND!', left: 'She is walking backwards now.',
  stands: 'You are standing between her and the wind',
  stays: [['Oh. That\'s better. You\'re ever so wide.', 2800], ['Now. Listen. There!', 3000], ['She never laughed at anybody. It was at the goose.', 3200], ['You have my bread. I can\'t eat and carry.', 3000]],
  end: { good: 'For a moment there was somebody laughing on this road who has not been on it for years.', bad: 'Far off a small light goes behind a hedge, and takes its time, and comes out on the other side.' }, share: 0.3, coins: 8, goods: { potion: 1 },
}, () => across(town('aldercote'), place('lampwater'), 170));

/** One could see the beacon from the whole city, before there were trees. */
const TREES: Piece = meeting({
  roams: true, id: 'poplars', title: 'In Front of Things', body: 'folk_warden', name: 'A Man With a Tape Measure', comes: 'A man is coming across the field, twelve feet at a time, and laying a tape along the ground', meant: (p) => here(p) && p.level >= 20,
  opens: [['Twelve foot from the last one. Mind your feet.', 2800], ['I put trees in front of things. They don\'t tell me what.', 3400], ['They come on carts, full-grown. You\'d be surprised what you can do overnight.', 3800]],
  goes: 'You want to see it in five years! You won\'t see a thing!', left: 'He is measuring the place where you stood.',
  stands: 'He has let the tape run back',
  stays: [['I did look, the once. I got up on the cart.', 3000], ['There\'s a hill behind there, with a sort of basket on it. And a man, waving.', 4000], ['I waved back. Well, you would.', 2800], ['Have a cutting. Put it in front of something.', 3000]],
  end: { good: 'He has left out one tree. He has measured the gap twice, and it is exactly as wide as a man who waves.', bad: 'Behind you there is a thump, and after a while another one, twelve feet nearer.' }, share: 0.3, coins: 22,
}, () => across(town('dawnhold'), place('beacon'), 380));

/** He writes such lovely letters. */
const HEEL: Piece = meeting({
  roams: true, id: 'heel', title: 'Not a Word About the Heel', body: 'folk_priestess', name: 'An Old Woman, Knitting', comes: 'An old woman is walking towards you and knitting, and has not once looked down',
  opens: [['Hold your foot up. No, the other one.', 2800], ['I do them all in nine. He\'s a nine. I expect he still is.', 3400], ['Two hundred and six pair. They go up with the cart on a Friday.', 3400]],
  goes: 'I\'ll do you a ten!', left: 'She has not dropped a stitch.',
  stands: 'She has come to the end of the row',
  stays: [['He writes me such a lovely letter, and never a word about the heel.', 3600], ['A new heel, I did him. He\'d have noticed. He\'d have told me it was wrong.', 4000], ['That\'s somebody who\'s not got them on, I said to the cat.', 3400], ['You take these. I\'d like to think of them on somebody.', 3400]],
  end: { good: 'They are a little too small. Behind you the needles have stopped, and it is very quiet.', bad: 'One can hear the needles for a good while. They never go any faster.' }, share: 0.3, coins: 10, goods: { potion: 1 },
}, () => across(place('bleachfields'), place('landings'), 160));

/** A colonel who has fallen gets a horse. He came by while it was being put up. */
const CHIN: Piece = meeting({
  roams: true, id: 'chin', title: 'It Is Very Like', body: 'folk_armorer', name: 'A Man With a Chisel', comes: 'A man with stone dust in his hair is walking round you, and looking at your chin', meant: (p) => here(p) && p.level >= 20,
  opens: [['Hold still. No. No, it was more like a boot.', 3000], ['I did the Colonel. On the horse. They wanted it by the Friday.', 3400], ['I\'d never seen him. I did the nose from a jug.', 2800]],
  goes: 'I\'d only the chin still to do! ONLY THE CHIN!', left: 'He is looking at a gatepost, from the side.',
  stands: 'He has put his chisel down',
  stays: [['I was up the ladder, and it was snowing. And he walks up, and looks at it, and he looks at me.', 4600], ['"It\'s very like," he says. And he went and knocked at the gate.', 3800], ['I heard him knock. I thought, I\'ll just finish the chin.', 3600], ['You have this. I do gravy boats now.', 2800]],
  end: { good: 'He says that he might do one more. A small one, of somebody knocking.', bad: 'He has told the next milestone that it is nearly right.' }, share: 0.3, coins: 28,
}, () => across(place('terraces'), place('slow_meadows'), 90));

/** Where there is one, there is something. */
const QUEUE: Piece = meeting({
  roams: true, id: 'queue', title: 'A Queue of One', body: 'folk_farmwife', name: 'A Woman With an Empty Basket', comes: 'A woman with an empty basket has seen you standing somewhere, and is walking faster',
  opens: [['Are you the end? Then I\'m behind you.', 2800], ['No, you don\'t ask what it\'s for. If you have to ask, there\'ll be none left.', 3800], ['I had a very good one on Tuesday. It was for a door.', 3200]],
  goes: 'It\'s MOVING! Keep together!', left: 'She has stayed where the front would be.',
  stands: 'She has put her basket down behind you, just touching',
  stays: [['My husband used to do the queues. He\'d a gift. He\'d stand, and people came.', 4000], ['I still leave a bit of room, in front. In case.', 3200], ['Well. If it\'s only you, then I\'m next.', 2800], ['Here, I\'ve had this in my pocket since the one for candles. One doesn\'t like to come away with nothing.', 4200]],
  end: { good: 'When you look round there are three of them, and the last one has asked her if she is the end.', bad: 'She is standing on the empty road, with a little room in front of her.' }, share: 0.3, coins: 16,
}, () => across(place('slow_meadows'), town('dawnhold'), 230));

/** They have had the skin for a bucket. */
const DRUM: Piece = meeting({
  roams: true, id: 'skin', title: 'Where It Ought to Be', body: 'folk_child', name: 'A Boy With Half a Drum', comes: 'A boy is marching along beside the road and beating on something that makes no sound',
  opens: [['It\'s got no skin. They\'ve had the skin, for a bucket.', 3200], ['I play it all the same. My dad says that you can hear where it ought to be.', 3800], ['That was the quick march. Did you like it?', 2800]],
  goes: 'This one\'s the RETREAT! It\'s much faster!', left: 'He is playing you out of sight.',
  stands: 'He has got his sticks up',
  stays: [['Listen.', 4200], ['That was the one for when they come home. It\'s got a hard bit in the middle.', 3600], ['I\'ve only ever done it by myself. You\'re not meant to cry, it\'s a jolly one.', 3800], ['You have this, it was in the drum. There\'s all sorts gets in, now.', 3400]],
  end: { good: 'He has begun it again from the beginning. One finds oneself walking in step.', bad: 'One cannot hear for how long he goes on.' }, share: 0.3, coins: 14,
}, () => across(place('burnt_farms'), place('long_leave'), 100));

/** One for each. They were ordered at the same time as the statue. */
const MEDAL: Piece = meeting({
  roams: true, id: 'medal', title: 'For Conspicuous Something', body: 'folk_carter', name: 'A Man With a Heavy Box', comes: 'A man is coming along the road with a box on his shoulder. It rings a little at every step',
  opens: [['Four thousand, one hundred and twelve. One each.', 3000], ['It says, for conspicuous. And then it\'s got wet.', 3000], ['There\'s an address on it. "The Line."', 2800]],
  goes: 'You\'re not one of them, are you? No. No.', left: 'He is asking a scarecrow to sign.',
  stands: 'He has put the box down, and is sitting on it',
  stays: [['I go up the road a bit further every week. They must be somewhere.', 3400], ['I tried it with one of them on. It doesn\'t feel like anything. It feels like a cold spoon.', 4200], ['Do you know what I think? I think that they\'d sooner have had the socks.', 3600], ['You have one. You\'re conspicuous.', 2800]],
  end: { good: 'He has left the box standing by the road, with the lid open. In the evening the crows come and look at themselves.', bad: 'One can hear him ringing for a long time, up the hill and then down.' }, share: 0.3, coins: 34,
}, () => across(town('aldercote'), place('beacon'), 230));

/** A very healthy town. In three years there has not been one. */
const SPADE: Piece = meeting({
  roams: true, id: 'spade', title: 'To Keep His Hand In', body: 'folk_miner', name: 'A Man With a Clean Spade', comes: 'A man with a very clean spade is coming towards you, looking at how long you are',
  opens: [['Four thousand gone to the war, and not one back to be buried. It\'s a very healthy war.', 4400], ['They\'ve got me on hedges.', 2400], ['I dug one all the same, to keep my hand in. It\'s a lovely one. You could come and look.', 4200]],
  goes: 'No hurry! There\'s NO hurry!', left: 'He is wiping the spade.',
  stands: 'He has leant on it',
  stays: [['I put a board up. I left the name off, there wasn\'t one.', 3400], ['And people have begun to put things on it. In the mornings. A sock. A pear.', 3800], ['There were eleven of them there on Sunday, and every one had only happened to be passing.', 4400], ['I shan\'t say anything. I\'ve put a bench.', 3200]],
  end: { good: 'He says that it wants to be a bit longer, now. He doesn\'t mean the hole.', bad: 'He has gone back to the hedges. He does them all six foot by two.' }, share: 0.3, coins: 20,
}, () => across(place('crown_hill'), place('the_chase'), 210));

/** Eleven miles, and she has got as far as here. */
const SWEEPS: Piece = meeting({
  roams: true, id: 'sweeps', title: 'As Far as Here', body: 'folk_priestess', name: 'A Woman Sweeping the Road', comes: 'A woman is sweeping the road. She has seen where you are going to tread',
  opens: [['Not there. I\'ve just done there.', 2600], ['He\'ll be tired. I don\'t want him having to step over things.', 3400], ['It\'s eleven miles, from the bridge. I\'ve got as far as here.', 3200]],
  goes: 'On the EDGE! Walk on the edge!', left: 'She is doing it again where you were.',
  stands: 'She has stopped, and is holding the broom the way one holds somebody\'s arm',
  stays: [['By the time I\'ve got to the end there\'s leaves again at the front.', 3400], ['The neighbours say, sit down, Marian. I say, and when he comes, and it isn\'t done?', 4200], ['I know. You needn\'t look at me. I do know.', 3000], ['You\'ve been standing on the one spot, so that it stays clean. That\'s nice. Nobody\'s thought of that.', 4400]],
  end: { good: 'She has turned the broom round, and is walking home on the clean side.', bad: 'It is a very good road, for as long as it is hers.' }, share: 0.3, coins: 12, goods: { potion: 1 },
}, () => across(town('dawnhold'), place('hop_gardens'), 300));

/** He used to say, not bad. */
const EXCELLENT: Piece = meeting({
  roams: true, id: 'excellent', title: 'Two Ls', body: 'folk_child', name: 'A Girl With a Slate', comes: 'A girl is walking towards you and writing on a slate, and has just missed a tree',
  opens: [['How do you spell "excellent"?', 2400], ['It\'s in all of my dad\'s letters. "The men are in excellent spirits." He used to say, not bad.', 4600], ['I\'m learning it so that I can write back.', 3000]],
  goes: 'Has it got TWO Ls?', left: 'She has written down that you did not know either.',
  stands: 'She is holding the slate up to you',
  stays: [['Two. I thought so. It looks better with two.', 2800], ['I\'ve got a list. "Excellent." "Accordingly." "I remain."', 3600], ['It\'s a funny word, that. You\'d think it would mean he\'d stayed.', 3800], ['You have the other chalk. When I know them all, he\'ll have nothing left to hide behind.', 4200]],
  end: { good: 'She has rubbed it all out, and has written "NOT BAD", very large. That she can spell.', bad: 'Some way on there is a tree with "EXELENT" on it, and then one with "EXCELENT".' }, share: 0.3, coins: 14,
}, () => across(town('long_quern'), place('letter_elm'), 450));

// ── Towards the end, for whoever has met the others ──────────────────────────────

/** His Sunday coat. It ought not to hang all the time. */
const COAT: Piece = meeting({
  roams: true, id: 'coat', title: 'It Likes the Air', body: 'folk_farmwife', name: 'A Woman With a Coat on Her Arm', comes: 'A woman is walking along the road, arm in arm with a man\'s coat', meant: late,
  opens: [['Mind his sleeve. Thank you.', 2400], ['It\'s his Sunday one. I take it out when it\'s dry. It likes the air.', 3600], ['We only go as far as the milestone.', 2600]],
  goes: 'He\'d have lifted his HAT to you!', left: 'She has turned its collar up against the wind.',
  stands: 'She has put the other sleeve through your arm',
  stays: [['You don\'t mind? He always had the outside. For the carts.', 3400], ['There. That\'s how it used to be, only louder.', 3200], ['I found a toffee in the pocket, at Easter. I put it back. He\'ll want it.', 4000], ['That\'s far enough. He\'s not got his boots on.', 3000]],
  end: { good: 'They have turned round at the milestone. From behind one would say that they had been married for years.', bad: 'She is telling it who that was.' }, share: 0.3, coins: 13,
}, () => across(town('aldercote'), town('dawnhold'), 115));

/** They set the whole spring at once, to save on the type. */
const GAZETTE: Piece = meeting({
  roams: true, id: 'gazette', title: 'All the Way to March', body: 'folk_child', name: 'A Girl With Too Many Papers', comes: 'A girl with a stack of papers up to her chin is feeling for the road with one foot', meant: late,
  opens: [['Paper! Do you want tomorrow\'s?', 2600], ['I\'ve got them up to March. They print them all at once now. It\'s the same type, they only change the day.', 4600], ['Don\'t tell. It\'s meant to be news.', 2600]],
  goes: 'The line HOLDS! On Tuesday as WELL!', left: 'She has dropped the second week of February.',
  stands: 'She is looking one out for you with her teeth',
  stays: [['That\'s Thursday. It\'s sunny, and it holds. Friday it rains, and it holds.', 3800], ['There\'s one with nothing on. The ninth of March. It\'s only got the date.', 3800], ['I asked the man. He said, somebody has to stop somewhere.', 3400], ['You have that one. I don\'t like carrying it.', 2800]],
  end: { good: 'You have a newspaper from next month. There is a great deal of room in it.', bad: 'In the ditch it is the twelfth of February, and the line holds.' }, share: 0.3, coins: 16,
}, () => across(town('dawnhold'), town('fairlode'), 110));

/** Four thousand, the same as last time. */
const SIZES: Piece = meeting({
  roams: true, id: 'sizes', title: 'The Same Sizes Again', body: 'folk_peddler', name: 'A Man With a Tape Round His Neck', comes: 'A man with a tape round his neck is coming towards you, and one can see him guessing your shoulders', meant: late,
  opens: [['Forty. No, don\'t breathe in. Forty-one.', 2800], ['They\'ve ordered again. Four thousand tunics, the same sizes as last time.', 3600], ['I said, wouldn\'t one want to ask them? They might have grown.', 3400]],
  goes: 'I\'ll put you down as a FORTY!', left: 'He has written it on his cuff.',
  stands: 'He has put the tape round you before you could say anything',
  stays: [['Arms up. We\'ve a good many forties. They\'ve not been collected.', 3600], ['They were very civil, at the Countinghouse. They said, just do the same again.', 3800], ['So I\'ve done them. And I\'ve sewn the pockets shut. I thought, then at least nobody has to go through them.', 4800], ['You\'ve a good back. Go home with it.', 3000]],
  end: { good: 'He has rolled up his tape. On his cuff there is a forty-one, with a line through it.', bad: 'Behind you somebody is measuring a gatepost, to calm himself.' }, share: 0.3, coins: 24,
}, () => across(town('dawnhold'), place('muster_fields'), 405));

/** It is to be tonight, and he has not found the first word yet. */
const KETTLE: Piece = meeting({
  roams: true, id: 'kettle', title: 'I Have Put the Kettle On', body: 'folk_carter', name: 'A Man Talking to a Hedge', comes: 'A man is standing before a hedge with his cap in his hands, and is telling it something', meant: late,
  opens: [['No. No, she\'d know from that.', 2600], ['I\'m going to say it to my wife. Tonight. That he isn\'t coming.', 3600], ['Would you be her? You needn\'t do anything. She\'d only be sitting.', 3600]],
  goes: 'You\'re right! It\'ll keep till tomorrow!', left: 'He has put his cap on, and taken it off again.',
  stands: 'He has turned round to you, and cannot find anywhere to put the cap',
  stays: [['"Margery." No. I never call her Margery. She\'d scream.', 3600], ['"I\'ve been thinking." No. She\'d scream at that as well.', 3400], ['"I\'ve put the kettle on."', 3000], ['That\'s it. That\'s all of it, isn\'t it? She\'ll look at me, and I shan\'t have to say the rest.', 4600]],
  end: { good: 'He is walking home, quickly, so as not to lose it. He is saying it under his breath, about the kettle.', bad: 'The hedge has heard it eleven times now. It is taking it well.' }, share: 0.35, coins: 15, goods: { stew: 1 },
}, () => across(town('fairlode'), town('dawnhold'), 265));

/** One long is, the line holds. Everybody sets his watch by it. */
const TWICE: Piece = meeting({
  roams: true, id: 'twice', title: 'Nobody Looked Up', body: 'folk_monk', name: 'A Bell-Ringer, Very Pale', comes: 'A man with a bell-rope still wound round his hand is coming towards you, looking behind him', meant: late,
  opens: [['Did you hear it? At noon? I rang it wrong.', 3000], ['One long, that\'s "The line holds." I gave them three short. That\'s the other one.', 4000], ['I\'ve wanted to for three years.', 2600]],
  goes: 'THREE short! And nobody looked UP!', left: 'He is winding the rope round the other hand.',
  stands: 'He is holding out the hand with the rope, to show you how it shakes',
  stays: [['I thought there\'d be running. I\'d packed a bag.', 3200], ['They put their watches right. By me. One lady said that it was nicer than the usual.', 4200], ['So either they don\'t know what it means. Or they do.', 3800], ['I\'ll do it again tomorrow. Slower.', 3000]],
  end: { good: 'He is going back. At noon tomorrow somebody will ring the truth over Dawnhold, a little slower, and everybody will put his watch right by it.', bad: 'He has a packed bag, and nobody is after him.' }, share: 0.35, coins: 21,
}, () => across(town('dawnhold'), place('bleachfields'), 130));

export const DAWNSIDE: readonly Piece[] = [ALOUD, NOON, ONION, LEFT, NINE, CLARA, TRACE, GOOSE, TREES, HEEL, CHIN, QUEUE, DRUM, MEDAL, SPADE, SWEEPS, EXCELLENT, COAT, GAZETTE, SIZES, KETTLE, TWICE];
