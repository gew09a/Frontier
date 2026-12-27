import { PEOPLE, PLACES, planOf, type PersonId, type PlaceId } from '@frontier/shared';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Piece } from '../../vale/pieces.ts';
import { passing } from './passing.ts';
import { squareOf, type P } from './road.ts';

/**
 * Who comes up to one before the White Ewe, and in the second half of Hollowdown, along the river and beyond it: between the town and the mills, on the way to the
 * bend, in the bed the river has left, and before the abbey. Told like the ones on the roads of the first half (roadside.ts).
 */
const here = (p: PlayerEntity): boolean => p.level >= 9 && p.level <= 20;
const passes = passing(here, 15);
const place = (id: string): P => PLACES[`hollowdown:${id}` as PlaceId];
const person = (id: string): P => planOf('hollowdown')!.people.get(`hollowdown:${id}` as PersonId) ?? PEOPLE[`hollowdown:${id}` as PersonId];

/** They mow round her every night, and have never once seen her (underfold.ts). This one has come up to look. */
const SHIFT: Piece = passes({
  id: 'shift', title: 'By Daylight', body: 'folk_farmer', name: 'Somebody White With Chalk', comes: 'Somebody has come up out of the ground, and is holding both hands over his eyes',
  opens: [['Is it always as LOUD as this?', 2600], ['The light, I mean.', 2000], ['I only came up to have a look at her.', 2600]],
  goes: 'I\'ll go back down, then! It was only to look!', left: 'He is feeling his way back along the bank.',
  stands: 'He has taken one hand away', stays: [['She\'s got LEGS.', 2600], ['Thirty years I\'ve cut round her, and nobody\'s ever said. We only see the edge.', 4000], ['They told me that it was a pig.', 2800]],
  end: { good: 'He has walked the whole way round her on tiptoe. He thinks she is a very good sheep.', bad: 'Down there they will ask him, and he will say that it was too bright to tell.' }, share: 0.3, coins: 9,
}, () => { const a = person('frye'), b = place('white_ewe'); return { x: a.x + (b.x - a.x) * 0.42, z: a.z + (b.z - a.z) * 0.42 }; });

/** Everybody up there counts, and this one drops off over it. */
const SEVEN: Piece = passes({
  id: 'seven', title: 'As Far as Seven', body: 'folk_farmer', name: 'A Shepherd, Yawning', comes: 'A man with a crook is coming towards you, and his eyes are nearly shut',
  opens: [['Don\'t mind me. I\'m counting.', 2400], ['Yan. Tan. Tethera. Methera. Pip.', 3000], ['I never get past seven. I go right off.', 2800]],
  goes: 'Sethera! No! I\'m awake! I was only resting them!', left: 'Behind you somebody has gone to sleep on his feet, leaning on a crook.',
  stands: 'He has taken hold of your sleeve', stays: [['I\'ll hold on to you. If I start to lean, step aside.', 3200], ['Hovera. Dovera. DEK.', 3000], ['Ten! I\'ve had TEN of them, all this time!', 2800]],
  end: { good: 'He has gone to tell the other three.', bad: 'It is seven, as far as anybody up there knows.' }, share: 0.3, coins: 10, goods: { bread: 1 },
}, () => { const a = person('frye'), b = person('perkin'); return { x: a.x + (b.x - a.x) * 0.47, z: a.z + (b.z - a.z) * 0.47 }; });

/** Three mills, and not one turning. He has bread to answer for all the same. */
const FLOUR: Piece = passes({
  id: 'flour', title: 'It Is Sand', body: 'folk_farmer', name: 'A Miller, at Night', comes: 'Somebody with a sack on his shoulder has seen you, and would rather he had not',
  with: { body: 'seed_sack', ahead: 0.55, up: 0.5, down: true },
  opens: [['You\'ve not seen me.', 2200], ['This is flour. From Dawnhold.', 2600], ['And I\'m a MILLER.', 2200]],
  goes: 'It\'s sand! If anybody asks you, it\'s sand!', left: 'He is telling a hedge that it is sand.',
  stands: 'He has put the sack down. It is quite a small sack', stays: [['Three wheels, and I buy it in. I rub a bit of my own dust on the bag.', 3800], ['My wife says that it\'s better than mine ever was. I\'ve not told her.', 3600], ['If you do get them turning, would you do it quietly? I should like to be found at it.', 3800]],
  end: { good: 'He has gone home the back way, whistling like somebody who has ground it himself.', bad: 'He has said it to the next one as well, before they had asked.' }, share: 0.3, coins: 16, goods: { bread: 2 },
}, () => { const a = place('millrace'), b = squareOf('hollowdown', 'staithe'); return { x: a.x + (b.x - a.x) * 0.55, z: a.z + (b.z - a.z) * 0.55 }; });

