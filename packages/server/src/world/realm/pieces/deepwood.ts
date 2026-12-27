import { PEOPLE, PLACES, type PersonId, type PlaceId } from '@frontier/shared';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Piece } from '../../vale/pieces.ts';
import { across, passing } from './passing.ts';
import { squareOf, wayFrom, type P } from './road.ts';

/**
 * The second half of the Elderwood, from the river on: whom one meets where the thread leads (docs/elder-hour.md). By now one has seen what the
 * Company does, and those who come up on the way have all had something to do with it, or with those who are owed.
 */
const later = passing((p) => p.level >= 16 && p.level <= 23, 20), at = (id: string): P => { const { x, z } = PLACES[`elderwood:${id}` as PlaceId]; return { x, z }; };
const did = (p: PlayerEntity, ...ids: readonly string[]): boolean => ids.some((id) => p.tales.done.includes(`tale:elderwood:${id}`) || p.tales.active.some((t) => t.id === `tale:elderwood:${id}`));
const wood = (hub: string): P => squareOf('elderwood', hub), by = (who: string): P => { const { x, z } = PEOPLE[`elderwood:${who}` as PersonId]; return { x, z }; };
/** Beside the straight line: people go round the hill and not over it. */
const off = (p: P, x: number, z: number): P => ({ x: p.x + x, z: p.z + z });

/** On the way home from the Rows: somebody has to make a noise when they saw. */
const COUGH: Piece = later({
  roams: true, id: 'cough', title: 'Nothing But a Cough', body: 'folk_farmer', name: 'A Man Who Coughs', comes: 'Somebody is coughing behind the trees, as regular as a pump',
  opens: [['Don\'t mind me. I\'m the noise.', 2800], ['When they saw, I cough. One cough a tree, and nobody asks what fell.', 4000], ['Would YOU ask a man with a cough like that?', 3200]],
  goes: 'Kindly don\'t mention it! That\'s in the contract as well!', left: 'He is coughing again. A long way off something comes down.',
  stands: 'He is holding up one finger. Wait',
  stays: [['There. You didn\'t hear a thing, did you?', 3000], ['Four hundred and some, since harvest. It used to be put on.', 3800], ['Have a pastille. They send them by the crate. It\'s good work, if you\'ve the chest for it.', 4000]],
  end: { good: 'You have heard nothing, and been given something for your throat.', bad: 'Behind you somebody is coughing. It no longer sounds like work.' },
  share: 0.3, coins: 18, goods: { potion: 1 },
}, () => across(by('wenna'), wood('rootholm'), 320));

/** What they sell by the pint is every summer a tree has ever stood in. */
const JAR: Piece = later({
  roams: true, id: 'jar', title: 'Four in the Afternoon', body: 'folk_child', name: 'A Boy With a Jar', comes: 'A boy is running towards you. He has something under his shirt, and it shines through',
  opens: [['Are you from the Company? You don\'t look polite enough.', 3200], ['It\'s a Tuesday! It was running down the outside of a tree.', 3400], ['Look THROUGH it. Not at it.', 2600]],
  goes: 'It was only the one Tuesday! You\'ve missed it!', left: 'He has put it back under his shirt.',
  stands: 'It is four in the afternoon, and there is a wasp',
  stays: [['That\'s before I was born, that is. It was hot.', 3200], ['Gran says that I\'m to put it back in the tree. But it isn\'t there, the tree.', 3800], ['You\'ve a drop on your thumb. No, keep it. I\'ve got till half past five.', 3800]],
  end: { good: 'You have stood in the sun for a moment. It was a Tuesday.', bad: 'Something bright is running away between the trees.' },
  share: 0.3, coins: 8, goods: { might: 1 },
}, () => off(across(wood('rootholm'), at('ivy_court'), 476), 0, -112));

/** The Listening Stones do answer. They take their time over it. */
const ECHO: Piece = later({
  id: 'echo', title: 'It Says Three', body: 'folk_farmwife', name: 'A Woman With a Cold Ear', comes: 'A woman is coming over from the stones, with one hand over her ear',
  opens: [['Shh. It\'s only now answering what I asked on Sunday.', 3400], ['I\'d asked where he is. It says, "Three."', 3200], ['Now what am I to do with three?', 2800]],
  goes: 'It\'ll tell you as well! You\'ve only to wait till Thursday!', left: 'She is going back to it. She looks as if somebody were counting.',
  stands: 'She is listening to your head, to be on the safe side',
  stays: [['No. There\'s nothing in there. That\'s restful, that is.', 3400], ['Three what? He never had three of anything. He had the one boot, latterly.', 4000], ['I\'ll ask it something easy next. You have this. I\'d brought it for the waiting.', 3800]],
  end: { good: 'You have been listened to, and found empty.', bad: 'Behind you a woman is asking a stone what it means by that.' },
  share: 0.3, coins: 10, goods: { stew: 1 },
}, () => off(at('ivy_court'), -160, -14));

