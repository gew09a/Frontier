import { PEOPLE, PLACES, planOf, type PersonId, type PlaceId } from '@frontier/shared';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Piece } from '../../vale/pieces.ts';
import { lay } from './lay.ts';
import { MARCHPLAY } from './marchplay.ts';
import { MARCHWORK } from './marchwork.ts';
import { passing } from './passing.ts';
import { squareOf, type P } from './road.ts';

/**
 * Whom one meets between the halls of the Highmarch (docs/high-hour.md). Everybody in this country is in a song, or has paid not to be, or was there and would like it to be
 * right. They stand where the walk goes past, and most of them would as soon tell it anywhere: whoever has gone alone for a while is looked for (vale/pieces.ts).
 */
const did = (p: PlayerEntity, ...ids: readonly string[]): boolean => ids.some((id) => p.tales.done.includes(`tale:highmarch:${id}`) || p.tales.active.some((t) => t.id === `tale:highmarch:${id}`));
const south = passing((p) => p.level >= 19 && p.level <= 28, 26), north = passing((p) => p.level >= 21 && p.level <= 28, 26), home = passing((p) => p.level >= 23 && p.level <= 28, 26), late = passing((p) => p.level >= 24 && p.level <= 28, 26);
const hall = (hub: string) => (): P => squareOf('highmarch', hub), at = (id: string) => (): P => { const { x, z } = PLACES[`highmarch:${id}` as PlaceId]; return { x, z }; };
const uhl = (): P => planOf('highmarch')!.people.get('highmarch:uhl' as PersonId) ?? PEOPLE['highmarch:uhl' as PersonId];
/** On which way whom one meets, in the order of the walk (tales/ending.ts). The ground itself is found by lay.ts. */
const spot = lay('highmarch', ([
  ['cow_rope', hall('stanmoor'), at('home_grass'), 0.45], ['forty_of_them', hall('stanmoor'), at('broken_broch'), 0.5], ['plum', at('broken_broch'), at('tollgate_tower'), 0.5],
  ['excuse', at('tollgate_tower'), hall('ledders_bar'), 0.5], ['christening', hall('ledders_bar'), at('seven_cairns'), 0.6], ['the_bear', at('seven_cairns'), hall('stanmoor'), 0.5],
  ['one_short', hall('stanmoor'), hall('ring'), 0.25], ['little_shelf', hall('stanmoor'), at('march_wall'), 0.7], ['like_a_boot', at('march_wall'), hall('ring'), 0.5], ['washing', hall('ring'), hall('galehold'), 0.5],
  ['pebble', hall('galehold'), uhl, 0.5], ['at_four', uhl, at('clatter_falls'), 0.35], ['am_i_late', at('upper_grazings'), at('clatter_falls'), 0.75], ['under_a_bucket', at('clatter_falls'), at('shaft_head'), 0.5],
  ['forty_one', at('shaft_head'), hall('craghollow'), 0.5],
  ['lovely_quiet', hall('galehold'), at('gale_scarp'), 0.45], ['blue_left', hall('ring'), at('cairn_camp'), 0.5], ['good_tune', hall('ring'), at('ogre_ground'), 0.6], ['my_loft', at('clatter_falls'), hall('stanmoor'), 0.6],
  ['clean_spade', at('cairn_camp'), hall('galehold'), 0.5], ['folding_chair', at('shaft_head'), at('giants_chair'), 0.5], ['two_leads', hall('craghollow'), at('tips'), 0.5], ['off_a_stool', at('tips'), hall('ledders_bar'), 0.5],
  ['only_lent', at('clatter_falls'), at('shaft_head'), 0.4], ['it_squeaks', at('shaft_head'), hall('craghollow'), 0.25], ['come_to_weep', hall('stanmoor'), hall('ring'), 0.55],
] as const).map(([id, from, to, k]) => ({ id, from, to, k, r: 70 })), () => [...MARCHWORK, ...MARCHPLAY], true);

// ── South of Stanmoor, where the song comes from ────────────────────────────────

/** The same nine cows. One of them does the gates. */
const ROPE: Piece = south({
  roams: true, id: 'cow_rope', title: 'She Went On Ahead', body: 'folk_carter', name: 'A Man With a Rope', comes: 'A man with a rope is coming towards you on the tips of his toes. There is nothing on the rope',
  opens: [['Have you seen a red cow? Don\'t shout! I\'m stealing her.', 3400], ['She went on ahead. It\'s quicker if she does the gates.', 3200], ['Forty of us took her. Twenty. I brought the rope.', 3200]],
  goes: 'If she gets there first, say I was LEADING her!', left: 'He is running, with the rope.',
  stands: 'He is showing you the rope',
  stays: [['That\'s a good rope, that. It\'s never been round anything.', 3400], ['My wife says, why don\'t you just leave the gate open? I said, where\'s the honour in that?', 4200], ['You have the cheese. I can\'t eat when I\'m raiding.', 3000]],
  end: { good: 'A very good rope has gone by, with a man on it.', bad: 'Somewhere ahead a gate is opened, and properly shut again.' },
  share: 0.3, coins: 12, goods: { stew: 1 },
}, () => spot('cow_rope'));

