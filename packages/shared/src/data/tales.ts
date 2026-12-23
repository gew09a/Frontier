import { enderOf, type TaleDef } from '../realm/tale.ts';
import type { ClassId } from './types.ts';

/** The quests of Briarvale. What a quest is stands in realm/tale.ts; how other countries tell theirs, in docs/content.md. */
const list: TaleDef[] = [];
type Rest = Omit<TaleDef, 'id' | 'kind' | 'name' | 'region' | 'giver' | 'ender' | 'level' | 'minLevel' | 'after' | 'rewards'> & { ender?: TaleDef['ender']; after?: string[]; minLevel?: number; pay?: Omit<TaleDef['rewards'], 'xp' | 'coins'>; weight?: number };
/** Experience and coin follow from the level, so that thirty quests stay in proportion. */
function tale(id: string, level: number, name: string, giver: TaleDef['giver'], r: Rest): void {
  const w = r.weight ?? 1;
  list.push({
    id: `tale:${id}`, kind: 'tale', name, region: null, giver, ender: r.ender ?? giver, level, minLevel: r.minLevel ?? Math.max(1, level - 1), after: (r.after ?? []).map((a): `tale:${string}` => `tale:${a}`),
    text: r.text, wait: r.wait, done: r.done, goals: r.goals, ...(r.hard ? { hard: true } : {}),
    rewards: { xp: Math.round(((110 + 115 * level) * w) / 5) * 5, coins: Math.round((9 + 11 * level + 1.6 * level * level) * w), ...r.pay },
  });
}

// ── First steps ─────────────────────────────────────────────────────────────────
tale('welcome', 1, 'A New Name in the Ledger', 'alda', {
  weight: 0.25, ender: 'hobb',
  text: 'Put your name there, under the others. The ones with a line through them won\'t be needing theirs.\n\nNow go and see Sergeant Hobb, up by the fountain. He needs somebody he can send out, and you\'ve got both your boots.',
  wait: 'Hobb\'s just north of the fountain. If he\'s asleep on his feet, wake him gently.',
  done: 'So Alda\'s still writing names. Good. I\'d begun to think we\'d run out of ink before we ran out of trouble.',
  goals: [{ t: 'talk', label: 'Speak with Sergeant Hobb' }],
});
tale('lesson', 1, 'Ask Somebody Who Knows', 'hobb', {
  weight: 0.3, after: ['welcome'], ender: { warrior: 'ysolde', mage: 'quillon', ranger: 'tamsin' },
  text: 'The last three I sent out had courage. We found two of them.\n\nSo you\'ll see your trainer first. Dame Ysolde drills by the east road, Magister Quillon has the tower in the south-west corner, Tamsin shoots behind the inn.',
  wait: 'Your trainer. I\'d rather bury you later than tomorrow.',
  done: 'So Hobb\'s still sending them to me first. You know two things and do both of them badly, which is more than most bring.',
  goals: [{ t: 'talk', label: 'Speak with your class trainer' }], pay: { goods: { potion: 2, bread: 4 } },
});
tale('farm', 1, 'Mud and Tusks', 'hobb', {
  weight: 0.4, after: ['welcome'], ender: 'odo',
  text: 'Something\'s digging up Goldmeadow by night, and that wheat is our winter. Odo Brannock has sent word twice. The second time it was his boy who brought it, running.\n\nWest gate, then the first track on the left.',
  wait: 'West gate, first track on the left. If you smell turned earth you\'re close.',
  done: 'Just the one of you? No, I\'m not complaining. Watch where you step, they\'ve opened half the field.',
  goals: [{ t: 'talk', label: 'Find Odo Brannock at Goldmeadow' }],
});
tale('boars', 1, 'Rooting Out Trouble', 'odo', {
  after: ['farm'],
  text: 'They were in the family plot first. My father, my brother, turned up like turnips. Only then did they start on the wheat.\n\nThey come up out of Sowhollow, past the end of my track, and go home before it\'s light, like men coming off a shift. Kill six of them where they sleep.',
  wait: 'Down the track, past the last fence, until you hear snoring. I sleep with the shovel now. I can hear them come by through the wall.',
  done: 'Quiet. Listen to that. Take this, it was my brother\'s, and I\'d sooner see it on somebody breathing.',
  goals: [{ t: 'kill', enemies: ['boar'], count: 6, label: 'Briar Boars slain', area: 'sowhollow' }], pay: { gear: { slot: 'chest', ilvl: 2, rarity: 'common' } },
});
tale('seed', 1, 'Next Year\'s Bread', 'marta', {
  after: ['farm'],
  text: 'Odo ran when they came. I don\'t blame him for running, I blame him for dropping the seed.\n\nThat\'s next year lying out there in the furrows, six sacks of it. If the boars don\'t get it the rain will.',
  wait: 'Brown sacks, wherever he let go of them. Follow the trampled rows.',
  done: 'Six. Two of them wet through, but we\'ll dry them on the stove and say nothing to anybody. Eat something before you go.',
  goals: [{ t: 'use', thing: 'seed_sack', count: 6, label: 'Seed sacks recovered', area: 'goldmeadow' }], pay: { goods: { bread: 5 }, gear: { slot: 'hands', ilvl: 2, rarity: 'common' } },
});
tale('hens', 1, 'What the Fox Left', 'pip', {
  weight: 0.7,
  text: 'I was meant to watch the hens. Then something came under the door and I watched it.\n\nFour got out alive. They\'re in the wheat, only I don\'t go in the wheat any more. If I bring them back maybe I can stay.',
  wait: 'They go sideways when you run at them. I would too.',
  done: 'That\'s all four. That one\'s lost an eye, but she\'ll still lay. I found this in the stream. There was a hand on it. You can have it, I washed it.',
  goals: [{ t: 'use', thing: 'lost_hen', count: 4, label: 'Hens caught', area: 'goldmeadow' }], pay: { gear: { slot: 'ring', ilvl: 2, rarity: 'common' } },
});
tale('sacks', 2, 'Sixteen Sacks', 'marta', {
  minLevel: 1, after: ['seed'],
  text: 'Shut the door. Is he outside?\n\nWhen the grey men came to weigh the harvest I told them twenty-four sacks. It was forty. The other sixteen are in Sowhollow, under the brambles, and Odo thinks it was the damp. He can\'t lie, it comes out of his ears.\n\nFeel whether they\'ve kept dry. Five\'ll do.',
  wait: 'Put your hand right in. If something in there breathes, that\'s not one of mine.',
  done: 'Dry. All five. I can let my breath out, then.\n\nThey hanged a man at Barrow Cross for nine. Sixteen sacks is forty people until June. I count them when I can\'t sleep. Not the sacks.',
  goals: [{ t: 'use', thing: 'buried_sack', count: 5, label: 'Sacks found dry', area: 'sowhollow' }], pay: { gear: { slot: 'waist', ilvl: 3, rarity: 'uncommon' } },
});

