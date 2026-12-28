import { siteById } from '@frontier/shared';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Piece } from '../../vale/pieces.ts';
import { passing } from './passing.ts';
import { squareOf, wayFrom, type P } from './road.ts';

/**
 * Who comes up to one on the Skerrow coast, told like those of the other countries (roadside.ts, woodside.ts, fenside.ts): half a minute, nothing to click, and one can
 * walk on. There is a ship out there, everybody knows what is to happen to her on Thursday, and everybody is getting ready for it, in a small way. They mean no harm.
 * They stand on the long stretches of the thread (regions/skerrow/tales/charlotte.ts), in the order in which one walks it; and whoever has met nobody for a while is looked
 * for by the next of them whose words fit (`roams`).
 */
const did = (p: PlayerEntity, ...ids: readonly string[]): boolean => ids.some((id) => p.tales.done.includes(`tale:skerrow:${id}`) || p.tales.active.some((t) => t.id === `tale:skerrow:${id}`));
const after = (p: PlayerEntity, id: string): boolean => p.tales.done.includes(`tale:skerrow:${id}`);
const here = (p: PlayerEntity): boolean => p.level >= 15 && p.level <= 25;
/** While she still lies there. Nobody sells one a card for a ship that has come in. */
const before = (p: PlayerEntity): boolean => here(p) && !after(p, 'lit');
const told = passing(here, 22);

const site = (id: string): P => { const { x, z } = siteById(id)!; return { x, z }; };
const lazy = (make: () => P): (() => P) => { let p: P | undefined; return () => (p ??= make()); };
/** On the track people really walk, said from the nearest thing of the land: when that moves, he moves along. */
const beside = (id: string, dx: number, dz: number): (() => P) => lazy(() => { const s = site(id); return { x: s.x + dx, z: s.z + dz }; });

// ── In by the road from the south ───────────────────────────────────────────────

/** The first one meets, before one knows what it is about: she has the cards to choose, and it is for Thursday. */
const CARDS = told({
  roams: true, id: 'cards', title: 'Willow or Anchor', body: 'folk_priestess', name: 'A Woman With Samples', comes: 'A woman with a tray of black-edged cards is hurrying after you, holding them down with her chin',
  meant: before,
  opens: [['You\'ve an honest face! Willow, or anchor?', 3000], ['It\'s for the top of the card. The willow\'s a bit more, but it doesn\'t smudge.', 3800]],
  goes: 'Anchor, then! It\'ll have to be anchor!', left: 'She has written down "anchor", and is not happy with it.',
  stands: 'She is holding two of them side by side',
  stays: [['The willow. Yes. That\'s what I thought. It\'s kinder.', 3200], ['It\'s eleven names, and one of them\'s got two t\'s. I do like to get it right.', 3800], ['No, they\'ve not died! It\'s for Thursday.', 3000], ['That\'s for your trouble. Mind the edge, it comes off on you.', 3000]],
  end: { good: 'There is a black smudge on your thumb.', bad: 'One of the cards has blown after you. "Sadly missed." There is a line left free.' }, share: 0.3, coins: 30,
}, lazy(() => wayFrom('skerrow', site('waystone_8'), squareOf('skerrow', 'haven'), 230)));

// ── From the Hard round by the bridges ──────────────────────────────────────────

/** The Box pays for four who weep. One of them is new. */
const WEEP = told({
  roams: true, id: 'weep', title: 'In Moderation', body: 'folk_farmwife', name: 'A Hired Mourner, New', comes: 'Somebody in borrowed black is coming towards you, sobbing. She stops, and looks at a piece of paper',
  meant: (p) => before(p) && did(p, 'twelve'),
  opens: [['Was that too much?', 2400], ['It\'s two shillings, and tea. "Weep, in moderation." How much is that?', 3800], ['I\'ve got till Thursday to get it right.', 2800]],
  goes: 'You could have SAID if it was too much!', left: 'Behind you somebody is sobbing, a little less.',
  stands: 'She is trying it again',
  stays: [['Hoo. Hoo-hoo.', 2600], ['No. It sounds like an owl. I\'ve never lost anybody, that\'s the trouble.', 3600], ['I saw one of them wave, off that ship. He\'d got a red scarf.', 3400], ['Oh.', 2000], ['Oh, that\'s it, isn\'t it? That\'s the one.', 3400]],
  end: { good: 'She has got it right. She would sooner not have.', bad: 'She is going to ask for it in writing.' }, share: 0.3, coins: 12, goods: { bread: 2 },
}, beside('waystone_46', 106, 51));

