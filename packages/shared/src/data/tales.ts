import { enderOf, type TaleDef } from '../realm/tale.ts';
import { HORSES, RIDE, STEEDS } from '../riding.ts';
import type { ClassId } from './types.ts';

/** The quests of Briarvale. What a quest is stands in realm/tale.ts; how other countries tell theirs, in docs/content.md. */
const list: TaleDef[] = [];
type Rest = Omit<TaleDef, 'id' | 'kind' | 'name' | 'region' | 'giver' | 'ender' | 'level' | 'minLevel' | 'after' | 'rewards'> & { ender?: TaleDef['ender']; after?: string[]; minLevel?: number; pay?: Omit<TaleDef['rewards'], 'xp' | 'coins'>; weight?: number };
/**
 * How much of what such work pays elsewhere it pays here. In the south one goes up quickly; from five on more than half of
 * all quests are still to come, and nobody is to be past a place before he gets there (measured with tests/bots/valeHour.ts).
 */
const SHARE = [1, 1, 1, 0.9, 0.75, 0.66, 0.7, 0.7, 0.8, 0.68, 0.35] as const;
/** What work for somebody of this level is worth in Briarvale; what happens by itself goes by it as well (server world/vale/pieces). */
export const valeWork = (level: number): number => (110 + 115 * level) * SHARE[Math.min(level, SHARE.length - 1)]!;
/** Experience and coin follow from the level, so that sixty quests stay in proportion. */
function tale(id: string, level: number, name: string, giver: TaleDef['giver'], r: Rest): void {
  const w = r.weight ?? 1;
  list.push({
    id: `tale:${id}`, kind: 'tale', name, region: null, giver, ender: r.ender ?? giver, level, minLevel: r.minLevel ?? Math.max(1, level - (r.page ? 2 : 1)), after: (r.after ?? []).map((a): `tale:${string}` => `tale:${a}`),
    text: r.text, wait: r.wait, done: r.done, ...(r.calls ? { calls: r.calls } : {}), ...(r.cheers ? { cheers: r.cheers } : {}), ...(r.ends ? { ends: r.ends } : {}), goals: r.goals, ...(r.classId ? { classId: r.classId } : {}), ...(r.hard ? { hard: true } : {}), ...(r.page ? { page: r.page } : {}),
    rewards: { xp: Math.round((valeWork(level) * w) / 5) * 5, coins: Math.round((9 + 11 * level + 1.6 * level * level) * w), ...r.pay },
  });
}

// ── First steps ─────────────────────────────────────────────────────────────────
tale('welcome', 1, 'A New Name in the Ledger', 'alda', {
  weight: 0.25, ender: 'hobb',
  text: 'Put your name there, under the others. The ones with a line through them won\'t be needing theirs.\n\nThen go and see Sergeant Hobb.',
  calls: 'Up by the fountain! He needs somebody with both boots!\n\nWhen you\'ve learnt something, come back to me!',
  wait: 'Hobb\'s just north of the fountain. If he\'s asleep on his feet, wake him gently.',
  done: 'So Alda\'s still writing names. I\'d begun to think we\'d run out of ink before we ran out of trouble.',
  goals: [{ t: 'talk', label: 'Speak with Sergeant Hobb' }],
});
tale('lesson', 1, 'Ask Somebody Who Knows', 'hobb', {
  weight: 0.3, after: ['welcome'], ender: { warrior: 'ysolde', mage: 'quillon', ranger: 'tamsin' },
  text: 'The last three I sent out had courage. We found two of them.\n\nSo you\'ll see your trainer first.',
  calls: 'Dame Ysolde, by the east road! Quillon has the tower! Tamsin\'s behind the inn!',
  wait: 'Your trainer. I\'d rather bury you later than tomorrow.',
  done: 'You know two things and do both of them badly. That\'s more than most bring.',
  goals: [{ t: 'talk', label: 'Speak with your class trainer' }], pay: { lesson: true, goods: { potion: 2, bread: 4 } },
});
// Each trainer has a straw man of their own (vale/straw.ts), and an opinion of him.
const drill = (classId: ClassId, giver: TaleDef['giver'], name: string, label: string, text: string, calls: string, wait: string, done: string, cheers: string): void =>
  tale(`drill_${classId}`, 1, name, giver, { classId, weight: 0.35, after: ['lesson'], text, calls, wait, done, cheers, goals: [{ t: 'kill', enemies: ['straw_man'], count: 1, label, area: 'larkwell' }], pay: { gear: { slot: 'weapon', ilvl: 3, rarity: 'uncommon' } } });
drill('warrior', 'ysolde', 'He Does Not Hit Back', 'Knock the straw out of him',
  'The first one\'s free. That\'s a shield, and it isn\'t for hiding behind.\n\nShow me, on him. He\'s stuffed with straw and he\'s still won more than you have.', 'Not so close to the rack! I\'ve got to put that back!',
  'He\'s beside the weapon rack. He hasn\'t moved. He\'s very disciplined.',
  'You shut your eyes. Everybody does, the first time.\n\nTake a proper one. He won\'t be back for it.', 'And keep the elbow in!');
drill('mage', 'quillon', 'He Has Never Complained', 'Set about the straw man',
  'The first one\'s free. It\'s the second that people regret.\n\nThere\'s a straw man by the door. He\'s been on fire eleven times, and he has never once complained.', 'Mind the window! And the other window!',
  'By the door. From a little further off than that, if you would.',
  'Hm. He\'s lost the hat. That was a good hat.\n\nTake this, it belonged to somebody with ambitions.', 'Do come back! If you can!');
drill('ranger', 'tamsin', 'Gerald', 'Put an arrow in Gerald, and then some more',
  'First one\'s free. Dip it, don\'t lick it.\n\nThat\'s Gerald. Put one in him and count to six, and don\'t talk while you\'re counting.', 'You\'re breathing like a cow!',
  'By the butts. The one with the face.',
  'He\'d be dead by now, if he\'d ever been alive. Slowly, which is the point.\n\nTake this one, I\'ve got another.', 'Gerald says well done!');
