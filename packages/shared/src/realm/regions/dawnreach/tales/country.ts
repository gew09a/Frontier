import { by, explore, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Farms, hops and deer, and what the three teachers of the city have to say. Levels 18 to 22. */
export const COUNTRY: Readonly<Record<string, TaleDraft>> = {
  cellars: {
    level: 18, name: 'A Horrible House', giver: 'elias',
    text: 'Ha! No, I\'m not mad, sit down, I\'m warm for the first time in years. See those chimneys? Mine\'s the one that leans. Five farms, burnt in a night. Everybody says foragers.\n\nWe did it ourselves! They\'d have taken the barley for the army. So we had it down the cellars, all of us, and then we lit the roofs. You should have seen us. We were passing the buckets the wrong way.\n\nOnly it\'s rained since, and I daren\'t be seen poking about. Lift five of the traps, would you? Put your arm in. If it\'s dry, wink at me.',
    wait: 'Under the ash. Dry\'s good. Warm isn\'t, warm is mice.',
    done: 'Five? Dry? Ha! Then that\'s sixty people through the winter, and there isn\'t a soul knows it but you and me and them.\n\nThey were so kind about it, in Fairlode. They had a collection. There was a jam. I\'ve got the jam, and I can\'t look at it.',
    goals: [use('cellar_trap', 5, 'Cellars looked into', 'burnt_farms'), kill(['forager', 'forager_bow'], 6, 'Foragers seen off', 'burnt_farms')], pay: { gear: ['shoulders', 'waist'] },
  },
  hop_poles: {
    level: 18, name: 'One Good Gust', giver: 'bines',
    text: 'That\'s it, then. That\'s the hops done for. There\'s boar in, they scratch on the poles, and one goes down and takes the next with it. It\'s like cards.\n\nI said to them, put in oak. They said, Luke, you say that every year. I do say it every year.\n\nI don\'t suppose you\'d stand a few up? Six. It won\'t help. The wind\'ll have them. And if you did for some of the pigs at the same time I\'d be obliged, though I expect there\'s more behind those.',
    wait: 'North of the mills. Lean on it till it bites. It won\'t bite.',
    done: 'They\'re standing. All six? They\'ll be down by morning.\n\nIt\'s morning. They\'re up. There\'s flowers on them.\n\nWell, that\'s worse, that means there\'ll be a frost. Here, take this, I was keeping it for when things went wrong, and I\'ve got no more room for it.',
    goals: [use('hop_pole', 6, 'Hop poles righted', 'hop_gardens'), kill('hop_boar', 6, 'Hop boars slain', 'hop_gardens')], pay: { gear: ['feet', 'wrists'] },
  },
  collars: {
    level: 21, name: 'If Found, Return To', giver: 'strood',
    text: 'Keep your voice down, there\'s a hind.\n\nHounds. Forty of them, from the good houses. A dog\'s a nuisance when you\'ve forgotten you have one. So somebody opens the gate. They think it\'ll hunt. It doesn\'t know how, it\'s been fed off a plate. It finds others, and it learns.\n\nI could shoot them. I\'ve tried. They sit when you raise your arm.\n\nTake these collars. Wear one out till it can\'t bite, get it round the neck, and point it downhill. They remember what a collar means. Six.',
    wait: 'Buckle at the side. Two fingers\' room.',
    done: 'Six went by. In single file. One had a stick.\n\nThere\'s a cook down in the city who\'s put a bowl out. And a lamplighter. And some washing woman with odd boots took two.\n\nI don\'t care for people. I\'ll allow there\'s degrees.',
    goals: [useOn('Old Collar', 'Buckling the collar', 'weak', 'kennel_hound', 6, 'Hounds collared', 'the_chase')], pay: { gear: ['neck', 'head'] },
  },
  perquisite: {
    level: 22, name: 'The King\'s, by Right', giver: 'strood', after: ['collars'], hard: true, weight: 1.6,
    text: 'There\'s one stag that\'s the King\'s. Nobody else may touch it. Every autumn he\'d come and take it, and there\'d be a new one the year after. It\'s not kind, but it\'s a balance.\n\nFour years he\'s not come. That stag was due. He\'s gone on growing. He\'s as tall as my hut, and he\'s killed two bears and a tax collector. He stands on the ride every morning in October, where the King\'s horse used to stand, and he waits. He\'d have liked it done right, I think.\n\nI\'ve written to the palace. The letter came back open, with a biscuit in it. So it\'ll have to be you.',
    wait: 'He\'ll lower his head to you first. It\'s manners. Then get off the line.',
    done: 'Did he bow? They do that.\n\nGive me the end of the antler. That goes to the King, by law. I\'ll put it with the other letters.\n\nThe hinds have moved down to the stream already. They\'ve stopped looking over their shoulders. I sat there an hour. Nobody came. It was perfect.',
    goals: [kill('perquisite', 1, 'The Perquisite slain', 'the_chase')], pay: { gear: ['weapon', 'chest', 'back'], rarity: 'rare' },
  },
  // ── Three lessons ──
  elbow: {
    level: 20, name: 'Keep the Elbow In', giver: 'isaura', classId: 'warrior', weight: 1.2,
    text: 'Show me. No. Again. You swing as if somebody were watching.\n\nNow. A footman of the Terraces stands well, he\'s drilled, he\'s handsome, and he doesn\'t believe that he can lose. That\'s his whole defence. I want you to take it off him. Beat him until his knees go, and then, instead of finishing, put his elbow right. Physically. Take hold of it. Tuck it in.\n\nFive. They\'ll hate you for it. I\'ve been hated by the best officers in the army.',
    wait: 'Elbow. In. You may tell them who sent you.',
    done: 'Three of them have been here this morning, asking about lessons. I said Wednesday.\n\nWhat did you learn? That it\'s harder to correct a man than to kill him. Yes. Any fool can end a thing.\n\nThis belonged to a pupil of mine. I had such a nice letter from him last week. I must say his prose has improved more than his guard ever did.',
    goals: [useOn('A Firm Hand', 'Correcting the elbow', 'weak', 'footman', 5, 'Elbows corrected', 'terraces')], pay: { gear: ['weapon', 'chest'], ilvl: 22 },
  },
  buckets: {
    level: 20, name: 'Practice Is in the Yard', giver: 'loy', classId: 'mage', weight: 1.2,
    text: 'Theory! Come in. Mind the stairs, the fourth one\'s hypothetical.\n\nWhat\'s water? You\'ll say wet. It\'s only wet to you. The Slow Meadows have been standing so long that some of the water\'s given up lying down. It walks about. It\'s bored. I\'ve every sympathy.\n\nI should like to know what it thinks about. Take the jar. Reduce one until it wobbles, then dip, and put the lid on before it finishes the thought. Four, please. The College asked me for a paper on the nature of boredom, and I haven\'t been able to get started.',
    wait: 'Lid on quickly. If your sleeve\'s wet, that one\'s still thinking about you.',
    done: 'Shh. Hold it to your ear.\n\nDo you hear? It\'s a street. Carts. A woman\'s laughing at somebody. This was a town\'s drinking water once, a good long way up. And then, there, boots, and then nothing at all for ever so long.\n\nThat isn\'t boredom. I\'ll have to change my title.\n\nTake that staff off the wall. No, the other. That one\'s holding up the shelf.',
    goals: [useOn('Stoppered Jar', 'Dipping the jar', 'weak', 'standing_water', 4, 'Jars filled', 'slow_meadows')], pay: { gear: ['weapon', 'offhand'], ilvl: 22 },
  },
  pigeons: {
    level: 20, name: 'Count the Chimneys', giver: 'shaw', classId: 'ranger', weight: 1.2,
    text: 'You grew up with trees. Forget trees. A city\'s only a wood where the birds have rent to pay.\n\nWalk round her. Three places: the top of Crown Hill, the swan hedges out on the Terraces, the old scales at the Customs House. Look at Dawnhold from each. Tell me what\'s flying over which quarter, and what isn\'t. Don\'t shoot anything, it only teaches you about that one.\n\nIf you\'re set upon, you\'ve been standing up too straight.',
    wait: 'Look at what they\'re avoiding. That\'s where to look.',
    done: 'Gulls over the Drip, so there\'s fish guts, so they\'re eating. Good. Crows on the Muster Fields. On scarecrows, mind you. Think about that when you can\'t sleep.\n\nAnd over the best streets, up on the hill? Nothing. Not one. No. A pigeon\'ll sit on a hangman if he\'s got a crumb in his beard. What do they know about those houses?\n\nHave the good bow. You looked. Most people report.',
    goals: [explore('crown_hill', 'The top of Crown Hill', { at: by('crown_hill', { want: 'high' }), r: 30 }), explore('terraces', 'The swan hedges', { r: 32 }), explore('customs_house', 'The rusted scales', { r: 28 })], pay: { gear: ['weapon', 'offhand'], ilvl: 22 },
  },
};
