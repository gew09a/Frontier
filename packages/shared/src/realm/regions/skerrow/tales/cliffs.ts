import { by, collect, explore, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Eggs, voices, and what a harpy lines her nest with; and who else lives up there, or next door. Levels 17 to 22. */
export const CLIFFS: Readonly<Record<string, TaleDraft>> = {
  eggs: {
    level: 17, name: 'One for the Bird', giver: 'tib', after: ['two_sails'], minLevel: 16,
    text: 'Three eggs in a nest, and you take one. I took two once, and there\'s a bird who still goes for me.\n\nFive, up on the Egg Ledges. And from the top, look north, and tell me if you see smoke.',
    calls: 'See the bonxies off! They think it\'s all theirs!',
    wait: 'One from each nest. She can\'t count, but she knows when it isn\'t three.',
    done: 'You did see it! Straight up, with a kink in. That\'s somebody who can\'t light a stove.\n\nI take a basket over that way, Mondays, for the monks. There aren\'t any monks. I asked Father Crake, and he coughed till I\'d gone.',
    goals: [use('bonxie_nest', 5, 'Eggs, one from each', 'gull_camp'), explore('gull_camp', 'The top, and a look north', { at: by('gull_camp', { want: 'high' }), r: 26 })], pay: { gear: ['head', 'feet'] },
  },
  mast: {
    level: 21, name: 'Forty Foot, Straight', giver: 'una', after: ['date_on_it'], minLevel: 18, weight: 0.9,
    text: 'I want a mast. Forty foot, straight. I can\'t tell you what it\'s for. I get it in my thumbs.\n\nGo south, to the town under the great trees, and tell them Una Cleat pays in rope.',
    calls: 'Don\'t let them sell you one with a face on!',
    wait: 'Straight. If you have to squint to make it straight, it isn\'t.',
    done: 'They asked what it\'s for, and you said thumbs. Good.\n\nIsa will look at the length of it, and look at me. Then she\'ll say, "That\'s a nice piece of wood," and go in. That\'s the trouble with Isa. You can\'t lie to her.',
    goals: [explore('goat_rigs', 'The town under the great trees', { at: by('elderwood_town'), r: 60 })], pay: { gear: ['offhand', 'legs'] },
  },
  voices: {
    level: 20, name: 'Where\'s My Other Sock', giver: 'colm', after: ['you_never_saw_me'], minLevel: 18,
    text: 'They sit out on the Needles, the harpies, and they do people. They do ME. "Florrie, where\'s my other sock!" All down the coast, in my voice! She\'ll think I\'ve still not found it.\n\nGet eight, when they\'re halfway through a word.',
    calls: 'If somebody calls you, count to ten! Your mum would have come out by then!',
    wait: 'If somebody calls you, count to ten. If it was really your mum she\'ll have come out by then.',
    done: 'It\'s quieter. You can hear the sea.\n\nI did shout that, you know. Off the cliff, every night, the first year. I thought she might be out with the washing. I never did find it.',
    goals: [kill(['harpy_caller', 'harpy'], 8, 'Harpies shut up', 'needles')], pay: { gear: ['shoulders', 'wrists'] },
  },
  nest_letters: {
    level: 20, name: 'The Lining', giver: 'owen', ender: 'nell', after: ['voices'], minLevel: 18,
    text: 'I write to Nell. I don\'t send them, I\'m dead. I leave them on the sill. And then the wind gets in, and after the wind it\'s birds.\n\nThey line their nests with me, on the Needles. Get them out, six nests. And if you should be passing the Late Arrival. No. Yes. No.',
    calls: 'If the lining bites you, that\'s the lodger!',
    wait: 'Go through the lining with your fingers. If it bites you, that\'s the lodger.',
    done: 'Give me that. That\'s years old, that is. "The roof leaks." Then he can mend it. Eleven years he\'s had! He, shut that door.\n\nYou can\'t read, can you? No. I didn\'t think you could. Sit down. You\'re having the pudding.',
    goals: [use('harpy_nest', 6, 'Nests unpicked', 'needles')], pay: { gear: ['chest', 'hands'], goods: { suet_pudding: 2 } },
  },
  mother_tongue: {
    level: 20, name: 'In My Voice', giver: 'nell', after: ['nest_letters'], hard: true, weight: 1.6,
    text: 'I went out to call the cat, and I heard me. From the Needles. "Owen, your dinner\'s out."\n\nNow there might be people who\'d think it was meant, and get into a boat. I want it stopped.',
    calls: 'Don\'t let her finish! She\'ll have learnt yours by now!',
    wait: 'She does me very well. She\'s only got the one thing wrong. She sounds pleased.',
    done: 'Not a word. It was worse, for a bit. I\'d got used to her. She\'d more patience than me.\n\nI\'ll have to do it myself, then, won\'t I? OWEN! YOUR DINNER\'S OUT, YOU GREAT LUMP! There. It won\'t carry that far. Will it?',
    goals: [kill('mother_tongue', 1, 'Mother Tongue silenced', 'needles')], pay: { gear: ['weapon', 'trinket'], rarity: 'rare' },
  },
  borrowed: {
    level: 20, name: 'Obliged for a Light', giver: 'petra', after: ['date_on_it'], minLevel: 19,
    text: 'The lamps I sold up on the Dimming have all gone out. Then a tall fellow asked me for a light. And he took it. I don\'t mean the match.\n\nLight six again for me.',
    calls: 'If you\'re asked, say that you\'ve only just got it going!',
    wait: 'Up past the last wall, on the east side. If it\'s noon and you can\'t see your feet, you\'re there.',
    done: 'I can see all six from the back step. It\'s like having somebody else up.\n\nThat match is still in the tray, and you can feel the heat off it. It just doesn\'t show. I\'ve been trying to think what I\'d charge for it.',
    goals: [use('cold_lamp', 6, 'Lamps lit again', 'blowhole'), kill('dim_shade', 6, 'Borrowers refused', 'blowhole')], pay: { gear: ['waist', 'back'] },
  },
  man_next_door: {
    level: 21, name: 'That Isn\'t Borrowing', giver: 'petra', after: ['borrowed'], hard: true, weight: 1.6,
    text: 'He\'s been back, with nine or ten lanterns down him. And then he looked up. He was looking at the moon!\n\nHe\'s up on the Dimming, as if he\'d taken the place. You\'d better go round.',
    calls: 'Take your own light, and don\'t put it down!',
    wait: 'Take your own light, and don\'t put it down.',
    done: 'Nine lanterns, and two of those aren\'t even mine. And what\'s that? It\'s like the light you get through a curtain, when you don\'t have to get up.\n\nI\'m not selling that. If anybody comes in for it, they can describe it to me.',
    goals: [kill('man_next_door', 1, 'The neighbour seen off', 'blowhole')], pay: { gear: ['weapon', 'neck', 'shoulders'], rarity: 'rare' },
  },
  hawser: {
    level: 20, name: 'Safe as Houses', giver: 'walt', after: ['smoke'], hard: true, group: 2, weight: 1.8,
    text: 'Sixty sailors, and not one boat. It\'s Hawser, up on the Ling. He\'s a giant. He carries boats up the hill, and ties them to something, to be safe.\n\nHe\'s got eleven of ours.',
    calls: 'He\'ll throw you a rope! Don\'t catch it! It\'s kindly meant, but don\'t!',
    wait: 'He\'ll throw you a rope. Don\'t catch it. It\'s kindly meant, but don\'t.',
    done: 'All eleven? He\'d put a bit of sacking over each of them for the frost.\n\nI liked him, you know. He just couldn\'t stand to see a thing go out. I\'ve a wife like that. Well. Drink up. It\'s on the dead.',
    goals: [kill('uncle_hawser', 1, 'Uncle Hawser untied', 'high_ling')], pay: { gear: ['weapon', 'legs', 'back'], rarity: 'rare' },
  },
  gannet: {
    level: 22, name: 'It\'s Called After Her', giver: 'tacey', after: ['hawser'], hard: true, group: 3, weight: 2,
    text: 'What do you suppose that town\'s named for? She\'s out on the Far Ness, the size of a chapel.\n\nThe boys want to row across in broad daylight, and not one has thought to look up. Take people.',
    calls: 'She goes up, she stops, and then she isn\'t there any more! Watch for the stop!',
    wait: 'She goes up, she stops, and then she isn\'t up there any more. It\'s the stopping you want to watch for.',
    done: 'It\'s been snowing feathers.\n\nI did write to my sister, you know, to say that I was dead. She wrote back that she wasn\'t surprised. The boys think I stayed for the company. Well, I did. But it was a near thing, with the suppers.',
    goals: [kill('the_gannet', 1, 'The Gannet brought down', 'far_ness')], pay: { gear: ['weapon', 'head', 'shoulders'], rarity: 'rare' },
  },
};
