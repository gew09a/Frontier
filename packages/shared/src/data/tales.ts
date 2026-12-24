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
    text: r.text, wait: r.wait, done: r.done, ...(r.calls ? { calls: r.calls } : {}), ...(r.cheers ? { cheers: r.cheers } : {}), ...(r.ends ? { ends: r.ends } : {}), goals: r.goals, ...(r.classId ? { classId: r.classId } : {}), ...(r.hard ? { hard: true } : {}),
    rewards: { xp: Math.round(((110 + 115 * level) * w) / 5) * 5, coins: Math.round((9 + 11 * level + 1.6 * level * level) * w), ...r.pay },
  });
}

// ── First steps ─────────────────────────────────────────────────────────────────
tale('welcome', 1, 'A New Name in the Ledger', 'alda', {
  weight: 0.25, ender: 'hobb',
  text: 'Put your name there, under the others. The ones with a line through them won\'t be needing theirs.\n\nThen go and see Sergeant Hobb.',
  calls: 'Up by the fountain! He needs somebody with both boots!',
  wait: 'Hobb\'s just north of the fountain. If he\'s asleep on his feet, wake him gently.',
  done: 'So Alda\'s still writing names. I\'d begun to think we\'d run out of ink before we ran out of trouble.',
  goals: [{ t: 'talk', label: 'Speak with Sergeant Hobb' }],
});
tale('lesson', 1, 'Ask Somebody Who Knows', 'hobb', {
  weight: 0.3, after: ['welcome'], ender: { warrior: 'ysolde', mage: 'quillon', ranger: 'tamsin' },
  text: 'The last three I sent out had courage. We found two of them.\n\nSo you\'ll see your trainer first.',
  calls: 'Dame Ysolde, by the east road! Quillon has the tower! Tamsin\'s behind the inn!',
  wait: 'Your trainer. I\'d rather bury you later than tomorrow.',
  done: 'So Hobb\'s still sending them to me first. You know two things and do both of them badly, which is more than most bring.',
  goals: [{ t: 'talk', label: 'Speak with your class trainer' }], pay: { lesson: true, goods: { potion: 2, bread: 4 } },
});
// Each trainer has a straw man of their own (vale/straw.ts), and an opinion of him.
const drill = (classId: ClassId, giver: TaleDef['giver'], name: string, label: string, text: string, calls: string, wait: string, done: string, cheers: string): void =>
  tale(`drill_${classId}`, 1, name, giver, { classId, weight: 0.35, after: ['lesson'], text, calls, wait, done, cheers, goals: [{ t: 'kill', enemies: ['straw_man'], count: 1, label, area: 'larkwell' }], pay: { gear: { slot: 'weapon', ilvl: 3, rarity: 'uncommon' } } });
drill('warrior', 'ysolde', 'He Does Not Hit Back', 'Knock the straw out of him',
  'The first one\'s free. That\'s a shield, and it isn\'t for hiding behind.\n\nShow me, on him. He\'s stuffed with straw and he\'s still won more than you have.', 'Not so close to the rack! I\'ve got to put that back!',
  'He\'s beside the weapon rack. He hasn\'t moved. He\'s very disciplined.',
  'Better. You shut your eyes. Everybody does, the first time.\n\nTake a proper one. It was left here, and he won\'t be back for it.', 'And keep the elbow in!');
drill('mage', 'quillon', 'He Has Never Complained', 'Set about the straw man',
  'The first one\'s free. It\'s the second that people regret.\n\nThere\'s a straw man by the door. He\'s been on fire eleven times, and he has never once complained.', 'Mind the window! And the other window!',
  'By the door. From a little further off than that, if you would.',
  'Hm. He\'s lost the hat. That was a good hat.\n\nTake this, it belonged to somebody with ambitions.', 'Do come back! If you can!');
drill('ranger', 'tamsin', 'Gerald', 'Put an arrow in Gerald, and then some more',
  'First one\'s free. Dip it, don\'t lick it.\n\nThat\'s Gerald. Put one in him and count to six, and don\'t talk while you\'re counting.', 'You\'re breathing like a cow!',
  'By the butts. The one with the face.',
  'He\'d be dead by now, if he\'d ever been alive. Slowly, which is the point.\n\nTake this one, I\'ve got another.', 'Gerald says well done!');
tale('farm', 1, 'Mud and Tusks', 'hobb', {
  weight: 0.4, after: ['welcome'], ender: 'odo',
  text: 'Something\'s digging up Goldmeadow by night, and that wheat is our winter. Odo Brannock has sent word twice.',
  calls: 'West gate, first track on the left! The second time it was his boy who brought it, running!',
  wait: 'West gate, first track on the left. If you smell turned earth you\'re close.',
  done: 'Just the one of you? No, I\'m not complaining. Watch where you step, they\'ve opened half the field.',
  goals: [{ t: 'talk', label: 'Find Odo Brannock at Goldmeadow' }],
});
tale('boars', 1, 'Rooting Out Trouble', 'odo', {
  after: ['farm'],
  text: 'They were in the family plot first. My father, my brother, turned up like turnips.\n\nKill six of them, down in Sowhollow, where they sleep.',
  calls: 'Past the end of my track! They go home before it\'s light, like men coming off a shift!',
  wait: 'Down the track, past the last fence, until you hear snoring. I sleep with the shovel now. I can hear them come by through the wall.',
  done: 'Quiet. Listen to that.\n\nTake this, it was my brother\'s, and I\'d sooner see it on somebody breathing.',
  goals: [{ t: 'kill', enemies: ['boar'], count: 6, label: 'Briar Boars slain', area: 'sowhollow' }], pay: { gear: { slot: 'chest', ilvl: 2, rarity: 'common' } },
});
tale('seed', 1, 'Next Year\'s Bread', 'marta', {
  after: ['farm'],
  text: 'Odo ran when they came. I don\'t blame him for running, I blame him for dropping the seed.\n\nThat\'s next year, lying out there.',
  calls: 'Six sacks! If the boars don\'t get it the rain will!',
  wait: 'Brown sacks, wherever he let go of them. Follow the trampled rows.',
  done: 'Six. Two of them wet through, but we\'ll dry them on the stove and say nothing to anybody.',
  cheers: 'Eat something before you go!',
  goals: [{ t: 'use', thing: 'seed_sack', count: 6, label: 'Seed sacks recovered', area: 'goldmeadow' }], pay: { goods: { bread: 5 }, gear: { slot: 'hands', ilvl: 2, rarity: 'common' } },
});
tale('hens', 1, 'What the Fox Left', 'pip', {
  weight: 0.7,
  text: 'I was meant to watch the hens. Then something came under the door and I watched it.\n\nFour got out alive.',
  calls: 'They\'re in the wheat! I don\'t go in the wheat any more!',
  wait: 'They go sideways when you run at them. I would too.',
  done: 'That\'s all four. I found this in the stream. There was a hand on it. You can have it, I washed it.',
  cheers: 'That one\'s lost an eye! She\'ll still lay!',
  goals: [{ t: 'use', thing: 'lost_hen', count: 4, label: 'Hens caught', area: 'goldmeadow' }], pay: { gear: { slot: 'ring', ilvl: 2, rarity: 'common' } },
});
tale('sacks', 2, 'Sixteen Sacks', 'marta', {
  minLevel: 1, after: ['seed'],
  text: 'Shut the door. I told the grey men twenty-four sacks. It was forty.\n\nThe other sixteen are in Sowhollow, under the brambles. Feel whether they\'ve kept dry.',
  calls: 'Not a word to Odo. He can\'t lie, it comes out of his ears.',
  wait: 'Put your hand right in. If something in there breathes, that\'s not one of mine.',
  done: 'Dry. All five.\n\nThey hanged a man at Barrow Cross for nine. Sixteen sacks is forty people until June.',
  cheers: 'I count them when I can\'t sleep. Not the sacks.',
  goals: [{ t: 'use', thing: 'buried_sack', count: 5, label: 'Sacks found dry', area: 'sowhollow' }], pay: { gear: { slot: 'waist', ilvl: 3, rarity: 'uncommon' } },
});