// ── Round the edges ─────────────────────────────────────────────────────────────
tale('bounds', 2, 'Once Round', 'alda', {
  weight: 1.4, minLevel: 3, after: ['trapper'],
  text: 'Everybody in this book has walked the bounds. Once round, on their own feet, so that they know what it is we keep talking about.\n\nCobb\'s Orchard, Sowhollow, Fell\'s Hives, the Smoulder, and the old ferry landing on the far side of the lake. I went round in the spring that I was nine.',
  wait: 'Five places. Don\'t run it. My mother ran it, and she never could say afterwards where anything was.',
  done: 'Then you\'ve seen it. That\'s all of it that\'s ours. It was twice as much on my grandmother\'s map.\n\nAnd you saw the smoke, on the hill over the lake. That isn\'t ours. It\'s been there for four years. They\'ve never once come to the gate. They send a man with a table.',
  goals: [
    { t: 'explore', area: 'orchard', r: 24, label: 'Cobb\'s Orchard' }, { t: 'explore', area: 'sowhollow', r: 26, label: 'Sowhollow' }, { t: 'explore', area: 'hives', r: 20, label: 'Fell\'s Hives' },
    { t: 'explore', area: 'smoulder', r: 20, label: 'The Smoulder' }, { t: 'explore', area: 'farshore', r: 34, label: 'The Far Shore' },
  ], pay: { gear: { slot: 'feet', ilvl: 3, rarity: 'uncommon' } },
});
tale('bees', 2, 'No Bees for Harold', 'dilys', {
  minLevel: 1,
  text: 'Not there, dear, that\'s Edwin. Have a drop of the Walter, he\'s the strong one.\n\nFive husbands, five trees, and nothing\'s setting. There\'s no bees. Ambrose Fell\'s got bees, right over on the west side, past the farms and up. Say that it\'s for Harold. He did like Harold.',
  wait: 'They come in a basket with a cloth on. Walk, don\'t trot. They know a trot when they feel one.',
  done: 'Listen to that! Harold, you\'ve got visitors.\n\nHe went up the hill to ask those grey people for his cart back. They were ever so civil. They gave him a receipt for it. He\'d still got it in his hand when they brought him home.',
  goals: [{ t: 'talk', who: 'ambrose', label: 'Ask Ambrose Fell for a swarm', says: 'For Dilys? For Harold? Yes. Shh, no, not you. Take that basket. She\'s in the middle, the queen, and the rest of them go where she goes. If it starts to sound like a kettle, stand still, and tell them something nice.' }, { t: 'talk', label: 'Carry the basket home' }], pay: { goods: { stew: 2 }, gear: { slot: 'back', ilvl: 3, rarity: 'common' } },
});
tale('pelts', 2, 'Measured Twice', 'greta', {
  minLevel: 2, after: ['boars'],
  text: 'Stand straight. You\'ve lost weight. Everybody\'s lost weight, I\'ve stopped mentioning it.\n\nI need wolf. Six hides, out of the Southwood, and mind the neck when you cut. That\'s the only piece that turns a blade, on a wolf or on anybody.',
  wait: 'Six necks. With wolf on them.',
  done: 'Good. That one\'s worn a collar, poor thing.\n\nI\'m making them small. That\'s what you were going to ask. The big ones have all got something by now.',
  goals: [{ t: 'collect', from: ['wolf'], chance: 0.6, count: 6, label: 'Wolf hides', area: 'southwood' }], pay: { gear: { slot: 'head', ilvl: 3, rarity: 'common' } },
});
tale('wax', 3, 'They Have Been at the Wax', 'ambrose', {
  minLevel: 2, after: ['bees'],
  text: 'Lower, please. They\'ve had a bad night.\n\nSomebody scraped out the wax and left the honey in a heap on the step, like washing. There were small feet all round it, and a candle end. Well, one knows who makes candles. They\'re out on top of the quarry, round the edge. Six lumps, that\'s what I\'m short.',
  wait: 'It\'s yellow, and it smells of June. Theirs smells of something else. You\'ll know which is which.',
  done: 'Look. They\'re coming out to see.\n\nYou can put your hand there, they won\'t mind it now. My wife used to do the telling. Then there was a morning when I had to come out and tell them about her. Forty thousand of them. There wasn\'t a sound.',
  goals: [{ t: 'collect', from: ['burrowkin'], chance: 0.55, count: 6, label: 'Lumps of beeswax', area: 'candlepit' }], pay: { goods: { potion: 2, swift: 1 } },
});
tale('assessor', 3, 'A Man With a Table', 'hobb', {
  minLevel: 2, after: ['boars'],
  text: 'There\'s a man sits up by the north road with a table. It\'s got a cloth on it. No guard, no wall. I could walk up there and put him in a sack.\n\nThe last town that did got another one the week after, and four hundred men behind him to hold his ink. So be civil. Ask him what Larkwell owes.',
  wait: 'Civil. Take your hat off, if you\'ve got one. And count how many pens he has.',
  done: 'Deferred. He said "deferred".\n\nI\'ve stood on that wall for four years waiting for them to come over it. And they\'ve been here the whole time. They\'ve got a table.',
  goals: [{ t: 'talk', who: 'pym', label: 'Ask the man at the table what Larkwell owes', says: 'Larkwell. Larkwell. Here we are. Two hundred and fourteen, of whom able, ninety-six. One tenth of grain, rendered. One tenth of hands, deferred, you have been so very short of hands. It falls due in the spring. Do tell your sergeant there\'s no need to come himself. He\'s down as one of the ninety-six.' }, { t: 'talk', label: 'Tell Hobb what he said' }], pay: { gear: { slot: 'wrists', ilvl: 4, rarity: 'uncommon' } },
});
tale('crossed_out', 3, 'Three Bowls', 'bet', {
  weight: 0.7, minLevel: 3, ender: 'alda',
  text: 'That\'s far enough. Nobody lives here.\n\nAll right. You saw three bowls. I\'ve two sons, and the grey ones come with a list and take anybody over fifteen. Ned\'s sixteen in May.\n\nThere\'s a woman in Larkwell with a book, who writes down who\'s dead. Get her to write him in. Edmund Ashlock.',
  wait: 'She\'ll not like it. Ask her anyway. If she says no, ask her how old hers were.',
  done: 'Say that again, and shut the door first.\n\nForty years, and there isn\'t a thing in this book that isn\'t so. Edmund. Ashlock.\n\nThere. "Of a fever." You couldn\'t tell it from the others, could you? I hadn\'t thought it would be so easy. I don\'t care for how easy it was.',
  goals: [{ t: 'talk', label: 'Ask the Reeve to tell a lie' }],
});
tale('roll', 4, 'A Line in Their Book', 'alda', {
  weight: 1.2, minLevel: 3, after: ['crossed_out'],
  text: 'He\'s dead in my book. He\'s still alive in theirs.\n\nThey keep a roll up at the Tithe Post, in the big tent, west of the north road. One line through Edmund Ashlock, and "fever", and blow on it. There\'ll be people in the way who aren\'t clerks.',
  wait: 'Don\'t bring the book away with you. If the book goes, they\'ll come and count again.',
  done: 'And you blew on it? Good.\n\nWas I in there? No, don\'t tell me what it said. Only whether it was a high number or a low one.\n\nI\'ll send Bet Ashlock a loaf. No note. You\'d be surprised how much one can say with a loaf.',
  goals: [{ t: 'use', thing: 'tithe_roll', count: 1, label: 'One line put through it', area: 'tithepost' }, { t: 'kill', enemies: ['levyman', 'levy_bow'], count: 6, label: 'Levymen out of the way', area: 'tithepost' }], pay: { gear: { slot: 'chest', ilvl: 5, rarity: 'uncommon' } },
});

