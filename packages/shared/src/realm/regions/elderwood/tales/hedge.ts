import { collect, defend, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Thornglade and the charcoal burners: who has been burning what, and who glued the moss on. Levels 14 to 16. */
export const HEDGE: Readonly<Record<string, TaleDraft>> = {
  by_your_leave: {
    level: 14, name: 'By Your Leave', giver: 'bettany', weight: 0.4,
    text: 'Stop there! Not you, you\'re all right. Your foot. That\'s Little Spite you\'re about to tread on.\n\nYou\'re going in, are you? Everybody\'s going in. Then you knock first. Any tree, out there by the road, three times, and you say what you want, and you wait. It\'s not religion. You\'d do it at a door.\n\nTake what falls, ask for what stands. That\'s the whole of the law here, and I\'ve saved you a week.',
    wait: 'Three knocks. And wait! The waiting\'s the bit people leave out.',
    done: 'And? Nothing. No. It used to do something. A nut, or a creak, or you\'d just sort of know. I\'ve knocked on that one every morning since I was six, and for three years now it\'s been like knocking on a wall.\n\nI still do it. My sister says I\'m being polite to timber. Go on in and get dry. Well. Go on in.',
    goals: [use('asking_tree', 1, 'Knocked, and waited', 'windfalls')],
  },
  fallen_twice: {
    level: 14, name: 'The One With the Nail In', giver: 'bettany', after: ['by_your_leave'],
    text: 'There was a storm two winters back and down they all came, south of here, both sides of the road. We cleared it. It took a month, and I thought, that\'s that.\n\nOnly it keeps wanting clearing! Hew dragged a bough off on Monday, and on Tuesday it was there again. The same bough. It\'s got a nail in it. So would you take what\'s on the road off the road? And look behind you while you do it. There\'s boars live under that lot, and wolves who live on the boars.',
    wait: 'If you find one with a nail in, tell me which side of the road. I\'m keeping a list.',
    done: 'With the nail? I knew it! Nobody believes me, it\'s because I tell them so many things.\n\nIt isn\'t being dropped there, is it. It\'s coming back. It\'s got a place it wants to lie, and there\'s our road on top of it.',
    goals: [use('fallen_bough', 5, 'Boughs dragged off the road', 'windfalls'), kill(['mast_boar', 'fern_wolf'], 6, 'Boars and wolves driven off', 'windfalls')], pay: { gear: ['hands', 'legs'] },
  },
  oak_tongue: {
    level: 14, name: 'It Has Fooled Two Magistrates', giver: 'dunstan', after: ['by_your_leave'], weight: 0.8,
    text: 'There is no meat in this house. I prefer to be open about it. Here one has to ask the pig, and in my experience the pig declines.\n\nWhat there is, is oak tongue. It grows out of the side of a dead trunk. It is red, it bleeds when it is cut, and fried with enough onion it has fooled two magistrates. Seven good ones, please. The Windfalls have more dead trunks than they know what to do with.',
    wait: 'If it pulls away from the knife, it was not a mushroom.',
    done: 'Look at the grain on that. My wife used to say, shut your eyes and it\'s beef. I told her I would rather keep them open and know.\n\nShe went off with a butcher. I have had eleven years to see the humour in it, and some evenings I nearly do.',
    goals: [use('oak_tongue', 7, 'Oak tongues cut', 'windfalls')], pay: { goods: { oak_steak: 3, potion: 2 } },
  },
  old_stagger: {
    level: 15, name: 'Like a Man Going to Bed', giver: 'bettany', after: ['fallen_twice'], hard: true, weight: 1.6,
    text: 'All right. I\'ve seen him. I was going to tell you it was the moon.\n\nHe\'s the biggest that came down that night. He lies across the road of an evening, ever so neat, like a man going to bed, and in the morning he\'s up and standing about among the trees, and the road\'s clear, and there\'s nobody there. Only on Thursday the post cart was in the way when he lay down.\n\nHe brings both arms down at once, so don\'t be under them. I\'d want to be told that, so I\'m telling you.',
    wait: 'He\'s not bad. He\'s tired, and he\'s in the way. I\'ve an uncle like it.',
    done: 'Is he lying down properly? Both ends?\n\nIt\'s not right, a tree not being let fall over. Two years they\'ve been at it. The ground won\'t have them. It\'s as if there\'s nothing in them to rot. Did he sound hollow to you? He ought to have shaken the cups off my shelf, a tree that size, and I only heard a sort of clatter.',
    goals: [kill('old_stagger', 1, 'Old Stagger laid down', 'windfalls')], pay: { gear: ['weapon', 'back'], rarity: 'rare' },
  },
  black_and_poor: {
    level: 14, name: 'Look at the Smoke', giver: 'agnes', ender: 'nolly', after: ['by_your_leave'], weight: 0.5,
    text: 'You want to know who\'s upset the wood? Ask who\'s been burning it. There\'s a camp of them west of here, where the stream starts, black as boots, and forty cords a week going up. When I was a girl it was whatever the wind gave them.\n\nI\'m not saying it was them. I\'m saying, when I found a bent twig tied to my door, I looked at the smoke.\n\nTake them this salve, they\'re bound to have burns. I\'m fair.',
    wait: 'Follow your nose, and after that your cough.',
    done: 'Who\'s that? Are you real? Say something only a real person would say. "Agnes sent me." Oh, that\'s good, I\'d never have thought of that by myself.\n\nSalve! She thinks we did it, and she\'s sent salve. That\'s her all over. She\'d hang you, but she\'d want you in a clean shirt. Sit down. Not there. That\'s the stool.',
    goals: [see('Find the colliers at Five Nights')],
  },
  one_legged: {
    level: 15, name: 'The Stool With One Leg', giver: 'nolly', after: ['black_and_poor'], weight: 1.2,
    text: 'See this? One leg. You sit on it, and if you nod off you go over, and that wakes you, and so the stack doesn\'t catch. Five nights it takes. I\'ve sat four. I went over twice last night and never noticed, I was asleep on the ground with my eyes open.\n\nIt\'s the beetles. They hear the wood ticking as it dries and think it\'s one of theirs. If they get into that stack, and the air gets in after them, that\'s three weeks\' bread gone in one go, and most of my face. You take the stool. I\'ll be right here. I\'ll be',
    wait: 'Blue smoke, stop it up. White smoke, leave it be. I\'ve told you that. Have I told you that?',
    done: 'There\'s a bird. It\'s morning, there\'s a bird! Did you sit there all night? On that?\n\nWhite smoke. Look at it, it\'s like milk. I\'ll tell you what, I\'ve done this thirty years, and wood used to fight you, you\'d hear it in there, arguing. This lot just goes. It goes like paper. I thought I\'d got good at it.',
    goals: [defend('clamp', [['deathwatch', 'deathwatch'], ['deathwatch', 'mast_boar'], ['deathwatch', 'deathwatch', 'deathwatch']], 15, 'The fifth night sat out', 'burning_ground')], pay: { gear: ['chest', 'waist'] },
  },
  ticking: {
    level: 15, name: 'Eighty to the Minute', giver: 'jessamy', after: ['black_and_poor'], weight: 0.9,
    text: 'We\'ve no clock. They rust. So how do you know your three hours are up, and you can go and wake the next one, who\'s your husband, and who\'ll say it\'s only been two?\n\nBeetles. The big ones, you\'ll find them in the old stacks. They tick, eighty to the minute, and they go on doing it for a day after they\'re dead. I\'ve known men like that. Bring me five that are still going. You have to hold them up to your ear. I know. Do it anyway.',
    wait: 'If two of them tick together, that\'s luck. If they stop together, come home.',
    done: 'That\'s three together, and this one, and no, he\'s slow. He can be Nolly\'s.\n\nThey say if you hear one in the wall there\'s somebody in the house going to die. Well, yes. Give it long enough. I never saw why that was the beetle\'s fault.',
    goals: [collect('deathwatch', 5, 'Beetles that still tick', 'burning_ground', 0.5)], pay: { gear: ['wrists', 'ring'] },
  },
  sawn: {
    level: 15, name: 'With a Hat Glued On', giver: 'jessamy', after: ['one_legged'],
    text: 'He told you it burns like paper. He tells everybody, he thinks it\'s him. I\'m the one who stacks.\n\nWe don\'t find our own wood any more. There\'s a man brings it, cheap, cut to length, moss on it and all, and he\'s so sorry about the storm. And I pick up a cord of oak, and I can lift it. I\'m not big. I want it looked at by somebody who isn\'t married to anyone here. Scrape the moss off the butt ends, seven of them, and tell me how that came down.',
    wait: 'Wind tears. It looks like a bad tooth. You\'ll know when you\'re looking at the other thing.',
    done: 'Flat. All seven of them? And the moss stuck on with flour paste. Flour! There\'s people would have been glad of that.\n\nSo it was standing up. It was alive, and somebody cut it down and glued a hat on it and sold it to us, and for ten miles round they look at our smoke. Don\'t tell him yet. He\'ll want to know how many. And then he\'ll want to know whose.',
    goals: [use('cord_wood', 7, 'Butt ends scraped clean', 'burning_ground')], pay: { gear: ['feet', 'shoulders'] },
  },
  tobit: {
    level: 16, name: 'The Dresser of Stumps', giver: 'nolly', after: ['sawn'], hard: true, weight: 1.6,
    text: 'She told me. She thought I was asleep, and for once I wasn\'t. I\'ve been back over it in my head. Three years. Eleven hundred cords. I knew some of those trees, I used to say good morning to them, when I was a boy and it wasn\'t the no sleep.\n\nTobit Crane he\'s called. He goes round after a felling and puts the moss on, so it looks like God did it. He brought us a ham. He\'s out on the Burning Ground with his tent and his pot of paste.\n\nI\'m no good at being angry. I get the words wrong. So would you?',
    wait: 'He\'s got a very kind face. He\'ll tell you about his mother.',
    done: 'That\'s his brush. He was ever so careful with that brush, he\'d wash it after.\n\nThere\'s a book in his coat. It\'s all in there, which tree, what night, and against every one of them it says "dry". They never wanted the wood. The wood was the rubbish. They\'d had what they wanted out of it first, and we were how you get rid of the rest.\n\nWhat do you take out of a tree, so there\'s nothing left but tree?',
    goals: [kill('tobit_crane', 1, 'Tobit Crane slain', 'burning_ground')], pay: { gear: ['weapon', 'shoulders', 'head'], rarity: 'rare' },
  },
  bridge_graft: {
    level: 15, name: 'One Hand Wide', giver: 'iven', after: ['by_your_leave'],
    text: 'Here. Look at that.\n\nOne strip, a hand wide. A tree can spare you that. All the way round, it\'s dead. Not today. Two summers. It stays green the whole time. That\'s what I can\'t forgive.\n\nThe Ringed Acre, north of the road. Cut a twig. Sharpen both ends. One end in above the ring, one end in below. Seven or eight round the trunk. The sap\'ll climb it like a ladder. Do six trees.\n\nYou\'ll meet who did it. Hit them.',
    wait: 'Thin end up. Sap\'s not clever.',
    done: 'That one\'ll live. That one\'s a fool, but it\'ll live.\n\nI wanted my son to have this. I said, when you\'re older. He\'s a clerk in Dawnhold now. He writes. He says there\'s lamps the whole length of the street, so bright you could peel by them.',
    goals: [use('ringed_tree', 6, 'Rings bridged', 'ringed_acre'), kill(['bark_stripper', 'ringer'], 6, 'Strippers seen off', 'ringed_acre')], pay: { gear: ['wrists', 'back'] },
  },
  rafe: {
    level: 16, name: 'But You\'d Have More Bark', giver: 'iven', after: ['bridge_graft'], hard: true, weight: 1.6,
    text: 'Rafe Coyle. I taught him. One strip, one hand. He said, what if you went on round? I said, then it dies. He said, yes, but you\'d have more bark.\n\nI\'d no answer. I\'ve still none. Not one he could see.\n\nHe\'s in the middle of the Acre, with the hides up. Throws a net first. Bring me his hook.',
    wait: 'He\'s quick with his hands. I saw to that.',
    done: 'It\'s mine, this. I made it for him. He\'s kept the edge on it.\n\nThere\'s a tin tag on the strap. A lamp, and a number. So they give them numbers.\n\nForty-four. He\'d have liked that. He never could remember if I\'d said well done.',
    goals: [kill('rafe_coyle', 1, 'Rafe Coyle slain', 'ringed_acre')], pay: { gear: ['weapon', 'hands', 'trinket'], rarity: 'rare' },
  },
};
