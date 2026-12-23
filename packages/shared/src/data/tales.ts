import { itemChoices, type ItemInstance, type RewardSpec } from '../items/index.ts';
import type { AreaId } from '../vale/terrain.ts';
import type { PersonId } from '../vale/people.ts';
import type { ThingId } from '../vale/things.ts';
import type { EnemyId } from './enemies.ts';
import type { ClassId } from './types.ts';

/**
 * The quests of Briarvale. Each is done once in a character's life; `after` strings them together.
 * Texts are what the person says: `text` when they ask, `wait` while it is under way, `done` when it is.
 */
export type TaleGoal =
  | { t: 'kill'; enemies: readonly EnemyId[]; count: number; label: string; area: AreaId }
  /** Something the slain have on them. Goes straight into the quest, not into the bag. */
  | { t: 'collect'; from: readonly EnemyId[]; chance: number; count: number; label: string; area: AreaId }
  | { t: 'use'; thing: ThingId; count: number; label: string; area: AreaId }
  /** Go and see somebody. They finish the quest too. */
  | { t: 'talk'; label: string };
export interface TaleDef {
  id: `tale:${string}`;
  kind: 'tale';
  name: string;
  giver: PersonId;
  /** Whoever wants to hear about it. By class: one's own trainer. */
  ender: PersonId | Readonly<Record<ClassId, PersonId>>;
  minLevel: number;
  /** Meant for about this level. */
  level: number;
  after: readonly `tale:${string}`[];
  text: string;
  wait: string;
  done: string;
  goals: readonly TaleGoal[];
  rewards: { xp: number; coins: number; goods?: Readonly<Record<string, number>>; /** One of up to three such things, to choose from (see taleGifts). */ gear?: RewardSpec };
  /** Better not alone, or a level or two later. */
  hard?: boolean;
}

const list: TaleDef[] = [];
type Rest = Omit<TaleDef, 'id' | 'kind' | 'name' | 'giver' | 'ender' | 'level' | 'minLevel' | 'after' | 'rewards'> & { ender?: TaleDef['ender']; after?: string[]; minLevel?: number; pay?: Omit<TaleDef['rewards'], 'xp' | 'coins'>; weight?: number };
/** Experience and coin follow from the level, so that thirty quests stay in proportion. */
function tale(id: string, level: number, name: string, giver: PersonId, r: Rest): void {
  const w = r.weight ?? 1;
  list.push({
    id: `tale:${id}`, kind: 'tale', name, giver, ender: r.ender ?? giver, level, minLevel: r.minLevel ?? Math.max(1, level - 1), after: (r.after ?? []).map((a): `tale:${string}` => `tale:${a}`),
    text: r.text, wait: r.wait, done: r.done, goals: r.goals, ...(r.hard ? { hard: true } : {}),
    rewards: { xp: Math.round(((45 + 50 * level) * w) / 5) * 5, coins: Math.round((9 + 11 * level + 1.6 * level * level) * w), ...r.pay },
  });
}