// ── From the bridges up to the chapel ───────────────────────────────────────────

/** Of the Black Pennant, and still doing the half of it that nobody pays for any more. */
const BLANKET = told({
  roams: true, id: 'blanket', title: 'Fourteen Off, All Dry', body: 'pirate_cutlass', name: 'A Pirate With a Blanket', comes: 'A man of the Pennant is coming up from the beach, with both hands where you can see them, and a blanket over them',
  meant: (p) => before(p) && did(p, 'over_the_water', 'calendar', 'soup'),
  opens: [['Don\'t! I\'m not at work!', 2600], ['We used to take them off. All of them. I did the soup.', 3400], ['It was good soup.', 2400]],
  goes: 'I still put the kettle on! I just don\'t tell anybody!', left: 'He is folding the blanket again, in four.',
  stands: 'He is looking for something to do with his hands',
  stays: [['I go out by myself now. Afterwards, when the others are counting.', 3600], ['It\'s a small boat. I can only ever take the one.', 3400], ['You have to choose, you see. Nobody tells you that about a small boat.', 3800], ['Take the blanket. I\'ve got the other thirteen.', 3000]],
  end: { good: 'It is a good blanket. It has never been used.', bad: 'He has gone back down. There is smoke from the kettle.' }, share: 0.3, coins: 18, goods: { stew: 1 },
}, beside('waystone_46', -130, -169));

/** Eleven have come by cart, and somebody has to get them up the hill. */
const COFFIN = told({
  roams: true, id: 'coffin', title: 'It Says "Assorted"', body: 'folk_carter', name: 'A Woman With a Coffin', with: { body: 'carried_coffin', ahead: 1.25 }, comes: 'Somebody is pushing a coffin up the hill in front of her, on a sledge',
  meant: (p) => before(p) && did(p, 'two_sails', 'over_the_water', 'eleven_more'),
  opens: [['Is it far to the chapel? It\'s always far to the chapel.', 3200], ['Eleven of them. "Assorted sizes." I\'ve done ten.', 3400]],
  goes: 'It isn\'t heavy! That\'s the funny thing!', left: 'It isn\'t heavy. That is the funny thing.',
  stands: 'She is sitting down on it',
  stays: [['I\'m not supposed to sit on them. But who\'s to mind?', 3200], ['I got in one, once, for a dare. You can hear the sea in it. Like a shell.', 3800], ['They\'re all for tall men. How do they know that they\'re tall?', 3600], ['Well. This won\'t get anybody buried.', 2800]],
  end: { good: 'She has given you half of her cheese. It has sawdust on it.', bad: 'The sledge squeaks for a long way.' }, share: 0.3, coins: 8, goods: { stew: 1, bread: 1 },
}, beside('skerrow_ruin_3', -73, 315));

// ── From the Cape over the Ling ─────────────────────────────────────────

