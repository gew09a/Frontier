import { find, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/**
 * What lies between the places, and who would want to know. Each of these goes round a piece of the county that nobody has been
 * sent to, by the finds that are there anyway (finds/lore/hollowdown.ts). Levels 9 to 12.
 */
export const LANES: Readonly<Record<string, TaleDraft>> = {
  other_side: {
    level: 8, name: 'What\'s It Like, Your Side?', giver: 'wat', minLevel: 8, weight: 1.4,
    text: 'Bram writes, "What\'s it like, your side?" Nineteen years I\'ve driven it, and I\'ve never looked.\n\nThere\'s a view, good water, a wagon somebody left, and something very big by the chalk. Tell me.',
    calls: 'Nothing with long words in it! He spells "horse" with two Rs!',
    wait: 'Nothing with long words in it. He spells "horse" with two Rs.',
    done: 'A cup on a chain, mended with a hair ribbon. He\'ll like that.\n\n"Dear Bram. It is bigger. Come over and see." I crossed that out. And then I thought, the horses could do with a day off.',
    cheers: 'So I\'ve put it in again!',
    goals: [find('view_1', 'The seat with the view'), find('spring_1', 'The good water'), find('wagon_1', 'The wagon somebody left'), find('bones_1', 'Something very big')], pay: { gear: ['feet', 'back', 'waist'] },
  },
  round: {
    level: 13, name: 'Once a Month, on Foot', giver: 'penn', after: ['mag', 'forty_one'], weight: 1.5,
    text: '"The Constable shall walk the round once a month." The seat on the rise, the alarm bell, the big nest. But then there\'s nobody at the gate.\n\nWould you? And ask the drover. They see things.',
    calls: 'See if the bell\'s still got its sock on!',
    wait: 'Aldwin\'s the one who rings it. He\'s seventy-three. You\'d think he\'d have got tired of it.',
    done: 'A hundred and four scratches. Somebody sat up there a hundred and four days and looked at my gate.\n\nI never knew. I was at the gate.',
    cheers: 'I\'ll ask Aldwin to walk it! It\'ll keep him off the bell!',
    goals: [find('perch_1', 'The lookout\'s seat'), find('bell_1', 'The bell, and its sock'), find('eyrie_2', 'The big nest'), find('drover_1', 'A drover, asked')], pay: { gear: ['head', 'legs', 'wrists'] },
  },
  floats: {
    level: 14, name: 'The Second Book', giver: 'lannock', after: ['forty_hundredweight', 'forty_one'], weight: 1.2,
    text: 'Everything that floats is mine to write down. There\'s a boat nobody\'s claimed, a broken lighter, and a raft on a rope.\n\nI want a name against each. I don\'t like "unknown". I\'ve a whole column of it.',
    calls: 'You\'ll get wet for the raft! I\'ve put you down as "floating, temporarily"!',
    wait: 'You\'ll get wet for the raft. I\'ve put you down as "floating, temporarily".',
    done: 'Somebody keeps his savings out there, where a thief would have to swim for them?\n\nThe Host reads this. "One log. Of no value." There. I believe that\'s the first lie in either book.',
    goals: [find('wreck_1', 'The boat nobody has claimed'), find('raft_1', 'The raft on a rope'), find('wreck_2', 'The broken lighter')], pay: { gear: ['hands', 'offhand', 'neck'] },
  },
  coughs: {
    level: 14, name: 'Ask the Corn Lady', giver: 'philippa', after: ['chandler', 'forty_one'], weight: 1.4,
    text: 'Sister Agnes\'s book says, for coughs, "Tansy from the far slope. Cure-all from the southern willows." And then, "Ask the Corn Lady."\n\nShe is made of straw. Would you do all of it?',
    calls: 'If she says how long it wants boiling, I should be very glad to know!',
    wait: 'If the Corn Lady says how long it wants boiling, I should be very glad to know.',
    done: 'I put it all in, and I said, out loud, in an empty kitchen, "Is it brown yet?" And do you know, it was.\n\nI have written underneath, for whoever comes after me, "Do all of it."',
    goals: [find('herb_2', 'Tansy, off the far slope'), find('herb_3', 'Cure-all, from the south'), find('idol_1', 'The Corn Lady, asked')], pay: { gear: ['chest', 'neck', 'ring'], goods: { potion: 3 } },
  },
  bottles: {
    level: 14, name: 'Dear Hester', giver: 'anstey', ender: 'sorrel', after: ['forty_hundredweight', 'forty_one'], weight: 1.7,
    text: 'Thirty years ago there were bottles in my eel trap. "Dear Hester", all of them. I\'m not Hester. I put them back.\n\nNow they\'re turning up again. Would you find four, and take them to her? There was a Hester once, in Oxcombe.',
    calls: 'They\'re not private! Well, they are! But he did put them in a river!',
    wait: 'They\'re not private. Well, they are. But he did put them in a river.',
    done: 'Nobody\'s called me that in thirty years.\n\nI stood by that willow every evening till October, with a red petticoat on a stick. I thought he\'d lost interest. Give me a minute. Mind the bar.',
    cheers: 'I\'m taking that petticoat down to the water on Sunday! I don\'t care who sees!',
    goals: [[find('page_5', 'A letter, near the Fold'), find('page_4', 'A letter, out by the tor'), find('page_1', 'A letter, down in the south'), find('page_8', 'A letter that is not from him')], [see('Take them to Hester, in Oxcombe')]], pay: { gear: ['ring', 'neck', 'trinket'] },
  },
  bounds: {
    level: 14, name: 'Ours', giver: 'coram', after: ['who_sent_you'], weight: 1.5,
    text: 'Once a year we walk the parish, hit each mark with a stick, and say, "Ours." If nobody says it, it stops being true.\n\nThe bowman\'s grave, the dew pond, the big nest, the crab trees.',
    calls: 'Say it aloud! It doesn\'t count if you only think it!',
    wait: 'Hit it properly. And say it aloud. It doesn\'t count if you only think it.',
    done: 'I heard you, did you know? And then somebody a long way off shouted, "Ours."\n\nAnd old Mrs Hobley looked up from her bucket, and she said it as well.',
    goals: [find('grave_1', 'The bowman\'s grave'), find('hollow_1', 'The dew pond'), find('eyrie_1', 'The big nest'), find('fruit_2', 'The crab trees')], pay: { gear: ['shoulders', 'legs', 'offhand'] },
  },
  hats: {
    level: 14, name: 'Left Over Right', giver: 'tully', after: ['midden', 'forty_one'], weight: 1.6,
    text: 'Three of the Host\'s clerks lie by the road, each with his hat laid over his face. That\'s manners. I only ever showed one person that.\n\nGo and see how the hands are folded.',
    calls: 'It wants to be left over right! And put the hat back after!',
    wait: 'There\'s one up north of the town, and two down in the south-east. Put the hat back after, how it was.',
    done: 'Left over right. Yes. That\'s Nick. He held my ladder for six years, and he always looked at his boots.\n\nThere\'s widows in Oxcombe who find money on the step. I\'ve not seen anybody. Nor have you.',
    goals: [find('courier_2', 'The one north of the town'), find('courier_1', 'The one below the old bed'), find('courier_3', 'The one furthest out')], pay: { gear: ['chest', 'hands', 'back'] },
  },
  cleared: {
    level: 13, name: 'The Last Column', giver: 'clemency', after: ['vats'], weight: 1.5,
    text: '"Cleared." I\'ve written it three hundred times, and never asked what it looks like. Two of those farms are near. Go and see.\n\nAnd ask after Eben Notch, out there. He taught me to carry.',
    calls: 'You needn\'t make it sound any better! I\'d know!',
    wait: 'You needn\'t make it sound any better. I\'d know.',
    done: 'They\'d labelled the jars. For next winter.\n\nAnd he\'s counting them all, backwards. Three hundred in there are mine. I think I\'d better go up on Sundays and do them with him.',
    cheers: 'I\'ll bring my own pencil!',
    goals: [find('cellar_2', 'The farm with its door on'), find('cellar_1', 'The farm out by the tor'), find('hermit_1', 'Eben Notch, asked if he is well')], pay: { gear: ['wrists', 'head', 'trinket'] },
  },
  still_whistles: {
    level: 13, name: 'As If You Were Late', giver: 'rosamund', after: ['grey_nan', 'arrivals'], weight: 1.6,
    text: 'I had four dogs. I only found three to bury. On Tuesday I whistled, and something barked. Once. That\'s Nell.\n\nAsk the shepherd in the cage. Look in the wolf wires past Oxcombe. And in the den.',
    calls: 'One ear up, one ear down! She\'ll look at you as if you were late!',
    wait: 'One ear up, one ear down. She\'ll look at you as if you were late.',
    done: 'She came up the hill by herself, went round the fold, and moved two that weren\'t where she\'d left them. Then she sat down on my foot.\n\nI said, "Where have you been?" And she looked at me. You know.',
    goals: [find('captive_1', 'The shepherd in the cage'), find('snare_2', 'The wolf wires, past Oxcombe'), find('den_3', 'The den, looked into')], pay: { gear: ['back', 'feet', 'ring'] },
  },
  in_pieces: {
    level: 14, name: 'The One Who Said Something', giver: 'frye', after: ['tenth'], weight: 1.7,
    text: 'I have it in ink. "There are nine." And now a stone in a field talks about her sisters. Somebody has broken her up and put her about the county.\n\nWould you read me four of the pieces?',
    calls: 'One is only a mouth! If it asks you something, do answer!',
    wait: 'If the mouth asks you something, do answer. I believe that it\'s been waiting for some time.',
    done: '"The hammers had a white hand on the handle." Then the Host has been here before. There\'s a gap in my parish books, four winters. I\'d put "a damp period".\n\nAnd somebody made them go away.',
    cheers: 'And nobody thought to mention it!',
    goals: [find('stone_6', 'The last thing she said'), find('riddle_1', 'The mouth, answered'), find('stone_2', 'The stone in the north-east'), find('stone_5', 'The stone by Wethercross')], pay: { gear: ['shoulders', 'trinket', 'neck'] },
  },
};
