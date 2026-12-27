import { PLACES, type PlaceId } from '@frontier/shared';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Piece } from '../../vale/pieces.ts';
import { across, passing } from './passing.ts';
import { squareOf, wayFrom, type P } from './road.ts';

/**
 * Who one meets on the way in and between the villages of the Sallowfen, told like those of the Elderwood (woodside.ts). Whatever comes
 * down belongs to whoever finds it, after a year and a day. All of them have found something, or lost it, or are looking at you to see which.
 */
const here = (p: PlayerEntity): boolean => p.level >= 11 && p.level <= 19;
const fen = (hub: string): P => squareOf('sallowfen', hub);
const place = (id: string): P => { const { x, z } = PLACES[`sallowfen:${id}` as PlaceId]; return { x, z }; };
const meeting = passing(here, 18);

// ── On the road in ──────────────────────────────────────────────────────────────

/** In the fen one is called after whatever came down the river on the day one was born. */
const NAME: Piece = meeting({
  id: 'name', title: 'Whatever Comes Down', body: 'folk_child', name: 'A Boy With a Net', comes: 'A boy with a net on a pole is running towards you, and looking at your pockets',
  opens: [['My sister\'s being born. I\'ve got to catch her name.', 3400], ['It\'s the first thing that comes down. There was a door, only we\'ve got a Halfdoor.', 4400], ['What have you got? Don\'t say an apple.', 2800]],
  goes: 'It\'ll have to be Puddle, then! That\'s YOUR fault!', left: 'He has gone back to look at the puddle.',
  stands: 'He is going through your pockets',
  stays: [['A bootlace! Wait there.', 2600], ['I threw it in up there, and I got it out down here. So it came down. You saw it come down.', 4800], ['Bootlace Cauldron. That\'s pretty, that is.', 3000]],
  end: { good: 'In Reedwick somebody has been named after your bootlace.', bad: 'Somewhere in Reedwick a very small person is called Puddle.' },
  share: 0.3, coins: 4,
}, () => wayFrom('sallowfen', fen('reedwick'), squareOf('hollowdown', 'high_fold'), 215));

// ── From Reedwick to the Drift ──────────────────────────────────────────────────

const CHAIR: Piece = meeting({
  id: 'chair', title: 'A Year and a Day', body: 'folk_farmer', name: 'A Man With a Chair', with: { body: 'carried_chair', ahead: 0.62, up: 0.5, down: true }, comes: 'A man is coming along the way with a chair held out in front of him',
  opens: [['It came down Tuesday. It\'s not mine for a year and a day.', 3600], ['If I put it down, somebody could find it.', 3000], ['You wouldn\'t sit on it for me? Sitting isn\'t finding.', 3400]],
  goes: 'No, you\'re right! I\'d only have had to ask you for it back!', left: 'He is changing arms.',
  stands: 'He has put it down behind you',
  stays: [['Ahh.', 2400], ['Three days. I\'ve had my dinner standing up with it.', 3400], ['That\'ll do. Up you get, before it starts to like you.', 3400], ['Here. The wife gave me that for Wednesday.', 3000]],
  end: { good: 'He has picked it up again. It is nobody\'s chair, and he takes very good care of it.', bad: 'Behind you somebody is standing quite still beside a chair.' },
  share: 0.3, coins: 6, goods: { stew: 1 },
}, () => across(fen('reedwick'), place('drift'), 170));

// ── From Reedwick out to the west ───────────────────────────────────────────────

/** The Dry Land Company sells by the acre. */
const ACRE: Piece = meeting({
  roams: true, id: 'acre', title: 'It Has an Aspect', body: 'folk_peddler', name: 'A Gentleman With a Mallet', comes: 'A gentleman with a mallet and a bundle of stakes is coming towards you, lifting his feet very high',
  opens: [['Mind the wall, please. You\'re in the parlour.', 3000], ['Eleven acres. Sold on Monday, to a gentleman in Dawnhold. He has seen a drawing.', 4200], ['The sea comes as far as the pantry. We put that it has an aspect.', 3800]],
  goes: 'Through the WALL! Well! One can have that moved!', left: 'He has moved the wall.',
  stands: 'He is looking at you as if you were furniture',
  stays: [['Would you stay like that? With your arms folded?', 3200], ['I only want to see somebody stand in it.', 3000], ['Nobody ever has. Thank you. One almost believes it oneself.', 3800]],
  end: { good: 'You have lived there for a quarter of a minute. He has put it down as two families.', bad: 'You have walked out through the parlour, and he has knocked in a stake behind you.' },
  share: 0.3, coins: 30,
}, () => across(fen('reedwick'), place('longreed'), 125));