/** One of the sixty. He is only out because of the sign. */
const PLAGUE = told({
  roams: true, id: 'plague', title: 'Does It Want a Second E', body: 'folk_monk', name: 'Nobody, With a Paintbrush', comes: 'A man with a pot of red paint has stepped out from behind a sign. He seems to think that you can\'t see him',
  meant: (p) => here(p) && did(p, 'smoke'),
  opens: [['You haven\'t seen me. I\'m dead.', 2800], ['I only came out for the sign. The rain gets at the P, and then it says "LAGUE", and people come and look.', 4400]],
  goes: 'If you catch it, it\'s your own fault! I\'ve put it in RED!', left: 'He is painting a skull underneath. It is smiling.',
  stands: 'He would like to know how one spells it',
  stays: [['Does it want a second E? I had a bet on.', 3000], ['It was "Flooding" at first. But then it was a dry summer.', 3200], ['Eleven years I\'ve kept people off with that. You\'re the first who\'s walked past it with a basket.', 4200], ['Is it eggs? Tell them that I found you. No. Tell them you didn\'t see me.', 3600]],
  end: { good: 'You have not seen anybody, and he has given you something for it.', bad: 'The sign says "PLAGUEE".' }, share: 0.3, coins: 24, goods: { potion: 1 },
}, beside('waystone_47', 361, 112));

/** Two more of them, on the way down to the water. Under the boat it is dark, and they do not agree about the way. */
const LEGS = told({
  roams: true, id: 'legs', title: 'A Boat With Legs', body: 'folk_farmer', name: 'The Front of a Boat', with: { body: 'turned_boat', ahead: -1.05 }, comes: 'A rowing boat is coming down through the heather, keel up. It has four legs',
  meant: (p) => here(p) && did(p, 'smoke', 'oil', 'hawser'),
  opens: [['Is somebody there? We can\'t see anything but feet.', 3000], ['Are those sixteen-hole boots? He says that they\'re the giant\'s. They\'re not, are they?', 4000]],
  goes: 'They\'re going away! I told you that they weren\'t his!', left: 'The boat has turned round once, and is going on the wrong way.',
  stands: 'It has stopped. The back of it bumps into the front',
  stays: [['We got it out from under his nose. He was asleep, with his hand on it.', 3800], ['He\'d put a blanket over her. I felt bad about the blanket.', 3400], ['Which way\'s the sea? No, don\'t point, we can\'t see you point. Say it.', 3800], ['Left. He says he said left.', 2800]],
  end: { good: 'They have gone left. In a while there is a splash, and somebody cheers.', bad: 'Out on the Ling a boat is having an argument.' }, share: 0.3, coins: 16, goods: { swift: 1 },
}, beside('waystone_47', 56, 77));

// ── Between Wrackstead, the sands and home ──────────────────────────────────────

/** From the Stormglass, half a pint of it. It got out in the kitchen. */
const BREEZE = told({
  roams: true, id: 'breeze', title: 'Good for Drying', body: 'folk_child', name: 'A Girl With an Empty Bottle', comes: 'A girl is running about in zigzags, holding a bottle upside down over her head',
  opens: [['Did it go past you? It\'s only a small one! It\'s a breeze!', 3200], ['Mum bought it for the sheets, and I took the cork out to see.', 3400]],
  goes: 'It\'s in your HAIR! It\'s going with you!', left: 'Your hair is blowing about. Nobody else\'s is.',
  stands: 'Something is going round your ankles',
  stays: [['Stand still! It likes people who stand still!', 2800], ['It\'s not a bad one. It\'s just never been anywhere.', 3000], ['There. No. There! Put your thumb on it!', 2800], ['It\'s warm. It thinks that you\'re somebody. Mr Vane says they do, at first.', 3800]],
  end: { good: 'It is in the bottle again. It has blown your cloak dry, out of gratitude.', bad: 'It goes with you as far as the next corner, and then it has seen a gull.' }, share: 0.3, coins: 6, goods: { swift: 1, bread: 1 },
}, beside('waystone_9', 9, 191));

