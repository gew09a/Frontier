import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Piece } from '../../vale/pieces.ts';
import { jadeSpot } from './jadeways.ts';
import { passing } from './passing.ts';

/**
 * Whom one meets in Jadewater. Everybody there is minding something for somebody who said that he would be right back, and has had it for so long that he
 * no longer knows what to call it. All of them go about and look for people (`roams`, vale/pieces.ts). Each has a level from which on he is about, so that
 * not everybody has been met in the first hour.
 */
const from = (least: number) => (p: PlayerEntity): boolean => p.level >= least && p.level <= 36;
const about = passing((p: PlayerEntity): boolean => p.level >= 25 && p.level <= 36, 32);

const MINUTE: Piece = about({
  roams: true, id: 'aminute', title: 'Only for a Moment', body: 'folk_peddler', name: 'A Man With an Umbrella', with: { body: 'umbrella', ahead: 0.75 }, comes: 'A man is hurrying towards you, holding an umbrella over nobody',
  opens: [['Would you hold this? Only for a moment.', 2800], ['I\'m holding it for a lady. She went in there for a bun.', 3200], ['That was the year before last.', 2600]],
  goes: 'Quite right! Never take HOLD of anything! That\'s how it starts!', left: 'He is standing there with it, as he was.',
  stands: 'He is holding it out to you, and he looks hopeful',
  stays: [['No. I can see that you\'ve things to do.', 2800], ['It isn\'t heavy. That\'s what\'s the matter with it. One never thinks to put it down.', 4200], ['You have the bun. I bought her another one, you see. In case it was the bun.', 4000]],
  end: { good: 'You have a bun that was meant for somebody else. It is quite fresh.', bad: 'He is holding it a little higher, in case she is looking for it.' }, share: 0.3, coins: 12, goods: { bread: 2 },
}, () => jadeSpot('aminute'));

const FRONT: Piece = about({
  roams: true, id: 'front', title: 'It Is the Window Now', body: 'folk_miner', name: 'A Man With His Front Door', with: { body: 'carried_door', ahead: -0.45, up: 0.3 }, comes: 'Somebody is coming along the way with a front door on his back',
  opens: [['Mind! It\'s the front door. It\'s going up.', 2800], ['We raised the house on Monday, and the door stopped where it was.', 3400], ['People have been calling at it. They wait ever so politely.', 3400]],
  goes: 'If you\'ve come to see anybody, it\'s the WINDOW now!', left: 'He is explaining it to somebody who has knocked.',
  stands: 'He has put it down, and is standing beside it as one does',
  stays: [['I was born on the third floor. It\'s the ground floor now, and the fish have it.', 4000], ['They\'ve kept the wallpaper very nice.', 2800], ['This was in the letter box. Nobody\'s come for it. You\'d better mind it.', 3800]],
  end: { good: 'There was silver in the letter box, and a very small crab.', bad: 'Somewhere there is a hole in a wall, and eleven people are waiting in front of it.' }, share: 0.3, coins: 64,
}, () => jadeSpot('front'));

const HALCYON: Piece = about({
  roams: true, meant: from(26), id: 'halcyon', title: 'Off the Halcyon', body: 'folk_farmwife', name: 'A Woman With a Packed Trunk', with: { body: 'supply_crate', ahead: 0.6, up: 0.4, down: true }, comes: 'A woman is dragging a trunk towards you, and looking past you as if there were a sail',
  opens: [['You\'re not off the Halcyon, are you?', 2800], ['They said that she\'d be along. My mother\'s mother had the trunk packed, and I\'ve kept it packed.', 4400], ['It\'s winter things. What IS a winter? Is it big?', 3400]],
  goes: 'If you see her, SHOUT! Not at me! At HER!', left: 'She has sat down on the trunk, with her back to the trees.',
  stands: 'She has put down the trunk, and opened it a little',
  stays: [['It falls down, and it\'s dry? And one stands about in it?', 3400], ['Well. I\'d have to see that.', 2600], ['You have the mittens. If she does come, I\'ll say that I lost them.', 3800]],
  end: { good: 'You have a pair of mittens, knitted a hundred years ago for a winter that has not come yet.', bad: 'She is looking at the road as if it were the sea.' }, share: 0.3, coins: 10, goods: { might: 1 },
}, () => jadeSpot('halcyon'));

