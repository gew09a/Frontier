import { rollItem, type GearSlot, type ItemInstance, type Rarity } from './items.ts';
import { hashString, mulberry32 } from '../rng.ts';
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
  rewards: { xp: number; coins: number; goods?: Readonly<Record<string, number>>; gear?: { slot: GearSlot; ilvl: number; rarity: Rarity } };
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
    rewards: { xp: Math.round(((70 + 62 * level) * w) / 5) * 5, coins: Math.round((9 + 11 * level + 1.6 * level * level) * w), ...r.pay },
  });
}

// ── First steps ─────────────────────────────────────────────────────────────────
tale('welcome', 1, 'A New Name in the Ledger', 'alda', {
  weight: 0.5, ender: 'hobb',
  text: 'There you are. Sign here, and here. Good: now you live in Larkwell, and Larkwell needs hands.\n\nSergeant Hobb keeps the watch, up by the fountain. He has a board full of trouble and nobody to send. Go and be somebody.',
  wait: 'Hobb is just north of the fountain. He looks tired. He always does.',
  done: 'Alda sent you? Then you can hold a weapon, or she thinks you can. Either will do for today.',
  goals: [{ t: 'talk', label: 'Speak with Sergeant Hobb' }],
});
tale('lesson', 1, 'Ask Somebody Who Knows', 'hobb', {
  weight: 0.5, after: ['welcome'], ender: { warrior: 'ysolde', mage: 'quillon', ranger: 'tamsin' },
  text: 'Before I send you out there: go and see your trainer. They will show you nothing for free and everything for a few coins, and it is the best money you will ever spend.\n\nDame Ysolde drills by the east road. Magister Quillon has the tower in the south-west corner. Tamsin shoots behind the inn.',
  wait: 'Your trainer. Not mine. Off you go.',
  done: 'Hobb sends me another one. Very well. You know two things, and you know them badly. Come back whenever you have grown a little; I have more to show you.',
  goals: [{ t: 'talk', label: 'Speak with your class trainer' }], pay: { goods: { potion: 2, bread: 4 } },
});
tale('farm', 1, 'Mud and Tusks', 'hobb', {
  weight: 0.5, after: ['welcome'], ender: 'odo',
  text: 'Goldmeadow is half an hour from having no harvest. Boars. Take the west gate, then the first track to the left, and find Odo Brannock before he does something with a pitchfork.',
  wait: 'West gate, first track left. Follow the shouting.',
  done: 'The watch! All one of you. Well. Mind the furrows.',
  goals: [{ t: 'talk', label: 'Find Odo Brannock at Goldmeadow' }],
});
tale('boars', 1, 'Rooting Out Trouble', 'odo', {
  after: ['farm'],
  text: 'They came out of the briars three nights ago and they have not stopped eating. My father chased them off with a broom. These ones chased me off with the broom.\n\nThin them out. Eight would let me sleep.',
  wait: 'I can still hear chewing.',
  done: 'Listen to that. Nothing! Here, you have earned this, and you may keep the broom.',
  goals: [{ t: 'kill', enemies: ['boar'], count: 8, label: 'Briar Boars slain', area: 'goldmeadow' }], pay: { gear: { slot: 'armor', ilvl: 2, rarity: 'common' } },
});
tale('seed', 1, 'Next Year\'s Bread', 'marta', {
  after: ['farm'],
  text: 'He told you about the boars. Did he tell you he dropped the seed and ran? No. He would not.\n\nThat is next year\'s wheat, lying about in sacks in the fields. Bring back six before they find out it is edible.',
  wait: 'Brown sacks. In the fields, wherever he let go of them.',
  done: 'Six, and only two of them chewed. You have saved a good many breakfasts.',
  goals: [{ t: 'use', thing: 'seed_sack', count: 6, label: 'Seed sacks recovered', area: 'goldmeadow' }], pay: { goods: { bread: 5 } },
});
tale('hens', 1, 'The Great Escape', 'pip', {
  weight: 0.7,
  text: 'Can you keep a secret? I was looking after the Brannocks\' hens. I looked very well. I just did not look at the gate.\n\nIf you catch four, I will say you are my best friend. I say that to nobody. Except Bruno. He is a dog.',
  wait: 'They go sideways when you run at them. Everybody knows that.',
  done: 'You did it! They are not even cross. I found this under the bridge and it is yours now.',
  goals: [{ t: 'use', thing: 'lost_hen', count: 4, label: 'Hens caught', area: 'goldmeadow' }], pay: { gear: { slot: 'trinket', ilvl: 1, rarity: 'common' } },
});