/** The Host has forty ships lying off, and somebody has to know which of them that is. */
const LAMPS = told({
  roams: true, id: 'lamps', title: 'Not on My List', body: 'host_ganger', name: 'A Lieutenant With a Telescope', comes: 'An officer of the Host has put away his telescope, and is coming over. He has left his men behind',
  meant: (p) => before(p) && did(p, 'over_the_water', 'as_ordered', 'what_time'),
  opens: [['You\'re from here? That ship, with the lamps. She isn\'t on my list.', 3400], ['I asked in the town. They said, "What ship?"', 3000], ['One can read by her!', 2000]],
  goes: 'I shall have to put something! I shall put "lamps"!', left: 'He has written "lamps".',
  stands: 'He is holding out the telescope to you',
  stays: [['There. By the rail. He\'s got a goat on a string, and he\'s showing it the coast.', 3800], ['I\'ve sent in a report. It came back. "Not our Thursday."', 3400], ['I\'ve been in this army for six years. I know when nobody\'s telling me.', 3400], ['I haven\'t seen you either. Go on.', 2600]],
  end: { good: 'He looks after you for some time. Then he turns the telescope back to the ship.', bad: 'Twenty paces on he is asking a goat.' }, share: 0.3, coins: 40,
}, beside('waystone_9', -32, -12));

// ── Up to the Cape on the Thursday, and home again ──────────────────────────────

/** They have always gone to look. One brings something to sit on. */
const PICNIC = told({
  roams: true, id: 'picnic', title: 'A Good Place on the Cliff', body: 'folk_farmwife', name: 'Somebody\'s Aunt, in Good Black', with: { body: 'carried_chair', ahead: 0.62, up: 0.5, down: true }, comes: 'An elderly lady in her good black is coming up the hill behind you, carrying a chair',
  meant: (p) => before(p) && did(p, 'date_on_it', 'what_time'),
  opens: [['Are you going up for it? You want to be early. By six it\'s all hats.', 3600], ['I\'ve been to every one since the Petrel. One owes it to them, to look.', 3800]],
  goes: 'You\'ll only get a hat!', left: 'You will only get a hat.',
  stands: 'She has put the chair down for you, and stays standing herself',
  stays: [['You sit. You look as if you were going to do something.', 3200], ['We never do, you know. We say, "Oh, look." And somebody\'s got a flask.', 3800], ['My sister said to me, last time: "What if one of us shouted?"', 3600], ['And we all looked at our shoes. Is somebody going to shout? I should like to be there.', 4200]],
  end: { good: 'She is walking faster than she was, and has left the chair where it is.', bad: 'She has a good place, and somebody is passing round the biscuits.' }, share: 0.3, coins: 10, goods: { stew: 2 },
}, beside('waystone_46', -207, -243));

/** After it, on the way down: nobody on this coast has ever seen one come in. */
const BOOT = told({
  roams: true, id: 'one_boot', title: 'Is She In?', body: 'folk_innkeeper', name: 'A Woman With One Boot On', comes: 'Somebody is running up the hill towards you, with a lamp, and one boot on',
  meant: (p) => here(p) && after(p, 'lit'),
  opens: [['Is she in? Is she IN?', 2200], ['It went by the kitchen window! The light! I\'d forgotten it did that!', 3200], ['It goes right over the dresser!', 2400]],
  goes: 'I\'ll go and LOOK, then! I\'ve only ever seen the other thing!', left: 'She is running back down again. Behind her the light goes over the dresser.',
  stands: 'She has to hold on to you',
  stays: [['He used to say, "That\'s her," and turn over and go to sleep. Every night. For nine years.', 4000], ['And I\'d be lying there, thinking: that great lamp, in people\'s bedrooms.', 3600], ['It\'s in all the bedrooms! They\'ve all got their lamps lit, all down the hill! Nobody\'s in bed!', 4200], ['I\'m going to go and stand on that quay in my nightgown.', 3200]],
  end: { good: 'All down the hill there are lamps in the windows, and they are going out into the street.', bad: 'All down the hill there are lamps in the windows.' }, share: 0.3, coins: 20, goods: { stew: 1 },
}, beside('skerrow_ruin_3', -104, 27));