// ── Once round ──────────────────────────────────────────────────────────────────
// The spine of the zone, page by page. Whoever is in charge of a place signs the book and has work of his own; when the most
// of it is done, he turns the page and sends one on. Each page stands with the place it leads to.
tale('farm', 1, 'Once Round: Goldmeadow', 'alda', {
  page: 1, weight: 0.4, after: ['lesson'], ender: 'odo',
  text: 'Everybody new walks the bounds: once round the vale, and at every door you ask who needs help. It\'s how we start heroes. The ones who started with a dragon are on another page.\n\nOdo first, at Goldmeadow.',
  calls: 'Get them to sign! Some of them can!',
  wait: 'West gate, first track on the left. And don\'t run it. My mother ran it, and she never could say afterwards where anything was.',
  done: 'Walking the bounds, are you? Just the one of you. No, I\'m not complaining.',
  cheers: 'There\'s my O!\n\nWatch where you step, they\'ve opened half the field!',
  goals: [{ t: 'talk', label: 'Ask at Goldmeadow who needs help' }],
});
tale('boars', 2, 'Rooting Out Trouble', 'odo', {
  after: ['farm'], minLevel: 1,
  text: 'They were in the family plot first. My father, my brother, turned up like turnips.\n\nThey sleep down in Sowhollow.',
  calls: 'Past the end of my track! They go home before it\'s light, like men coming off a shift!',
  wait: 'Down the track, past the last fence, until you hear snoring. I sleep with the shovel now. I can hear them come by through the wall.',
  done: 'Take this, it was my brother\'s. I\'d sooner see it on somebody breathing.',
  cheers: 'Quiet! Listen to that!',
  goals: [{ t: 'kill', enemies: ['boar'], count: 6, label: 'Briar Boars slain', area: 'sowhollow' }], pay: { gear: { slot: 'chest', ilvl: 2, rarity: 'common' } },
});
tale('seed', 2, 'Next Year\'s Bread', 'marta', {
  after: ['farm'], minLevel: 1,
  text: 'Odo ran when they came. I don\'t blame him for running, I blame him for dropping the seed.\n\nThat\'s next year, lying out there.',
  calls: 'Six sacks! If the boars don\'t get it the rain will!',
  wait: 'Brown sacks, wherever he let go of them. Follow the trampled rows.',
  done: 'Six. Two of them wet through, but we\'ll dry them on the stove and say nothing to anybody.',
  cheers: 'Eat something before you go!',
  goals: [{ t: 'use', thing: 'seed_sack', count: 6, label: 'Seed sacks recovered', area: 'goldmeadow' }], pay: { goods: { bread: 5 }, gear: { slot: 'hands', ilvl: 2, rarity: 'common' } },
});
// Not before one has been to a trainer: whoever is new should see one golden mark in the square, and not two.
tale('hens', 1, 'What the Fox Left', 'pip', {
  weight: 0.7, after: ['lesson'], ender: 'marta',
  text: 'I was meant to watch the hens. Then something came under the door and I watched it.\n\nFour got out alive.',
  calls: 'They\'re in the wheat! I don\'t go in the wheat any more!',
  wait: 'They go sideways when you run at them. I would too.',
  done: 'He\'s seven. I\'d have watched it, too.\n\nTake this. It came up with the turnips. There was a hand on it.',
  cheers: 'That one\'s lost an eye! She\'ll still lay!',
  goals: [{ t: 'use', thing: 'lost_hen', count: 4, label: 'Hens caught', area: 'goldmeadow' }], pay: { gear: { slot: 'ring', ilvl: 2, rarity: 'common' } },
});
tale('sacks', 3, 'Sixteen Sacks', 'marta', {
  minLevel: 2, after: ['seed'],
  text: 'Shut the door. I told the grey men twenty-four sacks. It was forty.\n\nThe rest are in Sowhollow, under the brambles. Are they dry?',
  calls: 'Not a word to Odo. He can\'t lie, it comes out of his ears.',
  wait: 'Put your hand right in. If something in there breathes, that\'s not one of mine.',
  done: 'Dry. They hanged a man at Barrow Cross for nine.',
  cheers: 'Sixteen sacks is forty people until June.\n\nI count them when I can\'t sleep. Not the sacks.',
  goals: [{ t: 'use', thing: 'buried_sack', count: 5, label: 'Sacks found dry', area: 'sowhollow' }], pay: { gear: { slot: 'waist', ilvl: 3, rarity: 'uncommon' } },
});

tale('wax', 3, 'They Have Been at the Wax', 'ambrose', {
  minLevel: 2, after: ['farm'],
  text: 'Lower, please.\n\nSomebody took the wax, and left the honey on the step, like washing. Small feet all round it, and a candle end.',
  calls: 'They\'re still about, in the long grass. Six lumps. Quietly.',
  wait: 'It\'s yellow, and it smells of June. Theirs smells of something else. You\'ll know which is which.',
  done: 'Put your hand there. They won\'t mind it now.',
  cheers: 'Look, they\'re coming out to see!\n\nMy wife used to do the telling. Then I had to come out here and tell them about her.',
  goals: [{ t: 'collect', from: ['burrowkin'], chance: 0.7, count: 5, label: 'Lumps of beeswax', area: 'hives' }], pay: { goods: { potion: 2, swift: 1 } },
});

// ── Cobb's Orchard ──────────────────────────────────────────────────────────────
tale('bees', 3, 'Once Round: The Orchard', 'odo', {
  page: 2, minLevel: 2, after: ['boars', 'seed'], ender: 'dilys',
  text: 'Dilys Cobb\'s next in the book. Apples, and five husbands, all of them under the trees.\n\nShe wants bees. Go round by Ambrose Fell, and carry her some.',
  calls: 'Over the hill, behind the hollow! Say it\'s for Harold! He did like Harold!',
  wait: 'They come in a basket with a cloth on. Walk, don\'t trot. They know a trot when they feel one.',
  done: 'Harold, you\'ve got visitors.\n\nThere, dear. I\'ve signed for all six of us.',
  cheers: 'He went up the hill to ask those grey people for his cart back. They gave him a receipt for it.',
  goals: [{ t: 'talk', who: 'ambrose', label: 'Ask Ambrose Fell for a swarm', says: 'For Dilys? For Harold? Yes. That\'s wax, and that\'s my thumb.\n\nTake the basket. If it starts to sound like a kettle, stand still, and tell them something nice.' }, { t: 'talk', label: 'Carry the basket to Dilys Cobb' }], pay: { goods: { stew: 2 }, gear: { slot: 'back', ilvl: 4, rarity: 'common' } },
});
tale('windfalls', 3, 'Windfalls', 'dilys', {
  minLevel: 2, after: ['bees'],
  text: 'They\'ve been at the windfalls, and they\'re drunk, dear. They\'ve been through Edwin twice, and Edwin never could stand singing.\n\nThe goats are sober. They only want the washing.',
  calls: 'They lean! Hit the side they\'re leaning on!',
  wait: 'Up and down the rows. You\'ll hear them first. One of them\'s got a favourite.',
  done: 'Have his hat, dear. He\'s not wearing it. There\'s a tree in the way.',
  cheers: 'That\'s Edwin settled!\n\nIt suits you! It never suited Edwin!',
  goals: [{ t: 'kill', enemies: ['boar'], count: 3, label: 'Boars, none of them sober', area: 'orchard' }, { t: 'kill', enemies: ['orchard_goat'], count: 2, label: 'Goats, full of shirt', area: 'orchard' }], pay: { gear: { slot: 'head', ilvl: 4, rarity: 'uncommon' } },
});

// ── The bounds, half way ────────────────────────────────────────────────────────
tale('half', 5, 'Once Round: Half Way', 'hesk', {
  page: 5, weight: 0.8, after: ['nets', 'lamps'], ender: 'alda',
  text: 'That\'s my name, and hers under it. Hers is bigger.\n\nTake it home to Alda. She likes to see who\'s still writing.',
  calls: 'And tell Posy it\'s smoked! She\'ll say that she wanted fresh!',
  wait: 'Back along the lake road, and in by the east gate. You\'ve earned a chair.',
  done: 'Good. That was the kind half. Sit down before I show you the other one.',
  cheers: 'Odo\'s O! And that\'s Ambrose\'s thumb!',
  goals: [{ t: 'talk', label: 'Bring the book home to Alda' }], pay: { goods: { stew: 3 }, gear: { slot: 'shoulders', ilvl: 6, rarity: 'uncommon' } },
});
tale('assessor', 6, 'A Man With a Table', 'hobb', {
  after: ['half'],
  text: 'There\'s a man by the north road with a table. It\'s got a cloth on it.\n\nBe civil.',
  calls: 'The last town that put one in a sack got another one the week after! And four hundred men!',
  wait: 'Civil. Take your hat off, if you\'ve got one. And count how many pens he has.',
  done: 'Deferred. He said "deferred".',
  cheers: 'I\'ve stood on that wall for four years waiting for them to come over it.\n\nThey\'ve been here the whole time. They\'ve got a TABLE.',
  goals: [{ t: 'talk', who: 'pym', label: 'Ask the man at the table what Larkwell owes', says: 'Larkwell. One tenth of grain, rendered. One tenth of hands, deferred until spring.\n\nDo tell your sergeant. He is one of the hands.' }, { t: 'talk', label: 'Tell Hobb what he said' }], pay: { gear: { slot: 'wrists', ilvl: 6, rarity: 'uncommon' } },
});
tale('short', 6, 'One Short', 'hobb', {
  minLevel: 5, after: ['assessor'],
  text: 'They count themselves every evening, up at the Tithe Post, and nobody eats until it comes out right.\n\nMake it come out wrong.',
  calls: 'They\'ll be out there all night with a lantern! Starting again!',
  wait: 'Up the north road, and west at the table. From the edge. There\'s always one who\'s gone behind a tree.',
  done: 'We could hear them from the wall. Till four in the morning.',
  cheers: 'Counting, then shouting, then from the beginning!\n\nThe lads brought chairs.',
  goals: [{ t: 'kill', enemies: ['levyman', 'levy_bow'], count: 5, label: 'Gone missing from the count', area: 'tithepost' }], pay: { goods: { might: 1, stew: 3 } },
});
tale('crossed_out', 4, 'Three Bowls', 'bet', {
  weight: 0.7, minLevel: 3, ender: 'alda',
  text: 'You saw three bowls. The grey ones take anybody over fifteen. Ned\'s sixteen in May.\n\nThere\'s a woman in Larkwell who writes down who\'s dead.',
  calls: 'Edmund Ashlock. Get her to put a line through it.',
  wait: 'She\'ll not like it. Ask her anyway. If she says no, ask her how old hers were.',
  done: 'Shut the door first.\n\nEdmund. Ashlock. There. "Of a fever."',
  cheers: 'You couldn\'t tell it from the others, could you?\n\nI don\'t care for how easy it was.',
  goals: [{ t: 'talk', label: 'Ask the Reeve to tell a lie' }],
});
tale('roll', 7, 'A Line in Their Book', 'alda', {
  weight: 1.2, after: ['crossed_out', 'assessor'],
  text: 'He\'s dead in my book. He\'s still alive in theirs.\n\nOne line through him, and "fever".',
  calls: 'It\'s in the big tent! And blow on it!\n\nThere\'ll be people in the way who aren\'t clerks!',
  wait: 'Don\'t bring the book away with you. If the book goes, they\'ll come and count again.',
  done: 'Was I in there? No, don\'t tell me.',
  cheers: 'Only whether it was a high number or a low one!\n\nI\'ll send Bet Ashlock a loaf. No note.',
  goals: [{ t: 'use', thing: 'tithe_roll', count: 1, label: 'One line put through it', area: 'tithepost' }, { t: 'kill', enemies: ['levyman', 'levy_bow'], count: 6, label: 'Levymen out of the way', area: 'tithepost' }], pay: { gear: { slot: 'chest', ilvl: 7, rarity: 'uncommon' } },
});

