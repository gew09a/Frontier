import { by, explore, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Farms, hops and deer, and what the three teachers of the city have to say. Levels 18 to 22. */
export const COUNTRY: Readonly<Record<string, TaleDraft>> = {
  cellars: {
    level: 19, name: 'A Horrible House', giver: 'elias',
    text: 'Everybody says foragers burnt our farms. We did it ourselves! They\'d have taken the barley. It\'s down the cellars.\n\nLift five of the traps, would you? If it\'s dry, wink at me.',
    calls: 'Under the ash! Dry\'s good! Warm isn\'t, warm is mice!',
    wait: 'Under the ash. Dry\'s good. Warm isn\'t, warm is mice.',
    done: 'Five? Dry? Ha! Then that\'s sixty people through the winter.\n\nThey were so kind about it, in Fairlode. They had a collection. There was a jam. I\'ve got the jam, and I can\'t look at it.',
    goals: [use('cellar_trap', 5, 'Cellars looked into', 'burnt_farms'), kill(['forager', 'forager_bow'], 6, 'Foragers seen off', 'burnt_farms')], pay: { gear: ['shoulders', 'waist'] },
  },
  hop_poles: {
    level: 20, name: 'One Good Gust', giver: 'bines', after: ['home', 'spelled'],
    text: 'That\'s it, then. That\'s the hops done for. There\'s boar in, north of the mills, scratching on the poles.\n\nI don\'t suppose you\'d stand six up? And see to some of the pigs? It won\'t help.',
    calls: 'Lean on it till it bites! It won\'t bite!',
    wait: 'North of the mills. Lean on it till it bites. It won\'t bite.',
    done: 'They\'ll be down by morning.\n\nIt\'s morning. They\'re up. There\'s flowers on them. Well, that\'s worse, that means there\'ll be a frost. Here, I was keeping this for when things went wrong, and I\'ve got no more room for it.',
    goals: [use('hop_pole', 6, 'Hop poles righted', 'hop_gardens'), kill('hop_boar', 6, 'Hop boars slain', 'hop_gardens')], pay: { gear: ['feet', 'wrists'] },
  },
  collars: {
    level: 22, name: 'If Found, Return To', giver: 'strood', after: ['dark_beacon'],
    text: 'Keep your voice down, there\'s a hind.\n\nHounds. Forty, from the good houses, put out to fend. I could shoot them. They sit when you raise your arm. Wear one out, buckle a collar on, and point it downhill. Six.',
    calls: 'Two fingers\' room! They remember what a collar means!',
    wait: 'Buckle at the side. Two fingers\' room.',
    done: 'Six went by. In single file. One had a stick.\n\nThere\'s a cook down in the city who\'s put a bowl out. And some washing woman with odd boots took two. I don\'t care for people. I\'ll allow there\'s degrees.',
    goals: [useOn('Old Collar', 'Buckling the collar', 'weak', 'kennel_hound', 6, 'Hounds collared', 'the_chase')], pay: { gear: ['neck', 'head'] },
  },
  perquisite: {
    level: 23, name: 'The King\'s, by Right', giver: 'strood', after: ['collars', 'true_roll'], hard: true, weight: 1.6,
    text: 'One stag\'s the King\'s, and every autumn he\'d come and take it. Four years he\'s not come.\n\nIt\'s as tall as my hut. It stands on the ride, and waits for him. It\'ll have to be you.',
    calls: 'He\'ll lower his head to you first! It\'s manners! Then get off the line!',
    wait: 'He\'ll lower his head to you first. It\'s manners. Then get off the line.',
    done: 'Did he bow? They do that.\n\nThe hinds have moved down to the stream already. They\'ve stopped looking over their shoulders. I sat there an hour. Nobody came. It was perfect.',
    goals: [kill('perquisite', 1, 'The Perquisite slain', 'the_chase')], pay: { gear: ['weapon', 'chest', 'back'], rarity: 'rare' },
  },
  // ── Three lessons ──
  elbow: {
    level: 21, name: 'Keep the Elbow In', giver: 'isaura', after: ['spelled'], classId: 'warrior', weight: 1.2,
    text: 'You swing as if somebody were watching.\n\nThe footmen of the Terraces stand well, and they don\'t believe that they can lose. Beat one until his knees go. And then, instead of finishing, tuck his elbow in. Five.',
    calls: 'They\'ll hate you for it! You may tell them who sent you!',
    wait: 'Elbow. In. You may tell them who sent you.',
    done: 'Three of them have been here this morning, asking about lessons. I said Wednesday.\n\nThis belonged to a pupil of mine. I had such a nice letter from him. His prose has improved more than his guard ever did.',
    goals: [useOn('A Firm Hand', 'Correcting the elbow', 'weak', 'footman', 5, 'Elbows corrected', 'terraces')], pay: { gear: ['weapon', 'chest'], ilvl: 22 },
  },
  buckets: {
    level: 21, name: 'Practice Is in the Yard', giver: 'loy', after: ['spelled'], classId: 'mage', weight: 1.2,
    text: 'The water on the Slow Meadows has stood so long that it walks about. It\'s bored.\n\nI should like to know what it thinks about. Tire one, dip the jar, and put the lid on. Four, please.',
    calls: 'Before it finishes the thought! If your sleeve\'s wet, it\'s thinking about you!',
    wait: 'Lid on quickly. If your sleeve\'s wet, that one\'s still thinking about you.',
    done: 'Hold it to your ear. It\'s a street. Carts. A woman\'s laughing at somebody. And then, there, boots, and then nothing at all for ever so long.\n\nThat isn\'t boredom. I\'ll have to change my title.',
    goals: [useOn('Stoppered Jar', 'Dipping the jar', 'weak', 'standing_water', 4, 'Jars filled', 'slow_meadows')], pay: { gear: ['weapon', 'offhand'], ilvl: 22 },
  },
  pigeons: {
    level: 21, name: 'Count the Chimneys', giver: 'shaw', after: ['spelled'], classId: 'ranger', weight: 1.2,
    text: 'Forget trees. A city\'s only a wood where the birds have rent to pay.\n\nLook at Dawnhold from Crown Hill, from the swan hedges, from the old Customs House. Tell me what\'s flying over which quarter, and what isn\'t.',
    calls: 'Look at what they\'re avoiding! And don\'t shoot anything!',
    wait: 'Look at what they\'re avoiding. That\'s where to look.',
    done: 'Gulls over the Drip. Good. And over the best streets, up on the hill? Nothing. Not one.\n\nA pigeon\'ll sit on a hangman if he\'s got a crumb in his beard. What do they know about those houses? Have the good bow. You looked.',
    goals: [explore('crown_hill', 'The top of Crown Hill', { at: by('crown_hill', { want: 'high' }), r: 30 }), explore('terraces', 'The swan hedges', { r: 32 }), explore('customs_house', 'The rusted scales', { r: 28 })], pay: { gear: ['weapon', 'offhand'], ilvl: 22 },
  },
};