// ── Round the edges ─────────────────────────────────────────────────────────────
tale('bounds', 2, 'Once Round', 'alda', {
  weight: 1.4, minLevel: 3, after: ['trapper'],
  text: 'Everybody in this book has walked the bounds. Once round, on their own feet, so that they know what it is we keep talking about.',
  calls: 'I went round in the spring that I was nine! Don\'t run it!',
  wait: 'Five places. Don\'t run it. My mother ran it, and she never could say afterwards where anything was.',
  done: 'Then you\'ve seen it. That\'s all of it that\'s ours. And you saw the smoke, on the hill over the lake. That isn\'t.',
  cheers: 'It was twice as much on my grandmother\'s map.',
  goals: [
    { t: 'explore', area: 'orchard', r: 24, label: 'Cobb\'s Orchard' }, { t: 'explore', area: 'sowhollow', r: 26, label: 'Sowhollow' }, { t: 'explore', area: 'hives', r: 20, label: 'Fell\'s Hives' },
    { t: 'explore', area: 'smoulder', r: 20, label: 'The Smoulder' }, { t: 'explore', area: 'farshore', r: 34, label: 'The Far Shore' },
  ], pay: { gear: { slot: 'feet', ilvl: 3, rarity: 'uncommon' } },
});
tale('bees', 2, 'No Bees for Harold', 'dilys', {
  minLevel: 1,
  text: 'Not there, dear, that\'s Edwin.\n\nFive husbands, five trees, and nothing\'s setting. There\'s no bees. Ambrose Fell\'s got bees, over on the west side.',
  calls: 'Past the farms and up! Say it\'s for Harold! He did like Harold!',
  wait: 'They come in a basket with a cloth on. Walk, don\'t trot. They know a trot when they feel one.',
  done: 'Listen to that! Harold, you\'ve got visitors.',
  cheers: 'He went up the hill to ask those grey people for his cart back. They gave him a receipt for it.',
  goals: [{ t: 'talk', who: 'ambrose', label: 'Ask Ambrose Fell for a swarm', says: 'For Dilys? For Harold? Yes. Shh, no, not you. Take that basket. She\'s in the middle, the queen, and the rest of them go where she goes. If it starts to sound like a kettle, stand still, and tell them something nice.' }, { t: 'talk', label: 'Carry the basket home' }], pay: { goods: { stew: 2 }, gear: { slot: 'back', ilvl: 3, rarity: 'common' } },
});
tale('pelts', 2, 'Measured Twice', 'greta', {
  minLevel: 2, after: ['boars'],
  text: 'Stand straight. You\'ve lost weight. Everybody has, I\'ve stopped mentioning it.\n\nI need wolf. Six hides, out of the Southwood.',
  calls: 'Mind the neck when you cut! It\'s the only piece that turns a blade!',
  wait: 'Six necks. With wolf on them.',
  done: 'Good. I\'m making them small. That\'s what you were going to ask. The big ones have all got something by now.',
  cheers: 'That one\'s worn a collar, poor thing.',
  goals: [{ t: 'collect', from: ['wolf'], chance: 0.6, count: 6, label: 'Wolf hides', area: 'southwood' }], pay: { gear: { slot: 'head', ilvl: 3, rarity: 'common' } },
});
tale('wax', 3, 'They Have Been at the Wax', 'ambrose', {
  minLevel: 2, after: ['bees'],
  text: 'Lower, please.\n\nSomebody scraped out the wax and left the honey in a heap on the step, like washing. Small feet all round it, and a candle end.',
  calls: 'They\'re on top of the quarry, round the edge. Six lumps. Quietly.',
  wait: 'It\'s yellow, and it smells of June. Theirs smells of something else. You\'ll know which is which.',
  done: 'Look. They\'re coming out to see. You can put your hand there, they won\'t mind it now.',
  cheers: 'My wife used to do the telling. Then I had to come out here and tell them about her.',
  goals: [{ t: 'collect', from: ['burrowkin'], chance: 0.55, count: 6, label: 'Lumps of beeswax', area: 'candlepit' }], pay: { goods: { potion: 2, swift: 1 } },
});
tale('assessor', 3, 'A Man With a Table', 'hobb', {
  minLevel: 2, after: ['boars'],
  text: 'There\'s a man sits up by the north road with a table. It\'s got a cloth on it.\n\nAsk him what Larkwell owes. Be civil.',
  calls: 'The last town that put one in a sack got another one the week after! And four hundred men!',
  wait: 'Civil. Take your hat off, if you\'ve got one. And count how many pens he has.',
  done: 'Deferred. He said "deferred".\n\nI\'ve stood on that wall for four years waiting for them to come over it.',
  cheers: 'They\'ve been here the whole time. They\'ve got a TABLE.',
  goals: [{ t: 'talk', who: 'pym', label: 'Ask the man at the table what Larkwell owes', says: 'Larkwell. Larkwell. Here we are. Two hundred and fourteen, of whom able, ninety-six. One tenth of grain, rendered. One tenth of hands, deferred, you have been so very short of hands. It falls due in the spring. Do tell your sergeant there\'s no need to come himself. He\'s down as one of the ninety-six.' }, { t: 'talk', label: 'Tell Hobb what he said' }], pay: { gear: { slot: 'wrists', ilvl: 4, rarity: 'uncommon' } },
});
tale('short', 4, 'One Short', 'hobb', {
  minLevel: 3, after: ['assessor'],
  text: 'They count themselves every evening, up at the Tithe Post, and nobody eats until it comes out right.\n\nSo make it come out wrong. Five of them, from the edge.',
  calls: 'They\'ll be out there all night with a lantern! Starting again!',
  wait: 'Up the north road, and west at the table. From the edge. There\'s always one who\'s gone behind a tree.',
  done: 'We could hear them from the wall. Somebody counting, then somebody shouting, then from the beginning. Till four in the morning.',
  cheers: 'The lads brought chairs.',
  goals: [{ t: 'kill', enemies: ['levyman', 'levy_bow'], count: 5, label: 'Gone missing from the count', area: 'tithepost' }], pay: { goods: { might: 1, stew: 3 } },
});
tale('crossed_out', 3, 'Three Bowls', 'bet', {
  weight: 0.7, minLevel: 3, ender: 'alda',
  text: 'That\'s far enough. All right, you saw three bowls. The grey ones take anybody over fifteen, and Ned\'s sixteen in May.\n\nThere\'s a woman in Larkwell who writes down who\'s dead.',
  calls: 'Edmund Ashlock. Get her to put a line through it.',
  wait: 'She\'ll not like it. Ask her anyway. If she says no, ask her how old hers were.',
  done: 'Say that again, and shut the door first.\n\nEdmund. Ashlock. There. "Of a fever." You couldn\'t tell it from the others, could you?',
  cheers: 'I don\'t care for how easy it was.',
  goals: [{ t: 'talk', label: 'Ask the Reeve to tell a lie' }],
});
tale('roll', 4, 'A Line in Their Book', 'alda', {
  weight: 1.2, minLevel: 3, after: ['crossed_out'],
  text: 'He\'s dead in my book. He\'s still alive in theirs.\n\nThey keep a roll up at the Tithe Post, in the big tent. One line through Edmund Ashlock, and "fever".',
  calls: 'And blow on it! There\'ll be people in the way who aren\'t clerks!',
  wait: 'Don\'t bring the book away with you. If the book goes, they\'ll come and count again.',
  done: 'And you blew on it? Good.\n\nWas I in there? No, don\'t tell me. Only whether it was a high number or a low one.',
  cheers: 'I\'ll send Bet Ashlock a loaf. No note.',
  goals: [{ t: 'use', thing: 'tithe_roll', count: 1, label: 'One line put through it', area: 'tithepost' }, { t: 'kill', enemies: ['levyman', 'levy_bow'], count: 6, label: 'Levymen out of the way', area: 'tithepost' }], pay: { gear: { slot: 'chest', ilvl: 5, rarity: 'uncommon' } },
});