// ── The Southwood ───────────────────────────────────────────────────────────────
tale('trapper', 4, 'Once Round: The Southwood', 'dilys', {
  page: 3, weight: 0.6, minLevel: 2, after: ['bees', 'windfalls'], ender: 'jory',
  text: 'Jory Wick\'s next, dear. He\'s missed two weddings, but he\'s never missed his cider, and it\'s been nine days.\n\nTake him a jug, and the book.',
  calls: 'Along the cart track, and into the trees! If you don\'t find him, drink it yourself!',
  wait: 'East along the track, into the wood. Look for his smoke. No smoke, then look for him.',
  done: 'Nine days, and it\'s Dilys who sends somebody.\n\nWhere do I sign? That\'s blood. It\'ll dry.',
  cheers: 'No, I\'m alive! I\'ve got a fire, and my back to a wall!',
  goals: [{ t: 'talk', label: 'Find Jory Wick in the Southwood' }],
});
tale('wolves', 6, 'Carts Stop Here', 'hobb', {
  after: ['half'], weight: 1.2,
  text: 'There\'s one wagon on the north road the wolves won\'t go near, and nor will my lads.\n\nGo and have a look.',
  calls: 'Pull one and its friends come with it! Choose which one you wake!',
  wait: 'North gate, and on, until the wagon with its load all over the road. Don\'t ask my lads. They go red.',
  done: 'So that\'s what it was. My lads said it was a ghost. Then they said it was a big one.',
  goals: [
    { t: 'kill', enemies: ['road_wolf'], count: 4, label: 'Road Wolves slain', area: 'crossways' },
    { t: 'talk', who: 'dog', stage: 1, label: 'See what is at the wagon', says: 'There\'s a carter in the coat. Nine days, by the look of him.\n\nShe looks at you, and at the stones by the road.' },
    { t: 'defend', thing: 'carters_coat', stage: 2, waves: [['road_wolf'], ['road_wolf', 'road_wolf']], level: 6, label: 'Lay stones over the carter', area: 'crossways' },
    { t: 'talk', who: 'dog', stage: 3, or: 'dog', mark: 'home', label: 'Take her home to Larkwell', say: 'Come on, then. There\'s a sergeant who could do with you.', says: 'She goes round the stones once. Then she looks at you, as if you\'d been keeping everybody waiting.' },
    { t: 'talk', who: 'dog', stage: 3, or: 'dog', mark: 'stays', label: 'Leave her on her road', say: 'Leave her your supper. It\'s her road.', says: 'She eats it with one eye on the bend, and lies down again where the carts come from.' },
    { t: 'escort', who: 'dog', to: 'larkwell', stage: 4, given: 'home', waves: [['road_wolf', 'road_wolf']], level: 6, label: 'Walk her to Larkwell', says: 'Wuff.' },
  ],
  ends: {
    home: { done: 'Sit.\n\nShe\'s sat. That\'s better than I get from the lads.', cheers: 'Nine days, did you say? Then that\'s her number.\n\nWhat does she EAT?' },
    stays: { done: 'That road\'s had nobody on it all year who wasn\'t leaving.', cheers: 'I\'ll send a bone up with the watch!\n\nShe\'s the only post I\'ve got that never asked to be relieved!' },
  },
  pay: { gear: { slot: 'weapon', ilvl: 7, rarity: 'uncommon' } },
});
tale('snares', 4, 'What the Snares Caught', 'jory', {
  after: ['trapper'], minLevel: 3,
  text: 'Six of my snares have gone off with nothing in them. Something\'s been springing them with a stick, to see how they work.',
  calls: 'Press until it clicks! If it doesn\'t click, let go!',
  wait: 'Until it clicks. You\'ll know the other sound when you hear it.',
  done: 'All six, and you can still count them on your own hands.',
  cheers: 'Eat, there\'s trout! I haven\'t had the stomach!',
  goals: [{ t: 'use', thing: 'wolf_snare', count: 6, label: 'Snares reset', area: 'southwood' }], pay: { goods: { trout: 4 }, gear: { slot: 'back', ilvl: 5, rarity: 'uncommon' } },
});
tale('pelts', 4, 'Measured Twice', 'jory', {
  minLevel: 3, after: ['trapper'], ender: 'greta',
  text: 'Greta Ashhand wants wolf. Six hides, and the necks whole. I asked who it was for, and she went on measuring something very small.',
  calls: 'Mind the neck when you cut! It\'s the only piece that turns a blade!',
  wait: 'Six necks, with wolf on them. Then take them in to Greta, by the anvil.',
  done: 'I\'m making them small. The big ones have all got something by now.\n\nThese two are smaller still. Keep them. I\'d only look at them.',
  cheers: 'So he\'s alive, is he? Good!\n\nThat one\'s worn a collar, poor thing.',
  goals: [{ t: 'collect', from: ['wolf'], chance: 0.6, count: 6, label: 'Wolf hides', area: 'southwood' }], pay: { gear: { slot: 'chest', ilvl: 5, rarity: 'uncommon' }, goods: { thin_hide: 2 } },
});
// How one makes something: two hides are left over from the wolves, the nettles grow under the wall, and the bench stands behind her.
tale('gloves', 4, 'Hands Up His Sleeves', 'greta', {
  weight: 0.7, minLevel: 3, after: ['pelts'],
  text: 'There\'s a boy on the north gate with his hands up his sleeves. Wat. He tells you that he\'s sixteen before you\'ve asked him. The watch gloves come up to his elbows, and he can\'t feel the bolt.\n\nYou\'ll make him a pair. I\'ll show you how, and I\'ll keep my hands behind my back.',
  calls: 'Nettles, for the thread! They\'re all along the wall! Nobody\'s had the heart to pull them!',
  wait: 'Four thin hides, and you\'ve two already. Anything young with hair on it. Two armfuls of nettles. Then the bench, behind me.',
  done: 'Turn it over. Hm. That seam will hold, and that one thinks it will.\n\nHe won\'t see it. He\'ll be looking at the bolt. What\'s left over is yours. Make something that fits you.',
  cheers: 'My brother does the iron! You have to shout!',
  goals: [
    { t: 'gather', of: ['thin_hide'], count: 4, label: 'Thin hides', area: 'southwood' }, { t: 'gather', of: ['nettle'], count: 2, label: 'Nettles for thread', area: 'larkwell' },
    { t: 'make', patterns: ['leatherworker:leather_hands'], count: 1, label: 'Make a pair of gloves at Greta\'s bench', area: 'larkwell', who: 'Wat, on the north gate', stage: 1 },
  ], pay: { goods: { thin_hide: 4, nettle: 3 } },
});
tale('greymaw', 5, 'The One That Taught Them', 'jory', {
  weight: 1.5, hard: true, after: ['snares'],
  text: 'I saw him by the old oaks. He looked at the snare, he looked at me, and he put his paw down next to it, very carefully.',
  calls: 'He leaps! Where the ground goes red, don\'t be!',
  wait: 'South-east, as deep as it goes. He\'ll have heard you by the first oak.',
  done: 'So he bled like the others. I\'d wondered.',
  cheers: 'Walk slowly past the trees in that! Let them get a good look!',
  goals: [{ t: 'kill', enemies: ['greymaw'], count: 1, label: 'Greymaw slain', area: 'southwood' }], pay: { gear: { slot: 'legs', ilvl: 6, rarity: 'uncommon' } },
});

