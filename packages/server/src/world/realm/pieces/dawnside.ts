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
}, () => across(place('muster_fields'), town('fairlode'), 150));

/** One previous owner. */
const NINE: Piece = meeting({
  roams: true, id: 'nine', title: 'One Owner, Size Nine', body: 'folk_peddler', name: 'A Man With a Pair of Boots', comes: 'A man with a pair of boots round his neck is looking at your feet, and coming nearer',
  opens: [['Don\'t tell me. Nine. I\'ve a nine.', 2600], ['One owner. He hardly walked in them. Well. He walked there.', 3600], ['There\'s a name inside. That scratches out.', 2800]],
  goes: 'He\'ll not be back for them, you know!', left: 'He is holding them up against the light.',
  stands: 'He is holding one of them out to you',
  stays: [['Put your hand in. Go on. That\'s wool, that is. Somebody\'s knitted him a sole.', 4200], ['Let me have that a minute.', 2600], ['They do tell you never to put your hand in. It\'s the first thing they tell you.', 4000], ['I\'ve gone off these. Here, that was for my dinner. I\'m not hungry.', 3600]],
  end: { good: 'He is walking back the way he came. He has the boots on his arm, like a child, and is not calling out anything.', bad: 'He will have sold them by tonight. It is a good size, nine.' }, share: 0.3, coins: 26,
}, () => across(town('dawnhold'), place('customs_house'), 240));

/** Three evenings a week one can have a thing seen to. It leaves a hole of the same shape. */
const CLARA: Piece = meeting({
  roams: true, id: 'clara', title: 'Such a Weight Off', body: 'merchant', name: 'A Gentleman, Perfectly Happy', comes: 'A gentleman without a hat is strolling towards you, and beaming',
  opens: [['Good evening! It is evening? I\'ve had such a weight taken off me.', 3600], ['I couldn\'t tell you what it was. That\'s the beauty of it.', 3200], ['I\'ve a ring on, do you see? I wonder whom that\'s about.', 3200]],
  goes: 'It can\'t have been anything important!', left: 'He is turning the ring round and round, and smiling.',
  stands: 'He is holding out his hand, to show you',
  stays: [['It won\'t come off. I must have had it on for years.', 3200], ['There\'s a name inside. "Clara." Well, that\'s pretty. Do we know a Clara?', 4000], ['I keep on laying two cups.', 3200], ['Would you hold this? I think that I\'m late for something.', 3400]],
  end: { good: 'He has stopped smiling. He is walking towards the town, and he is walking faster and faster.', bad: 'He has bowed to a gate. It is the third time today, and he has been introduced each time.' }, share: 0.3, coins: 40,
}, () => across(town('dawnhold'), place('cloister'), 330));

/** They hang those who go home, and are sick behind a tree. This one has found another way. */
const TRACE: Piece = meeting({
  roams: true, id: 'trace', title: 'No Trace', body: 'folk_corporal', name: 'A Man Looking for Somebody', comes: 'A soldier without a badge is coming towards you, and looks behind every tree on the way, twice',
  opens: [['Have you seen a man running? About my height.', 3000], ['In boots like these. Rather a face like mine.', 3000], ['I\'m to bring him in, you see. It\'s an order.', 2800]],
  goes: 'If you do see him, tell him that I went LEFT!', left: 'He has gone right.',
  stands: 'He has taken out a small book',
  stays: [['I\'ve been after him since Thursday. I\'m very thorough.', 3400], ['"No trace." I\'ve read it through several times. It\'s the best thing that I ever wrote.', 4000], ['If he\'d any sense he\'d be in Oxcombe by now, with his feet in a bucket.', 3800], ['Here. That\'s the reward. I don\'t think I ought to be the one who has it.', 3600]],
  end: { good: 'In his book it says that the man was last seen going the other way.', bad: 'He has put you down as a witness, name unknown, and very helpful.' }, share: 0.3, coins: 30,
}, () => across(town('long_quern'), place('long_leave'), 170));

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
}, () => across(town('the_drip'), place('bleachfields'), 210));

/** A colonel who has fallen gets a horse. He came by while it was being put up. */
const CHIN: Piece = meeting({
  roams: true, id: 'chin', title: 'It Is Very Like', body: 'folk_armorer', name: 'A Man With a Chisel', comes: 'A man with stone dust in his hair is walking round you, and looking at your chin', meant: (p) => here(p) && p.level >= 20,
  opens: [['Hold still. No. No, it was more like a boot.', 3000], ['I did the Colonel. On the horse. They wanted it by the Friday.', 3400], ['I\'d never seen him. I did the nose from a jug.', 2800]],
  goes: 'I\'d only the chin still to do! ONLY THE CHIN!', left: 'He is looking at a gatepost, from the side.',
  stands: 'He has put his chisel down',
  stays: [['I was up the ladder, and it was snowing. And he walks up, and looks at it, and he looks at me.', 4600], ['"It\'s very like," he says. And he went and knocked at the gate.', 3800], ['I heard him knock. I thought, I\'ll just finish the chin.', 3600], ['You have this. I do gravy boats now.', 2800]],
  end: { good: 'He says that he might do one more. A small one, of somebody knocking.', bad: 'He has told the next milestone that it is nearly right.' }, share: 0.3, coins: 28,
}, () => across(town('dawnhold'), place('terraces'), 260));

export const DAWNSIDE: readonly Piece[] = [ALOUD, NOON, ONION, LEFT, NINE, CLARA, TRACE, GOOSE, TREES, HEEL, CHIN];