// ── The Southwood ───────────────────────────────────────────────────────────────
tale('trapper', 2, 'Too Quiet', 'hobb', {
  weight: 0.5, minLevel: 2, after: ['wolves'], ender: 'jory',
  text: 'Jory Wick comes in from the Southwood every fourth day to tell me I\'m doing it wrong. It\'s been nine.',
  calls: 'East gate, then the track south! If you don\'t find him, bring his knife! His sister will want it!',
  wait: 'South off the east road. Look for his smoke. No smoke, then look for him.',
  done: 'Nine days, and Hobb sends one. No, I\'m alive. I\'ve got a fire and I\'ve got my back to a wall.',
  goals: [{ t: 'talk', label: 'Find Jory Wick at the Southwood' }],
});
tale('wolves', 2, 'Carts Stop Here', 'hobb', {
  after: ['boars'], minLevel: 2, weight: 1.2,
  text: 'Carts stop on the north road because of all the burnt carts. The wolves had that worked out before we did.\n\nBut there\'s one wagon they won\'t go near, and nor will my lads. Clear a few off, and have a look.',
  calls: 'Pull one and its friends come with it! Choose which one you wake!',
  wait: 'North gate, and on, until the wagon with its load all over the road. Don\'t ask my lads. They go red.',
  done: 'So that\'s what it was. My lads said it was a ghost. Then they said it was a big one.',
  goals: [
    { t: 'kill', enemies: ['road_wolf'], count: 4, label: 'Road Wolves slain', area: 'crossways' },
    { t: 'talk', who: 'dog', stage: 1, label: 'See what is at the wagon', says: 'She doesn\'t bark. She\'s lying beside a coat, and there\'s a carter in it.\n\nNine days, by the look of him, and not a wolf has been near. She looks at you, and at the stones by the road, and at you.' },
    { t: 'defend', thing: 'carters_coat', stage: 2, waves: [['road_wolf'], ['road_wolf', 'road_wolf']], level: 2, label: 'Lay stones over the carter', area: 'crossways' },
    { t: 'talk', who: 'dog', stage: 3, or: 'dog', mark: 'home', label: 'Take her home to Larkwell', say: 'Come on, then. There\'s a sergeant who could do with you.', says: 'She gets up, and goes round the stones once. Then she looks at you as if it was you who\'d been keeping everybody waiting.' },
    { t: 'talk', who: 'dog', stage: 3, or: 'dog', mark: 'stays', label: 'Leave her on her road', say: 'Leave her your supper. It\'s her road.', says: 'She eats it with her back to you, and one eye on the bend.\n\nThen she lies down again, on the side where the carts come from.' },
    { t: 'escort', who: 'dog', to: 'larkwell', stage: 4, given: 'home', waves: [['road_wolf', 'road_wolf']], level: 2, label: 'Walk her to Larkwell', says: 'Wuff.' },
  ],
  ends: {
    home: { done: 'Whose is that? No, don\'t tell me. Sit.\n\nShe\'s sat. That\'s better than I get from the lads. Nine days, did you say? Then that\'s her number.', cheers: 'What does she EAT?' },
    stays: { done: 'And you left her there. No. You were right. That road\'s had nobody on it all year who wasn\'t leaving.\n\nI\'ll send a bone up with the watch. She can have a number, same as the rest of them.', cheers: 'She\'s the only post I\'ve got that never asked to be relieved!' },
  },
  pay: { gear: { slot: 'weapon', ilvl: 3, rarity: 'uncommon' } },
});
tale('snares', 2, 'What the Snares Caught', 'jory', {
  after: ['trapper'],
  text: 'Six of my snares have gone off with nothing in them. No fur, no blood. Something\'s been springing them with a stick, to see how they work.',
  calls: 'Press until it clicks! If it doesn\'t click, let go!',
  wait: 'Until it clicks. You\'ll know the other sound when you hear it.',
  done: 'All six, and you can still count them on your own hands. Eat, there\'s trout. I haven\'t had the stomach.',
  goals: [{ t: 'use', thing: 'wolf_snare', count: 6, label: 'Snares reset', area: 'southwood' }], pay: { goods: { trout: 4 }, gear: { slot: 'back', ilvl: 3, rarity: 'uncommon' } },
});
tale('greymaw', 3, 'The One That Taught Them', 'jory', {
  weight: 1.5, hard: true, after: ['snares'], minLevel: 3,
  text: 'I saw him by the old oaks. He looked at the snare, he looked at me, and he put his paw down next to it, very carefully.',
  calls: 'He leaps! Where the ground goes red, don\'t be!',
  wait: 'South-east, as deep as it goes. He\'ll have heard you by the first oak.',
  done: 'So he bled like the others. I\'d wondered. Wear this and walk slowly past the trees, let them get a good look.',
  goals: [{ t: 'kill', enemies: ['greymaw'], count: 1, label: 'Greymaw slain', area: 'southwood' }], pay: { gear: { slot: 'legs', ilvl: 4, rarity: 'uncommon' } },
});

