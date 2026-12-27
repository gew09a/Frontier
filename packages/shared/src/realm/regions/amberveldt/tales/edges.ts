import { by, collect, explore, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The cold north, a wet buyer, and three lessons. Levels 26 to 30. */
export const EDGES: Readonly<Record<string, TaleDraft>> = {
  wet_hay: {
    level: 30, name: 'A Customer in the Rain', giver: 'swathe', after: ['by_the_ton', 'token'], weight: 0.7,
    text: 'I\'ve had an enquiry, on a leaf. Somebody in Jadewater wants forty tons of dry hay. Dry\'s underlined. The leaf was wet.\n\nI\'m told it rains there, and hasn\'t stopped. See if their first town\'s got a roof I could put it under.',
    calls: 'When your matches won\'t light, you\'re there! Oh, you haven\'t any!',
    wait: 'Down through the hills. When your matches won\'t light, you\'re there. Oh, you haven\'t any.',
    done: 'They build a storey on top every year, and the bottom one goes under? And everybody\'s only stopping for the one season?\n\nThen that\'s a customer for life. He\'ll need hay every single year, and be surprised every time.',
    goals: [explore('the_ricks', 'The first town of Jadewater', { at: by('jadewater_town'), r: 80 })], pay: { gear: ['back', 'waist'] },
  },
  fell_from: {
    level: 30, name: 'It\'s a Long Way Down', giver: 'sunniva', after: ['token'],
    text: 'I lead mammoths. Led. Nine of us, with nine of them. Then came the big wind, and I looked round, and the seat behind me was empty. The next, too.\n\nThe harness is all over the Cold Grass. Could you roll up four pieces?',
    calls: 'If it\'s got a bell on, wrap that! I can\'t hear the bells!',
    wait: 'It\'s strapping, as wide as you are. If there\'s still something in it, leave it on.',
    done: 'That\'s Ulla\'s. That\'s Big Per, that\'s Little Per. That one\'s mine. There\'s the sponge.\n\nI walked after them for a month, you know. Shouting. They\'ve awfully good ears. I think they thought, someone down there\'s lost.',
    goals: [use('lost_tack', 4, 'Pieces of tack', 'cold_grass'), kill('cold_wolf', 6, 'Cold-grass wolves slain', 'cold_grass')], pay: { gear: ['chest', 'hands'] },
  },
  nobody_on: {
    level: 30, name: 'Nobody On', giver: 'sunniva', after: ['fell_from'], hard: true, group: 2, weight: 1.8,
    text: 'He was the lead. Mine. He was called Mister. He\'s still doing the round, and there are people living in some of those places now. He goes through them. He\'s not wicked. He\'s on time.\n\nTake a friend. And if you could say "whoa".',
    calls: 'You\'ll feel him before you see him! It comes up through your shoes!',
    wait: 'You\'ll feel him before you see him. It comes up through your shoes.',
    done: 'He stopped? When you said it? Before, or after? No. Don\'t tell me. I\'ll have before.\n\nI went up there. I sat on his neck for a bit, it was getting dark. You really can see everybody\'s roof. I thought I\'d made that up.',
    goals: [kill('nobody_on', 1, 'Nobody On halted', 'cold_grass')], pay: { gear: ['weapon', 'shoulders', 'legs'], rarity: 'rare' },
  },
  the_front: {
    level: 30, name: 'Comes Every Year', giver: 'sunniva', after: ['fell_from'], hard: true, weight: 1.7,
    text: 'See how the snow\'s grey? That\'s the Cinderlands. Once a year a bit of it comes over, and waits for a north wind.\n\nWe used to walk the mammoths over it. We took sandwiches. I\'ve no mammoths. I\'ve got you.',
    calls: 'Ash up to your ankles, and then it stands up! Go in close when the ring comes!',
    wait: 'Ash up to your ankles, and then it stands up. Go in close when the ring comes.',
    done: 'It\'s snowing white. I\'d forgotten, it\'s nearly blue. I had a sandwich for you, but I ate it. I was nervous.\n\nI might go down to Windrest. They\'ll ask me who I\'m with. I\'ll say, "I\'m with Mister, he\'s just gone ahead."',
    goals: [kill('the_front', 1, 'The Front beaten back', 'far_end')], pay: { gear: ['offhand', 'chest', 'ring'], rarity: 'rare' },
  },
  loose_edge: {
    level: 30, name: 'A Little Further On Last Year', giver: 'bettan', after: ['up_north', 'token'],
    text: 'The veldt\'s coming undone, over east. A yard here, a yard there, and then it\'s a cow. Soup won\'t go within a mile, and he bit a bear.\n\nBits of it get up. Put eight back down, and look over the edge for me.',
    calls: 'Don\'t stand right on it! Stand right by it!',
    wait: 'Don\'t stand right on it. Stand right by it.',
    done: 'No bottom. Lights. All four sorts of weather at once?\n\nI\'ve told you, and I\'ve told Soup. That\'ll do for now. If it\'s a yard a year, then it\'s my granddaughter\'s trouble. She\'s four, and she\'s got a very steady seat.',
    goals: [kill(['loose_ground', 'edge_light'], 8, 'Loose ground settled', 'east_break'), explore('east_break', 'The edge of it', { at: by('east_break', 'e', 90, { want: 'flat', within: 60 }), r: 34 })], pay: { gear: ['feet', 'wrists'] },
  },
  // ── Three lessons ──
  wooden_sword: {
    level: 26, name: 'Wood', giver: 'clout', classId: 'warrior', after: ['night_runners'], weight: 1.2,
    text: 'Catch. That\'s ash. Everything out here\'s quicker than you, so you learn to be where it\'s coming back to. Take the hit, turn with it, be stood there.\n\nBring five gold runners to their knees, in the Grass Sea, and tap their noses.',
    calls: 'When you\'re down, get up! That\'s most of it!',
    wait: 'Weight on the back foot. When you\'re down, get up. That\'s most of it.',
    done: 'Eleven times you went over? Good. It was nineteen for me.\n\nMy teacher had one eye and a bad hip. I asked him how he did it. He said, "I can\'t, lad. I just learned where they come out." Take this. It\'s steel.',
    goals: [useOn('Wooden Sword', 'Tapping it on the nose', 'weak', 'veldt_runner', 5, 'Runners tapped', 'grass_sea')], pay: { gear: ['weapon', 'chest'], ilvl: 28 },
  },
  stopping: {
    level: 26, name: 'The Whole of the Art', giver: 'damp', classId: 'mage', after: ['night_runners'], weight: 1.2,
    text: 'Any idiot can start. What\'s not on the certificate is what you do when you\'d like it to be over.\n\nThere are fires at Last Year\'s Turn that nobody finished. Get five low, put the snuffer over each, and wait. Don\'t lift it.',
    calls: 'Don\'t lift it! I know! Don\'t!',
    wait: 'Don\'t lift it. I know. Don\'t.',
    done: 'You lifted the third one. You\'ve no eyebrow on that side. Everybody lifts the third. I did, in a school, and we had it out by Tuesday.\n\nNow you\'re frightened of it as well. That\'s the certificate. I\'ll write it out.',
    goals: [useOn('Long-Handled Snuffer', 'Holding it down', 'weak', 'grass_fire', 5, 'Fires finished', 'last_turn')], pay: { gear: ['weapon', 'offhand'], ilvl: 28 },
  },
  breath_out: {
    level: 26, name: 'Somebody Else\'s Breath', giver: 'ketta', classId: 'ranger', after: ['night_runners'], weight: 1.2,
    text: 'You shoot on your own breath. A quillmane breathes about nine to the minute, and when it stops, it\'s going to jump. You want to let go just before that. So get near enough to hear.\n\nSix quills. Not off the ground! I\'ll know.',
    calls: 'Listen for the gap! Then you\'ve already let go!',
    wait: 'Listen for the gap. Then you\'ve already let go.',
    done: 'That one was thinking about you, all right. You\'ve gone slow. You\'ll do that in shops, now. It puts people off.\n\nBiscuit wants to smell your hands. There. He\'s never done that for a person who hadn\'t got a carrot.',
    goals: [collect('quillmane', 6, 'Stiff quills', 'lying_lion', 0.6)], pay: { gear: ['weapon', 'offhand'], ilvl: 28 },
  },
};