/** Numbers shrink here while they are being said. */
const FORTY: Piece = south({
  roams: true, id: 'forty_of_them', title: 'Forty of Them', body: 'folk_corporal', name: 'A Man Who Held a Bridge', comes: 'A man is coming towards you with both arms out, to show you how wide it was',
  opens: [['FORTY of them! On the one bridge! And me with a spoon!', 3200], ['Thirty. I\'d a knife as well.', 2600], ['It wasn\'t so much a bridge.', 2600]],
  goes: 'If anybody asks, it was FORTY!', left: 'He is telling it to a sheep. There are fifty now.',
  stands: 'He has seen that you are waiting, and swallows',
  stays: [['Six. They were fishing.', 2800], ['They gave me one. I didn\'t know what to say. I went home.', 3600], ['I\'ve told it so often that I can\'t look at it. You have it.', 3400]],
  end: { good: 'There were six, and it was a good fish.', bad: 'Behind you there are sixty of them by now, and a dragon.' },
  share: 0.3, coins: 10, goods: { stew: 1 },
}, () => spot('forty_of_them'));

/** One pays by the cow. It says what one has paid for, and not what was. */
const PLUM: Piece = south({
  roams: true, id: 'plum', title: 'Hardly Been Sung', body: 'folk_farmwife', name: 'A Woman With a Verse to Sell', comes: 'A woman is coming towards you, holding a sheet of paper up against the light',
  opens: [['Do you want a verse? It\'s hardly been sung.', 3000], ['It was my husband\'s. He had it made a bit big, to grow into.', 3600], ['He choked on a plum. It says "spear".', 3200]],
  goes: 'I\'d take HALF a cow!', left: 'She is humming it, to see whether it would do for a cousin.',
  stands: 'She is holding it up against you',
  stays: [['No. It\'s too long in the arms.', 2800], ['I asked them to put the plum in. They said, nobody\'s ever wept over a plum. Well.', 4200], ['You have his gloves. There was nothing the matter with his hands.', 3600]],
  end: { good: 'Verse fifty-eight has been held up against you, and is too long in the arms.', bad: 'Behind you somebody is told that it has hardly been sung.' },
  share: 0.3, coins: 22,
}, () => spot('plum'));

/** Whoever is in it has to get up when it is sung. */
const CHRISTENING: Piece = south({
  roams: true, id: 'christening', title: 'Only a Bee', body: 'skeleton', name: 'Somebody Who Was Resting', comes: 'Somebody with moss on his shoulders is coming up the slope, holding a hand to where his ear was', meant: (p) => p.level >= 20 && p.level <= 28 && did(p, 'ask_the_dead', 'fourth_man'),
  opens: [['Are they singing? Down there? Can you hear singing?', 3200], ['There\'s a christening on. They always do the ford at a christening.', 3600], ['I\'ve been up four times since Tuesday. It says "at rest", on the stone.', 3800]],
  goes: 'If they get to "and the fourth man", COUGH!', left: 'He is standing quite still, with his head on one side.',
  stands: 'You are both listening',
  stays: [['No. That\'s a bee. That\'s only a bee.', 3000], ['I was a thatcher. Nobody\'s ever sung about a roof. It\'s the best thing that can happen to you.', 4400], ['They put this in with me. I\'ve never found out what it\'s for.', 3600]],
  end: { good: 'You have listened with somebody until it was only a bee.', bad: 'From below comes singing. Behind you something sighs, and gets up.' },
  share: 0.35, coins: 30,
}, () => spot('christening'));