// ── Stillmere ───────────────────────────────────────────────────────────────────
tale('lake', 4, 'Once Round: Stillmere', 'jory', {
  page: 4, weight: 0.6, after: ['snares'], ender: 'hesk',
  text: 'Old Hesk\'s next, at the lake. He\'s two carts late with the fish.\n\nGo by the Smoulder, and see whose smoke that is.',
  calls: 'East through the trees! Follow your nose!\n\nHe\'s never late! He\'s only rude!',
  wait: 'East of here for the smoke. Then out to the road, and down to the water. Look at it from a distance first.',
  done: 'I\'ve not had a line in since they took my nephew off the dock. Boglings.',
  cheers: 'You could see the bottom, the year I walked the bounds!',
  goals: [{ t: 'talk', who: 'bet', label: 'See whose smoke it is', says: 'That\'s far enough. It doesn\'t go to the grey ones?\n\nThen I\'ll put a cross. I can write. I\'d sooner nobody knew it.' }, { t: 'talk', label: 'Find Old Hesk at Stillmere' }],
});
tale('boglings', 5, 'What the Lake Dragged In', 'moll', {
  after: ['across'],
  text: 'They sit along here in rows, looking over at his side, the way people wait in church.',
  calls: 'They jump! Don\'t stand where you stood!',
  wait: 'All along here. If you hear laughing, that\'s them, or it\'s me.',
  done: 'There\'s the shore again. Take the fish, he sent far too much of it.',
  goals: [{ t: 'kill', enemies: ['bogling', 'bogling_caller'], count: 6, label: 'Boglings slain', area: 'farshore' }], pay: { goods: { trout: 6 }, gear: { slot: 'waist', ilvl: 6, rarity: 'uncommon' } },
});
tale('nets', 5, 'Cut Loose', 'hesk', {
  after: ['lake'],
  text: 'Four nets, gone over to the far side. My nephew went under with them, and I\'d like to know he\'s not still in one.',
  calls: 'Wade out. It\'s not deep. That\'s what I told him.',
  wait: 'Look for the floats. If one\'s heavy, look before you lift it.',
  done: 'It was here before you were. It came up by the dock, and put down a boot, and went and sat at the end.',
  goals: [
    { t: 'use', thing: 'fishing_net', count: 3, label: 'Nets hauled in', area: 'farshore' },
    { t: 'talk', who: 'boot', stage: 1, label: 'Look into the heavy one', says: 'It\'s one of them, a small one, holding on to a boot with both arms.\n\nIt looks at your knife, and shuts its eyes.' },
    { t: 'talk', who: 'boot', stage: 2, or: 'boot', mark: 'loose', label: 'Cut it loose', say: 'Hold still. This is the sharp side.', says: 'There are others coming along the shore. They can see the knife. They can\'t see what it\'s for.' },
    { t: 'talk', who: 'boot', stage: 2, or: 'boot', mark: 'sack', label: 'Take it to Hesk as it is', say: 'Hesk will want to see you.', says: 'It doesn\'t struggle. It only moves the boot round to the side where you aren\'t.' },
    { t: 'defend', thing: 'heavy_net', stage: 3, given: 'loose', waves: [['bogling'], ['bogling_caller'], ['bogling']], level: 5, label: 'Cut him out, whoever comes', area: 'farshore' },
  ],
  ends: {
    loose: { done: 'It put down a boot by the dock. I greased that boot. So somebody was with him.', cheers: 'I\'d only ever thought of him down there by himself.\n\nIt\'s picked up a net! Not like THAT! Give it here!' },
    sack: { done: 'It won\'t give up his boot. Well. Hold that edge. We\'ll do it slowly.', cheers: 'I\'ve had a knife by the door for one of these.\n\nOff you go! Keep it! It never fitted him anyway.' },
  },
  pay: { gear: { slot: 'neck', ilvl: 6, rarity: 'uncommon' } },
});
tale('across', 5, 'It Washed Up', 'hesk', {
  weight: 0.7, after: ['lake'], ender: 'moll',
  text: 'There\'s a woman stuck on the far side. She had the ferry.\n\nGive her this. Smoked eel, and dry socks.',
  calls: 'Don\'t say it\'s from me! Say it washed up!',
  wait: 'South about, past the reeds, and keep the water on your left. If she asks how I look, say well. Say busy.',
  done: 'Washed up, did it? With the socks rolled in a pair?',
  cheers: 'Thirty years I\'ve been married to that man.\n\nHe\'s got thin. Tell him the eel was dry.',
  goals: [{ t: 'talk', label: 'Find somebody on the Far Shore' }],
});
tale('lamps', 5, 'For the Boats', 'moll', {
  minLevel: 4, after: ['across'], ender: 'hesk',
  text: 'The boglings won\'t have a light, it shows them what they look like.\n\nLight me five. It\'s for the boats.',
  calls: 'I know there aren\'t any boats!',
  wait: 'It\'s for the boats.',
  done: 'She\'s put hers out, look, and lit it again. That\'s "goodnight".',
  cheers: 'We never settled on that. She just started doing it.',
  goals: [{ t: 'use', thing: 'shore_lamp', count: 5, label: 'Lamps lit round the water', area: 'stillmere' }], pay: { goods: { trout: 5, bark: 1 } },
});
tale('well', 5, 'Lake in the Well', 'hesk', {
  after: ['nets'], ender: 'posy',
  text: 'Taste that. No, spit it out, I should have said.\n\nThat\'s Larkwell\'s well. It\'s the ones who talk to water.',
  calls: 'On Tuesday there was a frog in the butter!',
  wait: 'All along this bank, the ones with the sticks. If your boots fill up from the inside, you\'re close. Then tell Posy.',
  done: 'It\'s coming up clear.',
  cheers: 'They let me down that on a rope when I was eight, to fetch the cat!\n\nI never did get her!',
  goals: [{ t: 'kill', enemies: ['bogling_caller'], count: 5, label: 'Tidecallers silenced', area: 'stillmere' }], pay: { goods: { stew: 4, potion: 2 }, gear: { slot: 'hands', ilvl: 6, rarity: 'uncommon' } },
});
tale('mudwallow', 6, 'Drinker of the Lake', 'hesk', {
  weight: 1.5, hard: true, after: ['nets', 'lamps'],
  text: 'They\'re waiting for him. North shore, the size of a barn. Every night they walk something out to him, still kicking.',
  calls: 'When he fills his cheeks, get out from in front of him!',
  wait: 'North shore. You\'ll hear the breathing before you see the eyes.',
  done: 'This came out with the rest. It\'s too good to put back.',
  cheers: 'So that\'s the end of my grandfather\'s story!\n\nDon\'t ask me what else was in him.',
  goals: [{ t: 'kill', enemies: ['mudwallow'], count: 1, label: 'Old Mudwallow slain', area: 'stillmere' }], pay: { gear: { slot: 'weapon', ilvl: 7, rarity: 'uncommon' } },
});

