import { collect, defend, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Thornglade and the charcoal burners: who has been burning what, and who glued the moss on. Levels 14 to 16. */
export const HEDGE: Readonly<Record<string, TaleDraft>> = {
  fallen_twice: {
    level: 14, name: 'The One With the Nail In', giver: 'bettany', after: ['by_your_leave'],
    text: 'Hew dragged a bough off the road on Monday, and on Tuesday it was there again! It\'s got a nail in it.\n\nTake five off, south of here. And look behind you. There\'s boars under that lot.',
    calls: 'If you find the one with the nail in, tell me which side! I\'m keeping a list!',
    wait: 'If you find one with a nail in, tell me which side of the road. I\'m keeping a list.',
    done: 'With the nail? I knew it! Nobody believes me, it\'s because I tell them so many things.\n\nIt isn\'t being dropped there, is it. It\'s coming back. It\'s got a place it wants to lie, and there\'s our road on top of it.',
    goals: [use('fallen_bough', 5, 'Boughs dragged off the road', 'windfalls'), kill(['mast_boar', 'fern_wolf'], 6, 'Boars and wolves driven off', 'windfalls')], pay: { gear: ['hands', 'legs'] },
  },
  oak_tongue: {
    level: 14, name: 'It Has Fooled Two Magistrates', giver: 'dunstan', after: ['by_your_leave'], weight: 0.6,
    text: 'There is no meat in this house. Here one has to ask the pig, and the pig declines.\n\nBut there is oak tongue, on dead trunks in the Windfalls. With enough onion it has fooled two magistrates. Five, please.',
    calls: 'If it pulls away from the knife, it was not a mushroom!',
    wait: 'If it pulls away from the knife, it was not a mushroom.',
    done: 'Look at the grain on that. My wife used to say, shut your eyes and it\'s beef. I told her I would rather keep them open and know.\n\nShe went off with a butcher. Some evenings I nearly see the humour in it.',
    goals: [use('oak_tongue', 5, 'Oak tongues cut', 'windfalls')], pay: { goods: { oak_steak: 3, potion: 2 } },
  },
  old_stagger: {
    level: 15, name: 'Like a Man Going to Bed', giver: 'bettany', after: ['fallen_twice'], hard: true, weight: 1.6,
    text: 'He\'s the biggest that came down that night. He lies across the road, ever so neat, like a man going to bed.\n\nOn Thursday the post cart was under him. Would you?',
    calls: 'He brings both arms down at once! I\'d want to be told that, so I\'m telling you!',
    wait: 'He\'s not bad. He\'s tired, and he\'s in the way. I\'ve an uncle like it.',
    done: 'Is he lying down properly? Both ends?\n\nTwo years they\'ve been at it. The ground won\'t have them. He ought to have shaken the cups off my shelf, a tree that size, and I only heard a sort of clatter.',
    goals: [kill('old_stagger', 1, 'Old Stagger laid down', 'windfalls')], pay: { gear: ['weapon', 'back'], rarity: 'rare' },
  },
  one_legged: {
    level: 15, name: 'The Stool With One Leg', giver: 'nolly', after: ['black_and_poor'],
    text: 'One leg. If you nod off you go over. Five nights the stack takes, and I\'ve sat four.\n\nIt\'s the beetles. If they get in, that\'s three weeks\' bread. You take the stool. I\'ll be right here. I\'ll be',
    calls: 'Blue smoke, stop it up! White smoke, leave it be! Have I told you that?',
    wait: 'Blue smoke, stop it up. White smoke, leave it be. I\'ve told you that. Have I told you that?',
    done: 'There\'s a bird. It\'s morning, there\'s a bird!\n\nWhite smoke, like milk. Wood used to fight you, you\'d hear it in there, arguing. This lot just goes. It goes like paper. I thought I\'d got good at it.',
    goals: [defend('clamp', [['deathwatch'], ['mast_boar'], ['deathwatch']], 15, 'The fifth night sat out', 'burning_ground')], pay: { gear: ['chest', 'waist'] },
  },
  ticking: {
    level: 15, name: 'Eighty to the Minute', giver: 'jessamy', after: ['black_and_poor', 'to_rootholm'], weight: 0.9,
    text: 'We\'ve no clock. So how do you know when to go and wake your husband?\n\nBeetles. The big ones, in the old stacks. They tick for a day after they\'re dead. Bring me five still going.',
    calls: 'You have to hold them up to your ear! I know! Do it anyway!',
    wait: 'If two of them tick together, that\'s luck. If they stop together, come home.',
    done: 'That\'s three together, and this one, and no, he\'s slow. He can be Nolly\'s.\n\nThey say if you hear one in the wall, somebody in the house is going to die. Well, yes. Give it long enough. I never saw why that was the beetle\'s fault.',
    goals: [collect('deathwatch', 5, 'Beetles that still tick', 'burning_ground', 0.5)], pay: { gear: ['wrists', 'ring'] },
  },
  sawn: {
    level: 15, name: 'With a Hat Glued On', giver: 'jessamy', after: ['one_legged'],
    text: 'It burns like paper, and Nolly thinks it\'s him. A man brings it cheap, moss on and all.\n\nI pick up a cord of oak, and I can lift it. Scrape seven butt ends, and tell me how that came down.',
    calls: 'Wind tears! It looks like a bad tooth! You\'ll know when it isn\'t!',
    wait: 'Wind tears. It looks like a bad tooth. You\'ll know when you\'re looking at the other thing.',
    done: 'Flat. All seven of them? And the moss stuck on with flour paste.\n\nSo it was alive, and somebody cut it down and glued a hat on it, and for ten miles round they look at our smoke. Don\'t tell him yet.',
    goals: [use('cord_wood', 7, 'Butt ends scraped clean', 'burning_ground')], pay: { gear: ['feet', 'shoulders'] },
  },
  tobit: {
    level: 16, name: 'The Dresser of Stumps', giver: 'nolly', after: ['sawn'], minLevel: 15, hard: true, weight: 1.6,
    text: 'I knew some of those trees, I used to say good morning to them.\n\nTobit Crane, he\'s called. He puts the moss on. He\'s out on the Burning Ground, and I\'m no good at being angry. So would you?',
    calls: 'He\'s got a very kind face! He\'ll tell you about his mother!',
    wait: 'He\'s got a very kind face. He\'ll tell you about his mother.',
    done: 'It\'s all in his book, which tree, what night, and against every one it says "dry". They never wanted the wood. We were how you get rid of the rest.\n\nWhat do you take out of a tree, so there\'s nothing left but tree?',
    goals: [kill('tobit_crane', 1, 'Tobit Crane slain', 'burning_ground')], pay: { gear: ['weapon', 'shoulders', 'head'], rarity: 'rare' },
  },
  bridge_graft: {
    level: 15, name: 'One Hand Wide', giver: 'iven', after: ['sooty_string'],
    text: 'One strip, a hand wide. A tree can spare you that. All the way round, it\'s dead.\n\nThe Ringed Acre, up the hill, north-east. Cut twigs, one end above the ring, one below. Six trees.',
    calls: 'Thin end up! And if you meet who did it, hit them!',
    wait: 'Thin end up. Sap\'s not clever.',
    done: 'That one\'ll live. That one\'s a fool, but it\'ll live.\n\nI wanted my son to have this. He\'s a clerk in Dawnhold now. He says there\'s lamps the whole length of the street, so bright you could peel by them.',
    goals: [use('ringed_tree', 6, 'Rings bridged', 'ringed_acre'), kill(['bark_stripper', 'ringer'], 6, 'Strippers seen off', 'ringed_acre')], pay: { gear: ['wrists', 'back'] },
  },
  rafe: {
    level: 16, name: 'But You\'d Have More Bark', giver: 'iven', after: ['bridge_graft', 'to_rootholm'], minLevel: 16, hard: true, weight: 1.6,
    text: 'Rafe Coyle. I taught him. He said, what if you went on round? I said, then it dies. He said, yes, but you\'d have more bark.\n\nHe\'s in the middle of the Acre. Bring me his hook.',
    calls: 'Throws a net first. Quick with his hands. I saw to that.',
    wait: 'He\'s quick with his hands. I saw to that.',
    done: 'It\'s mine, this. I made it for him. He\'s kept the edge on it.\n\nThere\'s a tag, with a number. Forty-four. He\'d have liked that. He never could remember if I\'d said well done.',
    goals: [kill('rafe_coyle', 1, 'Rafe Coyle slain', 'ringed_acre')], pay: { gear: ['weapon', 'hands', 'trinket'], rarity: 'rare' },
  },
};