const SEASON: Piece = about({
  roams: true, id: 'aseason', title: 'Length of Stay', body: 'folk_reeve', name: 'A Clerk With a Stamp', comes: 'A clerk from the harbour is running after you with a stamp and a pad',
  opens: [['Name, business, length of stay?', 2600], ['I\'m to stamp whoever isn\'t stamped. It washes off, in this. So that\'s everybody.', 4200]],
  goes: 'I\'ll put one season! Everybody gets one season!', left: 'He has stamped a frog.',
  stands: 'He has taken hold of your hand, and is breathing on the stamp',
  stays: [['There. Hold it away from your coat.', 2600], ['I was stamped when I was six. I\'ve been meaning to ask what happens at the end of it.', 4200], ['And that\'s your landing allowance. It\'s from before the money changed.', 3600]],
  end: { good: 'It says ONE SEASON on the back of your hand, and under that, smaller, "or as the case may be".', bad: 'You have been stamped in your absence.' }, share: 0.3, coins: 71,
}, () => jadeSpot('aseason'));

const AIR: Piece = about({
  roams: true, meant: from(27), id: 'air', title: 'Words Cost Air', body: 'folk_trapper', name: 'A Diver, Walking', comes: 'A man is coming towards you, very upright, with his cheeks full',
  opens: [['Hm.', 2000], ['Words cost air.', 2200], ['So.', 1800]],
  goes: 'Hm!', left: 'He has let it out again. He looks sorry about it.',
  stands: 'He is looking at your boots',
  stays: [['Heavy. Take them off. In water.', 2800], ['Knew a man who didn\'t.', 2600], ['Here. From down there.', 2400]],
  end: { good: 'It is a pearl button. It has been to the bottom, and come up again.', bad: 'He has saved four words, and is pleased with it.' }, share: 0.3, coins: 58,
}, () => jadeSpot('air'));

const CHEESE: Piece = about({
  roams: true, id: 'cheese', title: 'He Was the Size of a Plum', body: 'folk_grocer', name: 'A Woman With a Cheese', with: { body: 'seed_sack', ahead: 0.5, up: 0.7, down: true }, comes: 'A woman is carrying something towards you, wrapped up like a child, and is singing to it',
  opens: [['Don\'t touch him. He\'s shy.', 2600], ['He was the size of a plum, in the spring. It\'s the damp. They do so well here.', 4000], ['I\'m taking him to hear the frogs.', 2800]],
  goes: 'He doesn\'t LIKE being walked past!', left: 'Behind you somebody is telling a cheese that it was nothing it did.',
  stands: 'She has put him down beside you, to see what he makes of it',
  stays: [['Look, he\'s leaning. He\'s taken to you.', 2800], ['I ought to have eaten him in April. But you leave it a day, and then you leave it another day.', 4600], ['Have a bit off the back. He won\'t feel it. He\'s very brave.', 3400]],
  end: { good: 'You have a piece of somebody. It goes very well with bread.', bad: 'The frogs have begun. He is said to have been delighted.' }, share: 0.3, coins: 9, goods: { stew: 2 },
}, () => jadeSpot('cheese'));

const SPEAR: Piece = about({
  roams: true, meant: from(27), id: 'spear', title: 'It Is With You', body: 'lizard_hunter', name: 'A Hunter With Two Spears', comes: 'A hunter is coming out of the wet towards you with a spear in each hand, and is holding one of them out',
  opens: [['This is with you.', 2600], ['I found it in a tree. It has been with nobody for some time, and that is not good for a spear.', 4400]],
  goes: 'Then I shall ask the next one! It is a patient spear!', left: 'He is showing it to a bush.',
  stands: 'He is waiting, and so is the spear',
  stays: [['You do not want it? You may say so. It has heard worse.', 3400], ['The traders ask what a thing costs. I tell them. It costs having it.', 3800], ['Take the string, then. One begins with string.', 3000]],
  end: { good: 'There is some string with you now. It is very good string.', bad: 'He has two spears, and only wanted one.' }, share: 0.3, coins: 14, goods: { swift: 1 },
}, () => jadeSpot('spear'));

