import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Piece } from '../../vale/pieces.ts';
import { amberSpot } from './amberways.ts';
import { passing } from './passing.ts';

/**
 * Whom one meets out on the grass. Everybody there wants to know whose turn it is, and nobody is ashamed to ask. All of them go about and look for people
 * (`roams`, vale/pieces.ts), each from a level on, so that somebody is left for the last hour as well.
 */
const from = (least: number) => (p: PlayerEntity): boolean => p.level >= least && p.level <= 33;
const about = passing(from(24), 30);

// ── From Haysend, where nothing may burn ──
const WARM: Piece = about({
  roams: true, id: 'anythingwarm', title: 'Anything Warm', body: 'folk_farmer', name: 'A Volunteer With a Bucket', comes: 'A man with a bucket is running towards you, and is looking at your forehead',
  opens: [['Stop there! You\'ve a warm face.', 2600], ['I\'m to watch for anything warm. It\'s my Tuesday.', 3000], ['I\'ve had a cow, a stove that wasn\'t lit, and you.', 3000]],
  goes: 'You\'re SMOKING! No! That\'s DUST! Carry on!', left: 'He is putting out a stone that has been in the sun.',
  stands: 'He has lifted the bucket, and is taking aim',
  stays: [['There. Damped. Don\'t shake it off, it\'s to soak in.', 3000], ['I\'ve to put you in the book. How do you spell "traveller"?', 3400], ['And that\'s for the inconvenience. Everybody gets it. It\'s only ever been the cow.', 3800]],
  end: { good: 'You are wet to the collar, and stand in a book as "Attended. Extinguished."', bad: 'Behind you something hisses. It was a very warm stone.' }, share: 0.3, coins: 52,
}, () => amberSpot('anythingwarm'));

const WEIGHT: Piece = about({
  roams: true, id: 'bythestone', title: 'Four Bales, or Five', body: 'folk_grocer', name: 'A Woman From the Exchange', comes: 'A woman is walking round you, a good way off, with her head on one side',
  opens: [['Don\'t mind me. I\'m only seeing what you\'d come to.', 3000], ['In hay. It\'s how one says it here. I\'m nine bales, in the winter.', 3400], ['You\'re four. Five, if you stood up straight.', 2800]],
  goes: 'THREE, from the back! It\'s how you WALK!', left: 'She is looking at a tree now, and has got out a pencil.',
  stands: 'She has put her arms round you, and lifted',
  stays: [['Oh! There\'s more to you than one would think.', 2800], ['Is that all boots? Five. I\'ll put five and a wisp.', 3000], ['I pay a deposit on anything over five. If you go up in the spring, you\'ll come to me first?', 4000]],
  end: { good: 'You are worth five bales and a wisp, and have it in writing.', bad: 'Somewhere it is written down that you are three bales, seen from the back.' }, share: 0.3, coins: 61,
}, () => amberSpot('bythestone'));

const CANDLES: Piece = about({
  roams: true, id: 'coldcandles', title: 'For Looking At', body: 'folk_peddler', name: 'A Man With a Tray of Candles', comes: 'A pedlar is coming towards you, and holds up a candle that has never been lit',
  opens: [['Candles! Never been lit! Never will be!', 2800], ['You hold it up, in the dark, and you think of what it would be like.', 3400], ['My wife can read by one. She knows the book.', 3000]],
  goes: 'You\'ll be SORRY when it\'s dark! Everybody\'s sorry THEN!', left: 'He is holding one up, and has shut his eyes.',
  stands: 'He has put one into your hand, and closed your fingers round it',
  stays: [['Now. Shut your eyes. Can you see it?', 2800], ['There! You smiled. That\'s the good ones do that.', 2800], ['You keep that. I\'ve had it nineteen years, and it\'s not gone down at all.', 3800]],
  end: { good: 'You have a candle. It is as long as on the day it was made, and that is what is good about it.', bad: 'He has nineteen candles and nineteen years.' }, share: 0.3, coins: 9, goods: { potion: 1 },
}, () => amberSpot('coldcandles'));