// ── From Reedwick down to Hurry Bend ────────────────────────────────────────────

/** Two miles of mud that looks like one. In Mudhaven they have a way of crossing it. */
const BOARDS: Piece = meeting({
  roams: true, id: 'boards', title: 'Never Stop', body: 'folk_fisher', name: 'A Man With a Board on Each Foot', comes: 'A man with a board tied to each foot is coming over the wet, very fast',
  opens: [['Don\'t stop! You never want to stop, on this!', 3000], ['My uncle stopped. He\'d seen a nice bird.', 3200], ['We hang the washing on him. He was always a help.', 3400]],
  goes: 'That\'s it! That\'s the way! As if you owed it money!', left: 'He is very pleased with you.',
  stands: 'He is looking at your feet',
  stays: [['You\'ve stopped.', 2400], ['No, no. It suits you. Some people have the build for it.', 3600], ['I\'ll tell them you\'re here. There\'s always somebody with a line to hang.', 3800], ['Rub that on your knees, when they start to go cold.', 3400]],
  end: { good: 'You have lifted one foot, and then the other. They both came.', bad: 'He is out of sight. He has not stopped.' },
  share: 0.3, coins: 5, goods: { bark: 1 },
}, () => wayFrom('sallowfen', fen('reedwick'), fen('waiting'), 330));

// ── Between Longreed and the Bellwater ──────────────────────────────────────────────

/** Long before one is told who keeps what comes, and why. */
const TOES: Piece = meeting({
  roams: true, id: 'toes', title: 'Not Yet Collected', body: 'fen_hag', name: 'Somebody in a Clean Apron', comes: 'Somebody in a clean apron is coming up behind you. She leaves very long footprints', meant: (p) => here(p) && p.level >= 13,
  opens: [['Don\'t get up. Nobody ever has to get up.', 3000], ['One traveller. Brown, mostly. Some wear.', 3200], ['And has anybody lost you?', 2800]],
  goes: 'Not yet, then! I\'ll leave the line empty!', left: 'She has left the line empty.',
  stands: 'She is tying something to your sleeve',
  stays: [['Hold still. It\'s only string.', 2800], ['If they ask, I can say where I saw you. They do ask. It\'s mostly afterwards.', 4400], ['There\'s mud on your knee. No, leave it. That\'s how they\'ll know you.', 3800]],
  end: { good: 'There is a label on your sleeve. It says "Not yet", in a very tidy hand.', bad: 'Somewhere there is a list with you on it, and the line beside you is empty.' },
  share: 0.35, coins: 7, goods: { potion: 1 },
}, () => { const { x, z } = place('folly'); return { x: x - 110, z: z - 230 }; });

// ── From Hurry Bend to the Waiting ──────────────────────────────────────────────

const EARS: Piece = meeting({
  roams: true, id: 'ears', title: 'He Says It to Cows', body: 'folk_farmwife', name: 'A Woman With a Drawing', comes: 'A woman is coming towards you with a sheet of paper held flat against her',
  opens: [['Have you seen him? It isn\'t like. I can\'t do ears.', 3400], ['He\'d have said good morning to you. He says it to cows.', 3600]],
  goes: 'He\'s taller than that! I ran out of paper!', left: 'She has turned it over, with the face inwards.',
  stands: 'She is holding it up for you',
  stays: [['No.', 2800], ['No, well. You looked, though. Most people look at me.', 3800], ['That\'s eleven now who\'d know him if he came by. That\'s nearly a street.', 4400]],
  end: { good: 'You would know him now. The ears are very bad.', bad: 'Behind you somebody is asking the next one.' },
  share: 0.35, coins: 3, goods: { stew: 1 },
}, () => wayFrom('sallowfen', fen('waiting'), fen('reedwick'), 235));

// ── From Hurry Bend to the Posts ────────────────────────────────────────────────