/** They have left the fever house in their sleep. All of them dream the one dream, and it is a king's (regions/jadewater/NOTES.md). */
const HALF: Piece = about({
  roams: true, id: 'halfway', title: 'These Are Not My Shoes', body: 'folk_corporal', name: 'A Man With His Eyes Shut', comes: 'A man in a nightshirt is running towards you, and has his eyes shut', meant: from(28),
  opens: [['Is it raining at home?', 3000], ['I\'ve only come back for the other half. They won\'t let me have her without it.', 4200], ['These aren\'t my shoes.', 2600]],
  goes: 'I\'ll only be a moment!', left: 'He is running on, with his eyes shut, and goes round every tree.',
  stands: 'He has taken hold of your sleeve, very gently',
  stays: [['You have a kind arm. Or is it a wall?', 3000], ['Tell them that I\'ve not forgotten. I\'ve only left it somewhere.', 3600], ['Hold out your hand. It\'s from home. You\'d not believe how one misses it.', 3800]],
  end: { good: 'There is sand in your hand. It is quite dry, and it is warm.', bad: 'A long way off somebody is calling him in, and has brought a blanket.' }, share: 0.35, coins: 3, goods: { potion: 2 },
}, () => jadeSpot('halfway'));

const SOUP: Piece = about({
  roams: true, id: 'soupagain', title: 'Soup Again', body: 'lizard_shaman', name: 'Somebody Called Soup Again', comes: 'An old lizard is coming down the way to you, one step at a time, and has begun to bow already', meant: from(29),
  opens: [['Good evening. I am Soup Again.', 3000], ['One is called after one\'s day. It was a long feast, and I came on the eleventh of it.', 4200], ['My sister is Dancing.', 2600]],
  goes: 'If you have a day left over, think of me!', left: 'He is telling a tree that it looks to him like a Tuesday.',
  stands: 'He is walking round you, to see which day it was',
  stays: [['You do not know? Nobody has told you what was on?', 3400], ['Then it may have been anything. I should sit down, if I were you.', 3600], ['This is for your feast. Keep it until you have found out when it is.', 3800]],
  end: { good: 'You have a present for a day that you have yet to find.', bad: 'He is not in a hurry. It is soup again.' }, share: 0.3, coins: 16, goods: { might: 1 },
}, () => jadeSpot('soupagain'));

const DRY: Piece = about({
  roams: true, meant: from(27), id: 'drysince', title: 'Dry Since Breakfast', body: 'folk_huntress', name: 'A Woman Who Is Dry', comes: 'A woman is coming towards you in a sort of dance, two steps left, one back, and is quite dry',
  opens: [['Don\'t touch me! I\'ve been dry since breakfast.', 3000], ['There\'s a knack to it. You go left when it goes right.', 3000], ['One only has to know what each of them is going to do.', 3000]],
  goes: 'Mind how you SHAKE yourself!', left: 'She has gone on, between one drop and the next.',
  stands: 'She is standing quite still, to show you',
  stays: [['Thirty-one years I\'ve been working on it. My mother had it as far as the elbows.', 4000], ['You can have my towel. I\'ve no use for it.', 3000], ['Oh. No. It\'s nothing. It\'s one. It\'s gone down my neck. You keep the towel.', 4200]],
  end: { good: 'It is a very good towel. It has never been wet.', bad: 'She has stepped to the left. It went left as well.' }, share: 0.3, coins: 18, goods: { potion: 1 },
}, () => jadeSpot('drysince'));

