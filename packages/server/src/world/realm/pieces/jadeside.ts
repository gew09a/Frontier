import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Piece } from '../../vale/pieces.ts';
import { jadeSpot } from './jadeways.ts';
import { passing } from './passing.ts';

/**
 * Whom one meets in Jadewater. Everybody there is minding something for somebody who said that he would be right back, and has had it for so long that he
 * no longer knows what to call it. All of them go about and look for people (`roams`, vale/pieces.ts).
 */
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
  roams: true, id: 'halcyon', title: 'Off the Halcyon', body: 'folk_farmwife', name: 'A Woman With a Packed Trunk', with: { body: 'supply_crate', ahead: 0.6, up: 0.4, down: true }, comes: 'A woman is dragging a trunk towards you, and looking past you as if there were a sail',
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
  roams: true, id: 'air', title: 'Words Cost Air', body: 'folk_trapper', name: 'A Diver, Walking', comes: 'A man is coming towards you, very upright, with his cheeks full',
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
  roams: true, id: 'spear', title: 'It Is With You', body: 'lizard_hunter', name: 'A Hunter With Two Spears', comes: 'A hunter is coming out of the wet towards you with a spear in each hand, and is holding one of them out',
  opens: [['This is with you.', 2600], ['I found it in a tree. It has been with nobody for some time, and that is not good for a spear.', 4400]],
  goes: 'Then I shall ask the next one! It is a patient spear!', left: 'He is showing it to a bush.',
  stands: 'He is waiting, and so is the spear',
  stays: [['You do not want it? You may say so. It has heard worse.', 3400], ['The traders ask what a thing costs. I tell them. It costs having it.', 3800], ['Take the string, then. One begins with string.', 3000]],
  end: { good: 'There is some string with you now. It is very good string.', bad: 'He has two spears, and only wanted one.' }, share: 0.3, coins: 14, goods: { swift: 1 },
}, () => jadeSpot('spear'));

/** They have left the fever house in their sleep. All of them dream the one dream, and it is a king's (regions/jadewater/NOTES.md). */
const HALF: Piece = about({
  roams: true, id: 'halfway', title: 'These Are Not My Shoes', body: 'folk_corporal', name: 'A Man With His Eyes Shut', comes: 'A man in a nightshirt is running towards you, and has his eyes shut', meant: (p) => p.level >= 27 && p.level <= 36,
  opens: [['Is it raining at home?', 3000], ['I\'ve only come back for the other half. They won\'t let me have her without it.', 4200], ['These aren\'t my shoes.', 2600]],
  goes: 'I\'ll only be a moment!', left: 'He is running on, with his eyes shut, and goes round every tree.',
  stands: 'He has taken hold of your sleeve, very gently',
  stays: [['You have a kind arm. Or is it a wall?', 3000], ['Tell them that I\'ve not forgotten. I\'ve only left it somewhere.', 3600], ['Hold out your hand. It\'s from home. You\'d not believe how one misses it.', 3800]],
  end: { good: 'There is sand in your hand. It is quite dry, and it is warm.', bad: 'A long way off somebody is calling him in, and has brought a blanket.' }, share: 0.35, coins: 3, goods: { potion: 2 },
}, () => jadeSpot('halfway'));

const SOUP: Piece = about({
  roams: true, id: 'soupagain', title: 'Soup Again', body: 'lizard_shaman', name: 'Somebody Called Soup Again', comes: 'An old lizard is coming down the way to you, one step at a time, and has begun to bow already', meant: (p) => p.level >= 28 && p.level <= 36,
  opens: [['Good evening. I am Soup Again.', 3000], ['One is called after one\'s day. It was a long feast, and I came on the eleventh of it.', 4200], ['My sister is Dancing.', 2600]],
  goes: 'If you have a day left over, think of me!', left: 'He is telling a tree that it looks to him like a Tuesday.',
  stands: 'He is walking round you, to see which day it was',
  stays: [['You do not know? Nobody has told you what was on?', 3400], ['Then it may have been anything. I should sit down, if I were you.', 3600], ['This is for your feast. Keep it until you have found out when it is.', 3800]],
  end: { good: 'You have a present for a day that you have yet to find.', bad: 'He is not in a hurry. It is soup again.' }, share: 0.3, coins: 16, goods: { might: 1 },
}, () => jadeSpot('soupagain'));

export const JADESIDE: readonly Piece[] = [MINUTE, FRONT, HALCYON, SEASON, AIR, CHEESE, SPEAR, HALF, SOUP];