/** What comes down does not come down in twos. */
const PAIRS: Piece = passes({
  id: 'pairs', title: 'Forty-Three', body: 'folk_child', name: 'A Girl With a Shoe', comes: 'A girl is running along the bank towards you. She is holding up one shoe',
  opens: [['What size are you?', 2200], ['They come down one at a time. I put them in twos.', 3200], ['I\'ve got forty-three. So that\'s somebody.', 3000]],
  goes: 'It\'s all right! You\'d have noticed, if it was yours!', left: 'She is holding the shoe up against the light, to see who has been in it.',
  stands: 'She is measuring your foot with a reed', stays: [['No. You\'ve got both of yours.', 2600], ['He was about so tall. He walked on the outsides. And he\'d had it mended twice, by somebody who liked him.', 5000], ['I\'ll put him with the brown one. It\'s nearly the same.', 3000]],
  end: { good: 'On a wall by the river there are twenty-two pairs of shoes, and one of them is nearly a pair.', bad: 'Forty-three. She is beginning again, with the big ones.' }, share: 0.35, coins: 2, goods: { potion: 1 },
}, () => { const a = squareOf('hollowdown', 'staithe'), b = place('osiers'); return { x: a.x + (b.x - a.x) * 0.95, z: a.z + (b.z - a.z) * 0.95 }; });

/** Eleven barges by one row of lamps. Somebody has to have held them. */
const THIRD: Piece = passes({
  id: 'third', title: 'Third From the Left', body: 'folk_fisher', name: 'A Man With One Arm Up', comes: 'A man is coming towards you with one arm in the air. There is nothing in his hand',
  opens: [['Are you the one who\'s putting the lamps out?', 3000], ['I was the third from the left.', 2600], ['I\'ve done mine myself. Last night. I just thought, no.', 3000]],
  goes: 'I\'ll go on standing here, then! It\'s only habit!', left: 'He is standing where his lamp was, with his arm up.',
  stands: 'He would like to show you something', stays: [['Nine years I\'ve held it up. It won\'t come down.', 3200], ['You couldn\'t just... Oh. OH. That\'s lovely.', 3000], ['What do people do, of an evening?', 2800]],
  end: { good: 'He has gone home with both arms at his sides, trying them out.', bad: 'It is up again. He says that it is easier.' }, share: 0.35, coins: 22,
}, () => { const a = place('pennyfield'), b = person('trow'); return { x: a.x + (b.x - a.x) * 0.7, z: a.z + (b.z - a.z) * 0.7 }; });

/** The river got up one night and lay down over there. Nobody told the passengers. */
const TICKET: Piece = passes({
  id: 'ticket', title: 'Next Tide', body: 'folk_carter', name: 'A Passenger', comes: 'Somebody has climbed out of a boat that lies in the grass, and is waving a piece of paper',
  opens: [['Is this the one for Oxcombe?', 2600], ['I\'ve got a ticket. It says, "next tide".', 3000]],
  goes: 'I\'ll keep you a seat!', left: 'He has put his hat on the bench beside him, so that nobody else sits there.',
  stands: 'He is looking at your boots. There is grass on them', stays: [['Two years, come Thursday. He said that he\'d be right back.', 3400], ['You WALKED? From over there?', 2800], ['Well, I never. And nobody thought to say. What do I do with the ticket?', 3600]],
  end: { good: 'He is walking to Oxcombe. He goes round the boats and not between them, to be on the safe side.', bad: 'There is a boat in the grass with somebody sitting in it, very upright.' }, share: 0.35, coins: 2, goods: { potion: 1 },
}, () => { const a = person('withy'), b = place('old_bed'), l = Math.hypot(b.x - a.x, b.z - a.z) / 20; return { x: a.x + (b.x - a.x) * 0.4 - (b.z - a.z) / l, z: a.z + (b.z - a.z) * 0.4 + (b.x - a.x) / l }; });

/** At dusk it rings once for each. One of them never was on time. */
const VERSE: Piece = passes({
  id: 'verse', title: 'The Second Verse', body: 'folk_monk', name: 'A Brother, Late', comes: 'Somebody in a habit is hurrying past you to the water. He stops. He is dripping',
  opens: [['Has it rung? It hasn\'t rung.', 2600], ['They start without me. I come in on the second verse.', 3200]],
  goes: 'Tell them I\'m coming! Tell them I\'ve got the candle!', left: 'He is feeling about in the reeds for something. It may be shoes.',
  stands: 'He is looking at your feet', stays: [['You\'re wet. No. I\'M wet.', 2800], ['It\'s only my shoes. He looks at one\'s feet, going in.', 3200], ['Would you stand behind me a moment? Then it\'ll look as though there were two of us.', 3800]],
  end: { good: 'He has gone down the steps. For the length of one breath the singing is louder.', bad: 'Below you they have begun. Somebody has left a gap.' }, share: 0.4, coins: 1, goods: { potion: 1 },
}, () => { const a = person('martin'), b = place('abbey_water'); return { x: a.x + (b.x - a.x) * 0.5, z: a.z + (b.z - a.z) * 0.5 }; });

export const RIVERSIDE: readonly Piece[] = [SHIFT, SEVEN, FLOUR, PAIRS, THIRD, TICKET, VERSE];