// ── The Southwood ───────────────────────────────────────────────────────────────
tale('trapper', 2, 'Too Quiet', 'hobb', {
  weight: 0.5, minLevel: 2, after: ['boars'], ender: 'jory',
  text: 'Jory Wick traps in the Southwood and comes in every fourth day to complain about it. It has been nine.\n\nEast gate, then the track south to his lodge. If he is only sulking, tell him I was not worried.',
  wait: 'South off the east road. He has a lodge and a fire and an opinion about everything.',
  done: 'Hobb was worried? Ha. No, I am not dead. I am just not going any further into those trees than this fire.',
  goals: [{ t: 'talk', label: 'Find Jory Wick at the Southwood' }],
});
tale('wolves', 2, 'Teeth in the Trees', 'jory', {
  after: ['trapper'],
  text: 'Wolves I know. Wolves take a sheep and are sorry about it. These come in twos and threes, and they come to the light.\n\nTake ten of them off my mind. Pull one and its friends will hear, so mind which one you pull.',
  wait: 'Still see eyes out there. Fewer eyes than yesterday, I will give you that.',
  done: 'Ten. I heard it from here. You fight loud, but you fight.',
  goals: [{ t: 'kill', enemies: ['wolf'], count: 10, label: 'Southwood Wolves slain', area: 'southwood' }], pay: { gear: { slot: 'weapon', ilvl: 3, rarity: 'uncommon' } },
});
tale('snares', 2, 'A Trapper\'s Pride', 'jory', {
  after: ['trapper'],
  text: 'Six of my snares have gone off, and not one of them with anything in it. Something out there has learned what they are.\n\nI would set them again myself, but I have decided to have a bad knee. You push the arm down until it clicks. If it does not click, run.',
  wait: 'Until it clicks.',
  done: 'All six, and all your fingers. You could make a living at this. Not a good one.',
  goals: [{ t: 'use', thing: 'wolf_snare', count: 6, label: 'Snares reset', area: 'southwood' }], pay: { goods: { trout: 4 } },
});
tale('greymaw', 3, 'The One That Taught Them', 'jory', {
  weight: 1.5, hard: true, after: ['wolves', 'snares'],
  text: 'I saw him. By the old oaks, where the wood runs out against the southern hills. Grey about the mouth and as big as my table, and he looked at the snare, and then he looked at me.\n\nHe leaps. When the ground goes red, do not be on it. And when he howls, he is not singing.',
  wait: 'South-east, as deep as it goes. Take a friend, or take your time.',
  done: 'So that is what he looked like from the front. The wood will be a wood again. Wear this, and let them wonder.',
  goals: [{ t: 'kill', enemies: ['greymaw'], count: 1, label: 'Greymaw slain', area: 'southwood' }], pay: { gear: { slot: 'armor', ilvl: 4, rarity: 'uncommon' } },
});

// ── Stillmere ───────────────────────────────────────────────────────────────────
tale('lake', 3, 'No Fish on Friday', 'posy', {
  weight: 0.5, after: ['boars'], ender: 'hesk',
  text: 'It is trout on Fridays. It has been trout on Fridays since my grandmother. This Friday it was turnip, and there was very nearly a riot.\n\nOld Hesk brings it from Stillmere, out along the east road. Go and ask him what is so much more important than my menu.',
  wait: 'East gate, past the Southwood track, then left down to the water.',
  done: 'Posy wants fish. I want fish! The boglings have the fish. They have the nets, they have my second-best boat, and yesterday one of them had my hat.',
  goals: [{ t: 'talk', label: 'Find Old Hesk at Stillmere' }],
});
tale('boglings', 3, 'What the Lake Dragged In', 'hesk', {
  after: ['lake'],
  text: 'Used to be you would see one a summer. Now they sit along the shore in rows, like they are waiting for something to start.\n\nKnock ten of them back into the water. They jump, so do not be where you were.',
  wait: 'I counted eleven more this morning. I ran out of fingers.',
  done: 'There is the shore! I had forgotten the colour of it.',
  goals: [{ t: 'kill', enemies: ['bogling', 'bogling_caller'], count: 10, label: 'Boglings slain', area: 'stillmere' }], pay: { goods: { trout: 6 } },
});
tale('nets', 3, 'Cut Loose', 'hesk', {
  after: ['lake'],
  text: 'My nets are out there in the shallows, and I would sooner lose a tooth. I have more teeth than nets. Slightly.\n\nFive of them. Wade in, haul them up. It is not deep, it only looks as if it hates you.',
  wait: 'In the shallows, all around. Look for the floats.',
  done: 'Look at that. Hardly a hole that was not there before. Tell Posy: Friday.',
  goals: [{ t: 'use', thing: 'fishing_net', count: 5, label: 'Nets hauled in', area: 'stillmere' }], pay: { gear: { slot: 'trinket', ilvl: 4, rarity: 'uncommon' } },
});
tale('mudwallow', 4, 'Drinker of the Lake', 'hesk', {
  weight: 1.5, hard: true, after: ['boglings', 'nets'],
  text: 'I will tell you what they are waiting for. He is on the north shore, and he is the size of a shed, and every one of them brings him something.\n\nMy grandfather called him Old Mudwallow and said he was a story. When he fills his cheeks, get out from in front of him.',
  wait: 'North shore. You will hear him breathing.',
  done: 'Then the story has an end, and you were in it. My grandfather would have bought you a drink. I will let you have a fish.',
  goals: [{ t: 'kill', enemies: ['mudwallow'], count: 1, label: 'Old Mudwallow slain', area: 'stillmere' }], pay: { gear: { slot: 'weapon', ilvl: 5, rarity: 'uncommon' } },
});

