import type { NodeId } from '../../types.ts';
import type { NodeWords } from '../words.ts';
import { BELLOWS, BOUGH, BRIDGE, MEADOW, STAIR } from './nodes.ts';

/** What the people of the Far Shore say about its nodes on their way to being ours. The rest is said as everywhere (common/chain.ts). */
export const WORDS: Readonly<Partial<Record<NodeId, NodeWords>>> = {
  [STAIR]: {
    build: {
      name: 'Away from the Edge', cheers: 'On this side of it! Of the edge! This side!',
      text: 'We lost two chickens and a bucket over the edge last night, and that was without anybody pushing.\n\nBring me eight pieces of wood. It\'ll keep us in, and with luck it\'ll keep them out.',
      wait: 'Eight pieces. The wreck\'s full of it, and it isn\'t using it.',
      done: 'That\'s one side. The chickens have stopped walking about on tiptoe.',
    },
  },
  [MEADOW]: {
    go: {
      name: 'The Other Road', calls: 'If you can see him, so can they! Tell him that!',
      text: 'East of here there\'s grass up to your chin, and tents in it. Red Meadow. It was red before we came, and I want that written down.\n\nWil is watching it. He\'s easy to find. He\'s the only thing above the grass.',
      wait: 'The east road. Look for a head.',
      done: 'I\'ve been on my knees since yesterday. You could see me from where?\n\nFrom there. Oh, good.',
    },
    camps: {
      name: 'What the Grass Is For', calls: 'If the grass moves and there\'s no wind, hit it!',
      text: 'They don\'t guard the meadow. They lie in it, and wait until you\'ve gone past. Two camps, eight men.\n\nBreak both of them. Look where you tread. It might be looking back.',
      wait: 'One camp by the road, one up behind. I can see both. That\'s my whole trouble.',
      done: 'It\'s quiet. You can hear the grass. I\'d forgotten that it does that.',
    },
    captain: {
      name: 'It Is Three by Now', calls: 'Count the knives! Out loud, so I can hear!',
      text: 'That\'s {captain}. I\'ve counted three knives. I don\'t think one ought to point that out.\n\nWhen it\'s over, plant our banner and hold it. They\'ll come by the road, and the grass will hide them until it\'s too late to be polite.',
      wait: 'First the knives, then the banner. Don\'t look for them in the grass. Wait until they\'re out of it.',
      done: 'Three. I knew it. I\'m keeping the third one, or nobody will ever believe me.',
    },
    wagon: {
      name: 'Downwind', calls: 'Walk on the left! The wind\'s from the left!',
      text: 'Nobody wants to live in a red field with ribs in it. So we\'re not asking, we\'re sending the tanners.\n\nHelp them load, and walk with them. Upwind, if you\'ve got any sense.',
      wait: 'The tanners are loading. You\'ll find them. People have told me you find them quite early.',
      done: 'Ribs that size, and nobody\'s kept the hide. What a waste of an animal.\n\nNessa Coyle. I\'ll take this end. Tell people it\'s the work that smells, not me.',
    },
    build: {
      name: 'Something to Look Over', cheers: 'Higher! No, that\'s Wil! Leave him!',
      text: 'You can\'t see them coming in this grass. You can\'t see anything. Yesterday I said good morning to a cow, and it was a cow, but I didn\'t know that.\n\nBring me eight pieces of wood for a wall. With a step behind it.',
      wait: 'Wood. There\'s none in the meadow. That\'s what\'s wrong with meadows.',
      done: 'I\'ve stood on it. There\'s grass, and then more grass. But now I know that.',
    },
  },
  [BELLOWS]: {
    go: {
      name: 'Smoke Without a Chimney', calls: 'And mind where you sit down!',
      text: 'There\'s smoke over the next valley, day and night, and nobody feeding it. The Bellows. Holt wants it so much that she\'s stopped swearing.\n\nAsh is over there, having a look. Last week she was called something else.',
      wait: 'On the road to the Bellows. She smells of burnt hair.',
      done: 'It was only the one eyebrow. People make such a fuss.\n\nKeep off the yellow ground. That\'s the whole lesson. Now you know as much as I do.',
    },
    camps: {
      name: 'The Three with People Round Them', calls: 'The small blue ones are the worst!',
      text: 'There are about ninety fires here. Three of them have people sitting round them.\n\nBreak those three. The others you can leave. They were here first.',
      wait: 'If there are men round it, it\'s a camp. If there\'s nobody round it, don\'t sit down.',
      done: 'Eighty-seven. I can live with eighty-seven.',
    },
    captain: {
      name: 'He Never Learned to Let Go', calls: 'When he lifts it, be somewhere else!',
      text: '{captain} runs the forges. He picked up a hot iron once, they say, and wouldn\'t give it the satisfaction.\n\nBring him down, plant the banner and hold it. And when he hits the ground, don\'t be standing on that bit of ground.',
      wait: 'He\'s slow. The hammer isn\'t.',
      done: 'He never did let go. We had to bury the hammer with him.\n\nSo that\'s ours. It\'s warm. I\'d got used to being cold.',
    },
    wagon: {
      name: 'An Anvil on Wheels', calls: 'Don\'t stand in front of it on the way down!',
      text: 'The forge people are coming, and they\'ve packed like forge people. One wagon is only anvils.\n\nHelp them load, and bring them here. Uphill it\'ll go slowly. Downhill it won\'t.',
      wait: 'Lift with your knees. If you hear a crack, put it down. If it was the axle, pick it up again.',
      done: 'Fire that comes out of the ground. No coal, no boy, no bellows. I could cry, but it\'d only dry at once.\n\nGudrun Pell. What needs hitting?',
    },
  },
  [BOUGH]: {
    go: {
      name: 'Too Much Wood', calls: 'If you hear a creak, it isn\'t me!',
      text: 'We wanted a forest, and we\'ve got one. The trees in Underbough are so thick that two people got lost going round one of them.\n\nPerrin\'s at the edge of it. Go and see whether he still is.',
      wait: 'Where the road goes dark. He won\'t have gone further than that.',
      done: 'I went in forty steps, and it was evening. I came out, and it was still morning.\n\nI\'ve stayed here since.',
    },
    camps: {
      name: 'Smoke Under the Leaves', calls: 'One hand on a tree! Not that one!',
      text: 'They\'ve lit fires in there. You\'d think the trees would mind. Three camps, and the smoke doesn\'t go up, it only walks about.\n\nBreak all three. Follow the smoke in. I don\'t know what you follow out.',
      wait: 'Three camps. If you\'ve passed the same tree twice, you haven\'t passed it once.',
      done: 'The smoke\'s gone. Now there\'s only the dark. It\'s an improvement. It\'s cleaner.',
    },
    captain: {
      name: 'The Trees Know Him', calls: 'And don\'t hum!',
      text: '{captain} has been in there since the trees were small. He sings to them. I wouldn\'t mind, but they lean over to listen.\n\nPut an end to the singing, plant our banner, and don\'t leave it alone in there.',
      wait: 'Interrupt him. I can\'t believe nobody ever has.',
      done: 'It\'s very quiet. I think they\'re waiting for the next verse.\n\nLet\'s get some axes in here before somebody starts one.',
    },
    wagon: {
      name: 'Six Saws and a Drawing', calls: 'Tell them it\'s to scale!',
      text: 'The fellers are packed. They\'ve got six saws, and I sent them a drawing of the trees, and they laughed.\n\nHelp them load, and bring them here. I want to see their faces.',
      wait: 'They\'ll want to stop and look at every little tree on the way. Let them. It\'s the last time.',
      done: 'That\'s a tree? That one? I thought that was the weather.\n\nWat Hollin. We\'ll start with a branch. We\'ll start with a small branch.',
    },
  },
  [BRIDGE]: {
    go: {
      name: 'The Only Way Across', calls: 'Bring him something dry!',
      text: 'There\'s one bridge over that river, and everything anybody eats in this country goes across it. Longbridge. It\'s theirs, and they charge.\n\nFinn\'s in the reeds down there, finding out how much.',
      wait: 'Before you get to the water. If you get to the water, he\'s behind you.',
      done: 'An arm. That\'s for one person, without luggage.\n\nI\'ve been standing in the river since yesterday, thinking it over.',
    },
    camps: {
      name: 'Exact Change', calls: 'Don\'t let them give you a receipt!',
      text: 'Three camps on the way to the bridge, and each of them takes its share. It\'s all very orderly. By the time you get to the bridge there\'s nothing left of you to charge.\n\nBreak all three.',
      wait: 'Three camps. They won\'t give you your turn, you\'ll have to take it.',
      done: 'Nobody\'s collecting. There\'s an old man with a cart down there who doesn\'t know what to do with himself.',
    },
    captain: {
      name: 'Nobody Crosses for Nothing', calls: 'If he asks for exact change, that\'s your moment!',
      text: '{captain}, he\'s called, and nobody has ever crossed for nothing. I think that\'s about to be us.\n\nBring him down, plant the banner and hold it. They\'ll want the bridge back a good deal more than they\'ll want him.',
      wait: 'He won\'t come off the bridge for a small sum. You\'ll have to be a large one.',
      done: 'Nobody paid. I\'m going to walk over it twice, only to hear what it sounds like.',
    },
    wagon: {
      name: 'Next Year, on Wheels', calls: 'If it rains, sit on the sacks!',
      text: 'If we\'ve got the bridge we can have fields. If we\'ve got fields, people might stop talking about soup.\n\nThey\'re loading seed. Help them, and walk beside it, every yard. That\'s next year, on wheels.',
      wait: 'Keep the sacks dry. The people can be wet, people dry by themselves.',
      done: 'Two hundred and eleven steps from end to end. I\'ve just walked it. That\'s a proper bridge.\n\nOsric Tull. I won\'t charge you. I\'ll write down that I didn\'t.',
    },
  },
};