/** Whoever is laid to keep gets a post, with his face on it. It is well to have thought about that before. */
const FACE: Piece = meeting({
  roams: true, id: 'face', title: 'A Tuesday One', body: 'folk_farmer', name: 'A Man Holding His Face Still', comes: 'A man is coming along the way with great care, as if he had something full to the brim',
  opens: [['Don\'t make me laugh. Is it a good one?', 3000], ['He\'s carving me at four. It\'ll be up there for good, so it ought to be a Tuesday one.', 4400], ['I\'ve had it since breakfast.', 2600]],
  goes: 'Now you\'ve made me LAUGH! Now I can start again!', left: 'He is starting again, with the eyebrows.',
  stands: 'He is waiting for you to say something',
  stays: [['Don\'t say that it\'s like my father.', 3200], ['It IS like my father.', 3000], ['Well. He\'s got the post next to it. It\'ll look tidy.', 3800], ['You have this. I shan\'t want it with that face.', 3200]],
  end: { good: 'There will be two of them side by side, with the same chin.', bad: 'He has gone by, very level, and has not looked round.' },
  share: 0.3, coins: 9, goods: { might: 1 },
}, () => across(place('posts'), place('hurry_bend'), 285));

// ── From the Waiting to the Keeping ─────────────────────────────────────────────

/** What comes is dried, and dusted, and put on a shelf. Now and then nobody has asked for it. */
const NEARLY: Piece = meeting({
  roams: true, id: 'nearly', title: 'Nearly', body: 'folk_fisher', name: 'A Man Who Has Been Kept', comes: 'A man is coming towards you, one step at a time. He has been dusted', meant: (p) => here(p) && p.level >= 14,
  opens: [['What day is it? No, that\'s no good. What YEAR?', 3400], ['I only fell in. She dried me, and I had a place on a shelf, between two clocks.', 4200], ['Neither of them went. It was ever so quiet.', 3200]],
  goes: 'As late as THAT? Then she\'ll have eaten without me!', left: 'He is counting it out on his fingers.',
  stands: 'He is showing you his label',
  stays: [['"Nearly." I\'ve thought about that a good deal.', 3600], ['She said, if nobody\'s asked by Thursday, I might as well go home.', 3800], ['Which way is it? No, don\'t tell me. Point.', 3400]],
  end: { good: 'You have pointed. He has thought about it, and gone the other way.', bad: 'He has stopped somebody else, and is asking for the year.' },
  share: 0.35, coins: 6, goods: { potion: 1 },
}, () => across(fen('waiting'), place('keeping'), 165));

// ── From the Bellwater to the Peat Landing ──────────────────────────────────────

const MAP: Piece = meeting({
  roams: true, id: 'map', title: 'All the Dry Bits', body: 'folk_peddler', name: 'A Man With a Map', comes: 'A man is hopping towards you from tussock to tussock, reading',
  opens: [['Stop there. According to this, you\'re standing in it.', 3400], ['I drew it myself. All the dry bits of the fen, on one sheet. It was a great deal of work.', 4200], ['I\'m sold out, down to the one.', 2600]],
  goes: 'That way\'s not ON it! Nobody\'s ever been THAT way!', left: 'He has made a small cross where you were.',
  stands: 'He has unfolded it for you',
  stays: [['There. You can see for yourself.', 2800], ['Yes. It\'s mostly the colour of the paper.', 3400], ['I\'ll put you in. "Person, standing." That\'s the third dry bit this year.', 4000]],
  end: { good: 'You are on the map now. There are three of you.', bad: 'He is standing in the wet, and comparing it.' },
  share: 0.3, coins: 12,
}, () => across(place('bellwater'), fen('peat_landing'), 235));

// ── From the Peat Landing to Mudhaven ───────────────────────────────────────────

const STRING: Piece = meeting({
  roams: true, id: 'string', title: 'The Other End', body: 'folk_corporal', name: 'A Man Tied to a String', comes: 'A man with a string round his middle is walking towards you. The string goes on behind him, out of sight',
  opens: [['Have you got the other end?', 2400], ['I hold this one. Somebody walks off with the other, and where he stops there\'s a street.', 4200], ['That was Monday.', 2200]],
  goes: 'If you trip over anything, pull TWICE!', left: 'He has given it a small tug, and is waiting.',
  stands: 'He is winding it in a little, so as not to be rude',
  stays: [['He\'d a sandwich with him. He wasn\'t going far.', 3400], ['Nobody\'s told me to stop, you see. It\'s all right. It\'s quite taut, some evenings.', 4400], ['Here. He\'d want you to have half of it.', 3000]],
  end: { good: 'Behind you the string has moved. It may have been the wind.', bad: 'He has gone on holding his end.' },
  share: 0.3, coins: 5, goods: { stew: 1 },
}, () => wayFrom('sallowfen', fen('peat_landing'), fen('mud'), 150));