/** A silver, or a good excuse. */
const EXCUSE: Piece = south({
  roams: true, id: 'excuse', title: 'Nine Years of Geese', body: 'folk_peddler', name: 'A Man Who Is Practising', comes: 'A man with a pack is walking to and fro, and shaking his head at himself',
  opens: [['Don\'t say anything. "My horse has the money." No. I\'ve not got a horse.', 3800], ['It\'s a silver at the Bar, or a good excuse. I\'ve come through for nine years. I\'ve used all the good ones.', 4600], ['"I\'m somebody else." She laughed at that. That was in the spring.', 3600]],
  goes: 'Then I\'ll say that YOU\'VE got it!', left: 'He is writing that down.',
  stands: 'He is looking at you as if you were a possibility',
  stays: [['"I was robbed, by this one here." Could you look a bit worse? Thank you.', 3800], ['No. She\'d only want to know how it went on.', 3000], ['Do you know, it\'s cheaper to PAY? Nine years! You have it. I can\'t face her with money.', 4200]],
  end: { good: 'You look like a possibility, but not like a good one.', bad: 'Behind you somebody says that it was the geese.' },
  share: 0.3, coins: 48,
}, () => spot('excuse'));

// ── North of it: a wall, a wind, and those who were there ───────────────────────

/** Both clans pull it down at night. */
const SHELF: Piece = north({
  roams: true, id: 'little_shelf', title: 'There Is a Little Shelf', body: 'folk_miner', name: 'A Man With a Crowbar', comes: 'A man with a crowbar over his shoulder is coming towards you. He looks as if somebody had contradicted him',
  opens: [['I took that down on Monday. And on Tuesday. And it\'s UP!', 3400], ['There\'s six of us. We\'ve all got backs. He\'ll only be the one.', 3400], ['And it\'s better than it was! There\'s a little SHELF!', 3200]],
  goes: 'If you see who it is, ask him how he gets the corners so straight!', left: 'He is going back to have another look at it.',
  stands: 'He is showing you with both hands how straight it is',
  stays: [['You can\'t get a knife in the corner. I\'ve tried, it\'s what I went for.', 3600], ['I put my dinner on that shelf while I worked. In the morning the tin was washed up.', 4200], ['I\'ll do a small bit. Only so that it\'s been done. You have a pie, there\'s always two in there now.', 4400]],
  end: { good: 'You have been told about a very good corner.', bad: 'Behind you a stone falls, and somebody says sorry to it.' },
  share: 0.3, coins: 12, goods: { stew: 2 },
}, () => spot('little_shelf'));

/** In Galehold everything is tied on. */
const SHEET: Piece = north({
  roams: true, id: 'washing', title: 'He Was in It', body: 'folk_farmwife', name: 'A Woman With a Sheet', comes: 'A woman is coming down the wind towards you, holding on to a sheet. It is not certain which of them is taking the other',
  opens: [['Take the other end! Not like that! As if you MEANT it!', 3200], ['I\'d eleven on the line. There\'s one gone as far as the pass, they wave back with it.', 4000], ['That\'s my husband\'s shirt that\'s missing. He was in it.', 3400]],
  goes: 'Then let GO when I say! Not NOW!', left: 'She has gone over, quite low.',
  stands: 'You have hold of two corners',
  stays: [['Fold. Towards me. And again. There.', 3000], ['He came down at Craghollow. He says you can see our roof from up there, and it wants doing.', 4200], ['You\'ve a good grip. Have a bun. Hold on to it.', 3000]],
  end: { good: 'One sheet has been folded, and nobody is missing.', bad: 'Something large and white goes over, and a voice underneath it.' },
  share: 0.3, coins: 9, goods: { stew: 1 },
}, () => spot('washing'));

/** They cannot say what is not so. They can be sorry. */
const PEBBLE: Piece = north({
  roams: true, id: 'pebble', title: 'It Is Not a Throw', body: 'ogre', name: 'Somebody Large, With a Pebble', comes: 'Something the size of a barn is coming towards you, with great care, and carries a pebble between two fingers',
  opens: [['I threw a rock on Tuesday. It was for "a hundred spears". It was too large.', 4000], ['There were eleven spears. One of them was a rake.', 3400], ['I have brought the right one. It is this.', 3000]],
  goes: 'You are walking quickly. There is a stone in your shoe.', left: 'He is putting the pebble where it belongs.',
  stands: 'He is holding it out. It is a very small pebble',
  stays: [['They ran before I could give it to them. I said, "Wait, it was too large."', 4000], ['You could take it. It is not a throw. It is a being sorry.', 3600], ['No. You would lose it. You have lost two buttons. This is one of them.', 3800]],
  end: { good: 'You have a button back. You had not known that it was gone.', bad: 'There is a stone in your shoe.' },
  share: 0.35, coins: 16, goods: { might: 1 },
}, () => spot('pebble'));