const SIEGE: Piece = about({
  roams: true, meant: from(28), id: 'siege', title: 'We Have It Surrounded', body: 'host_levy', name: 'A Sentry, Rusting', comes: 'Something is squeaking towards you, one step at a time, with a spear that has a leaf on it',
  opens: [['Halt. I\'d raise it, but the arm stays up then.', 3000], ['We\'ve got it surrounded. The rain. It was in the orders.', 3200], ['It won\'t come out.', 2400]],
  goes: 'If you see it, tell it that it\'s SURROUNDED!', left: 'He has tried to turn round, and is waiting until it lets him.',
  stands: 'He is listening to his own knee',
  stays: [['Three years. We\'ve cut off its water. That was the captain\'s idea.', 3800], ['Would you bend that one for me? The left. Further. There.', 3400], ['I haven\'t sat down since the spring. Take the pay, I can\'t get at the pocket.', 4000]],
  end: { good: 'He is sitting on a stone. He will need somebody to come by again tomorrow.', bad: 'Behind you something squeaks, and then it does not.' }, share: 0.3, coins: 83,
}, () => jadeSpot('siege'));

const SEASONS: Piece = about({
  roams: true, meant: from(28), id: 'whichseason', title: 'It Hasn\'t Been Rung', body: 'folk_miner', name: 'A Season Man, Off Duty', comes: 'A man with a beard down to his belt is coming towards you, and is looking at your hand',
  opens: [['You\'ve the stamp as well. One season.', 2800], ['Which one did they give you? I\'ve never been told.', 3000], ['They ring it out, when it\'s over. It hasn\'t been rung.', 3200]],
  goes: 'If you hear a bell, tell them where I AM!', left: 'He is listening. It was a frog.',
  stands: 'He is holding his hand beside yours, to see which is older',
  stays: [['I came without a beard. That\'s how I know that it\'s been a while.', 3400], ['My wife writes, when\'s it over. I write, any day.', 3200], ['Eleven years I\'ve written that. You have the stamp money, I\'ve stopped buying them singly.', 4400]],
  end: { good: 'He has gone back on duty. It might be rung while he is out.', bad: 'He is showing his hand to a heron.' }, share: 0.3, coins: 76,
}, () => jadeSpot('whichseason'));

const FRESH: Piece = about({
  roams: true, meant: from(29), id: 'freshrain', title: 'Fresh Rain', body: 'folk_peddler', name: 'A Man With a Cart of Bottles', with: { body: 'hand_cart', ahead: 1.1 }, comes: 'A man is pushing a cart of bottles towards you through the rain, and is calling out what is in them',
  opens: [['Rain! Fresh rain! Caught this morning!', 2800], ['No, nobody has. Not yet. I\'ve four hundred.', 3000], ['You think that it can\'t stop. Everybody thinks so.', 3000]],
  goes: 'You\'ll come ASKING for it!', left: 'He is standing in it, and calling out what it costs.',
  stands: 'He is holding a bottle against the light, and there is not much light',
  stays: [['The day it does, there\'ll be one man who has any.', 3200], ['I don\'t say that I want it to. I only want to have some in the house.', 3800], ['Here, one for nothing. Keep it shut. And don\'t tell me what day it was, if you open it.', 4400]],
  end: { good: 'It says "Tuesday, before noon" on the label. It is a small rain, and it is quite clear.', bad: 'Four hundred bottles are clinking away down the hill.' }, share: 0.3, coins: 5, goods: { potion: 3 },
}, () => jadeSpot('freshrain'));

const THIN: Piece = about({
  roams: true, meant: from(30), id: 'thinsoup', title: 'She Likes It Thin', body: 'lizard_shaman', name: 'Somebody With a Bowl', comes: 'A lizard is coming towards you with a bowl in both hands, and does not take her eyes off it',
  opens: [['Please do not say anything. It is full.', 3000], ['It was half full when I set out. It is for my aunt.', 3200], ['One should set out with less.', 2600]],
  goes: 'I cannot turn round! Go well! I cannot WAVE!', left: 'She is walking on. It has begun to run over, evenly, on all sides.',
  stands: 'She has stopped, and it goes on filling',
  stays: [['Would you drink a little off the top? Then I can get up the hill.', 3400], ['That is still soup? One can taste it? You are polite.', 3200], ['She says every time that it is very good, and that it is thinner than her sister\'s. Take the bread. It is with nobody, wet.', 4600]],
  end: { good: 'You have had some rain with a carrot in it, and a piece of bread. She has got as far as the bend.', bad: 'Something is dripping up the hill, a little at a time.' }, share: 0.3, coins: 11, goods: { bread: 2, stew: 1 },
}, () => jadeSpot('thinsoup'));