// ── First steps ─────────────────────────────────────────────────────────────────
tale('welcome', 1, 'A New Name in the Ledger', 'alda', {
  weight: 0.5, ender: 'hobb',
  text: 'Put your name there, under the others. The ones with a line through them won\'t be needing theirs.\n\nLarkwell feeds whoever fights for it, which these days means Sergeant Hobb decides who eats. He\'s up by the fountain, looking for someone to send where he can\'t afford to send his own.',
  wait: 'Hobb\'s just north of the fountain. If he\'s asleep on his feet, wake him gently.',
  done: 'Alda\'s still writing names, then. Good. I\'d begun to think we\'d run out of ink before we ran out of trouble.',
  goals: [{ t: 'talk', label: 'Speak with Sergeant Hobb' }],
});
tale('lesson', 1, 'Ask Somebody Who Knows', 'hobb', {
  weight: 0.5, after: ['welcome'], ender: { warrior: 'ysolde', mage: 'quillon', ranger: 'tamsin' },
  text: 'The last three I sent out had courage. We found two of them.\n\nSo you\'ll see your trainer first. Dame Ysolde drills by the east road, Magister Quillon has the tower in the south-west corner, Tamsin shoots behind the inn. They charge for it, because the ones who paid tend to listen.',
  wait: 'Your trainer. I\'d rather bury you later than tomorrow.',
  done: 'So Hobb\'s still sending them to me first. You know two things and do both of them badly, which is more than most bring. Come back when you\'ve lived through something, there\'s more to teach you by then.',
  goals: [{ t: 'talk', label: 'Speak with your class trainer' }], pay: { goods: { potion: 2, bread: 4 } },
});
tale('farm', 1, 'Mud and Tusks', 'hobb', {
  weight: 0.5, after: ['welcome'], ender: 'odo',
  text: 'Goldmeadow\'s all that stands between this town and an empty winter, and something\'s been digging it up by night. Take the west gate, then the first track on the left until you find Odo Brannock. He sent word twice. The second time it was his boy who brought it, running.',
  wait: 'West gate, first track on the left. If you smell turned earth you\'re close.',
  done: 'Just the one of you? No, I\'m not complaining. Watch where you step, they\'ve opened half the field.',
  goals: [{ t: 'talk', label: 'Find Odo Brannock at Goldmeadow' }],
});
tale('boars', 1, 'Rooting Out Trouble', 'odo', {
  after: ['farm'],
  text: 'They were in the family plot first. My father, my brother, turned up like turnips, and only then did they start on the wheat.\n\nI\'ve never known a boar do that. Kill eight, and whatever sent them can find itself something else to dig with.',
  wait: 'I sleep with the shovel now. I can hear them through the wall.',
  done: 'Quiet. God, listen to that. Take this, it was my brother\'s, and I\'d sooner see it on somebody breathing.',
  goals: [{ t: 'kill', enemies: ['boar'], count: 8, label: 'Briar Boars slain', area: 'goldmeadow' }], pay: { gear: { slot: 'chest', ilvl: 2, rarity: 'common' } },
});
tale('seed', 1, 'Next Year\'s Bread', 'marta', {
  after: ['farm'],
  text: 'Odo ran when they came. I don\'t blame him for running, I blame him for dropping the seed.\n\nThat\'s next year lying out there in the furrows, six sacks of it. If the boars don\'t get it the rain will, and then it won\'t matter much who\'s holding the walls.',
  wait: 'Brown sacks, wherever he let go of them. Follow the trampled rows.',
  done: 'Six. Two of them wet through, but we\'ll dry them on the stove and say nothing to anybody. Eat something before you go.',
  goals: [{ t: 'use', thing: 'seed_sack', count: 6, label: 'Seed sacks recovered', area: 'goldmeadow' }], pay: { goods: { bread: 5 }, gear: { slot: 'hands', ilvl: 2, rarity: 'common' } },
});
tale('hens', 1, 'What the Fox Left', 'pip', {
  weight: 0.7,
  text: 'The Brannocks let me sleep in the hen house if I watched the hens. Then something came under the door and I watched it.\n\nFour got out alive. If I bring them back maybe I can stay. They\'re in the wheat, only I don\'t go in the wheat any more.',
  wait: 'They go sideways when you run at them. I would too.',
  done: 'That\'s all four. That one\'s lost an eye, but she\'ll still lay. I found this in the stream, under the bridge. There was a hand on it. You can have it, I washed it.',
  goals: [{ t: 'use', thing: 'lost_hen', count: 4, label: 'Hens caught', area: 'goldmeadow' }], pay: { gear: { slot: 'ring', ilvl: 2, rarity: 'common' } },
});

