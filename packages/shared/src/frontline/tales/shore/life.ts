import type { EnemyId } from '../../../data/enemies.ts';
import type { TaleDef } from '../../../realm/tale.ts';
import { frontHides, frontMaterial } from '../../gear/materials.ts';
import { AT_PEACE, OURS, THEM, place, type Pen } from '../write.ts';
import { BELLOWS, BOUGH, BRIDGE, COUNTRY, LANTERN, MEADOW, SEAT, STAIR, THRESHOLD, WINDGATE } from './nodes.ts';

/** What those who live there want when a place is ours: small things, and what the war has left lying about. */
const hides = (at: string): string[] => frontHides(COUNTRY[at as keyof typeof COUNTRY]).map(([, id]) => id), BOARS: readonly EnemyId[] = ['boar', 'bear'], DEAD: readonly EnemyId[] = ['skeleton', 'wight'], THIEVES: readonly EnemyId[] = ['cutthroat', 'poacher'], WOLVES: readonly EnemyId[] = ['wolf'];
const metal = (at: string): string[] => [0, 1, 2].map((s) => frontMaterial('metal', s, COUNTRY[at as keyof typeof COUNTRY]).id);

export const life = ({ quest }: Pen): readonly TaleDef[] => [
  // ── Gull Stair ──
  quest(STAIR, 'horns', {
    name: 'Noise from the Horns', giver: 'shore:dob', open: OURS, keep: OURS, deeds: 50, goods: { potion: 2, stew: 2 },
    text: 'There are giant horns on the cliff above the fort, left over from some huge beast. Last night a strange noise came out of one of them.\n\nGo up and take a look inside.',
    wait: 'The horns are on the cliff above the fort.',
    done: 'It was only a gull\'s nest? That\'s a relief. We can go on working up there.',
    goals: [{ t: 'explore', area: place(STAIR, '_mark'), r: 14, label: 'Search the giant horns' }],
  }),
  quest(STAIR, 'eggs', {
    name: 'Boars at the Nests', giver: 'shore:sparr', open: AT_PEACE, keep: AT_PEACE, deeds: 70, goods: { stew: 4 },
    text: 'We collect gull eggs to feed the fort, but wild boars have moved into the old camp below and eat them first.\n\nKill four of them.',
    wait: 'The boars are in the old camp below the road.',
    done: 'We have enough eggs for everybody again. Here, take some food with you.',
    goals: [{ t: 'kill', enemies: BOARS, count: 4, label: 'Wild boars at the nests', area: place(STAIR, '_camp0') }],
  }),
  quest(STAIR, 'tents', {
    name: 'Hides for Tents', giver: 'shore:marn', open: OURS, keep: OURS, deeds: 60, goods: { [frontMaterial('fibre', 0, COUNTRY[STAIR]).id]: 6 }, takes: { of: hides(STAIR), n: 6, good: 'hides' },
    text: 'We don\'t have enough tents, and people are sleeping in the rain.\n\nBring me six hides so we can make more.',
    wait: 'Any animal hide will do. There are animals all around the fort.',
    done: 'That\'s enough for two more tents. Thank you.',
    goals: [{ t: 'gather', of: hides(STAIR), count: 6, label: 'Animal hides', area: place(STAIR, '_camp0') }],
  }),
  quest(STAIR, 'grave', {
    name: 'The Opened Grave', giver: 'shore:dob', open: AT_PEACE, keep: AT_PEACE, deeds: 80, goods: { [frontMaterial('metal', 0, COUNTRY[STAIR]).id]: 6 },
    text: 'I was digging for stone near the old camp and opened a grave by mistake. Now the dead are walking around down there.\n\nPlease put four of them to rest.',
    wait: 'The undead are in the old camp near the fort.',
    done: 'I closed the grave again. I\'ll be more careful where I dig.',
    goals: [{ t: 'kill', enemies: DEAD, count: 4, label: 'Undead in the old camp', area: place(STAIR, '_camp1') }],
  }),
  // ── Red Meadow ──
  quest(MEADOW, 'knots', {
    name: 'Vhar Prayer Cords', giver: 'shore:amery', open: OURS, keep: OURS, deeds: 80, goods: { potion: 3 },
    text: 'The Vhar carry a knotted cord for their dead. If they are buried without it, they rise again.\n\nBring me six of the cords, so I can bury them properly.',
    wait: 'Most Vhar soldiers carry one. There are many of them near Longbridge.',
    done: 'Thank you. I\'ll put these into the graves tonight.',
    goals: [{ t: 'collect', from: THEM, chance: 0.6, count: 6, label: 'Vhar prayer cords', area: place(BRIDGE, '_camp0') }],
  }),
  quest(MEADOW, 'pockets', {
    name: 'Thieves from Home', giver: 'shore:orrin', open: AT_PEACE, keep: AT_PEACE, deeds: 80, goods: { [frontMaterial('hide', 0, COUNTRY[MEADOW]).id]: 6 },
    text: 'Some of the people who came through the portal with us have turned to robbery. They hide in the old camp by the road.\n\nKill five of them.',
    wait: 'The thieves are in the old camp by the road.',
    done: 'Good. Now I can take my animals along that road again.',
    goals: [{ t: 'kill', enemies: THIEVES, count: 5, label: 'Thieves in the old camp', area: place(MEADOW, '_camp0') }],
  }),
  quest(MEADOW, 'better_hide', {
    name: 'Fresh Hides', giver: 'shore:nessa', open: OURS, keep: OURS, deeds: 70, goods: { [frontMaterial('hide', 0, COUNTRY[MEADOW]).id]: 4, potion: 2 }, takes: { of: hides(MEADOW), n: 8, good: 'hides' },
    text: 'I have a lot of orders for armor, but all I get is old leather.\n\nBring me eight fresh hides and I can make something better from them.',
    wait: 'There are plenty of animals around Greenfield.',
    done: 'These are very good. I\'ll start on them right away.',
    goals: [{ t: 'gather', of: hides(MEADOW), count: 8, label: 'Fresh hides', area: place(MEADOW, '_camp1') }],
  }),
  quest(MEADOW, 'ribs', {
    name: 'The Giant Bones', giver: 'shore:amery', open: OURS, keep: OURS, deeds: 50, goods: { stew: 3 },
    text: 'There are giant bones outside the village, and the farmers are afraid of them. They say the place is cursed.\n\nGo there and see if you notice anything strange.',
    wait: 'The bones are just outside Greenfield.',
    done: 'Then there is no curse. I\'ll say a prayer there anyway, so the farmers can rest easy.',
    goals: [{ t: 'explore', area: place(MEADOW, '_mark'), r: 14, label: 'Search the giant bones' }],
  }),
  // ── The Bellows ──
  quest(BELLOWS, 'waved', {
    name: 'Skeletons in the Old Camp', giver: 'shore:tib', open: AT_PEACE, keep: AT_PEACE, deeds: 100, goods: { potion: 3 },
    text: 'There are skeletons in the old camp near the mill. I saw them when I went to fetch water.\n\nCan you get rid of them? The guards don\'t believe me.',
    wait: 'They are in the old camp near the mill.',
    done: 'Thank you! I can go to the stream again.',
    goals: [{ t: 'kill', enemies: DEAD, count: 4, label: 'Undead near the mill', area: place(BELLOWS, '_camp0') }],
  }),
  quest(BELLOWS, 'ore', {
    name: 'Iron for the Forges', giver: 'shore:gudrun', open: OURS, keep: OURS, deeds: 90, goods: { [frontMaterial('timber', 1, COUNTRY[BELLOWS]).id]: 6 }, takes: { of: metal(BELLOWS), n: 10, good: 'iron' },
    text: 'The forges here are good, but I have nothing to work with.\n\nBring me ten pieces of iron ore so I can make tools and weapons.',
    wait: 'Look for iron in the rocks around the mill.',
    done: 'This is good ore. I\'ll put it to use today.',
    goals: [{ t: 'gather', of: metal(BELLOWS), count: 10, label: 'Iron ore', area: place(BELLOWS) }],
  }),
  quest(BELLOWS, 'warm', {
    name: 'Wolves near the Mill', giver: 'shore:vetch', open: AT_PEACE, keep: AT_PEACE, deeds: 100, goods: { stew: 4 },
    text: 'Wolves have settled in one of the old camps near the mill. They come closer every night, and one of my soldiers was bitten.\n\nKill four of them.',
    wait: 'The wolves are in the old camp near the mill.',
    done: 'We had a quiet night. Thank you.',
    goals: [{ t: 'kill', enemies: WOLVES, count: 4, label: 'Wolves near the mill', area: place(BELLOWS, '_camp1') }],
  }),
  // ── Underbough ──
  quest(BOUGH, 'rooting', {
    name: 'Boars in the Forest', giver: 'shore:bryony', open: AT_PEACE, keep: AT_PEACE, deeds: 100, goods: { [frontMaterial('timber', 1, COUNTRY[BOUGH]).id]: 6 },
    text: 'I collect herbs in the forest near the old camp, but wild boars are digging everything up.\n\nKill four of them before nothing is left.',
    wait: 'The boars are in the old camp near the quarry.',
    done: 'The plants will recover. Thank you for your help.',
    goals: [{ t: 'kill', enemies: BOARS, count: 4, label: 'Wild boars', area: place(BOUGH, '_camp0') }],
  }),
  quest(BOUGH, 'handles', {
    name: 'Iron for Saws', giver: 'shore:wat', open: OURS, keep: OURS, deeds: 90, goods: { [frontMaterial('timber', 1, COUNTRY[BOUGH]).id]: 8 }, takes: { of: metal(BOUGH), n: 8, good: 'iron' },
    text: 'Our saws are worn out, and we need new ones to cut timber for the scaffolds.\n\nBring me eight pieces of iron ore.',
    wait: 'You can find iron in the rocks around the quarry.',
    done: 'That\'s enough for two new saws. We\'ll be back at work tomorrow.',
    goals: [{ t: 'gather', of: metal(BOUGH), count: 8, label: 'Iron ore', area: place(BOUGH) }],
  }),
  quest(BOUGH, 'quiet_ones', {
    name: 'Wolves on the Hunt', giver: 'shore:sela', open: AT_PEACE, keep: AT_PEACE, deeds: 100, goods: { potion: 3 },
    text: 'A pack of wolves is hunting in this forest. They have taken two of our goats, and I can\'t deal with all of them alone.\n\nKill four of them.',
    wait: 'The wolves are in the old camp farthest from the quarry.',
    done: 'I got two as well. That should be the end of the pack.',
    goals: [{ t: 'kill', enemies: WOLVES, count: 4, label: 'Wolves', area: place(BOUGH, '_camp2') }],
  }),
  // ── Longbridge ──
  quest(BRIDGE, 'seed', {
    name: 'Boars in the Fields', giver: 'shore:maud', open: AT_PEACE, keep: AT_PEACE, deeds: 100, goods: { stew: 5 },
    text: 'We planted wheat last week, and wild boars have already dug up half of it.\n\nKill four of them before they ruin the rest.',
    wait: 'They come from the old camp behind the fields.',
    done: 'Good. I can plant the rest of the seed now.',
    goals: [{ t: 'kill', enemies: BOARS, count: 4, label: 'Wild boars in the fields', area: place(BRIDGE, '_camp2') }],
  }),
  quest(BRIDGE, 'other_toll', {
    name: 'Bandits on the Road', giver: 'shore:osric', open: AT_PEACE, keep: AT_PEACE, deeds: 100, goods: { potion: 3 },
    text: 'Bandits stop travelers on the road before the bridge and take their money. They tell everybody that I sent them.\n\nKill five of them.',
    wait: 'The bandits are in the old camp near the bridge.',
    done: 'Thank you. Nobody has to pay to use this road.',
    goals: [{ t: 'kill', enemies: THIEVES, count: 5, label: 'Bandits near the bridge', area: place(BRIDGE, '_camp1') }],
  }),
  // ── Windgate ──
  quest(WINDGATE, 'tune', {
    name: 'The Standing Stones', giver: 'shore:enoch', open: OURS, keep: OURS, deeds: 80, goods: { potion: 3 },
    text: 'There is a strange noise coming from the standing stones near the mine. The miners are worried about it.\n\nGo there and find out what it is.',
    wait: 'The standing stones are near the mine.',
    done: 'Just the wind in a crack? I\'ll tell the miners. Thank you.',
    goals: [{ t: 'explore', area: place(WINDGATE, '_mark'), r: 14, label: 'Search the standing stones' }],
  }),
  quest(WINDGATE, 'blown_in', {
    name: 'Missing Supplies', giver: 'shore:steward6', open: AT_PEACE, keep: AT_PEACE, deeds: 110, goods: { [frontMaterial('timber', 2, COUNTRY[WINDGATE]).id]: 5 },
    text: 'Food and tools keep disappearing from our stores. I found tracks that lead to the old camp farthest from the mine.\n\nThere are thieves there. Kill five of them.',
    wait: 'The thieves are in the old camp farthest from the mine.',
    done: 'We got most of it back. Thank you.',
    goals: [{ t: 'kill', enemies: THIEVES, count: 5, label: 'Thieves in the old camp', area: place(WINDGATE, '_camp2') }],
  }),
  // ── Cold Lantern ──
  quest(LANTERN, 'who_coughs', {
    name: 'The Strange Light', giver: 'shore:steward7', open: OURS, keep: OURS, deeds: 80, goods: { stew: 4 },
    text: 'The light near the village burns every night, but nobody lights it. I think it is some kind of magic.\n\nGo up to it and tell me what you see.',
    wait: 'You can see the light from the village.',
    done: 'So nobody was there. It must be an old spell. I\'ll write that down.',
    goals: [{ t: 'explore', area: place(LANTERN, '_mark'), r: 14, label: 'Examine the light' }],
  }),
  quest(LANTERN, 'dug_up', {
    name: 'Boars in the Herb Garden', giver: 'shore:marigold', open: AT_PEACE, keep: AT_PEACE, deeds: 110, goods: { potion: 5 },
    text: 'Wild boars have dug up my herbs. I need them to make medicine for the soldiers.\n\nKill four of them. They come from the old camp.',
    wait: 'The boars are in the old camp near the village.',
    done: 'I can plant new herbs now. Thank you.',
    goals: [{ t: 'kill', enemies: BOARS, count: 4, label: 'Wild boars', area: place(LANTERN, '_camp1') }],
  }),
  // ── The High Seat ──
  quest(SEAT, 'who_sat', {
    name: 'The Stone Throne', giver: 'shore:steward8', open: OURS, keep: OURS, deeds: 90, goods: { stew: 4 },
    text: 'One of my workers saw somebody near the warlord\'s stone throne last night. It could be a Vhar spy.\n\nGo there and look around.',
    wait: 'The stone throne is inside the fortress.',
    done: 'Nobody there? Then he has left already. I\'ll put a guard on it tonight.',
    goals: [{ t: 'explore', area: place(SEAT, '_mark'), r: 14, label: 'Search the stone throne' }],
  }),
  quest(SEAT, 'under_it', {
    name: 'Wolves at the Walls', giver: 'shore:cyril', open: AT_PEACE, keep: AT_PEACE, deeds: 120, goods: { [frontMaterial('metal', 2, COUNTRY[SEAT]).id]: 6 },
    text: 'I\'m measuring the old walls, but wolves from one of the old camps keep getting close to me.\n\nKill four of them so I can finish my work.',
    wait: 'The wolves are in the old camp in front of the walls.',
    done: 'Thank you. I can finish my drawings now.',
    goals: [{ t: 'kill', enemies: WOLVES, count: 4, label: 'Wolves', area: place(SEAT, '_camp0') }],
  }),
  // ── Somebody is keeping him a place: from the portal to the bridge, as far as the land is ours ──
  quest(STAIR, 'harbin', {
    name: 'Looking for Ilse', giver: 'front:widower', ender: 'shore:sparr', after: ['first'], open: OURS, aside: true, deeds: 30,
    text: 'My wife Ilse went through the portal before me, and I can\'t find her in the camp. Somebody told me she went north.\n\nPlease ask for her at Northwatch.',
    wait: 'Talk to Mary Sparr at Northwatch.',
    done: 'Ilse Harbin? Yes, she was here. She left with the first wagon to Greenfield.',
    goals: [{ t: 'talk', label: 'Ask Mary Sparr at Northwatch' }],
  }),
  quest(MEADOW, 'asked_names', {
    name: 'The Road to Greenfield', giver: 'shore:sparr', ender: 'shore:amery', after: ['harbin'], open: OURS, aside: true, deeds: 30,
    text: 'If you are looking for Ilse Harbin, ask Brother Amery at Greenfield. He talks to everybody who arrives there.',
    wait: 'Talk to Brother Amery at Greenfield.',
    done: 'I remember her. She helped me with the wounded, then she went on to Longbridge.',
    goals: [{ t: 'talk', label: 'Ask Brother Amery at Greenfield' }],
  }),
  quest(BRIDGE, 'kept_place', {
    name: 'Ilse at Longbridge', giver: 'shore:amery', ender: 'shore:ilse', after: ['asked_names'], open: OURS, aside: true, deeds: 40,
    text: 'Ilse Harbin said she wanted to settle at Longbridge. The village is safe now, so you should find her there.\n\nTell her that her husband is alive.',
    wait: 'Look for Ilse Harbin at Longbridge.',
    done: 'He\'s alive? Thank you! I have been so worried about him.',
    goals: [{ t: 'talk', label: 'Find Ilse Harbin at Longbridge' }],
  }),
  quest(THRESHOLD, 'goat', {
    name: 'Good News for Harbin', giver: 'shore:ilse', ender: 'front:widower', after: ['kept_place'], open: OURS, aside: true, deeds: 60, goods: { stew: 5, potion: 3 },
    text: 'I have a house for us here at Longbridge. Please tell my husband to come as soon as he can.',
    wait: 'Old Harbin is at Portal Camp, next to the portal.',
    done: 'You found her! Thank you. I\'ll leave with the next wagon.',
    goals: [{ t: 'talk', label: 'Talk to Old Harbin at Portal Camp' }],
  }),
];