const HUNDRED: Piece = about({
  roams: true, meant: from(30), id: 'ninehundred', title: 'Eight Hundred and Ninety-Nine', body: 'lizard_hunter', name: 'Somebody Counting', comes: 'Somebody is coming down towards you with one finger out, and his lips are moving',
  opens: [['Eight hundred and ninety-eight. Eight hundred and ninety-nine.', 3200], ['There are nine hundred. Everybody knows that there are nine hundred.', 3400], ['I have counted them four times today. Somebody has taken one.', 3200]],
  goes: 'If it is with you, nobody will be ANGRY!', left: 'He has gone back to the first one.',
  stands: 'He is looking under your boots',
  stays: [['It is not with you? You may say so.', 2800], ['Perhaps it is the one that I stand on when I begin. No. That would be foolish.', 4000], ['Please say nothing. I shall count them once more, and I shall find it, and everybody will be glad.', 4600]],
  end: { good: 'He has given you what he had put by for whoever finds it.', bad: 'One. Two. Three.' }, share: 0.3, coins: 69,
}, () => jadeSpot('ninehundred'));

const PARROT: Piece = about({
  roams: true, meant: from(28), id: 'parrot', title: 'It Says That He Is Back', body: 'folk_farmwife', name: 'A Woman With a Covered Cage', with: { body: 'carried_bundle', ahead: 0.1, up: 0.5 }, comes: 'A woman is coming towards you with a cage under a cloth, and is having words with it',
  opens: [['Back! Sorry. That was the parrot.', 2800], ['He left it with me, so that it\'d tell me when he\'s back.', 3200], ['Back! You see. All day long.', 2600]],
  goes: 'It doesn\'t mean YOU! It doesn\'t mean anybody!', left: 'Behind you somebody says "Back!", and somebody sighs.',
  stands: 'She has put a corner of the cloth up, so that it can have a look at you',
  stays: [['The first year I ran to the door. Every time.', 3000], ['Now I say, so you are, and put the kettle on.', 3000], ['I shouldn\'t know what to do, if it was him. You have this. I always make for two.', 4200]],
  end: { good: 'You have had what was meant for somebody else. "Back," something said, as you went.', bad: 'It has called after you. You did not answer, and it is used to that.' }, share: 0.3, coins: 13, goods: { bread: 1, stew: 1 },
}, () => jadeSpot('parrot'));

const SIGN: Piece = about({
  roams: true, meant: from(29), id: 'signpost', title: 'It Was Right on Monday', body: 'folk_miner', name: 'A Man With a Signpost', with: { body: 'tally_post', ahead: 0.6 }, comes: 'A man is coming along with a signpost in his arms, and is holding it so that it points to where he has been',
  opens: [['Don\'t go by this! It was right on Monday.', 3000], ['The ground goes down, and it turns a bit, going.', 3000], ['I\'ve sent forty people to Low Palms who wanted the doctor.', 3400]],
  goes: 'It\'s the OTHER way! Or it was!', left: 'Somebody is hammering behind you, and then it is quiet, and then he says "Oh."',
  stands: 'He has put it up beside you, and is looking where it points',
  stays: [['They were very nice about it. One of them has married there.', 3400], ['Which way have you come? No, don\'t point. I\'ll only write it down.', 3800], ['You\'d better have this. It\'s from the last one who thanked me, and he wanted the harbour.', 4200]],
  end: { good: 'He has turned it round once more, to be on the safe side.', bad: 'It points at you now. He has written it down.' }, share: 0.3, coins: 79,
}, () => jadeSpot('signpost'));