// ── Candlepit Quarry ────────────────────────────────────────────────────────────
tale('quarry', 3, 'Stone Unturned', 'borin', {
  weight: 0.5, after: ['boars'], ender: 'dunn',
  text: 'NO COPPER. NO TIN. Not a cartload in a month. Greta is making buckles out of spoons.\n\nFind Foreman Dunn, at the Candlepit, out west past the farm track. Ask him nicely what is keeping him. THEN ASK HIM MY WAY.',
  wait: 'WEST GATE. STAY ON THE ROAD. BIG HOLE.',
  done: 'Borin can shout all he likes. I had forty men down there. Then one morning there were candles lit in tunnels we had not dug yet.',
  goals: [{ t: 'talk', label: 'Find Foreman Dunn at the Candlepit' }],
});
tale('burrowkin', 4, 'Candles in the Dark', 'dunn', {
  after: ['quarry'],
  text: 'Burrowkin. Knee-high, and there is always one more than you counted. They worship the candles, or they eat them. We never found out which.\n\nPut out twelve of the little miners, any kind. The ones with the kegs first, if you like having eyebrows.',
  wait: 'Down the ramp. Follow the smell of tallow.',
  done: 'Twelve. You can hear the difference. It has gone from a mutter to a grumble.',
  goals: [{ t: 'kill', enemies: ['burrowkin', 'fusetosser'], count: 12, label: 'Burrowkin slain', area: 'candlepit' }], pay: { gear: { slot: 'armor', ilvl: 5, rarity: 'uncommon' } },
});
tale('powder', 4, 'A Short Fuse', 'dunn', {
  after: ['quarry'],
  text: 'That is our blasting powder they are throwing about. Six kegs of it, sitting next to a hundred candles, under a town road.\n\nI have thought about that every night. Take my flask and soak them. All six. Then I will think about something else.',
  wait: 'Water on powder. Not the other way round, not fast, and nowhere near a candle.',
  done: 'And nobody went up. Do you know, I believe I am going to sit down for a minute.',
  goals: [{ t: 'use', thing: 'powder_keg', count: 6, label: 'Kegs soaked', area: 'candlepit' }], pay: { goods: { potion: 3 } },
});
tale('tallowick', 5, 'Lord of Candles', 'dunn', {
  weight: 1.6, hard: true, after: ['burrowkin', 'powder'],
  text: 'They have a king. Of course they have. Tallowick, they call him, and he wears a crown of candles, lit, on his actual head.\n\nHe throws kegs the way you would throw corn to hens. Keep moving. Bring somebody you like, or somebody you do not.',
  wait: 'At the back of the pit, on top of everything they have stolen.',
  done: 'You blew him out. Forgive me, I have been saving that. I will have men down there by morning, and Borin will have his copper.',
  goals: [{ t: 'kill', enemies: ['tallowick'], count: 1, label: 'Tallowick slain', area: 'candlepit' }], pay: { gear: { slot: 'weapon', ilvl: 6, rarity: 'rare' } },
});