// ── The Southwood ───────────────────────────────────────────────────────────────
tale('trapper', 2, 'Too Quiet', 'hobb', {
  weight: 0.5, minLevel: 2, after: ['boars'], ender: 'jory',
  text: 'Jory Wick comes in from the Southwood every fourth day to sell me skins and tell me I\'m doing it wrong. It\'s been nine.\n\nEast gate, then the track south to his lodge. If you don\'t find him, bring his knife back. His sister will want it.',
  wait: 'South off the east road. Look for his smoke. No smoke, then look for him.',
  done: 'Nine days, and Hobb sends one. No, I\'m alive. I\'ve got a fire and I\'ve got my back to a wall, and neither of us is going any further into those trees.',
  goals: [{ t: 'talk', label: 'Find Jory Wick at the Southwood' }],
});
tale('wolves', 2, 'Carts Stop Here', 'hobb', {
  after: ['boars'], minLevel: 2,
  text: 'Carts stop on the north road because of all the burnt carts. The wolves had that worked out before we did.\n\nKill eight. Pull one and its friends will come with it, so choose which one you wake.',
  wait: 'North gate, and on until the first burnt cart. Don\'t stop to look at it. That\'s what it\'s there for, as far as they\'re concerned.',
  done: 'Eight. Then I\'ll send the salt up tonight, and see if it gets there. This was going with it. You\'ll have more use for it than the salt has.',
  goals: [{ t: 'kill', enemies: ['road_wolf'], count: 8, label: 'Road Wolves slain', area: 'crossways' }], pay: { gear: { slot: 'weapon', ilvl: 3, rarity: 'uncommon' } },
});
tale('snares', 2, 'What the Snares Caught', 'jory', {
  after: ['trapper'],
  text: 'Six of my snares have gone off with nothing in them. No fur, no blood. Something\'s been springing them with a stick, to see how they work.\n\nSet them again for me. Press the arm down until it clicks. If it doesn\'t click, let go.',
  wait: 'Until it clicks. You\'ll know the other sound when you hear it.',
  done: 'All six, and you can still count them on your own hands. Eat, there\'s trout. I haven\'t had the stomach.',
  goals: [{ t: 'use', thing: 'wolf_snare', count: 6, label: 'Snares reset', area: 'southwood' }], pay: { goods: { trout: 4 }, gear: { slot: 'back', ilvl: 3, rarity: 'uncommon' } },
});
tale('greymaw', 3, 'The One That Taught Them', 'jory', {
  weight: 1.5, hard: true, after: ['snares'], minLevel: 3,
  text: 'I saw him by the old oaks. As big as my table, grey round the mouth. He looked at the snare, he looked at me, and he put his paw down next to it, very carefully.\n\nHe leaps. Where the ground goes red, don\'t be. When he howls the rest of them come, so have somebody at your back.',
  wait: 'South-east, as deep as it goes. He\'ll have heard you by the first oak.',
  done: 'So he bled like the others. I\'d wondered. Wear this and walk slowly past the trees, let them get a good look.',
  goals: [{ t: 'kill', enemies: ['greymaw'], count: 1, label: 'Greymaw slain', area: 'southwood' }], pay: { gear: { slot: 'legs', ilvl: 4, rarity: 'uncommon' } },
});