// ── The Southwood ───────────────────────────────────────────────────────────────
tale('trapper', 2, 'Too Quiet', 'hobb', {
  weight: 0.5, minLevel: 2, after: ['boars'], ender: 'jory',
  text: 'Jory Wick comes in from the Southwood every fourth day to sell me skins and tell me I\'m doing it wrong. It\'s been nine.\n\nEast gate, then the track south to his lodge. If you find him, he owes me for a bottle. If you don\'t, bring his knife back, his sister will want it.',
  wait: 'South off the east road. Look for his smoke. No smoke, then look for him.',
  done: 'Nine days, and Hobb sends one. No, I\'m alive. I\'ve got a fire and I\'ve got my back to a wall, and neither of us is going any further into those trees.',
  goals: [{ t: 'talk', label: 'Find Jory Wick at the Southwood' }],
});
tale('wolves', 2, 'Teeth in the Trees', 'jory', {
  after: ['trapper'],
  text: 'A wolf takes a sheep because it\'s hungry. These took my dog and left him where I\'d find him.\n\nThey hunt in twos and threes and they\'ve stopped minding the fire. Kill ten. Pull one and its friends will come with it, so choose which one you wake.',
  wait: 'Still eyes out there. I\'ve started giving them names.',
  done: 'Ten. I counted the howls going out. This hung over my father\'s door for luck, and you\'ve had more use for luck today than that door ever did.',
  goals: [{ t: 'kill', enemies: ['wolf'], count: 10, label: 'Southwood Wolves slain', area: 'southwood' }], pay: { gear: { slot: 'weapon', ilvl: 3, rarity: 'uncommon' } },
});
tale('snares', 2, 'What the Snares Caught', 'jory', {
  after: ['trapper'],
  text: 'Six of my snares have gone off with nothing in them. Clean, too, no fur, no blood. Something\'s been springing them with a stick to see how they work.\n\nSet them again for me. I\'ve lost two fingers to those jaws and I\'m saving the rest. Press the arm down until it clicks. If it doesn\'t click, let go.',
  wait: 'Until it clicks. You\'ll know the other sound when you hear it.',
  done: 'All six, and you can still count them on your own hands. Eat, there\'s trout. I haven\'t had the stomach.',
  goals: [{ t: 'use', thing: 'wolf_snare', count: 6, label: 'Snares reset', area: 'southwood' }], pay: { goods: { trout: 4 }, gear: { slot: 'back', ilvl: 3, rarity: 'uncommon' } },
});
tale('greymaw', 3, 'The One That Taught Them', 'jory', {
  weight: 1.5, hard: true, after: ['wolves', 'snares'],
  text: 'I saw him by the old oaks, where the wood runs out against the southern hills. As big as my table, grey round the mouth. He looked at the snare, he looked at me, and he put his paw down next to it, very carefully.\n\nHe leaps. Where the ground goes red, don\'t be. When he howls the rest of them come, so have somebody at your back.',
  wait: 'South-east, as deep as it goes. He\'ll have heard you by the first oak.',
  done: 'So he bled like the others. I\'d wondered. Wear this and walk slowly past the trees, let them get a good look.',
  goals: [{ t: 'kill', enemies: ['greymaw'], count: 1, label: 'Greymaw slain', area: 'southwood' }], pay: { gear: { slot: 'legs', ilvl: 4, rarity: 'uncommon' } },
});

