import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/**
 * What the Host does in the Elderwood, and to whom. The Kiln wants eleven thousand trunks, and nobody asked. Serle, whose
 * grandfather was appointed to speak for the trees, brings it before a court that fell in a hundred years ago. Levels 15 to 20.
 */
export const COURT: Readonly<Record<string, TaleDraft>> = {
  served: {
    level: 17, name: 'Served by Hand', giver: 'serle', minLevel: 15, weight: 1.2,
    text: 'In the matter of the Trees, against the Host. I took them my notice, up at the High Stand. They said, "What is it, Grandad?" and lit the brazier with it.\n\nI find that I am rather angry. Would you serve it?',
    calls: 'South-west! Say, "You have been served!" Out loud! I practise it!',
    wait: 'South-west of here. Say, "You have been served." It has to be said out loud. I practise it.',
    done: 'And you said it? Aloud? How did it sound?\n\nMy father had this gown, and his father, and none of us has ever once been in a court. I shall need witnesses. One can only let it be known that somebody will write it down.',
    goals: [hold('high_stand', 'The High Stand served notice')], pay: { gear: ['wrists', 'head', 'back'] },
  },
  green_wood: {
    level: 15, name: 'It Screams', giver: 'jessamy', minLevel: 14, weight: 1.2, hard: true,
    text: 'Can you hear that? Green wood makes this noise. It\'s only steam. I know that it\'s only steam.\n\nThey burn it all night at Stump Camp, off to the south. Go and put them out.',
    calls: 'If I\'m asleep when you come back, kick the stool!',
    wait: 'If I\'m asleep when you come back, kick the stool.',
    done: 'Listen. That\'s nothing, that is. That\'s just the dark. Nolly\'s asleep sitting up, look at him.\n\nIf anybody\'s writing down what they did, I\'ll tell it. I don\'t know about laws. I can do the noise for them.',
    goals: [hold('stump_camp', 'The fires at Stump Camp put out')], pay: { gear: ['feet', 'hands', 'waist'] },
  },
  ground: {
    level: 17, name: 'I Saw Ground', giver: 'ines', minLevel: 15, weight: 1.2,
    text: 'One day, when I was raking, I saw ground. It was brown. I\'ve thought about it all my life.\n\nWell, they\'ve got ground, at Rootpit, south-east. They dig up what\'s left of the trees. I\'d hoped to see some again, but not like that.',
    calls: 'Take a rake, if you like! No, I suppose you\'ve got your own thing!',
    wait: 'Take a rake, if you like. No, I suppose that you\'ve got your own thing.',
    done: 'It blew, last night, and this morning it was all covered. Oak, mostly.\n\nI thought, well, that wants raking. And then I thought, no. Let it lie. I had my breakfast sitting down. I\'ll be a witness. I\'ll say what colour it was.',
    goals: [hold('rootpit', 'The digging at Rootpit stopped')], pay: { gear: ['legs', 'back', 'neck'] },
  },
  wrong_light: {
    level: 17, name: 'I\'ve Got the Drawing Here', giver: 'sculley', after: ['served'], minLevel: 15, weight: 1.2,
    text: 'There\'s a light, on Crow Platform! I thought, that\'s my light, on the end of my wall!\n\nIt\'s for telling the soldiers when our lads go into the trees. And I\'d waved my hat! Put it out, will you?',
    calls: 'Up by the back, where the hide carts go! I\'ve got the drawing to look after!',
    wait: 'You get up there by the back, where the hide carts go. I\'d come, only there\'s the drawing to look after.',
    done: 'It\'s down. So I\'ve hung the basket off the end of the jetty. There\'s no wall, I know there\'s no wall. It\'s on a pole.\n\nBut Wilmot rowed out, and he said that he could see exactly where he was! It\'s a beginning.',
    goals: [hold('crow_platform', 'The light on Crow Platform put out')], pay: { gear: ['wrists', 'ring', 'offhand'] },
  },
  full: {
    level: 18, name: 'That\'s Full', giver: 'odger', after: ['served'], minLevel: 16, weight: 1.5, hard: true,
    text: 'Hear that? That\'s empty. Hear that? That\'s full.\n\nI was up at Fort Splinter, south-east, and I gave the wall a knock. It\'s whole trunks. It was full. Full. Full. Take it off them.',
    calls: 'When you get there, knock on it! Then you\'ll see!',
    wait: 'South-east of the harbour. When you get there, knock on it. Then you\'ll see.',
    done: 'I did the whole length of it with my knuckles. Some of them were empty by then. But there\'s eleven in the north corner, where it\'s wet, and they\'ve got feet down.\n\nI\'ll swear to it. It\'s the one thing that I do know.',
    goals: [hold('fort_splinter', 'Fort Splinter taken')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  lovely_smell: {
    level: 18, name: 'It Smells Lovely', giver: 'petra', after: ['served'], minLevel: 16, weight: 1.5, hard: true,
    text: 'Breathe in! Fresh oak, down the stream from Sawpit Fort. It\'s the best smell this town\'s ever had.\n\nI tan hides, my love. I can smell how many trees. Go and stop it, before I start to like it.',
    calls: 'Upstream! Follow your nose! For once in your life you\'ll enjoy it!',
    wait: 'Upstream. Follow your nose. For once in your life you\'ll enjoy it.',
    done: 'Back to normal. Horrible. Isn\'t it wonderful? I went down the whole street breathing in, and I cried like a child.\n\nEleven hundred and something. That\'s what I\'ll tell him, the old boy in the gown. I\'d put my nose on it.',
    goals: [hold('sawpit_fort', 'Sawpit Fort taken')], pay: { gear: ['chest', 'weapon', 'shoulders'], rarity: 'rare' },
  },
  through_the_house: {
    level: 18, name: 'Through the House', giver: 'maris', after: ['served'], minLevel: 16, weight: 1.2,
    text: 'My sister\'s house is the big beech on the south road. They\'ve sawn it down the middle for a gate, and there\'s a man at her table who wants tuppence.\n\nIt was called "Come In". Get them out.',
    calls: 'Wipe your feet on the way through! She asked me to say it!',
    wait: 'Wipe your feet on the way through. I know. She asked me to say it.',
    done: 'She\'s gone back. I said, "Ann, you\'ve no middle." She said, "I\'ve a very good left and a very good right."\n\nIf you\'re going south you have to duck under her sheets. She\'s calling it "Come Through".',
    goals: [hold('split_trunk', 'The Split Trunk opened')], pay: { gear: ['feet', 'hands', 'ring'] },
  },
  wrong_quiet: {
    level: 18, name: 'Quiet on the Wrong Side', giver: 'hild', after: ['served'], minLevel: 16, weight: 1.4,
    text: 'Hold that wool. I listen east, of an evening. There\'s an owl who thinks he\'s funny.\n\nIt\'s gone quiet on that side. It\'s Barkstrip, over by the lake. They take the bark off. I\'ve dropped a stitch.',
    calls: 'They\'ll still have their leaves on! That\'s what I can\'t bear!',
    wait: 'They\'ll look all right, the trees. They\'ve still got their leaves on. That\'s what I can\'t bear.',
    done: 'Wenna\'s been, and she can save the ones they\'d only started. She went on for an hour about the others. I learned some words.\n\nI\'ve been listening. There\'s one creak. And there\'s that owl. He isn\'t funny. I laughed, though.',
    goals: [hold('barkstrip', 'The knives at Barkstrip stopped')], pay: { gear: ['shoulders', 'waist', 'trinket'] },
  },
  teeth: {
    level: 19, name: 'Paid in Teeth', giver: 'linnet', after: ['served'], minLevel: 17, weight: 1.4,
    text: 'The landlords laid something on my step, by size. Teeth. Off saws! They want it in the book as a part payment!\n\nIt\'s the Long Saw Yard. I think they\'re asking if anybody could collect the rest.',
    calls: 'Thursday\'s put his glove on! The one! I think he means to come with you!',
    wait: 'Thursday\'s put his glove on. The one. I think he means to come with you.',
    done: 'They\'d got the big blade! It took thirty of them, underneath, like ants. I said, "I can\'t possibly write that this settles it."\n\nAnd Thursday patted the ground by my door. I\'ve got it in red ink. "Received."',
    goals: [hold('long_saw_yard', 'Rent collected at Long Saw Yard')], pay: { gear: ['chest', 'legs', 'hands'] },
  },
  splinter: {
    level: 19, name: 'A Man With a Splinter', giver: 'cade', after: ['served'], minLevel: 17, weight: 1.2,
    text: 'Last week a soldier at Bracken Bar had a splinter, so the spiders took him home and saw to it.\n\nHis sergeant\'s burning the wards. Would you stop it? I\'d go, but I might not want to come back.',
    calls: 'Step over the threads! They\'re only so that somebody knows!',
    wait: 'You\'ll see threads across the path. Step over them. They\'re not traps, they\'re only so that somebody knows.',
    done: 'He\'s back. He walked out all bandaged, and there wasn\'t anybody left at the bar to report to. He said, "They tucked me in." I said, "I know."\n\nIt\'s very nice to have somebody to not talk about it with.',
    goals: [hold('bracken_bar', 'Bracken Bar pulled down')], pay: { gear: ['wrists', 'neck', 'back'] },
  },
  in_time: {
    level: 19, name: 'In Time With Me', giver: 'osk', after: ['served'], minLevel: 17, weight: 1.2,
    text: 'I sing while I work, and somebody knocked, on the beat. I thought, that\'s friendly! So I did all the verses.\n\nIt\'s axes. It\'s Axe Row, north-west of here, working to my song. Go and stop them. I want it back.',
    calls: 'If you\'ve got to hum, hum something in three! It puts them off!',
    wait: 'North-west of here. If you\'ve got to hum, hum something in three. It puts them off.',
    done: '"And it\'s one for the road." Hear that? Nobody.\n\nI\'ll never get through that one now without hearing them come in on it. Jorun\'s got one about a herring. It hasn\'t got any beat to it at all. It just goes on.',
    goals: [hold('axe_row', 'Axe Row broken up')], pay: { gear: ['feet', 'head', 'offhand'] },
  },
  judgment: {
    level: 20, name: 'The Trees Against the Host', giver: 'serle', after: ['green_wood', 'full', 'lovely_smell', 'teeth'], minLevel: 18, weight: 2.2, hard: true, group: 3,
    text: 'It was heard last night. There was a jury, about so high. They went out, and came back, and laid down a spoon.\n\nI believe that it says, "Get them out." One Jory Split sits in Hewn Hall, by Thornglade.',
    calls: 'Take the paper! The seal\'s jam, but it\'s a very good impression!',
    wait: 'Hewn Hall. Take the paper with you. It\'s got a seal on. It\'s jam, but it\'s a very good impression.',
    done: 'Carried out. My father used to say, "It will come to court, boy." I don\'t think that he believed it. I didn\'t.\n\nWe have won. I\'m not at all sure what one does next. I think that one goes home, and tells them.',
    goals: [hold('hewn_hall', 'Hewn Hall cleared')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 21 },
  },
  in_leaf: {
    level: 20, name: 'It\'s Come Into Leaf', giver: 'serle', ender: 'bettany', after: ['judgment'], minLevel: 18, weight: 0.6,
    text: 'I went round and told the trees. I did the oaks first.\n\nBettany ought to know as well, at the hedge. She\'s had to look at that hall for three years. Tell her that it\'s empty, and hers.',
    calls: 'She\'ll talk! Let her! She\'s had nobody but the hedge!',
    wait: 'She\'s on the gate. She\'s always on the gate. I\'ve put in a word about her evening off.',
    done: 'Empty? Look at it! They put it up wet, with the bark on, eleven thousand of them, side by side. It\'s come into LEAF! There\'s a wren in the gatehouse!\n\nI\'m not on tonight. I\'m going to go and sit in it.',
    goals: [see('Tell Bettany at the hedge')], pay: { gear: ['neck', 'trinket'] },
  },
};
