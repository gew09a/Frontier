import { ask, by, collect, defend, explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The north road, the beacon, and four thousand one hundred and twelve names. Levels 21 to 24. */
export const ROLL: Readonly<Record<string, TaleDraft>> = {
  north_road: {
    level: 21, name: 'Aldercote Regrets', giver: 'addicott', ender: 'harle', weight: 0.5,
    text: 'Aldercote pays forty silver a quarter to the War Fund. This quarter I got a note. It says "No. Come and look."\n\nThat\'s Tobias Harle. He\'s Warden up there, and he once reported a forest fire in one word, so I take this for a long letter.\n\nI can\'t leave the gate. Go north, across the second bridge and left, and keep on up through the firs. If it\'s trouble I\'ll send him somebody. I\'ll send him you, I suppose. That\'d save time.',
    wait: 'Two hours\' walk. It gets colder than it should. You\'ll see the lamps. They light them early.',
    done: 'She sent one.\n\nGood boots?\n\nYou\'ll want them. Stay in tonight. Pike has a room at the back. If you hear marching, that\'s what I meant.',
    goals: [see('Find Warden Harle at Aldercote')], pay: { goods: { victory_pie: 3, bark: 1 } },
  },
  going_past: {
    level: 23, name: 'In Step', giver: 'harle', after: ['north_road'], minLevel: 21,
    text: 'They come out of the dark up at the Last Mile. Threes and fours. They keep to the left of the road, like you\'re meant to.\n\nThey don\'t want us. They go round. Then they turn off, east, for Saint Orrin\'s.\n\nTrouble\'s what comes behind. Cats. And a sort of man, stands in the road, big hat. Clear eight of those. Then stand by the old stone and see which way it all walks. Tell me I\'ve got it wrong.',
    wait: 'North, along the road. If you can\'t see your hand, that\'s too far.',
    done: 'South. Yes.\n\nThey\'re not going to a fight, then. They\'ve been in one.\n\nSoldiers go to Saint Orrin\'s when they\'re hurt. It was a hospital. I suppose nobody\'s told them that it burned down.',
    goals: [kill(['dusk_cat', 'man_in_the_road'], 8, 'The road cleared', 'last_mile'), explore('last_mile', 'The old stone on the north road', { at: by('waystone_42'), r: 26 })], pay: { gear: ['back', 'shoulders'] },
  },
  soles: {
    level: 23, name: 'Feet', giver: 'maudlin', after: ['north_road'], minLevel: 21,
    text: 'Good, hands, I need some. I\'ve a man in the wash house. He came in Tuesday, sat, stuck his feet out. I got the basin. I\'d done the left before I noticed that he\'d no pulse. Well, you don\'t stop at one foot.\n\nHe said thank you! He said there\'s more coming. He couldn\'t say from where. I asked how long he\'d been walking, and he\'d forgotten there\'d been anything else.\n\nI want soles. What\'s left of them. Six different ones, from up at Saint Orrin\'s. A boot\'ll tell you how far it\'s been if you ask it nicely.',
    wait: 'They\'ll not give them up for the asking, I\'m afraid. I did ask.',
    done: 'Army hobnail, that\'s a hundred leagues to the set. Worn flat. Resoled with bark. Worn flat. Resoled with, what is that, a hymn book?\n\nThree years. They\'ve been walking for three years, and at that pace, you know, they must have started the very day after.\n\nWho\'d get a dead man up to make him walk that far? You\'d have to call him by his name.',
    goals: [collect('footsore', 6, 'Worn soles', 'saint_orrins', 0.55)], pay: { gear: ['feet', 'legs'] },
  },
  dark_beacon: {
    level: 22, name: 'Before the Poplars', giver: 'nayle', ender: 'dole', weight: 0.7,
    text: 'YOU\'LL HAVE TO SPEAK UP. What? No, I\'m asking you.\n\nThere\'s a ring for noon. There\'s a ring for fire, a ring for a king. And there\'s a ring in the book for when they light the beacon. I\'ve never done that one. I looked for the beacon, to see, and I can\'t find it. There\'s a hill, where it says there\'s a hill. There\'s trees.\n\nGo and see if we\'ve still got one. Go up and stand where it is, and look back, and see if you see me. I\'ll wave.',
    wait: 'NORTH-EAST. PAST THE DEER. I\'ll be waving on the hour.',
    done: 'He waved, did he? I waved back. I\'ve been waving back for three years, he\'s never seen it.\n\nI lit it. You put that down. Third night of the snow, there was a rider, I saw him from here, he couldn\'t get his horse up, and he just stood there and pointed. So I lit it. It burned from ten till five. There\'s not a window in that city it didn\'t shine in at.\n\nAnd in the morning there was a man here with a tape measure, about some poplars.',
    goals: [explore('beacon', 'The top of Beacon Hill', { at: by('beacon', { want: 'high', within: 50 }), r: 28 }), see('Speak with whoever keeps it')], pay: { gear: ['trinket', 'head'] },
  },
  light_it: {
    level: 23, name: 'From Ten Till Five', giver: 'dole', ender: 'nayle', after: ['dark_beacon', 'the_list'], weight: 1.4,
    text: 'Four thousand? Written down? By a clerk?\n\nThen I\'ll light it. I\'ve kept it dry. Three years I\'ve sat by that heap, and turned it every month so it wouldn\'t rot. My wife said, Ephraim, who for? I said, in case somebody asks me to do it again.\n\nThere\'s some that go about up here now with no lights in their hands. They\'ll not like it. They come and stand round it as it is. You put the torch in, and keep them off until it\'s caught, and I\'ll be behind you with the bellows. It\'ll go over those poplars. It\'ll go over them by forty foot.',
    wait: 'Get it in low, at the back. It wants a minute to believe you.',
    done: 'I SAW IT! I was having my supper, I saw it on the plate!\n\nSo I went up, and I got the book, and I rang it. It\'s a queer sort of ring. It\'s like the noon one, only it stops. You go, and you go, and you stop, and that\'s the bit that means it.\n\nThey were all out on their roofs. I never saw so many people being so quiet. Well. I say quiet.',
    goals: [defend('beacon_pyre', [['usher', 'lamp_bearer', 'lamp_bearer'], ['usher', 'reader'], ['usher', 'reader', 'lamp_bearer', 'lamp_bearer']], 23, 'The beacon lit', 'beacon')], pay: { gear: ['chest', 'waist'] },
  },
  walls: {
    level: 23, name: 'I\'ve Run Out of Wall', giver: 'lull', after: ['going_past'], minLevel: 21,
    text: 'Hello! Do come in, there isn\'t a door. Would you mind whispering? Some of them have only just dropped off.\n\nThey come here because it says "Hospital". I tell them there\'s nobody left but me. Do you know what they ask for? Not water. They give me their name, and they ask if I\'ve got it down. So I write it on the wall. And they go and lie down for a bit. Isn\'t that dear?\n\nAnd then it gets to be evening, and up they get, every one. Why do they do that? Would you copy out six pieces of wall for me? I want to see if I\'ve got anybody twice.',
    wait: 'The big charcoal ones are mine. If there\'s any in another hand, I\'d so like to know.',
    done: 'Oh, it\'s all once. Nobody twice. That\'s something, isn\'t it?\n\nWhat does that say, there? "Sixth hour, called by Fairlode." They\'ve written it themselves. Called by Fairlode!\n\nThere\'s somebody reading out their names. Every night, at six, down there in the south. And of course they get up. Wouldn\'t you? If you heard your name, and you\'d been waiting?',
    goals: [use('name_wall', 6, 'Walls copied', 'saint_orrins')], pay: { gear: ['wrists', 'ring'] },
  },
  stand_down: {
    level: 23, name: 'Dismissed', giver: 'lull', after: ['walls', 'soles'], minLevel: 22,
    text: 'I\'ve been trying to send them off properly. "Go in peace", I say. They look at me so politely. They\'re soldiers, aren\'t they? You can\'t tell a soldier to go in peace, he\'d want to know which column.\n\nThe Sister sent me the right words, she had them from a sergeant with bunions. You stand in front of him, when he\'s too tired to go on. You give his name off the wall, you say "Dismissed", and you salute. You\'ve got to salute!\n\nWould you do seven? My arm goes up, and then I start to cry, and it spoils the line.',
    wait: 'Name, dismissed, salute. He\'ll do it back. Don\'t look at his hand, there isn\'t always one.',
    done: 'Did you see his shoulders? They come down. It\'s as though somebody\'s taken off a pack.\n\nSeven\'s lovely. Seven\'s a start. There\'s only four thousand one hundred and five to go, and you did ever so well.\n\nI don\'t like to say this, but there\'s one who won\'t have it. He goes round after us and gets them up again.',
    goals: [useOn('Discharge, in Brother Lull\'s Hand', 'Dismissing him', 'weak', ['footsore', 'still_aiming'], 7, 'Soldiers dismissed', 'saint_orrins')], pay: { gear: ['chest', 'hands'] },
  },
  sergeant: {
    level: 24, name: 'Close Up There', giver: 'lull', after: ['stand_down'], hard: true, weight: 1.8,
    text: 'Sergeant-Major Toll. He does shout so! He has got them this far, you know. All that way, in the dark, and he hasn\'t lost a single one. He counts them, and he counts them again.\n\nI told him, they\'re tired, let them lie. He said, "They\'ll lie down when they\'re home, Brother." I said, but where\'s home? And he looked at me. Nobody\'s ever going to open that gate to them, are they? He knew it. He can\'t tell them.\n\nHe swings that thing in a great ring. Get in close, right by him, it\'s the only safe place. I think it always was.',
    wait: 'Would you tell him they were all present? He\'d so like to hear it from somebody else.',
    done: 'He asked how many? And you said?\n\nAll present. Oh, well done. Oh, that was well done.\n\nThey haven\'t got up. It\'s past six, and he hasn\'t shouted, and they\'ve just turned over. But they will tomorrow, or the day after. It isn\'t him that wakes them. It\'s that drum in Fairlode. Somebody ought to read it to the end, and then say the word.',
    goals: [kill('toll', 1, 'Sergeant-Major Toll relieved', 'saint_orrins')], pay: { gear: ['weapon', 'offhand', 'legs'], rarity: 'rare' },
  },
  true_roll: {
    level: 24, name: 'The Roll of the Ninth', giver: 'thrip', ender: 'hester', after: ['light_it', 'sergeant', 'the_list'], hard: true, weight: 2.4,
    text: 'After the beacon I couldn\'t go on, could I? I\'d a letter half done. "All well here."\n\nIt has to be read. All of it, once, on the ground it\'s been read on, with the drum. And at the end one says "dismissed", and then they can stop, and so can I, and so can the pay, and the paper too, I expect. I\'ve told the Justice. I\'ve told everybody! I went and stood on the fountain.\n\nWould you beat it? The Corporal has the words, ask him. There\'ll be some who don\'t want it finished, straw and otherwise. I\'ve got the list. I\'ll be next to you. I\'ll do the reading. I\'m sorry about my voice.',
    wait: 'The Muster Fields. Speak to the Corporal first, it\'s his drum. I\'ve sharpened a pencil. I don\'t know why. I always do.',
    done: 'We were all along the road. The whole of Fairlode, and carts from Dawnhold, and people off the Terraces in the wrong shoes. Nobody had told anybody to come.\n\nIt took three hours. You know when he said "Pole, Thomas"? I said "Yes". I didn\'t mean to. And then the woman next to me did it for hers, and after that it was every name.\n\nI thought I\'d be the only one crying who wasn\'t surprised. I looked along the road. There wasn\'t one surprised face in the whole four miles.',
    goals: [[ask('tarrant', 'Speak with Corporal Tarrant', 'The whole of it? To the end?\n\nI\'ve never got to the end. They only ever sent me the page for the day. I\'ll stand on your left. If the lads step off their posts, that\'s not them being bad, that\'s them wanting to hear.')], [defend('muster_drum', [['footsore', 'footsore'], ['usher', 'reader', 'footman'], ['footsore', 'footsore', 'still_aiming'], ['dead_captain', 'footsore']], 24, 'The true roll read', 'muster_fields')]], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 25 },
  },
};