const TIN: Piece = about({
  roams: true, meant: from(25), id: 'itsasleep', title: 'It\'s Asleep', body: 'folk_child', name: 'A Boy With a Tin', with: { body: 'lake_lantern', ahead: 0.42, up: 0.62 }, comes: 'A boy is coming towards you on tiptoe, with a tin held out in front of him, and there is light in it',
  opens: [['Shh. It\'s asleep.', 2400], ['It\'s not a spark! It\'s only little. It ate a match, and then it lay down.', 3400], ['You won\'t tell Captain Sedge? She\'d want to see it. She\'d want it too MUCH.', 3600]],
  goes: 'It\'s only a POTATO! It\'s a hot POTATO!', left: 'He has put his cap over the tin. The cap is getting brown in the middle.',
  stands: 'He has lifted the lid a little way, for you',
  stays: [['Don\'t breathe on it. It gets ideas.', 2600], ['I\'m going to put it in the lake. Tomorrow. I\'ve said that since Sunday.', 3600], ['You\'ve got a nice face when it\'s lit. Here, that\'s my dinner. I couldn\'t eat it now.', 3800]],
  end: { good: 'He has gone towards the lake. He has gone a little way past it.', bad: 'Somebody is telling a tin that there is nobody there.' }, share: 0.3, coins: 6, goods: { bread: 1, stew: 1 },
}, () => amberSpot('itsasleep'));

// ── From Drywell, where they queue ──
const AFTER: Piece = about({
  roams: true, meant: from(25), id: 'afteryou', title: 'What Is It For?', body: 'folk_farmer', name: 'A Man Who Is After You', comes: 'A man has stopped behind you. When you go on, he goes on',
  opens: [['I\'m after you.', 2200], ['I don\'t know yet what it\'s for. One gets in early.', 3000], ['The best things I\'ve had, I didn\'t know what they were till I was third.', 3600]],
  goes: 'You\'ve moved UP! Wait! I\'m COMING!', left: 'He is standing where you stood, and looking to see what there was.',
  stands: 'He has put down a stone behind you, and is sitting on it',
  stays: [['Is it a well? You don\'t look like a well.', 2800], ['Nobody behind me. That\'s either very good, or we\'re the only ones.', 3400], ['Well, it\'s been a pleasure. I got to the front, didn\'t I? You\'re what it was. Here.', 4000]],
  end: { good: 'You were at the end of a queue, and somebody was glad of it.', bad: 'He has let you go first. He says that he is in no hurry.' }, share: 0.3, coins: 58,
}, () => amberSpot('afteryou'));

const NINE: Piece = about({
  roams: true, meant: from(25), id: 'fourtwelve', title: 'Four Hundred and Twelfth', body: 'folk_child', name: 'A Girl With a Stone', comes: 'A little girl is carrying a stone towards you, with both arms, and with her chin on it',
  opens: [['This is my gran.', 2400], ['It\'s only her STONE. She\'s keeping my place for me till I\'m big.', 3200], ['I\'m four hundred and twelfth. I\'ll be nine, then.', 3000]],
  goes: 'You\'re not even IN it! You\'ve no NUMBER!', left: 'She is telling the stone what you looked like.',
  stands: 'She has given you the stone to hold, and is shaking out her arms',
  stays: [['Not like THAT! She doesn\'t like to look at the ground.', 2800], ['I know what I\'ll say, when I\'m there. I\'ll say, "It\'s my turn, but you can have some."', 3800], ['Thank you. She says that you\'ve warm hands. That\'s for you, it\'s from my pocket.', 3600]],
  end: { good: 'It is a curd, with some fluff on it, and it was in the queue as well.', bad: 'She has moved the stone up by one. Now she is four hundred and eleventh.' }, share: 0.3, coins: 4, goods: { bread: 2 },
}, () => amberSpot('fourtwelve'));

const SISTER: Piece = about({
  roams: true, meant: from(26), id: 'hersister', title: 'All Her Sister', body: 'folk_farmwife', name: 'A Woman Who Let One In', comes: 'A woman is coming towards you, and is counting on her fingers, and has run out of them',
  opens: [['I let one in. One! She\'d a baby.', 2800], ['And then there was her sister. And then there was HER sister.', 3200], ['There\'s eleven of them now, and I\'ve only seen the one baby. They hand it back.', 3800]],
  goes: 'And they\'ve all got the same HAT!', left: 'She is asking a gorse bush whether it is anybody\'s sister.',
  stands: 'She is looking you in the face, to see if there is a likeness',
  stays: [['You\'re not one? No. You\'ve not got the nose.', 2800], ['I\'d not mind, only that I held it for a bit, as well. It\'s a lovely baby.', 3400], ['I\'ve knitted it something. It won\'t get it, it\'s never the same arm. You have it.', 3800]],
  end: { good: 'You have one very small sock. It keeps the coins in nicely.', bad: 'There are twelve of them. The twelfth has a beard.' }, share: 0.3, coins: 66,
}, () => amberSpot('hersister'));