/** Insults go by hand, or by word of mouth, for a penny. */
const BOOT: Piece = north({
  roams: true, id: 'like_a_boot', title: 'A Penny if She Cries', body: 'folk_child', name: 'A Boy Who Must Not Forget', comes: 'A boy is running towards you with both hands over his ears, and his lips are moving',
  opens: [['Don\'t TALK to me! I\'ve got to hold it in my head!', 3000], ['"You\'ve a face like a, like a." I had it at the bridge!', 3400], ['It\'s Galehold to Stanmoor. It\'s a penny, and another one if she cries.', 3600]],
  goes: 'Now I\'ve got it BACKWARDS!', left: 'He is going back to the bridge, to where he last had it.',
  stands: 'He is looking at your face, for help',
  stays: [['A BOOT! That somebody\'s been sick in! That\'s it. Thank you.', 3400], ['It\'s my gran\'s, for her cousin. They\'ve done one every Friday since the wedding. She\'s ever so fond of her.', 4600], ['You have the toffee. If I eat it I\'ll say it sticky.', 3200]],
  end: { good: 'It was a boot. You have been a great help.', bad: 'Behind you somebody small is saying: "A face like a gate. A face like a goat."' },
  share: 0.3, coins: 4, goods: { swift: 1 },
}, () => spot('like_a_boot'));

/** The feud has rules, and a rota. */
const AT_FOUR: Piece = north({
  roams: true, id: 'at_four', title: 'At Four, by the Ford', body: 'folk_farmer', name: 'A Man Who Has to Be Somewhere', comes: 'A man in his good coat is coming along, and keeps stopping to look at the sun',
  opens: [['I can\'t stay. I\'m to be knocked down at four.', 3000], ['It\'s my turn on the list. He\'s a nice lad, for a Tolm. He takes a run-up.', 3800], ['Is my back straight? One likes to go down straight.', 3200]],
  goes: 'If you\'re by the ford at four, WINCE!', left: 'He is practising, on a soft bit.',
  stands: 'He would like you to hold his hat',
  stays: [['Only while I do it the once. There. Was that like verse thirty?', 3800], ['His gran did my grandad. We send a card at midwinter.', 3400], ['You keep the pie. It only gets squashed.', 2800]],
  end: { good: 'He went down very straight. You have held the hat.', bad: 'It is not yet four. Somebody is falling over all the same.' },
  share: 0.3, coins: 10, goods: { stew: 1 },
}, () => spot('at_four'));

// ── Down the east side, and home ────────────────────────────────────────────────

/** Forty down, forty up. If it is forty she sleeps. */
const FORTY_ONE: Piece = home({
  roams: true, id: 'forty_one', title: 'Forty-One Up', body: 'folk_miner', name: 'A Man With a Slate', comes: 'A man with a slate is coming towards you, and counts you',
  opens: [['One. No. You\'re not one of ours. Blast.', 3000], ['Forty went down this morning. I\'ve counted forty-one up. Three times.', 3800], ['He\'s very quiet, whoever it is. He\'s washed his hands and had his soup.', 3800]],
  goes: 'If there\'s somebody walking beside you, he\'s to come back and SIGN!', left: 'He has written "41?" and is rubbing it out.',
  stands: 'He is looking just past your shoulder',
  stays: [['Was that you, breathing?', 2600], ['We lost one in my father\'s time. He\'d only gone back for his lamp.', 3800], ['I\'ll put a bowl out. It\'s no trouble. You have this one, it\'s poured.', 3600]],
  end: { good: 'There are forty of them, and one bowl over.', bad: 'Behind you somebody says: "Forty-one. Well. Come in, then."' },
  share: 0.35, coins: 14, goods: { stew: 2 },
}, () => spot('forty_one'));

/** Sixty helmets so far. */
const BUCKET: Piece = home({
  roams: true, id: 'under_a_bucket', title: 'It Can Hear Heads', body: 'folk_miner', name: 'A Man Under a Bucket', comes: 'Somebody with a bucket on his head is running from rock to rock, and has seen that you have none',
  opens: [['Is it up there? Don\'t LOOK up. Look up with your eyes.', 3400], ['It had my helmet in the spring. With me in. So now I wear this.', 3600], ['They don\'t want a bucket. The handle\'s in the way, for the eggs.', 3400]],
  goes: 'You\'ve nothing ON! It\'ll think that you\'re an EGG!', left: 'He has knocked on his bucket, for luck.',
  stands: 'A shadow goes over, and comes back',
  stays: [['Don\'t breathe. It can hear heads.', 3000], ['There. It\'s had a sheep. That\'ll be a surprise for both of them.', 3600], ['I\'d give you the spare lid, but I\'ve only the soup that was under it.', 3600]],
  end: { good: 'You still have a head, and soup.', bad: 'Above you something large is thinking it over.' },
  share: 0.3, coins: 12, goods: { stew: 1 },
}, () => spot('under_a_bucket'));