// ── From the Give to the Folly ──────────────────────────────────────────────────

const PIANO: Piece = meeting({
  roams: true, id: 'piano', title: 'It Knows One Tune', body: 'folk_monk', name: 'A Man Who Is Humming', comes: 'Somebody is humming, a little flat, and it is coming nearer', meant: (p) => here(p) && p.level >= 13,
  opens: [['Do you play? No. Nobody plays.', 2800], ['There\'s a piano went by here in the spring. It was going by itself, with the waves.', 4000], ['I ran along the bank for a mile. It never got to the end of the tune. It went round the bend.', 4400]],
  goes: 'If you hear it, WRITE IT DOWN!', left: 'He has gone back to the place where it goes up.',
  stands: 'He is humming it to you',
  stays: [['Hm hm, hm, hm hm hm.', 3000], ['And then it ought to go down, you\'d think. Go on. What would you do?', 3800], ['No.', 2200], ['No, but that\'s closer than the priest.', 3200]],
  end: { good: 'You catch yourself at it for the rest of the afternoon. It does not go down.', bad: 'It can be heard for quite some time.' },
  share: 0.3, coins: 7, goods: { potion: 1 },
}, () => wayFrom('sallowfen', fen('mud'), fen('reedwick'), 640));

// ── From the Posts to the Stilts ────────────────────────────────────────────────

/** Long before anybody says what it is given for. */
const HAM: Piece = meeting({
  roams: true, id: 'ham', title: 'You Always Get a Ham', body: 'folk_farmwife', name: 'A Woman With Something Heavy', with: { body: 'seed_sack', ahead: 0.5, up: 0.62, down: true }, comes: 'A woman is coming along the way with something heavy in a clean cloth', meant: (p) => here(p) && p.level >= 14,
  opens: [['It\'s for the Cradles. At the Stilts.', 2800], ['You bring one round, when somebody\'s going to sea. It was my turn.', 3800], ['I\'m early. She\'s not gone yet. I thought, if I bring it now, I shan\'t have to look at the mother.', 5000]],
  goes: 'You haven\'t seen me! I haven\'t come yet!', left: 'She is walking more slowly.',
  stands: 'She has put it down, and is looking at it',
  stays: [['It\'s a good one. It\'s got cloves in.', 3000], ['We had one for my sister. I was seven. I had two slices.', 4200], ['I\'ve never told anybody that.', 3200]],
  end: { good: 'She has picked it up again, and turned round. You cannot see from here whether she is taking it home.', bad: 'She has got as far as the first rung, and is standing there with it.' },
  share: 0.35, coins: 4,
}, () => across(place('posts'), fen('ladders'), 330));

// ── From the Stilts to the Mouths ───────────────────────────────────────────────

const DRAW: Piece = meeting({
  id: 'draw', title: 'You Have to Wave', body: 'folk_child', name: 'A Girl With Her Fist Shut', comes: 'A small girl is running after you with something in her fist', meant: (p) => here(p) && p.level >= 15,
  opens: [['Pull one! You have to! Everybody else has gone in for their tea!', 3400], ['You\'re not allowed to look at my face.', 2800]],
  goes: 'You HAVE to! If nobody pulls, it\'s ME!', left: 'She is looking at what she has in her hand.',
  stands: 'She is holding out her fist, with four reeds sticking out of it',
  stays: [['It\'s short! You\'ve got the short one! You have to go to sea!', 3800], ['You have to pack, and then you have to wave, and we have to not cry.', 3800], ['You\'re doing it wrong. You\'re meant to say it\'s only luck.', 3800]],
  end: { good: 'She has let you off. She says that one can start again if somebody is new.', bad: 'Behind you somebody is counting very quickly.' },
  share: 0.35, coins: 2, goods: { stew: 1 },
}, () => across(fen('ladders'), place('hundred_mouths'), 262));

// ── From the Keeping to Old Reedwick ────────────────────────────────────────────