// ── The Webwood ─────────────────────────────────────────────────────────────────
tale('moonpetal', 4, 'Moonpetal', 'wren', {
  minLevel: 4,
  text: 'My shelves are nearly bare, and everybody I patch up goes straight back out and gets another hole. You, for instance.\n\nMoonpetal closes a wound overnight. It only grows at the edge of the Webwood, north past the quarry. Eight flowers. Pick the open ones, and look up while you do it.',
  wait: 'White, with a blue heart. If it is moving, it is not the flower.',
  done: 'Oh, these are lovely. This will be somebody\'s arm, and that one somebody\'s leg. Here, the first batch is yours.',
  goals: [{ t: 'use', thing: 'moonpetal', count: 8, label: 'Moonpetals gathered', area: 'webwood' }], pay: { goods: { potion: 4, bark: 1 } },
});
tale('warden', 4, 'The Warden Has Not Written', 'alda', {
  weight: 0.5, minLevel: 4, after: ['boars'], ender: 'elsbeth',
  text: 'Warden Elsbeth writes to me on the first of every month: how many trees, how many deer, how little money. This month I have a blank page with a thread stuck to it. A very strong thread.\n\nShe camps where the quarry track meets the Webwood. Please see whether she still has all her legs, and whether anything else has more than it should.',
  wait: 'West, then north past the quarry, until the trees go dark.',
  done: 'I wrote. The bird did not get past the third tree. You had better see this.',
  goals: [{ t: 'talk', label: 'Find Warden Elsbeth at the Webwood' }],
});
tale('spinners', 5, 'Eight Legs Too Many', 'elsbeth', {
  after: ['warden'],
  text: 'I have kept this wood for twenty years. I know a spider when I see one, and I have never seen these.\n\nThey spit a web first, to slow you, and then they take their time. Break the spit and they have to come to you. Twelve of them, and I can get back to my first marker.',
  wait: 'Do not run in a straight line. They like a straight line.',
  done: 'I walked to the first marker while you were gone. I sat on it. It was wonderful.',
  goals: [{ t: 'kill', enemies: ['spinner'], count: 12, label: 'Webwood Spinners slain', area: 'webwood' }], pay: { gear: { slot: 'armor', ilvl: 6, rarity: 'uncommon' } },
});
tale('eggs', 5, 'Before They Hatch', 'elsbeth', {
  after: ['warden'],
  text: 'There are eggs. I counted seven clutches from the ridge, and each one was the size of a barrel, and each one was twitching.\n\nTake a torch from the fire. I never thought I would say this about my own wood, but burn it.',
  wait: 'Pale, round, deep among the pines. You will not want to touch them. Good.',
  done: 'I saw the smoke. Seven of them. I will plant something there, in spring.',
  goals: [{ t: 'use', thing: 'egg_sac', count: 7, label: 'Clutches burned', area: 'webwood' }], pay: { goods: { swift: 2, potion: 2 } },
});
tale('silkmother', 6, 'Heart of the Webwood', 'elsbeth', {
  weight: 1.7, hard: true, after: ['spinners', 'eggs'],
  text: 'So many eggs need a mother. She has a hollow in the south-west, with rock on three sides and silk on the fourth. I went close enough to hear her. She was humming.\n\nShe sprays in front of her. She leaps. When she is hurt, her young come out of the walls. Do not go alone because you are proud.',
  wait: 'She knows where you are. So at least that is fair.',
  done: 'It is quiet in there. It has never been this quiet. Take this; it was my mother\'s, and she would have liked you.',
  goals: [{ t: 'kill', enemies: ['silkmother'], count: 1, label: 'The Silkmother slain', area: 'webwood' }], pay: { gear: { slot: 'trinket', ilvl: 8, rarity: 'rare' } },
});

