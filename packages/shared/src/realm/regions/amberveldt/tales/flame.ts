import { collect, defend, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Haysend, where nothing is allowed to burn. Levels 24 and 25. What one is given in the first tale decides the last. */
export const FLAME: Readonly<Record<string, TaleDraft>> = {
  flint: {
    level: 24, name: 'Turn Out Your Pockets', giver: 'lubin', ender: 'lorne', weight: 0.5,
    text: 'Stop there. Look at that. Hay, hay, hay, thatch, hay, and me. So: flint. Steel. Anything that flicks, clicks or glows. In the box.\n\nYou\'ll have it back when you leave. I give you a token, you give me the token, I give you your flint. I\'ve run out of the brass ones. Here, this\'ll do, it\'s a bone, the lad had it out of the ditch. It\'s got a little square scratched on. Don\'t lose it, or you\'ll not see your flint again.\n\nIn you go. Headman\'s at the big house. Blue door. You\'ll be told about the door.',
    wait: 'Straight in, blue door. And if you feel a sneeze coming on, do it into the ground.',
    done: 'You\'ve met Lubin! He took my reading glass off me on my own wedding day.\n\nWell, this is us. Six hundred people, and no more hay in the world than you see from here. I\'ve a list as long as your arm. Would you like to be on it? You needn\'t say yes. I\'ve put you down in pencil.',
    goals: [see('Speak with the headman of Haysend')], pay: { goods: { cold_pie: 2 } },
  },
  sparks: {
    level: 24, name: 'Applause', giver: 'sedge', after: ['flint'],
    text: 'See that? No? Good, nor should you, you\'re not trained. Out west, on the old grass. A little orange fellow, hopping.\n\nThey blow in from God knows where and they go about in threes and fours looking for a place to settle. That grass has been lying there since before I could walk. One of them gets comfortable, and we\'re all a story. My whole life\'s been getting ready for that, and I\'m not to want it.\n\nTake a wet sack. Knock them silly, and get it over them before they cool. Eight. Hold it down till it stops talking.',
    wait: 'Wet sack. If it\'s hissing, that\'s it saying you\'ve won.',
    done: 'All eight? Out? Right out? You felt the sack?\n\nWhat was it like? No, don\'t. No, go on. Did they crackle?\n\nI put them down in the book as "incidents". That\'s eight incidents. That\'s more than my father had. He had a lamp fall over, once, and it was out before it hit the floor. He talked about it till he died.',
    goals: [useOn('Wet Sack', 'Smothering it', 'weak', 'stray_spark', 8, 'Sparks smothered', 'the_lie')], pay: { gear: ['hands', 'waist'] },
  },
  onion: {
    level: 24, name: 'One Onion', giver: 'hettie', after: ['flint'],
    text: 'I\'ve had this inn for nineteen years and I\'ve never cooked in it. Cold ham. Cold tongue. I had a man cry into a cold pudding once and it was the warmest thing on the table.\n\nI want you to take this pan, and this onion, and a bit of butter in a dock leaf. And this tin. Don\'t open it in here, it\'s a coal, I\'ve a man in Drywell. East of here it\'s all bare rock round the Kettles, there\'s nothing to catch. You fry it. Slowly. And don\'t you eat it. You put the lid on, and you walk back here as fast as you can go, and you let me take the lid off.',
    wait: 'Lid on. All the way back. I\'ll know if you\'ve lifted it.',
    done: 'Give it here. Give it here. Shut the door.\n\nOh.\n\nOh, that\'s my gran\'s kitchen. That\'s the yellow bowl. She\'d a fire, you know, she was from over the pass. She\'d do a whole string of these on a Friday.\n\nIt\'s gone. It doesn\'t last, does it. I\'ve got a waiting list. There\'s nine people out in the passage pretending to look for their hats.',
    goals: [use('bare_rock', 1, 'Onion fried', 'kettles')], pay: { gear: ['neck', 'back'] }, weight: 0.9,
  },
  floating: {
    level: 24, name: 'Charcoal, Floating', giver: 'slake', after: ['flint'],
    text: 'Raft tipped. That\'s my charcoal.\n\nI\'ve to have it brought by water. Nobody\'ll carry it through the town, they won\'t even walk behind it. So it comes across on a raft, and there\'s cranes, and the cranes don\'t like it either.\n\nSix sacks. They\'ll be along the edge. Don\'t mind the cranes. Do mind the beak.',
    wait: 'It floats. That\'s the good thing about it.',
    done: 'Right. Ta.\n\nThat\'s you a blade\'s worth, or a very large number of hinges. It\'s always hinges. They\'ve three hundred and twelve doors in there, and I\'ve done every one, and I live in a tent.',
    goals: [use('charcoal', 6, 'Sacks fished out', 'cold_forge'), kill('lake_crane', 6, 'Cranes discouraged', 'cold_forge')], pay: { gear: ['wrists', 'feet'] },
  },
  night_runners: {
    level: 25, name: 'Torches in the Ricks', giver: 'lorne', after: ['flint'],
    text: 'Item one. It\'s always item one. They come at night. They\'ve got four legs, and they\'ve got spears, and they\'ve got a torch each, and they run through the ricks with them. Why would you do that? We\'ve never done a thing to them. We\'ve hardly spoken to them in thirty years.\n\nThe Fire Watch is eleven people and a bell. I\'ve got a birthday committee that\'s larger than that. You\'ve been about, I can tell by your coat. Eight of them, if you can. And bring me some of those torches, I\'d like to be able to hold one up at the meeting.',
    wait: 'South-east, among the ricks. They don\'t shout. That\'s the horrid thing, they\'re so quiet about it.',
    done: 'Eight. Well. That\'s, well done. I\'d thought I\'d feel more pleased.\n\nAre these the torches? They\'re not burnt. Look, it\'s mud on the end. It\'s mud up to there, and somebody\'s cut notches all the way up.\n\nThat\'s a funny sort of torch, isn\'t it? I\'ll ask Petronel. I shan\'t hold it up at the meeting just yet.',
    goals: [kill(['saighe_rider', 'saighe_archer'], 8, 'Night runners slain', 'the_ricks'), collect(['saighe_rider', 'saighe_archer'], 4, 'Torches', 'the_ricks', 0.6)], pay: { gear: ['chest', 'legs'] },
  },
  great_rick: {
    level: 25, name: 'Sit Up With It', giver: 'sedge', after: ['sparks'], weight: 1.2,
    text: 'There she is. The Great Rick. My grandmother pitched the first fork of it. We feed off the front and we fill up the back, so it\'s always the same rick and there\'s not a straw of it that\'s older than I am. I think about that.\n\nThere\'s a gang wants it. Not the four-legged ones, this lot have ladders. They\'ve been seen measuring. I can\'t spare a watch, they\'re all on buckets.\n\nWould you sit up with it? Just sit. They\'ll come in twos and threes, and they\'ll be very surprised.',
    wait: 'Put your back against it. It breathes, a bit. That\'s only it settling.',
    done: 'They dropped a ladder. It\'s a good ladder. I\'ll have that.\n\nDid you hear it at all, in the night? It ticks. It gets warm in the middle, all by itself, if it\'s been put up damp. My gran used to push her arm in to the shoulder and stand there with her eyes shut.\n\nI do that. I tell people I\'m checking.',
    goals: [defend('hay_rick', [['hay_thief', 'hay_thief'], ['hay_thief', 'hay_thief', 'hay_thief'], ['hay_thief', 'hay_thief', 'hay_thief', 'hay_thief']], 25, 'The Great Rick watched', 'the_ricks')], pay: { gear: ['shoulders', 'head'] },
  },
  by_the_ton: {
    level: 25, name: 'By the Ton', giver: 'swathe', after: ['flint'],
    text: 'Hay thieves. I take it personally. I\'ve four customers who\'d pay double for that hay, and somebody\'s having it for nothing, it upsets the whole idea.\n\nThere\'s bundles of it by their tents out in the Ricks. Six. Bring them in and I\'ll have them weighed.\n\nAnd have a look at how it\'s tied, will you? I know everybody\'s knot. If it\'s somebody I sell to, I\'d like to raise their price before they hear I know.',
    wait: 'It\'s about forty pounds a bundle. Lift with your legs. I don\'t pay for backs.',
    done: 'That\'s a cinch with a twist in. That\'s how you\'d tie a load on a horse.\n\nThat\'s Vanna\'s lot, from Last Year\'s Turn. They\'ve been burnt out three years running, they\'ve eleven cows left. They bought from me the first year. And the second.\n\nWell. I can\'t sell it now, it\'s been on the ground. You might as well drop it off to them. No, I\'m not being kind. It\'s shop-soiled.',
    goals: [use('hay_bundle', 6, 'Bundles brought in', 'the_ricks')], pay: { gear: ['back', 'ring'] }, weight: 0.9,
  },
  got_away: {
    level: 25, name: 'The One That Got Away', giver: 'sedge', after: ['sparks', 'great_rick'], hard: true, weight: 1.6,
    text: 'There was one I didn\'t write down. In the spring. I saw it go into the old grass, only a little one, and I waited for the smoke, and there wasn\'t any. So I thought, well, it\'s gone out.\n\nIt hadn\'t gone out. It\'d gone under. It\'s been in there eating since April. I put my hand flat on the ground out there, last night, and I took it away again.\n\nIt\'s come up now. It\'s the size of a house. It throws, and it spits, and the ground goes under you. I ought to ring the bell. But if I ring the bell they\'ll all come out to look, and it\'ll have an audience.',
    wait: 'Don\'t let it lean on anything.',
    done: 'It\'s out. I did my hand on the ground again. Cold as a plate.\n\nIt was right there, for a moment, wasn\'t it? It was the real thing. I had my hand on the rope, and I didn\'t pull it, and I don\'t know if that was because I\'m good at this.\n\nI\'m going to go and count the buckets.',
    goals: [kill('got_away', 1, 'The One That Got Away put out', 'the_lie')], pay: { gear: ['weapon', 'offhand'], rarity: 'rare' },
  },
  muddy_sticks: {
    level: 25, name: 'Whose Stick Is This', giver: 'lorne', ender: 'rain', after: ['night_runners'], weight: 0.6,
    text: 'I showed Petronel. She sniffed it. She said, that\'s never been lit, that\'s been pushed into something wet at the bottom and dry at the top. And then she went a bit quiet.\n\nI\'ve written them a letter, but Mother says they can\'t read, and I said, I thought they just didn\'t need to, and she said, well, that\'s what they told her. Would you take it back to them? The stick. There\'s a place west of here where they\'ve been standing. Tell them it\'s, I don\'t know. Say that somebody dropped it.',
    wait: 'North-west, up on the rise. Look for the poles. You can\'t knock, there\'s nothing to knock on.',
    done: 'You have brought back a stick. There were eight.\n\nI will say this once. Early Frost. He Would Not Eat. Two Hawks. The Baker Is Shouting. It Was Nearly Light. Nobody Saw. The Good Blanket. Sit Down, Mother.\n\nSit Down, Mother was a hundred and four. She was slow, and she wanted to come. They were reading how deep it lies. It is chest deep. I have finished saying it. Now you have them too.',
    goals: [see('Take the stick to the Saighe')],
  },
};