// ── Stillmere ───────────────────────────────────────────────────────────────────
tale('lake', 3, 'No Fish on Friday', 'posy', {
  weight: 0.5, after: ['trapper'], ender: 'hesk',
  text: 'There\'s turnip in the pot, there was turnip yesterday, and old Hesk is two carts late with the fish. See what\'s keeping him.',
  calls: 'East road, then down to the water! From a distance first!',
  wait: 'East gate, past the Southwood track, then left down to the water.',
  done: 'Posy wants her fish. I\'ve not had a line in the water since they took my nephew off the end of the dock. Boglings.',
  goals: [{ t: 'talk', label: 'Find Old Hesk at Stillmere' }],
});
tale('boglings', 3, 'What the Lake Dragged In', 'moll', {
  after: ['across'],
  text: 'They sit along here in rows, looking over at his side, the way people wait in church. I can\'t so much as mend a rope.\n\nPut eight of them back in it.',
  calls: 'They jump! Don\'t stand where you stood!',
  wait: 'All along here. If you hear laughing, that\'s them, or it\'s me.',
  done: 'There\'s the shore again. Nothing grows where they\'ve been sitting. Take the fish, he sent far too much of it.',
  goals: [{ t: 'kill', enemies: ['bogling', 'bogling_caller'], count: 8, label: 'Boglings slain', area: 'farshore' }], pay: { goods: { trout: 6 }, gear: { slot: 'waist', ilvl: 4, rarity: 'uncommon' } },
});
tale('nets', 3, 'Cut Loose', 'hesk', {
  after: ['lake'],
  text: 'Four nets, gone over to the far side. It isn\'t the nets. My nephew was hauling them in when he went under, and I\'d like to know he\'s not still in one.',
  calls: 'Wade out. It\'s not deep. That\'s what I told him.',
  wait: 'Look for the floats. If one\'s heavy, look before you lift it.',
  done: 'It was here before you were. It came up by the dock, and put down a boot, and went and sat at the end.',
  goals: [
    { t: 'use', thing: 'fishing_net', count: 3, label: 'Nets hauled in', area: 'farshore' },
    { t: 'talk', who: 'boot', stage: 1, label: 'Look into the heavy one', says: 'It isn\'t him.\n\nIt\'s one of them, a small one, so tangled up that only the eyes still go. It\'s holding on to a boot with both arms. It looks at your knife, and then it shuts its eyes.' },
    { t: 'talk', who: 'boot', stage: 2, or: 'boot', mark: 'loose', label: 'Cut it loose', say: 'Hold still. This is the sharp side.', says: 'It holds so still that you can hear the lake.\n\nThere are others coming along the shore. They can see the knife. They can\'t see what it\'s for.' },
    { t: 'talk', who: 'boot', stage: 2, or: 'boot', mark: 'sack', label: 'Take it to Hesk as it is', say: 'Hesk will want to see you.', says: 'It doesn\'t struggle. It only moves the boot round to the side where you aren\'t.' },
    { t: 'defend', thing: 'heavy_net', stage: 3, given: 'loose', waves: [['bogling'], ['bogling', 'bogling_caller']], level: 4, label: 'Cut him out, whoever comes', area: 'farshore' },
  ],
  ends: {
    loose: { done: 'It was here before you were. It came up by the dock, and put down a boot, and went and sat at the end.\n\nI greased that boot. So somebody was with him. I\'d only ever thought of him down there by himself.', cheers: 'It\'s picked up a net! Not like THAT! Give it here!' },
    sack: { done: 'I\'ve had a knife by the door for one of these, since the day.\n\nAnd it\'s got his boot, and it won\'t give it up. Look at that. It won\'t give it up. Well. Hold that edge. We\'ll do it slowly.', cheers: 'There. Off you go! Keep it! It never fitted him anyway.' },
  },
  pay: { gear: { slot: 'neck', ilvl: 4, rarity: 'uncommon' } },
});
tale('across', 3, 'It Washed Up', 'hesk', {
  weight: 0.7, after: ['lake'], ender: 'moll',
  text: 'There\'s a woman on the far side. She had the ferry, and she got out on the wrong bank.\n\nGive her this. It\'s smoked eel, and dry socks.',
  calls: 'Don\'t say it\'s from me! Say it washed up!',
  wait: 'South about, past the reeds, and keep the water on your left. If she asks how I look, say well. Say busy.',
  done: 'Washed up, did it? With the socks rolled in a pair?\n\nThirty years I\'ve been married to that man.',
  cheers: 'He\'s got thin. Tell him the eel was dry.',
  goals: [{ t: 'talk', label: 'Find somebody on the Far Shore' }],
});
tale('lamps', 4, 'For the Boats', 'moll', {
  minLevel: 3, after: ['across'], ender: 'hesk',
  text: 'There were seven lamps round this water. The boglings won\'t have a light, it shows them what they look like.\n\nLight me five of them. It\'s for the boats.',
  calls: 'I know there aren\'t any boats!',
  wait: 'It\'s for the boats.',
  done: 'I saw. One, and then the next one, all the way round. She\'s put hers out, look, and lit it again. That\'s "goodnight".',
  cheers: 'We never settled on that. She just started doing it.',
  goals: [{ t: 'use', thing: 'shore_lamp', count: 5, label: 'Lamps lit round the water', area: 'stillmere' }], pay: { goods: { trout: 5, bark: 1 } },
});
tale('well', 3, 'Lake in the Well', 'odo', {
  minLevel: 3, after: ['boars', 'lake'],
  text: 'Taste that. No, spit it out, I should have said.\n\nThat\'s Stillmere, in my well, and me uphill of it. Five fewer of the ones who talk to water would be a start.',
  calls: 'On Tuesday there was a frog in the butter!',
  wait: 'Right over at the lake. The ones with the sticks. If your boots fill up from the inside, you\'re close.',
  done: 'It\'s coming up clear. You can hear the bucket land. They let me down that on a rope when I was eight, to fetch the cat.',
  cheers: 'I never did get her!',
  goals: [{ t: 'kill', enemies: ['bogling_caller'], count: 5, label: 'Tidecallers silenced', area: 'stillmere' }], pay: { goods: { bread: 6, potion: 2 } },
});
tale('mudwallow', 4, 'Drinker of the Lake', 'hesk', {
  weight: 1.5, hard: true, after: ['nets', 'lamps'],
  text: 'I\'ll tell you what they\'re waiting for. North shore, the size of a barn. Every night they walk something out to him, and it\'s still kicking.',
  calls: 'When he fills his cheeks, get out from in front of him!',
  wait: 'North shore. You\'ll hear the breathing before you see the eyes.',
  done: 'Then he\'s dead, and so\'s the story my grandfather told. This came out with the rest, and it\'s too good to put back.',
  cheers: 'Don\'t ask me what else was in him.',
  goals: [{ t: 'kill', enemies: ['mudwallow'], count: 1, label: 'Old Mudwallow slain', area: 'stillmere' }], pay: { gear: { slot: 'weapon', ilvl: 5, rarity: 'uncommon' } },
});

// ── Candlepit Quarry ────────────────────────────────────────────────────────────
tale('quarry', 3, 'Stone Unturned', 'borin', {
  weight: 0.5, minLevel: 3, after: ['assessor', 'north'], ender: 'dunn',
  text: 'NO COPPER. NO TIN. When I\'m out of door hinges we\'ll be throwing the doors.\n\nForty men went down the Candlepit for me a month ago.',
  calls: 'FIND FOREMAN DUNN! ASK HIM WHERE MY MEN ARE!',
  wait: 'WEST GATE. STAY ON THE ROAD. If you\'re falling, you\'ve found it.',
  done: 'He\'ll have to shout louder than that. One morning there were candles burning in tunnels we hadn\'t dug, and by evening I had eleven.',
  goals: [{ t: 'talk', label: 'Find Foreman Dunn at the Candlepit' }],
});
tale('burrowkin', 4, 'Candles in the Dark', 'dunn', {
  after: ['quarry'],
  text: 'Burrowkin. They come up to your knee, and there\'s always one more than you counted. The candles are tallow. I didn\'t ask what kind.\n\nPut out ten.',
  calls: 'The ones with kegs first, if you like your face!',
  wait: 'Down the ramp. You\'ll smell it. It smells like cooking.',
  done: 'Ten fewer lights. I count them from the edge every night, one for each of mine. Take this, its owner\'s one of the ones I stopped looking for.',
  goals: [{ t: 'kill', enemies: ['burrowkin', 'fusetosser'], count: 10, label: 'Burrowkin slain', area: 'candlepit' }], pay: { gear: { slot: 'feet', ilvl: 5, rarity: 'uncommon' } },
});
tale('powder', 4, 'A Short Fuse', 'dunn', {
  after: ['quarry'],
  text: 'They\'ve got our powder. Six kegs of it under the town road, with a hundred candles burning round them.\n\nTake my flask and soak the lot.',
  calls: 'Then I\'ll have only the other things to lie awake over!',
  wait: 'Water on the powder. Slowly, and nowhere near a flame.',
  done: 'All six? And you\'re still the right number of pieces. I think I\'ll just sit here a while.',
  goals: [{ t: 'use', thing: 'powder_keg', count: 6, label: 'Kegs soaked', area: 'candlepit' }], pay: { goods: { potion: 3 }, gear: { slot: 'wrists', ilvl: 5, rarity: 'uncommon' } },
});
tale('wicks', 4, 'What They Burn', 'dunn', {
  minLevel: 4, after: ['burrowkin'],
  text: 'I took one of their candles to bits. The wick\'s spider silk, and the Webwood\'s a long way on short legs.\n\nFive hanks, and I could tell you whether it\'s been cut or whether it\'s been given.',
  calls: 'Don\'t pull it off them! I want the ends!',
  wait: 'North up the track until the birds stop. Don\'t pull it off them. Unwind it. I want the ends.',
  done: 'That\'s not been cut. That\'s been tied off. So they know each other, my lot and Elsbeth\'s lot. Like a butcher and a baker.',
  cheers: 'I\'d thought it was bad luck, that\'s all.',
  goals: [{ t: 'collect', from: ['spinner'], chance: 0.55, count: 5, label: 'Hanks of silk', area: 'webwood' }], pay: { gear: { slot: 'neck', ilvl: 5, rarity: 'uncommon' } },
});
tale('tallowick', 5, 'Lord of Candles', 'dunn', {
  weight: 1.6, hard: true, after: ['burrowkin', 'powder'],
  text: 'They crowned one. Tallowick. He wears the candles on his head, lit, the wax run down over his eyes so long ago that he\'s stopped needing them.',
  calls: 'If one of my lads calls from behind him, it isn\'t one of my lads!',
  wait: 'At the back of the pit, on top of everything they\'ve taken. It\'s a tall heap.',
  done: 'I saw the light go out from up here. There\'s eleven names I can tell Borin, and twenty-nine I have to go and tell their wives.',
  goals: [{ t: 'kill', enemies: ['tallowick'], count: 1, label: 'Tallowick slain', area: 'candlepit' }], pay: { gear: { slot: 'weapon', ilvl: 6, rarity: 'rare' } },
});