/** Everybody laughs at Perrock. She writes it down. */
const CLOUDS: Piece = home({
  roams: true, id: 'one_short', title: 'There Is Always One Short', body: 'folk_magister', name: 'A Woman Who Writes Down Clouds', comes: 'A woman is walking towards you with a book open in her arm, and has not once looked at the ground', meant: (p) => p.level >= 21 && p.level <= 28 && did(p, 'umpire', 'what_they_bought'),
  opens: [['Did you see that? The brown one? She went back for something.', 3400], ['They go out over there in the morning, and come home at night. I\'ve counted for a month. There\'s always one short.', 4800], ['I said so at the inn. They gave me a cup for it. A small one.', 3400]],
  goes: 'Don\'t COUNT them! I\'ve only just got them settled!', left: 'She is looking up, with a finger on the page.',
  stands: 'It is clearing from the west. One small cloud is hurrying',
  stays: [['There she goes! Look at her RUN!', 2800], ['Whoever he is, up there, he\'ll be stood at the gate with a lamp.', 3600], ['I put salt out, nights. I couldn\'t tell you why. In the morning it\'s gone, and there\'s this.', 4400]],
  end: { good: 'They are all in. You have seen the last one run.', bad: 'It is raining on you, and nowhere else.' },
  share: 0.35, coins: 36,
}, () => spot('one_short'));

/** Thirty-eight people and two dogs. They sing "forty". */
const LATE: Piece = home({
  roams: true, id: 'am_i_late', title: 'Between the Priest and a Dog', body: 'folk_priestess', name: 'Somebody in a Cream Dress', comes: 'A very old woman in a very old dress is coming towards you as fast as she can', meant: (p) => p.level >= 22 && p.level <= 28 && did(p, 'was_there'),
  opens: [['Am I late? It said noon.', 2600], ['The cart lost a wheel. I was to sit between the priest and a dog.', 3600], ['They sing "forty". That\'s me they\'re counting. Me, and whoever was to bring the cheese.', 4000]],
  goes: 'Tell them that I\'m ON MY WAY!', left: 'She is on her way.',
  stands: 'She would like to know how she looks',
  stays: [['It was yellow. It\'s come up cream. I think that it\'s better.', 3400], ['I\'ve never been able to ask how it went. People start to sing.', 3600], ['I\'d brought them spoons. Seventy-two years they\'ve been in the drawer. You look as if you eat.', 4200]],
  end: { good: 'You have a spoon that was meant for a wedding.', bad: 'Behind you somebody is hurrying, as well as she can.' },
  share: 0.35, coins: 40,
}, () => spot('am_i_late'));

/** Hedda has a throat, Stig has a bear. Somebody has to be it. */
const BEAR: Piece = south({
  roams: true, id: 'the_bear', title: 'My Father Was the Bear', body: 'folk_trapper', name: 'A Man With a Bear Over His Arm', comes: 'A man is coming towards you with a bear over his arm. It is empty',
  opens: [['I\'m the bear. From the song. I do it at weddings.', 3000], ['They want me to eat the both of them. I said, I can do ONE. I\'ve got a stomach.', 3800], ['My father was the bear. We\'d a very small kitchen.', 3200]],
  goes: 'ROAR! No? Well. Thank you.', left: 'He has said thank you, and is putting it on again.',
  stands: 'He has something on his mind',
  stays: [['It\'s hot in there. You can\'t see much. You hear them laugh.', 3600], ['There never was one, was there? You can tell me. I\'ve only been it for thirty years.', 4000], ['Have this. They will throw things. It\'s a good one, that\'s chicken.', 3400]],
  end: { good: 'Somebody has asked you whether there was a bear.', bad: 'Behind you somebody roars, a little flat.' },
  share: 0.3, coins: 12, goods: { stew: 1 },
}, () => spot('the_bear'));

// ── Whoever is still out when the others have gone in ───────────────────────────