/** It is Thursday night, he has it on a list, and there is nothing for him to do. */
const DAWN = told({
  roams: true, id: 'bearers', title: 'Four, Hired by the Hour', body: 'folk_miner', name: 'A Bearer, One of Four', comes: 'Four men\'s worth of shoulders are coming up the road in black gloves. Three of them stay by the wall',
  meant: (p) => here(p) && after(p, 'lit'),
  opens: [['We\'re for the chapel. Eleven, for the morning. We were told eleven.', 3400], ['Only there\'s singing down there. There\'s never singing BEFORE.', 3400]],
  goes: 'We\'re paid either way! Aren\'t we? Are we paid either way?', left: 'Four people are standing in the road, and taking their gloves off.',
  stands: 'He is taking his gloves off, one finger at a time',
  stays: [['None? None at all?', 2800], ['Twenty years I\'ve carried for the Box, and I never asked why it was so light.', 3800], ['I thought that I was getting stronger.', 2800], ['Lads! We\'re for the Hard! There\'s luggage!', 3000]],
  end: { good: 'They are running. One of them has thrown his gloves into the ditch.', bad: 'One of them says that they could go and look. Just look.' }, share: 0.3, coins: 16, goods: { potion: 1 },
}, beside('waystone_46', 25, 16));

// ── Anywhere between the bridges and the rigs ───────────────────────────────────

/** He takes bets on it. It is for a good cause. */
const ODDS = told({
  roams: true, id: 'odds', title: 'A Tenth for the Widows', body: 'folk_peddler', name: 'A Man With a Slate', comes: 'A man with a slate round his neck is waving to you. He has a piece of chalk behind each ear',
  meant: before,
  opens: [['Quarter past six, or half past?', 2600], ['For Thursday! What time she touches! It\'s two to one on the quarter.', 3600], ['A tenth goes to the widows.', 2400]],
  goes: 'I\'ll put you down for the half!', left: 'You are down for the half.',
  stands: 'He is holding out the chalk to you',
  stays: [['You could have twenty past. Nobody\'s got twenty past.', 3200], ['There was one said "Never". I\'d no column for that. I had to give him his penny back.', 4000], ['He looked at me. Like you\'re doing.', 2800], ['I\'ve been thinking what the odds would be. On never. Here, have the penny.', 3600]],
  end: { good: 'He has drawn another column. It is a narrow one.', bad: 'Somebody behind the wall wants to know if it is too late for ten to.' }, share: 0.3, coins: 22,
}, beside('waystone_9', 138, -18));

/** Off the old light. It has not rung for eleven years, and she sees to it that it doesn't. */
const BELL = told({
  roams: true, id: 'fogbell', title: 'Don\'t Let It Swing', body: 'folk_farmwife', name: 'A Woman With Something Under Her Coat', comes: 'A woman is coming towards you with tiny steps, holding something large under her coat with both arms',
  meant: before,
  opens: [['Don\'t bump me! It\'s the bell!', 2600], ['Off the old light. For fog. They wanted it out of the way, so I\'ve had it under the bed.', 4000]],
  goes: 'It\'s all right! It didn\'t! It only nearly did!', left: 'Behind you somebody is standing quite still, with her eyes shut.',
  stands: 'Her arms are getting tired',
  stays: [['Hold it a minute. By the clapper. I\'ve got to scratch.', 3200], ['I walk it about, a bit. It can\'t be good for it, lying down.', 3400], ['Oh, you\'ve let it. Oh, don\'t.', 2600], ['Sh. Listen!', 2800], ['That\'s theirs. That\'s the ship\'s. She\'s ANSWERED.', 3600]],
  end: { good: 'It was only the one note. Out on the water somebody has rung back, twice, politely.', bad: 'She is walking on. It takes her an hour for a mile, she says, but there has never been a sound.' }, share: 0.3, coins: 14, goods: { bread: 2 },
}, beside('waystone_8', -47, -137));