const POCKETS: Piece = about({
  roams: true, meant: from(26), id: 'heavypockets', title: 'Heavy Pockets', body: 'cutthroat', name: 'A Man Who Clinks', comes: 'A man is trying to run away from something, and does not get on, because his pockets are full of stones',
  opens: [['I took them for a joke! Forty! You should see how they looked!', 3400], ['I can\'t sleep. They\'ve all got a thumb on, and it\'s always looking at you.', 3400], ['I\'d put them back. But I don\'t know who\'s FIRST!', 3000]],
  goes: 'Don\'t tell them you SAW me! They\'d only wait!', left: 'He is laying them out on the ground, in a row, and then in another one.',
  stands: 'He has emptied one pocket, and is putting them in a line before you',
  stays: [['That one\'s a widow. You can tell. She was very worn.', 2800], ['If I say "excuse me", they jump. I never meant it to be a word that people jump at.', 4000], ['I\'ll go and ask. I\'ll stand at the back, and I\'ll ask. You have that, it was for the drink after.', 4200]],
  end: { good: 'He has gone towards Drywell, at a walk, with his hands in his pockets, so that nothing knocks.', bad: 'He is still going, very slowly, as fast as he can.' }, share: 0.3, coins: 74,
}, () => amberSpot('heavypockets'));

const EIGHTH: Piece = about({
  roams: true, meant: from(26), id: 'aftergoat', title: 'After a Goat', body: 'host_levy', name: 'A Soldier Who Is Eighth', comes: 'A soldier of the Host is coming towards you, with his spear over his shoulder and a bucket on it',
  opens: [['Don\'t shoot. I\'m only stretching my legs. The goat\'s got my place.', 3400], ['I was sent to take the well. There was a line. So I went to the end of it.', 3400], ['That was on the ninth. I\'m eighth.', 2600]],
  goes: 'If they ask at the CAMP, I\'m still taking it!', left: 'He is hurrying back. One does not leave a goat for long.',
  stands: 'He has put down the bucket, and is sitting on it',
  stays: [['The sergeant came to fetch me. He\'s eleventh.', 2800], ['They bring you soup. Nobody\'s brought me soup before. I thought that it was a trick.', 3400], ['I can\'t send the pay home from here. You take that. When I\'m at the front I\'ll not want for anything.', 4200]],
  end: { good: 'The well at Drywell is being taken. It should not be past Wednesday.', bad: 'The goat has moved up. It is seventh now, and will not hear of it.' }, share: 0.3, coins: 87,
}, () => amberSpot('aftergoat'));

// ── From Windrest, where one is with somebody ──
const GRAVY: Piece = about({
  roams: true, meant: from(27), id: 'gravy', title: 'Gravy Has a Question', body: 'folk_huntress', name: 'A Girl, With Gravy', with: { body: 'mount_horse_brown', ahead: -2.2 }, comes: 'A girl is coming towards you, and a horse is walking behind her with his nose on her shoulder',
  opens: [['This is Gravy. He wants to know who you\'re with.', 3000], ['He says that you walk as if you\'d a stone in your shoe.', 3000], ['He\'s never been wrong about feet.', 2600]],
  goes: 'He says it\'s the LEFT one!', left: 'She is asking him what he meant by it. He is eating.',
  stands: 'The horse has put his nose into your hair, and is thinking',
  stays: [['He says you\'re all right. He says you want feeding up.', 3000], ['He was going to be called something else. But you should have seen him.', 3200], ['He says that\'s for you. It was his. He\'s only had the one side of it.', 3400]],
  end: { good: 'It is half a carrot cake. There was a stone in your left shoe.', bad: 'You have a stone in your shoe. It is the left one.' }, share: 0.3, coins: 12, goods: { swift: 1 },
}, () => amberSpot('gravy'));