// ── Northwatch and the Red Sash ─────────────────────────────────────────────────
tale('north', 5, 'Word to Northwatch', 'hobb', {
  weight: 0.6, after: ['wolves'], ender: 'vane',
  text: 'My corporal holds the north road with two dozen men and a tent that leaks. I am sending him the best I have, which is this letter and you.\n\nStraight up the north road until somebody points a spear at you.',
  wait: 'North gate. Straight on. Do not stop for the wolves.',
  done: 'Reinforcements! And a letter that says there will be no reinforcements. Hobb has always been funny. Come in, mind the tent.',
  goals: [{ t: 'talk', label: 'Report to Corporal Vane at Northwatch' }], pay: { goods: { stew: 3 } },
});
tale('sashes', 5, 'Red Sashes', 'vane', {
  after: ['north'],
  text: 'They were deserters once. Then they were hungry. Now they are the Redsash, and they have a tower, and archers, and they wave at my patrols.\n\nTwelve of them, and see how they wave then. The archers draw a line on the ground before the big shot. Step off the line.',
  wait: 'East of here, around the broken tower. You cannot miss them. They try not to miss you.',
  done: 'No waving this morning. The lads noticed. So did I.',
  goals: [{ t: 'kill', enemies: ['cutthroat', 'poacher'], count: 12, label: 'Redsash bandits slain', area: 'redsash' }], pay: { gear: { slot: 'weapon', ilvl: 7, rarity: 'uncommon' } },
});
tale('stolen', 5, 'Return to Sender', 'vane', {
  after: ['north'],
  text: 'Every cart for Larkwell that took the north road this autumn is sitting in their camp. Winter blankets. Medicine. Somebody\'s wedding.\n\nTake back seven crates. Do not worry about carrying them, my lads are right behind you. Some way behind you.',
  wait: 'Look by their fires. They sit on the good ones.',
  done: 'Blankets, blankets, medicine, and a very ugly vase. Some bride is going to be delighted. Or not.',
  goals: [{ t: 'use', thing: 'stolen_crate', count: 7, label: 'Crates recovered', area: 'redsash' }], pay: { goods: { potion: 3, might: 1 } },
});
tale('orders', 6, 'Somebody Pays Them', 'vane', {
  after: ['sashes'], ender: 'hobb',
  text: 'Here is what bothers me. Deserters do not buy new boots. Somebody is paying them, and people who get paid get instructions.\n\nShake them until something falls out. Four pages, if I counted the seals right. Then take it to Hobb, not to me. I would only do something brave.',
  wait: 'Any of them might have a page. None of them can read it.',
  done: 'Give it here. "Hold the road until the King has risen." Which king? We have not had a king in two hundred years.',
  goals: [{ t: 'collect', from: ['cutthroat', 'poacher'], chance: 0.4, count: 4, label: 'Pages of the orders', area: 'redsash' }], pay: { gear: { slot: 'armor', ilvl: 7, rarity: 'uncommon' } },
});
tale('rusk', 7, 'The Captain\'s Price', 'hobb', {
  weight: 1.7, hard: true, after: ['orders', 'stolen'],
  text: 'I knew Rusk. We stood on the same wall. He was better than me with a sabre and he never let me forget it.\n\nHe is at the foot of that tower, and he took money to let something wake up. He will come at you in a straight line, very fast. Be next to the line. And then do what I should have done when he left.',
  wait: 'I am not asking you to like it.',
  done: 'His sash. Yes. Leave it there, on the table. You had better have this, he only ever used it to show off.',
  goals: [{ t: 'kill', enemies: ['rusk'], count: 1, label: 'Captain Rusk slain', area: 'redsash' }], pay: { gear: { slot: 'weapon', ilvl: 8, rarity: 'rare' } },
});