// ── Stillmere ───────────────────────────────────────────────────────────────────
tale('lake', 3, 'No Fish on Friday', 'posy', {
  weight: 0.5, after: ['boars'], ender: 'hesk',
  text: 'There\'s turnip in the pot, there was turnip yesterday, and I\'ve forty people who\'ll still be here when the turnips aren\'t.\n\nOld Hesk brings the fish up from Stillmere. Two carts late now. Go out along the east road and see what\'s keeping him, only see it from a distance first.',
  wait: 'East gate, past the Southwood track, then left down to the water.',
  done: 'Posy wants her fish. I\'ve not had a line in the water since they took my nephew off the end of the dock. Boglings. In broad daylight, laughing.',
  goals: [{ t: 'talk', label: 'Find Old Hesk at Stillmere' }],
});
tale('boglings', 3, 'What the Lake Dragged In', 'hesk', {
  after: ['lake'],
  text: 'You\'d see one a summer once, drunk on frogs. Now they sit along the shore at dusk in rows, looking out at the water, waiting like people wait in church.\n\nPut ten of them back in it, face down. They jump, so don\'t stand where you stood.',
  wait: 'Eleven more this morning. I keep a tally on the boat. I\'m running out of boat.',
  done: 'There\'s the shore again. You can see where they\'ve been sitting, nothing grows there now. Take the fish, it was smoked before all this.',
  goals: [{ t: 'kill', enemies: ['bogling', 'bogling_caller'], count: 10, label: 'Boglings slain', area: 'stillmere' }], pay: { goods: { trout: 6 }, gear: { slot: 'waist', ilvl: 4, rarity: 'uncommon' } },
});
tale('nets', 3, 'Cut Loose', 'hesk', {
  after: ['lake'],
  text: 'Five nets out in the shallows, and I can\'t leave them. It isn\'t the nets. My nephew was hauling them in when he went under, and I\'d like to know he\'s not still in one.\n\nWade out and bring them up. It\'s not deep. That\'s what I told him.',
  wait: 'Look for the floats. If one\'s heavy, call me before you lift it.',
  done: 'Weed and mud and a boot. It\'s not his boot. Well. Thank you for looking. He\'d want somebody to have this.',
  goals: [{ t: 'use', thing: 'fishing_net', count: 5, label: 'Nets hauled in', area: 'stillmere' }], pay: { gear: { slot: 'neck', ilvl: 4, rarity: 'uncommon' } },
});
tale('mudwallow', 4, 'Drinker of the Lake', 'hesk', {
  weight: 1.5, hard: true, after: ['boglings', 'nets'],
  text: 'I\'ll tell you what they\'re waiting for. North shore, the size of a barn, half in the mud. Every night they walk something out to him, and it\'s still kicking.\n\nMy grandfather called him Old Mudwallow and swore he was only a story for children. When he fills his cheeks, get out from in front of him.',
  wait: 'North shore. You\'ll hear the breathing before you see the eyes.',
  done: 'Then he\'s dead, and so\'s the story. I went and looked at what was inside him. Don\'t ask me about it. Here, this came out with the rest, and it\'s too good to put back.',
  goals: [{ t: 'kill', enemies: ['mudwallow'], count: 1, label: 'Old Mudwallow slain', area: 'stillmere' }], pay: { gear: { slot: 'weapon', ilvl: 5, rarity: 'uncommon' } },
});

// ── Candlepit Quarry ────────────────────────────────────────────────────────────
tale('quarry', 3, 'Stone Unturned', 'borin', {
  weight: 0.5, after: ['boars'], ender: 'dunn',
  text: 'NO COPPER. NO TIN. I\'m beating the hinges off the doors to make spearheads, and when I\'m out of hinges we\'ll be throwing the doors.\n\nForty men went down the Candlepit for me a month ago. Find Foreman Dunn, out west past the farm track. Ask him where my metal is. ASK HIM WHERE MY MEN ARE.',
  wait: 'WEST GATE. STAY ON THE ROAD. If you\'re falling, you\'ve found it.',
  done: 'He\'ll have to shout louder than that. I had forty men down there. One morning there were candles burning in tunnels we hadn\'t dug, and by evening I had eleven.',
  goals: [{ t: 'talk', label: 'Find Foreman Dunn at the Candlepit' }],
});
tale('burrowkin', 4, 'Candles in the Dark', 'dunn', {
  after: ['quarry'],
  text: 'Burrowkin. They come up to your knee, and there\'s always one more than you counted. The candles are tallow. I didn\'t ask what kind until I\'d seen what was missing from the men they gave back.\n\nPut out twelve. The ones with kegs first, if you want to keep your face.',
  wait: 'Down the ramp. You\'ll smell it. It smells like cooking.',
  done: 'Twelve fewer lights down there. I\'ve been counting them from the edge every night, one for each of mine. Take this, its owner\'s one of the ones I stopped looking for.',
  goals: [{ t: 'kill', enemies: ['burrowkin', 'fusetosser'], count: 12, label: 'Burrowkin slain', area: 'candlepit' }], pay: { gear: { slot: 'feet', ilvl: 5, rarity: 'uncommon' } },
});
tale('powder', 4, 'A Short Fuse', 'dunn', {
  after: ['quarry'],
  text: 'They\'ve got our blasting powder. Six kegs of it stacked under the town road with a hundred candles burning round them, and every cart to Larkwell rolls over the top.\n\nI haven\'t slept since I worked that out. Take my flask and soak the lot. Then I\'ll have only the other things to lie awake over.',
  wait: 'Water on the powder. Slowly, and nowhere near a flame.',
  done: 'All six? And you\'re still the right number of pieces. I think I\'ll sit down. I think I\'ll just sit here a while.',
  goals: [{ t: 'use', thing: 'powder_keg', count: 6, label: 'Kegs soaked', area: 'candlepit' }], pay: { goods: { potion: 3 }, gear: { slot: 'wrists', ilvl: 5, rarity: 'uncommon' } },
});
tale('tallowick', 5, 'Lord of Candles', 'dunn', {
  weight: 1.6, hard: true, after: ['burrowkin', 'powder'],
  text: 'They crowned one. Tallowick. He wears the candles on his head, lit, the wax run down over his eyes so long ago that he\'s stopped needing them.\n\nHe throws kegs like a man feeding hens. Don\'t stand still, don\'t go alone, and if you hear one of my lads calling from behind him, it isn\'t one of my lads.',
  wait: 'At the back of the pit, on top of everything they\'ve taken. It\'s a tall heap.',
  done: 'I saw the light go out from up here. I\'ll have men down there in the morning, if I can find men. There\'s eleven names I can tell Borin and twenty-nine I have to go and tell their wives.',
  goals: [{ t: 'kill', enemies: ['tallowick'], count: 1, label: 'Tallowick slain', area: 'candlepit' }], pay: { gear: { slot: 'weapon', ilvl: 6, rarity: 'rare' } },
});