/** From the ship, with leave until supper. It is about a cake. */
const CAKE = told({
  roams: true, id: 'friday_cake', title: 'For Friday', body: 'folk_fisher', name: 'The Second Mate of the Charlotte', comes: 'A man with a red scarf is hurrying after you, very pleased about something, with his hat in his hand',
  meant: before,
  opens: [['Please! A baker, is there one?', 2400], ['It is our captain\'s birthday, on Friday. He will be twenty-three.', 3200], ['We are in on Thursday, so there is time!', 2600]],
  goes: 'Thank you! Everybody here is so kind!', left: 'He is waving his hat. He has a very good coat on, for the occasion.',
  stands: 'He would like to show you something',
  stays: [['I have been to one lady. I said, for eleven people, for Friday. And she began to cry.', 4200], ['I said, it need not be a large cake.', 2800], ['Then she gave me her own. Off the table. She would not take money. You have some.', 4000], ['What a town! I shall write to my mother.', 2800]],
  end: { good: 'It is seed cake. You have some difficulty with it.', bad: 'He has stopped somebody else. She has put her apron over her face.' }, share: 0.3, coins: 10, goods: { stew: 2 },
}, beside('skerrow_town_harbour', -66, 68));

/** Nine yards of it, for eleven years. */
const YARDS = told({
  roams: true, id: 'nine_yards', title: 'It Would Do for Beans', body: 'folk_grocer', name: 'A Widow With Her Sleeves Rolled Up', comes: 'A woman in black is coming along the way, winding something round her hand as she walks',
  meant: (p) => here(p) && after(p, 'lit'),
  opens: [['You\'re the one with the door! I was looking for you.', 2800], ['Nine yards of ribbon I\'ve got. I went to put it on this morning, and I couldn\'t think who for.', 4200]],
  goes: 'It\'ll do for the beans, then! I\'ve got beans!', left: 'There is a woman behind you, tying up a rose. She has plenty of ribbon.',
  stands: 'She has cut you a piece with her teeth',
  stays: [['My sister\'s using hers for the goat. It looks very smart.', 3200], ['They\'ll have to be told, you know. The ones that are, well. That aren\'t.', 3600], ['He\'s not going to know what to do with his hands. Nor am I.', 3400], ['Have that. It\'s good ribbon. It\'s only been sad.', 2800]],
  end: { good: 'You have half a yard of black ribbon, and it has been ironed.', bad: 'From somewhere behind the wall comes the sound of beans being tied up, briskly.' }, share: 0.3, coins: 12, goods: { stew: 1 },
}, beside('waystone_46', 67, 107));

// ── In the last days, when one knows most of it ───────────────────────────────

/** Everybody says that she is waiting for a pilot. This is he. */
const PILOT = told({
  roams: true, id: 'pilot', title: 'A Cold, Till Friday', body: 'folk_fisher', name: 'The Pilot', comes: 'A man in a very good cap is coming towards you. He has seen the lamps out there, and pulls his scarf up over his nose',
  meant: (p) => before(p) && did(p, 'smoke', 'as_ordered', 'date_on_it'),
  opens: [['I\'d go out to her. I\'m the pilot.', 2600], ['Only I\'ve got a cold. Since Monday. It\'s paid up till Friday.', 3400]],
  goes: 'Atchoo! You see? It\'s a real one!', left: 'He has sneezed after you. It was not much of a sneeze.',
  stands: 'He has forgotten to cough',
  stays: [['It\'s my nineteenth. They send the money round with a lemon.', 3200], ['I used to bring them all up here. In fog. Once with a bucket on my head, for a bet.', 4000], ['She\'s got a little flag up. That\'s me. It means, "Please."', 3200], ['It\'s clearing up, I think. The cold. Don\'t tell anybody.', 3200]],
  end: { good: 'He has given you the lemon.', bad: 'He is walking up and down by the wall, and coughing at the water.' }, share: 0.3, coins: 19, goods: { potion: 1 },
}, beside('waystone_9', 84, 134));

