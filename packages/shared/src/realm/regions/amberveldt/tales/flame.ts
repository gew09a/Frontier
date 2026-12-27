import { collect, defend, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Haysend, where nothing is allowed to burn. Levels 24 and 25. What one is given in the first tale decides the last. */
export const FLAME: Readonly<Record<string, TaleDraft>> = {
  flint: {
    page: 1, level: 24, name: 'Turn Out Your Pockets', giver: 'lubin', ender: 'lorne', weight: 0.5,
    text: 'Hay, hay, hay, thatch, hay, and me. So: flint, steel, anything that glows. In the box.\n\nYou get a token, I get your flint. I\'m out of brass ones. This\'ll do, it\'s a bone, with a square scratched on. Headman\'s at the blue door.',
    calls: 'If you feel a sneeze coming on, do it into the ground!',
    wait: 'Straight in, blue door. And if you feel a sneeze coming on, do it into the ground.',
    done: 'You\'ve met Lubin! He had my reading glass off me on my own wedding day.\n\nSix hundred people, and no more hay in the world than you see from here. Is that a token? A square! That\'ll be a window, I should think.',
    goals: [see('Speak with the headman of Haysend')], pay: { goods: { cold_pie: 2 } },
  },
  sparks: {
    level: 25, name: 'Applause', giver: 'sedge', after: ['night_runners'],
    text: 'Out west, on the old grass. A little orange fellow, hopping. That grass has lain there since before I could walk. One of them gets comfortable, and we\'re all a story.\n\nTake a wet sack. Eight. Hold it down till it stops talking.',
    calls: 'If it\'s hissing, that\'s it saying you\'ve won!',
    wait: 'Wet sack. If it\'s hissing, that\'s it saying you\'ve won.',
    done: 'All eight? Right out? What was it like? No, don\'t. No, go on. Did they crackle?\n\nI put them down in the book as "incidents". That\'s more than my father had. He had a lamp fall over, once. He talked about it till he died.',
    goals: [useOn('Wet Sack', 'Smothering it', 'weak', 'stray_spark', 8, 'Sparks smothered', 'the_lie')], pay: { gear: ['hands', 'waist'] },
  },
  onion: {
    level: 24, name: 'One Onion', giver: 'hettie', after: ['flint'],
    text: 'I\'ve kept this inn nineteen years and never cooked in it. Cold ham. Take this pan, and this onion, and this tin. It\'s a coal. Don\'t open it here!\n\nEast, on the bare rock by the Kettles, fry it. Slowly. Lid on, and run.',
    calls: 'Lid on! I\'ll know if you\'ve lifted it!',
    wait: 'Lid on. All the way back. I\'ll know if you\'ve lifted it.',
    done: 'Give it here. Shut the door.\n\nOh. That\'s my gran\'s kitchen. That\'s the yellow bowl.\n\nIt\'s gone. It doesn\'t last, does it. I\'ve nine people out in the passage pretending to look for their hats.',
    goals: [use('bare_rock', 1, 'Onion fried', 'kettles')], pay: { gear: ['neck', 'back'] }, weight: 0.9,
  },
  floating: {
    level: 24, name: 'Charcoal, Floating', giver: 'slake',
    text: 'Raft tipped. That\'s my charcoal.\n\nIt comes by water. Nobody\'ll carry it through the town, they won\'t even walk behind it. Six sacks, along the edge. Don\'t mind the cranes. Do mind the beak.',
    calls: 'It floats! That\'s the good thing about it!',
    wait: 'It floats. That\'s the good thing about it.',
    done: 'Right. Ta.\n\nThat\'s you a blade\'s worth, or a very large number of hinges. It\'s always hinges. Three hundred and twelve doors in there. I\'ve done every one, and I live in a tent.',
    goals: [use('charcoal', 6, 'Sacks fished out', 'cold_forge'), kill('lake_crane', 6, 'Cranes discouraged', 'cold_forge')], pay: { gear: ['wrists', 'feet'] },
  },
  night_runners: {
    page: 2, level: 24, name: 'Torches in the Ricks', giver: 'lorne', after: ['flint'],
    text: 'Item one. They come at night, on four legs, with spears, and a torch each, and they run through the ricks. We\'ve hardly spoken to them in thirty years!\n\nEight of them, if you can. And bring me some torches, for the meeting.',
    calls: 'They don\'t shout! That\'s the horrid thing, they\'re so quiet about it!',
    wait: 'South-east, among the ricks. They don\'t shout. That\'s the horrid thing, they\'re so quiet about it.',
    done: 'Eight. Well. I\'d thought I\'d feel more pleased.\n\nAre these the torches? They\'re not burnt. It\'s mud, up to there, and somebody\'s cut notches all the way up. That\'s a funny sort of torch, isn\'t it? I shan\'t hold it up just yet.',
    goals: [kill(['saighe_rider', 'saighe_archer'], 8, 'Night runners slain', 'the_ricks'), collect(['saighe_rider', 'saighe_archer'], 4, 'Torches', 'the_ricks', 0.6)], pay: { gear: ['chest', 'legs'] },
  },
  great_rick: {
    level: 25, name: 'Sit Up With It', giver: 'sedge', after: ['flint'], weight: 1.2,
    text: 'That\'s the Great Rick. We feed off the front and fill up the back. It\'s always the same rick, and there\'s not a straw in it that\'s older than I am.\n\nThere\'s a gang wants it. With ladders. Would you sit up with it?',
    calls: 'Put your back against it! It breathes a bit! That\'s only it settling!',
    wait: 'Put your back against it. It breathes, a bit. That\'s only it settling.',
    done: 'They dropped a ladder. It\'s a good ladder. I\'ll have that.\n\nDid you hear it, in the night? It ticks. It gets warm in the middle, all by itself. I push my arm in to the shoulder, and stand there. I tell people I\'m checking.',
    goals: [defend('hay_rick', [['hay_thief', 'hay_thief'], ['hay_thief', 'hay_thief', 'hay_thief'], ['hay_thief', 'hay_thief', 'hay_thief', 'hay_thief']], 25, 'The Great Rick watched', 'the_ricks')], pay: { gear: ['shoulders', 'head'] },
  },
  by_the_ton: {
    level: 24, name: 'By the Ton', giver: 'swathe', after: ['flint'],
    text: 'Hay thieves. I\'ve four customers who\'d pay double for that hay, and somebody\'s having it for nothing. It upsets the whole idea.\n\nSix bundles, from their tents in the Ricks. And look how it\'s tied. I know everybody\'s knot.',
    calls: 'Lift with your legs! I don\'t pay for backs!',
    wait: 'It\'s about forty pounds a bundle. Lift with your legs. I don\'t pay for backs.',
    done: 'That\'s how you\'d tie a load on a horse. That\'s Vanna\'s lot. They\'ve been burnt out three years running. They bought from me the first year. And the second.\n\nDrop it off to them. No, I\'m not being kind. It\'s shop-soiled.',
    goals: [use('hay_bundle', 6, 'Bundles brought in', 'the_ricks')], pay: { gear: ['back', 'ring'] }, weight: 0.9,
  },
  got_away: {
    level: 25, name: 'The One That Got Away', giver: 'sedge', after: ['sparks'], hard: true, weight: 1.6,
    text: 'There was one spark I never wrote down, in the spring. It went into the old grass, and I waited for smoke, and none came.\n\nIt\'s been under there since April, eating. It\'s come up now. It\'s the size of a house.',
    calls: 'Don\'t let it lean on anything!',
    wait: 'Don\'t let it lean on anything.',
    done: 'It\'s out. The ground\'s cold as a plate.\n\nIt was the real thing. I had my hand on the bell rope, and I didn\'t pull it, and I don\'t know if that\'s because I\'m good at this. I\'m going to count the buckets.',
    goals: [kill('got_away', 1, 'The One That Got Away put out', 'the_lie')], pay: { gear: ['weapon', 'offhand'], rarity: 'rare' },
  },
  muddy_sticks: {
    page: 3, level: 25, name: 'Whose Stick Is This', giver: 'lorne', ender: 'rain', after: ['night_runners'], weight: 0.6,
    text: 'Petronel sniffed it. That\'s never been lit, she said. That\'s been pushed into something wet.\n\nWould you take it back to them? There\'s a rise to the northwest where they stand about. Tell them, I don\'t know. Say that somebody dropped it.',
    calls: 'You can\'t knock! There\'s nothing there to knock on!',
    wait: 'North-west, up on the rise. Look for the poles. You can\'t knock, there\'s nothing to knock on.',
    done: 'You have brought back a stick. There were eight.\n\nEarly Frost. He Would Not Eat. Two Hawks. The Baker Is Shouting. It Was Nearly Light. Nobody Saw. The Good Blanket. Sit Down, Mother.\n\nThey were reading how deep the grass lies. Now you have them too.',
    goals: [see('Take the stick to the Saighe')],
  },
};