// ── Stillmere ───────────────────────────────────────────────────────────────────
tale('lake', 3, 'No Fish on Friday', 'posy', {
  weight: 0.5, after: ['trapper'], ender: 'hesk',
  text: 'There\'s turnip in the pot, there was turnip yesterday, and I\'ve forty people who\'ll still be here when the turnips aren\'t.\n\nOld Hesk brings the fish up from Stillmere, and he\'s two carts late. Go out along the east road and see what\'s keeping him. From a distance first.',
  wait: 'East gate, past the Southwood track, then left down to the water.',
  done: 'Posy wants her fish. I\'ve not had a line in the water since they took my nephew off the end of the dock. Boglings. In broad daylight, laughing.',
  goals: [{ t: 'talk', label: 'Find Old Hesk at Stillmere' }],
});
tale('boglings', 3, 'What the Lake Dragged In', 'hesk', {
  after: ['lake'],
  text: 'You\'d see one a summer once, drunk on frogs. Now they sit along the far shore in rows, looking across at me, the way people wait in church.\n\nWalk round there, south about, and put eight of them back in it. They jump, so don\'t stand where you stood.',
  wait: 'Eleven more this morning. I keep a tally on the boat. I\'m running out of boat.',
  done: 'There\'s the shore again. You can see where they\'ve been sitting, nothing grows there now. Take the fish, it was smoked before all this.',
  goals: [{ t: 'kill', enemies: ['bogling', 'bogling_caller'], count: 8, label: 'Boglings slain', area: 'farshore' }], pay: { goods: { trout: 6 }, gear: { slot: 'waist', ilvl: 4, rarity: 'uncommon' } },
});
tale('nets', 3, 'Cut Loose', 'hesk', {
  after: ['lake'],
  text: 'Five nets, gone over to the far side with the current. It isn\'t the nets. My nephew was hauling them in when he went under, and I\'d like to know he\'s not still in one.\n\nWade out, and bring them up. It\'s not deep. That\'s what I told him.',
  wait: 'Look for the floats. If one\'s heavy, call me before you lift it.',
  done: 'Weed and mud and a boot. It\'s not his boot. Well. Thank you for looking. He\'d want somebody to have this.',
  goals: [{ t: 'use', thing: 'fishing_net', count: 5, label: 'Nets hauled in', area: 'farshore' }], pay: { gear: { slot: 'neck', ilvl: 4, rarity: 'uncommon' } },
});
tale('across', 3, 'It Washed Up', 'hesk', {
  weight: 0.7, after: ['lake'], ender: 'moll',
  text: 'There\'s a woman on the far side. She had the ferry. It went down under her three weeks since, and she got out on the wrong bank.\n\nGive her this. It\'s smoked eel, and dry socks. Don\'t say it\'s from me. Say it washed up.',
  wait: 'South about, past the reeds, and keep the water on your left. If she asks how I look, say well. Say busy.',
  done: 'Washed up, did it? With the socks rolled in a pair?\n\nThirty years I\'ve been married to that man, and for twenty-six of them I\'ve had the ferry, so as to be on the other side of something.\n\nHe\'s got thin. Tell him the eel was dry.',
  goals: [{ t: 'talk', label: 'Find somebody on the Far Shore' }],
});
tale('lamps', 4, 'For the Boats', 'moll', {
  minLevel: 3, after: ['across'], ender: 'hesk',
  text: 'There were seven lamps round this water, so you knew where the edge was. The boglings won\'t have a light. It shows them what they look like.\n\nLight me five of them. It\'s for the boats. I know there aren\'t any boats. But he can see that I\'m here, and nobody\'s had to say anything.',
  wait: 'It\'s for the boats.',
  done: 'I saw. One, and then the next one, all the way round.\n\nShe\'s put hers out, look, and lit it again. That\'s "goodnight". We never settled on that. She just started doing it, one winter, and I worked it out.',
  goals: [{ t: 'use', thing: 'shore_lamp', count: 5, label: 'Lamps lit round the water', area: 'stillmere' }], pay: { goods: { trout: 5, bark: 1 } },
});
tale('well', 3, 'Lake in the Well', 'odo', {
  minLevel: 3, after: ['boars', 'lake'],
  text: 'Taste that. No, spit it out, I should have said.\n\nThat\'s Stillmere, in my well, and me uphill of it. On Tuesday there was a frog in the butter. Hesk says there\'s a sort of them that can talk water into going where it isn\'t wanted. Five fewer of those would be a start.',
  wait: 'Right over at the lake. The ones with the sticks. If your boots fill up from the inside, you\'re close.',
  done: 'It\'s coming up clear. You can hear the bucket land.\n\nThey let me down that on a rope when I was eight, to fetch the cat. I never did get her. She came out by herself a week later, by some way of her own.',
  goals: [{ t: 'kill', enemies: ['bogling_caller'], count: 5, label: 'Tidecallers silenced', area: 'stillmere' }], pay: { goods: { bread: 6, potion: 2 } },
});
tale('mudwallow', 4, 'Drinker of the Lake', 'hesk', {
  weight: 1.5, hard: true, after: ['boglings', 'nets'],
  text: 'I\'ll tell you what they\'re waiting for. North shore, the size of a barn, half in the mud. Every night they walk something out to him, and it\'s still kicking.\n\nWhen he fills his cheeks, get out from in front of him.',
  wait: 'North shore. You\'ll hear the breathing before you see the eyes.',
  done: 'Then he\'s dead, and so\'s the story my grandfather told. I went and looked at what was inside him. Don\'t ask me about it. Here, this came out with the rest, and it\'s too good to put back.',
  goals: [{ t: 'kill', enemies: ['mudwallow'], count: 1, label: 'Old Mudwallow slain', area: 'stillmere' }], pay: { gear: { slot: 'weapon', ilvl: 5, rarity: 'uncommon' } },
});

// ── Candlepit Quarry ────────────────────────────────────────────────────────────
tale('quarry', 3, 'Stone Unturned', 'borin', {
  weight: 0.5, minLevel: 3, after: ['assessor'], ender: 'dunn',
  text: 'NO COPPER. NO TIN. I\'m beating the hinges off the doors to make spearheads, and when I\'m out of hinges we\'ll be throwing the doors.\n\nForty men went down the Candlepit for me a month ago. Find Foreman Dunn, out west past the farm track. ASK HIM WHERE MY MEN ARE.',
  wait: 'WEST GATE. STAY ON THE ROAD. If you\'re falling, you\'ve found it.',
  done: 'He\'ll have to shout louder than that. I had forty men down there. One morning there were candles burning in tunnels we hadn\'t dug, and by evening I had eleven.',
  goals: [{ t: 'talk', label: 'Find Foreman Dunn at the Candlepit' }],
});
tale('burrowkin', 4, 'Candles in the Dark', 'dunn', {
  after: ['quarry'],
  text: 'Burrowkin. They come up to your knee, and there\'s always one more than you counted. The candles are tallow. I didn\'t ask what kind until I\'d seen what was missing from the men they gave back.\n\nPut out ten.',
  wait: 'Down the ramp. You\'ll smell it. It smells like cooking.',
  done: 'Ten fewer lights down there. I count them from the edge every night, one for each of mine. Take this, its owner\'s one of the ones I stopped looking for.',
  goals: [{ t: 'kill', enemies: ['burrowkin', 'fusetosser'], count: 10, label: 'Burrowkin slain', area: 'candlepit' }], pay: { gear: { slot: 'feet', ilvl: 5, rarity: 'uncommon' } },
});
tale('powder', 4, 'A Short Fuse', 'dunn', {
  after: ['quarry'],
  text: 'They\'ve got our blasting powder. Six kegs of it stacked under the town road with a hundred candles burning round them, and every cart to Larkwell rolls over the top.\n\nTake my flask and soak the lot. Then I\'ll have only the other things to lie awake over.',
  wait: 'Water on the powder. Slowly, and nowhere near a flame.',
  done: 'All six? And you\'re still the right number of pieces. I think I\'ll just sit here a while.',
  goals: [{ t: 'use', thing: 'powder_keg', count: 6, label: 'Kegs soaked', area: 'candlepit' }], pay: { goods: { potion: 3 }, gear: { slot: 'wrists', ilvl: 5, rarity: 'uncommon' } },
});
tale('wicks', 4, 'What They Burn', 'dunn', {
  minLevel: 4, after: ['quarry'],
  text: 'I took one of their candles to bits. The wick\'s silk. Spider silk. There\'s only one place for that, up in the Webwood, and it\'s a long way on short legs.\n\nFive good hanks off those spiders, and I could tell you whether it\'s been cut or whether it\'s been given.',
  wait: 'North up the track until the birds stop. Don\'t pull it off them. Unwind it. I want the ends.',
  done: 'That\'s not been cut. That\'s been tied off. That one\'s got a bow in it.\n\nSo they know each other, my lot and Elsbeth\'s lot. Like a butcher and a baker. I\'d thought it was bad luck, that\'s all. I didn\'t know it had been arranged.',
  goals: [{ t: 'collect', from: ['spinner'], chance: 0.55, count: 5, label: 'Hanks of silk', area: 'webwood' }], pay: { gear: { slot: 'neck', ilvl: 5, rarity: 'uncommon' } },
});
tale('tallowick', 5, 'Lord of Candles', 'dunn', {
  weight: 1.6, hard: true, after: ['burrowkin', 'powder'],
  text: 'They crowned one. Tallowick. He wears the candles on his head, lit, the wax run down over his eyes so long ago that he\'s stopped needing them.\n\nHe throws kegs like a man feeding hens, so don\'t stand still. And if you hear one of my lads calling from behind him, it isn\'t one of my lads.',
  wait: 'At the back of the pit, on top of everything they\'ve taken. It\'s a tall heap.',
  done: 'I saw the light go out from up here. There\'s eleven names I can tell Borin, and twenty-nine I have to go and tell their wives.',
  goals: [{ t: 'kill', enemies: ['tallowick'], count: 1, label: 'Tallowick slain', area: 'candlepit' }], pay: { gear: { slot: 'weapon', ilvl: 6, rarity: 'rare' } },
});