/** She talks to them every morning. She has not got the right word for it. */
const FLAGS = told({
  roams: true, id: 'flags', title: 'Only "Good Morning"', body: 'folk_child', name: 'A Girl With Two Tea Towels', comes: 'A girl is running up to you with a tea towel in each hand',
  meant: (p) => before(p) && did(p, 'soup', 'lusk', 'in_his_cupboard'),
  opens: [['Can you do flags? I can only do "Good morning". And "cake".', 3400], ['They always do it back! All eleven, in a row!', 2800]],
  goes: 'What\'s the one for "Don\'t"? Does ANYBODY know the one for "Don\'t"?', left: 'Behind you somebody is saying good morning to a ship.',
  stands: 'She is holding out one of the tea towels to you',
  stays: [['Stand there. Arm out. No, the other out.', 2800], ['I asked at school for "Go away". He said that we don\'t do that one till spring.', 3800], ['So I did "Good morning. Good morning. GOOD MORNING." Very cross.', 3600], ['They took their hats off.', 2600]],
  end: { good: 'Out there eleven people are saying good morning. She says it back, very cross.', bad: 'She has got it right. It is a beautiful good morning.' }, share: 0.3, coins: 6, goods: { bread: 2 },
}, beside('waystone_46', -33, -27));

/** There were six of them. It is always the same tune. */
const DRUM = told({
  roams: true, id: 'drum', title: 'It\'s the Waiting They Pay For', body: 'folk_smith', name: 'The Band', with: { body: 'band_drum', ahead: 0.48, up: 0.62, down: true }, comes: 'Boom. A man with a drum on his stomach is coming up the way. Boom. One step to each',
  meant: (p) => before(p) && did(p, 'as_ordered', 'date_on_it'),
  opens: [['I\'m the band. For Friday. There were six of us, but it\'s always the same tune.', 3800], ['Boom. And then you wait. It\'s the waiting they pay for.', 3400]],
  goes: 'You\'re too FAST for it! Nobody can cry at that speed!', left: 'Boom, it goes behind you. And then for a long time nothing.',
  stands: 'He has missed a beat, and is looking at his hand',
  stays: [['I know another one. We had it for weddings. It goes quicker.', 3200], ['I did it this morning, in the shed, with the door shut. Very quietly.', 3600], ['The goat stood up.', 2200], ['I\'ll do four bars. If anybody comes, it was you.', 3000]],
  end: { good: 'He is going on up the way, two booms to the step, and looking round at each corner.', bad: 'He has found the old beat again. It is a very good slow one.' }, share: 0.3, coins: 18, goods: { stew: 1 },
}, beside('waystone_8', 56, 56));

/** One of the sixty. It was only to be for the one winter. */
const TOY = told({
  roams: true, id: 'toy', title: 'It Was for a Three-Year-Old', body: 'folk_monk', name: 'Nobody, With a Parcel', with: { body: 'toy_boat', ahead: 0.42, up: 0.86, down: true }, comes: 'A man is coming along with his head down, carrying something in paper, very carefully',
  meant: (p) => here(p) && did(p, 'you_never_saw_me', 'oil'),
  opens: [['You didn\'t see me. What does a girl of eleven like?', 3000], ['I carved it the first winter. She was three.', 3000]],
  goes: 'Not boats! I THOUGHT not boats!', left: 'He is wrapping it up again.',
  stands: 'He has put it down in front of you, and is unwrapping it',
  stays: [['It floats. I try it on her birthdays, in the trough.', 3200], ['I\'ve seen her. From up here, on washing days. She\'s got my ears, poor thing.', 3800], ['I never painted it. I always thought, she\'ll want to say what colour.', 3600], ['That\'s it. She can paint it. You don\'t get too old for paint.', 3200]],
  end: { good: 'He has gone to see about a brush.', bad: 'He is still standing there with his parcel.' }, share: 0.3, coins: 11, goods: { stew: 1 },
}, beside('waystone_47', -66, 62));

export const COASTSIDE: readonly Piece[] = [CARDS, WEEP, BLANKET, COFFIN, PLAGUE, LEGS, BREEZE, LAMPS, PICNIC, BOOT, DAWN, ODDS, BELL, CAKE, YARDS, PILOT, FLAGS, DRUM, TOY];