const LOST: Piece = about({
  roams: true, meant: from(28), id: 'lostaperson', title: 'Somebody Has Lost a Person', body: 'mount_horse_grey', name: 'A Horse, by Himself', comes: 'A grey horse is coming towards you, by himself, with the reins over his neck',
  opens: [['(He looks at you. He looks at where your horse would be.)', 3400], ['(He looks behind him, a long way, and then at you again.)', 3400]],
  goes: '(He stamps, once.)', left: 'He is standing on the rise, and looking the way you went.',
  stands: 'He has come up quite close, and is breathing on your hand',
  stays: [['(He moves over a little, so that there is room beside him.)', 3400], ['(He leans on you. A horse is very heavy.)', 3200], ['(He straightens up. Far off somebody is whistling, two notes, over and over.)', 3800]],
  end: { good: 'He went at a walk, and then he did not. There was something in the saddlebag that he shook out for you.', bad: 'Far off somebody is whistling, two notes, over and over.' }, share: 0.35, coins: 21, goods: { might: 1 },
}, () => amberSpot('lostaperson'));

const NOTANY: Piece = about({
  roams: true, meant: from(29), id: 'notanymore', title: 'Not Any More', body: 'folk_knight', name: 'Somebody Who Got Down', comes: 'An old man is coming along on foot, very upright, and nods to you as if you had bowed',
  opens: [['Good day. I was chief of all this, once. For the year.', 3200], ['At midsummer I got down. It was a Tuesday. It was raining a little.', 3400], ['And the next one said, "Is that saddle dry?"', 2800]],
  goes: 'You needn\'t stand ASIDE! I only do it from HABIT!', left: 'He is walking on. He is quite small, and it suits him.',
  stands: 'He has sat down in the grass, and is patting it beside him',
  stays: [['Nobody tells you how good it is down here. One can see the beetles.', 3400], ['They came and asked me what to do, the first week. I said, I\'m not the one. And they went away. Wonderful!', 4400], ['I had this for the office. I never found out what it opens. You try.', 3400]],
  end: { good: 'You have the key of a chief. It opens nothing, and people stand up straighter when they see it.', bad: 'He has lain down on his back, to see what the lark does.' }, share: 0.3, coins: 91,
}, () => amberSpot('notanymore'));

// ── From the wagon ──
const LAKE: Piece = about({
  roams: true, meant: from(28), id: 'seenthelake', title: 'She\'s Never Seen the Lake', body: 'folk_carter', name: 'A Man With One Box', with: { body: 'supply_crate', ahead: 0.7, up: 0.35, down: true }, comes: 'A man is carrying a long box towards you, and is telling it what there is to see',
  opens: [['It\'s only my mother.', 2400], ['She\'s been in the back for six years, where you get the dust. I thought she\'d like a day out.', 4000], ['She never saw the lake. She always said, next year.', 3000]],
  goes: 'That was somebody in a HURRY, Mother! You\'d not have liked them!', left: 'He is telling her about you. It is quite kind.',
  stands: 'He has put her down beside you, with a good view',
  stays: [['Would you say good morning to her? She was particular about it.', 3200], ['There. She\'d have said that you\'ve nice manners, and are you eating.', 3400], ['I\'ve brought too much for the two of us. Take that. She\'d only say that I hadn\'t offered.', 3800]],
  end: { good: 'He has carried her on, to where one first sees the water, and turned her round.', bad: 'He has to put her down often. He says that it is so she can look.' }, share: 0.35, coins: 8, goods: { stew: 2 },
}, () => amberSpot('seenthelake'));

