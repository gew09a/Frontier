import { ask, collect, defend, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Down at the staithe: mills that stopped, churchgoers in the willows, lamps on the wrong bank, and somebody sitting beside them who has all three pieces of work there are at the bend. Levels 9 to 12. */
export const RIVER: Readonly<Record<string, TaleDraft>> = {
  face_up: {
    level: 12, name: 'Face Up on the Bank', giver: 'maud', ender: 'joan', after: ['wrong_way', 'salt'],
    text: 'Three mills on the river, and not one turning. The grates stop what comes down, and then the wheels stop.\n\nThey\'re on your way. Clear five. When you see what it is, lay it face up, and tell Joan Keel that you did.',
    calls: 'They\'ve been face down long enough!',
    wait: 'Down to the river, and listen. It\'s the sound of a mill not working.',
    done: 'There goes the first wheel. My mother said you couldn\'t hear yourself think for it, and I thought, how lovely.\n\nI sent the boys up with a cart. They\'ve been polite all day.',
    goals: [use('mill_grate', 5, 'Grates cleared', 'millrace')], pay: { gear: ['hands', 'feet'] },
  },
  churchgoers: {
    level: 12, name: 'Churchgoers', giver: 'joan', after: ['downriver'],
    text: 'Boglings can\'t stand each other. That\'s what\'s nice about them. Now they sit in the Osiers in rows, facing downriver, and all lean forward.\n\nBreak it up. I don\'t want there to be a service.',
    calls: 'If they start to hum, come away!',
    wait: 'South of here, in the willow beds. If they start to hum, come away.',
    done: 'It\'s the same on the lake in Briarvale, a woman told me. Rows.\n\nI asked her what they\'d been waiting for. She said that by the time anybody found out, it was too late to wonder.',
    goals: [kill(['osier_bogling', 'osier_croaker'], 10, 'Boglings scattered', 'osiers')], pay: { gear: ['chest', 'shoulders'] },
  },
  withies: {
    level: 12, name: 'Stronger Baskets', giver: 'anstey', after: ['downriver'],
    text: 'My withies are out in the Osiers, seven bundles, and nobody will go in.\n\nBaskets, now, you\'re thinking. You wait till you\'ve to carry somebody up from the water and there\'s nothing to carry them in.',
    calls: 'Tied with red! If it isn\'t tied with red it isn\'t mine!',
    wait: 'They\'re standing in the wet along the bank, tied with red. If it isn\'t tied with red it isn\'t mine.',
    done: 'That\'s hardly swelled. I\'ll do the long ones first. Six foot, with a handle either end.\n\nTake these. My husband says they\'re too good to wear. He\'s got two feet and he\'s saving them.',
    goals: [use('withy_bundle', 7, 'Bundles of withies', 'osiers')], pay: { gear: ['feet', 'hands'] },
  },
  pennies: {
    level: 12, name: 'A Penny Each', giver: 'philippa', after: ['downriver'],
    text: 'Whoever the river gave up, we carried in, with a penny on each eye. For four hundred years.\n\nThere are people lying along the Osiers. Would you look at their eyes? I need to know if they were ours.',
    calls: 'You don\'t have to say anything! If you want to, "carried in" is what we say!',
    wait: 'You don\'t have to say anything. If you find you want to, "carried in" is what we say.',
    done: 'Round marks, like a coin has lain there. So somebody laid them out properly.\n\nAnd then somebody took the pennies back. I knew every hand in that house. I am going to go through them one by one.',
    goals: [use('washed_up', 6, 'The drowned looked at', 'osiers')], pay: { gear: ['neck', 'back'] },
  },
  false_lamps: {
    level: 12, name: 'Lamps on the Wrong Bank', giver: 'lannock', ender: 'trow', after: ['pennies'],
    text: 'Eleven barges in a year, all on the one bend. There\'s a row of lamps, and no water under them.\n\nI asked Dawnhold for men, and Dawnhold sent a form. Put out five, and tell Enoch Trow. He\'s sat by what\'s left of his.',
    calls: 'And as many of the people who light them as feel strongly about it!',
    wait: 'South, past the Osiers, where the bank turns to sand. Count the masts sticking up, and that\'s the place.',
    done: 'Black as a boot out there. That\'s how it ought to look.\n\nTwenty years I steered by the one lamp, and there was always water under it. Then one night they\'d moved it forty yards, and I\'d said good evening to it before I knew.',
    goals: [use('false_lamp', 5, 'Lamps put out', 'barge_graves'), kill(['low_water_man', 'low_water_netter'], 6, 'Low Water men slain', 'barge_graves')], pay: { gear: ['head', 'legs'] },
  },
  forty_hundredweight: {
    level: 12, name: 'Forty Hundredweight', giver: 'trow', ender: 'philippa', after: ['lethera', 'pennies'],
    text: 'Wreckers take wine. These left the brandy and took my papers.\n\nGet five of the bills off them. Not for me, I know what I was carrying. Show the Sister at the staithe, because one word keeps coming up on them, and it\'s "Orla".',
    calls: 'Folded small! Try the hats!',
    wait: 'Folded small. Try the hats.',
    done: 'Lead. Forty hundredweight, to the Abbey. And we never had a roof mended in my time.\n\nIt weighs as much as not burying people. He had them sewn up with it. And he kept the pennies.',
    goals: [collect(['low_water_man', 'low_water_netter'], 5, 'Bills of lading', 'barge_graves', 0.5)], pay: { gear: ['waist', 'wrists'] },
  },
  night_ferry: {
    level: 12, name: 'Rung Once for the Living', giver: 'joan', after: ['downriver'],
    text: 'You ring the bell on the bank, and I come over. Three nights now it\'s rung, and it was nobody living. They hold out a penny.\n\nRing it, stay there, and tell them there\'s no crossing.',
    calls: 'You may have to tell them more than once!',
    wait: 'Once, and then stand your ground. Ringing it twice is only rude.',
    done: 'I sat in the boat with the oars up, and I heard the whole thing.\n\nI think I\'ll leave a lamp out there. They needn\'t come over, but they needn\'t stand in the dark.',
    goals: [defend('ferry_bell', [['unclaimed'], ['drowned_pilgrim'], ['unclaimed', 'drowned_pilgrim']], 12, 'The landing held', 'osiers')], pay: { gear: ['ring', 'trinket'] }, weight: 1.2,
  },
  jess: {
    level: 13, name: 'Low Water', giver: 'trow', after: ['false_lamps'], hard: true, weight: 1.7,
    text: 'Jess Low-Water piloted this bend for twenty years and never scratched a boat. Then somebody asked her to lose one for them. After that I suppose it\'s only arithmetic.\n\nShe\'s on the sand, with her crew. Stop her.',
    calls: 'She\'ll throw a net first! Don\'t be where it lands!',
    wait: 'She\'ll be the one not looking at the water. The rest of them can\'t help it.',
    done: 'She\'d a chart on her. Twenty years of soundings, the best there is of this river.\n\nIt stops at the abbey. She\'s drawn the bank up to the wall, and then she\'s put the pen down.',
    goals: [kill('jess_low_water', 1, 'Jess Low-Water slain', 'barge_graves')], pay: { gear: ['weapon', 'head', 'ring'], rarity: 'rare' },
  },
  chandler: {
    level: 9, name: 'Four Dozen Candles', giver: 'gaunt', ender: 'philippa', after: ['wrong_way'], minLevel: 8, weight: 0.6,
    text: 'A nun from Nether Staithe paid me for four dozen candles, and left them on the counter. She\'d heard the bell.\n\nTake them down to her. And ask Joan Keel first if she\'s eating.',
    calls: 'If she isn\'t, I\'ll put a ham in!',
    wait: 'Keep them dry. They\'re the last of the abbey\'s own, there won\'t be more.',
    done: 'I thought, I\'ll count them again, I\'m sure that\'s only forty-seven. That\'s why I\'m alive, you know.\n\nPut them down there. No. No, light one. It\'s what they\'re for.',
    goals: [ask('joan', 'Ask Joan Keel about the Sister', 'Eating? She eats standing up, at the window, so she can see the river. Tell Perpetua yes to the ham.'), { t: 'talk', label: 'Take the candles to Philippa' }], pay: { goods: { smoked_eel: 4, potion: 2 } },
  },
};