const GLOVE: Piece = meeting({
  roams: true, id: 'glove', title: 'I Do Not Think I Am a Glove', body: 'drowned', name: 'Somebody With a Label', comes: 'Somebody very wet is coming towards you, holding out a piece of card on a string. He does not seem to be angry', meant: (p) => here(p) && p.level >= 15,
  opens: [['Would you read me this. My eyes have gone.', 3400], ['The others have all got theirs. I put mine on in the dark.', 3600]],
  goes: 'It does not matter. I can ask somebody dry.', left: 'He is feeling along the edge of it with his thumb.',
  stands: 'He is holding it very close to you',
  stays: [['"Glove, left."', 2800], ['No. I do not think that I am a glove.', 3600], ['Then somewhere there is a glove which is "Man. Had been going home."', 4600], ['That would be me. Thank you. I will go and find it.', 3800]],
  end: { good: 'He has gone back towards the shelves, a good deal faster than he came.', bad: 'He has sat down, and is holding it up to the light.' },
  share: 0.35, coins: 14,
}, () => across(place('keeping'), place('old_reedwick'), 250));

// ── From the Stilts to the Millpool ─────────────────────────────────────────────

const SPOONS: Piece = meeting({
  id: 'spoons', title: 'A Year and a Day, on Thursday', body: 'folk_priestess', name: 'An Old Woman, Hurrying', comes: 'An old woman is hurrying along the bank with her shoes in her hand', meant: (p) => here(p) && p.level >= 14,
  opens: [['What\'s the date? Is it Thursday? Don\'t let it be Thursday.', 3600], ['It\'s only a spoon. It\'s got my mother\'s name on. I\'ve been meaning to ask for it all year.', 4200], ['On Thursday it goes to the mill.', 2600]],
  goes: 'I\'ll say you\'d have come WITH me!', left: 'She has put her shoes on, to be quicker, and taken them off again.',
  stands: 'She is getting her breath back',
  stays: [['One thinks there\'s time. One thinks it knows that one\'s coming.', 3800], ['What do you want back? No, don\'t tell me. Go and ask for it.', 4000], ['Right. I\'m going in there, and I\'m going to be ever so loud.', 3600]],
  end: { good: 'Somewhere over by the water somebody is being ever so loud.', bad: 'It is Wednesday. She will be told so at the door.' },
  share: 0.3, coins: 8, goods: { bark: 1 },
}, () => across(fen('ladders'), place('millpool'), 140));

// ── Whoever is on his own is looked for by these as well ─────────────────────────

/** One puts a candle in a loaf and sets it on the water, and it stops where somebody lies. */
const LOAF: Piece = meeting({
  roams: true, id: 'loaf', title: 'It Stops Where He Is', body: 'folk_child', name: 'A Girl Watching the Water', comes: 'A girl is running along beside you, and does not take her eyes off the water',
  opens: [['Don\'t talk to it. It\'s working.', 2600], ['It\'s a loaf, with a candle in. You put it on the water, and it stops where he is.', 4400], ['My mum says that it\'s only bread. She baked it, though.', 3200]],
  goes: 'If it stops by YOU, you\'ve got to shout!', left: 'She is running to keep up with it.',
  stands: 'She has stopped as well, and is holding on to your sleeve',
  stays: [['It\'s going round. It does that. It\'s thinking.', 3200], ['It\'s gone on! That\'s four days that it\'s gone on!', 3200], ['So he isn\'t here. That\'s good, isn\'t it? He could be anywhere!', 3600], ['You can have the other loaf. That one hasn\'t got a hole in.', 3200]],
  end: { good: 'One can see the light for a long way. It does not stop.', bad: 'Round the bend somebody small is shouting at a loaf to make up its mind.' }, share: 0.3, coins: 9, goods: { potion: 1 },
}, () => across(place('drift'), place('hurry_bend'), 210));

/** A cow that has gone in is not lost. One knows where she is. */
const COW: Piece = meeting({
  roams: true, id: 'cow', title: 'She Is a Bit Low at the Moment', body: 'folk_farmer', name: 'A Man With a Rope', comes: 'A man is coming towards you with a rope over his shoulder. The other end of it goes into the ground',
  opens: [['Mind where you tread. That\'s her.', 2800], ['She\'s a bit low at the moment. She\'ll be up by Thursday.', 3400], ['You don\'t want to pull. She doesn\'t care for being pulled.', 3200]],
  goes: 'Walk ROUND her!', left: 'He is telling somebody that it was only a stranger.',
  stands: 'He has put his ear to the rope',
  stays: [['There. You can feel her chewing.', 3000], ['The wife says I should cut it. She says, that\'s eleven weeks.', 3600], ['And every evening I give it a bit of a tug, and it gives a bit of a tug back.', 4000], ['You have the milk money. I shan\'t say what for.', 3000]],
  end: { good: 'The rope has moved. He says that this is what he has been telling everybody.', bad: 'Behind you he is letting out another yard.' }, share: 0.3, coins: 20,
}, () => across(place('stringtown'), fen('peat_landing'), 125));