// ── The Webwood ─────────────────────────────────────────────────────────────────
tale('moonpetal', 4, 'Moonpetal', 'wren', {
  minLevel: 4, after: ['quarry'],
  text: 'I\'ve nineteen on the floor of the chapel and bandage for six. Moonpetal closes a wound overnight.\n\nEight open ones, from the edge of the Webwood.',
  calls: 'North past the quarry! Look up while you\'re picking!',
  wait: 'White, with a blue heart. If it moves, it\'s not the flower.',
  done: 'Eight. That\'s two arms, a leg, and a boy who might see spring. Keep the first of it.',
  cheers: 'You\'ll be on my floor soon enough, going on like this.',
  goals: [{ t: 'use', thing: 'moonpetal', count: 8, label: 'Moonpetals gathered', area: 'webwood' }], pay: { goods: { potion: 4, bark: 1 } },
});
tale('warden', 4, 'The Warden Hasn\'t Written', 'alda', {
  weight: 0.5, minLevel: 4, after: ['quarry'], ender: 'elsbeth',
  text: 'Warden Elsbeth writes on the first of every month. This month her bird came back with a blank page, and a thread round its foot I couldn\'t cut with my good scissors.',
  calls: 'Where the quarry track meets the Webwood! See how much of her is left!',
  wait: 'West, then north past the quarry, until the birds stop.',
  done: 'I wrote. I wrote six times. That\'s how many birds I had. Come here, keep low, and look at what they\'ve done to my wood.',
  goals: [{ t: 'talk', label: 'Find Warden Elsbeth at the Webwood' }],
});
tale('birds', 5, 'Six Letters', 'alda', {
  weight: 1.3, minLevel: 4, after: ['warden'],
  text: 'She wrote six times? Then her letters are lying about the vale, wherever the thread got too heavy. In a hedge, on a hill. I\'d like to have my post.',
  calls: 'Six white bundles! They\'re addressed to me!',
  wait: 'Look for white where there shouldn\'t be any. They were good birds. They\'d all have been heading for my window.',
  done: '"Alda, something\'s hung a deer up." This one\'s only got my name on it. And the last. "Don\'t send anybody who\'s afraid of heights."',
  cheers: 'She crossed it out. She put, "Don\'t send anybody." And I\'d sent you by then.',
  goals: [{ t: 'use', thing: 'fallen_bird', count: 6, label: 'Letters found', area: 'crossways' }], pay: { gear: { slot: 'ring', ilvl: 6, rarity: 'uncommon' } },
});
tale('spinners', 5, 'Eight Legs Too Many', 'elsbeth', {
  after: ['warden'],
  text: 'Twenty years I\'ve kept this wood and I know every spider in it. I don\'t know these. They hung my forester up alive.\n\nKill ten.',
  calls: 'They spit to slow you! Break the spit, and they have to come to you!',
  wait: 'Don\'t run in a straight line. The straight lines are theirs.',
  done: 'I found the others while you were busy. I cut them down, all of them. Have this, it was on a peg in his hut.',
  goals: [{ t: 'kill', enemies: ['spinner'], count: 10, label: 'Webwood Spinners slain', area: 'webwood' }], pay: { gear: { slot: 'hands', ilvl: 6, rarity: 'uncommon' } },
});
tale('eggs', 5, 'Before They Hatch', 'elsbeth', {
  after: ['warden'],
  text: 'Seven clutches, each the size of a barrel. They\'ve carried them up to Highfold, the old sheepfold on the moor.\n\nI helped to build that fold. Burn it.',
  calls: 'Take a torch out of my fire! If one\'s open already, leave quickly!',
  wait: 'There\'s a track up to it from the castle road. Don\'t try the scarp, I\'ve tried the scarp. Pale, round, along the old walls. If one\'s split open already, leave quickly.',
  done: 'I saw seven smokes go up. I heard them, too. I hadn\'t thought they\'d make a sound.',
  goals: [{ t: 'use', thing: 'egg_sac', count: 7, label: 'Clutches burned', area: 'highfold' }], pay: { goods: { swift: 2, potion: 2 }, gear: { slot: 'shoulders', ilvl: 6, rarity: 'uncommon' } },
});
tale('silkmother', 6, 'Heart of the Webwood', 'elsbeth', {
  weight: 1.7, hard: true, after: ['spinners', 'eggs'],
  text: 'So many eggs need a mother. I crept near enough to hear her. She was humming. It was a tune my forester used to hum.',
  calls: 'The hollow in the south-west! When she\'s hurt her young come out of the walls!',
  wait: 'She already knows where you are. She\'s been plucking the threads since you came up the track.',
  done: 'It\'s stopped. I\'d got so used to the humming I only noticed when it stopped. This was my mother\'s.',
  goals: [{ t: 'kill', enemies: ['silkmother'], count: 1, label: 'The Silkmother slain', area: 'webwood' }], pay: { gear: { slot: 'trinket', ilvl: 8, rarity: 'rare' } },
});