/** A Varrick mother and a Tolm father. He has been in every fight there was. */
const BLUE_LEFT: Piece = north({
  roams: true, id: 'blue_left', title: 'Blue on the Left', body: 'folk_smith', name: 'A Man in Two Colours', comes: 'A man is coming towards you who is green on the one side and blue on the other. The line goes down his nose',
  opens: [['Which are you? No, say it to THIS ear. The other one\'s a Tolm.', 3600], ['Mum\'s Varrick and Dad\'s Tolm. I\'ve been in every fight there was. Twice.', 3800], ['Somebody has to turn up for me. So I do.', 3000]],
  goes: 'Don\'t walk on my LEFT! He\'ll think that you mean it!', left: 'He is having words with himself.',
  stands: 'He has turned round once, so that you have seen both',
  stays: [['I broke my own nose in the spring. They both cheered.', 3400], ['It comes off with spit. Then there\'s only me, and I don\'t know who\'s asking.', 4000], ['You have it. I\'m dining with both of them.', 3000]],
  end: { good: 'You have been looked at from two sides, and neither had anything against you.', bad: 'Behind you somebody has hit somebody. It is the same one.' },
  share: 0.3, coins: 24, goods: { stew: 1 },
}, () => spot('blue_left'));

/** Beneath the Scarp, where every word can be heard. */
const QUIET: Piece = north({
  roams: true, id: 'lovely_quiet', title: 'Lovely and Quiet', body: 'folk_farmwife', name: 'An Old Woman With a Basket', comes: 'An old woman with a basket has seen you, and waves, and is telling you something long before you can hear it',
  opens: [['Sixty years I\'ve lived under that rock. It\'s lovely and quiet.', 3600], ['They come and stand up there, of an evening, with their mouths open. I think that they\'re yawning.', 4400], ['They look so happy when they\'re cross.', 2800]],
  goes: 'What? No, I\'ve HAD my dinner!', left: 'She has nodded to you, and gone on telling it.',
  stands: 'She is watching your mouth, to be polite',
  stays: [['I went deaf at the wedding. They\'d a gun, for luck. I had just said, "Isn\'t it quiet."', 4200], ['Did it go well? Nobody\'s ever come and told me.', 3200], ['Oh, good. Have an egg, I\'ve boiled them. I can\'t hear when they\'re done.', 3600]],
  end: { good: 'You have told her that it went well. She could see it.', bad: 'Behind you she is still telling you about the hens.' },
  share: 0.3, coins: 12, goods: { stew: 1 },
}, () => spot('lovely_quiet'));

/** They will not sing it. It is a good tune. */
const TUNE: Piece = home({
  roams: true, id: 'good_tune', title: 'It Is Only the Words', body: 'ogre', name: 'Somebody Large, Humming', comes: 'The ground is humming. Then you see who it is', meant: (p) => p.level >= 23 && p.level <= 28 && did(p, 'was_there'),
  opens: [['It is a good tune. It is only the words.', 3200], ['We have changed them. "There were thirty-eight, and two dogs. It was a Thursday."', 4200], ['It does not rhyme. It was not a Thursday that rhymes.', 3400]],
  goes: 'You are not staying for the second verse. That is also true.', left: 'It is humming again. A stone has come down, in time.',
  stands: 'It has begun once more from the beginning, for you',
  stays: [['"The bride\'s shoe hurt. She said so." My aunt always cries at that.', 3800], ['We have never sung it to them. They would hear it, and there would be nothing left to throw.', 4400], ['You kept time with your foot. You did not know that. Here.', 3200]],
  end: { good: 'You have kept time to something in which everything is true.', bad: 'The ground hums for a while yet. It was a Thursday.' },
  share: 0.35, coins: 34, goods: { might: 1 },
}, () => spot('good_tune'));

/** A cheese loft in which nobody has died. */
const LOFT: Piece = home({
  roams: true, id: 'my_loft', title: 'Nobody Died in My Loft', body: 'folk_innkeeper', name: 'A Woman With a Cheese', comes: 'A woman with a cheese under her arm is coming towards you, and is already shaking her head',
  opens: [['No. She didn\'t. Not in mine. It\'s for CHEESE.', 3200], ['They come up from the south, in black, with flowers. I\'ve had to put a bench in.', 4000], ['They each take a splinter home. I\'ve hardly a floor.', 3200]],
  goes: 'And it\'s not where she SCRATCHED at the door! That was the CAT!', left: 'She has shifted the cheese to the other arm.',
  stands: 'She has seen that you have no flowers with you',
  stays: [['I used to tell them. They cried all the same, and then they were cross as well.', 3800], ['Now I say, "It was the third beam." It goes quicker.', 3400], ['Have a piece. It\'s been wept on more than the priest has, it\'s come up lovely.', 3800]],
  end: { good: 'It is a very good cheese. Nobody died.', bad: 'Behind you somebody asks her, in a low voice, which beam.' },
  share: 0.3, coins: 14, goods: { stew: 2 },
}, () => spot('my_loft'));

