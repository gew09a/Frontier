import { ask, collect, defend, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Down at the staithe: mills that stopped, churchgoers in the willows, lamps on the wrong bank. Levels 9 to 12. */
export const RIVER: Readonly<Record<string, TaleDraft>> = {
  face_up: {
    level: 9, name: 'Face Up on the Bank', giver: 'joan', after: ['downriver'],
    text: 'Three mills above us, and not one turning. People say drought. You\'ve got eyes, you can see the water, it\'s up to the sills.\n\nThe grates are full. That\'s all it is. The river brings them down, and the grates stop them, and the wheels stop. Clear me five. Get a good hold and pull. When you see what it is, lay it on the bank, face up. They\'ve been face down long enough.',
    wait: 'North, along the bank. You\'ll hear it. It\'s the sound of a mill not working.',
    done: 'There goes the first wheel. Listen to that. My mother used to say you couldn\'t hear yourself think for it, and I thought, how lovely.\n\nI sent the boys up with a cart, for the ones on the bank. The boys came back very polite. They\'ve been polite all day.',
    goals: [use('mill_grate', 5, 'Grates cleared', 'millrace')], pay: { gear: ['hands', 'feet'] },
  },
  churchgoers: {
    level: 10, name: 'Churchgoers', giver: 'joan', after: ['face_up'],
    text: 'Boglings I grew up with. You\'d get one in the eel trap, and it would call you names. But they never kept company with each other. They can\'t stand each other. That\'s what\'s nice about them.\n\nNow go down to the Osiers and look. They\'re in rows. They sit in the willows in rows, all facing downriver, and every so often they all lean forward. Break it up. I don\'t care how. I don\'t want there to be a service.',
    wait: 'South of here, in the willow beds. If they start to hum, come away.',
    done: 'There\'s a woman came down from Briarvale last week and said it\'s the same on their lake. Rows. And she said it as if it was good news, that it wasn\'t only us.\n\nI asked her what they were waiting for, up there. She said that by the time anybody found out, it was too late to wonder.',
    goals: [kill(['osier_bogling', 'osier_croaker'], 10, 'Boglings scattered', 'osiers')], pay: { gear: ['chest', 'shoulders'] },
  },
  withies: {
    level: 10, name: 'Stronger Baskets', giver: 'anstey', after: ['downriver'],
    text: 'I need withies. We cut them in the first frost and left them in bundles to dry, and then nobody would go in to fetch them, and I can\'t say I blame them, I\'m one of them.\n\nSeven bundles would see me through. I know what you\'re thinking, all this going on and she wants to make baskets. You wait till you\'ve to carry somebody up from the water and there\'s nothing to carry them in.',
    wait: 'They\'re standing in the wet along the bank, tied with red. If it isn\'t tied with red it isn\'t mine.',
    done: 'That\'s good stuff, that\'s hardly swelled. I\'ll do the long ones first. Six foot, with a handle either end.\n\nTake these, I made them for my husband, and he says they\'re too good to wear. That\'s a man for you. He\'s got two feet and he\'s saving them.',
    goals: [use('withy_bundle', 7, 'Bundles of withies', 'osiers')], pay: { gear: ['feet', 'hands'] },
  },
  pennies: {
    level: 10, name: 'A Penny Each', giver: 'philippa', after: ['downriver'],
    text: 'We had one duty at Saint Orla\'s. Whoever the river gave up, we carried in. We found the name if there was one to find. We put a penny on each eye, rang the bell once, and buried them before the next night. That was all. For four hundred years that was all.\n\nThere are people lying along the Osiers. I can\'t go. I\'ve tried, I get as far as the last house. Would you look at their eyes for me? Six of them. I need to know if they were ours.',
    wait: 'You don\'t have to say anything. If you find you want to, "carried in" is what we say.',
    done: 'Marks, but no pennies. On all six? Round marks, like a coin has lain there. So they were laid out properly, and somebody rang for them.\n\nAnd then somebody took the pennies back. I knew every hand in that house. Sit with me a minute. I am going to go through them one by one.',
    goals: [use('washed_up', 6, 'The drowned looked at', 'osiers')], pay: { gear: ['neck', 'back'] },
  },
  false_lamps: {
    level: 11, name: 'Lamps on the Wrong Bank', giver: 'lannock', after: ['face_up'],
    text: 'Eleven barges in a year, all on the one bend. I went out there at night. It\'s very pretty. There\'s a row of lamps, just where a steersman would like one, and just where there\'s no water under it.\n\nThey call themselves the Low Water. I\'ve asked Dawnhold for men, and Dawnhold sent a form. Put out five of the lamps, and as many of the people who light them as feel strongly about it.',
    wait: 'South, past the Osiers, where the bank turns to sand. Count the masts sticking up, and that\'s the place.',
    done: 'Black as a boot out there tonight. I never thought I\'d stand on a bank and be glad I couldn\'t see it.\n\nI\'ve filled in the form. "Number of men required", it says. I\'ve put "none now", and I\'ve put your name, so they\'ll know who to be embarrassed at.',
    goals: [use('false_lamp', 5, 'Lamps put out', 'barge_graves'), kill(['low_water_man', 'low_water_netter'], 6, 'Low Water men slain', 'barge_graves')], pay: { gear: ['head', 'legs'] },
  },
  forty_hundredweight: {
    level: 11, name: 'Forty Hundredweight', giver: 'lannock', ender: 'philippa', after: ['false_lamps', 'pennies'],
    text: 'Here\'s what bothers me. A wrecker takes wine, he takes cloth. These took the bills. I found an empty hull with the brandy still in it, and the captain\'s desk gone.\n\nSomebody didn\'t want it known what was going up and down here. The bills will be on them somewhere, nobody throws paper away in winter. Get me five. Then show them to the Sister, because one word keeps coming up on the ones I\'ve seen, and it\'s "Orla".',
    wait: 'Folded small. Try the hats.',
    done: 'Lead. Two hundredweight of lead, to the Abbey. Eight. Twelve. Forty, all told. And we never had a roof mended in my time.\n\nI know what weighs that much. It weighs as much as not burying people. He had them sewn up with it, and put back in the water, and rang the bell for them, once each. And he kept the pennies.',
    goals: [collect(['low_water_man', 'low_water_netter'], 5, 'Bills of lading', 'barge_graves', 0.5)], pay: { gear: ['waist', 'wrists'] },
  },
  night_ferry: {
    level: 11, name: 'Rung Once for the Living', giver: 'joan', after: ['churchgoers'],
    text: 'There\'s a bell on the bank, on the way down to the Osiers. You ring it and I come over with the boat. That\'s how it\'s been since my grandmother.\n\nThree nights now it\'s rung, and I\'ve gone, and it isn\'t anybody. It\'s several of them, standing in the reeds with their hand out, holding a penny that\'s worn quite blank.\n\nI can\'t take them. I don\'t know where it is they want to go. Ring it for me, and stay there, and tell them there\'s no crossing. You may have to tell them more than once.',
    wait: 'Once, and then stand your ground. Ringing it twice is only rude.',
    done: 'I sat in the boat with the oars up, and I heard the whole thing.\n\nThe last of them left this on the post. She\'d waited her turn. She\'d let the others go in front. I think I\'ll leave a lamp out there. They needn\'t come over, but they needn\'t stand in the dark.',
    goals: [defend('ferry_bell', [['unclaimed', 'unclaimed'], ['unclaimed', 'drowned_pilgrim'], ['unclaimed', 'unclaimed', 'drowned_pilgrim']], 11, 'The landing held', 'osiers')], pay: { gear: ['ring', 'trinket'] }, weight: 1.2,
  },
  jess: {
    level: 12, name: 'Low Water', giver: 'lannock', after: ['forty_hundredweight'], hard: true, weight: 1.7,
    text: 'Jess Low-Water. She was a pilot. She brought boats round that bend for twenty years, and never scratched one. She knows it better than the fish.\n\nThen the abbey asked her to lose a barge for them. One. With something on it that nobody was to find. I suppose after that it\'s only arithmetic.\n\nShe\'s on the sand with her tents and what\'s left of her crew. She\'ll throw a net first. Don\'t be where it lands.',
    wait: 'She\'ll be the one not looking at the water. The rest of them can\'t help it.',
    done: 'She\'d a chart on her. All in her own hand, every shoal, twenty years of soundings. It\'s the best chart of this river there is.\n\nIt stops at the abbey. She\'s drawn the bank, very carefully, up to the wall, and then she\'s put the pen down.',
    goals: [kill('jess_low_water', 1, 'Jess Low-Water slain', 'barge_graves')], pay: { gear: ['weapon', 'head', 'ring'], rarity: 'rare' },
  },
  chandler: {
    level: 9, name: 'Four Dozen Candles', giver: 'gaunt', ender: 'philippa', after: ['downriver'], weight: 0.6,
    text: 'There\'s a nun at Nether Staithe who bought four dozen candles from me two winters back, and paid for them, and left them on the counter. I\'ve never known anybody to go out of a shop so quickly. She\'d heard the bell, and there wasn\'t a service.\n\nI don\'t keep what\'s paid for. Take them down to her. And ask Joan Keel first if she\'s eating, because if she isn\'t I\'ll put a ham in.',
    wait: 'Keep them dry. They\'re the last of the abbey\'s own, there won\'t be more.',
    done: 'I remember the counter. I remember thinking, I\'ll count them again, I\'m sure that\'s only forty-seven.\n\nThat\'s why I\'m alive, you know. I counted them twice. Put them down there. No. No, light one. It\'s what they\'re for.',
    goals: [ask('joan', 'Ask Joan Keel about the Sister', 'Eating? She eats standing up, at the window, so she can see the river. Tell Perpetua yes to the ham.'), { t: 'talk', label: 'Take the candles to Philippa' }], pay: { goods: { smoked_eel: 4, potion: 2 } },
  },
};