/** The Trees against the Host. It has to be heard by twelve. */
const JURY: Piece = later({
  roams: true, id: 'jury', title: 'Twelve Good and Standing', body: 'folk_carter', name: 'A Juror', comes: 'A man with his hat in his hand is coming out from between the trees, sideways',
  opens: [['Is it over? Have they said? Nobody tells one.', 3000], ['There was a leaf on my doorstep, with holes in it. The holes were my name.', 3800], ['So there\'s eleven of them, and me. I\'m the only one who\'s had to go behind a bush.', 4000]],
  goes: 'I\'ll put you down as undecided, then!', left: 'He has stepped back into the row. He is standing very straight.',
  stands: 'He is looking at you as if you were evidence',
  stays: [['They haven\'t moved since Monday. I don\'t like to be the first.', 3400], ['I was for letting them off, to get home. Then somebody showed me the stumps.', 4000], ['No. I\'ll stand. You have my sandwiches. It doesn\'t seem right, to chew.', 3600]],
  end: { good: 'You have a juror\'s sandwiches. He has stepped back into the row.', bad: 'There are twelve of them, standing there. One is wearing a hat.' },
  share: 0.3, coins: 12, goods: { stew: 1 },
}, () => across(at('ivy_court'), by('cade'), 312));

/** The spiders take whoever is hurt. They do not have visiting. */
const BEETROOT: Piece = later({
  id: 'beetroot', title: 'It Is Meant to Look Bad', body: 'folk_smith', name: 'A Man With a Red Bandage', comes: 'A man with a red bandage round his head is walking up and down, and up and down',
  opens: [['Does it look bad? It\'s meant to. It\'s beetroot.', 3200], ['She\'s been in there since harvest, and they don\'t do visiting.', 3600], ['So I thought, I\'ll be a patient. I\'ve limped past twice.', 3400]],
  goes: 'It\'s the LEFT leg! I keep forgetting which!', left: 'He is limping along the shore, and has changed legs.',
  stands: 'He would like to know how one groans',
  stays: [['Ohh. Like that? No. That\'s toothache.', 3200], ['They came as far as the reeds, last night. They smelled at me, and they went away again.', 4000], ['She always said that I couldn\'t fool a hen. Here. I\'d brought it for her, and it won\'t keep.', 4000]],
  end: { good: 'He will have to knock, like everybody else.', bad: 'Behind you somebody is groaning, and trying it again a little lower.' },
  share: 0.3, coins: 10, goods: { stew: 1 },
}, () => wayFrom('elderwood', wood('last_sill'), wood('rootholm'), 380));

/** North of the last window one goes on a line, if one goes at all. */
const ROPE: Piece = later({
  id: 'rope', title: 'Twice Means Pull', body: 'folk_trapper', name: 'A Man on a Rope', comes: 'Somebody is coming out of the dusk, and paying out rope behind him',
  opens: [['Good, you\'ve hands. Twice means pull. Once isn\'t me.', 3400], ['My brother had the other end. He let go, to wave to somebody.', 3600], ['It\'s only forty steps. I want to see if the chapel is still there.', 3600]],
  goes: 'I\'ll tie it to a tree, then! They\'ve more sense!', left: 'He has tied it to a tree, and gone in again. It is running out quite evenly.',
  stands: 'You have the end of a rope in your hand',
  stays: [['Is that it pulling? I\'m here. I\'m standing beside you.', 3600], ['Once. That was once. Don\'t pull.', 3200], ['We\'ll let him have it. It was a good rope. You take this, I\'d brought it to trade with.', 4000]],
  end: { good: 'Somebody out there has hold of a very good rope.', bad: 'Behind you a rope is running out over the needles, and nobody is holding it.' },
  share: 0.35, coins: 26, goods: { potion: 1 },
}, () => across(wood('last_sill'), at('dim_edge'), 175));

/** He used to saw. He did nine a day. */
const SORRY: Piece = later({
  id: 'sorry', title: 'Four Hundred and Six', body: 'folk_miner', name: 'A Man Who Used to Saw', comes: 'A man is going from stump to stump, and takes his cap off at each of them',
  opens: [['I did nine a day. I get through about nine a day now, too.', 3600], ['I only say sorry. I don\'t say what for. They know what for.', 3600], ['Four hundred and six. I\'ll be done by the year after next, if I keep well.', 3800]],
  goes: 'Mind that one! I haven\'t got to that one yet!', left: 'He has taken his cap off to the next.',
  stands: 'He has moved up, so that there is room for two',
  stays: [['You needn\'t say anything. One just stands, till it goes quiet.', 3600], ['I remember this one. There was a nest in it. I told the foreman that it was empty.', 4000], ['That\'s the wage from that week. I\'ve never known what to buy with it.', 3600]],
  end: { good: 'Four hundred and seven. One of them you did together.', bad: 'Behind you somebody says sorry, and waits a moment, and puts his cap back on.' },
  share: 0.35, coins: 46,
}, () => across(at('weeping_rows'), at('stumps'), 590));

