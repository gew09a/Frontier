import { by, collect, explore, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Eggs, voices, and what a harpy lines her nest with; and who else lives up there, or next door. Levels 17 to 22. */
export const CLIFFS: Readonly<Record<string, TaleDraft>> = {
  eggs: {
    level: 17, name: 'One for the Bird', giver: 'tib',
    text: 'They\'ve got a nest each, and three eggs in it, and you take one. You don\'t take two! I took two when I was seven, and there\'s a bird up there who still goes for me, and I\'ve had four different hats.\n\nSeven eggs. The bonxies think it\'s all theirs, so you\'ll have to see some of them off. And when you\'re at the top, look north, over the water, and tell me if you see smoke. Everybody says it\'s mist. I\'ve been up there about a thousand times, and I\'ve never seen a mist with a chimney.',
    wait: 'One each. She can count to three. She can\'t count to two, but she knows it isn\'t three.',
    done: 'Seven, and none cracked. You can come again.\n\nYou did see it! Straight up, with a kink in. That\'s somebody who can\'t light a stove.\n\nI take a basket over to the rock at the end of the Needles, Mondays. I\'m to leave it and come away, because it\'s for the monks. There aren\'t any monks. I asked Father Crake, and he had a coughing fit that lasted till I\'d gone.',
    goals: [use('bonxie_nest', 7, 'Eggs, one from each', 'gull_camp'), kill('bonxie', 6, 'Bonxies seen off', 'gull_camp')], pay: { gear: ['head', 'feet'] },
  },
  mast: {
    level: 18, name: 'Forty Foot, Straight', giver: 'una', after: ['goats'], weight: 0.9,
    text: 'I want a mast. Forty foot, straight, no knots to speak of. I can\'t tell you what it\'s for, because I don\'t know. I get it in my thumbs. There\'ll be a boat wanting one.\n\nNothing grows here higher than your knee, the wind won\'t have it. So go south, all the way down the road, to the town under the great trees. Tell them Una Cleat wants one, and she\'ll pay in rope. Don\'t let them sell you one with a face on. They\'ll know what I mean, and they\'ll look shifty.',
    wait: 'Straight. If you have to squint to make it straight, it isn\'t.',
    done: 'They\'ll float it round? And they asked what it\'s for, and you said thumbs. Good.\n\nI\'ll clear a space for it on the Hard. Isa will come out and look at the length of it, and look at me. Then she\'ll say, "That\'s a nice piece of wood," and go in. That\'s the trouble with Isa. You can\'t lie to her. She just stands there till you\'ve finished.',
    goals: [explore('goat_rigs', 'The town under the great trees', { at: by('elderwood_town'), r: 60 })], pay: { gear: ['offhand', 'legs'] },
  },
  voices: {
    level: 18, name: 'Where\'s My Other Sock', giver: 'tib', after: ['eggs'],
    text: 'You\'re not to listen to them. I mean it. They sit out on the Needles, and they do people. They did my gran. It was her exactly, calling me in to tea, and I\'d got one foot over the edge before I remembered that we don\'t have tea at that end.\n\nI want it stopped. Get them when they\'re halfway through a word, they can\'t bear that, they go all to pieces. Eight would do it. You\'ll know some of the voices. It\'s not your fault.',
    wait: 'If somebody calls you, count to ten. If it was really your mum she\'ll have come out by then.',
    done: 'It\'s quieter. I can hear the sea go right the way round.\n\nIt was nearly all men they were doing. Did you notice? "Nell." "Morwen, is there any more of that cheese." "Florrie, where\'s my other sock."\n\nThat\'s a funny sort of thing to be shouting off a sinking ship.',
    goals: [kill(['harpy_caller', 'harpy'], 8, 'Harpies shut up', 'needles')], pay: { gear: ['shoulders', 'wrists'] },
  },
  nest_letters: {
    level: 19, name: 'The Lining', giver: 'tib', ender: 'nell', after: ['voices'],
    text: 'They line the nests with paper. It\'s proper paper, with writing on, and it\'s dry. One came off the wind last week, and it was to Nell at the Late Arrival, and I read it. I know you\'re not supposed to.\n\nIt said that the roof leaks and the soup is worse. And it had last month\'s date on. So I thought, I\'ll go and get all of them, and then I thought, I don\'t think I want to be the one who\'s got them. You get them. Six nests. Give them to Nell, and don\'t say who read it.',
    wait: 'Go through the lining with your fingers. If it bites you, that\'s the lodger.',
    done: 'Give me that. That\'s an old one. That\'s years old, that is.\n\nHe\'s put the date wrong. He always does, he, shut that door.\n\n"The roof leaks." Then he can mend it. Eleven years he\'s had! He never mended ours.\n\nYou can\'t read, can you? No. I didn\'t think you could. You\'ve got a kind face, and you can\'t read. Sit down. You\'re having the pudding.',
    goals: [use('harpy_nest', 6, 'Nests unpicked', 'needles')], pay: { gear: ['chest', 'hands'], goods: { suet_pudding: 2 } },
  },
  mother_tongue: {
    level: 19, name: 'In My Voice', giver: 'nell', after: ['nest_letters'], hard: true, weight: 1.6,
    text: 'There\'s a big one, who teaches the rest. I went out on the step last night to call the cat, and I heard me. From over there. "Owen, your dinner\'s out." In my voice. As if I would.\n\nNow there might be people who\'d hear that. On the other side of the water. And think it was meant, and get into a boat. So I want it stopped. When she opens her mouth, don\'t let her finish. She\'ll have learnt yours by now.',
    wait: 'She does me very well. She\'s only got the one thing wrong. She sounds pleased.',
    done: 'I\'ve been out on the step an hour, listening. Not a word.\n\nIt was worse, for a bit. I\'d got used to her. She\'d more patience than me. She never once called him what I call him.\n\nI\'ll have to do it myself, then, won\'t I? OWEN! YOUR DINNER\'S OUT, YOU GREAT LUMP!\n\nThere. It won\'t carry that far. Will it?',
    goals: [kill('mother_tongue', 1, 'Mother Tongue silenced', 'needles')], pay: { gear: ['weapon', 'trinket'], rarity: 'rare' },
  },
  borrowed: {
    level: 20, name: 'Obliged for a Light', giver: 'petra',
    text: 'I sold nine lamps to the farms up on the Dimming, and they\'ve all gone out. They\'re not broken. They\'re just out. Then I had a knock, after dark, a tall fellow in a hat, very civil, and could I oblige him with a light? So I struck him a match. And he took it. I don\'t mean the match.\n\nIt\'s that country next door, where they\'ve no daylight. They\'ve started coming round the neighbours. Light six of them again for me, there\'s oil in them. If you\'re asked, say that you\'ve only just got it going.',
    wait: 'Up past the last wall, on the east side. If it\'s noon and you can\'t see your feet, you\'re there.',
    done: 'I can see all six from the back step. It\'s like having somebody else up.\n\nI had a look for that match. It\'s still in the tray, and it\'s still burning, you can feel the heat off it. It just doesn\'t show. I\'ve put it in a tin. I\'ve been trying to think what I\'d charge for it.',
    goals: [use('cold_lamp', 6, 'Lamps lit again', 'blowhole'), kill('dim_shade', 6, 'Borrowers refused', 'blowhole')], pay: { gear: ['waist', 'back'] },
  },
  man_next_door: {
    level: 21, name: 'There\'s a Point Where It\'s Not', giver: 'petra', after: ['borrowed'], hard: true, weight: 1.6,
    text: 'He\'s been back, and he wasn\'t civil. He\'s got bigger. He\'s got nine or ten lanterns down him now, you can see them through his ribs, still lit, like eggs in a hen. He stood in my doorway and asked me was that all I\'d got. And then he looked up. He was looking at the moon!\n\nHe\'s got four walls and a gate, up on the Dimming, as if he\'d taken the place. I don\'t hold with being a bad neighbour. But there\'s borrowing, and there\'s a point where it\'s not. I think you\'d better go round.',
    wait: 'Take your own light, and don\'t put it down.',
    done: 'Nine lanterns, and two of those aren\'t even mine. And a candle off a cake. And what\'s that? It\'s warm. It\'s like the light you get through a curtain, on a morning when you don\'t have to get up.\n\nI\'m not selling that. I\'ll keep it by the till. If anybody comes in for it, they can describe it to me.',
    goals: [kill('man_next_door', 1, 'The neighbour seen off', 'blowhole')], pay: { gear: ['weapon', 'neck', 'shoulders'], rarity: 'rare' },
  },
  hawser: {
    level: 20, name: 'Safe as Houses', giver: 'walt', after: ['smoke'], hard: true, group: 2, weight: 1.8,
    text: 'You\'ll have noticed we\'ve no boats. Sixty sailors on a rock, and not one boat. People think it\'s the tide.\n\nIt\'s Hawser. He\'s a giant, he lives up on the Ling. He\'s never been anything but good to us. He saw some ships go down, years back, and it upset him, so now when he finds a boat he carries it up the hill and ties it to something, so that it\'ll be safe. He\'s got eleven of ours. I went up to explain. He tied me to a rock for two days, and he brought me a sheep.',
    wait: 'He\'ll throw you a rope. Don\'t catch it. It\'s kindly meant, but don\'t.',
    done: 'All eleven? He\'d greased the rowlocks. He\'d put a bit of sacking over each of them for the frost.\n\nI liked him, you know. He just couldn\'t stand to see a thing go out. I\'ve a wife like that, she used to stand in the door with my hat behind her back.\n\nWell. Drink up. It\'s on the dead.',
    goals: [kill('uncle_hawser', 1, 'Uncle Hawser untied', 'high_ling')], pay: { gear: ['weapon', 'legs', 'back'], rarity: 'rare' },
  },
  gannet: {
    level: 22, name: 'It\'s Called After Her', giver: 'tacey', after: ['hawser'], hard: true, group: 3, weight: 2,
    text: 'What do you suppose that town\'s named for? A little white bird that eats herring? So did I.\n\nShe\'s out on the Far Ness, and she\'s the size of a chapel, and she takes whatever moves on the water. And these boys are thinking of putting sixty men into one boat, and rowing it across in broad daylight, and there\'s not one of them has thought to look up. They never do. I\'ve said that there\'s a thing to be seen to first. I haven\'t said what, or they\'ll want to help. Take people. Take a hat.',
    wait: 'She goes up, she stops, and then she isn\'t up there any more. It\'s the stopping you want to watch for.',
    done: 'It\'s been snowing feathers. Walt\'s out there with his tongue out.\n\nI did write to my sister, you know, to say that I was dead. I was on my way to live with her. She has a spare room, and views. She wrote back that she wasn\'t surprised.\n\nI\'ve never told the boys. They think I stayed for the company. Well, I did. But it was a near thing, with the suppers.',
    goals: [kill('the_gannet', 1, 'The Gannet brought down', 'far_ness')], pay: { gear: ['weapon', 'head', 'shoulders'], rarity: 'rare' },
  },
};