// ── The Webwood ─────────────────────────────────────────────────────────────────
tale('moonpetal', 4, 'Moonpetal', 'wren', {
  minLevel: 4, after: ['quarry'],
  text: 'I\'ve nineteen on the floor of the chapel and bandage for six. I\'ve started boiling altar cloth.\n\nMoonpetal closes a wound overnight. It grows along the edge of the Webwood, north past the quarry. Bring me eight open ones, and look up while you\'re picking.',
  wait: 'White, with a blue heart. If it moves, it\'s not the flower.',
  done: 'Eight. That\'s two arms, a leg, and a boy who might see spring. Keep the first of it. You\'ll be on my floor soon enough if you go on like this.',
  goals: [{ t: 'use', thing: 'moonpetal', count: 8, label: 'Moonpetals gathered', area: 'webwood' }], pay: { goods: { potion: 4, bark: 1 } },
});
tale('warden', 4, 'The Warden Hasn\'t Written', 'alda', {
  weight: 0.5, minLevel: 4, after: ['quarry'], ender: 'elsbeth',
  text: 'Warden Elsbeth writes on the first of every month. How many trees, how many deer, how little money. This month her bird came back with a blank page, and a thread round its foot I couldn\'t cut with my good scissors.\n\nShe camps where the quarry track meets the Webwood. See how much of her is left to report.',
  wait: 'West, then north past the quarry, until the birds stop.',
  done: 'I wrote. I wrote six times. That\'s how many birds I had. Come here, keep low, and look at what they\'ve done to my wood.',
  goals: [{ t: 'talk', label: 'Find Warden Elsbeth at the Webwood' }],
});
tale('birds', 5, 'Six Letters', 'alda', {
  weight: 1.3, minLevel: 4, after: ['warden'],
  text: 'She wrote six times? I had one bird, with a blank page.\n\nThen her letters are lying about the vale, wherever the thread got too heavy. In a hedge, on a hill, wherever a bird would get tired. Six white bundles, about so big. They\'re addressed to me. I\'d like to have my post.',
  wait: 'Look for white where there shouldn\'t be any. They were good birds. They\'d all have been heading for my window.',
  done: '"Two thousand and eleven oaks, one fewer than last month, I\'ll look into it." "Alda, something\'s hung a deer up." This one\'s only got my name on it.\n\nAnd the last. "Don\'t send anybody who\'s afraid of heights." She crossed it out. She put, "Don\'t send anybody." And I\'d sent you by then. Good.',
  goals: [{ t: 'use', thing: 'fallen_bird', count: 6, label: 'Letters found', area: 'crossways' }], pay: { gear: { slot: 'ring', ilvl: 6, rarity: 'uncommon' } },
});
tale('spinners', 5, 'Eight Legs Too Many', 'elsbeth', {
  after: ['warden'],
  text: 'Twenty years I\'ve kept this wood and I know every spider in it. I don\'t know these. They hung my forester up alive, and it was two days before I could reach him.\n\nThey spit web to slow you, then take their time. Break the spit and they have to come to you. Kill ten.',
  wait: 'Don\'t run in a straight line. The straight lines are theirs.',
  done: 'I got as far as the first marker while you were busy. I found the others, and I cut them down, all of them. Have this, it was on a peg in his hut.',
  goals: [{ t: 'kill', enemies: ['spinner'], count: 10, label: 'Webwood Spinners slain', area: 'webwood' }], pay: { gear: { slot: 'hands', ilvl: 6, rarity: 'uncommon' } },
});
tale('eggs', 5, 'Before They Hatch', 'elsbeth', {
  after: ['warden'],
  text: 'Seven clutches, each the size of a barrel, each one moving. They\'ve carried them up to Highfold, the old sheepfold on the moor, out of the wet and out of my sight.\n\nTake a torch out of my fire. I helped to build that fold. Burn it.',
  wait: 'There\'s a track up to it from the castle road. Don\'t try the scarp, I\'ve tried the scarp. Pale, round, along the old walls. If one\'s split open already, leave quickly.',
  done: 'I saw seven smokes go up. I heard them, too. I hadn\'t thought they\'d make a sound. I\'ll plant something there in spring, if there\'s anyone here to water it.',
  goals: [{ t: 'use', thing: 'egg_sac', count: 7, label: 'Clutches burned', area: 'highfold' }], pay: { goods: { swift: 2, potion: 2 }, gear: { slot: 'shoulders', ilvl: 6, rarity: 'uncommon' } },
});
tale('silkmother', 6, 'Heart of the Webwood', 'elsbeth', {
  weight: 1.7, hard: true, after: ['spinners', 'eggs'],
  text: 'So many eggs need a mother. There\'s a hollow in the south-west, and I crept near enough to hear her. She was humming. It was a tune my forester used to hum.\n\nShe sprays in front of her, she leaps, and when she\'s hurt her young come out of the walls. Don\'t go alone out of pride.',
  wait: 'She already knows where you are. She\'s been plucking the threads since you came up the track.',
  done: 'It\'s stopped. I\'d got so used to the humming I only noticed when it stopped. This was my mother\'s. She\'d have said it was wasted on me, stuck out here with trees.',
  goals: [{ t: 'kill', enemies: ['silkmother'], count: 1, label: 'The Silkmother slain', area: 'webwood' }], pay: { gear: { slot: 'trinket', ilvl: 8, rarity: 'rare' } },
});