const LAUGHED: Piece = about({
  roams: true, meant: from(27), id: 'sincedrywell', title: 'Since Drywell', body: 'folk_reeve', name: 'A Man Who Is Being Laughed At', comes: 'Somebody in good clothes is coming towards you, quickly, and keeps looking over his shoulder',
  opens: [['Tell me honestly. Do I look funny?', 2800], ['They\'ve been at it since Drywell. Hoo hoo hoo. All of them.', 3000], ['I\'ve changed my hat. I\'ve changed my WALK.', 2800]],
  goes: 'It\'s the WALK, isn\'t it! You can SAY!', left: 'He has gone on, walking in a third way.',
  stands: 'He is turning round before you, slowly, with his arms out',
  stays: [['Nothing? Nothing on my back?', 2400], ['Then it isn\'t about me. It\'s only that they\'re hungry! Oh, thank heaven.', 3600], ['Hungry! That\'s all it is! Take that, with my compliments. I feel ten years younger.', 3600]],
  end: { good: 'He is walking on, quite like anybody, and is humming. Behind him it has gone very quiet.', bad: 'From the grass somebody says "Hoo", and then all of them.' }, share: 0.3, coins: 82,
}, () => amberSpot('sincedrywell'));

// ── From those who never forget ──
const CRUST: Piece = about({
  roams: true, meant: from(25), id: 'youhadapie', title: 'You Had a Pie', body: 'veldt_lancer', name: 'Somebody Who Has Seen You Before', comes: 'One of the Saighe is coming towards you, with one hand shut, and is looking at you as if you were late',
  opens: [['You are the one who had the pie.', 2800], ['On the road, before noon. It was cold ham. You looked at a bird.', 3400], ['You put down the crust, and you did not come back for it.', 3200]],
  goes: 'It will be with ME! Whenever you LIKE!', left: 'He has shut his hand again. He will know you.',
  stands: 'He has opened his hand. It is a crust',
  stays: [['I could not know whether you had finished.', 2800], ['My people have a good many crusts. It is difficult to know with yours.', 3400], ['There. Now I can think of something else. That was in the grass beside it.', 3400]],
  end: { good: 'You have your crust back, and a coin that was not yours, he says, but nearly.', bad: 'He is keeping it for you. It is written down nowhere, and he will not forget.' }, share: 0.3, coins: 55,
}, () => amberSpot('youhadapie'));

const AHAT: Piece = about({
  roams: true, meant: from(27), id: 'ahatwentby', title: 'It Went by Me', body: 'folk_farmer', name: 'An Old Man With Two Hats', comes: 'An old man is coming towards you with a hat on, and with another one in his hand',
  opens: [['Is this yours? No. I ask everybody.', 2800], ['It went by me, up on the rise. I ran after it, and I shouted, "A hat went by!"', 3800], ['There was a woman up there, with four legs, having a baby. And she said, "Thank you."', 4000]],
  goes: 'You\'ve got a HEAD like it! That\'s all I\'m SAYING!', left: 'He has put it on top of the other one, for the wind.',
  stands: 'He has put it on you, and stepped back',
  stays: [['That\'s thirty-nine years ago. I\'ve kept it brushed.', 3000], ['I\'ve often wondered what she\'d have called it, if it had been a sock.', 3400], ['No, it isn\'t yours. It only fits. Take the band, it\'s come off. Whoever it is won\'t mind.', 3800]],
  end: { good: 'You have the band of a hat. Up on the Ninth Wind there is somebody who would like to hear about it.', bad: 'He is asking somebody behind you. It is a post.' }, share: 0.3, coins: 64,
}, () => amberSpot('ahatwentby'));

const JOKE: Piece = about({
  roams: true, meant: from(29), id: 'understoodit', title: 'I Have Understood It', body: 'veldt_archer', name: 'Somebody Who Is Laughing', comes: 'One of the Saighe is coming down the rise, has to stop, holds on to a pole, and comes on',
  opens: [['Nineteen years ago a man told me a joke. I did not laugh.', 3400], ['I have kept it. I looked at it in the winters. And this morning I understood it!', 3800], ['It is about a door!', 2200]],
  goes: 'It is not a DOOR! It is a JAR!', left: 'She has got as far as the end again, and has had to sit down. They never sit down.',
  stands: 'She is trying to tell you, and has to begin again',
  stays: [['There is a man. He comes to a door. He says. No. He says.', 3400], ['"When is it not a door?" And it is! It is one the whole TIME!', 3400], ['Oh, my sides, and I have four. If you should meet him, tell him that it was good. And give him that. No, keep it, he will be dead.', 4800]],
  end: { good: 'One hears her for a long time. Two others have asked what it is, and now there are three of them.', bad: 'A long way behind you somebody has got to the end of it.' }, share: 0.3, coins: 93,
}, () => amberSpot('understoodit'));