// ── Candlepit Quarry ────────────────────────────────────────────────────────────
tale('quarry', 7, 'Once Round: The Candlepit', 'borin', {
  page: 6, weight: 0.8, after: ['half', 'wolves', 'assessor'], ender: 'dunn',
  text: 'NO COPPER. NO TIN. When I\'m out of door hinges we\'ll be throwing the doors.\n\nForty men went down the Candlepit for me.',
  calls: 'FIND FOREMAN DUNN! ASK HIM WHERE MY MEN ARE!',
  wait: 'WEST GATE. STAY ON THE ROAD. If you\'re falling, you\'ve found it.',
  done: 'He\'ll have to shout louder. There\'s eleven of us.\n\nThat\'s stone dust. It won\'t blot.',
  cheers: 'One morning there were candles in tunnels we hadn\'t dug!',
  goals: [{ t: 'talk', label: 'Find Foreman Dunn at the Candlepit' }],
});
tale('burrowkin', 7, 'Candles in the Dark', 'dunn', {
  after: ['quarry'],
  text: 'Burrowkin. Up to your knee, and always one more than you counted. Their candles are tallow. I didn\'t ask what kind.',
  calls: 'The ones with kegs first, if you like your face!',
  wait: 'Down the ramp. You\'ll smell it. It smells like cooking.',
  done: 'Ten fewer lights. I count them every night, one for each of mine.',
  cheers: 'I\'ve stopped looking for whoever that belonged to.',
  goals: [{ t: 'kill', enemies: ['burrowkin', 'fusetosser'], count: 8, label: 'Burrowkin slain', area: 'candlepit' }], pay: { gear: { slot: 'feet', ilvl: 7, rarity: 'uncommon' } },
});
tale('powder', 7, 'A Short Fuse', 'dunn', {
  after: ['quarry'],
  text: 'They\'ve got our powder. Six kegs, and a hundred candles burning round them.\n\nTake my flask and soak the lot.',
  calls: 'Then I\'ll have only the other things to lie awake over!',
  wait: 'Water on the powder. Slowly, and nowhere near a flame.',
  done: 'And you\'re still the right number of pieces.',
  cheers: 'I think I\'ll just sit here a while!',
  goals: [{ t: 'use', thing: 'powder_keg', count: 6, label: 'Kegs soaked', area: 'candlepit' }], pay: { goods: { potion: 3 }, gear: { slot: 'wrists', ilvl: 7, rarity: 'uncommon' } },
});
tale('wicks', 7, 'What They Burn', 'dunn', {
  after: ['burrowkin'], ender: 'elsbeth',
  text: 'The wicks are spider silk, and the Webwood\'s a long way on short legs.\n\nAsk Elsbeth. Has it been cut, or given?',
  calls: 'Don\'t pull it off them! She\'ll want the ends!',
  wait: 'North up the track until the birds stop. Don\'t pull it off them. Unwind it. Then show Elsbeth the ends.',
  done: 'That\'s not been cut. So they know each other, his lot and mine.',
  cheers: 'Like a butcher and a baker.\n\nI\'d thought it was bad luck, that\'s all.',
  goals: [{ t: 'collect', from: ['spinner'], chance: 0.55, count: 5, label: 'Hanks of silk', area: 'webwood' }], pay: { gear: { slot: 'neck', ilvl: 8, rarity: 'uncommon' } },
});
tale('tallowick', 7, 'Lord of Candles', 'dunn', {
  weight: 1.6, hard: true, after: ['burrowkin', 'powder'],
  text: 'They\'ve crowned one. Tallowick. Candles on his head, lit, and the wax down over his eyes. He\'s stopped needing them.',
  calls: 'If one of my lads calls from behind him, it isn\'t one of my lads!',
  wait: 'At the back of the pit, on top of everything they\'ve taken. It\'s a tall heap.',
  done: 'I saw the light go out. That\'s eleven names for Borin.',
  cheers: 'And twenty-nine I have to go and tell their wives.',
  goals: [{ t: 'kill', enemies: ['tallowick'], count: 1, label: 'Tallowick slain', area: 'candlepit' }], pay: { gear: { slot: 'weapon', ilvl: 8, rarity: 'rare' } },
});

// ── The Webwood ─────────────────────────────────────────────────────────────────
tale('moonpetal', 8, 'Moonpetal', 'elsbeth', {
  after: ['warden'], ender: 'wren',
  text: 'Sister Wren\'s got nineteen on her chapel floor and bandage for six. Moonpetal closes a wound overnight.',
  calls: 'Look up while you\'re picking!',
  wait: 'White, with a blue heart. If it moves, it\'s not the flower.',
  done: 'Eight. That\'s two arms, a leg, and a boy who might see spring.',
  cheers: 'You\'ll be on my floor soon enough, going on like this.',
  goals: [{ t: 'use', thing: 'moonpetal', count: 8, label: 'Moonpetals gathered', area: 'webwood' }], pay: { goods: { potion: 4, bark: 1 } },
});
tale('warden', 7, 'Once Round: The Webwood', 'dunn', {
  page: 7, weight: 0.8, after: ['burrowkin', 'powder'], ender: 'elsbeth',
  text: 'Elsbeth\'s next, up at the wood. Her last bird had a thread round its foot. I broke my pliers on it.',
  calls: 'Up the quarry track! See how much of her is left!',
  wait: 'North, up the track, until the birds stop.',
  done: 'There, signed. I wrote six times. That\'s how many birds I had.',
  cheers: 'Keep low, and look at what they\'ve done to my wood!',
  goals: [{ t: 'talk', label: 'Find Warden Elsbeth at the Webwood' }],
});
tale('birds', 7, 'Once Round: Six Letters', 'elsbeth', {
  page: 8, weight: 1.3, after: ['warden', 'spinners'], ender: 'alda',
  text: 'Six letters I sent to Alda, and the thread brought down every one.\n\nShe\'ll want her post.',
  calls: 'Six white bundles! Mind the ink, he cried on one! He\'s a pigeon, I don\'t know what about!',
  wait: 'South-east, as a bird would go. Look for white where there shouldn\'t be any.',
  done: '"Alda, something\'s hung a deer up." "Don\'t send anybody who\'s afraid of heights."',
  cheers: 'She crossed it out. She put, "Don\'t send anybody." And it never got here. So I did.',
  goals: [{ t: 'use', thing: 'fallen_bird', count: 6, label: 'Letters found on the way to Larkwell', area: 'crossways' }], pay: { gear: { slot: 'ring', ilvl: 8, rarity: 'uncommon' } },
});
tale('spinners', 8, 'Eight Legs Too Many', 'elsbeth', {
  after: ['warden'],
  text: 'I know every spider in this wood. I don\'t know these. They hung my forester up alive.',
  calls: 'They spit to slow you! Break the spit, and they have to come to you!',
  wait: 'Don\'t run in a straight line. The straight lines are theirs.',
  done: 'I\'ve cut the others down. This was on a peg in his hut.',
  goals: [{ t: 'kill', enemies: ['spinner'], count: 10, label: 'Webwood Spinners slain', area: 'webwood' }], pay: { gear: { slot: 'hands', ilvl: 8, rarity: 'uncommon' } },
});
tale('silkmother', 8, 'Heart of the Webwood', 'elsbeth', {
  weight: 1.7, hard: true, after: ['spinners'],
  text: 'So many of them need a mother. I\'ve heard her. She hums. It\'s a tune my forester used to hum.',
  calls: 'The hollow in the south-west! When she\'s hurt her young come out of the walls!',
  wait: 'She already knows where you are. She\'s been plucking the threads since you came up the track.',
  done: 'It\'s stopped. I only noticed the humming when it stopped. This was my mother\'s.',
  goals: [{ t: 'kill', enemies: ['silkmother'], count: 1, label: 'The Silkmother slain', area: 'webwood' }], pay: { gear: { slot: 'trinket', ilvl: 9, rarity: 'rare' } },
});

