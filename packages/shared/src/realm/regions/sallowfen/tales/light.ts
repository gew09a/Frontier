import { by, collect, defend, explore, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/**
 * The thread of the fen (`page`): after dark a light goes up in the south, stays up for as long as it takes to say one thing, and goes down.
 * Everybody has seen it, and everybody has another word for it: a barge, a robber's lamp, a moth, marsh gas, the shine on a window, a dead man
 * with a candle, a heron. Each of them can be looked into, where that person lives, and each time it goes up again. It is Sabeth, the first
 * Reeve's wife, who holds the hurdles, and it means that she cannot any more. For ninety years they have taken it to mean "send me another one".
 * Four of its pages stand with the stories they belong to: arrivals (keep.ts), short_reed and nineteenth (stilts.ts), tobias (waiting.ts).
 * The first is Nib's, who counts everything, and so is the last: there is one more light, in the north, and that one does not ask.
 */
export const LIGHT: Readonly<Record<string, TaleDraft>> = {
  riding_lights: {
    page: 2, level: 12, name: 'Somebody Left It On', giver: 'wilkin', after: ['arrivals'], weight: 0.6,
    text: 'A light? That\'ll be a barge. They come down with the lamp still going, and nobody aboard. It can burn for a week. I always think that\'s rather loyal.\n\nWould you turn them down, on the Drift? There are four.',
    calls: 'There\'s a little wheel on the side! Say something to it first! I do!',
    wait: 'There\'s a little wheel on the side. Say something to it first. I do.',
    done: 'All four? Then we can both stop looking.\n\nOh. It\'s gone up again. It is further off than the Drift, isn\'t it? I think I\'ll sit on this side of the desk. One can\'t see it from this side.',
    cheers: 'The Reeve will know! She always knows what a thing is before I do!',
    goals: [use('riding_light', 4, 'Riding lights turned down', 'drift')], pay: { gear: ['head', 'back'] },
  },
  false_lights: {
    page: 3, level: 13, name: 'There Is No Light', giver: 'idony', after: ['riding_lights'], weight: 0.8,
    text: 'Nib again. Very well. Item, lamps, at Hurry Bend. They hang them out over the shallows, and a barge takes them for a landing. That is your light in the south.\n\nFive, to be put out. After that I should be obliged if nobody saw anything.',
    calls: 'And you need not tell Nib that you went!',
    wait: 'South, over the bridges. They are not even good poles.',
    done: 'Five. Then that is the end of it.\n\nNo. I know that it is still there. I have known it since I was six. Kindly go and ask somebody who isn\'t Reeve.',
    cheers: 'The boglings sit and look at things all day! Ask one of those!',
    goals: [use('false_light', 5, 'False lights put out', 'hurry_bend')], pay: { gear: ['wrists', 'legs'] },
  },
  not_a_moth: {
    page: 4, level: 14, name: 'It Is Not a Moth', giver: 'dribble', after: ['false_lights'], weight: 0.9,
    text: 'They say it is a moth. I have looked at our moths, and they are not it. But I have only ever looked from the back.\n\nLook at five of them from the front. I would like to be wrong. It would be quieter.',
    calls: 'Do not let it look at you first. It is warm, and then it is not.',
    wait: 'They go round and round. That is how one knows it is a moth.',
    done: 'No. A moth goes round. That one goes up, and it waits, and it goes down. It is polite.\n\nI think it is somebody who has a question. Ask the ones who dig. They have the light in their eyes all evening.',
    goals: [collect('lantern_moth', 5, 'Moths, seen from the front', 'lantern_island', 0.7)], pay: { gear: ['neck', 'hands'] },
  },
  unlicensed: {
    page: 5, level: 14, name: 'Applying for Drainage', giver: 'ambrose', ender: 'dorcas', after: ['not_a_moth'], weight: 0.7,
    text: 'Ah, the light! Marsh gas, my dear friend. It rises, it burns, it sinks. It is the land itself, applying for drainage.\n\nThere are five such flames at the Cuttings. Lay a turf on each, and yours will go out with them. Then do tell my forewoman. She stands and looks at it.',
    calls: 'Do mind the eyebrows! One is never quite the same without!',
    wait: 'A wet turf, and stand to one side.',
    done: 'Gas. And did yours go out? No. Gas can\'t hold still.\n\nThat\'s an arm. On the downs at lambing you\'d hold your lamp up so, for the next hill. And whoever that is, she\'s tired. At Easter it was a hand higher.',
    cheers: 'They shout at each other about it in Mudhaven! At least they shout!',
    goals: [use('gas_flame', 5, 'Flames put out with a turf', 'cuttings'), see('Tell Dorcas Mudge')], pay: { gear: ['waist', 'shoulders'] },
  },
  wave_back: {
    page: 6, level: 15, name: 'Nobody Has the Manners to Wave', giver: 'harriet', after: ['unlicensed'],
    text: 'A moth? It\'s a woman with a lamp, you great turnip! And in ninety years nobody\'s had the manners to wave.\n\nBella\'s good sheet is up on a pole, out on the Give. Hold it high, till somebody looks.',
    calls: 'Higher! Bella, they\'re not going to hold it high enough!',
    wait: 'Out past the hat. The crabs don\'t care for washing.',
    done: 'It went up TWICE! Did you see? Up, and down, and up!\n\nOh, I don\'t like that. There\'s somebody IN there.\n\nThe Folly was built for looking at it. You go and look. I\'m going to sit down.',
    goals: [defend('good_sheet', [['cockle_crab'], ['long_eel'], ['cockle_crab']], 15, 'Bella\'s sheet held up', 'give')], pay: { gear: ['chest', 'feet'] },
  },
  clean_window: {
    page: 7, level: 15, name: 'It\'s Only My Window', giver: 'caleb', after: ['wave_back'], weight: 0.7,
    text: 'Oh, that\'s me. That\'s the glass. I do it every Thursday, with vinegar, and it catches the evening.\n\nI don\'t like to think I\'ve been bothering anybody. Turn over four of the panes that fell, and then sit on the bench and watch. You\'ll see that it stops.',
    calls: 'Mind the edges! And don\'t breathe on them, I\'ve just done them!',
    wait: 'Four panes, face down. Then the bench. The left side\'s the comfortable one.',
    done: 'It didn\'t stop. Well. I did think that it was a lot of shine for vinegar.\n\nIt goes up as high as this sill, and no higher. You\'d only know that if you\'d lived here.',
    cheers: 'Ansel Oar, out east, does lamps for the dead! He\'d know if one had got up!',
    goals: [[use('folly_pane', 4, 'Panes turned over', 'folly')], [explore('folly', 'The bench below the window', { at: by('sallowfen_ruin_3', 's', 14), r: 10 })]], pay: { gear: ['trinket', 'wrists'] },
  },
  no_post: {
    page: 8, level: 16, name: 'Not One of Mine', giver: 'ansel', after: ['clean_window'], weight: 0.9,
    text: 'We leave a lamp with them, the first nine nights. So it\'ll be one of mine, that\'s got up and taken it along.\n\nGo round the new ones and put the lamps out. Five, there should be. If there\'s one short, I\'ll go and have a word.',
    calls: 'Pinch it, don\'t blow! It\'s rude to blow!',
    wait: 'Five. By the posts where the wood\'s still yellow.',
    done: 'All five. Nobody\'s missing.\n\nThen she isn\'t one of mine. And there\'s only one sort I\'ve never been asked to do a post for. "Gone to sea." They go from the Stilts.\n\nI ought to have wondered.',
    goals: [use('grave_lamp', 5, 'Lamps pinched out', 'posts')], pay: { gear: ['head', 'legs'] },
  },
  shutters: {
    page: 9, level: 16, name: 'We Call It a Heron', giver: 'bet', after: ['no_post'], weight: 0.8,
    text: 'Shut the door. Is it shut?\n\nWe don\'t look at it. It\'s a heron. But the wind has had five of our shutters, and now you can see it from the beds, and the children ask.\n\nThey\'ll be in the dead wood, east. I\'ll have them up by tonight.',
    calls: 'The green ones! And if you look south, you look at your feet!',
    wait: 'Green ones. If the roots have got hold of one, ask, and then pull.',
    done: 'So tonight we shan\'t see it, and it\'ll go up just the same.\n\nWhen it does, somebody goes to sea. This time it\'s Wenna. You\'ll have seen her, on the roof.\n\nNow you know why it\'s a heron.',
    cheers: 'Ask Mercy Kettle! Not in here!',
    goals: [use('lost_shutter', 5, 'Shutters brought back', 'standing_wood')], pay: { gear: ['shoulders', 'chest'] },
  },
  relief: {
    page: 11, level: 17, name: 'Out on Loan', giver: 'ines', after: ['short_reed'], weight: 0.8,
    text: 'I\'ve had that for a candle. I put the soup on by it.\n\nBut over there they label everything. So if somebody\'s got a lamp out, there\'s a gap on a shelf, and a label. West, among the lamps. Look along four of them, and read me the gap.',
    calls: 'Read it, don\'t take it! She\'ll want to know where to put it back!',
    wait: 'Not the lamps. The place where there isn\'t one.',
    done: '"Lamp. Hers. Out on loan. Up: cannot hold it. Down: will try."\n\nI\'ve stood watches. That\'s somebody asking to be relieved! And every time she\'s asked, they\'ve sent her a girl to hold the other end.',
    goals: [use('lamp_shelf', 4, 'Shelves of lamps read', 'keeping')], pay: { gear: ['ring', 'back'] },
  },
  answer: {
    page: 14, level: 18, name: 'Up, and Hold It There', giver: 'caleb', after: ['nineteenth'], hard: true, weight: 2.2,
    text: 'You want her lit? I\'ve kept the wick trimmed. I never liked to ask what for.\n\nUp, and don\'t bring it down. On the downs that\'s "coming", Mrs Mudge says. They\'re waiting for you to start, all round the fen.\n\nAnything out there that\'s lost its way will want to come in. You\'ll have to stand in the door.',
    calls: 'Gently with the wheel! She\'s been cleaned a good deal more than she\'s been used!',
    wait: 'Light her, and stand in the door. I\'ll be behind you. I\'ve got a cloth.',
    done: 'It\'s gone up. And it isn\'t going down! Like somebody who\'s heard the gate.\n\nThere\'s Reedwick. That\'s Mudhaven, that\'s every window they\'ve got. That\'s the Stilts! They\'ve taken the shutters off!\n\nI never knew that there were so many of us.',
    cheers: 'Tell Nib! She\'ll want to count them!',
    goals: [defend('great_lamp', [['marsh_light'], ['settled'], ['late_passenger'], ['standing_water']], 18, 'The Folly lit, and kept lit', 'folly')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  not_ours: {
    page: 15, level: 18, name: 'The One That Doesn\'t Ask', giver: 'nib', ender: 'skerrow:isa', after: ['answer'], weight: 0.6,
    text: 'I counted them, and I ran out of page! Even the Reeve!\n\nOnly there\'s one that isn\'t ours. It\'s north, past the big wood, where the cliffs are. It\'s ever so pretty. It goes round and round, and it never waits.\n\nI don\'t think that one\'s asking. I think it wants something. Would you go and see whose it is?',
    calls: 'Ask whoever counts! There\'s always somebody who counts! You\'ll still be number eleven!',
    wait: 'North, till there are cliffs. Ask whoever counts. There\'s always somebody.',
    done: 'A girl on a bridge, who counts them in. Well. Then there\'s two of us.\n\nDon\'t look at that one for too long. The one to find your way by has been dark for eleven years. We get a good many who come for the light. They\'re up behind the chapel.',
    goals: [see('Find whoever counts, in Skerrow')], pay: { goods: { potion: 3, eel_pie: 2 } },
  },
};