// ── The dead ────────────────────────────────────────────────────────────────────
tale('barrows', 6, 'An Evening Service', 'vane', {
  weight: 0.6, after: ['sashes'], ender: 'cassian',
  text: 'There is a monk at the Barrowfield, out past the Redsash. Three wars are buried there, and he says a prayer for them every night.\n\nLast night my sentry heard the prayer. Then he heard the answer. Go and get that monk out, or whatever it is you do.',
  wait: 'Follow the road east, past the bandits. Look for one small fire.',
  done: 'Leave? I have forty rows of them, and somebody has to know their names. No. But I would be glad of company.',
  goals: [{ t: 'talk', label: 'Find Brother Cassian at the Barrowfield' }],
});
tale('bones', 6, 'Lie Down Again', 'cassian', {
  after: ['barrows'],
  text: 'They are not wicked. They were farmers, most of them, and somebody has called them up in the middle of the night and put a sword in what is left of their hands.\n\nPut fourteen of them back to bed. Be quick, and if you can manage it, be kind.',
  wait: 'If one of them raises its blade over its head, step aside. They were never very fast.',
  done: 'Fourteen. I have written them down again. Thank you. They would thank you too.',
  goals: [{ t: 'kill', enemies: ['skeleton', 'wight', 'barrow_guard'], count: 14, label: 'Restless dead laid down', area: 'barrowfield' }], pay: { gear: { slot: 'armor', ilvl: 8, rarity: 'uncommon' } },
});
tale('words', 6, 'The Words', 'cassian', {
  after: ['barrows'],
  text: 'I am one voice, and I am hoarse. The graves that have not opened yet can still be kept shut, but somebody has to stand there and say it.\n\n"Rest. The harvest is in." That is all. It is what they wanted to hear. Seven graves, and mean it.',
  wait: 'Rest. The harvest is in.',
  done: 'I heard you, from here. You do it better than I do. I think it is the armour.',
  goals: [{ t: 'use', thing: 'restless_grave', count: 7, label: 'Graves calmed', area: 'barrowfield' }], pay: { gear: { slot: 'trinket', ilvl: 7, rarity: 'uncommon' } },
});
tale('crown', 7, 'A Crown in Pieces', 'cassian', {
  after: ['bones', 'words'],
  text: 'I know now who is calling. When the last lord of Thornkeep died, they broke his crown and buried it with his captains, so that he would have nothing to wear if he ever changed his mind.\n\nThe wights and the great guardians carry the pieces. Four of them. While we have those, he is only a voice. I would like him to be only a voice.',
  wait: 'It is cold, even through a glove. You will know it.',
  done: 'All four. Do you hear that? No. He has stopped. He is not asleep, though. He is listening.',
  goals: [{ t: 'collect', from: ['wight', 'barrow_guard'], chance: 0.45, count: 4, label: 'Pieces of the crown', area: 'barrowfield' }], pay: { goods: { bark: 2, might: 2, potion: 3 } },
});
tale('king', 8, 'The Hollow King', 'cassian', {
  weight: 2.4, hard: true, minLevel: 6, after: ['crown'], ender: 'alda',
  text: 'Thornkeep is on the hill in the north, and he is on his throne in it. He cannot leave without his crown. So he will send for it, again and again, until there is nobody left between him and Larkwell.\n\nGo with friends. When thorns ring the floor, the safe place is right beside him. When he begins to speak, do not let him finish. And when it is done, do not tell me. Tell the Reeve. She keeps the ledger.',
  wait: 'He was a man once. Remember that. Then stop remembering it.',
  done: 'The Hollow King. Let me find the page. Here: "Thornkeep, last lord of." I have been waiting forty years to write something after that.\n\nThere. In my best hand. And under it, your name.',
  goals: [{ t: 'kill', enemies: ['hollow_king'], count: 1, label: 'The Hollow King slain', area: 'thornkeep' }], pay: { gear: { slot: 'weapon', ilvl: 10, rarity: 'epic' } },
});
tale('road', 6, 'The Dawnhold Road', 'alda', {
  weight: 0.8, minLevel: 5, after: ['north'], ender: 'bram',
  text: 'You are going to outgrow us. I have seen it often enough to know the look.\n\nBeyond the east gate the road runs out of the vale to Dawnhold. Up there towns rise and fall in a season, and something in the north is burning. They need people like you more than we do, and I do not enjoy saying so. Bram drives the coach. Tell him Larkwell pays.',
  wait: 'East gate, and keep walking until the walls. There is no hurry. I mean that.',
  done: 'Larkwell pays, does it? That will be a first. Hop on whenever you like. And if Dawnhold is not to your taste, I drive back as well.',
  goals: [{ t: 'talk', label: 'Find Carter Bram on the Dawnhold Road' }], pay: { goods: { stew: 4, potion: 2 } },
});

export const TALES: Readonly<Record<string, TaleDef>> = Object.fromEntries(list.map((t) => [t.id, t]));
export const TALE_IDS = list.map((t) => t.id);

export const enderOf = (t: TaleDef, c: ClassId): PersonId => (typeof t.ender === 'string' ? t.ender : t.ender[c]);
export const goalCountOf = (g: TaleGoal): number => (g.t === 'talk' ? 1 : g.count);
const BASES: Readonly<Record<GearSlot, Readonly<Record<ClassId, string>>>> = {
  weapon: { warrior: 'sword', mage: 'staff', ranger: 'bow' }, armor: { warrior: 'plate', mage: 'robe', ranger: 'leather' }, trinket: { warrior: 'charm', mage: 'ember', ranger: 'ember' },
};
/** The piece of gear a quest pays, for this class. Always the same, so it can be shown before anybody says yes. */
export function taleGear(t: TaleDef, c: ClassId): ItemInstance | null {
  const g = t.rewards.gear;
  return g ? rollItem(BASES[g.slot][c], g.ilvl, g.rarity, mulberry32(hashString(`${t.id}:${c}`)), `${t.id}:${c}`) : null;
}