/** Seventy-two years of war, and he has had four. */
const SPADE: Piece = home({
  roams: true, id: 'clean_spade', title: 'A Clean Spade', body: 'folk_miner', name: 'A Man With a Clean Spade', comes: 'A man with a spade is coming towards you. He has looked you over, and seems to have hoped for something else',
  opens: [['You\'re well, are you? Yes. They\'re all well.', 3000], ['Seventy-two years at war, and I\'ve buried four. And two of those were in bed.', 4000], ['There\'s ninety-one of them in the song. I\'ve got the ground ready.', 3600]],
  goes: 'Mind the EDGE up there! No, don\'t. Suit yourself.', left: 'He has looked after you for a while, as one does with weather.',
  stands: 'He is leaning on it. It shines',
  stays: [['I go along to the battles. I only stand there. They get shy.', 3400], ['I\'ve put beans in. They do well, it\'s been turned over every spring since my grandad.', 4000], ['Here. That was in the third row. Nobody\'s under it, it\'s only where he dropped it, running.', 4200]],
  end: { good: 'You are well. He has had to put up with that before.', bad: 'Behind you somebody is whistling, and digging up a bean.' },
  share: 0.35, coins: 44,
}, () => spot('clean_spade'));

/** The Host means to come when the clans are tired. */
const CHAIR: Piece = home({
  roams: true, id: 'folding_chair', title: 'When They Have Finished', body: 'folk_corporal', name: 'A Man With a Folding Chair', comes: 'A man in the coat of the Host is coming towards you. He has a folding chair with him, and no weapon that you can see',
  opens: [['Don\'t get up. I\'m only watching.', 2800], ['We\'re to march in when these two have worn each other out. I\'m to say when.', 4000], ['It\'s my third summer. There\'s not one of them so much as limps.', 3600]],
  goes: 'If you\'re going to FALL, do it where I can see!', left: 'He has sat down, and written a number.',
  stands: 'He has unfolded the chair for you',
  stays: [['I send them a number, Fridays. I put what I had for dinner.', 3600], ['I know the song by now. I cried at the ford. It isn\'t even MY ford.', 3800], ['You have the ration. She brings me soup, the one from Galehold. She thinks that I\'m the audience.', 4400]],
  end: { good: 'You have sat in the front row of a war.', bad: 'Behind you a pencil says that somebody has left the field, unhurt.' },
  share: 0.3, coins: 20, goods: { potion: 1 },
}, () => spot('folding_chair'));

/** Two of those who were there barked. */
const LEADS: Piece = home({
  roams: true, id: 'two_leads', title: 'And Not a Dog Was Heard', body: 'folk_trapper', name: 'A Man With Two Leads', comes: 'A man is coming towards you behind two leads. The leads have got here first, and there is nobody on them',
  opens: [['Were you humming? Somebody was humming. They\'ve GONE.', 3200], ['There were two dogs at that wedding. Mine are off those. It\'s in the family.', 3800], ['"And not a dog was heard to bark." They go for whoever sings it.', 3800]],
  goes: 'If they come to you, say that they BARKED! That\'s all they want!', left: 'He is whistling, but nothing that has words.',
  stands: 'Far off somebody has stopped singing, in the middle of a word',
  stays: [['That\'ll be them.', 2200], ['Nineteen men they\'ve had down off that verse. Never the skin, only the trousers.', 3800], ['Have this. It\'s theirs. They never touch it when they\'ve had cloth.', 3400]],
  end: { good: 'Two dogs have been heard. You are a witness.', bad: 'A long way behind you somebody is up a tree, and says that they barked.' },
  share: 0.3, coins: 16, goods: { stew: 1 },
}, () => spot('two_leads'));

/** By dark there has to be a verse. */
const STOOL: Piece = south({
  roams: true, id: 'off_a_stool', title: 'He Fell off a Stool', body: 'folk_scholar', name: 'A Ledder, One Line Short', comes: 'A young man is coming towards you with a pencil in his mouth, and beats time on his own leg',
  opens: [['I\'ve to have him dead by six. Somebody\'s uncle.', 3000], ['He fell off a stool. She wants it with a spear, and I\'ve got as far as the stool.', 3800], ['"And then he fell from off the..." You see? It\'s sat there. Look at it.', 3600]],
  goes: 'It rhymes with FOOL! I can\'t give a widow FOOL!', left: 'He has crossed it out. Now it is a chair.',
  stands: 'He is looking at you as if you might rhyme',
  stays: [['"He ruled." From the stool, he RULED! Oh, that\'s good. That\'s nearly true.', 3800], ['He did, too. He\'d the whole kitchen shouting. She told me that, and I didn\'t write it down.', 4200], ['Half of it\'s yours. Don\'t tell Dad that there was a half.', 3400]],
  end: { good: 'Somebody\'s uncle has ruled, from a stool.', bad: 'Behind you somebody says "drool", and then for a long time nothing.' },
  share: 0.3, coins: 38,
}, () => spot('off_a_stool'));

