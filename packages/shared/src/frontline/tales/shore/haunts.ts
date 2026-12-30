import type { EnemyId } from '../../../data/enemies.ts';
import type { TaleDef } from '../../../realm/tale.ts';
import { frontHides } from '../../gear/materials.ts';
import { ALWAYS, place, type Pen } from '../write.ts';
import { COUNTRY, THRESHOLD } from './nodes.ts';

/**
 * What people of ours want done on the grounds nobody fights a war over (../../haunts), and about the beasts between here and there: so many of these, those things
 * off them, the one at the back. No place changes hands for it. One of them is a page of the first evening, so that everybody has stood among them after ten minutes.
 */
const foe = (...ids: string[]): readonly EnemyId[] => ids.map((id) => `front:${id}` as EnemyId), FELLING = place(THRESHOLD, '_felling'), DIG = place(THRESHOLD, '_scratchings'), GRAVES = place(THRESHOLD, '_graves'), KENNELS = place(THRESHOLD, '_kennels'), ROWS = place(THRESHOLD, '_rows'), DROVES = place(THRESHOLD, '_droves'), PICKED = place(THRESHOLD, '_picked'), FLAX = 'red_flax', IRON = 'strand_iron', ROUND = place(THRESHOLD, '_round');
const YARD = foe('feller', 'hauler', 'barker'), HIDE = frontHides(COUNTRY[THRESHOLD])[0]![1], WOOD = 'wreck_oak';
export const haunts = ({ quest }: Pen): readonly TaleDef[] => [
  quest(THRESHOLD, 'felling', {
    page: 3, name: 'Nine Days a Sawmill', giver: 'shore:sorrel', after: ['pot'], open: ALWAYS, deeds: 60, goods: { potion: 2, [WOOD]: 4 },
    text: 'I had a sawmill. For nine days. On the tenth they asked whose it was, and I said, yours, by the look of you.\n\nWe need beams, and they\'ve got mine. Go and thin them out. Eight will do. I\'d like to hear it get quieter.',
    calls: 'Take the ones on the outside first! They\'ve got axes! They\'re paid by the tree!',
    wait: 'South, in the firs, wherever it\'s stopped being firs. They stand well apart, they don\'t like each other\'s chopping.',
    done: 'I heard that. There were eleven of them going, and then there were three, and then somebody dropped something on his foot.\n\nTomorrow there\'ll be eight new ones. But tonight we\'ve fetched two cartloads, and some of it\'s yours.',
    goals: [{ t: 'kill', enemies: YARD, count: 8, label: 'Vhar at the sawmill', area: FELLING }],
  }),
  quest(THRESHOLD, 'saws', {
    aside: true, name: 'With the Teeth Still In', giver: 'shore:sorrel', after: ['pot'], open: ALWAYS, deeds: 50, goods: { potion: 1, [WOOD]: 4 },
    text: 'And they\'ve got my saws. Six blades. I had them made for me. They\'ve taken them out of the frames and carry them about, I don\'t want to know what for.\n\nIf you\'re in among them anyway, have a look at their belts.',
    wait: 'As long as your arm, and blue along the back. If there\'s hair in it, wipe it off. I don\'t need to know.',
    done: 'Four, five, six. That one\'s had its teeth turned round. Who does that? Who sits down of an evening and does that?\n\nNever mind. It still cuts. It only cuts angrily.',
    goals: [{ t: 'collect', from: YARD, chance: 0.6, count: 6, label: 'Silas\'s saw blades', area: FELLING }],
  }),
  quest(THRESHOLD, 'yard_hounds', {
    aside: true, name: 'Good Dogs, Bad Company', giver: 'shore:hamo', after: ['felling'], open: ALWAYS, deeds: 40, goods: { potion: 2, [HIDE]: 3 },
    text: 'We can\'t get a man near that yard at night. They\'ve got dogs there. They sleep all day, and they hear a boot being laced.\n\nI like dogs. I\'ve had three. I\'m asking you because I can\'t.',
    wait: 'They lie at the edges, asleep. If you go past them on your way to somebody else, they won\'t be.',
    done: 'Thank you. Don\'t tell me about it.\n\nTonight we go down and bring back what we can carry. If I hear barking I\'ll think it\'s one of mine.',
    goals: [{ t: 'kill', enemies: foe('yard_hound'), count: 4, label: 'Yard Hounds', area: FELLING }],
  }),
  quest(THRESHOLD, 'kerf', {
    aside: true, name: 'Takes a Little More Each Time', giver: 'shore:sorrel', after: ['felling'], open: ALWAYS, deeds: 90, goods: { potion: 2, [WOOD]: 6 }, gear: { slot: 'waist', ilvl: 12, rarity: 'uncommon' }, hard: true,
    text: 'There\'s one who runs it. Kerf. That\'s what one calls the bit of wood that\'s gone after the saw\'s been through. Nobody gets it. It\'s just gone.\n\nHe asked me where I was from, very politely. My brother answered him. Go and be rude to him for me.',
    calls: 'He\'s got two before him, at the tents! See to those first!',
    wait: 'By the tents, at the back. He stands there and looks at everybody who\'s stopped working.',
    done: 'You\'re sure? You looked?\n\nHe had this on. It was my brother\'s. It goes round somebody your size, it always did. Wear it. I\'d like to see it walk about.',
    cheers: 'If anybody asks, it\'s a sawmill! It\'s mine! It\'s got nine days!',
    goals: [{ t: 'kill', enemies: foe('kerf'), count: 1, label: 'Kerf, who runs the yard', area: FELLING }],
  }),
  quest(THRESHOLD, 'followers', {
    aside: true, name: 'What Comes After the Horses', giver: 'shore:kit', after: ['muster'], open: ALWAYS, deeds: 50, goods: { potion: 2, [HIDE]: 4 },
    text: 'Six horses, and since we got here they all sleep standing in the middle, with their tails together. They know something.\n\nIt goes round us, every night a bit closer. Hounds, wolves, cats, I don\'t mind what you call them. Eight fewer.',
    wait: 'Anything out there with paws that looks at you first. In the wood they\'re grey, and along the shore they\'re the colour of the shore.',
    done: 'Two of them have lain down. Look at that. That one\'s snoring.\n\nThe skins are yours. I don\'t want them in here, he\'d only start again.',
    goals: [{ t: 'kill', enemies: foe('wild_trunk_wolf', 'wild_wrack_hound', 'wild_gull_cat', 'wild_low_wolf', 'wild_bark_bear', 'wild_reed_cat'), count: 8, label: 'Whatever goes round the camp on paws', area: ROUND }],
  }),
  // ── The Scratchings ──
  quest(THRESHOLD, 'scratchings', {
    aside: true, name: 'Somebody Else\'s Iron', giver: 'front:smith', after: ['felling'], open: ALWAYS, deeds: 60, goods: { potion: 2, [IRON]: 5 },
    text: 'East of here they\'ve found iron, and they\'re having the hill for it. All day, tick, tick, tick. I hear it in my teeth.\n\nEvery lump they dig up comes back to us with a handle on. Ten of them fewer, please.',
    wait: 'East, before the grass begins. They\'ve got picks. A pick\'s a very bad weapon, right up to when it isn\'t.',
    done: 'It\'s stopped. My teeth say thank you.\n\nHere, five pieces, they left them lying about. It\'s good iron. It\'s nearly a pity.',
    goals: [{ t: 'kill', enemies: foe('digger', 'hauler', 'sifter'), count: 10, label: 'Vhar at the Scratchings', area: DIG }],
  }),
  quest(THRESHOLD, 'samples', {
    aside: true, name: 'What They Put in Their Pockets', giver: 'front:quartermaster', after: ['felling'], open: ALWAYS, deeds: 50, goods: { potion: 2, [IRON]: 4 },
    text: 'They sift. I\'ve watched them. They throw away iron, good iron, and put something in their pockets, and look round first.\n\nI\'d like five of whatever it is. I don\'t like it when somebody knows more about stones than I do.',
    wait: 'In the pockets. Off the ones who dig and the ones who sift. The ones who carry never get any, that\'s why they\'re so cross.',
    done: 'Teeth. They\'re teeth, and they\'re stone, and look at the size.\n\nI\'m going to write down pebbles. If anybody asks you, it was pebbles.',
    goals: [{ t: 'collect', from: foe('digger', 'sifter'), chance: 0.5, count: 5, label: 'What they put in their pockets', area: DIG }],
  }),
  quest(THRESHOLD, 'old_seam', {
    aside: true, name: 'Follows It Wherever It Goes', giver: 'front:smith', after: ['scratchings'], open: ALWAYS, deeds: 90, goods: { potion: 2, [IRON]: 6 }, gear: { slot: 'wrists', ilvl: 12, rarity: 'uncommon' }, hard: true,
    text: 'They\'ve got an old one there who smells where it lies. Puts his face to the rock, and says, there. He\'s never wrong.\n\nToday he had his face to our wall. Do you see what I\'m getting at?',
    calls: 'When he lifts it over his head, don\'t stand there and look at it!',
    wait: 'At the back, by the tents. He\'s as wide as the pit. When he hits the ground, be somewhere else.',
    done: 'He\'d have been under my bench in a week.\n\nI\'ve put these together for you while you were gone. If you hadn\'t come back, I\'d have worn them. I had them on already. They\'re warm.',
    goals: [{ t: 'kill', enemies: foe('old_seam'), count: 1, label: 'Old Seam', area: DIG }],
  }),
  // ── The Low Graves ──
  quest(THRESHOLD, 'graves', {
    aside: true, name: 'They Won\'t Lie Down', giver: 'front:healer', after: ['felling'], open: ALWAYS, deeds: 60, goods: { potion: 3 },
    text: 'North by the water there\'s a burial field. Not ours, not the Vhar\'s. Older. They\'ve been getting up since the portal opened, and I think the noise woke them.\n\nTen of them. Be kind about it. Hard, but kind.',
    wait: 'They\'re still in their best clothes. Somebody had ironed those.',
    done: 'Thank you. I\'ve spent all day keeping people out of the ground, and all evening asking you to put some back.\n\nThey ought to have had flowers. There aren\'t any. I\'ve sent a turnip.',
    goals: [{ t: 'kill', enemies: foe('well_dressed', 'hired_mourner'), count: 10, label: 'Laid to rest again', area: GRAVES }],
  }),
  quest(THRESHOLD, 'names', {
    aside: true, name: 'Eleven Words for Late', giver: 'shore:edwin', after: ['felling'], open: ALWAYS, deeds: 50, goods: { potion: 2, stew: 2 },
    text: 'Each of them has got a little plate round his neck, with a name on. I need them for the book. Nobody\'s written down this language, and those who spoke it are up and about.\n\nSix would do. They won\'t want to give them to you.',
    wait: 'On a string, under the collar. If it\'s got two names on it, bring it all the same. I\'ll cry later.',
    done: 'That says baker. That says baker\'s wife. That\'s a short one, that\'s a child or a dog.\n\nI\'ll copy them out, and then you or I will take them back. Me, I think. You\'ve done your half.',
    goals: [{ t: 'collect', from: foe('well_dressed'), chance: 0.6, count: 6, label: 'Name plates', area: GRAVES }],
  }),
  quest(THRESHOLD, 'sexton', {
    aside: true, name: 'Room for One More', giver: 'front:healer', after: ['graves'], open: ALWAYS, deeds: 90, goods: { potion: 3 }, gear: { slot: 'neck', ilvl: 12, rarity: 'uncommon' }, hard: true,
    text: 'There\'s one who digs. Every night there\'s another hole, and this morning I counted, and there were as many as we have in the tents.\n\nHe\'s left a stone by each. There\'s nothing on them yet. I\'d like it to stay that way.',
    wait: 'At the barrow, right at the back, between two who cry for money. He won\'t stop digging when you come. He\'ll only look at how tall you are.',
    done: 'Then I\'ll have the holes filled in. All of them. I\'m going to stand there and watch.\n\nThis hung on his spade. It\'s been blessed, by somebody, for something. I\'d wear it. I\'d wear anything, just now.',
    goals: [{ t: 'kill', enemies: foe('sexton'), count: 1, label: 'The Sexton', area: GRAVES }],
  }),
  // ── The Kennels ──
  quest(THRESHOLD, 'kennels', {
    aside: true, name: 'What They Are Fed', giver: 'front:scout', after: ['first'], open: ALWAYS, deeds: 70, goods: { potion: 3, [HIDE]: 5 },
    text: 'Beyond the sawmill they breed dogs. For us. Each of them gets one of our boots to sleep on, so that it knows who\'s meant.\n\nI\'m two boots short. Go down and see to eight dogs and four of those who feed them.',
    wait: 'South, behind the yard. Go in with the wind in your face. If it\'s at your back, they\'ve been expecting you for an hour.',
    done: 'I went and listened. Nothing. You can hear the sea from up there, did you know?\n\nI\'ve got one boot back. It\'s been slept on. I\'m wearing it anyway.',
    goals: [{ t: 'kill', enemies: foe('kennel_hound'), count: 8, label: 'Kennel Hounds', area: KENNELS }, { t: 'kill', enemies: foe('houndkeeper'), count: 4, label: 'Houndkeepers', area: KENNELS }],
  }),
  quest(THRESHOLD, 'old_mother', {
    aside: true, name: 'None of Them Are Hers', giver: 'front:scout', after: ['kennels'], open: ALWAYS, deeds: 90, goods: { potion: 3, [HIDE]: 8 }, gear: { slot: 'shoulders', ilvl: 12, rarity: 'uncommon' }, hard: true,
    text: 'There\'s an old one at the back. She\'s grey, and she lies there, and the young ones bring her things. As long as she\'s there they\'ll get more dogs.\n\nShe looked at me for a long time. I had the feeling she was sorry for me.',
    wait: 'Between the tents. She\'s asleep. Then she isn\'t, and there\'s nothing in between.',
    done: 'You carry her skin as if it was heavy. It is, isn\'t it?\n\nPut it over your shoulders. It\'s the warmest thing in the whole camp, and nobody will ever ask you to move up.',
    goals: [{ t: 'kill', enemies: foe('old_mother'), count: 1, label: 'Old Mother', area: KENNELS }],
  }),
  // ── The Red Rows ──
  quest(THRESHOLD, 'rows', {
    aside: true, name: 'With the Roots', giver: 'shore:lettice', after: ['three'], open: ALWAYS, deeds: 70, goods: { potion: 3, [FLAX]: 8 },
    text: 'I\'ve sewn banners out of tablecloths. I\'ve sewn them out of trousers. Out on the grass there\'s flax to the horizon, and they\'re pulling it up, with the roots, so that nobody has any.\n\nNot even they want it! Twelve of them. Please.',
    wait: 'East, where it goes red. They work in rows, and they don\'t look up. The ones who sing do.',
    done: 'Is that for me? All of that? I\'m going to make one so big you can see it from their side.\n\nWhat shall I put on it? No, don\'t tell me. A cow.',
    goals: [{ t: 'kill', enemies: foe('gleaner', 'row_caller'), count: 12, label: 'Vhar in the rows', area: ROWS }],
  }),
  quest(THRESHOLD, 'combs', {
    aside: true, name: 'Something with Teeth', giver: 'shore:lettice', after: ['three'], open: ALWAYS, deeds: 60, goods: { potion: 2, [FLAX]: 6 },
    text: 'One has to comb it, or it\'s only straw. I had a comb for it. It was iron, and it had sixty teeth, and somebody\'s made arrowheads out of it.\n\nThey\'ve got them on their belts, out in the rows. Bring me six. Mind your fingers.',
    wait: 'It looks as if you wouldn\'t want it near your hair. The gleaners have them.',
    done: 'Ow. Yes, that\'s it. That\'s a good one, it bites.\n\nI\'ll have thread by tomorrow. Real thread! You\'ve no idea what I\'ve been using. You\'re wearing some of it.',
    goals: [{ t: 'collect', from: foe('gleaner'), chance: 0.55, count: 6, label: 'Flax combs', area: ROWS }],
  }),
  quest(THRESHOLD, 'mother_tow', {
    aside: true, name: 'When the Good Has Been Combed Out', giver: 'front:scout', after: ['rows'], open: ALWAYS, deeds: 100, goods: { potion: 3, [FLAX]: 8 }, gear: { slot: 'back', ilvl: 14, rarity: 'uncommon' }, hard: true,
    text: 'There\'s an old woman out there by the fire. When she sings they work, and when she stops they fall over. I watched one fall over. She sang something short, and he got up.\n\nHe didn\'t look as if he\'d wanted to.',
    calls: 'Don\'t let her finish a verse!',
    wait: 'By the fire, behind the last row, with two in front of her. If you can shut her up in the middle of it, do.',
    done: 'They\'ve all sat down, did you see? In the middle of the row. They\'re just sitting there.\n\nShe\'d spun this herself. It\'s the best thing I\'ve seen in this country, and I wish I didn\'t know how it was made.',
    goals: [{ t: 'kill', enemies: foe('mother_tow'), count: 1, label: 'Mother Tow', area: ROWS }],
  }),
  // ── The Droves ──
  quest(THRESHOLD, 'droves', {
    aside: true, name: 'Every Goat for Two Miles', giver: 'shore:hanna', after: ['three'], open: ALWAYS, deeds: 70, goods: { potion: 2, stew: 4, [HIDE]: 6 },
    text: 'You bring me a goat, I make a stew. That\'s how it\'s been. Now they\'ve sent people out with dogs, and they\'re driving the lot off. All of them!\n\nTen of the drovers, and six of the dogs. I\'ve got three hundred people and an onion.',
    wait: 'On the grass, just past the narrow. You\'ll smell it. It\'s a good smell, if one\'s been brought up with it.',
    done: 'They\'ve come back! There\'s one in my tent. It\'s eaten the recipe.\n\nSit down. There\'s meat in it today. There\'s so much meat in it that the spoon stands up.',
    goals: [{ t: 'kill', enemies: foe('drover'), count: 10, label: 'Drovers', area: DROVES }, { t: 'kill', enemies: foe('drove_dog'), count: 6, label: 'Drove Dogs', area: DROVES }],
  }),
  quest(THRESHOLD, 'hask', {
    aside: true, name: 'On What He Has Left', giver: 'shore:kit', after: ['droves'], open: ALWAYS, deeds: 100, goods: { potion: 3, [HIDE]: 8 }, gear: { slot: 'legs', ilvl: 14, rarity: 'uncommon' }, hard: true,
    text: 'The one with nine fingers came and looked at my horses. In broad daylight. He counted them, and he got to six, and then he counted them again and looked at me.\n\nI don\'t know what he meant by it. I\'d sleep better if he couldn\'t count.',
    wait: 'By the tents, looking at the pen. He\'s got the axe in the good hand.',
    done: 'Eight, then. No, I\'m sorry. That wasn\'t funny. It was a bit funny.\n\nHe had these on. They\'ve been sat in for ten years, there\'s nothing left in them that can still pinch.',
    goals: [{ t: 'kill', enemies: foe('hask'), count: 1, label: 'Nine Finger Hask', area: DROVES }],
  }),
  // ── The Picked Field ──
  quest(THRESHOLD, 'picked', {
    aside: true, name: 'Over This Bit Already', giver: 'shore:dorcas', after: ['three'], open: ALWAYS, deeds: 80, goods: { potion: 4 },
    text: 'There\'s a field out there where they fought, before we came. Vhar against somebody. I sent two girls to see whether there was cloth. There was cloth, they said, and there was somebody in it.\n\nAnd something else that picks. Eight of those. Eight of the others.',
    wait: 'Far out, on the grass, south of the road. It\'s black, and it\'s quiet, and the crows won\'t land on it.',
    done: 'I\'ve washed your sleeve. It wouldn\'t come out, so I\'ve washed the other one as well, until they matched.\n\nWe\'ll go out tomorrow with spades. Everybody gets a hole of his own. I\'m firm about that.',
    goals: [{ t: 'kill', enemies: foe('picker'), count: 8, label: 'Pickers', area: PICKED }, { t: 'kill', enemies: foe('not_relieved'), count: 8, label: 'Those who weren\'t relieved', area: PICKED }],
  }),
  quest(THRESHOLD, 'paymaster', {
    aside: true, name: 'Eleven Years of It', giver: 'shore:hollis', after: ['picked'], open: ALWAYS, deeds: 110, goods: { potion: 4 }, gear: { slot: 'ring', ilvl: 15, rarity: 'rare' }, hard: true,
    text: 'There\'s one out there with a list. I know a list when I see one. He goes from one to the next and reads out a name, and nobody says here.\n\nI\'d want somebody to stop me, if that was me. Bring his list back.',
    wait: 'On the black field, by the cart. He\'s got the money with him. He\'ll ask what you\'re called. I wouldn\'t.',
    done: 'Four hundred and eleven. I\'ll read them out tonight, all of them, and I\'ll say here for them. It won\'t take long.\n\nThis was at the bottom of the chest. It\'s got no name against it. I asked, twice.',
    goals: [{ t: 'kill', enemies: foe('paymaster'), count: 1, label: 'The Paymaster', area: PICKED }],
  }),
];