// ── The Webwood ─────────────────────────────────────────────────────────────────
tale('moonpetal', 4, 'Moonpetal', 'wren', {
  minLevel: 4,
  text: 'I\'ve nineteen on the floor of the chapel and bandage for six. I\'ve started boiling altar cloth.\n\nMoonpetal closes a wound overnight. It only grows along the edge of the Webwood, north past the quarry, where the light\'s bad enough. Bring me eight open ones, and look up while you\'re picking.',
  wait: 'White, with a blue heart. If it moves, it\'s not the flower.',
  done: 'Eight. That\'s two arms, a leg, and a boy who might see spring. Keep the first of it. You\'ll be on my floor soon enough if you go on like this.',
  goals: [{ t: 'use', thing: 'moonpetal', count: 8, label: 'Moonpetals gathered', area: 'webwood' }], pay: { goods: { potion: 4, bark: 1 } },
});
tale('warden', 4, 'The Warden Hasn\'t Written', 'alda', {
  weight: 0.5, minLevel: 4, after: ['boars'], ender: 'elsbeth',
  text: 'Warden Elsbeth writes on the first of every month. How many trees, how many deer, how little money. This month her bird came back with a blank page, one wing, and a thread round its foot I couldn\'t cut with my good scissors.\n\nShe camps where the quarry track meets the Webwood. Go and see how much of her is left to report.',
  wait: 'West, then north past the quarry, until the birds stop.',
  done: 'I wrote. I wrote four times. That\'s how many birds I had. Come here, keep low, and look at what they\'ve done to my wood.',
  goals: [{ t: 'talk', label: 'Find Warden Elsbeth at the Webwood' }],
});
tale('spinners', 5, 'Eight Legs Too Many', 'elsbeth', {
  after: ['warden'],
  text: 'Twenty years I\'ve kept this wood and I know every spider in it. I don\'t know these. They hang the deer up alive. They hung my forester up alive, and it was two days before I could reach him.\n\nThey spit web to slow you, then take their time. Break the spit and they have to come to you. Kill twelve.',
  wait: 'Don\'t run in a straight line. The straight lines are theirs.',
  done: 'I got as far as the first marker while you were busy. I found the others. I cut them down, all of them. Have this, it was on a peg in his hut.',
  goals: [{ t: 'kill', enemies: ['spinner'], count: 12, label: 'Webwood Spinners slain', area: 'webwood' }], pay: { gear: { slot: 'hands', ilvl: 6, rarity: 'uncommon' } },
});
tale('eggs', 5, 'Before They Hatch', 'elsbeth', {
  after: ['warden'],
  text: 'Seven clutches, that I could count from the ridge. Each the size of a barrel, each one moving. They lay them in whatever\'s still warm.\n\nTake a torch out of my fire. I planted some of those trees. Burn it.',
  wait: 'Pale, round, deep in among the pines. If one\'s split open already, leave quickly.',
  done: 'I saw seven smokes go up. I heard them, too. I hadn\'t thought they\'d make a sound. I\'ll plant something there in spring, if there\'s anyone here to water it.',
  goals: [{ t: 'use', thing: 'egg_sac', count: 7, label: 'Clutches burned', area: 'webwood' }], pay: { goods: { swift: 2, potion: 2 }, gear: { slot: 'shoulders', ilvl: 6, rarity: 'uncommon' } },
});
tale('silkmother', 6, 'Heart of the Webwood', 'elsbeth', {
  weight: 1.7, hard: true, after: ['spinners', 'eggs'],
  text: 'So many eggs need a mother. There\'s a hollow in the south-west, rock on three sides and silk on the fourth, and I crept near enough to hear her. She was humming. It was a tune my forester used to hum.\n\nShe sprays in front of her, she leaps, and when she\'s hurt her young come out of the walls. Don\'t go alone out of pride. I\'ve cut down enough proud people this month.',
  wait: 'She already knows where you are. She\'s been plucking the threads since you came up the track.',
  done: 'It\'s stopped. I\'d got so used to the humming I only noticed when it stopped. This was my mother\'s. She\'d have said it was wasted on me, stuck out here with trees.',
  goals: [{ t: 'kill', enemies: ['silkmother'], count: 1, label: 'The Silkmother slain', area: 'webwood' }], pay: { gear: { slot: 'trinket', ilvl: 8, rarity: 'rare' } },
});