/** He took ten over, and was careful about it. */
const COUNTS: Piece = meeting({
  roams: true, id: 'eleven', title: 'Ten, When I Set Out', body: 'folk_carter', name: 'A Man Who Is Counting', comes: 'A man is walking up and down on the bank, and pointing at places where nobody is standing', meant: (p) => here(p) && p.level >= 14,
  opens: [['Nine. Ten. Eleven.', 2400], ['I\'d ten when I set out. I took ten pennies.', 3000], ['No, it isn\'t you. I\'d counted before you came.', 3000]],
  goes: 'Then it\'s twelve! Now I\'ve got to do it all again!', left: 'He has begun again at one.',
  stands: 'He is pointing past you, one after the other',
  stays: [['Would you mind? If you all just say your names.', 3000], ['That was eleven. You heard that? The last one was a bit wet.', 3600], ['Well, I can\'t take him back. He\'s not paid. He\'s not been across.', 3800], ['Here. That\'s his penny, then. Somebody\'s got to have it.', 3200]],
  end: { good: 'There is one more in the grass than there was, a little way behind the others. He has been told that he may stay.', bad: 'Ten, says somebody behind you, very firmly. And after a while: eleven.' }, share: 0.3, coins: 11,
}, () => across(place('millpool'), place('old_reedwick'), 215));

/** She does not mean to be asked for next. */
const BACKWARDS: Piece = meeting({
  roams: true, id: 'backwards', title: 'If It Can\'t See Your Face', body: 'folk_farmwife', name: 'A Woman Walking Backwards', comes: 'A woman is coming towards you, backwards, with a basket on her head', meant: (p) => here(p) && p.level >= 15,
  opens: [['Is that north, where I\'m going? Say it quietly.', 3000], ['I don\'t turn my back on it. No. I don\'t turn my FACE to it. If it can\'t see your face it doesn\'t know who\'s gone by.', 5200], ['I\'ve three girls.', 2200]],
  goes: 'You\'re looking at it! Don\'t LOOK at it!', left: 'She has walked into a willow, and has begged its pardon.',
  stands: 'She has stopped, with her back to you',
  stays: [['Is it up? The light. You needn\'t say what you see. Just is it up.', 3600], ['My mother went forwards all her life. She\'d a lovely face.', 3400], ['I\'ve told them that it\'s a game. The little one\'s ever so good at it.', 3600], ['You\'d better have an egg. I can hear that you\'re thin.', 3000]],
  end: { good: 'She is walking on. For three steps she has turned round, and then she has remembered.', bad: 'She has gone by. She has never seen you, and will not know you again.' }, share: 0.3, coins: 14, goods: { potion: 1 },
}, () => across(place('standing_wood'), place('hundred_mouths'), 185));

/** The other one is in Skerrow. */
const OAR: Piece = meeting({
  roams: true, id: 'oar', title: 'Half of It', body: 'folk_fisher', name: 'A Man With One Oar', comes: 'A man with an oar over his shoulder is coming towards you, a little to the left, and a little to the left',
  opens: [['You\'ve not seen another of these?', 2600], ['They came down on the Monday, the both of them. I\'d the one, and I\'d nearly the other.', 4000], ['My brother-in-law has it. He says he\'s nearly got the one.', 3400]],
  goes: 'If he asks, I\'ve got BOTH!', left: 'He is going round you, in a bow.',
  stands: 'He has leant on it',
  stays: [['We\'d a boat, between us. It\'s his half that floats.', 3400], ['Eleven years he\'s not said a word to me. He waves. He\'s got to, he\'s only the one oar, he goes round.', 4800], ['I\'d give it him. I would. If he\'d come and ask for it.', 3600], ['Have that. I was going to buy a second one, and then where would we be?', 3800]],
  end: { good: 'He is standing on the bank, holding it up. A long way out somebody is going round and round, and has seen it.', bad: 'He will be back at this place in about twenty minutes.' }, share: 0.3, coins: 17,
}, () => { const { x, z } = place('longreed'); return { x: x - 40, z: z + 60 }; });

export const FENSIDE: readonly Piece[] = [NAME, CHAIR, ACRE, BOARDS, TOES, EARS, FACE, NEARLY, MAP, STRING, PIANO, HAM, DRAW, GLOVE, SPOONS, LOAF, COW, COUNTS, BACKWARDS, OAR];
