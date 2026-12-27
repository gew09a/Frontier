import { collect, escort, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Cinderwell: ground that is tired, ropes that are short, and two hundred people waiting for the weather. Levels 40 to 42. */
export const FIELDS: Readonly<Record<string, TaleDraft>> = {
  arrivals: {
    level: 40, name: 'Where Is the Smoke', giver: 'hamo', ender: 'tamar', weight: 0.4,
    text: 'Look up. No, higher. That\'s her, that\'s Old Mother. People come all this way and they say, where\'s the smoke? And I say, you\'re eleven years late, madam, have a crust.\n\nIf it\'s work you want, see Tamar Threefall by the longhouse. If she\'s got a stick in her hand, don\'t ask about the stick. Or do, it\'ll take her an hour, and I\'ve a load of squash to get out from under these horses before they find out what it is.',
    wait: 'The longhouse. It\'s the long one.',
    done: 'Did he do the one about the smoke? He does it for everybody. His father had one that went the other way round.\n\nYou\'ve legs, you\'ve a weapon, and you didn\'t laugh. Come in, mind your head. I\'ll tell you what we\'ve got here. It won\'t take long, because what we\'ve got is nothing, and I mean that as a measurement.',
    goals: [see('Speak with Tamar Threefall')],
  },
  depth: {
    level: 40, name: 'Nothing, to the Nearest Finger', giver: 'tamar', after: ['arrivals'],
    text: 'There\'s a stick in every field on the Long Acres, and on the first of the month somebody reads them. Three fingers of ash is a year. Four\'s a good one. An arm, and you dig for the goat. Then you sow in it while it\'s warm, and you could sow buttons.\n\nI\'ve written nought for ten years. I know what the sticks say. But my knees are done, and if nobody goes and reads them it isn\'t a nought any more, it\'s only a gap in the book. Six will do me for this month.',
    wait: 'Read it at the ground, not standing up. People cheat without meaning to.',
    done: 'Nought, nought, nought, nought, nought, and here you\'ve put "none". That\'s a stranger for you. I\'ll leave it in, it brightens the page.\n\nIt\'s how one counts, you see. My mother was married in a two-finger year. I had my first in the year of the arm. If you ask me how old Midge is, I\'ve got to use numbers, like a shop.',
    goals: [use('depth_stick', 6, 'Depth sticks read', 'long_acres')], pay: { gear: ['head', 'feet'] },
  },
  rye: {
    level: 40, name: 'Bread of the Eleventh Year', giver: 'bethan',
    text: 'Sit. Not that one, it\'s got a bad leg. It\'s squash today. It\'s been squash since spring, because Wilf grows it and he can\'t stop, and I\'m a cook, I\'m not a magician.\n\nI want to bake. Bring me seven sheaves of black rye off the Long Acres, the good ears, if you can tell which those are. Shake it first. No, don\'t shake it, you\'ll lose the half of it. There\'s beetle in it, it crunches, so you\'ll know. A gentleman from the harbour told me that was the finest seed loaf he\'d ever had in his life, and I said, yes, seeds.',
    wait: 'Seven. And wipe your feet on something that isn\'t my rye.',
    done: 'Give it here. Oh, you poor things, look at you. When I was a girl you couldn\'t close your hand round an ear of this.\n\nRight. Out of my light. Sieve, stone, salt. It\'ll be flat, and it\'ll be grey, and it\'s going to be bread if I have to stand over it all night. You\'re having the crust. Don\'t argue. Somebody\'s got to show the others that it\'s safe.',
    goals: [use('rye_sheaf', 7, 'Sheaves of black rye', 'long_acres')], pay: { goods: { black_crust: 4, potion: 2 } }, weight: 0.9,
  },
  beetles: {
    level: 40, name: 'A Little House for Her', giver: 'wilf',
    text: 'There she is! Isn\'t she coming on? A hundred and ten pounds, and she\'s only been trying since Thursday. I know you\'re not meant to have a favourite. She\'s going up to the show in Slagholm, if I can get her there without anything taking a bite out of her, and that\'s the beetles, you see, they come up for the warm, and they\'ll go through a squash like it was a door. I mean like it was open.\n\nBut the shells on them! Hard as plate. If I\'d six good backs I could build her a little house. Would you? They come in threes, so it\'s soon over, I should think.',
    wait: 'Shells, mind, not legs. I\'ve got legs.',
    done: 'Oh, those are slates! Those are proper slates, look how they lie, she\'s got a better roof than I have now, haven\'t you, yes you have.\n\nI was up half the night again. I thought it was finally coming down, the sky had that look. It was a goose. Here, these were in the shed, under the string. I don\'t know whose they were but he must have been a careful man, they\'re hardly bent.',
    goals: [collect('clinker_beetle', 6, 'Good beetle shells', 'long_acres', 0.5)], pay: { gear: ['hands', 'wrists'] },
  },
  old_iron: {
    level: 40, name: 'Good Iron, Badly Thrown Away', giver: 'ragna',
    text: 'Slagholm throws out more iron than I\'ve ever owned. They cart it all the way down here to do it, so as not to have to look at it. It\'s on the Clinker Heaps, stuck in the slag like currants.\n\nSix lumps. Knock the glass off. There\'s a crew there who call themselves Slagjacks and say that the heap\'s theirs. I went and asked them for a paper that says so, and they threw a boot at me. It was a good boot. Move them along.',
    wait: 'If it rings, it\'s iron. If it swears, it\'s a Slagjack.',
    done: 'Good weight. Hang on. What\'s this one? That\'s a hinge. That\'s a hinge as big as my door.\n\nWho makes a hinge like that? I\'ll tell you what\'s queer about it, it isn\'t worn, it\'s cooked. It\'s been so hot that it\'s gone to layers, like an onion. You\'d have to hang a gate in her actual mouth.\n\nLeave it there, I want to look at it some more.',
    goals: [use('old_iron', 6, 'Lumps of old iron', 'smelters_camp'), kill(['slagjack', 'slagjack_slinger'], 6, 'Slagjacks moved along', 'smelters_camp')], pay: { gear: ['waist', 'legs'] },
  },
  strongest: {
    level: 40, name: 'The Strongest in the World', giver: 'ox',
    text: 'Roll up, roll up. Ox is nine, and Ox is the strongest in the world, and on Sunday Ox will lift six boulders, each one bigger than Ox, one after the other, and it\'s a crust to get in.\n\nThey\'re from the Pumice Fields. You mustn\'t tell anybody about pumice. You just bring me six, and when you come through the gate you\'ve got to go like this, like it\'s killing you. And could you do something about the kites? They took my cape. They thought it was a lamb.',
    wait: 'Go like THIS. With your teeth.',
    done: 'That was really good! You did the noise! Mr Addle came out to look, and he never comes out.\n\nPut that one there. No, there. Ox has got to walk all the way round it first and spit on his hands.\n\nMy dad\'s never seen it. He\'s on a boat somewhere, he went to find some better ground. I do posters, and I give them to people who are going to the harbour. I put the day on and everything.',
    goals: [use('boulder', 6, 'Boulders lifted', 'pumice_fields'), kill('ash_kite', 6, 'Kites taught a lesson', 'pumice_fields')], pay: { gear: ['back', 'chest'] },
  },
  short_rope: {
    level: 41, name: 'Rope\'s Short', giver: 'corm', after: ['depth'],
    text: 'Rope\'s short.\n\nTwelve fathom, my father\'s rope. Always reached. Put on two more last summer. Put on five.\n\nField wells. Don\'t know. Four of those. Let it down till it\'s slack, tie a knot, bring me the ropes.',
    wait: 'Slack. Then a knot.',
    done: 'Nineteen fathom. That one\'s nineteen.\n\nWater doesn\'t go up and down like that. Water\'s lazy. If it\'s gone, then what it was lying on has gone.\n\nThey say she\'s sleeping. I\'ve slept. I don\'t get smaller.\n\nThat\'s the most I\'ve said since the wedding, and there I was asked.',
    goals: [use('field_well', 4, 'Wells measured', 'long_acres')], pay: { gear: ['neck', 'ring'] }, weight: 0.9,
  },
  ricks: {
    level: 41, name: 'Lights in the Acres', giver: 'tamar', after: ['depth'],
    text: 'You\'ll have seen lights in the fields, after dark. That\'s cinderwicks. They\'re what is left over when a house burns down with nobody there to put it out. My grandmother told me so, and she was against candles generally.\n\nThey used to live up in her by the thousand, like sparrows in a chimney. Now they\'re in my ricks, trying to get in out of the cold, and you can guess how that ends. Beat out five, please, and see off whatever is standing round them looking sorry.',
    wait: 'Wet sacking. Beat down, not across.',
    done: 'Five saved, or four and a half. That one will do for smoking hens.\n\nI was watching you from the gate. The last one got past you, and it went and stood under the lamp on the wall, and held both its hands out to it. My father used to stand like that when he came in from the goats.\n\nI moved the lamp a bit lower. I don\'t know why I\'m telling you.',
    goals: [use('smoking_rick', 5, 'Ricks beaten out', 'long_acres'), kill('cinderwick', 8, 'Cinderwicks seen off', 'long_acres')], pay: { gear: ['shoulders', 'back'] },
  },
  old_harrow: {
    level: 42, name: 'Who Ploughs at Night', giver: 'wilf', after: ['beetles', 'depth'], hard: true, weight: 1.6,
    text: 'Now don\'t tell Tamar, she\'s enough on. Somebody\'s ploughing my west field! By night, straight as a ruler, four foot deep and no hoof marks, and my first thought was, well, that\'s neighbourly.\n\nThen he ploughed the shed. It\'s a worm. Old Harrow, my dad called him, he said he was as long as a Sunday. And he\'s coming this way a furrow a night, and she\'s only got a house made of beetles.\n\nSquash\'ll fetch him up. Not her! Three of her sisters, in the open rows. He comes up right where you\'re standing, so don\'t get fond of the place.',
    wait: 'If the ground hums, step off it. If it stops humming, I should run.',
    done: 'Is he? Right through? Oh.\n\nOnly I went to have a look, while you were at it, at the rows he turned back in the spring. And there\'s rye in them. It\'s up to here. It\'s green! He\'s been fetching it up from underneath, the old deep ash, the good stuff, every night, all by himself. And I was going to bill him for the shed.\n\nWhat do I tell her? She\'s been sleeping ever so well with him going up and down.',
    goals: [[use('bait_spot', 3, 'Squash laid out', 'long_acres')], [kill('old_harrow', 1, 'Old Harrow slain', 'long_acres')]], pay: { gear: ['weapon', 'chest'], rarity: 'rare' },
  },
  // ── The Waiting Ground ──
  bowls: {
    level: 41, name: 'What Is in the Bowl', giver: 'midge', ender: 'sanna',
    text: 'My mum\'s at the tents. You can see them from the barn roof, if somebody lifts you up. Ox did it, but he went red.\n\nShe\'s got a bowl, and when there\'s ash in it she\'s coming home. She went when I was eight and I\'m ten. I\'m not allowed over there, because of the shouting ones. So would you look? In some of the bowls? You don\'t have to say it was for me.\n\nAnd if you see her, she\'s called Sanna. She\'s got my ears.',
    wait: 'They don\'t like it when you look. Be quick, and say sorry.',
    done: 'Dust. Yes, it would be, it\'s been so dry. Jonas says that dust is how it begins.\n\nWho asked you to look? No, don\'t tell me. Somebody with ears.\n\nSay I\'ve nearly finished. I know I said that the last time. But if I get up now, then what was it all for?',
    goals: [use('waiting_bowl', 5, 'Bowls looked into', 'waiting_ground'), { t: 'talk', label: 'Find Midge\'s mother' }], pay: { gear: ['trinket', 'neck'] },
  },
  shoes: {
    level: 41, name: 'Whose Shoes', giver: 'bethan', after: ['bowls'],
    text: 'You\'ve been over there. Were they barefoot? All of them? That\'s what I thought, and now I can\'t get it out of my head.\n\nThey gave up their shoes the first winter, Jonas Brim told them they\'d no need, she\'d be coming to them. Two hundred pair. Now I\'ve a cousin who deals in shoes, and there\'s not been one pair sold, not here, not in the harbour. So where are they? You can\'t eat a shoe. I\'ve read how it\'s done and you can\'t.\n\nPut a few of those shouting ones on their backs and see what they\'ve got in the hems. Five of them should tell us something.',
    wait: 'I\'ve got one of my own out the back, on the block. I keep looking at it.',
    done: 'Buckles. All black. This one\'s melted. That\'s a child\'s.\n\nHe\'s burnt them. What for? They were good shoes. It isn\'t for the warmth, there\'s not one of them has been warm in two years. What do you get from a shoe, if you burn it? You get a buckle, and you get.\n\nOh, he hasn\'t. Tamar! Tamar, leave the stick!',
    goals: [collect(['bowl_bearer', 'barefoot'], 5, 'Scorched buckles', 'waiting_ground', 0.5)], pay: { gear: ['waist', 'hands'] },
  },
  full_bowl: {
    level: 42, name: 'The Full Bowl', giver: 'tamar', after: ['shoes'], hard: true, weight: 1.6,
    text: 'Every one of them has got an empty bowl but Jonas Brim. His is always full, right up, fine grey ash, and he holds it up in the evenings so they can see she keeps her promises. Now we know what it is. He\'s shown two hundred people their own shoes.\n\nI could laugh. But they carried a woman in to me last month who had starved, and she\'d told them not to bother with soup, since she was so close.\n\nHe\'ll call down cinders, and when he\'s hurt he stops and prays himself better, so be rude and interrupt. Bring me the bowl. I\'m not having him bury it and make a grave of it.',
    wait: 'He does believe it, you know. I think that\'s the part I can\'t forgive.',
    done: 'It\'s not even warm. He might have warmed it.\n\nDo you know what he said to me, when he came? He said, I want them to have something to look at till it\'s real. And I thought, that\'s a kind man.\n\nI\'ve been and stood up on a crate and told them. I held out the bowl. Nobody spoke. Then an old fellow at the back said, "Mine had a lucky penny in the heel," and came and had a look for it. And that was the end of it, they all came to look.',
    goals: [kill('jonas_brim', 1, 'Jonas Brim silenced', 'waiting_ground')], pay: { gear: ['offhand', 'weapon', 'neck'], rarity: 'rare' },
  },
  sanna_home: {
    level: 42, name: 'Somebody to Go in Front', giver: 'sanna', ender: 'midge', after: ['bowls', 'full_bowl'],
    text: 'They\'ve gone very quiet over there. Some of them are asking the way home, out loud, as if they\'d come from another country.\n\nI know about the bowl. I\'m not talking about the bowl. It\'s only that I\'ve sat here for two years, and there\'s the well, look, and I\'d have to walk in past it with everybody knowing. And the ones who won\'t have it are standing about in between. They\'re not nice.\n\nWould you go in front? I don\'t mind if you talk. Not about her. Tell me about somewhere with a great deal of weather.',
    wait: 'My hands keep feeling about for the bowl. I\'ve put them in my sleeves.',
    done: 'She\'s asleep. She sat down by the stove and she went to sleep with her mouth open. She\'s got dust all in her hair. I looked at it for ages. It\'s only dust.\n\nShe said sorry, and I said, what for. I know what for. I only wanted her to have to say it a bit longer.',
    goals: [escort('sanna', 'cinderwell', [['barefoot'], ['barefoot', 'bowl_bearer']], 42, 'Sanna brought home', 'That\'s our roof. That\'s her on it. She isn\'t waving. She\'s counting how many of us there are, to see if it\'s right. You go on. I\'ll do the last bit by myself.')], pay: { gear: ['shoulders', 'back'] },
  },
  to_slagholm: {
    level: 41, name: 'Not a Twelfth Letter', giver: 'tamar', ender: 'crumb', after: ['short_rope', 'ricks'], weight: 0.4,
    text: 'I\'ve written to Slagholm every year since it stopped, and every year I get a nice letter back about barley. I\'ll not write a twelfth. You carry it in your head: the ropes are short, the wicks are in the ricks, the ground\'s finished, and Cinderwell would like to know what they\'ve done to her.\n\nIt\'s the best part of a day. Halfway there you\'ll find a man called Hodder, mending the road. Ask him if it\'s still there. I\'m not being funny.',
    wait: 'The north road. If it stops, wait a bit, he may be under it.',
    done: 'From Cinderwell, are you? On my road? Which bit did you come over, the good bit?\n\nThere isn\'t a good bit. I only ask people that to see what they\'ll say.',
    goals: [see('Find the man who mends the road')],
  },
};