// ── Northwatch and the Red Sash ─────────────────────────────────────────────────
tale('north', 8, 'Once Round: Northwatch', 'hobb', {
  page: 9, weight: 1, after: ['birds'], ender: 'vane',
  text: 'My corporal had three dozen men in autumn. It\'s two dozen now.\n\nI\'m sending him the best I have, which is a letter and you.',
  calls: 'Until somebody puts a spear to your throat! Then say my name!',
  wait: 'North gate, straight on. Don\'t stop for the wolves, and don\'t stop for anyone who\'s lying in the road.',
  done: 'Reinforcements! With a letter saying there are no reinforcements.',
  cheers: 'Hobb always did hate waste!\n\nStep over him. He\'ll be moved when the ground\'s soft enough.',
  goals: [{ t: 'talk', label: 'Report to Corporal Vane at Northwatch' }], pay: { goods: { stew: 3 } },
});
tale('sashes', 8, 'Red Sashes', 'vane', {
  after: ['north'],
  text: 'They were ours once. They buried me, and one of them kept my shirt.\n\nThin them out. Don\'t put a hole in the shirt.',
  calls: 'When an archer draws a line on the ground, step off the line!',
  wait: 'East of here, round the broken tower. If a patrol waves at you, it isn\'t mine.',
  done: 'No carts burning this morning. The lads noticed.',
  goals: [
    { t: 'kill', enemies: ['cutthroat', 'poacher'], count: 4, label: 'Redsash bandits slain', area: 'redsash' },
    { t: 'talk', who: 'shirt', stage: 1, label: 'Find the man in the shirt', says: 'I dug him out! I only took it because it was wet, and then there was never a good moment.\n\nThere\'s more of us who\'d go back.' },
    { t: 'talk', who: 'shirt', stage: 2, or: 'shirt', mark: 'in', label: 'Send them home', say: 'Give me the shirt. I\'ll show it to them.', says: 'They won\'t listen until they\'re on their knees. Then hold it up.\n\nAnd say there\'s stew. Is there stew?' },
    { t: 'talk', who: 'shirt', stage: 2, or: 'shirt', mark: 'out', label: 'Send him home, and finish it', say: 'You go home. The others have burnt too many carts.', says: 'They have. I held the horses.\n\nI\'ll take it back to him. I\'ll iron it first.' },
    { t: 'useOn', stage: 3, given: 'in', tool: 'Vane\'s Shirt', doing: 'Holding up the shirt', enemies: ['cutthroat', 'poacher'], when: 'weak', count: 4, label: 'Shown the shirt', area: 'redsash', leaves: { to: 'vane', says: ['Is that HIS?', 'Is there really stew?', 'I never liked the sash.', 'He\'s ALIVE?', 'Which way\'s home from here?'] } },
    { t: 'kill', stage: 3, given: 'out', enemies: ['cutthroat', 'poacher'], count: 6, label: 'Redsash bandits slain', area: 'redsash' },
  ],
  ends: {
    in: { done: 'Four of them. Nobody said a word. Then one of my lads moved up on the bench.', cheers: 'They asked if it was true about the stew!\n\nI let him keep the shirt! It\'s a terrible shirt!' },
    out: { done: 'He brought my shirt. I said, "Where\'s the rest of you?" and he did up all the buttons.', cheers: 'He did it with a hot stone! There isn\'t a crease in it!' },
  },
  pay: { gear: { slot: 'weapon', ilvl: 9, rarity: 'uncommon' } },
});
tale('signal', 9, 'One Puff for a Man', 'vane', {
  weight: 1.3, after: ['sashes'],
  text: 'See that smoke? One puff for one of mine, two for two. I\'ve buried eleven.\n\nGo and see who\'s so good at it.',
  calls: 'And mind the big fellow with the lantern! He\'s counted you already!',
  wait: 'Don\'t creep. They had you before you were out of the gate.',
  done: 'It\'s been out since noon. I sent six for water, in a row, whistling.',
  goals: [
    { t: 'talk', who: 'nat', label: 'Find whoever makes the smoke', says: 'Round as a plate! Thirty years I did chimneys, and nobody ever looked up.\n\nOne for a man, two for two. What IS it for?' },
    { t: 'talk', who: 'nat', stage: 1, or: 'nat', mark: 'out', label: 'Tell him, and put it out', say: 'It\'s for shooting them. Eleven, so far.', says: 'I did eleven. They were good ones, too.\n\nKick it out. They\'ll come. I\'ll stand in the way, I\'m wide enough.' },
    { t: 'talk', who: 'nat', stage: 1, or: 'nat', mark: 'forty', label: 'Tell him, and ask for forty', say: 'It\'s for shooting them. Could you do me forty?', says: 'Shooting them.\n\nForty. That\'s never been done. I\'d want damp bracken, from behind the rocks. It\'s going to be beautiful.' },
    { t: 'defend', thing: 'signal_fire', stage: 2, given: 'out', waves: [['levyman'], ['levy_bow'], ['levyman']], level: 8, label: 'The fire kept out', area: 'lookout' },
    { t: 'use', thing: 'damp_bracken', stage: 2, given: 'forty', count: 3, label: 'Damp bracken for the fire', area: 'lookout' },
  ],
  ends: {
    out: { done: 'A wide man came by, with soot on him. He counted the graves. He left his hat.', cheers: 'I sent six for water, whistling!\n\nIt\'s a good hat! I don\'t know what to do with it!' },
    forty: { done: 'Forty! I watched that whole hill run.', cheers: 'He wants to know who does our chimney!\n\nSoup\'s on! Look at that! He\'s done a SPOON!' },
  },
  pay: { gear: { slot: 'shoulders', ilvl: 9, rarity: 'uncommon' } },
});
tale('code', 7, 'Long, Short, Short, Long', 'quillon', {
  after: ['assessor'],
  text: 'Don\'t touch that. Somebody in the north says something in smoke, every evening at six.\n\nFour leaves of their signal book, please.',
  calls: 'It\'s sewn into their collars! I dislike not knowing what\'s being said about me!',
  wait: 'I said "about me". I don\'t know why I said that. It\'s only a feeling.',
  done: '"Tower, south-west corner. One light. Still awake." Every evening. For a year.',
  cheers: 'I haven\'t had anybody to play against since I lost the other tower.',
  goals: [{ t: 'collect', from: ['levyman', 'levy_bow'], chance: 0.5, count: 4, label: 'Leaves of the signal book', area: 'tithepost' }], pay: { goods: { might: 2, potion: 2 } },
});
tale('grole', 9, 'Good Eyes', 'vane', {
  weight: 1.5, hard: true, after: ['signal'],
  text: 'There\'s a big fellow up on that hill, with a lantern he doesn\'t need.\n\nI\'d send the lads. He knows how many that is.',
  calls: 'He\'ll be so busy counting you that he\'ll forget to do anything!',
  wait: 'Go straight at him. Make a noise. You\'re good at that.',
  done: 'What number were you?\n\n"One." Out loud. Well, he was right.',
  cheers: 'I looked up there last night. Nobody. I didn\'t like it as much as I\'d thought.',
  goals: [{ t: 'kill', enemies: ['grole'], count: 1, label: 'Lantern-Sergeant Grole slain', area: 'lookout' }], pay: { gear: { slot: 'weapon', ilvl: 9, rarity: 'uncommon' } },
});
tale('stolen', 9, 'Return to Sender', 'vane', {
  after: ['orders'],
  text: 'Every cart we\'ve lost since autumn is over the rim, with our blankets in a heap.',
  calls: 'There are children in Larkwell sleeping two to a sack! Look by the fires!',
  wait: 'East to the Redsash, and then follow the ruts. By the fires. They sit on the good ones.',
  done: 'Blankets. Medicine. A dress, with a note pinned on. I\'ll take that one down myself.',
  cheers: 'She\'ll want to know what happened to him.',
  goals: [{ t: 'use', thing: 'stolen_crate', count: 6, label: 'Crates recovered', area: 'wagonroad' }], pay: { goods: { potion: 3, might: 1 }, gear: { slot: 'ring', ilvl: 10, rarity: 'uncommon' } },
});
tale('deserter', 9, 'A Square Fire', 'vane', {
  weight: 0.7, after: ['signal'], ender: 'luddock',
  text: 'There\'s a fire at Highfold. Small, square, and out at ten. That\'s a soldier\'s.\n\nI\'ve seen my lads looking at the rope.',
  calls: 'Up the castle road, then west over the moor! Be quicker than my lads!',
  wait: 'If he salutes, he\'s theirs. Ours stopped that in October.',
  done: 'Luddock, Third Levy, number four-one-one! Can I get my boots on?',
  cheers: 'Oh. You\'re not one of theirs.\n\nEleven days without the whistle. I\'ve slept like a baby.',
  goals: [{ t: 'talk', label: 'Find whoever is at Highfold' }],
});
tale('eggs', 9, 'Before They Hatch', 'luddock', {
  after: ['deserter'],
  text: 'I thought they were barrels. I was a cooper.\n\nThey tick. I\'d burn them, only then somebody sees the smoke, and it\'s me.',
  calls: 'Take a stick out of my fire! If one\'s open already, leave quickly!',
  wait: 'Pale, round, all along the old walls. If one\'s split open already, don\'t look what\'s in it.',
  done: 'Seven smokes. I heard them, too.\n\nI slept right in the middle of that.',
  goals: [{ t: 'use', thing: 'egg_sac', count: 7, label: 'Clutches burned', area: 'highfold' }], pay: { goods: { swift: 2, potion: 2 }, gear: { slot: 'feet', ilvl: 9, rarity: 'uncommon' } },
});
tale('levy', 9, 'Four-One-One', 'luddock', {
  weight: 1.4, after: ['deserter', 'eggs'], ender: 'vane',
  text: 'I never did any harm. That\'s not true. When they empty a house, somebody\'s got to hold the lamp.\n\nI know where the wagons go.',
  calls: 'Would you go in front? I\'m used to there being somebody in front.',
  wait: 'Are we going now? Do I march, or do I just walk? I don\'t mind which. I\'d only like to know.',
  done: 'My lads were going to hang him. Then he told them about the lamp.',
  cheers: 'Somebody gave him a blanket.\n\nI don\'t suppose there\'s one of us who hasn\'t held a lamp.',
  goals: [{ t: 'escort', who: 'luddock', to: 'northwatch', waves: [['levyman'], ['levyman', 'levy_bow'], ['levyman', 'levyman']], level: 8, label: 'Luddock brought to Northwatch', says: 'That\'s a real gate, with people inside. Luddock, Third Levy, sir. Formerly. I\'ve come to be shouted at.' }], pay: { gear: { slot: 'hands', ilvl: 10, rarity: 'uncommon' } },
});
tale('orders', 9, 'Somebody Pays Them', 'vane', {
  after: ['sashes'], ender: 'hobb',
  text: 'A deserter doesn\'t buy new boots. Somebody\'s paying them.\n\nIf there\'s anything written, take it to Hobb.',
  calls: 'Not to me! I\'d march up there, and then there\'d be nobody on this road at all!',
  wait: 'Past the hold, to the east, on the road to the barrows. He sits down there for his bread. Nobody\'s ever stopped him. He looks so harmless.',
  done: 'Give it here. "Hold the road until the King has risen. Let no priest pass north." There\'s been no king here in two hundred years.',
  goals: [
    { t: 'talk', who: 'wilf', label: 'Find who carries the money', says: 'That\'s the bag, and that\'s the letter. I can\'t read. What\'s it say?\n\n"Let no priest pass north."\n\nOh. But Cassian gives me half his bread.' },
    { t: 'talk', who: 'wilf', stage: 1, or: 'wilf', mark: 'bag', label: 'Stop the money', say: 'Then this is as far as it goes. Sit on the bag.', says: 'I\'m good at sitting. Only they can see the road from up there. And it\'s pay day.' },
    { t: 'talk', who: 'wilf', stage: 1, or: 'wilf', mark: 'on', label: 'Send him on, to count them', say: 'Carry on, as if you\'d never met me. And count them for us.', says: 'I can count! Nobody\'s ever asked.\n\nOnly some of them look at everybody twice. If they saw my lips move.' },
    { t: 'defend', thing: 'pay_bag', stage: 2, given: 'bag', waves: [['poacher'], ['cutthroat'], ['poacher']], level: 8, label: 'Nobody gets paid', area: 'redsash' },
    { t: 'kill', stage: 2, given: 'on', enemies: ['cutthroat', 'poacher'], count: 3, label: 'Those who look at everybody twice', area: 'redsash' },
  ],
  ends: {
    bag: { done: '"Hold the road until the King has risen." There\'s been no king here in two hundred years.', cheers: 'And Vane\'s lads have been paid! By the enemy, up to Michaelmas!\n\nI walked past that castle as a boy. The door was warm.' },
    on: { done: '"Hold the road until the King has risen." There\'s been no king here in two hundred years.', cheers: 'Thirty-one knots, and one with a bow on! That\'ll be Rusk!\n\nI walked past that castle as a boy. The door was warm.' },
  },
  pay: { gear: { slot: 'chest', ilvl: 10, rarity: 'uncommon' } },
});
tale('rusk', 9, 'The Captain\'s Price', 'hobb', {
  weight: 1.7, hard: true, after: ['orders'],
  text: 'I knew Rusk. He gave me his share the winter we ate the horses. Now he takes money to let something wake up.',
  calls: 'He\'ll come at you in a straight line, very fast! Be beside the line!',
  wait: 'I\'m not asking you to like it. I\'m asking you because I can\'t.',
  done: 'His sash. No, leave it there. He won it off me at dice.',
  cheers: 'I don\'t want it in the house.',
  goals: [{ t: 'kill', enemies: ['rusk'], count: 1, label: 'Captain Rusk slain', area: 'redsash' }], pay: { gear: { slot: 'weapon', ilvl: 10, rarity: 'rare' } },
});
tale('receipts', 10, 'Never a Penny Out', 'vane', {
  weight: 1.8, hard: true, after: ['levy', 'stolen', 'burrowkin'], ender: 'dunn',
  text: 'There\'s a man in that camp called Dole who pays by the head, and writes a receipt.\n\nI want the receipts.',
  calls: 'The wagons go over the rim nailed shut!\n\nAnd I want him to stop!',
  wait: 'The box is by his tent. Get him away from it first. He\'d follow you a mile for a farthing.',
  done: '"Quarrymen, nineteen, sound. Delivered to Hollowdown, at four silver."',
  cheers: 'I stood in all those kitchens, and I told them.\n\nRead me the names.',
  goals: [{ t: 'kill', enemies: ['dole'], count: 1, label: 'Paymaster Dole slain', area: 'wagonroad' }, { t: 'use', thing: 'strongbox', count: 1, label: 'Receipts taken', area: 'wagonroad' }], pay: { gear: { slot: 'chest', ilvl: 11, rarity: 'rare' } },
});

