import { ask, by, collect, defend, explore, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** A village of people off wrecks, and the one wreck they do not talk about. Levels 26 to 28. */
export const PALMS: Readonly<Record<string, TaleDraft>> = {
  off_what: {
    page: 4, level: 27, name: 'Off What?', giver: 'marjory', ender: 'cassia', after: ['change_for_silver'],
    text: 'Off what? Nobody walks here. Benno will cut you a notch. Then it\'s six crab claws, for the next one\'s supper.\n\nThat\'s the divers, up at Held Breath. Gran gave one of them her winter coat for that tag. Ask whoever\'s counting.',
    calls: 'They throw things! You\'d not expect it of a crab!',
    wait: 'South of the fence, where the trees stand on their toes. They throw things. You\'d not expect it of a crab.',
    done: 'Twenty-seven. Supper? By the fire. Twenty-eight.\n\nMy great-grandfather brought that up. He got a winter coat for it. He said that it was tied to something, down in the Sunken Courts, and the knot was so good that he kept it. Twenty-nine.',
    goals: [ask('benno', 'Have your notch cut', 'Off the road? That\'s new. Hold still. I\'ve a notch for everybody that\'s come ashore, and they all face the water. I\'ll have to cut yours the other way about.'), collect('stilt_crab', 6, 'Crab claws', 'stilt_roots', 0.6)], pay: { gear: ['wrists', 'hands'], goods: { leaf_crab: 2 } },
  },
  rain_for_salt: {
    level: 27, name: 'A Fair Price for Rain', giver: 'kesh', after: ['change_for_silver'],
    text: 'A jar, in a ditch, full to the lip, and a frog sitting in it. Where I come from they\'d hang the frog.\n\nI bring salt, and all I want is what falls on their heads. Six jars from the Stilt Roots, please.',
    calls: 'Quickly, before somebody explains it to them!',
    wait: 'Full. If one comes back not full, somebody has drunk from it, and you and I would have to talk.',
    done: 'Six. Put them down softly.\n\nOn the seventh day home the rain stops, like the edge of a carpet. My grandfather said that once it went on down the other side. Don\'t thank me. At home we\'d just both look at it.',
    goals: [use('rain_jar', 6, 'Jars stopped with wax', 'stilt_roots')], pay: { gear: ['neck', 'ring'] },
  },
  beacon: {
    level: 27, name: 'That\'s How You Know It\'s Working', giver: 'benno', after: ['change_for_silver'], weight: 1.2,
    text: 'My hip\'s gone. Would you stand by the beacon tonight? When it\'s lit, no ship strikes, and Peg\'s salvors get nothing. So they kick it out.\n\nThere\'s not been a ship in years. My father said, that\'s how you know it\'s working.',
    calls: 'Dry stuff underneath, wet stuff on top! They\'ll wait till you\'re bent over!',
    wait: 'Dry stuff underneath, wet stuff on top. They\'ll wait till you\'re bent over.',
    done: 'I saw it from my bed. It burned right through till it got light.\n\nThere was a night it wasn\'t lit. Nine years back. It was my watch, and it was that wet, and I thought, well, who\'s going to be out in this.',
    goals: [defend('beacon', [['salvor', 'salvor'], ['salvor', 'salvor_gun'], ['salvor', 'salvor', 'salvor_gun']], 27, 'The beacon kept burning', 'punctual_shore')], pay: { gear: ['shoulders', 'head'] },
  },
  bales: {
    level: 27, name: 'Imported Goods', giver: 'marjory', after: ['change_for_silver'],
    text: 'There\'s a ship under the shore north of here. Peg Second-Hand\'s people dry her cargo, and sell it in Verdance, to the Company. It\'s the Company\'s own cloth! They\'ve bought some of it four times.\n\nRoll six bales above the tide for us.',
    calls: 'Peg\'s lot will have views!',
    wait: 'Stamped on the end. If it says "Finest Overseas", that\'s the same stamp with another one on top.',
    done: 'It was funny, so long as nobody said the ship\'s name. She\'s the Punctual. They\'ve a picture of her in the Company office, with a calendar under it.\n\nWe go in there to sell them wine, and we\'re all of us very interested in the ceiling.',
    goals: [use('company_bale', 6, 'Bales above the tide', 'punctual_shore'), kill(['salvor', 'salvor_gun'], 6, 'Salvors seen off', 'punctual_shore')], pay: { gear: ['chest', 'legs'] },
  },
  peg: {
    level: 28, name: 'Twice Sold', giver: 'marjory', after: ['bales'], hard: true, weight: 1.6,
    text: 'The night the Punctual struck, Peg was down on that beach before any of us. She could have pulled out people. She pulled out brandy.\n\nShe\'ll offer you something. She offered me my own gran\'s parrot cage. Don\'t buy.',
    calls: 'If she says that it\'s a bargain, hit her!',
    wait: 'If she says it\'s a bargain, hit her.',
    done: 'We\'ve been through her book. At the back there\'s a page that isn\'t sales. "Cook. Man with a red beard. Two Miss Hallorans, holding hands."\n\nShe\'d stood there with her arms full, and put down everybody she could see. She might have told us.',
    goals: [kill('peg', 1, 'Peg Second-Hand slain', 'punctual_shore')], pay: { gear: ['weapon', 'offhand', 'feet'], rarity: 'rare' },
  },
  leech_wife: {
    level: 31, name: 'Fish on the Step', giver: 'zilla', after: ['off_what', 'with_her'], hard: true, weight: 1.6,
    text: 'We get a fish on the step, every house, every morning. We call it luck. My pot-boy sat up for it.\n\nIt\'s a woman under a hat. She looks in, to see how we\'re sleeping. She pinched his arm, and shook her head.',
    calls: 'She\'s been feeding us! Like geese! And I\'ve been frying it in butter!',
    wait: 'She\'ll mutter, and it closes her up again. So interrupt her. It\'s rude, but there we are.',
    done: 'There was a slate, with all of us on it. "Blue door, coming on nicely. Widow at the end, leave till spring." That\'s me.\n\nAnd you know, it was good fish. Forty years, and there\'s never been another soul got up at two on my account.',
    goals: [kill('leech_wife', 1, 'The Leech Wife slain', 'stilt_roots')], pay: { gear: ['head', 'trinket'], rarity: 'rare' },
  },
  mail: {
    level: 31, name: 'Nine Years Late', giver: 'benno', after: ['beacon', 'bales', 'with_her'],
    text: 'The Punctual was to fetch them all home from Verdance. She struck here, and we said, somebody ought to go and tell them. And then it was the next morning.\n\nPut your hand on her mast. Then cut the mail loose. Five sacks.',
    calls: 'Flat of the hand! She was elm, my father said!',
    wait: 'Flat of the hand. She was elm, my father said. He\'d gone out as far as his neck.',
    done: 'Bone dry. Whoever tarred these knew what he was about. Here\'s one for Connie Hatch. There\'s a whole sack to the Company.\n\nMarjory! Marjory, come over here. I\'m going to need you to stop me putting it back.',
    goals: [[explore('punctual_shore', 'A hand on the mast', { at: by('punctual_shore', { want: 'shore', within: 150 }), r: 24 })], [use('mail_sack', 5, 'Mail sacks cut free', 'punctual_shore')]], pay: { gear: ['back', 'ring'] },
  },
  telling: {
    level: 31, name: 'Whoever Is Good Enough', giver: 'marjory', ender: 'crewe', after: ['mail'], weight: 0.7,
    text: 'We\'ve had a meeting. Nobody said anything, so then we all knew.\n\nTake the mail to the harbourmaster in Verdance. Don\'t explain it, she\'ll read faster than you can talk. And say we\'re sorry about the wine. They drink to that ship with it.',
    calls: 'It\'s not a thing one wants to be early with!',
    wait: 'Take the mule if you like. It\'s not a thing one wants to be early with.',
    done: '"Mr. Edmund Crane, who travels by the Punctual, will relieve whoever is good enough to be holding the fort."\n\nThen he was coming. I\'d have seen their light from this window. Whoever is good enough. That\'s me, isn\'t it?',
    goals: [{ t: 'talk', label: 'Take the mail to Philomena Crewe' }], pay: { goods: { leaf_crab: 3, potion: 2 } },
  },
};