/** Counsel says that it can be done late. So they have begun. */
const PLEASE: Piece = later({
  roams: true, id: 'please', title: 'Or Is It Autumn', body: 'folk_farmer', name: 'A Man Who Is Asking', comes: 'A man is coming towards you backwards, so as not to turn his back on a tree', meant: (p) => p.level >= 17 && p.level <= 23 && did(p, 'asked_late', 'clauses', 'eleven_short'),
  opens: [['Don\'t look at the axe. I\'m only asking.', 2800], ['"Please. May I." It\'s for a cradle.', 3000], ['It hasn\'t said no. How long do they take?', 3000]],
  goes: 'If it says yes, SHOUT!', left: 'He has asked again, a little louder.',
  stands: 'A leaf comes down. It is not certain what that means',
  stays: [['Is that a yes? Or is it autumn?', 3000], ['My father never asked. He\'d eleven children, and not a straight floor in the house.', 4200], ['I\'ll wait. You have my dinner. It doesn\'t seem right, to eat in front of it.', 3800]],
  end: { good: 'It was a yes, or it was autumn.', bad: 'Behind you somebody says "please" to a tree.' },
  share: 0.3, coins: 11, goods: { stew: 1 },
}, () => wayFrom('elderwood', wood('rootholm'), wood('last_sill'), 190));

/** What they burn at the gates of Dawnreach used to stand here. Now and then somebody notices. */
const HUMS: Piece = later({
  roams: true, id: 'it_hums', title: 'It Flickered at the Bridge', body: 'merchant', name: 'A Merchant With a Lamp', comes: 'A man in a good coat is walking from tree to tree, and holds a lamp up to each of them', meant: (p) => p.level >= 17 && p.level <= 23 && did(p, 'signed', 'asked_late'),
  opens: [['I bought it in Fairlode. It was very dear. It hums.', 3200], ['My wife said good night to it, and it said it back.', 3200], ['So I\'ve come to ask whose it is.', 2600]],
  goes: 'It\'s gone quite BRIGHT! Do you live near here?', left: 'He is holding it up to the next, and shaking his head.',
  stands: 'He is holding it up to your face',
  stays: [['No. It doesn\'t know you. It flickered at the bridge, back there.', 3600], ['One feels such a fool. One goes up to a door, and says, "Is it here?"', 3800], ['You have the oil. I shan\'t fill it again. I\'d like it to go out at home.', 3800]],
  end: { good: 'The lamp did not know you. It was very polite about it.', bad: 'Behind you a light is going from tree to tree.' },
  share: 0.3, coins: 40, goods: { potion: 1 },
}, () => wayFrom('elderwood', wood('mossmouth'), wood('rootholm'), 300));

/** They like to have things ready. */
const BASKET: Piece = later({
  roams: true, id: 'name_sewn_in', title: 'There Was a Name Sewn In', body: 'folk_farmwife', name: 'A Woman With a Basket', comes: 'A woman with a basket on her hip is coming towards you, and holds the other hand behind her back', meant: (p) => p.level >= 17 && p.level <= 23 && did(p, 'eleven_short', 'bundles', 'dressings'),
  opens: [['I do their washing. Somebody has to.', 2800], ['They leave it on the step, folded, with a fly. I never know what to do with the fly.', 4000], ['There was a name sewn in one, this week. It was mine.', 3400]],
  goes: 'If you\'re hurt, don\'t SAY so! Not out loud!', left: 'She is going home the other way round.',
  stands: 'She is showing you both her hands',
  stays: [['There\'s nothing the matter with me. Is there? Look. Not a scratch.', 3600], ['They\'re only being careful. They like to have things ready.', 3400], ['You take it. It\'s clean. I\'ve boiled it three times, and one can still read it.', 3800]],
  end: { good: 'You have a very clean bandage. One can still read it.', bad: 'Behind you somebody is saying that there is nothing the matter with her.' },
  share: 0.3, coins: 9, goods: { potion: 2 },
}, () => across(at('silk_water'), wood('last_sill'), 170));

export const DEEPWOOD: readonly Piece[] = [COUGH, JAR, ECHO, JURY, PLEASE, HUMS, BASKET, BEETROOT, ROPE, SORRY];