// ── The dead ────────────────────────────────────────────────────────────────────
tale('barrows', 9, 'Once Round: The Barrowfield', 'vane', {
  page: 10, weight: 1, after: ['sashes', 'signal'], ender: 'cassian',
  text: 'The last name\'s a monk. He prays for the dead every night.\n\nYesterday my sentry heard the answer. From a great many people.',
  calls: 'East, past the Redsash! Bring me him, or whatever\'s wearing his robe!',
  wait: 'Follow the road east, past the bandits. Look for one small fire.',
  done: 'It\'ll be a change to write in one where they\'re alive.',
  cheers: 'Leave? There are forty rows, and I\'m the last who knows the names.\n\nStand with your back to the fire a while, and tell me what\'s behind me.',
  goals: [{ t: 'talk', label: 'Find Brother Cassian at the Barrowfield' }],
});
tale('bones', 10, 'Lie Down Again', 'cassian', {
  after: ['barrows'], weight: 1.2,
  text: 'They lie down when I say the words. An hour later they\'re up again. Something calls them.',
  calls: 'If you can, be kind. They still flinch.\n\nAnd when it\'s quiet, listen!',
  wait: 'When one lifts its blade over its head, step aside. And when it\'s quiet, listen. It\'s a sort of a scraping.',
  done: 'So that\'s who it was. We only ever had him down as Cook.',
  goals: [
    { t: 'kill', enemies: ['skeleton', 'wight', 'barrow_guard'], count: 5, label: 'Restless dead laid down', area: 'barrowfield' },
    { t: 'talk', who: 'cook', stage: 1, label: 'Find out what calls them', says: 'He\'s scraping an empty pot.\n\n"Two hundred years I\'ve kept it warm," he says. "I hear them get up. And then nobody comes."' },
    { t: 'talk', who: 'cook', stage: 2, or: 'cook', mark: 'supper', label: 'Say that supper is ready', say: 'It\'s ready. Call them in.', says: 'He looks into the pot for a long time. "It is," he says.\n\n"You do the banging. And mind the captains, they never did let anybody eat."' },
    { t: 'talk', who: 'cook', stage: 2, or: 'cook', mark: 'ladle', label: 'Tell him that he can stop', say: 'You can put the ladle down. The harvest\'s in.', says: '"Nobody told the kitchen," he says.\n\nHe gives you the ladle, handle first, and looks for somewhere to lie down where he isn\'t in the way.' },
    { t: 'defend', thing: 'supper_pot', stage: 3, given: 'supper', waves: [['wight'], ['skeleton'], ['wight'], ['skeleton']], level: 9, label: 'Bang on the pot, and keep the captains off', area: 'barrowfield' },
    { t: 'kill', stage: 3, given: 'ladle', enemies: ['skeleton', 'wight', 'barrow_guard'], count: 5, label: 'Those still waiting, laid down', area: 'barrowfield' },
  ],
  ends: {
    supper: { done: 'They didn\'t want to be forgiven. They wanted their supper.', cheers: 'They all got up and walked out on me!\n\nWhat was in it? No. Don\'t tell me.' },
    ladle: { done: 'We only ever had him down as Cook. I looked for his name once, for a whole winter.', cheers: 'I\'ve written "Cook" again. I\'ve written it larger.' },
  },
  pay: { gear: { slot: 'head', ilvl: 10, rarity: 'uncommon' } },
});
tale('words', 10, 'The Words', 'cassian', {
  after: ['barrows'],
  text: 'Some fell outside the rows. Somebody put a stone on them and went home.\n\nSay it. "Rest. The harvest is in."',
  calls: 'It wasn\'t. It rotted in the fields. Say it anyway.',
  wait: 'Rest. The harvest is in.',
  done: 'I felt it, every time. Like a door being closed in another part of the house.',
  goals: [{ t: 'use', thing: 'restless_grave', count: 7, label: 'Graves calmed', area: 'barrowfield' }], pay: { gear: { slot: 'neck', ilvl: 10, rarity: 'uncommon' } },
});
tale('crown', 10, 'A Crown in Pieces', 'cassian', {
  after: ['bones', 'words'], minLevel: 9,
  text: 'They buried the king\'s crown with his captains, one piece each, nailed through the hand.\n\nThe captains have walked home.',
  calls: 'Without them he\'s only a voice. I\'ve grown almost used to the voice.',
  wait: 'It\'s cold, even through a glove. You\'ll know it. It\'ll know you.',
  done: 'All four. Listen. I\'ve had him in my ear since harvest and he\'s stopped.',
  cheers: 'I don\'t think he\'s sleeping. I think he heard you come in.',
  goals: [{ t: 'collect', from: ['nailed_captain'], chance: 0.6, count: 4, label: 'Pieces of the crown', area: 'thornkeep' }], pay: { goods: { bark: 2, might: 2, potion: 3 }, gear: { slot: 'legs', ilvl: 11, rarity: 'rare' } },
});
tale('king', 10, 'The Hollow King', 'cassian', {
  weight: 2.4, hard: true, minLevel: 9, after: ['crown'], ender: 'alda',
  text: 'He\'s in his chair up there, with a hole where they took his heart out, to be sure.\n\nWhen it\'s done, tell the Reeve.',
  calls: 'When he begins to speak, don\'t let him finish! When the thorns come, stand right beside him!',
  wait: 'He was a man once. Remember it on the way there, and forget it at the door.',
  done: '"Thornkeep, last lord of." My grandmother left that line open, and my mother, and I\'ve had the pen in my hand for forty years.\n\nThere.',
  cheers: 'It looks smaller than I thought it would.',
  goals: [{ t: 'kill', enemies: ['hollow_king'], count: 1, label: 'The Hollow King slain', area: 'thornkeep' }], pay: { gear: { slot: 'weapon', ilvl: 12, rarity: 'epic' } },
});
tale('book', 10, 'Once Round: The Last Page', 'alda', {
  page: 11, weight: 2.4, minLevel: 9, after: ['king'],
  text: 'That\'s everybody in the vale, and they\'ve all signed. There\'s one page left over. There always is.\n\nIt isn\'t for signing. Show it to Pip.',
  calls: 'He can\'t read! That\'s all right! Neither can Odo!',
  wait: 'He\'ll be by the fountain, counting something.',
  done: 'Then I\'ll keep it for him, until he\'s bigger than the book.\n\nYou\'re on the other page now, with the ones who did dragons. You\'re the only one on it who walked.',
  cheers: 'They were my grandmother\'s! She went round twice! She\'d forgotten her hat!',
  goals: [{ t: 'talk', who: 'pip', label: 'Show Pip the last page', says: 'He turns every one of them over. He does Odo\'s O in the air with his finger. He smells the thumb.\n\n"What\'s on this one?"\n\nNothing, yet.\n\n"Then that\'s mine," he says.' }, { t: 'talk', label: 'Bring the book back to Alda' }], pay: { named: { warrior: 'twice_round_mail', mage: 'twice_round_cloth', ranger: 'twice_round_leather' } },
});
tale('road', 10, 'The Dawnhold Road', 'alda', {
  weight: 0.8, minLevel: 10, after: ['barrows'], ender: 'bram',
  text: 'You\'re going to outgrow us. I\'ve seen the look before.\n\nIn Dawnhold whole towns are built in a season and burned in a night.',
  calls: 'Tell Bram that Larkwell pays! There\'s no hurry! I mean that!',
  wait: 'East gate, then keep walking until the walls. There\'s no hurry. I mean that.',
  done: 'Larkwell pays, does it? That\'d be a first.',
  cheers: 'I drive back as well! I\'ve not had much call for it!',
  goals: [{ t: 'talk', label: 'Find Carter Bram on the Dawnhold Road' }], pay: { goods: { stew: 4, potion: 2 } },
});
// Nobody finds out by himself that there are horses, and beyond the milestone the ways are long.
if (HORSES) tale('horse', RIDE.level, 'Four More Legs', 'alda', {
  weight: 0.3, minLevel: RIDE.level, after: ['farm'], ender: 'hettie',
  text: 'You\'ve been round this vale so often, I can hear which boot leaks.\n\nHettie Strang has horses, by the east wall. She had eleven. Go and see whether one of the three will have you.',
  calls: 'Don\'t ask her about the other eight!',
  wait: 'East side, by the wall. Go where the sighing is.',
  done: `Alda sends me everybody who limps.\n\nPorridge is ${STEEDS[0]!.price / 100} silver. He\'s brown, he sighs, and he comes when he\'s called. The other two come when they feel like it, and cost more.`,
  cheers: 'It isn\'t you! He sighs at everybody!',
  goals: [{ t: 'talk', label: 'See Hettie Strang about a horse' }],
});
tale('nineteen', 10, 'Nineteen Kitchens', 'dunn', {
  minLevel: 9, after: ['receipts'], ender: 'hollowdown:garrod',
  text: 'The same nineteen kitchens, again.\n\nIn Hollowdown there\'s a woman by the milestone who writes down whatever comes by. Take her the list.',
  calls: 'Nineteen men, grey with stone! You can\'t hide a quarryman! They sing!',
  wait: 'Out by the east road, and tell Bram that I sent you. Take that list, I\'ve got another. I\'ve got it by heart.',
  done: '"Two wagons, nailed. Singing." I thought that it was drink.',
  cheers: 'They went down the Wethercross road, and they\'ve not come back up it.\n\nWrite to the old man. Tell him that they were in tune.',
  goals: [{ t: 'talk', label: 'Take the list to the milestone in Hollowdown' }], pay: { goods: { stew: 4, potion: 3 }, gear: { slot: 'back', ilvl: 11, rarity: 'rare' } },
});

export const VALE_TALES: readonly TaleDef[] = list;

/** Which world somebody lives in: the regions' people carry their region in their name. */
export const worldOf = (person: string): 'continent' | 'briarvale' => (person.includes(':') ? 'continent' : 'briarvale');
/** Told in one world, wanted to be heard in the other: until then it goes on in both, for one has to get there. */
export const leavesHome = (t: Pick<TaleDef, 'region' | 'ender'>, ready: boolean, c: ClassId): boolean => ready && worldOf(enderOf(t as TaleDef, c)) !== (t.region ? 'continent' : 'briarvale');