// ── Northwatch and the Red Sash ─────────────────────────────────────────────────
tale('north', 5, 'Word to Northwatch', 'hobb', {
  weight: 0.6, minLevel: 4, after: ['wolves', 'assessor'], ender: 'vane',
  text: 'My corporal\'s holding the north road with two dozen men. It was three dozen in autumn. I\'m sending him the best I have, which is a letter and you.',
  calls: 'Until somebody puts a spear to your throat! Then say my name!',
  wait: 'North gate, straight on. Don\'t stop for the wolves, and don\'t stop for anyone who\'s lying in the road.',
  done: 'Reinforcements! With a letter saying there are no reinforcements. Hobb always did hate waste.',
  cheers: 'Step over him. He\'ll be moved when the ground\'s soft enough.',
  goals: [{ t: 'talk', label: 'Report to Corporal Vane at Northwatch' }], pay: { goods: { stew: 3 } },
});
tale('sashes', 5, 'Red Sashes', 'vane', {
  after: ['north'],
  text: 'They were ours once. Deserters, then hungry, then the Redsash. One of them\'s got my shirt on. I know it, I was buried in it, they thought.\n\nThin them out. And if you meet my shirt, don\'t put a hole in it.',
  calls: 'When an archer draws a line on the ground, step off the line!',
  wait: 'East of here, round the broken tower. If a patrol waves at you, it isn\'t mine.',
  done: 'No carts burning this morning. The lads noticed.',
  goals: [
    { t: 'kill', enemies: ['cutthroat', 'poacher'], count: 4, label: 'Redsash bandits slain', area: 'redsash' },
    { t: 'talk', who: 'shirt', stage: 1, label: 'Find the man in the shirt', says: 'I\'ve got my hands up! Did he get home? I\'m the one who dug him out. He was breathing. I only had the shirt off him because it was wet, and then there was never a good moment.\n\nThere\'s more of us who\'d go back tonight. They don\'t believe that anybody would have them.' },
    { t: 'talk', who: 'shirt', stage: 2, or: 'shirt', mark: 'in', label: 'Send them home', say: 'Give me the shirt. I\'ll show it to them.', says: 'They don\'t listen until they\'re on their knees. Then hold it up. They all know whose it is.\n\nAnd say there\'s stew. Is there stew?' },
    { t: 'talk', who: 'shirt', stage: 2, or: 'shirt', mark: 'out', label: 'Send him home, and finish it', say: 'You go home. The others have burnt too many carts.', says: 'They have. I held the horses.\n\nThen I\'ll take it back to him. I\'ll iron it first.' },
    { t: 'useOn', stage: 3, given: 'in', tool: 'Vane\'s Shirt', doing: 'Holding up the shirt', enemies: ['cutthroat', 'poacher'], when: 'weak', count: 4, label: 'Shown the shirt', area: 'redsash', leaves: { to: 'vane', says: ['Is that HIS?', 'Is there really stew?', 'I never liked the sash.', 'He\'s ALIVE?', 'Which way\'s home from here?'] } },
    { t: 'kill', stage: 3, given: 'out', enemies: ['cutthroat', 'poacher'], count: 6, label: 'Redsash bandits slain', area: 'redsash' },
  ],
  ends: {
    in: { done: 'Four of them, up the road in a row, with their hands on their heads. They asked if it was true about the stew.\n\nMy lads didn\'t say a word. Then one of them moved up on the bench.', cheers: 'I let him keep the shirt! It\'s a terrible shirt!' },
    out: { done: 'No carts burning this morning. The lads noticed.\n\nHe came in by himself, with my shirt over his arm. Ironed. I said, "Where\'s the rest of you?" and he sat down, and did up all the buttons.', cheers: 'He did it with a hot stone! There isn\'t a crease in it!' },
  },
  pay: { gear: { slot: 'weapon', ilvl: 7, rarity: 'uncommon' } },
});
tale('signal', 5, 'One Puff for a Man', 'vane', {
  weight: 1.3, minLevel: 4, after: ['sashes'],
  text: 'See that smoke? East, over the lake. It goes up once when one of mine goes out for wood, and twice for two. That\'s eleven men I\'ve buried off a bonfire.\n\nGo and see who\'s so good at it.',
  calls: 'And mind the big fellow with the lantern! He\'s counted you already!',
  wait: 'Don\'t creep. They had you before you were out of the gate.',
  done: 'It\'s been out since noon. I sent six for water, in a row, whistling.',
  goals: [
    { t: 'talk', who: 'nat', label: 'Find whoever makes the smoke', says: 'You\'re in my draught! Look at that one. Round as a plate. Thirty years I did chimneys, and nobody ever looked up.\n\nOne for a man, two for two. They tell me when. I never asked what for. What IS it for?' },
    { t: 'talk', who: 'nat', stage: 1, or: 'nat', mark: 'out', label: 'Tell him, and put it out', say: 'It\'s for shooting them. Eleven, so far.', says: 'Eleven. I did eleven.\n\nThey were good ones, too. Kick it out. Go on. They\'ll all come up to see why. I\'ll stand in the way, I\'m wide enough.' },
    { t: 'talk', who: 'nat', stage: 1, or: 'nat', mark: 'forty', label: 'Tell him, and ask for forty', say: 'It\'s for shooting them. Could you do me forty?', says: 'Shooting them.\n\nForty. In a row. That\'s never been done. It won\'t hold its shape dry, I\'d want damp bracken, there\'s some down behind the rocks. And stand well back. It\'s going to be beautiful.' },
    { t: 'defend', thing: 'signal_fire', stage: 2, given: 'out', waves: [['levyman', 'levy_bow'], ['levyman', 'levy_bow', 'levyman']], level: 5, label: 'The fire kept out', area: 'lookout' },
    { t: 'use', thing: 'damp_bracken', stage: 2, given: 'forty', count: 3, label: 'Damp bracken for the fire', area: 'lookout' },
  ],
  ends: {
    out: { done: 'It\'s been out since noon. I sent six for water, in a row, whistling.\n\nA wide sort of man came by, with soot on him. He stopped at the graves, and he counted them. Then he went on, and he left his hat.', cheers: 'It\'s a good hat! I don\'t know what to do with it!' },
    forty: { done: 'Forty! I stood on the wall and watched that whole hill run. I\'ve got twenty-three. I went and counted them again, in case.\n\nHe\'s in the yard. He wants to know who does our chimney. Nobody does our chimney.', cheers: 'Soup\'s on! Look at that! He\'s done a SPOON!' },
  },
  pay: { gear: { slot: 'shoulders', ilvl: 6, rarity: 'uncommon' } },
});
tale('code', 5, 'Long, Short, Short, Long', 'quillon', {
  minLevel: 5, after: ['assessor', 'north'],
  text: 'Don\'t touch that. Smoke is a language, and one goes up from that hill every evening at six, long, short, short, long, with nobody on the road at all.\n\nFour leaves of their book, please.',
  calls: 'It\'s sewn into their collars! I dislike not knowing what\'s being said about me!',
  wait: 'I said "about me". I don\'t know why I said that. It\'s only a feeling.',
  done: 'Long, short, short, long. Here we are. "Tower, south-west corner. One light. Still awake." Every evening. For a year.',
  cheers: 'I haven\'t had anybody to play against since I lost the other tower.',
  goals: [{ t: 'collect', from: ['levyman', 'levy_bow', 'grole'], chance: 0.5, count: 4, label: 'Leaves of the signal book', area: 'lookout' }], pay: { goods: { might: 2, potion: 2 } },
});
tale('grole', 5, 'Good Eyes', 'tamsin', {
  weight: 1.5, hard: true, minLevel: 5, after: ['signal'],
  text: 'Somebody\'s been looking at me. Big fellow, on the hill over the lake, with a lantern he doesn\'t need. He was counting, and I was in it.',
  calls: 'You walk like a cart! He\'ll be so busy counting you that he\'ll forget to do anything!',
  wait: 'Go straight at him. Make a noise. You\'re good at that.',
  done: 'What number were you?\n\n"One." Out loud. Well, he was right.',
  cheers: 'I lay in the same grass last night. Nobody there. I didn\'t like it as much as I\'d thought.',
  goals: [{ t: 'kill', enemies: ['grole'], count: 1, label: 'Lantern-Sergeant Grole slain', area: 'lookout' }], pay: { gear: { slot: 'weapon', ilvl: 7, rarity: 'uncommon' } },
});
tale('stolen', 6, 'Return to Sender', 'vane', {
  after: ['orders'],
  text: 'Every cart that took this road since autumn has ended up over the rim, north of the Redsash, under grey flags, with our blankets in a heap.\n\nTake back six crates.',
  calls: 'There are children in Larkwell sleeping two to a sack! Look by the fires!',
  wait: 'East to the Redsash, and then follow the ruts. By the fires. They sit on the good ones.',
  done: 'Blankets. Medicine. This one\'s got a dress in it, with a note pinned on. I\'ll take that one down myself.',
  cheers: 'She\'ll want to know what happened to him.',
  goals: [{ t: 'use', thing: 'stolen_crate', count: 6, label: 'Crates recovered', area: 'wagonroad' }], pay: { goods: { potion: 3, might: 1 }, gear: { slot: 'ring', ilvl: 7, rarity: 'uncommon' } },
});
tale('deserter', 6, 'A Square Fire', 'vane', {
  weight: 0.7, minLevel: 5, after: ['signal'], ender: 'luddock',
  text: 'There\'s a fire at Highfold. It\'s small, and it\'s square, and it goes out at ten. That\'s a soldier\'s fire, and he isn\'t one of ours.\n\nI\'ve seen my lads looking at the rope.',
  calls: 'Up the castle road, then west over the moor! Be quicker than my lads!',
  wait: 'If he salutes, he\'s theirs. Ours stopped that in October.',
  done: 'Luddock, Third Levy, number four-one-one!\n\nIs it you they\'ve sent? Can I get my boots on? You\'re not one of theirs.',
  cheers: 'Eleven days without the whistle. I\'ve slept like a baby.',
  goals: [{ t: 'talk', label: 'Find whoever is at Highfold' }],
});
tale('levy', 6, 'Four-One-One', 'luddock', {
  weight: 1.4, minLevel: 5, after: ['deserter'], ender: 'vane',
  text: 'I was a cooper. I never did any harm. That\'s not true. I held the lamp. When they empty a house, somebody\'s got to hold the lamp.\n\nI know where the wagons go.',
  calls: 'Would you go in front? I\'m used to there being somebody in front.',
  wait: 'Are we going now? Do I march, or do I just walk? I don\'t mind which. I\'d only like to know.',
  done: 'He saluted me. My lads were going to hang him, up until about supper. Then he told them how he\'d held the lamp, and after a bit somebody gave him a blanket.',
  cheers: 'I don\'t suppose there\'s one of us who hasn\'t held a lamp.',
  goals: [{ t: 'escort', who: 'luddock', to: 'northwatch', waves: [['levyman', 'levyman'], ['levyman', 'levy_bow'], ['levyman', 'levyman', 'levy_bow']], level: 6, label: 'Luddock brought to Northwatch', says: 'That\'s a gate. That\'s a real gate, with people inside. Luddock, Third Levy, sir. Formerly. I\'ve come to be shouted at.' }], pay: { gear: { slot: 'hands', ilvl: 7, rarity: 'uncommon' } },
});
tale('orders', 6, 'Somebody Pays Them', 'vane', {
  after: ['sashes'], ender: 'hobb',
  text: 'A deserter doesn\'t buy new boots. Somebody\'s paying them, and whoever pays gives orders along with the coin.\n\nIt comes down the road from the rim. Find who carries it, and take whatever\'s written to Hobb.',
  calls: 'Not to me! I\'d march up there, and then there\'d be nobody on this road at all!',
  wait: 'Past the hold, to the east, where the road turns up to the rim. He sits down there for his bread. Nobody\'s ever stopped him. He looks so harmless.',
  done: 'Give it here. "Hold the road until the King has risen. Let no priest pass north." There\'s been no king here in two hundred years.',
  goals: [
    { t: 'talk', who: 'wilf', label: 'Find who carries the money', says: 'Wilf Halfpenny, Carries It! That\'s the bag, and that\'s the letter that goes with it. I can\'t read, as it happens. What does it say?\n\n"Hold the road until the King has risen. Let no priest pass north."\n\nOh. But Cassian comes by here of an evening. He gives me half his bread.' },
    { t: 'talk', who: 'wilf', stage: 1, or: 'wilf', mark: 'bag', label: 'Stop the money', say: 'Then this is as far as it goes. Sit on the bag.', says: 'On the bag. Right. I\'m good at sitting.\n\nOnly they can see the road from up there. And it\'s pay day.' },
    { t: 'talk', who: 'wilf', stage: 1, or: 'wilf', mark: 'on', label: 'Send him on, to count them', say: 'Carry on, as if you\'d never met me. And count them for us.', says: 'Count them? I can count! Nobody\'s ever asked.\n\nOnly there\'s some up there who look at everybody twice. If they saw my lips move.' },
    { t: 'defend', thing: 'pay_bag', stage: 2, given: 'bag', waves: [['poacher'], ['cutthroat', 'poacher']], level: 6, label: 'Nobody gets paid', area: 'redsash' },
    { t: 'kill', stage: 2, given: 'on', enemies: ['cutthroat', 'poacher'], count: 3, label: 'Those who look at everybody twice', area: 'redsash' },
  ],
  ends: {
    bag: { done: 'Give it here. "Until the King has risen." There\'s been no king here in two hundred years.\n\nAnd Vane writes that his lads have been paid. By the enemy, up to Michaelmas. He wants to know whom to thank.', cheers: 'I walked past that castle as a boy. The door was warm.' },
    on: { done: 'Give it here. "Until the King has risen." There\'s been no king here in two hundred years.\n\nAnd this came down with the bread. It\'s knots, in a bit of string. Thirty-one of them, and one with a bow on. That\'ll be Rusk.', cheers: 'I walked past that castle as a boy. The door was warm.' },
  },
  pay: { gear: { slot: 'chest', ilvl: 7, rarity: 'uncommon' } },
});
tale('rusk', 7, 'The Captain\'s Price', 'hobb', {
  weight: 1.7, hard: true, after: ['orders', 'stolen'],
  text: 'I knew Rusk. He gave me his share the winter we ate the horses. He\'s at the foot of that tower now, taking money to let something wake up.',
  calls: 'He\'ll come at you in a straight line, very fast! Be beside the line!',
  wait: 'I\'m not asking you to like it. I\'m asking you because I can\'t.',
  done: 'His sash. Leave it there on the table. No, leave it. He won it off me at dice. I don\'t want it in the house.',
  goals: [{ t: 'kill', enemies: ['rusk'], count: 1, label: 'Captain Rusk slain', area: 'redsash' }], pay: { gear: { slot: 'weapon', ilvl: 8, rarity: 'rare' } },
});
tale('receipts', 7, 'Never a Penny Out', 'vane', {
  weight: 1.8, hard: true, minLevel: 6, after: ['levy', 'stolen', 'tallowick'], ender: 'dunn',
  text: 'They pay by the head. There\'s a man in that camp called Dole who counts out the money and writes a receipt, and the wagons go over the rim with their tailgates nailed.\n\nI want the receipts.',
  calls: 'And I want him to stop!',
  wait: 'The box is by his tent. Get him away from it first. He\'d follow you a mile for a farthing.',
  done: 'Read it to me.\n\n"Quarrymen, nineteen, sound. Delivered to Hollowdown, at four silver."\n\nI stood in all those kitchens, and I told them.',
  cheers: 'Read me the names.',
  goals: [{ t: 'kill', enemies: ['dole'], count: 1, label: 'Paymaster Dole slain', area: 'wagonroad' }, { t: 'use', thing: 'strongbox', count: 1, label: 'Receipts taken', area: 'wagonroad' }], pay: { gear: { slot: 'chest', ilvl: 9, rarity: 'rare' } },
});

