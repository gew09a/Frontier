import { by, collect, explore, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The cold north, a wet buyer, and three lessons. Levels 26 to 30. */
export const EDGES: Readonly<Record<string, TaleDraft>> = {
  wet_hay: {
    level: 26, name: 'A Customer in the Rain', giver: 'swathe', after: ['by_the_ton'], weight: 0.7,
    text: 'I\'ve had an enquiry. It came on a leaf. Somebody in a place called Jadewater wants forty tons of dry hay. Dry\'s underlined. The leaf was wet.\n\nIt\'s south-west, over the hills and down, and I\'m told that it rains there. I\'m told it hasn\'t stopped. Now, I\'ll sell hay to anybody. But if I send forty tons of dry into that, what have I got when it arrives? I\'ve got soup.\n\nGo down as far as their first town and look up. If there\'s a roof I can put forty tons under, I\'ll do it. If there isn\'t, I\'ll do it, and charge for the roof.',
    wait: 'Down through the hills. When your matches won\'t light, you\'re there. Oh, you haven\'t any.',
    done: 'They build a storey on top every year, and the bottom one goes under? And everybody says they\'re only stopping for the one season?\n\nThen that\'s a customer for life. That\'s a man who\'s going to need hay every single year, and be surprised every time.\n\nI\'ll need somebody to go and live there. I can\'t think who I dislike enough.',
    goals: [explore('the_ricks', 'The first town of Jadewater', { at: by('jadewater_town'), r: 80 })], pay: { gear: ['back', 'waist'] },
  },
  fell_from: {
    level: 29, name: 'It\'s a Long Way Down', giver: 'sunniva',
    text: 'I lead mammoths. Led. There were nine of us with nine of them, we did wool and haulage. You sit up on the neck with a stick with a sponge on. It\'s a lovely job. You can see everybody\'s roof.\n\nThen it was the big wind, and I looked round, and the seat behind me was empty. And the next. I thought, that\'s careless. And then I was looking at the sky.\n\nThey just went on. They\'d no reason not to. The harness is coming off them now, bit by bit, all over the Cold Grass. Could you roll up four pieces? If it\'s got a bell on, wrap that. I can\'t hear the bells.',
    wait: 'It\'s strapping, as wide as you are. If there\'s still something in it, leave it on.',
    done: 'That\'s Ulla\'s. She\'d her name burnt in so nobody\'d borrow it. That\'s Big Per, that\'s Little Per. That one\'s mine. There\'s the sponge.\n\nI walked after them for a month, you know. Shouting. They\'ve awfully good ears. I think they could hear somebody shouting, and they thought, someone down there\'s lost.',
    goals: [use('lost_tack', 4, 'Pieces of tack', 'cold_grass'), kill('cold_wolf', 6, 'Cold-grass wolves slain', 'cold_grass')], pay: { gear: ['chest', 'hands'] },
  },
  nobody_on: {
    level: 30, name: 'Nobody On', giver: 'sunniva', after: ['fell_from'], hard: true, group: 2, weight: 1.8,
    text: 'He was the lead. Mine. I had him from when he was the size of a shed. He was called Mister.\n\nHe\'s still doing the round. That\'s what I\'ve worked out. Windrest, the lake, the old salt road, and back up. He stops at each place and he waits, as long as it takes to unload, and then he goes on. Only there are people living in some of those places now. He goes through them. He\'s not being wicked. He\'s on time.\n\nI\'ve tried standing in the road. I\'ve tried the whistle. He looks straight over me. Take a friend, and don\'t stand behind him, and don\'t stand in front. And if you could say "whoa". He used to like it when I said "whoa".',
    wait: 'You\'ll feel him before you see him. It comes up through your shoes.',
    done: 'He stopped? When you said it?\n\nBefore, or after? No. Don\'t tell me. I\'ll have before.\n\nI went up there. I climbed up. I sat on his neck for a bit, it was getting dark. You really can see everybody\'s roof. I\'d been thinking that I must have made that up.',
    goals: [kill('nobody_on', 1, 'Nobody On halted', 'cold_grass')], pay: { gear: ['weapon', 'shoulders', 'legs'], rarity: 'rare' },
  },
  the_front: {
    level: 30, name: 'Comes Every Year', giver: 'sunniva', after: ['fell_from'], hard: true, weight: 1.7,
    text: 'See how the snow\'s grey? That\'s the Cinderlands, over that rise. It burns there the whole time, and nobody minds it, there\'s nothing left to be annoyed.\n\nBut once a year a bit of it comes over to see if there\'s anything new. It gets into the top end of the grass, and it lies about there with its friends, and it waits for a north wind. If it had a north wind it could be in Windrest by supper.\n\nWe used to walk the mammoths over it. They\'re good at that. Nine of them in a line, stamp, stamp, it was the best day of the year, we took sandwiches. I\'ve got no mammoths. I\'ve got you. Did you bring sandwiches?',
    wait: 'Ash up to your ankles, and then it stands up. Go in close when the ring comes.',
    done: 'It\'s snowing white. Look. I\'d forgotten, it\'s nearly blue.\n\nI had a sandwich for you, but I ate it. I was nervous.\n\nI\'ve been thinking I might go down to Windrest. They\'ll ask me who I\'m with. I\'ll say, "I\'m with Mister, he\'s just gone ahead." That\'ll do for both sorts.',
    goals: [kill('the_front', 1, 'The Front beaten back', 'far_end')], pay: { gear: ['offhand', 'chest', 'ring'], rarity: 'rare' },
  },
  loose_edge: {
    level: 28, name: 'A Little Further On Last Year', giver: 'bettan', after: ['up_north'],
    text: 'The veldt\'s coming undone. Over east. It isn\'t a lot. It\'s a yard here and a yard there, and then it\'s a cow.\n\nThere was a shrine there, and it had a wall round it. Now it\'s got half a wall. Soup won\'t go within a mile. He\'s not a coward, he bit a bear. He says that the ground there isn\'t lying down, it\'s only pretending to.\n\nBits of it get up. I\'d like to know how fast it\'s going. If you put eight of them back down, and then stand on the edge and look over, and tell me what\'s at the bottom. I\'ll not say I\'m worried. Soup is.',
    wait: 'Don\'t stand right on it. Stand right by it.',
    done: 'No bottom. Lights. All four sorts of weather at once?\n\nI\'ll move the mares down to the lake. We\'ll say it\'s for the grass.\n\nI\'ve not told the others. I\'ve told you, and I\'ve told Soup. That\'ll do for now. If it\'s a yard a year then it\'s my granddaughter\'s trouble, and she\'s four, and she\'s got a very steady seat.',
    goals: [kill(['loose_ground', 'edge_light'], 8, 'Loose ground settled', 'east_break'), explore('east_break', 'The edge of it', { at: by('east_break', 'e', 90, { want: 'flat', within: 60 }), r: 34 })], pay: { gear: ['feet', 'wrists'] },
  },
  // ── Three lessons ──
  wooden_sword: {
    level: 26, name: 'Wood', giver: 'clout', classId: 'warrior', after: ['flint'], weight: 1.2,
    text: 'Catch. That\'s ash. It weighs the same as yours and it\'s got no edge.\n\nEverything out here\'s quicker than you. You\'ll never catch it. So you learn to be where it\'s coming back to. The gold runners in the Grass Sea, they\'ll go through you, wheel round, and come again. Let them. Take the hit, turn with it, and be stood there when they come round.\n\nBring five of them to their knees. Then you tap them with that. On the nose. And you let me know how many times you got knocked over. I don\'t want to hear "none".',
    wait: 'Weight on the back foot. When you\'re down, get up. That\'s most of it.',
    done: 'Eleven times? Good. It was nineteen for me.\n\nMy teacher had one eye and a bad hip, and he taught me on a slope. I never saw him move his feet. I asked him how he did it. He said, "I can\'t, lad. I just learned where they come out."\n\nTake this. It\'s steel. You\'ll find it a bit light.',
    goals: [useOn('Wooden Sword', 'Tapping it on the nose', 'weak', 'veldt_runner', 5, 'Runners tapped', 'grass_sea')], pay: { gear: ['weapon', 'chest'], ilvl: 28 },
  },
  stopping: {
    level: 26, name: 'The Whole of the Art', giver: 'damp', classId: 'mage', after: ['flint'], weight: 1.2,
    text: 'Any idiot can start. I\'ve a certificate for it. What they don\'t put on the certificate is what you do when you\'d like it to be over.\n\nYou\'ll go out to Last Year\'s Turn. There are fires there that nobody finished. They\'ve been walking up and down since. You get one low, and then you don\'t blast it, you don\'t drown it. You take this snuffer, and you put it over, and you wait. You\'ll want to lift it and look. Don\'t.\n\nFive. And think of something dull. They can tell if you\'re enjoying yourself.',
    wait: 'Don\'t lift it. I know. Don\'t.',
    done: 'You lifted the third one. You\'ve no eyebrow on that side.\n\nEverybody lifts the third. I lifted the third, and I was in a school at the time. We had it out by Tuesday. That\'s why I\'m here, you see. I\'m the only mage they\'ve ever met who was properly frightened of it.\n\nNow you are as well. That\'s the certificate. I\'ll write it out.',
    goals: [useOn('Long-Handled Snuffer', 'Holding it down', 'weak', 'grass_fire', 5, 'Fires finished', 'last_turn')], pay: { gear: ['weapon', 'offhand'], ilvl: 28 },
  },
  breath_out: {
    level: 26, name: 'Somebody Else\'s Breath', giver: 'ketta', classId: 'ranger', after: ['flint'], weight: 1.2,
    text: 'You shoot on your own breath. Everybody does. In, hold, out, let go. It\'s not wrong. It\'s just that you\'re the only one in it.\n\nA quillmane breathes about nine to the minute, and when it stops, it\'s going to jump. You want to be letting go just before it stops. So you\'ve got to get near enough to hear. I\'m not saying it isn\'t frightening. Biscuit fainted.\n\nSix quills. Not off the ground! I\'ll know. They go soft when they\'re shed. I want them off one that was thinking about you at the time.',
    wait: 'Listen for the gap. Then you\'ve already let go.',
    done: 'Hold it up. Yes. That one was thinking about you, all right.\n\nYou\'re breathing different. You\'ve gone slow. You\'ll find you do that now, in shops and so on. It puts people off.\n\nBiscuit wants to smell your hands. There. That\'s not nothing, that isn\'t, he\'s never done that for a person who hadn\'t got a carrot.',
    goals: [collect('quillmane', 6, 'Stiff quills', 'lying_lion', 0.6)], pay: { gear: ['weapon', 'offhand'], ilvl: 28 },
  },
};
