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
    name: 'One of Them Answered', giver: 'shore:dob', open: OURS, keep: OURS, deeds: 50, goods: { potion: 2, stew: 2 },
    text: 'Those great horns up on the rock. I wanted them for gateposts. Then the wind got up, and one of them answered.\n\nGo up and have a look inside, would you? I\'ve already had my head in it once.',
    wait: 'If it says something, don\'t answer. That\'s how I got into a conversation.',
    done: 'A gull. It was a gull, on a nest.\n\nI\'ve been standing to attention for that since we got here.',
    goals: [{ t: 'explore', area: place(STAIR, '_mark'), r: 14, label: 'Look into the great horns' }],
  }),
  quest(STAIR, 'eggs', {
    name: 'Shell and All', giver: 'shore:sparr', open: AT_PEACE, keep: AT_PEACE, deeds: 70, goods: { stew: 4 },
    text: 'Boars. They\'ve moved into one of the old camps, and they climb down to the nests and eat them, shell and all. I\'ve nothing against a good appetite, I was married.\n\nFour fewer, and I can feed forty people.',
    wait: 'Where the camp was, below the road. You\'ll hear them. They eat the way he did.',
    done: 'Forty-one eggs today. I\'ve counted everybody twice, and there\'s one over.\n\nYou have it.',
    goals: [{ t: 'kill', enemies: BOARS, count: 4, label: 'Boars at the nests', area: place(STAIR, '_camp0') }],
  }),
  quest(STAIR, 'tents', {
    name: 'Nine Tents', giver: 'shore:marn', open: OURS, keep: OURS, deeds: 60, goods: { [frontMaterial('fibre', 0, COUNTRY[STAIR]).id]: 6 }, takes: { of: hides(STAIR), n: 6, good: 'hides' },
    text: 'Nine tents for forty people was funny for one night. I share mine with a man who sings, and he\'s not even asleep.\n\nBring me six hides. I don\'t mind whose they were, and neither does the rain.',
    wait: 'Anything with a coat on. Take it off carefully, I want to put somebody else in it.',
    done: 'That\'s two more tents. They\'re already arguing about which of them has the view.',
    goals: [{ t: 'gather', of: hides(STAIR), count: 6, label: 'Hides, whoever they belonged to', area: place(STAIR, '_camp0') }],
  }),
  quest(STAIR, 'grave', {
    name: 'It Looked Like Good Stone', giver: 'shore:dob', open: AT_PEACE, keep: AT_PEACE, deeds: 80, goods: { [frontMaterial('metal', 0, COUNTRY[STAIR]).id]: 6 },
    text: 'I opened a grave. I didn\'t mean to, it looked like good stone. Now they\'re up and about in the old camp, and they want to know who\'s in charge.\n\nThat\'s Marn. I\'d rather they didn\'t ask her.',
    wait: 'They\'re very old. They don\'t know that they\'ve lost. It\'s our lot who should tell them.',
    done: 'I\'ve put the stone back. The wrong way up, I think. But it\'s heavy, and that\'s the main thing about it.',
    goals: [{ t: 'kill', enemies: DEAD, count: 4, label: 'Put them back to bed', area: place(STAIR, '_camp1') }],
  }),
  // ── Red Meadow ──
  quest(MEADOW, 'knots', {
    name: 'Forty Knots and a Bow', giver: 'shore:amery', open: OURS, keep: OURS, deeds: 80, goods: { potion: 3 },
    text: 'The Vhar carry a string, with a knot in it for everybody they\'ve lost. Without it they don\'t lie still, and I\'ve got a tent next door.\n\nBring me six. I know what they did. I only want to sleep.',
    wait: 'Round the wrist, or in the boot. Don\'t untie anything.',
    done: 'Six. This one had forty knots, and then a bow. I don\'t know what the bow means.\n\nI\'ve decided it was something good.',
    goals: [{ t: 'collect', from: THEM, chance: 0.6, count: 6, label: 'Strings with knots', area: place(BRIDGE, '_camp0') }],
  }),
  quest(MEADOW, 'pockets', {
    name: 'From Home', giver: 'shore:orrin', open: AT_PEACE, keep: AT_PEACE, deeds: 80, goods: { [frontMaterial('hide', 0, COUNTRY[MEADOW]).id]: 6 },
    text: 'There are thieves in the old camp by the road, and they\'re ours. Ours! They came through with everybody else, and had set up in business before I\'d found my boots.\n\nFive fewer. I\'d know them again. I\'d know my boots again, too.',
    wait: 'They\'ll say they know your mother. They probably robbed her.',
    done: 'One of them still owed me for a calf. I\'ve let it go.\n\nHe\'s got no pockets left to owe it from.',
    goals: [{ t: 'kill', enemies: THIEVES, count: 5, label: 'Thieves from home', area: place(MEADOW, '_camp0') }],
  }),
  quest(MEADOW, 'better_hide', {
    name: 'A Better Class of Hide', giver: 'shore:nessa', open: OURS, keep: OURS, deeds: 70, goods: { [frontMaterial('hide', 0, COUNTRY[MEADOW]).id]: 4, potion: 2 }, takes: { of: hides(MEADOW), n: 8, good: 'hides' },
    text: 'I\'ve been given a coat to mend, three belts and a saddle that somebody died on. I\'m a tanner. I want something that\'s never been anything else before.\n\nEight hides, fresh. Don\'t fold them.',
    wait: 'Fresh, I said. If it\'s stopped steaming it\'s too late to hurry.',
    done: 'Oh, that\'s lovely. Look at that. No, don\'t smell it, look at it.',
    goals: [{ t: 'gather', of: hides(MEADOW), count: 8, label: 'Fresh hides', area: place(MEADOW, '_camp1') }],
  }),
  quest(MEADOW, 'ribs', {
    name: 'Too Big to Bury', giver: 'shore:amery', open: OURS, keep: OURS, deeds: 50, goods: { stew: 3 },
    text: 'Those ribs. I\'ve buried all sorts, but for that I\'d need a month and a hill.\n\nGo and stand inside it, would you, and tell me whether it feels as if somebody has said something over it already.',
    wait: 'Right inside. Take your hat off. It can\'t hurt.',
    done: 'Quiet, was it? Then somebody has. That\'s a weight off me. Several tons, I should think.',
    goals: [{ t: 'explore', area: place(MEADOW, '_mark'), r: 14, label: 'Stand between the great ribs' }],
  }),
  // ── The Bellows ──
  quest(BELLOWS, 'waved', {
    name: 'He Waved Back', giver: 'shore:tib', open: AT_PEACE, keep: AT_PEACE, deeds: 100, goods: { potion: 3 },
    text: 'There\'s a man in the old camp who\'s only bones. He waved at me. So I waved. Was that wrong?\n\nNow there are more of them, and they\'re all waving, and Corporal Vetch says he isn\'t writing that down.',
    wait: 'They\'re still doing it. I put my hands in my pockets so I don\'t start.',
    done: 'All of them? Even the one with the hat?\n\nHe was the first one. I think he only wanted to know if somebody was there.',
    goals: [{ t: 'kill', enemies: DEAD, count: 4, label: 'Those who wave', area: place(BELLOWS, '_camp0') }],
  }),
  quest(BELLOWS, 'ore', {
    name: 'Something That Was Never a Bucket', giver: 'shore:gudrun', open: OURS, keep: OURS, deeds: 90, goods: { [frontMaterial('timber', 1, COUNTRY[BELLOWS]).id]: 6 }, takes: { of: metal(BELLOWS), n: 10, good: 'iron' },
    text: 'I\'ve got the best fire in the world, and I\'m making nails out of buckets. By next week there\'ll be nothing left to carry water in.\n\nTen pieces of iron, out of the ground. Any iron.',
    wait: 'If you see a boy with a bucket, tell him to hold on to it.',
    done: 'Now that\'s iron. It\'s never been a bucket in its life.\n\nStand back. Further. I\'ve been waiting for this since I was a girl.',
    goals: [{ t: 'gather', of: metal(BELLOWS), count: 10, label: 'Iron out of the ground', area: place(BELLOWS) }],
  }),
  quest(BELLOWS, 'warm', {
    name: 'They Come for the Warm', giver: 'shore:vetch', open: AT_PEACE, keep: AT_PEACE, deeds: 100, goods: { stew: 4 },
    text: 'Wolves. They don\'t want us, they want the warm ground, and we\'re standing on it. Every morning I count the men, and every morning one of them\'s a wolf.\n\nFour fewer, so that it comes out even.',
    wait: 'They lie down in a ring and look comfortable. It\'s very bad for discipline.',
    done: 'Eleven men, no wolves. I\'ve written it down, and I\'ve underlined it.',
    goals: [{ t: 'kill', enemies: WOLVES, count: 4, label: 'Wolves on the warm ground', area: place(BELLOWS, '_camp1') }],
  }),
  // ── Underbough ──
  quest(BOUGH, 'rooting', {
    name: 'I Did Warn It', giver: 'shore:bryony', open: AT_PEACE, keep: AT_PEACE, deeds: 100, goods: { [frontMaterial('timber', 1, COUNTRY[BOUGH]).id]: 6 },
    text: 'I tell that tree every morning, one day somebody\'s going to get at your roots. And now somebody has. Boars. It thinks I arranged it.\n\nClear out four of them. And let it see you doing it.',
    wait: 'Do it where the tree can see. It\'s stopped rustling at me.',
    done: 'There. It\'s put a leaf down in front of my door. I don\'t know whether that\'s a thank you or a bill.',
    goals: [{ t: 'kill', enemies: BOARS, count: 4, label: 'Boars at the roots', area: place(BOUGH, '_camp0') }],
  }),
  quest(BOUGH, 'handles', {
    name: 'What Do You Hang a Saw On', giver: 'shore:wat', open: OURS, keep: OURS, deeds: 90, goods: { [frontMaterial('timber', 1, COUNTRY[BOUGH]).id]: 8 }, takes: { of: metal(BOUGH), n: 8, good: 'iron' },
    text: 'Six saws we had. One\'s bent, one\'s in the tree, and four are too short to come out on the other side.\n\nBring me eight pieces of iron. I\'m going to make one saw, and it\'s going to need two villages to pull it.',
    wait: 'We\'re still in the same tree. I\'ve started calling it by its name.',
    done: 'That\'ll make a blade. You\'ll hear us in the evenings. One end says now, and a bit later the other end says what.',
    goals: [{ t: 'gather', of: metal(BOUGH), count: 8, label: 'Iron for a very long saw', area: place(BOUGH) }],
  }),
  quest(BOUGH, 'quiet_ones', {
    name: 'Quiet, and Then on Your Back', giver: 'shore:sela', open: AT_PEACE, keep: AT_PEACE, deeds: 100, goods: { potion: 3 },
    text: 'Wolves in the furthest camp. Good ones. They\'ve learnt to walk on the needles, and I\'ve had to learn to sleep sitting up.\n\nI\'ll take the ones that come to me. You go and take four of those that don\'t.',
    wait: 'You won\'t hear them. That\'s how you know.',
    done: 'Nobody came last night. I lay awake waiting for it. I shall have to get used to people again.',
    goals: [{ t: 'kill', enemies: WOLVES, count: 4, label: 'Wolves under the trees', area: place(BOUGH, '_camp2') }],
  }),
  // ── Longbridge ──
  quest(BRIDGE, 'seed', {
    name: 'Next Year Has a Snout', giver: 'shore:maud', open: AT_PEACE, keep: AT_PEACE, deeds: 100, goods: { stew: 5 },
    text: 'We put the seed in on the first dry day. On the second dry day something came and took it out again, row by row, very tidy. Boars.\n\nFour of them. I\'ve got a sack left, and I\'m only going to be patient once.',
    wait: 'Follow the furrows. They\'re straighter than my husband\'s were.',
    done: 'Good. I\'ve put it in again. Osric stands beside it at night with a lantern, and he\'s written its name down.',
    goals: [{ t: 'kill', enemies: BOARS, count: 4, label: 'Boars in the seed', area: place(BRIDGE, '_camp2') }],
  }),
  quest(BRIDGE, 'other_toll', {
    name: 'There Is Another Toll', giver: 'shore:osric', open: AT_PEACE, keep: AT_PEACE, deeds: 100, goods: { potion: 3 },
    text: 'Somebody\'s collecting toll on my road. Before my bridge. I don\'t collect any toll, and I won\'t have somebody else not letting me not collect it.\n\nThieves, in the old camp. Five of them, and I\'ll put up a sign.',
    wait: 'They gave the last man a receipt. It was rather well done. I\'ve kept it.',
    done: 'The sign says NO TOLL. Somebody stood in front of it all morning and then asked me how much that was.',
    goals: [{ t: 'kill', enemies: THIEVES, count: 5, label: 'Whoever collects before the bridge', area: place(BRIDGE, '_camp1') }],
  }),
  // ── Windgate ──
  quest(WINDGATE, 'tune', {
    name: 'The Third Note', giver: 'shore:enoch', open: OURS, keep: OURS, deeds: 80, goods: { potion: 3 },
    text: 'The gate plays two notes, day and night. One gets used to that. But since yesterday there\'s been a third one, and it comes from the standing stones, and it\'s wrong.\n\nGo over and listen, would you? If I go, I\'ll only want to tune it.',
    wait: 'Over by the standing stones. Put your ear to each of them. One of them will know what I mean.',
    done: 'A chicken? In a crack? Alive?\n\nThat\'ll be Alder\'s. It was an F. Do you know, now that I know what it is, I rather think it was right.',
    goals: [{ t: 'explore', area: place(WINDGATE, '_mark'), r: 14, label: 'Listen to the standing stones' }],
  }),
  quest(WINDGATE, 'blown_in', {
    name: 'They Say It Blew Away', giver: 'shore:steward6', open: AT_PEACE, keep: AT_PEACE, deeds: 110, goods: { [frontMaterial('timber', 2, COUNTRY[WINDGATE]).id]: 5 },
    text: 'Things go missing here. That\'s the wind, and nobody asks. But a barrel doesn\'t blow uphill, and a side of bacon doesn\'t blow round a corner and shut the door behind it.\n\nThey\'re from home, and they\'re in the furthest camp. Five of them.',
    wait: 'If they say it blew in through the window, ask them which window. They live in a tent.',
    done: 'The bacon, the barrel, and my other boot. I\'d written a poem about that boot.\n\nIt was a good poem. I shall have to change the ending.',
    goals: [{ t: 'kill', enemies: THIEVES, count: 5, label: 'Whoever blames it on the wind', area: place(WINDGATE, '_camp2') }],
  }),
  // ── Cold Lantern ──
  quest(LANTERN, 'who_coughs', {
    name: 'Nobody Lights It', giver: 'shore:steward7', open: OURS, keep: OURS, deeds: 80, goods: { stew: 4 },
    text: 'I\'ve sat up for three nights now. It\'s dark, and then somebody coughs, and when I look round, it\'s lit. It\'s never me who coughs.\n\nGo up there by yourself and stand next to it for a while. Then we\'d know that it isn\'t one of us.',
    wait: 'Right next to it. If you have to cough, tell me afterwards. I\'d want to know.',
    done: 'You stood there the whole time, and it was burning, and you couldn\'t say since when.\n\nOh, good. I mean, it\'s dreadful. But I\'m so glad that it isn\'t only me.',
    goals: [{ t: 'explore', area: place(LANTERN, '_mark'), r: 14, label: 'Stand next to the light' }],
  }),
  quest(LANTERN, 'dug_up', {
    name: 'Something Is at the Roots', giver: 'shore:marigold', open: AT_PEACE, keep: AT_PEACE, deeds: 110, goods: { potion: 5 },
    text: 'I had two beds. One for sleeping, and one for staying awake. Now the boars have been in both. Half of them lie in the old camp and snore, and the other half haven\'t shut an eye for a week.\n\nFour of them. Begin with the awake ones.',
    wait: 'If it\'s asleep, wake it first. I don\'t know why. It just seems right.',
    done: 'I\'ve planted both beds again. I\'ve put up a little sign, too. I don\'t suppose they can read. But I\'d like to be able to say that they\'d been told.',
    goals: [{ t: 'kill', enemies: BOARS, count: 4, label: 'Boars, asleep and awake', area: place(LANTERN, '_camp1') }],
  }),
  // ── The High Seat ──
  quest(SEAT, 'who_sat', {
    name: 'Crumbs on the Chair', giver: 'shore:steward8', open: OURS, keep: OURS, deeds: 90, goods: { stew: 4 },
    text: 'I dust it every evening. This morning there were crumbs on it. So somebody\'s been sitting in it, and I\'ve got forty people who all say that it wasn\'t them before I\'ve even asked.\n\nGo up and have a look. See whether it\'s warm.',
    wait: 'Up at the chair. Don\'t sit in it. I\'d know.',
    done: 'Feathers? And a fishbone? It was a GULL?\n\nEleven years they fought over that thing. Well, long may he reign. I\'ll dust round him.',
    goals: [{ t: 'explore', area: place(SEAT, '_mark'), r: 14, label: 'Look at the chair' }],
  }),
  quest(SEAT, 'under_it', {
    name: 'The Ones Who Do Not Look Up', giver: 'shore:cyril', open: AT_PEACE, keep: AT_PEACE, deeds: 120, goods: { [frontMaterial('metal', 3, COUNTRY[SEAT]).id]: 2 },
    text: 'I have to stand still for a long time and look up. It\'s the only way to measure it. Now the wolves in the old camp have noticed that there\'s a man here who stands still and looks up.\n\nFour of them. I\'d do it myself, but I\'d lose my place.',
    wait: 'They sneak up when I\'ve got my eye to the glass. I can hear them being quiet.',
    done: 'Thank you. I\'ve finished, too. It\'s nine hundred paces long, and it weighs nothing at all.\n\nOne of those can\'t be right. I\'d so hoped that it\'d be the first.',
    goals: [{ t: 'kill', enemies: WOLVES, count: 4, label: 'Wolves that watch Cyril Bunce', area: place(SEAT, '_camp0') }],
  }),
  // ── Somebody is keeping him a place: from the portal to the bridge, as far as the land is ours ──
  quest(STAIR, 'harbin', {
    name: 'If My Wife Comes Through', giver: 'front:widower', ender: 'shore:sparr', after: ['first'], open: OURS, aside: true, deeds: 30,
    text: 'My wife went ahead. She said, I\'ll keep you a place. That was at the front of the queue, and I was at the back, with the goat.\n\nIlse, she\'s called. Ask them on Gull Stair, would you? I can\'t leave here. In case.',
    wait: 'Ilse Harbin. You\'ll have heard her before you see her.',
    done: 'Ilse Harbin? Never stopped talking? She had six eggs off me, and paid for five, and went on with the first wagon for Red Meadow. She said she was keeping somebody a place.',
    goals: [{ t: 'talk', label: 'Ask Widow Sparr on Gull Stair' }],
  }),
  quest(MEADOW, 'asked_names', {
    name: 'Five Eggs Out of Six', giver: 'shore:sparr', ender: 'shore:amery', after: ['harbin'], open: OURS, aside: true, deeds: 30,
    text: 'You\'re the one looking for Ilse Harbin. I\'ve been thinking about that egg.\n\nAsk Brother Amery, over in Red Meadow. If she\'s still talking, she\'s talking to him. He can\'t get away, he\'s digging.',
    wait: 'Brother Amery. And if you do find her, it was the big brown one.',
    done: 'She helped me dig. She asked every one of them what he was called, theirs as well. Then she looked at the grass and said it was no place for a man with his knees, and walked on to the river.',
    goals: [{ t: 'talk', label: 'Ask Brother Amery in Red Meadow' }],
  }),
  quest(BRIDGE, 'kept_place', {
    name: 'No Place for His Knees', giver: 'shore:amery', ender: 'shore:ilse', after: ['asked_names'], open: OURS, aside: true, deeds: 40,
    text: 'I\'ve thought about that woman every day. Not many people help one dig, and then go on.\n\nLongbridge is ours now. If she got as far as the river, she\'ll be somewhere dry there, keeping a chair free. Would you look?',
    wait: 'The river. Look for a chair with nobody on it.',
    done: 'He\'s where? By the FIRE? I said I\'d keep him a place, I didn\'t say I\'d carry him to it!\n\nIs he well? Has he eaten?',
    goals: [{ t: 'talk', label: 'Look for Ilse Harbin at Longbridge' }],
  }),
  quest(THRESHOLD, 'goat', {
    name: 'He Can Bring the Goat', giver: 'shore:ilse', ender: 'front:widower', after: ['kept_place'], open: OURS, aside: true, deeds: 60, goods: { stew: 5, potion: 3 },
    text: 'Tell him I\'ve got a chair, and it\'s got a cushion. I had words with people about that cushion.\n\nTell him he can bring the goat. I said no goat. Tell him I said he can bring it.',
    wait: 'By the portal. He\'ll be looking the wrong way, he always is.',
    done: 'Shouting, was she? Good. Good. It\'s when she stops shouting that you want to worry.\n\nA cushion. Well. I\'ll get the goat.',
    goals: [{ t: 'talk', label: 'Tell Old Harbin, by the portal' }],
  }),
];