const JACK: Piece = about({
  roams: true, meant: from(29), id: 'callmejack', title: 'Call Me Jack', body: 'lizard_hunter', name: 'Somebody Called Jack, for Now', comes: 'A lizard is running towards you, looks at your boots, and slows down',
  opens: [['Good day. I am Jack. It is only with me.', 3000], ['A traveller said to me, "Call me Jack." And then he went away without it.', 3800], ['I have kept it dry.', 2400]],
  goes: 'If you are HIM, you need only say so!', left: 'He is asking a heron whether it has lost anything.',
  stands: 'He is waiting, in case it comes back to you',
  stays: [['He had boots. He was in a hurry. It is not much to go by.', 3400], ['My own is Long Evening. I gave him that, so that he should not be without.', 3800], ['If you meet a Long Evening in boots, say that I am well. And take this. Jack would want you to.', 4400]],
  end: { good: 'Somebody called Jack has given you a present. He was very glad that he could.', bad: 'He is keeping it a while longer.' }, share: 0.3, coins: 17, goods: { swift: 1 },
}, () => jadeSpot('callmejack'));

const WAX: Piece = about({
  roams: true, meant: from(30), id: 'thewax', title: 'It Is the Wax', body: 'lizard_shaman', name: 'Somebody With Wax in His Ears', comes: 'An old lizard is coming towards you, and is wishing everything he passes a good day, very loudly',
  opens: [['GOOD DAY! I cannot hear you! It is the WAX!', 3000], ['It is for the BELLS! My wife put it in! In the SPRING!', 3200], ['She said something, afterwards! I did not hear WHAT!', 3200]],
  goes: 'I SAID GOOD DAY!', left: 'He is wishing a tree a good day. It has not answered, and he does not mind.',
  stands: 'He is watching your mouth, and is nodding in the wrong places',
  stays: [['Is it LOUD? Nod!', 2400], ['You have nodded! Or you have a FLY!', 2800], ['I think that she said, take it out when it is OVER! Is it over? Here, have SOME! There is a great deal of it!', 4600]],
  end: { good: 'You have a little wax. It is still warm. A long way off somebody is wishing a stone a good day.', bad: 'One can hear him as far as the next bend.' }, share: 0.3, coins: 15, goods: { potion: 1 },
}, () => jadeSpot('thewax'));

/** It is the one that somebody counts and does not find (`ninehundred`). */
const ONE: Piece = about({
  roams: true, meant: from(31), id: 'onestep', title: 'One That Nobody Used', body: 'lizard_hunter', name: 'Somebody With Something Flat', with: { body: 'supply_crate', ahead: 0.55, up: 0.35, down: true }, comes: 'Somebody is coming towards you with something heavy in his arms, and has only just seen you',
  opens: [['It is not a step.', 2600], ['It is a step. It was the one that nobody used. Everybody goes over it.', 3600], ['I sit on it. One may sit on a step.', 2800]],
  goes: 'You have seen NOTHING! It is a very good STONE!', left: 'He is sitting on it, and looking as if he had always sat there.',
  stands: 'He has put it down beside you, and is standing in front of it',
  stays: [['He counts them, the one with the finger. I have heard him.', 3400], ['I should put it back. But he is so glad every time, when he looks for it.', 3800], ['You will not say? Then this is with you, and the step is with me, and he has something to do.', 4200]],
  end: { good: 'He has carried it on, up the hill. It must be a good step.', bad: 'Something very heavy has been put down behind a bush.' }, share: 0.3, coins: 88,
}, () => jadeSpot('onestep'));

export const JADESIDE: readonly Piece[] = [MINUTE, FRONT, HALCYON, SEASON, AIR, CHEESE, SPEAR, HALF, SOUP, DRY, SIEGE, SEASONS, FRESH, THIN, HUNDRED, PARROT, SIGN, JACK, WAX, ONE];