const LARK: Piece = about({
  roams: true, meant: from(29), id: 'thelark', title: 'The Lark Has Not Been Told', body: 'veldt_lancer', name: 'Somebody Carrying a Nest', with: { body: 'damp_bracken', ahead: 0.8, up: 0.8 }, comes: 'One of the Saighe is walking towards you out of the old grass, very evenly, and holds something with both hands',
  opens: [['Please do not sneeze.', 2400], ['They say that the grass will have its turn. The lark has not been told.', 3400], ['There are four. One of them is rude.', 2800]],
  goes: 'She has said something about your BOOTS!', left: 'He is walking on, and turns so that the wind does not come into it.',
  stands: 'He has bent down to you, so that you can look in',
  stays: [['The last time there was a nest there also. I was small. I had only the two hands, and they were full.', 4400], ['That is thirty years. I have gone back for it every night.', 3400], ['You may give them that. No. A little one. You see? He is the rude one. Now you have some, too.', 4200]],
  end: { good: 'He has gone to look for grass that is young. He walks as if the ground were asleep.', bad: 'Behind you, high up, there is a lark, and it is not pleased.' }, share: 0.35, coins: 14, goods: { bread: 1, potion: 1 },
}, () => amberSpot('thelark'));

const PARTY: Piece = about({
  roams: true, meant: from(28), id: 'hedoesntknow', title: 'He Doesn\'t Know', body: 'folk_farmwife', name: 'Somebody From the Committee', with: { body: 'carried_bundle', ahead: 0.1, up: 0.5 }, comes: 'A woman is coming towards you with an armful of bunting, and is looking round to see if anybody has followed her',
  opens: [['You\'ve not seen Lorne Tedder about? Good.', 2800], ['It\'s for Thursday. He\'s thirty. He doesn\'t know.', 3000], ['He wrote the list himself. He\'s put it down as item three. But he doesn\'t KNOW.', 3600]],
  goes: 'You\'ve not SEEN me! And it isn\'t BUNTING!', left: 'She has hidden behind a post. The post is narrower than she is.',
  stands: 'She has got out a card, and is holding a pencil out to you',
  stays: [['Put something nice. Everybody has. That one\'s a hoof.', 3000], ['We can\'t do candles. We\'ve got thirty carrots. They\'re to be blown at.', 3400], ['That\'s lovely. You\'ve spelt him wrong, but he\'ll like that. Have some of the icing, it\'s cold.', 4000]],
  end: { good: 'You stand on a birthday card, between a hoof and somebody who can only draw a cow.', bad: 'There is a flag on the post now. It says "HAPP".' }, share: 0.3, coins: 11, goods: { bread: 2 },
}, () => amberSpot('hedoesntknow'));

const HOT: Piece = about({
  roams: true, meant: from(30), id: 'somethinghot', title: 'Something Hot', body: 'folk_farmer', name: 'An Old Man With a Spoon', comes: 'An old man is coming towards you at something like a run, and holds a spoon before him',
  opens: [['Is it true? They say that there\'s to be something hot.', 3200], ['I\'m seventy-one. I\'ve never burnt my tongue.', 3000], ['My father told me about it. He\'d been over the pass. He said that it goes all the way down.', 3800]],
  goes: 'Which way was it to HAYSEND? It can\'t wait! It gets COLD!', left: 'He is running again. He has the spoon in front.',
  stands: 'He has got his breath back, and is showing you the spoon',
  stays: [['I made it on my wedding day. It\'s never been in anything.', 3200], ['What does one do? Does one blow on it? How will I know which way?', 3400], ['You\'re a good soul. Have my cold ham, I\'ve gone off it. I\'ve gone off it since this morning.', 3800]],
  end: { good: 'He is practising, on the way. One can hear him blowing.', bad: 'Something hot is a long way off, and he has it in front of his eyes.' }, share: 0.3, coins: 10, goods: { stew: 1, potion: 1 },
}, () => amberSpot('somethinghot'));

export const AMBERSIDE: readonly Piece[] = [WARM, WEIGHT, CANDLES, TIN, AFTER, NINE, CRUST, SISTER, POCKETS, EIGHTH, GRAVY, LAUGHED, AHAT, LOST, LAKE, PARTY, NOTANY, JOKE, LARK, HOT];