// ── Northwatch and the Red Sash ─────────────────────────────────────────────────
tale('north', 5, 'Word to Northwatch', 'hobb', {
  weight: 0.6, after: ['wolves'], ender: 'vane',
  text: 'My corporal\'s holding the north road with two dozen men. It was three dozen in autumn. I\'m sending him the best I have, which is a letter and you.\n\nStraight up the north road until somebody puts a spear to your throat, then say my name.',
  wait: 'North gate, straight on. Don\'t stop for the wolves, and don\'t stop for anyone who\'s lying in the road.',
  done: 'Reinforcements! With a letter saying there are no reinforcements. Hobb always did hate waste. Come in, step over him, he\'ll be moved when the ground\'s soft enough.',
  goals: [{ t: 'talk', label: 'Report to Corporal Vane at Northwatch' }], pay: { goods: { stew: 3 } },
});
tale('sashes', 5, 'Red Sashes', 'vane', {
  after: ['north'],
  text: 'They were ours once. Deserters, then hungry, then the Redsash. Now they hold a tower with archers on it, dressing like us so the carts will stop. That\'s my shirt one of them\'s got on. I know because I was buried in it, they thought.\n\nTwelve of them. When an archer draws a line on the ground, step off the line.',
  wait: 'East of here, round the broken tower. If a patrol waves at you, it isn\'t mine.',
  done: 'No carts burning this morning. The lads noticed. Have a decent weapon, there\'s a man here who can\'t lift it any more.',
  goals: [{ t: 'kill', enemies: ['cutthroat', 'poacher'], count: 12, label: 'Redsash bandits slain', area: 'redsash' }], pay: { gear: { slot: 'weapon', ilvl: 7, rarity: 'uncommon' } },
});
tale('stolen', 5, 'Return to Sender', 'vane', {
  after: ['north'],
  text: 'Every cart that took the north road this autumn is sitting in their camp. Blankets, medicine, somebody\'s wedding chest. There are children in Larkwell sleeping two to a sack because of what\'s piled up over there.\n\nTake back seven crates. My men will carry them off behind you, the ones who can carry.',
  wait: 'By their fires. They sit on the good ones.',
  done: 'Blankets. Medicine. This one\'s got a dress in it, with a note pinned on. I\'ll take that one down to Larkwell myself. She\'ll want to know what happened to him.',
  goals: [{ t: 'use', thing: 'stolen_crate', count: 7, label: 'Crates recovered', area: 'redsash' }], pay: { goods: { potion: 3, might: 1 }, gear: { slot: 'ring', ilvl: 6, rarity: 'uncommon' } },
});
tale('orders', 6, 'Somebody Pays Them', 'vane', {
  after: ['sashes'], ender: 'hobb',
  text: 'A deserter doesn\'t buy new boots. Somebody\'s paying them, and anybody who pays gives orders along with the coin.\n\nGo through their pockets until you\'ve four pages that fit together. Then take them to Hobb and not to me. I\'d march up there with what I\'ve got left, and then there\'d be nobody on this road at all.',
  wait: 'Any of them could have a page. None of them can read it.',
  done: 'Give it here. "Hold the road until the King has risen. Let no priest pass north." There\'s been no king here in two hundred years. I walked past his castle as a boy, on a dare. I remember thinking the door was warm.',
  goals: [{ t: 'collect', from: ['cutthroat', 'poacher'], chance: 0.4, count: 4, label: 'Pages of the orders', area: 'redsash' }], pay: { gear: { slot: 'chest', ilvl: 7, rarity: 'uncommon' } },
});
tale('rusk', 7, 'The Captain\'s Price', 'hobb', {
  weight: 1.7, hard: true, after: ['orders', 'stolen'],
  text: 'I knew Rusk. We held the same wall the winter we ate the horses, and he gave me his share when I had the fever. He\'s at the foot of that tower now, taking money to let something wake up.\n\nHe\'ll come at you in a straight line, very fast. Be beside the line. After that, do what I should\'ve done the night he left, when I heard him going and lay there.',
  wait: 'I\'m not asking you to like it. I\'m asking you because I can\'t.',
  done: 'His sash. Leave it there on the table. No, leave it. This was his as well, he won it off me at dice and never let me win it back. I don\'t want it in the house.',
  goals: [{ t: 'kill', enemies: ['rusk'], count: 1, label: 'Captain Rusk slain', area: 'redsash' }], pay: { gear: { slot: 'weapon', ilvl: 8, rarity: 'rare' } },
});