// ── The dead ────────────────────────────────────────────────────────────────────
tale('barrows', 6, 'An Evening Service', 'vane', {
  weight: 0.6, minLevel: 5, after: ['north'], ender: 'cassian',
  text: 'There\'s a monk who says a prayer for the dead out at the Barrowfield every night. My sentry likes it. Last night he heard the answer, from a great many people.',
  calls: 'East, past the Redsash! Bring me him, or whatever\'s wearing his robe!',
  wait: 'Follow the road east, past the bandits. Look for one small fire.',
  done: 'Leave? There are forty rows of them and I\'m the last one who knows the names.',
  cheers: 'Stand with your back to the fire a while, and tell me what\'s behind me.',
  goals: [{ t: 'talk', label: 'Find Brother Cassian at the Barrowfield' }],
});
tale('bones', 6, 'Lie Down Again', 'cassian', {
  after: ['barrows'], weight: 1.2,
  text: 'They weren\'t wicked. Farmers, most of them. I say the words and they lie down, and an hour later they\'re up again, every one, all together.\n\nSomething calls them. Lay five of them down, and then go and listen.',
  calls: 'If you can, be kind. They still flinch.',
  wait: 'When one lifts its blade over its head, step aside. And when it\'s quiet, listen. It\'s a sort of a scraping.',
  done: 'So that\'s who it was. We only ever had him down as Cook.',
  goals: [
    { t: 'kill', enemies: ['skeleton', 'wight', 'barrow_guard'], count: 5, label: 'Restless dead laid down', area: 'barrowfield' },
    { t: 'talk', who: 'cook', stage: 1, label: 'Find out what calls them', says: 'He has a ladle, and an apron, and not much else. He\'s scraping round a pot with nothing in it.\n\n"Two hundred years I\'ve kept it warm," he says. "Forty rows, and not one of them\'s been in. They get up. I hear them get up. And then nobody comes."' },
    { t: 'talk', who: 'cook', stage: 2, or: 'cook', mark: 'supper', label: 'Say that supper is ready', say: 'It\'s ready. Call them in.', says: '"Is it?" He looks into the pot for a long time. "It is," he says.\n\nHe straightens his apron. "You\'d better do the banging. I haven\'t the wrists. And mind the captains, they never did let anybody eat."' },
    { t: 'talk', who: 'cook', stage: 2, or: 'cook', mark: 'ladle', label: 'Tell him that he can stop', say: 'You can put the ladle down. The harvest\'s in.', says: '"Is it?" he says. "Nobody told the kitchen."\n\nHe holds the ladle out to you, handle first. Then he looks about for somewhere to lie down that isn\'t in anybody\'s way.' },
    { t: 'defend', thing: 'supper_pot', stage: 3, given: 'supper', waves: [['wight'], ['skeleton', 'wight'], ['wight', 'wight']], level: 6, label: 'Bang on the pot, and keep the captains off', area: 'barrowfield' },
    { t: 'kill', stage: 3, given: 'ladle', enemies: ['skeleton', 'wight', 'barrow_guard'], count: 5, label: 'Those still waiting, laid down', area: 'barrowfield' },
  ],
  ends: {
    supper: { done: 'I was in the middle of a line, and every one of them got up and walked out on me.\n\nAll this time I\'ve been forgiving them. They didn\'t want to be forgiven. They wanted their supper.', cheers: 'What was in it? No. Don\'t tell me.' },
    ladle: { done: 'His ladle. We only ever had him down as Cook. I looked for his name once, for a whole winter.\n\nI\'ll put it in with him. The others lay down by themselves, did they? They\'ll have stopped smelling it.', cheers: 'I\'ve written "Cook" again. I\'ve written it larger.' },
  },
  pay: { gear: { slot: 'head', ilvl: 8, rarity: 'uncommon' } },
});
tale('words', 6, 'The Words', 'cassian', {
  after: ['barrows'],
  text: 'They\'re not all here. The rest fell on the roads and in the woods, and somebody put a stone on them and went home.\n\nSay it so they\'ll believe it. "Rest. The harvest is in."',
  calls: 'It wasn\'t. It rotted in the fields. Say it anyway.',
  wait: 'Rest. The harvest is in.',
  done: 'I felt it, every time. Like a door being closed in another part of the house. Seven quiet.',
  goals: [{ t: 'use', thing: 'restless_grave', count: 7, label: 'Graves calmed', area: 'barrowfield' }], pay: { gear: { slot: 'ring', ilvl: 8, rarity: 'uncommon' } },
});
tale('crown', 7, 'A Crown in Pieces', 'cassian', {
  after: ['bones', 'words'],
  text: 'When the last lord of Thornkeep died they broke his crown and buried it with his captains, one piece each, nailed through the hand.\n\nThe captains have walked home. Bring me four pieces.',
  calls: 'Without them he\'s only a voice. I\'ve grown almost used to the voice.',
  wait: 'It\'s cold, even through a glove. You\'ll know it. It\'ll know you.',
  done: 'All four. Listen. I\'ve had him in my ear since harvest and he\'s stopped.',
  cheers: 'I don\'t think he\'s sleeping. I think he heard you come in.',
  goals: [{ t: 'collect', from: ['nailed_captain'], chance: 0.6, count: 4, label: 'Pieces of the crown', area: 'thornkeep' }], pay: { goods: { bark: 2, might: 2, potion: 3 }, gear: { slot: 'legs', ilvl: 8, rarity: 'rare' } },
});
tale('king', 8, 'The Hollow King', 'cassian', {
  weight: 2.4, hard: true, minLevel: 6, after: ['crown'], ender: 'alda',
  text: 'He\'s in his chair up there, with a hole where they took his heart out to be sure. He\'ll go on sending until there\'s nobody between him and Larkwell.\n\nWhen it\'s done don\'t tell me. Tell the Reeve, she keeps the book.',
  calls: 'When he begins to speak, don\'t let him finish! When the thorns come, stand right beside him!',
  wait: 'He was a man once. Remember it on the way there, and forget it at the door.',
  done: '"Thornkeep, last lord of." My grandmother left that line open, and my mother, and I\'ve had the pen in my hand for forty years.\n\nThere.',
  cheers: 'It looks smaller than I thought it would.',
  goals: [{ t: 'kill', enemies: ['hollow_king'], count: 1, label: 'The Hollow King slain', area: 'thornkeep' }], pay: { gear: { slot: 'weapon', ilvl: 10, rarity: 'epic' } },
});
tale('road', 6, 'The Dawnhold Road', 'alda', {
  weight: 0.8, minLevel: 5, after: ['north', 'warden'], ender: 'bram',
  text: 'You\'re going to outgrow us. I\'ve seen the look before.\n\nPast the east gate the road runs to Dawnhold, where whole towns are built in a season and burned in a night. They need you more than we do.',
  calls: 'Tell Bram that Larkwell pays! There\'s no hurry! I mean that!',
  wait: 'East gate, then keep walking until the walls. There\'s no hurry. I mean that.',
  done: 'Larkwell pays, does it? That\'d be a first. Climb up whenever you\'re ready. I drive back as well, though I\'ve not had much call for it.',
  goals: [{ t: 'talk', label: 'Find Carter Bram on the Dawnhold Road' }], pay: { goods: { stew: 4, potion: 2 } },
});
tale('nineteen', 8, 'Nineteen Kitchens', 'dunn', {
  minLevel: 7, after: ['receipts'], ender: 'hollowdown:garrod',
  text: 'I\'ve been round again. The same nineteen kitchens.\n\nIt\'s Hollowdown they were taken to, and there\'s a woman by the milestone there who writes down whatever comes by. Take her the list.',
  calls: 'Nineteen men, grey with stone! You can\'t hide a quarryman! They sing!',
  wait: 'Out by the east road, and tell Bram that I sent you. Take that list, I\'ve got another. I\'ve got it by heart.',
  done: 'Five weeks back, at night. "Two wagons, nailed. Singing." I thought that it was drink. They went down the Wethercross road, and they\'ve not come back up it.',
  cheers: 'Write to the old man. Tell him that they were in tune.',
  goals: [{ t: 'talk', label: 'Take the list to the milestone in Hollowdown' }], pay: { goods: { stew: 4, potion: 3 }, gear: { slot: 'feet', ilvl: 10, rarity: 'rare' } },
});

export const VALE_TALES: readonly TaleDef[] = list;

/** Which world somebody lives in: the regions' people carry their region in their name. */
export const worldOf = (person: string): 'continent' | 'briarvale' => (person.includes(':') ? 'continent' : 'briarvale');
/** Told in one world, wanted to be heard in the other: until then it goes on in both, for one has to get there. */
export const leavesHome = (t: Pick<TaleDef, 'region' | 'ender'>, ready: boolean, c: ClassId): boolean => ready && worldOf(enderOf(t as TaleDef, c)) !== (t.region ? 'continent' : 'briarvale');
