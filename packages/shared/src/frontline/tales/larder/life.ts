import type { EnemyId } from '../../../data/enemies.ts';
import type { TaleDef } from '../../../realm/tale.ts';
import { frontMaterial } from '../../gear/materials.ts';
import { AT_PEACE, OURS, THEIRS, place, who, type Pen } from '../write.ts';
import { COUNTRY, CUTTING, GREEN, MILL, SEAT, SENDS, TABLE, WEIR } from './nodes.ts';

/** How one comes over the mountain, and what those who live there want when a place is ours: mostly it is about food. */
const stuff = (family: 'metal' | 'timber' | 'fibre' | 'hide', step: number): string => frontMaterial(family, step, COUNTRY).id, fibre = [0, 1, 2].map((s) => stuff('fibre', s));
const BOARS: readonly EnemyId[] = ['boar', 'bear'], DEAD: readonly EnemyId[] = ['skeleton', 'wight'], THIEVES: readonly EnemyId[] = ['cutthroat', 'poacher'], WOLVES: readonly EnemyId[] = ['wolf'];

export const life = ({ quest }: Pen): readonly TaleDef[] => [
  // ── From the shore: the first step of the first place, with a road before it that somebody has to find ──
  quest(CUTTING, 'go_0', {
    name: 'There Is a Road behind It', giver: SENDS, ender: 'larder:teague', after: ['tale:shore:counted'], open: THEIRS, yard: true, leads: true, not: ['camps_0', 'captain_0'], deeds: 60, goods: { stew: 4 },
    text: 'We went round the back of the chair to sweep. Nobody had ever swept there. There\'s a road. It goes north, into the mountain, and there are cart tracks in it. Fresh ones.\n\nNobody builds a road to nowhere. Go and look where they get their butter.',
    calls: 'And bring some back! For the paperwork!',
    wait: 'North, and on. Teague Marl went ahead with a lamp and a good appetite.',
    done: 'Smell that? That\'s cheese. The whole mountain smells of cheese.\n\nThey cut a road straight through the middle of it to get their supper up. And I called them savages. Lie down. They\'re just round the corner.',
    goals: [{ t: 'explore', area: place(SEAT, '_to_larder.0'), r: 40, label: 'Follow the road behind the High Seat' }, { t: 'talk', label: 'Find Teague Marl before the Cutting', stage: 1 }],
  }),
  // ── The Cutting ──
  quest(CUTTING, 'one_more', {
    name: 'Four Hundred and One', giver: 'larder:cuthbert', open: OURS, keep: OURS, deeds: 60, goods: { stew: 3 },
    text: 'Everybody who died making this road has a line in the wall. I\'ve counted four hundred. Then it stops. And then there\'s one more, by itself, out by the standing stones.\n\nGo and have a look at it, would you? I\'d like to know what he\'d done.',
    wait: 'By the standing stones. If there\'s a name, copy it down. If there\'s a face, copy that.',
    done: 'It isn\'t a man? It\'s got horns? It\'s a COW?\n\nWell, then she\'ll have pulled the first cart through. I\'m going to move her up. She\'s four hundred and one.',
    goals: [{ t: 'explore', area: place(CUTTING, '_mark'), r: 14, label: 'Look at the line by the standing stones' }],
  }),
  quest(CUTTING, 'wheels', {
    name: 'Round, and Worth Stealing', giver: 'larder:meg', open: AT_PEACE, keep: AT_PEACE, deeds: 80, goods: { stew: 4 },
    text: 'Somebody\'s rolling my cheeses down the hill. One hears them go, at night, one after the other, and then somebody at the bottom laughing.\n\nThey\'re ours, too. I know that laugh. They\'re in the old camp. Five fewer, and bring back anything round.',
    wait: 'If it\'s rolling, it\'s mine. If it\'s running, it\'s them.',
    done: 'This one\'s been bitten. You can see every tooth.\n\nI\'m keeping it. One day somebody\'s going to smile at me across this counter, and then we\'ll see.',
    goals: [{ t: 'kill', enemies: THIEVES, count: 5, label: 'Whoever rolls the cheeses away', area: place(CUTTING, '_camp1') }],
  }),
  quest(CUTTING, 'echo', {
    name: 'Four, or Sixty', giver: 'larder:prudence', open: AT_PEACE, keep: AT_PEACE, deeds: 80, goods: { potion: 3 },
    text: 'There are four wolves in the old camp. That\'s what Teague says, and he\'s been to look. But with the echo there are sixty, all night long, and one of them\'s always a bit behind.\n\nPlease go and make it four fewer.',
    wait: 'Go by what you can see. What you can hear has been round the mountain twice.',
    done: 'I said good night to the wall, and the wall said good night. And then nothing.\n\nI slept so well that I was late for my own gate.',
    goals: [{ t: 'kill', enemies: WOLVES, count: 4, label: 'Wolves in the gap', area: place(CUTTING, '_camp0') }],
  }),
  // ── Sour Mill ──
  quest(MILL, 'bread_hands', {
    name: 'An Arm Would Be Best', giver: 'larder:bea', open: OURS, keep: OURS, deeds: 60, goods: { stew: 4 },
    text: 'They baked hands. Out of bread! With nails, and everything. And there are ovens outside, all piled up on each other, as high as a house.\n\nI want to know if there\'s one left in there. I\'m allowed to ask. I\'m not allowed to go.',
    wait: 'You have to put your head right in. I would, but it\'s my good hair.',
    done: 'An ARM? A whole arm? What did it taste of?\n\nYou ate it? I\'d have eaten it too. Griff says they gave them to people who\'d lost a real one. Did it help?',
    goals: [{ t: 'explore', area: place(MILL, '_mark'), r: 14, label: 'Look into the piled-up ovens' }],
  }),
  quest(MILL, 'fattened', {
    name: 'They Have Had the Best of It', giver: 'larder:amabel', open: AT_PEACE, keep: AT_PEACE, deeds: 100, goods: { stew: 5 },
    text: 'There are boars in the old camp that have had nothing but spilt rye since they were born. They\'re as broad as they\'re long, and in the evening they come and bang on the door.\n\nFour of them. I\'ve got an onion, and I\'ve got plans.',
    wait: 'They\'re not quick. They don\'t need to be. Have you seen them?',
    done: 'Four. I\'ve put them in with the onion.\n\nThey\'d very nearly stuffed themselves, you know. All I had to do was agree.',
    goals: [{ t: 'kill', enemies: BOARS, count: 4, label: 'Boars that live on rye', area: place(MILL, '_camp1') }],
  }),
  quest(MILL, 'white_ones', {
    name: 'I Took Them for Millers', giver: 'larder:griff', open: AT_PEACE, keep: AT_PEACE, deeds: 100, goods: { [stuff('metal', 1)]: 6 },
    text: 'There were some people standing in the old camp, white all over. I took them for millers. So I went across to say good evening.\n\nThey weren\'t millers. Four of them. I said good evening all the same, I was already there.',
    wait: 'White from head to foot. If it says good evening back, it\'s Barnaby.',
    done: 'All four? I\'d asked them how business was. One of them had nodded.\n\nI\'ve been thinking about that nod.',
    goals: [{ t: 'kill', enemies: DEAD, count: 4, label: 'White ones who are not millers', area: place(MILL, '_camp2') }],
  }),
  // ── Tallow Green ──
  quest(GREEN, 'wicks', {
    name: 'A Very Sad Cheese', giver: 'larder:rosa', open: OURS, keep: OURS, deeds: 90, goods: { [stuff('hide', 1)]: 5 }, takes: { of: fibre, n: 8, good: 'herbs' },
    text: 'We\'ve got tallow up to here, and nothing to put through the middle. A candle without a string in it is only a very sad cheese.\n\nEight bundles of something that twists. Hemp, linen, goose down, I\'m not proud.',
    wait: 'If you can tie a shoe with it, I can light it.',
    done: 'Look. It burns. It spits a bit, and it smells of sheep, and it\'s ours.\n\nPut it in your window. If you haven\'t got a window, hold it.',
    goals: [{ t: 'gather', of: fibre, count: 8, label: 'Something for wicks', area: place(GREEN) }],
  }),
  quest(GREEN, 'lit_room', {
    name: 'They Have Come for Theirs', giver: 'larder:clemence', open: AT_PEACE, keep: AT_PEACE, deeds: 100, goods: { potion: 4 },
    text: 'They lit a candle for everybody who went off to fight us. Some of them are back. They stand in the old camp at night, and look across at the window.\n\nPut them to rest, would you? I\'ll see to the candles.',
    wait: 'Four of them. They don\'t come any closer than the old camp. It would almost be easier if they did.',
    done: 'I blew out four. I said something first. It was only good night.\n\nIt seemed to be enough. The other window\'s been dark since, too, the one that I hadn\'t told you about.',
    goals: [{ t: 'kill', enemies: DEAD, count: 4, label: 'Those who stand and look at the window', area: place(GREEN, '_camp0') }],
  }),
  quest(GREEN, 'the_pot', {
    name: 'It Is for Everybody, Godfrey', giver: 'larder:godfrey', open: AT_PEACE, keep: AT_PEACE, deeds: 100, goods: { stew: 5 },
    text: 'I\'ve got a pot on that you could bathe a horse in. Now there are wolves. They sit round the old camp with their noses up, and they\'re not even hungry. They just like it.\n\nFour fewer. It\'s the first time anybody\'s liked it, and it\'s them.',
    wait: 'They\'ll be sitting downwind, with their eyes shut.',
    done: 'Gone? All four?\n\nWell. Nobody\'s sitting there now. It\'s gone a bit quiet round the pot. Do you want to try some? No. No, nobody does.',
    goals: [{ t: 'kill', enemies: WOLVES, count: 4, label: 'Wolves that like the smell', area: place(GREEN, '_camp1') }],
  }),
  // ── Eel Weir ──
  quest(WEIR, 'apple', {
    name: 'It Has to Be Apple', giver: 'larder:jonah', open: OURS, keep: OURS, deeds: 100, goods: { stew: 6 }, takes: { of: [stuff('timber', 0)], n: 8, good: 'timber' },
    text: 'An eel\'s a wet rope until you\'ve smoked him. And it has to be apple. They were right about that. With pine he tastes of door.\n\nEight pieces of cider wood. Look for an old tree that\'s lying down, with wasps round it.',
    wait: 'Cider wood. If the wasps don\'t want it, neither do I.',
    done: 'Smell that. No, not yet. Tomorrow.\n\nPeople have gone to war over less than this. I think these ones did.',
    goals: [{ t: 'gather', of: [stuff('timber', 0)], count: 8, label: 'Cider wood for the smokehouse', area: place(WEIR) }],
  }),
  quest(WEIR, 'their_boats', {
    name: 'They Do Not Come In', giver: 'larder:edith', open: OURS, keep: OURS, deeds: 70, goods: { potion: 3 },
    text: 'Their boats went out on the day we came, and they\'re still out there. One sees them in the evening. They don\'t come in, and they don\'t go away. They look at the light on the cape.\n\nGo up to it, and see what they can see.',
    wait: 'Up at the light. Then turn round, and look where it looks.',
    done: 'Our washing. So that\'s what they\'re looking at. Our washing, and Harriet.\n\nI\'d stay out there as well. But we\'ll leave the light on. One doesn\'t put out a light that somebody steers by, whoever he is.',
    goals: [{ t: 'explore', area: place(WEIR, '_mark'), r: 14, label: 'Look out from the light on the cape' }],
  }),
  quest(WEIR, 'free_boats', {
    name: 'Boats for Hire', giver: 'larder:harriet', open: AT_PEACE, keep: AT_PEACE, deeds: 110, goods: { [stuff('timber', 2)]: 4 },
    text: 'There\'s somebody in the old camp hiring out boats. They\'re our boats. I know, because he hired me mine.\n\nThere are five of them in it by now. I\'d like my boat back, and the money. And I\'d like it not to get about that I paid.',
    wait: 'They\'ll offer you a good one, with a hole in it. That\'s mine.',
    done: 'That\'s the boat, and that\'s the money. That\'s more than I paid.\n\nSo I wasn\'t the only one. Oh, that\'s nice. That\'s much nicer than the boat.',
    goals: [{ t: 'kill', enemies: THIEVES, count: 5, label: 'Whoever hires out our boats', area: place(WEIR, '_camp1') }],
  }),
  // ── The Long Table ──
  quest(TABLE, 'room_left', {
    name: 'There Is Room', giver: 'larder:silvan', open: OURS, keep: OURS, deeds: 100, goods: { potion: 4, stew: 4 },
    text: 'Everybody they\'ve ever beaten is carved under there. And right at the end there\'s a bit that\'s smooth. They\'d ruled the lines already. That was going to be us.\n\nNow I\'m lying here with a chisel. Ask Bertram what goes there. He\'s got the say.',
    wait: 'He\'s at the other end. Take something to eat. It\'s two hundred paces.',
    done: 'Right. Then that\'s what we\'ll do.',
    ends: {
      carved: { done: 'Theirs? In theirs? With the same letters?\n\nThat\'s good. That\'s how they\'d have wanted it. I mean, they wouldn\'t have wanted it at all. But if so, then like that. Mind your eyes, I\'m starting.' },
      empty: { done: 'Nothing at all? I\'d sharpened it.\n\nNo, he\'s right. Whoever lies here after us ought to have something to think about. I\'ll just blow the dust off.' },
    },
    goals: [
      { t: 'talk', who: who('larder:bertram'), or: 'end', mark: 'carved', label: 'Tell Bertram Lyle: carve their own name there', say: 'Carve the Vhar in there. They have been beaten now as well.', says: 'I shall have to take my hat off to eat, then. But it\'s only fair. They kept the list for all those years, and nobody ever thought of putting them on it.\n\nTell him: tidy letters. And no bigger than the others.' },
      { t: 'talk', who: who('larder:bertram'), or: 'end', mark: 'empty', label: 'Tell him: leave it empty', say: 'Leave it empty. Let them see that they had left room for us.', says: 'Empty. Yes. Then everybody who drops his spoon will see it, and come up again a bit quieter.\n\nTell him he can put the chisel away. He\'ll be upset, he\'d sharpened it.' },
    ],
  }),
  quest(TABLE, 'gravy', {
    name: 'They Have Always Been Fed Here', giver: 'larder:bertram', open: AT_PEACE, keep: AT_PEACE, deeds: 120, goods: { stew: 6 },
    text: 'For as long as anybody can remember the bones went out of that window, and something came and got them. Now there\'s us, and we boil ours twice. It\'s been to complain.\n\nBoars, in the old camp. Four fewer. The big one put his feet on the table.',
    wait: 'They\'ll come when you bang on a plate. I don\'t advise it.',
    done: 'I threw a bone out this evening, to see. It\'s still lying there. I went down and got it back.\n\nIt was a perfectly good bone.',
    goals: [{ t: 'kill', enemies: BOARS, count: 4, label: 'Boars that wait under the window', area: place(TABLE, '_camp0') }],
  }),
  quest(TABLE, 'feast', {
    name: 'Something from Everywhere', giver: 'larder:philippa', open: OURS, keep: OURS, deeds: 180, goods: { stew: 10, potion: 5 },
    text: 'Two hundred places, and the first time we sit there it\'s not going to be soup. I want something from everywhere.\n\nCheese from the Cutting, bread from Sour Mill, candles from Tallow Green, eels from the Weir. Ask them nicely. And tell them to wash.',
    calls: 'And not the blue one! Unless it\'s meant to be blue!',
    wait: 'All four. If one of them says it can\'t be spared, say that I\'ve got the big spoon.',
    done: 'Cheese, bread, light, eel. That\'s a table. That\'s what it was for, all the time, and they used it to shout across.\n\nSit down. Not there, that\'s the draught. There. Sit next to me.',
    cheers: 'Everybody! Hats off, hands on the table, and nobody carves anything!',
    goals: [
      { t: 'talk', who: who('larder:meg'), label: 'Cheese: see Meg Stannard at the Cutting', says: 'For how many? Then it\'ll have to be the big one. It\'s been turned every day for four years, and it\'s waited for exactly this. It just didn\'t know for whom.\n\nIt\'ll come on the next cart. Tell her not to cut it before I get there.' },
      { t: 'talk', who: who('larder:amabel'), label: 'Bread: see Amabel Tench at Sour Mill', says: 'Two hundred loaves. By when? By WHEN?\n\nWell, go away, then. I\'ve got to get up. No, I am up. Then everybody else has got to get up.' },
      { t: 'talk', who: who('larder:clemence'), label: 'Candles: see Clemence Rowe at Tallow Green', says: 'She can have as many as she likes from the store. Not out of the room.\n\nNo. Wait. Take one out of the room. Put it down at the end, where nobody\'s sitting. You don\'t have to say what it is.' },
      { t: 'talk', who: who('larder:jonah'), label: 'Eels: see Jonah Withy at the Weir', says: 'They come out tomorrow, at noon, and not a minute before, and I don\'t care who\'s sitting there with a bib on.\n\nTell her head on. If she takes the heads off I\'ll know.' },
    ],
  }),
];
