import type { NodeId } from '../../types.ts';
import type { NodeWords } from '../words.ts';
import { BELLOWS, BOUGH, BRIDGE, LANTERN, MEADOW, SEAT, STAIR, WINDGATE } from './nodes.ts';

/** What the people of the Far Shore say about its nodes on their way to being ours. */
export const WORDS: Readonly<Partial<Record<NodeId, NodeWords>>> = {
  [STAIR]: {
    go: {
      name: 'Looks Like a Bush', calls: 'Take the horse! And get off before they hear it!',
      text: 'There\'s a fire on the cliff up north. We call it Gull Stair. Tamsin\'s brother Rook has been lying in the grass under it since dawn, counting.\n\nGo and lie next to him. He\'ll tell you whom to hit.',
      wait: 'Up the north road. He\'s the one who looks like a bush.',
      done: 'Get down. Lower. So that\'s what my sister calls sending help. One.\n\nWell, there\'s one of me.',
    },
    camps: {
      name: 'Lot by Lot', calls: 'Blow the horn before you go in! Ours have been sitting about at the portal all day!',
      text: '{n} camps before it, eleven men each, in two lots. One lot doesn\'t care much what happens to the other.\n\nSo take them lot by lot, and break every camp. Five of you. Behind that it goes on, yard by yard, and the last one hits back.',
      late: 'There were {n} camps before it. Were. I\'ve been lying here looking at the smoke, and I\'d like to know whom to thank.\n\nGood. Behind them it goes on, yard by yard, and the last one hits back.',
      wait: 'Horn first, then lot by lot. If twenty of them look at you, you\'ve gone too far in.',
      done: 'I had a stroke in my book for each of them. I\'ve crossed out every one. That\'s the most I\'ve ever got done in a day.',
    },
    captain: {
      name: 'He Has the Hides Counted', calls: 'Beside him, not in front of him! He only has the one idea!',
      text: 'Behind the camps there are yards, and at the back sits {captain}. He decides who eats. Empty the yards, and he has to come out.\n\nThen plant our banner and stay with it. They\'ll come up the road and want it back. Three times, I think.',
      late: 'The big one was {captain}. He decided who eats. I watched him fall over from here, and now nobody up there knows whose turn it is.\n\nThat leaves the banner. It has to stand until they\'ve come up the road three times and gone home twice.',
      over: '{captain} is dead, and our banner is up, and it\'s stayed up. That\'s this page, and the next one, and I hadn\'t even sharpened the pencil.\n\nSay something, so I can write down who it was.',
      wait: 'The yards first, then {captain}, then the banner. Stand next to it, not behind it. It\'s cloth.',
      done: 'Still standing, both of you. I\'d have bet against it.\n\nI did bet against it. I owe Tamsin a spoon.',
    },
    wagon: {
      name: 'Somebody Has to Live There', calls: 'If something comes out of a bush, that isn\'t me!',
      text: 'A banner on a rock is washing. It needs people, and they\'re back at the portal with two wagons and no idea.\n\nHelp them load, then walk with them. They\'re slow, and they smell of ox. Somebody up here will find that interesting.',
      wait: 'Down to the portal, lend a hand in the yard, and then back up beside the wagons. Beside. Not half a mile ahead.',
      done: 'So this is it. They told me there\'d be a view.\n\nMarn Askew. I run this place. I\'ve been running it since I got down from that wagon. Thank you for the road.',
      cheers: 'You! Tents there! No, there! Away from the edge!',
    },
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
      text: 'They don\'t guard the meadow. They lie in it, and wait until you\'ve gone past. {n} camps, and I only ever see the smoke.\n\nBreak all {n} of them. Look where you tread. It might be looking back.',
      wait: 'One by the road, and the others further in. I can see all of them. That\'s my whole trouble.',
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
    after: {
      name: 'It Is Lying Down Again', cheers: 'And shout before you come out of the grass!',
      text: 'The army used to lie in that grass and wait for us. It\'s gone, and now something else is lying there. In the same places, even.\n\nGo through their old camps and clear out eight of it. I\'d like to hang out hides without being watched.',
      wait: 'Where it\'s trodden flat, there\'s one. Where it\'s trodden flat and warm, it\'s behind you.',
      done: 'I walked through the grass this morning, and nothing got up. I didn\'t enjoy it. But nothing got up.',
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
    build: {
      name: 'It Catches', cheers: 'If it smokes, it\'s one of the warm bits! Move it!',
      text: 'We had a fence. It was a good fence, and it stood on the ground, and that was what was wrong with it. In this place the ground\'s the last thing you want to put wood on.\n\nEight more pieces. This time we\'ll ask Ash where.',
      wait: 'Wood. Wet, if you can get it. I never thought I\'d hear myself say that.',
      done: 'It\'s been up since noon, and it\'s only gone brown. That\'ll do. I\'ve had a pie like that.',
    },
    after: {
      name: 'Fires Nobody Is Watching', cheers: 'Leave the small blue one! The boy talks to it!',
      text: 'Eighty-seven fires, Vetch says, and three that had people round them. Now the people are gone, and there\'s something else sitting there with its feet to the flames.\n\nEight of whatever it is, round the old camps. I need those three. They\'re the ones that draw properly.',
      wait: 'It\'s sitting with its back to you, being warm. I\'m almost sorry. Almost.',
      done: 'All three back. I\'ve got iron in one, soup on the other, and at the third I just sat down for a moment.\n\nThat was an hour ago.',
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
    build: {
      name: 'A Wall between the Trees', cheers: 'Not that one! That one\'s still growing!',
      text: 'We built the wall from tree to tree, to save wood. Then the trees moved. There\'s a gap now you could drive an ox through, and last night somebody did.\n\nEight pieces of wood, please. Small ones. The size of a house will do.',
      wait: 'What we call a branch here is what other people call timber. Bring that.',
      done: 'It fits. I\'ve left it a hand\'s breadth, in case one of them wants to turn over.\n\nThe ox is back, by the way. He didn\'t like it out there either.',
    },
    after: {
      name: 'Eyes at the Height of a Man', cheers: 'If it\'s higher up than that, don\'t look!',
      text: 'In the evening there are eyes between the trees. I said, those are lamps. Then two of them blinked, and not together.\n\nIt bites, or it steals, or it ought to have been buried. Eight fewer, round the old camps. Take a light. Or don\'t. I can\'t decide.',
      wait: 'Two eyes are one of them. If you count an odd number, count again.',
      done: 'No eyes tonight. We stood there with the lantern and looked.\n\nNow I miss them a bit. It\'s very dark when nobody\'s looking back.',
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
    build: {
      name: 'It Has Two Ends', cheers: 'And leave a gap for the river!',
      text: 'They had a gate at one end of the bridge, because they only ever expected trouble from the other. I expect it from both. I\'ve been collecting tolls for two days.\n\nEight pieces of wood, for the near end. I\'ll write you a receipt. You needn\'t keep it.',
      wait: 'Wood. If it floats past, it counts. Finn will get it out for you.',
      done: 'Now it\'s shut at both ends. For a while there was somebody in the middle, and nobody had thought of him.\n\nHe\'s signed for it.',
    },
    after: {
      name: 'Paid in Hens', cheers: 'And count the hens on your way past!',
      text: 'Everybody who crosses leaves something behind. I\'d thought of names, in a book. But since the soldiers went, somebody\'s been crossing at night who leaves feathers.\n\nIt comes from their old camps. Eight fewer of it, and we\'d have hens in the morning again.',
      wait: 'Follow the feathers. They go away from the bridge. That\'s how I know it isn\'t us.',
      done: 'Eleven hens last night, and eleven this morning. One of them had signed the book. I think it was Maud.',
    },
  },
  [WINDGATE]: {
    go: {
      name: 'A Hat with a Stone in It', calls: 'Lean forward! No, further!',
      text: 'Windgate. It blows up there so hard that they nail the soup to the table. Bess went up yesterday to have a look, and this morning her hat came back by itself.\n\nTake it to her. Put a stone in it first. And ask her what she\'s seen.',
      wait: 'Up the road, until you have to hold on. She\'s behind the biggest stone. I hope she\'s behind it.',
      done: 'My hat! What\'s this in it? A stone. That\'s what I should have thought of.\n\nI\'ve tied myself on. If I shout, it\'s not you I\'m angry with. You have to shout here.',
    },
    camps: {
      name: 'With the Wind', calls: 'WHAT? I can\'t hear you! GO!',
      text: '{n} camps. With the wind behind you, you\'re in the first one before you\'ve made up your mind. Coming back\'s different. I\'ve seen one of them try for an hour to get to his own tent.\n\nBreak all {n}. And whatever you throw, throw it from this side.',
      wait: 'All {n} camps. If your tent\'s going past, that\'s normal.',
      done: 'They\'re out. It wasn\'t you, that last fire. That was the wind. But I\'ve written you down for it.',
    },
    captain: {
      name: 'She Has Never Missed', calls: 'Zigzag! It\'s no use, but it passes the time!',
      text: '{captain}. She throws into the wind and lets it bring the thing round. I saw her hit a man who was standing behind a house. He was quite offended.\n\nGet up close, and bring her down. Then the banner. Hold it. With both hands, I mean.',
      wait: 'Close up. From far off she\'s got the wind on her side, and it\'s a big wind.',
      done: 'It\'s still up. It\'s as stiff as a board, and it makes a noise like a cow. They\'ll hear that in the High Seat.\n\nGood. Can somebody untie me?',
    },
    wagon: {
      name: 'Everything Tied Down', calls: 'If it flaps, sit on it!',
      text: 'They\'re loading for Windgate. I\'ve sent them a list. It says: rope. It says it eleven times. Then it says: people who don\'t mind.\n\nLend a hand, and bring them up. And whoever\'s wearing a cloak, talk him out of it.',
      wait: 'In the yard. What isn\'t tied down when you set out will get there before you.',
      done: 'Is it always like this? It\'s what? This is a quiet day?\n\nAlder Garth. I hold the door. I thought that was a title. It\'s a job. It takes three of us.',
    },
    build: {
      name: 'It Came Down in the Next Valley', cheers: 'Hold on to it! Hold on to HIM!',
      text: 'We put up a fence, and it stood there beautifully, for as long as it takes to say so. They\'ve written to us from the Bellows to ask whether it\'s ours.\n\nEight pieces of wood. We\'ll lay it flat, and stand on it, and think again.',
      wait: 'Heavy wood. Hold it end on when you come round the corner, or you\'ll go too.',
      done: 'It leans into the wind, and the wind leans on it. As long as neither of them gives up it\'ll stand.\n\nPray that it never goes calm.',
    },
    after: {
      name: 'What Holds On', cheers: 'Shut the door! No, really! All of you! Push!',
      text: 'Everything that couldn\'t hold on has been blown out of this pass long ago. So whatever\'s in their old camps now can hold on. With teeth, mostly.\n\nEight fewer. I can\'t have the door open until then, and I can\'t keep it shut either.',
      wait: 'Go in with your back to the wind. You can\'t hear them, but they can\'t smell you.',
      done: 'I left the door open for a moment today, to see. Nothing came in. A great deal went out. If anybody finds a table, it\'s ours.',
    },
  },
  [LANTERN]: {
    go: {
      name: 'Forty Pages', calls: 'Bring him paper! And bring yourself back!',
      text: 'There\'s a light up at Cold Lantern. Everybody here sees it at night, and nobody says so until somebody else has. Yorick\'s up there writing down who lights it.\n\nHe\'s sent me forty pages, and it isn\'t in there. Go and ask him.',
      wait: 'Walk towards the light. I know. I know how that sounds.',
      done: 'I\'ve got it down to four people. Then I watched all four of them, and it went on all the same.\n\nSit down. Mind the pages, they\'re in order. They\'re in some sort of order.',
    },
    camps: {
      name: 'They Sit with Their Backs to It', calls: 'Don\'t look at it! Look at THEM!',
      text: 'Have you noticed? {n} camps, and in every one of them they sit with their backs to the light. They live here, and they don\'t look at it either.\n\nBreak all {n} while they\'re looking the other way. That\'s page six.',
      wait: 'All {n} camps. They\'ll be looking at you. They look at everything else.',
      done: 'Nobody left out there. And it\'s burning.\n\nI\'d rather hoped that it was one of them.',
    },
    captain: {
      name: 'He Only Minds It', calls: 'Whatever he offers you, you don\'t need a light!',
      text: 'That\'s {captain}. He keeps it burning, and don\'t ask with what. But he doesn\'t light it. He comes out in the evening, and it\'s on, and he takes his hat off. I saw that. That\'s page thirty-one.\n\nBring him down. Then our banner, and stay with it.',
      wait: 'He\'ll throw fire. It\'s the ordinary sort. One gets quite grateful for it.',
      done: 'He\'s dead, and it\'s burning. I\'ve crossed out page thirty-one.\n\nI\'ve got one name left on the list, and it\'s mine. I don\'t want to talk about it.',
    },
    wagon: {
      name: 'Plenty of Curtains', calls: 'Tell them it\'s a street lamp! It\'s nearly true!',
      text: 'Now people have to live here. I\'ve written that it\'s a nice village, and well lit. Every word of that is true. I\'ve asked them to bring curtains.\n\nHelp them load, and come up with them. By day, if you can manage it.',
      wait: 'Into the yard, then up the road. If they ask, it\'s the moon.',
      done: 'How nice. Somebody\'s left a light on for us.\n\nWho has? No, I\'m only asking. Lotte Hythe. Why are you all looking at the floor?',
    },
    build: {
      name: 'A Wall with No Gap in It', cheers: 'There! Higher! Now I can\'t see it from bed!',
      text: 'I need a wall. Not on account of the Vhar. On account of that crack in the shutter, and what comes through it at night, and moves along the wall, and stops at my bed.\n\nEight pieces of wood. And something to put in the cracks.',
      wait: 'Eight pieces. Hold them up against the sun first. If you can see through, I don\'t want it.',
      done: 'It\'s dark in here. Properly dark, with nothing in it.\n\nI lay there and was happy for about a minute. Then I got up to look whether it\'s still burning.',
    },
    after: {
      name: 'Moths, and What Eats Moths', cheers: 'And if it has a hat on, that\'s Yorick!',
      text: 'Lights bring things. First it was moths, and I\'d nothing against moths. They\'re sitting in the old camps now, the other things, all facing the same way, and at night one sees it in their eyes.\n\nEight of them, please. Then we\'d be alone with it.',
      wait: 'Come from behind. They\'re all looking up. They won\'t stop for you.',
      done: 'Gone. It\'s a bit lonely now, to be honest. They were at least looking the same way as I was.',
    },
  },
  [SEAT]: {
    go: {
      name: 'Eight Names for One Chair', calls: 'If somebody asks, you\'re number nine!',
      text: 'You can see it from the wall when the wind\'s right. The High Seat. Eight warlords live in there, and they\'ve got one chair between them. That\'s why they needed so many wars, I think. Somebody was always out.\n\nDessa\'s in front of it. She\'s counting them.',
      wait: 'Down from the pass, and towards the biggest thing you can see. Then stop.',
      done: 'There\'s one in it now. I can see his boots. There\'s always one in it, even at night. I believe they sleep in it in turns, so that nobody else does.\n\nLie down. It gets worse when you see all of it.',
    },
    camps: {
      name: 'The Ones with No Room Inside', calls: 'They\'re cross already! That\'s good! I think that\'s good!',
      text: 'Everybody who\'s anybody has got a bed in there. The others lie out here, {n} camps of them, and every evening they hear the singing.\n\nBreak all {n}. They\'ve been promised a place inside. I think that\'s the only reason why they\'re still here.',
      wait: 'All {n}, before the walls. They fight as if somebody were watching from a window. Somebody is.',
      late: 'There were {n} camps out there. Were. The curtains have been moving in every window since.\n\nThey\'re pushing carts into the street now. I\'ve never seen a warlord push a cart.',
      done: 'Somebody did watch. He stood at the window the whole time, with a cup. Then he drew the curtain.\n\nI\'ve made a note of which window.',
    },
    captain: {
      name: 'First of the Eight', calls: 'All at once! He\'s only got the one chair!',
      text: '{captain}. For eleven years the other seven have hoped that he\'d fall off it. We\'re doing them a favour.\n\nSpeak the ward out of the gate. Behind it there are three streets, and they stand in all three. Then him, and the two who do his shouting.',
      wait: 'The gate, then street by street, then him. What we\'ve got we keep for a while, so you may sit down in between.',
      over: 'I had him on my list, and the two who do his shouting. I\'ve crossed out all three. Somebody\'s been through there like a broom.\n\nThe chair\'s empty. I went up and looked, and I didn\'t touch it.',
      done: 'It\'s empty. The chair. I went up and looked, and I didn\'t touch it.\n\nThe other seven? Gone, over the mountain, all by the same road, and not one of them let another go first. It must have been quite a sight.',
    },
    build: {
      name: 'Eight Front Doors', cheers: 'That\'s one! Now the other seven!',
      text: 'This place has got eight front doors, because none of them would go in behind another. I\'ve got a wall with eight holes in it, and nobody can tell me which is the one the wind comes through.\n\nEight pieces of wood. One for each. Then we\'ll see.',
      wait: 'Wood. Not the panelling. Somebody has carved himself into the panelling, on a horse.',
      done: 'Seven shut, and one open. People stood in front of it for a while. Then they all went in one after the other, and nobody died.\n\nSo that\'s how it\'s done.',
    },
    after: {
      name: 'Still Waiting for a Place', cheers: 'And tell them the chair\'s taken! It isn\'t, but tell them!',
      text: 'They hear that the house stands empty. So they come. They sit down in the old camps, where the others sat, and look up at the windows. Wolves, thieves. Nobody\'s told them that there\'s nobody to let them in.\n\nEight fewer. I\'m tired of being looked at.',
      wait: 'Before the walls, in the old camps. Don\'t tell them that there are beds.',
      done: 'I drew back all the curtains this morning, eight rooms, one after the other. There was nobody down there.\n\nThere was a view. I\'d had no idea that there was a view.',
    },
  },
};