// ── Northwatch and the Red Sash ─────────────────────────────────────────────────
tale('north', 5, 'Word to Northwatch', 'hobb', {
  weight: 0.6, minLevel: 4, after: ['wolves', 'assessor'], ender: 'vane',
  text: 'My corporal\'s holding the north road with two dozen men. It was three dozen in autumn. I\'m sending him the best I have, which is a letter and you.\n\nStraight up the road until somebody puts a spear to your throat, then say my name.',
  wait: 'North gate, straight on. Don\'t stop for the wolves, and don\'t stop for anyone who\'s lying in the road.',
  done: 'Reinforcements! With a letter saying there are no reinforcements. Hobb always did hate waste. Come in, step over him, he\'ll be moved when the ground\'s soft enough.',
  goals: [{ t: 'talk', label: 'Report to Corporal Vane at Northwatch' }], pay: { goods: { stew: 3 } },
});
tale('sashes', 5, 'Red Sashes', 'vane', {
  after: ['north'],
  text: 'They were ours once. Deserters, then hungry, then the Redsash. Now they dress like us so the carts will stop. That\'s my shirt one of them\'s got on. I know because I was buried in it, they thought.\n\nTen of them. When an archer draws a line on the ground, step off the line.',
  wait: 'East of here, round the broken tower. If a patrol waves at you, it isn\'t mine.',
  done: 'No carts burning this morning. The lads noticed. Have a decent weapon, there\'s a man here who can\'t lift it any more.',
  goals: [{ t: 'kill', enemies: ['cutthroat', 'poacher'], count: 10, label: 'Redsash bandits slain', area: 'redsash' }], pay: { gear: { slot: 'weapon', ilvl: 7, rarity: 'uncommon' } },
});
tale('signal', 5, 'One Puff for a Man', 'vane', {
  weight: 1.3, minLevel: 4, after: ['north'],
  text: 'See that smoke? East, over the lake. It goes up once when one of mine goes out for wood, and twice for two. That\'s eleven men I\'ve buried off a bonfire.\n\nGo up to the Lookout and kick it out. When it stops they\'ll all come to see why. Be standing there.',
  wait: 'Don\'t creep. He\'s already counted you. He had you before you were out of the gate.',
  done: 'It\'s been out since noon. I sent six for water, in a row, whistling.\n\nI\'ll tell you a funny thing. I\'d got used to it. Letters take a month. That fellow counted us every day.',
  goals: [{ t: 'defend', thing: 'signal_fire', waves: [['levyman', 'levy_bow'], ['levyman', 'levyman'], ['levyman', 'levy_bow', 'levyman']], level: 5, label: 'The fire kept out', area: 'lookout' }], pay: { gear: { slot: 'shoulders', ilvl: 6, rarity: 'uncommon' } },
});
tale('code', 5, 'Long, Short, Short, Long', 'quillon', {
  minLevel: 5, after: ['assessor', 'north'],
  text: 'Don\'t touch that. You may touch the chair.\n\nSmoke is a language. One puff for a man, two for a cart. But one goes up from that hill every evening at six, long, short, short, long, and there\'s nobody on the road at all.\n\nThey carry the key sewn into their collars. Four leaves of it, please. I dislike not knowing what\'s being said about me.',
  wait: 'I said "about me". I don\'t know why I said that. It\'s only a feeling.',
  done: 'Long, short, short, long. Here we are. "Tower, south-west corner. One light. Still awake."\n\nEvery evening. For a year.\n\nI shall have to put the lamp out, naturally. Or light two, on alternate nights. Do you know, I haven\'t had anybody to play against since I lost the other tower.',
  goals: [{ t: 'collect', from: ['levyman', 'levy_bow', 'grole'], chance: 0.5, count: 4, label: 'Leaves of the signal book', area: 'lookout' }], pay: { goods: { might: 2, potion: 2 } },
});
tale('grole', 5, 'Good Eyes', 'tamsin', {
  weight: 1.5, hard: true, minLevel: 5, after: ['signal'],
  text: 'Somebody\'s been looking at me. It\'s like a fly on your neck. So I lay up in the grass for two days to see who.\n\nBig fellow, on the hill over the lake, with a lantern he doesn\'t need. He was counting, and I was in it. He\'s better than me. But you walk like a cart. He\'ll be so busy counting you that he\'ll forget to do anything about it.',
  wait: 'Go straight at him. Make a noise. You\'re good at that.',
  done: 'What number were you?\n\n"One." Out loud. Well, he was right.\n\nI went back and lay in the grass last night, in the same place. There was nobody there. I was very comfortable. I didn\'t like it as much as I\'d thought.',
  goals: [{ t: 'kill', enemies: ['grole'], count: 1, label: 'Lantern-Sergeant Grole slain', area: 'lookout' }], pay: { gear: { slot: 'weapon', ilvl: 7, rarity: 'uncommon' } },
});
tale('stolen', 6, 'Return to Sender', 'vane', {
  after: ['sashes'],
  text: 'Every cart that took the north road this autumn has been emptied. The Redsash drag it on north, up and over the rim, and at the top there are grey flags and a heap of our blankets.\n\nThere are children in Larkwell sleeping two to a sack. Take back six crates. My men will carry them off behind you.',
  wait: 'East to the Redsash, and then follow the ruts. By the fires. They sit on the good ones.',
  done: 'Blankets. Medicine. This one\'s got a dress in it, with a note pinned on. I\'ll take that one down to Larkwell myself. She\'ll want to know what happened to him.',
  goals: [{ t: 'use', thing: 'stolen_crate', count: 6, label: 'Crates recovered', area: 'wagonroad' }], pay: { goods: { potion: 3, might: 1 }, gear: { slot: 'ring', ilvl: 7, rarity: 'uncommon' } },
});
tale('deserter', 6, 'A Square Fire', 'vane', {
  weight: 0.7, minLevel: 5, after: ['signal'], ender: 'luddock',
  text: 'There\'s a fire at Highfold, and there\'s been no shepherd there since the spiders had the wood. It\'s small, and it\'s square, and it goes out at ten. That\'s a soldier\'s fire, and he isn\'t one of ours.\n\nI\'ve seen my lads looking at the rope. You go, up the castle road and then west over the moor, and be quicker than my lads.',
  wait: 'If he salutes, he\'s theirs. Ours stopped that in October.',
  done: 'Luddock, Third Levy, number four-one-one! Absent since the second of the month!\n\nIs it you they\'ve sent? Can I get my boots on?\n\nYou\'re not one of theirs. I\'ve been here eleven days, with a spider the size of a calf on the other side of that wall, and I\'ve slept like a baby. You don\'t know what it is, not to have the whistle.',
  goals: [{ t: 'talk', label: 'Find whoever is at Highfold' }],
});
tale('levy', 6, 'Four-One-One', 'luddock', {
  weight: 1.4, minLevel: 5, after: ['deserter'], ender: 'vane',
  text: 'I was a cooper. They came with a list, and I\'d got both my thumbs. I never did any harm. That\'s not true. I held the lamp. When they empty a house, somebody\'s got to hold the lamp.\n\nI know where the wagons go, and who\'s been put in them. But I\'ll not get across that moor by myself. Would you go in front? I\'m used to there being somebody in front.',
  wait: 'Are we going now? Do I march, or do I just walk? I don\'t mind which. I\'d only like to know.',
  done: 'He saluted me. I\'ve put him on turnips, and he asks permission to change knives.\n\nMy lads were going to hang him, up until about supper. Then he told them how he\'d held the lamp, and after a bit somebody gave him a blanket. I don\'t suppose there\'s one of us who hasn\'t held a lamp.',
  goals: [{ t: 'escort', who: 'luddock', to: 'northwatch', waves: [['levyman', 'levyman'], ['levyman', 'levy_bow'], ['levyman', 'levyman', 'levy_bow']], level: 6, label: 'Luddock brought to Northwatch', says: 'That\'s a gate. That\'s a real gate, with people inside. Luddock, Third Levy, sir. Formerly. I\'ve come to be shouted at.' }], pay: { gear: { slot: 'hands', ilvl: 7, rarity: 'uncommon' } },
});
tale('orders', 6, 'Somebody Pays Them', 'vane', {
  after: ['sashes'], ender: 'hobb',
  text: 'A deserter doesn\'t buy new boots. Somebody\'s paying them, and anybody who pays gives orders along with the coin.\n\nGo through their pockets until you\'ve four pages that fit together. Then take them to Hobb and not to me. I\'d march up there, and then there\'d be nobody on this road at all.',
  wait: 'Any of them could have a page. None of them can read it.',
  done: 'Give it here. "Hold the road until the King has risen. Let no priest pass north." There\'s been no king here in two hundred years. I walked past his castle as a boy, on a dare. I remember thinking the door was warm.',
  goals: [{ t: 'collect', from: ['cutthroat', 'poacher'], chance: 0.4, count: 4, label: 'Pages of the orders', area: 'redsash' }], pay: { gear: { slot: 'chest', ilvl: 7, rarity: 'uncommon' } },
});
tale('rusk', 7, 'The Captain\'s Price', 'hobb', {
  weight: 1.7, hard: true, after: ['orders', 'stolen'],
  text: 'I knew Rusk. We held the same wall the winter we ate the horses, and he gave me his share when I had the fever. He\'s at the foot of that tower now, taking money to let something wake up.\n\nHe\'ll come at you in a straight line, very fast. Be beside the line.',
  wait: 'I\'m not asking you to like it. I\'m asking you because I can\'t.',
  done: 'His sash. Leave it there on the table. This was his as well, he won it off me at dice and never let me win it back. I don\'t want it in the house.',
  goals: [{ t: 'kill', enemies: ['rusk'], count: 1, label: 'Captain Rusk slain', area: 'redsash' }], pay: { gear: { slot: 'weapon', ilvl: 8, rarity: 'rare' } },
});
tale('receipts', 7, 'Never a Penny Out', 'vane', {
  weight: 1.8, hard: true, minLevel: 6, after: ['levy', 'stolen', 'tallowick'], ender: 'dunn',
  text: 'Luddock\'s drawn it for me. They pay by the head. Somebody goes missing off a cart, or down a hole, and there\'s a man in that camp called Dole who counts out the money and writes a receipt. And the wagons go over the rim with their tailgates nailed.\n\nI want the receipts, all he\'s got. And I want him to stop.',
  wait: 'The box is by his tent. Get him away from it first. He\'d follow you a mile for a farthing.',
  done: 'I can\'t read that hand. Read it to me.\n\n"Quarrymen, nineteen, sound. Delivered to Hollowdown, at four silver."\n\nI stood in all those kitchens with my hat in my hand, and I told them. Hannah Pike said, "Are you sure?" and I said that I was sure.\n\nRead me the names.',
  goals: [{ t: 'kill', enemies: ['dole'], count: 1, label: 'Paymaster Dole slain', area: 'wagonroad' }, { t: 'use', thing: 'strongbox', count: 1, label: 'Receipts taken', area: 'wagonroad' }], pay: { gear: { slot: 'chest', ilvl: 9, rarity: 'rare' } },
});