// ── The dead ────────────────────────────────────────────────────────────────────
tale('barrows', 6, 'An Evening Service', 'vane', {
  weight: 0.6, after: ['sashes'], ender: 'cassian',
  text: 'Three wars are buried at the Barrowfield, out past the Redsash. There\'s a monk who says a prayer for them every night. My sentry likes it, says it carries.\n\nLast night he heard the prayer. Then he heard the answer, from a great many people. Go and get that monk out of there, or bring me whatever\'s wearing his robe.',
  wait: 'Follow the road east, past the bandits. Look for one small fire.',
  done: 'Leave? There are forty rows of them and I\'m the last one who knows the names. No. But I\'d be glad if you\'d stand with your back to the fire a while, and tell me what\'s behind me.',
  goals: [{ t: 'talk', label: 'Find Brother Cassian at the Barrowfield' }],
});
tale('bones', 6, 'Lie Down Again', 'cassian', {
  after: ['barrows'],
  text: 'They weren\'t wicked. Farmers, most of them, marched here with a spear they\'d held twice. Now somebody\'s dragged them up by what\'s left and put the spear back in their hands.\n\nLay fourteen of them down again. Be quick about it. If you can, be kind, they still flinch.',
  wait: 'When one lifts its blade over its head, step aside. They were never very fast.',
  done: 'Fourteen. I\'ve written them in again. Aldous, both the Tanner boys, a man we only ever had down as Cook. This was in a grave with nobody in it, you may as well be warm.',
  goals: [{ t: 'kill', enemies: ['skeleton', 'wight', 'barrow_guard'], count: 14, label: 'Restless dead laid down', area: 'barrowfield' }], pay: { gear: { slot: 'head', ilvl: 8, rarity: 'uncommon' } },
});
tale('words', 6, 'The Words', 'cassian', {
  after: ['barrows'],
  text: 'My voice is going. There are graves that haven\'t opened yet, and they can be kept shut, but somebody has to stand over them and say it so they\'ll believe it.\n\n"Rest. The harvest is in." It wasn\'t. It rotted in the fields, there was nobody left to cut it. Say it anyway. Seven graves.',
  wait: 'Rest. The harvest is in.',
  done: 'I heard you from here. One of them wept, did you hear that? Seven quiet. Take this off my hands, it was left on a stone for somebody, and he\'ll not be coming up to get it now.',
  goals: [{ t: 'use', thing: 'restless_grave', count: 7, label: 'Graves calmed', area: 'barrowfield' }], pay: { gear: { slot: 'ring', ilvl: 8, rarity: 'uncommon' } },
});
tale('crown', 7, 'A Crown in Pieces', 'cassian', {
  after: ['bones', 'words'],
  text: 'I know who\'s calling them. When the last lord of Thornkeep died they broke his crown and buried it with his captains, one piece each, nailed through the hand. They were that afraid he\'d change his mind.\n\nThe wights and the great guardians carry it. Bring me four pieces. Without them he\'s only a voice, and I\'ve grown almost used to the voice.',
  wait: 'It\'s cold, even through a glove. You\'ll know it. It\'ll know you.',
  done: 'All four. Listen. He\'s stopped. I\'ve had him in my ear since harvest and he\'s stopped. I don\'t think he\'s sleeping. I think he heard you come in.',
  goals: [{ t: 'collect', from: ['wight', 'barrow_guard'], chance: 0.45, count: 4, label: 'Pieces of the crown', area: 'barrowfield' }], pay: { goods: { bark: 2, might: 2, potion: 3 }, gear: { slot: 'legs', ilvl: 8, rarity: 'rare' } },
});
tale('king', 8, 'The Hollow King', 'cassian', {
  weight: 2.4, hard: true, minLevel: 6, after: ['crown'], ender: 'alda',
  text: 'Thornkeep\'s on the hill in the north and he\'s in his chair there, with a hole where they took his heart out to be sure. He can\'t leave without the crown. So he\'ll go on sending for it until there\'s nobody between him and Larkwell, and then he\'ll send what\'s left of Larkwell.\n\nTake friends. When the thorns ring the floor, the safe place is right beside him. When he begins to speak, don\'t let him finish. And when it\'s done don\'t tell me. Tell the Reeve, she keeps the book.',
  wait: 'He was a man once. Remember it on the way there, and forget it at the door.',
  done: 'The Hollow King. Let me find the page. Here. "Thornkeep, last lord of." My grandmother left that line open, and my mother, and I\'ve had the pen in my hand for forty years.\n\nThere. It looks smaller than I thought it would. I\'ll put your name under it, and I won\'t be putting a line through that one if I can help it.',
  goals: [{ t: 'kill', enemies: ['hollow_king'], count: 1, label: 'The Hollow King slain', area: 'thornkeep' }], pay: { gear: { slot: 'weapon', ilvl: 10, rarity: 'epic' } },
});
tale('road', 6, 'The Dawnhold Road', 'alda', {
  weight: 0.8, minLevel: 5, after: ['north'], ender: 'bram',
  text: 'You\'re going to outgrow us. I\'ve seen the look before, usually on the ones I had to cross out by winter.\n\nPast the east gate the road runs out of the vale to Dawnhold. Up there whole towns are built in a season and burned in a night, and the sky in the north hasn\'t been dark for a year. They need you more than we do, and it costs me something to say it. Bram drives the coach. Tell him Larkwell pays.',
  wait: 'East gate, then keep walking until the walls. There\'s no hurry. I mean that.',
  done: 'Larkwell pays, does it? That\'d be a first. Climb up whenever you\'re ready. I drive back as well, though I\'ve not had much call for it.',
  goals: [{ t: 'talk', label: 'Find Carter Bram on the Dawnhold Road' }], pay: { goods: { stew: 4, potion: 2 } },
});

export const TALES: Readonly<Record<string, TaleDef>> = Object.fromEntries(list.map((t) => [t.id, t]));
export const TALE_IDS = list.map((t) => t.id);

export const enderOf = (t: TaleDef, c: ClassId): PersonId => (typeof t.ender === 'string' ? t.ender : t.ender[c]);
export const goalCountOf = (g: TaleGoal): number => (g.t === 'talk' ? 1 : g.count);
/**
 * The gear a quest pays, for this class: up to three things to choose from, or none. Always the same, so they can be shown
 * before anybody says yes. The `uid` only says which it is; the real thing gets one of its own.
 */
export function taleGifts(t: TaleDef, c: ClassId): readonly ItemInstance[] {
  const key = `${t.id}:${c}`, g = t.rewards.gear;
  let gifts = known.get(key);
  if (!gifts) known.set(key, gifts = g ? itemChoices(g.slot, g.ilvl, g.rarity, c, t.id) : []);
  return gifts;
}
const known = new Map<string, readonly ItemInstance[]>();
/** The first of them. */
export const taleGear = (t: TaleDef, c: ClassId): ItemInstance | null => taleGifts(t, c)[0] ?? null;