/** They were lent, in the middle of it. */
const CHAIRS: Piece = late({
  roams: true, id: 'only_lent', title: 'They Were Only Lent', body: 'folk_farmwife', name: 'A Woman With Two Chairs', comes: 'A woman is coming towards you with a chair on each arm, and has the look of somebody who is late with something', meant: (p) => p.level >= 24 && p.level <= 28 && did(p, 'was_there'),
  opens: [['They\'re from the Falls. Gran had the lend of them.', 3200], ['She said, "Take them back when they\'ve done with the table."', 3400], ['Seventy-two years! Nobody\'s ever come and said that they\'ve done!', 3400]],
  goes: 'If they ask, say it was THIS week!', left: 'She has set them down, and sat on one of them, to think about it.',
  stands: 'She has put one of them down behind you',
  stays: [['Sit. Is that a wedding chair? You can tell me.', 3000], ['I was born on that one. Don\'t get up.', 2800], ['I\'ll put them back where they were, and go home, and stand. You have the pie. I can\'t eat it standing.', 4200]],
  end: { good: 'You have sat at the wedding, for a moment.', bad: 'Behind you two chairs are going down the hill, side by side.' },
  share: 0.3, coins: 18, goods: { stew: 1 },
}, () => spot('only_lent'));

/** The wheel at Number Nine is turning, and there is nobody at it. */
const WHEEL: Piece = late({
  roams: true, id: 'it_squeaks', title: 'It Squeaks if I Don\'t', body: 'folk_miner', name: 'A Man With an Oil Can', comes: 'A man with an oil can is coming towards you, and walks as one does past a room where somebody is asleep', meant: (p) => p.level >= 24 && p.level <= 28 && did(p, 'what_they_bought'),
  opens: [['It\'s for the wheel, at Number Nine. There\'s nobody at it.', 3400], ['I\'ve oiled it since we shut the door down there. It goes round nicer.', 3600], ['He liked it quiet, on the lates.', 2800]],
  goes: 'Then go by on the GRASS!', left: 'He is oiling the hinge of a gate, since he is passing.',
  stands: 'You are both listening to it. It is not squeaking',
  stays: [['It stops at six. For about as long as it takes to eat a pie.', 3600], ['So I leave a pie. I don\'t look. You don\'t, do you, when a man\'s at his dinner.', 4000], ['There\'s one over today. He\'ll have gone up early.', 3400]],
  end: { good: 'The wheel is turning, and does not squeak.', bad: 'Behind you something squeaks, once, and is seen to.' },
  share: 0.35, coins: 14, goods: { stew: 2 },
}, () => spot('it_squeaks'));

/** Over the pass they have the song as well, and weep more. */
const WEEPERS: Piece = late({
  roams: true, id: 'come_to_weep', title: 'We Have Come to Weep', body: 'folk_grocer', name: 'Somebody in Black, From Over the Pass', comes: 'A man in black is coming towards you with a bunch of flowers, and takes his hat off to every shed', meant: (p) => p.level >= 24 && p.level <= 28 && did(p, 'what_they_bought'),
  opens: [['Is this where she died? We\'ve come over the pass to weep.', 3400], ['We had to leave at four. My wife\'s been at it since the signpost.', 3600], ['It\'s two silver to go in, and three with the beam.', 3000]],
  goes: 'Don\'t tell HER! She\'s only just got going!', left: 'He has laid the flowers down before a henhouse.',
  stands: 'He has seen it in your face',
  stays: [['They didn\'t? Neither of them?', 2800], ['Not so loud. There\'s eleven of us, and we\'ve brought sandwiches.', 3400], ['I\'ll tell them on the way home. After the pass, when it\'s downhill. You have mine, I couldn\'t now.', 4200]],
  end: { good: 'One of them knows. He will tell the others when it is downhill.', bad: 'Behind you eleven people have begun, all at once.' },
  share: 0.3, coins: 20, goods: { stew: 1 },
}, () => spot('come_to_weep'));

export const MARCHSIDE: readonly Piece[] = [ROPE, FORTY, PLUM, CHRISTENING, EXCUSE, SHELF, SHEET, PEBBLE, BOOT, AT_FOUR, FORTY_ONE, BUCKET, CLOUDS, LATE, BEAR, BLUE_LEFT, QUIET, TUNE, LOFT, SPADE, CHAIR, LEADS, STOOL, CHAIRS, WHEEL, WEEPERS];