// ── The dead ────────────────────────────────────────────────────────────────────
tale('barrows', 6, 'An Evening Service', 'vane', {
  weight: 0.6, after: ['sashes'], ender: 'cassian',
  text: 'Three wars are buried at the Barrowfield, out past the Redsash. There\'s a monk who says a prayer for them every night. My sentry likes it, says it carries.\n\nLast night he heard the prayer. Then he heard the answer, from a great many people. Get that monk out of there, or bring me whatever\'s wearing his robe.',
  wait: 'Follow the road east, past the bandits. Look for one small fire.',
  done: 'Leave? There are forty rows of them and I\'m the last one who knows the names. But I\'d be glad if you\'d stand with your back to the fire a while, and tell me what\'s behind me.',
  goals: [{ t: 'talk', label: 'Find Brother Cassian at the Barrowfield' }],
});
tale('bones', 6, 'Lie Down Again', 'cassian', {
  after: ['barrows'],
  text: 'They weren\'t wicked. Farmers, most of them, marched here with a spear they\'d held twice. Now somebody\'s dragged them up and put the spear back in their hands.\n\nLay ten of them down again. If you can, be kind, they still flinch.',
  wait: 'When one lifts its blade over its head, step aside. They were never very fast.',
  done: 'Ten. I\'ve written them in again. Aldous, both the Tanner boys, a man we only ever had down as Cook. This was in a grave with nobody in it, you may as well be warm.',
  goals: [{ t: 'kill', enemies: ['skeleton', 'wight', 'barrow_guard'], count: 10, label: 'Restless dead laid down', area: 'barrowfield' }], pay: { gear: { slot: 'head', ilvl: 8, rarity: 'uncommon' } },
});
tale('words', 6, 'The Words', 'cassian', {
  after: ['barrows'],
  text: 'They\'re not all here, that\'s the trouble. The rest fell on the roads and in the woods, one of them up by the hives, and somebody put a stone on them and went home.\n\nThose can still be kept shut, if somebody stands over them and says it so they\'ll believe it. "Rest. The harvest is in." It wasn\'t. It rotted in the fields. Say it anyway.',
  wait: 'Rest. The harvest is in.',
  done: 'I felt it, every time. Like a door being closed in another part of the house. Seven quiet. Take this, it was left on a stone for somebody, and he\'ll not be coming up to get it now.',
  goals: [{ t: 'use', thing: 'restless_grave', count: 7, label: 'Graves calmed', area: 'barrowfield' }], pay: { gear: { slot: 'ring', ilvl: 8, rarity: 'uncommon' } },
});
tale('crown', 7, 'A Crown in Pieces', 'cassian', {
  after: ['bones', 'words'],
  text: 'When the last lord of Thornkeep died they broke his crown and buried it with his captains, one piece each, nailed through the hand. They were that afraid he\'d change his mind.\n\nThe captains got up on Sunday, and they\'ve walked home. Bring me four pieces. Without them he\'s only a voice, and I\'ve grown almost used to the voice.',
  wait: 'It\'s cold, even through a glove. You\'ll know it. It\'ll know you.',
  done: 'All four. Listen. I\'ve had him in my ear since harvest and he\'s stopped. I don\'t think he\'s sleeping. I think he heard you come in.',
  goals: [{ t: 'collect', from: ['nailed_captain'], chance: 0.6, count: 4, label: 'Pieces of the crown', area: 'thornkeep' }], pay: { goods: { bark: 2, might: 2, potion: 3 }, gear: { slot: 'legs', ilvl: 8, rarity: 'rare' } },
});
tale('king', 8, 'The Hollow King', 'cassian', {
  weight: 2.4, hard: true, minLevel: 6, after: ['crown'], ender: 'alda',
  text: 'He\'s in his chair up there, with a hole where they took his heart out to be sure. He\'ll go on sending for that crown until there\'s nobody between him and Larkwell, and then he\'ll send what\'s left of Larkwell.\n\nWhen the thorns ring the floor, the safe place is right beside him. When he begins to speak, don\'t let him finish. And when it\'s done don\'t tell me. Tell the Reeve, she keeps the book.',
  wait: 'He was a man once. Remember it on the way there, and forget it at the door.',
  done: '"Thornkeep, last lord of." My grandmother left that line open, and my mother, and I\'ve had the pen in my hand for forty years.\n\nThere. It looks smaller than I thought it would. I\'ll put your name under it, and I won\'t be putting a line through that one if I can help it.',
  goals: [{ t: 'kill', enemies: ['hollow_king'], count: 1, label: 'The Hollow King slain', area: 'thornkeep' }], pay: { gear: { slot: 'weapon', ilvl: 10, rarity: 'epic' } },
});
tale('road', 6, 'The Dawnhold Road', 'alda', {
  weight: 0.8, minLevel: 5, after: ['north'], ender: 'bram',
  text: 'You\'re going to outgrow us. I\'ve seen the look before, usually on the ones I had to cross out by winter.\n\nPast the east gate the road runs out of the vale to Dawnhold. Up there whole towns are built in a season and burned in a night. They need you more than we do, and it costs me something to say it. Tell Bram that Larkwell pays.',
  wait: 'East gate, then keep walking until the walls. There\'s no hurry. I mean that.',
  done: 'Larkwell pays, does it? That\'d be a first. Climb up whenever you\'re ready. I drive back as well, though I\'ve not had much call for it.',
  goals: [{ t: 'talk', label: 'Find Carter Bram on the Dawnhold Road' }], pay: { goods: { stew: 4, potion: 2 } },
});
tale('nineteen', 8, 'Nineteen Kitchens', 'dunn', {
  minLevel: 7, after: ['receipts'], ender: 'hollowdown:garrod',
  text: 'I\'ve been round again. The same nineteen kitchens.\n\nIt\'s Hollowdown they were taken to, and that\'s where Bram\'s coach goes. There\'s a woman by the milestone there who writes down whatever comes by. Take her the list. Nineteen men, together, grey with stone. Somebody\'ll have seen them. You can\'t hide a quarryman. They sing.',
  wait: 'Out by the east road, and tell Bram that I sent you. Take that list, I\'ve got another. I\'ve got it by heart.',
  done: 'Nineteen, together, singing. Yes. I\'ve got that.\n\nFive weeks back, at night. "Two wagons, nailed. Singing." I thought that it was drink. They went down the Wethercross road, and they\'ve not come back up it.\n\nWhen you write to the old man, tell him that they were in tune.',
  goals: [{ t: 'talk', label: 'Take the list to the milestone in Hollowdown' }], pay: { goods: { stew: 4, potion: 3 }, gear: { slot: 'feet', ilvl: 10, rarity: 'rare' } },
});

export const VALE_TALES: readonly TaleDef[] = list;

/** Which world somebody lives in: the regions' people carry their region in their name. */
export const worldOf = (person: string): 'continent' | 'briarvale' => (person.includes(':') ? 'continent' : 'briarvale');
/** Told in one world, wanted to be heard in the other: until then it goes on in both, for one has to get there. */
export const leavesHome = (t: Pick<TaleDef, 'region' | 'ender'>, ready: boolean, c: ClassId): boolean => ready && worldOf(enderOf(t as TaleDef, c)) !== (t.region ? 'continent' : 'briarvale');
