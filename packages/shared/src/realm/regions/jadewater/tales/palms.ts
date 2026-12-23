import { ask, by, collect, defend, explore, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** A village of people off wrecks, and the one wreck they do not talk about. Levels 26 to 28. */
export const PALMS: Readonly<Record<string, TaleDraft>> = {
  off_what: {
    level: 26, name: 'Off What?', giver: 'dorcas',
    text: 'Off what? What ship. You can\'t have walked, nobody walks here. Well, you\'re muddy enough. Off the road, then. We\'ll put you down as that.\n\nWe\'ve a rule. Whoever washes up gets a supper, and whoever gets a supper brings something for the next one\'s. It\'s crab. It\'s always crab. The big ones down in the Stilt Roots, six claws. And look in on Benno at the gate, so he can cut your notch.',
    wait: 'South of the fence, where the trees stand on their toes. They throw things. You\'d not expect it of a crab.',
    done: 'That\'s a good claw. That\'s four people.\n\nMy gran came ashore with a trunk, a parrot cage and a husband, and she kept the trunk. Never unpacked it. We opened it when she died, and it was all winter things. Now sit. This is Zilla off the Goodwife. This is off the road. There, you\'re introduced.',
    goals: [ask('benno', 'Have your notch cut', 'Off the road? That\'s new. Hold still. I\'ve a notch for everybody that\'s come ashore since I was a lad, and they all face the water. I\'ll have to cut yours the other way about.'), collect('stilt_crab', 6, 'Crab claws', 'stilt_roots', 0.6)], pay: { gear: ['wrists', 'hands'], goods: { leaf_crab: 2 } },
  },
  rain_for_salt: {
    level: 27, name: 'A Fair Price for Rain', giver: 'kesh', after: ['off_what'],
    text: 'Look at this. A jar, in a ditch, full to the lip, and a frog sitting in it. Where I come from they\'d hang the frog.\n\nI\'ll tell you my trade, because you smell of wet and you have an honest face. These people have no salt. By noon their fish has opinions. So I bring salt, and they say what do you want for it, and I say, that. What, they say. That, what\'s falling on your heads. They think the sun has been at me. Fetch me six jars out of the Stilt Roots, stopped with wax, before somebody explains it to them.',
    wait: 'Full. If one comes back not full, somebody has drunk from it, and you and I would have to talk.',
    done: 'Six. Put them down softly.\n\nIt\'s nine days home, over the hills. On the sixth I come up on the ridge, and it stops, like the edge of a carpet. My grandfather used to say that in his grandfather\'s day it went on down the other side. Everybody\'s grandfather says so. We\'re great ones for grandfathers.\n\nDon\'t thank me. At home we\'d just stand here for a bit and both look at it.',
    goals: [use('rain_jar', 6, 'Jars stopped with wax', 'stilt_roots')], pay: { gear: ['neck', 'ring'] },
  },
  beacon: {
    level: 27, name: 'That\'s How You Know It\'s Working', giver: 'benno', after: ['off_what'], weight: 1.2,
    text: 'My hip\'s gone. I want somebody to stand by the beacon tonight, that\'s the fire up past the last house. You put driftwood on it. That\'s the job.\n\nThe salvors don\'t care for it. When it\'s lit, ships see the rock, and if ships see the rock then there\'s nothing on the beach for Nell\'s people in the morning. So they come and kick it out. My father had his arm broken over that fire. I asked him once who it was for, there\'d not been a ship in years. He said, that\'s how you know it\'s working.',
    wait: 'Dry stuff underneath, wet stuff on top. They\'ll wait till you\'re bent over.',
    done: 'I saw it from my bed. I made them prop me up. It burned right through till it got light.\n\nThere was a night it wasn\'t lit. Nine years back. It was my watch, and it was that wet, and I thought, well, who\'s going to be out in this.',
    goals: [defend('beacon', [['salvor', 'salvor'], ['salvor', 'salvor_gun'], ['salvor', 'salvor', 'salvor_gun']], 27, 'The beacon kept burning', 'punctual_shore')], pay: { gear: ['shoulders', 'head'] },
  },
  bales: {
    level: 27, name: 'Imported Goods', giver: 'dorcas', after: ['off_what'],
    text: 'There\'s crates come up on the shore north of here. They\'ve been coming up for years, there\'s a ship under there as long as a street. It\'s got S.S.C. burnt in every bale.\n\nNell Twice-Sold\'s people haul them out, dry them, and sell them over in Verdance for imports. And who buys them? The Company does! It\'s the Company\'s own cloth. They\'ve bought some of it four times. We laughed till we were ill, and then we thought about it a bit longer. Roll six of them up above the tide for us. Nell\'s lot will have views.',
    wait: 'Stamped on the end. If it says "Finest Overseas", that\'s the same stamp with another one on top.',
    done: 'This one\'s been dyed. That\'s the third colour it\'s been.\n\nIt was funny, you see, so long as nobody said the ship\'s name. She\'s the Punctual. They\'ve a picture of her in the Company office, with a calendar under it. We all go in there to sell them wine. And we\'re all of us very interested in the ceiling.',
    goals: [use('company_bale', 6, 'Bales above the tide', 'punctual_shore'), kill(['salvor', 'salvor_gun'], 6, 'Salvors seen off', 'punctual_shore')], pay: { gear: ['chest', 'legs'] },
  },
  nell: {
    level: 28, name: 'Twice Sold', giver: 'dorcas', after: ['bales'], hard: true, weight: 1.6,
    text: 'Nell was off something herself once, she\'ll not say what. She was down on that beach before any of us the night the Punctual struck. She could have pulled out people. She pulled out brandy.\n\nShe\'s got her tents up on the shore, and a price on everything. She\'ll offer you something. She offered me my own gran\'s parrot cage. Don\'t buy. Don\'t stand where the guns are pointing, and when she comes at you with the sabre she comes dead straight, she can\'t abide waste.',
    wait: 'If she says it\'s a bargain, hit her.',
    done: 'We\'ve been through her book. What she sold, who to, what she got. Very neat. And at the back there\'s a page that isn\'t sales. "Cook. Man with a red beard. Two Miss Hallorans, holding hands." She\'d stood there with her arms full and put down everybody she could see.\n\nShe might have told us. We\'d wondered for years about the man with the red beard.',
    goals: [kill('nell', 1, 'Nell Twice-Sold slain', 'punctual_shore')], pay: { gear: ['weapon', 'offhand', 'feet'], rarity: 'rare' },
  },
  leech_wife: {
    level: 28, name: 'Fish on the Step', giver: 'zilla', after: ['off_what'], hard: true, weight: 1.6,
    text: 'We get a fish on the step. Every house, every morning, since before I had the inn. We call it luck.\n\nMy pot-boy sat up for it. He says it\'s a hat. It comes out of the mangroves about four with a basket, and goes along the wall, and it puts a fish at each door and counts us through the window. There\'s a woman under it. The hat\'s never the same one twice, and none of them was ever hers.\n\nShe\'s been keeping us. Like hens! I\'d like to know what for, and then I\'d like it to stop.',
    wait: 'She\'ll mutter, and it closes her up again. So interrupt her. It\'s rude, but there we are.',
    done: 'Sixty hats. On pegs, brushed, with a name in every one. That\'s the Lark. That\'s the Patience. This one\'s got a feather, he\'d have been proud of that.\n\nSo that\'s where they went, the ones that never came up the beach. And us she fed. I can\'t work it out. Either she was waiting till there were enough of us, or she liked having somebody to cook for. It was always such good fish.',
    goals: [kill('leech_wife', 1, 'The Leech Wife slain', 'stilt_roots')], pay: { gear: ['head', 'trinket'], rarity: 'rare' },
  },
  mail: {
    level: 28, name: 'Nine Years Late', giver: 'benno', after: ['beacon', 'bales'],
    text: 'I\'ll say it quick. The Punctual was the Company\'s ship. She was to fetch them all home from Verdance. She struck here, and we stood on the beach, and in the morning we said somebody ought to go over and tell them. And then it was the next morning.\n\nHer mast\'s still up. Go and put your hand on it for me. I can\'t tell a mast I\'m sorry, I\'ve tried. Then cut the mail loose. It\'s in tarred sacks, you see them at low water. Five will do for a start.',
    wait: 'Flat of the hand. She was elm, my father said. He\'d gone out as far as his neck.',
    done: 'Bone dry. Whoever tarred these knew what he was about.\n\nHere\'s one for Mercy Pell. This is for the harbour office. There\'s a whole sack to the Company. They wrote all this down on the other side of the sea, and they thought it\'d be a fortnight. Dorcas! Dorcas, come over here. I\'m going to need you to stop me putting it back.',
    goals: [[explore('punctual_shore', 'A hand on the mast', { at: by('punctual_shore', { want: 'shore', within: 150 }), r: 24 })], [use('mail_sack', 5, 'Mail sacks cut free', 'punctual_shore')]], pay: { gear: ['back', 'ring'] },
  },
  telling: {
    level: 28, name: 'Whoever Is Good Enough', giver: 'dorcas', ender: 'ottoline', after: ['mail'], weight: 0.7,
    text: 'We\'ve had a meeting. It was short. Nobody would say anything, so then we all knew.\n\nTake the mail over to Verdance, to the harbourmaster who says she isn\'t. Give her the one with her own office on it first. Don\'t explain it, she\'ll read faster than you can talk. And say we\'re sorry about the wine. Nine years we\'ve been going over there with it, and they pour it out, and every one of them drinks to the ship.',
    wait: 'Take the mule if you like. It\'s not a thing one wants to be early with.',
    done: 'Give me a moment. "We have pleasure in appointing Mr. Edmund Crane, who travels by the Punctual, and who will relieve whoever is good enough to be holding the fort."\n\nThen he was coming. He was as good as here. I\'d have seen their light from this window, if there\'d been one, and I\'ve kept his chair so nicely.\n\nWhoever is good enough. That\'s me, isn\'t it? That\'s who that is.',
    goals: [{ t: 'talk', label: 'Take the mail to Ottoline Crewe' }], pay: { goods: { leaf_crab: 3, potion: 2 } },
  },
};
