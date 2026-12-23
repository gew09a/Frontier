import { by, collect, explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Ropes over roofs, stones on the ropes, gravel in the coffins. Everybody tells one everything, and nobody says what it means. Levels 16 to 18. */
export const HAVEN: Readonly<Record<string, TaleDraft>> = {
  twelve: {
    level: 16, name: 'Twelve in a Year', giver: 'quince', ender: 'daw', weight: 0.4,
    text: 'Would you mind if I counted you? One, by road, dry. Thank you. It\'s been a poor month for dry.\n\nTwelve ships were lost on this coast last year. It was twelve the year before, and twelve the year before that. I\'ve asked for a list of the drowned, and there is one, it\'s very neat. I\'ve asked if I might see a body. Only the one, it\'s for the form. They give me tea.\n\nThese are for the harbourmaster, in Gannet Haven. He\'s signed in the wrong box again. And if you should happen to pass a drowned man, do send him down.',
    wait: 'Up over the top, and down to where the water stops. Ask for Daw. He\'ll look ill. Don\'t be alarmed.',
    done: 'The wrong box. Yes. I would have.\n\nIs he well, Mr Quince? I ought to have him up to dinner. He\'s such a pleasant man, and he asks such short questions, and I\'ve got this stomach.\n\nYou\'ll be wanting a bed. That\'s no trouble. We\'ve a great many beds here that are only slept in on the one side.',
    goals: [see('Speak with the harbourmaster')],
  },
  rum: {
    level: 16, name: 'His Share', giver: 'isa',
    text: 'My man\'s boat came in along the Wrack Line, in pieces, over about a week. That\'s eight years ago. The sand moves, and now it\'s giving back the cargo. He had six kegs aboard. Half were his.\n\nI don\'t drink. I\'d like them all the same. West, along the shingle.',
    wait: 'They\'ve his mark on. A fish with a hat.',
    done: 'That\'s them. I\'ll put them where he sat.\n\nThey\'re empty, you know. You could have said. Well, you carried them as if they weren\'t.',
    goals: [use('keg', 5, 'Kegs brought in', 'wrack_line')], pay: { gear: ['hands', 'waist'] },
  },
  stones: {
    level: 16, name: 'One for Each', giver: 'una', after: ['twelve'],
    text: 'It was fresh last night. There\'s a chimney in the harbour, and it isn\'t one of ours. So the ropes want going over. Every roof has one across it, with stones on the end, one stone for each that sleeps underneath. It\'s so the rope knows how much it\'s holding.\n\nHaul me seven of them tight. Foot on the wall, lean back, two turns and tuck it. You needn\'t bother about the stones. It\'s the knots I want looked at.',
    wait: 'If a slate goes past you, that\'s only Tuesday\'s.',
    done: 'Good and hard. That\'ll see out the week.\n\nWhat? Three, on the Tarrys\'. Yes, I know there\'s only her and the girl. I expect that nobody thought to take it off. And at the Skells\', yes. And the Oakums\'. Well, they\'re busy women.\n\nThere\'s a roof down at the Hard that\'s got one stone on it. Isa does her own.',
    goals: [use('roof_rope', 7, 'Ropes hauled tight', 'haven')], pay: { gear: ['back', 'wrists'] },
  },
  jumper: {
    level: 16, name: 'Not the Brown', giver: 'perran',
    text: 'Will you get me some sea glass? The green sort. Not brown, brown\'s only beer. It\'s on the Wrack Line, and I\'m not allowed, because of the crabs.\n\nIt\'s for my dad. He\'s dead, he\'s been dead since I was a baby. He likes green. If I put things on the wall by the boats they\'re gone in the morning, and once there was a whistle.\n\nI need seven. I think he\'s doing a window.',
    wait: 'Not the brown. Brown\'s beer.',
    done: 'That\'s seven! This one\'s got a bubble in.\n\nMum says I\'m not to say "likes". I\'m to say "liked". And there\'s one come home now, in our back room, and she says that\'s him. He hasn\'t got the jumper, though. And I showed him the whistle, and he didn\'t know what it was for.',
    goals: [use('green_glass', 7, 'Green glass found', 'wrack_line')], pay: { gear: ['ring', 'neck'] },
  },
  goats: {
    level: 16, name: 'She Looked Me in the Eye', giver: 'una', after: ['stones'],
    text: 'Something\'s eating my ropes. I know what it is, and so does she. She looked me in the eye.\n\nThe goats are roped themselves, or they\'d be off the edge. So what does a goat do all day on the end of a rope? She eats it. And when that\'s gone, she comes down here of a night and has mine. Get me back the ends, five or so, and I can splice them. Go at them from above. Nothing\'s ever come at a goat from above but weather.',
    wait: 'If she\'s chewing, that\'s evidence.',
    done: 'That\'s my splice, and that one\'s my mother\'s. She did a lovely tuck.\n\nI\'ll steep the next lot in tar and pepper. It won\'t stop them. But there\'s such a thing as making your feelings known.',
    goals: [collect('sea_goat', 5, 'Rope ends', 'goat_rigs', 0.55)], pay: { gear: ['feet', 'legs'] },
  },
  ballast: {
    level: 17, name: 'A Respectable Weight', giver: 'thole', after: ['twelve'],
    text: 'Come in, dear, and mind the coffin. It\'s for Thursday. Poor Mr Penhale, off the Constant Heart. Lost with all hands, and they were such nice hands.\n\nThere\'s never anybody to put in, you see. The sea keeps them. And one can\'t have it empty, it looks so careless, and the bearers will run. So we use stones. There are lovely round ones up on the Goat Rigs, where they turn them out of the fields. Six would be about right. He\'d filled out.',
    wait: 'Smooth ones, dear. They mustn\'t rattle during the prayers.',
    done: 'Oh, those are nice. Eleven stone, near enough. That\'s him to the life.\n\nHave a biscuit. People think it\'s a sad trade, but it\'s mostly sums. So much in from the ships, so much out to the widows, and a little by for candles. In twenty years I\'ve never once had to say no to anybody. You\'d be surprised how few people can tell you that.',
    goals: [use('ballast_stone', 6, 'Round stones', 'goat_rigs')], pay: { gear: ['shoulders', 'chest'] },
  },
  stomach: {
    level: 17, name: 'Something for the Stomach', giver: 'daw', after: ['twelve'],
    text: 'You wouldn\'t have anything for a stomach? No. There\'s a small green plant that grows on the Egg Ledges, scurvy grass. It\'s very bitter. I find that I can keep it down, and I don\'t feel I\'m being spoilt.\n\nSeven bunches, picked fresh. I\'d go for it myself, but the path comes out just above the Hard, and at this time of day Mrs Rowan is on the quay. She looks up. She\'s very civil. She always waves.',
    wait: 'The small leaves. If it\'s pleasant, it\'s something else.',
    done: 'Thank you. Oh, that\'s horrible. That\'s just right.\n\nI\'ve signed thirty-eight certificates since the New Year. "Lost." That\'s all it says on them, it doesn\'t say who by. I did think of that when I had them printed.\n\nThere\'s only one that I ever wrote out by hand. I used the good ink. I did his boots as well, I blacked them, before they shut the lid.\n\nThere, now. That\'s the grass talking.',
    goals: [use('scurvy_grass', 7, 'Bunches picked', 'gull_camp')], pay: { gear: ['waist', 'hands'] },
  },
  heart: {
    level: 17, name: 'Lost With All Hands', giver: 'quince', after: ['ballast'], hard: true, weight: 1.6,
    text: 'They\'ve buried the crew of the Constant Heart. I went, it was most affecting. Now the thing is that I\'ve seen the Constant Heart. I saw her on Tuesday. She was going along the Wrack Line, sideways.\n\nSomething\'s moved in. I\'ve no objection, in principle. But it\'s the only wreck on this coast that nobody has tidied before I got there, and I should so like to see inside. I\'m no use with a sword. I can hold a lamp, if it\'s done before lunch.',
    wait: 'It\'s the one with portholes. I\'m told that the others are only crabs.',
    done: 'No bones. Not so much as a boot. Look at this, though. These were the crew\'s quarters.\n\nThe lockers are empty, and they\'ve been shut. The bunks are made. The blankets have been folded in four with the corners in.\n\nA ship strikes, at night, in a gale, and goes down with everybody aboard, and somebody squares off the blankets? I was nine years at sea. Nobody ever made me fold a thing unless I was going ashore.',
    goals: [kill('constant_heart', 1, 'The Constant Heart boarded', 'wrack_line')], pay: { gear: ['weapon', 'offhand'], rarity: 'rare' },
  },
  calendar: {
    level: 17, name: 'Subject to Weather', giver: 'quince', after: ['heart'],
    text: 'I\'ve been thinking about Thursdays. All of last year\'s twelve went down on a Thursday. It was the first in the month. I put it down to the tides. Then I looked up the tides.\n\nThere\'s a crew on a beach, over on the north side of the water, who call themselves the Black Pennant. They\'ve got lamps, and hooks, and what I can only describe as a timetable. A mate comes by and reads it to them. They\'ll have it in pieces, so that no one of them knows it all. It\'s what I\'d do. Get me five pieces, and we shall see if they make a month.',
    wait: 'Inside pockets. On a still evening one can hear them singing from here. It\'s rather good.',
    done: '"Thursday the fourth, the Swift. First Thursday next month, the Charlotte. The month after, the Merry Andrew, subject to weather."\n\nBut it\'s only the second today.\n\nThese haven\'t sunk yet. The Charlotte hasn\'t even sailed. They\'ve got down what she\'s carrying, and what she\'s insured for, and over here there\'s a column for soup. "Soup, for fourteen." I don\'t understand the soup.',
    goals: [collect(['pennant_hand', 'pennant_gunner', 'pennant_lampman'], 5, 'Pieces of a calendar', 'wreckers_beach', 0.5)], pay: { gear: ['neck', 'head'] },
  },
  // ── Lessons ──
  lean: {
    level: 18, name: 'Lean on It', giver: 'hild', classId: 'warrior', after: ['twelve'], weight: 1.2,
    text: 'You fight as if you were indoors. You put everything into it, and if there\'s nothing there, over you go. Well, here there\'s always something there. It\'s called Skerrow.\n\nGo over to the Bone Yard, and get your back to the sea, and take eight of the Empties. They don\'t hit fast, they hit like a wave does. Don\'t step out of it. Lean in, and let it break, and there\'s a bit of quiet just behind it. That\'s yours. That\'s where you hit.',
    wait: 'You\'re upright. Stop being upright.',
    done: 'You\'re standing crooked. Good. That\'s straight, round here.\n\nMine used to lean in doorways. You\'d have thought he was idle. We had a lintel come down in a blow, and he was in the way of it, with my sister\'s two underneath him, an hour and ten minutes. He talked to them about ducks. He leans, he leant, beautifully.\n\nHere. Hold that badly for a day or two, and it\'ll start to fit.',
    goals: [kill('empty', 8, 'Empties leaned on', 'bone_yard')], pay: { gear: ['weapon', 'chest'], ilvl: 20 },
  },
  corks: {
    level: 18, name: 'That Isn\'t Weather', giver: 'ffion', classId: 'mage', after: ['twelve'], weight: 1.2,
    text: 'Put your hand out of that window, and tell me what you feel. Cold and wet, very good, so would a fish. Now listen to it. There\'s a wind on the Ledges that has been going round and round since Tuesday, and isn\'t on its way to anywhere. Real weather is always on its way to somewhere. That\'s what makes it weather.\n\nStand in three places for me, shut your eyes, and point to where it comes from. The top of the Ledges, the Old Widowhouse, the Goat Rigs. Don\'t tell me what you think. Show me your arm.',
    wait: 'Eyes shut. People always see wind much too early.',
    done: 'South, west, and south-east. Now lay those three on a map, and see where they cross. They all came out of the same door.\n\nI wrote to him about it once, the Keeper. I said, your squalls have corks in them. I got such a polite reply. He said it was only what had been asked for, and that he was being as gentle as he could.\n\nNobody has ever asked me for any. I can\'t decide if I\'m shocked or hurt.',
    goals: [explore('gull_camp', 'The top of the Ledges', { at: by('gull_camp', { want: 'high' }), r: 24 }), explore('widowhouse', 'The Old Widowhouse', { r: 24 }), explore('goat_rigs', 'The Goat Rigs', { r: 26 })], pay: { gear: ['weapon', 'offhand'], ilvl: 20 },
  },
  two_ends: {
    level: 18, name: 'Somebody on the Other End', giver: 'una', classId: 'ranger', after: ['twelve'], weight: 1.2,
    text: 'You shoot all right. I\'ll tell you what\'s the matter with it, you only ever look at where the arrow\'s going.\n\nThere\'s bonxies up on the Ledges that come at you from behind, because they\'ve seen where you\'re looking. Here\'s a length of line. Get one of them tired, and get a loop on its leg, and let it pull. Don\'t hold it. Just feel where it wants to go. Do five, and you\'ll start to know where a thing\'s going to be before it does.',
    wait: 'Loose in the hand. If it burns you\'re holding on to it, and that\'s what I said not to do.',
    done: 'And when you let go, which way did they go? Down, and then out. Yes. They always drop first.\n\nI was on a rope with my sister when I was nine, and it was her end that went light. You don\'t mistake that. So I go round now, last thing, and I give every rope in this town a bit of a pull, to see if there\'s somebody there.\n\nThat isn\'t part of the lesson. The lesson was the drop.',
    goals: [useOn('Length of Line', 'Getting a loop on it', 'weak', 'bonxie', 5, 'Bonxies on a line', 'gull_camp')], pay: { gear: ['weapon', 'offhand'], ilvl: 20 },
  },
};
