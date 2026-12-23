import { ask, by, collect, escort, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The road in, the market town, and the people who have put a gate across everything. Levels 8 to 10. */
export const ROADS: Readonly<Record<string, TaleDraft>> = {
  arrivals: {
    level: 8, name: 'The Fourth One Was Stolen', giver: 'garrod', ender: 'maud', weight: 0.4,
    text: 'That\'s as far as the coach goes. There used to be a fourth milestone, but somebody stole it, which tells you what kind of a country this is.\n\nWethercross is down the road, past High Fold and through the hedges. Ask for Maud Tansley, she\'s the bailiff. She\'ll want to know how many sheep you saw on the way. Don\'t round it up to be kind. She\'ll know.',
    wait: 'Down the road until you see a stone sheep. If somebody asks you for a penny on the way, you\'ve met the other thing I meant to tell you about.',
    done: 'None. No, that\'s all right. The last three said "a few", and I could see them looking at the floor.\n\nYou came past the hedges on your own feet and with your purse still on. I can use somebody like that.',
    goals: [see('Speak with Maud Tansley')],
  },
  headcount: {
    level: 8, name: 'Nine Hundred Short', giver: 'maud', after: ['arrivals'],
    text: 'Every fold on the Sheepwalks has a post by the gate. One notch in, one notch out, and the two sides should come to the same.\n\nMine don\'t. I\'m nine hundred short on paper, and paper\'s the kindest way of looking at it. Go round and read me six of the posts. I\'d send my clerk, but I did send my clerk.',
    wait: 'Back up to High Fold, and south of it on the grass. Look for hurdles and no sheep.',
    done: 'Forty in, eleven out. Sixty in, none. And here somebody\'s started a notch and stopped halfway through it.\n\nThat was his knife. I gave him that knife. Take something from the chest, I bought it for him to grow into.',
    goals: [use('tally_stick', 6, 'Tally posts read', 'sheepwalks')], pay: { gear: ['chest', 'legs'] },
  },
  tollgate: {
    level: 8, name: 'A Penny for the Hedge', giver: 'penn', after: ['arrivals'],
    text: 'There\'s one lawful toll in this county and it hasn\'t been collected since the King\'s man stopped coming. Now there\'s a bar across every lane, and a lad with a cudgel who\'ll tell you it\'s tradition.\n\nPull down four of the bars. The lads will object. I\'ve no cells to put them in, I\'ll be honest, there\'s a goose in there.',
    wait: 'West, down in the Long Hedges. Walk along any lane with money in your pocket, they\'ll find you.',
    done: 'Four. I heard a cart go through at a trot this morning. I\'d forgotten what it sounds like when nobody\'s swearing.\n\nThe goose bit me. I\'m not asking you to do anything about the goose.',
    goals: [use('toll_bar', 4, 'Toll bars pulled down', 'long_hedges'), kill(['tollman', 'toll_archer'], 6, 'Tollmen sent home', 'long_hedges')], pay: { gear: ['hands', 'waist'] },
  },
  small_change: {
    level: 8, name: 'What They Took for It', giver: 'dorrie', after: ['arrivals'],
    text: 'When people had no more pennies they took rings. Then boots. A woman came in here Tuesday in her stockings with a baby in a bread basket, and ordered nothing, and thanked me for it.\n\nIt\'s all in their chests, down by the fires. Bring me five of those. I\'ll sit in the bar with it and see who cries.',
    wait: 'Iron on the corners. They put their feet up on them.',
    done: 'That\'s the stockings woman\'s ring. That\'s her other ring. And a tooth with gold in, well, somebody will have noticed.\n\nEat. You\'re not paying in here this week, and don\'t argue, I\'ve thrown out better.',
    goals: [use('toll_chest', 5, 'Toll chests taken back', 'long_hedges')], pay: { goods: { pasty: 4, potion: 2 } }, weight: 0.9,
  },
  ninety_three: {
    level: 8, name: 'Ninety-Three and a Dog', giver: 'perkin', ender: 'dorrie', after: ['arrivals'],
    text: 'I was bringing ninety-three to market for the Noakeses. It\'s my first time by myself. They let the sheep through and kept them, and they let me sit here.\n\nIf I go back with none she\'ll not shout. That\'s worse. I want to get to the inn and think what to say. Would you walk with me? The dog comes too. He bites, only it\'s never been the right people.',
    wait: 'You go first. I\'ll look at your back, and then I don\'t have to look at the hedge.',
    done: 'Sit him down there, by the fire, and the dog under. He can have the soup that\'s for people.\n\nNinety-three. I\'ll send word up to Rosamund. She lost a whole flock at his age, in a fog, and sat on a gate till dark. She\'ll tell him that. She\'s not told anybody else.',
    goals: [escort('perkin', 'wethercross', [['tollman', 'toll_archer'], ['tollman', 'tollman']], 8, 'Perkin brought to Wethercross', 'That\'s the sheep! The stone one. I can see the sheep from here. All right. I can do the rest.')], pay: { gear: ['feet', 'back'] },
  },
  tokens: {
    level: 9, name: 'Counterfeit Tolls', giver: 'penn', after: ['tollgate'],
    text: 'Now look at this. One of them dropped it. It\'s a toll token, proper lead, with the old seal on. You pay once, you show the token, and you go through all day.\n\nThat\'s not robbery, that\'s book-keeping. Somebody down there knows how a toll ought to be run. Get me six more, and I\'ll lay them side by side and see whose hand it is.',
    wait: 'In their pockets, with the dice.',
    done: 'Same mould, all of them, with a nick in the crown. I know that nick. It\'s from the gatehouse on the Dawnhold Road, and there\'s been one keeper there for thirty years.\n\nOh, Mag. They stopped your wages. They stopped everybody\'s wages.',
    goals: [collect(['tollman', 'toll_archer'], 6, 'Toll tokens', 'long_hedges', 0.5)], pay: { gear: 'neck' },
  },
  mag: {
    level: 10, name: 'The Keeper of Tolls', giver: 'penn', after: ['tokens'], hard: true, weight: 1.6,
    text: 'Mag Harrow kept the last honest gate in the county. When the pay stopped she went on opening it, and shutting it, and writing it down. Four years. Then I suppose she decided the road owed her.\n\nShe\'s got a watch post in the hedges, with her chair on it. She\'ll run at you straight, and she calls her lads when it goes badly. I should come. I\'ve a bad knee, and she stood godmother to my girl.',
    wait: 'She\'ll ask you what you\'re carrying. She always did. It\'s how she said good morning.',
    done: 'Her key. It\'s for a gate that isn\'t there.\n\nI found the book as well. Every penny, every name, four years of it. At the bottom of each page she\'s written what the King owes her. It isn\'t even much.',
    goals: [kill('mag_harrow', 1, 'Mag Harrow stopped', 'long_hedges')], pay: { gear: ['weapon', 'offhand'], rarity: 'rare' },
  },
  downriver: {
    level: 9, name: 'Write Down What Floats', giver: 'maud', ender: 'joan', after: ['headcount'], weight: 0.4,
    text: 'Nether Staithe used to send me a page a week. Barrels, planks, a drowned calf. Now the page is as long as the scroll\'s allowed to be, and the ferrywoman\'s crossed out the word "barrels" at the top and not written anything instead.\n\nGo down and see Joan Keel. Ask her what the word is.',
    wait: 'The road goes down to the river. So does everything.',
    done: 'What the word is. She wants the word.\n\nPeople. You may tell her people. Two last night, and one of them had been under since before I was born, and he had hold of the post with both hands as if he\'d walked here and got tired.',
    goals: [see('Speak with Joan Keel')],
  },
  wrong_way: {
    level: 10, name: 'Digging the Wrong Way', giver: 'crouch', after: ['headcount'],
    text: 'I dig down. It\'s the only way I know. So when a grave falls in I look for where the soil\'s gone, and it hasn\'t gone up. It\'s gone sideways. Somebody\'s digging along under my churchyard, and they\'re not after the stone.\n\nThe holes run toward Gallows Rise. Old Tully has a hut there, he used to be the hangman. Ask him what\'s got fat. Then look at the place for me, right up at the ropes, and come and tell me I\'m wrong.',
    wait: 'I put my ear on the spade last night. There was chewing.',
    done: 'Ghouls. My father had the word off his father, and he only said it in winter.\n\nThen we\'ve a use for the salt. Don\'t look like that. You salt what you want to keep, and you salt what you want them to leave alone. It\'s the same salt.',
    goals: [[ask('tully', 'Ask Josse Tully', 'What\'s got fat? Everything that ought to be thin. I\'ve been cutting them down thirty years, and burying them there at the foot, because nobody else would have them. Go up and look. There\'s nobody at the foot.')], [{ t: 'explore', area: 'gallows_rise', label: 'Stand under the gallows', r: 24 }]], pay: { gear: ['waist', 'wrists'] },
  },
  red_hands: {
    level: 9, name: 'Red Handed', giver: 'rudd', after: ['yan_tan'],
    text: 'You mark a sheep red so it\'s yours. Everybody\'s got their own mark, and I\'ve got everybody\'s red. So I know this: there\'s tollmen in the hedges selling mutton with four different people\'s reddle on it.\n\nHere\'s a pot. When one of them\'s beaten and hasn\'t the sense to lie down, get it on his face. It doesn\'t wash off till June. I want to see who comes to market in a scarf.',
    wait: 'Wait till he\'s wobbling. A man who\'s still fighting will get it on you.',
    done: 'Five. Oh, that\'s lovely work, look at your elbow.\n\nThere was a fellow in the inn yesterday with a sack on his head, eating soup under it. Nobody said a word. Dorrie charged him double.',
    goals: [useOn('Pot of Reddle', 'Marking him', 'weak', ['tollman', 'toll_archer'], 5, 'Tollmen marked red', 'long_hedges')], pay: { gear: 'ring', goods: { swift: 2 } },
  },
  bridge_lesson: {
    level: 9, name: 'How One Holds a Bridge', giver: 'brandt', classId: 'warrior', after: ['arrivals'],
    text: 'People think you hold a bridge by standing on it. You hold a bridge by being hit, and not going anywhere, and being hit again. The hitting back is for company.\n\nThe boars down in the hedges come at you in a straight line and don\'t know when to stop. Neither should you. Take eight of them. Stand still when they come. If you step aside, that one doesn\'t count, and I\'ll know, because you\'ll look pleased with yourself.',
    wait: 'Knees. I can see your knees from here.',
    done: 'You walk differently. A bit to the left. That\'ll be the ribs.\n\nThere were six of us on that bridge. I tell it as if there was one, because then nobody asks. Here. It was on the man next to me, and it held longer than he did.',
    goals: [kill('hedge_boar', 8, 'Hedge boars stood up to', 'long_hedges')], pay: { gear: ['weapon', 'chest'], ilvl: 11 }, weight: 1.2,
  },
  quiet_lesson: {
    level: 10, name: 'A Little Quiet', giver: 'imogen', classId: 'mage', after: ['arrivals'],
    text: 'A spell is a sentence. Most of my colleagues shout. The croakers down in the Osiers don\'t, they hum, and it is a spell, and I have sat by an open window for a week and I cannot make out how it ends. Something always interrupts them.\n\nBe that something, only bring me the end of it. Take this bottle. When one of them is nearly done, hold it to its mouth and stop it quickly. Four would do. I think it may be grammar.',
    wait: 'Cork it at once. I had one get out in the bedroom, and the cat has not been the same.',
    done: 'Set them on the sill. Listen. There. It\'s one word, and each of them has a different part of it.\n\nIt isn\'t a word. It\'s a number. Forty-one. Now why would a frog need to count as high as that? You may keep the good stopper. You\'ve earned something that shuts.',
    goals: [useOn('Empty Bottle', 'Catching the last note', 'weak', 'osier_croaker', 4, 'Croakers bottled', 'osiers')], pay: { gear: ['weapon', 'offhand'], ilvl: 12 }, weight: 1.2,
  },
  wind_lesson: {
    level: 10, name: 'An Hour Before You Meet It', giver: 'tam', classId: 'ranger', after: ['arrivals'],
    text: 'Anybody can hit what they\'re looking at. I want you to go and be looked at.\n\nThree places. The bank above the Millrace, the top of Gallows Rise, and the old hurdle in the middle of the Sheepwalks. Stand there until you know what\'s watching you and from where. Don\'t shoot it. Then come and tell me which way the wind was.',
    wait: 'If you didn\'t see anything, go back. There was something.',
    done: 'West, and west, and at the mill none at all. Yes. Nothing stirs at the mill, not the wheels and not the willows, and that\'s why you\'ve still got your hand on your knife.\n\nThat\'s the lesson. The bow\'s only for afterwards. Take a better one.',
    goals: [{ t: 'explore', area: 'millrace', at: by('millrace', { want: 'high' }), r: 24, label: 'The bank above the mill' }, { t: 'explore', area: 'gallows_rise', at: by('gallows_rise', { want: 'high' }), r: 24, label: 'The top of Gallows Rise' }, { t: 'explore', area: 'sheepwalks', r: 26, label: 'The old hurdle' }], pay: { gear: ['weapon', 'offhand'], ilvl: 12 }, weight: 1.2,
  },
};
