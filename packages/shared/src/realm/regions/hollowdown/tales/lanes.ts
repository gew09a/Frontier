import { find, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/**
 * What lies between the places, and who would want to know. Each of these goes round a piece of the county that nobody has been
 * sent to, by the finds that are there anyway (finds/lore/hollowdown.ts). Levels 9 to 12.
 */
export const LANES: Readonly<Record<string, TaleDraft>> = {
  other_side: {
    level: 9, name: 'What\'s It Like, Your Side?', giver: 'wat', after: ['arrivals'], minLevel: 8, weight: 1.4,
    text: 'There\'s a note from Bram, under the seat. "What\'s it like, your side? Mine\'s all hedge. I\'ve driven this road for nineteen years, and I\'ve never seen past the stone."\n\nWell, I\'ve never looked. You don\'t. You look at the horses. I sat down to write him something, and I\'d got "It\'s bigger", and there I stuck.\n\nYou\'re going about anyway. There\'s a seat on the hill, with a view. There\'s good water, north of here. There\'s a wagon somebody\'s left. And there\'s something very big out by the chalk that\'s been dead for a while. Tell me what it\'s like, and I\'ll put it in my own words.',
    wait: 'Nothing with long words in it. He spells "horse" with two Rs.',
    done: 'A cup on a chain, mended with a hair ribbon. He\'ll like that. And two hundred fleeces, "freely given". He won\'t like that. I\'ll put it in, though.\n\n"Dear Bram. It is bigger. You can see five smokes." That\'s good, that is. That\'s got a ring to it.\n\nI\'ve signed it. I never have before. I put "Come over and see", and I crossed it out. And then I thought, well, the horses could do with a day off. So I\'ve put it in again.',
    goals: [find('view_1', 'The seat with the view'), find('spring_1', 'The good water'), find('wagon_1', 'The wagon somebody left'), find('bones_1', 'Something very big')], pay: { gear: ['feet', 'back', 'waist'] },
  },
  round: {
    level: 11, name: 'Once a Month, on Foot', giver: 'penn', after: ['tollgate'], minLevel: 9, weight: 1.5,
    text: 'There\'s a round. It\'s in my terms. "The Constable shall walk it once a month." It takes in the seat on the rise, where you look out for fires. Then the alarm bell, over on the east side, and home along the top, by the big nest.\n\nI\'ve not done it since they came. If I\'m out for the day there\'s nobody at the gate, and if I\'m at the gate there\'s nobody on the hill.\n\nSee if the bell\'s still got its sock on. If there\'s a drover about, ask him, they see things. And if anybody\'s been sat up in that seat, I\'d like to know for how long.',
    wait: 'Aldwin\'s the one who rings it. He\'s seventy-three. You\'d think he\'d have got tired of it.',
    done: 'A hundred and four scratches. So that\'s a hundred and four days that somebody\'s sat up there and looked at my gate.\n\nAnd the last one\'s longer? Like that?\n\nThen he didn\'t run out of rock. He saw what he\'d been waiting for, and he got up and went to tell them. That\'ll have been the day before the count.\n\nI never knew. I was at the gate. Somebody ought to walk it. I\'ll ask Aldwin. It\'ll keep him off the bell.',
    goals: [find('perch_1', 'The lookout\'s seat'), find('bell_1', 'The bell, and its sock'), find('eyrie_2', 'The big nest'), find('drover_1', 'A drover, asked')], pay: { gear: ['head', 'legs', 'wrists'] },
  },
  floats: {
    level: 11, name: 'The Second Book', giver: 'lannock', after: ['face_up'], minLevel: 9, weight: 1.2,
    text: 'Everything that floats is mine to write down, and I\'ve got the second book. It came on Monday. It\'s twice as thick as the first. I didn\'t care for that.\n\nI\'m to begin it with what\'s outstanding. There\'s a boat up the bank that nobody\'s claimed. There\'s a broken lighter, a good way north. And there\'s a raft on a rope, out in the water, that\'s been tied up there since the spring by somebody who knew his knots.\n\nI want a name against each of them. I don\'t like "unknown". I\'ve got a whole column of it.',
    wait: 'You\'ll get wet for the raft. I\'ve put you down as "floating, temporarily".',
    done: 'It\'s a cupboard? He\'s rowed out there, whoever he is, and he\'s put his savings where they\'d have to swim for it. That\'s the cleverest thing I\'ve seen on this river.\n\nWhat do I write? If I put it down, it goes to the Host with the rest of the page. They read these. I\'ve never said that to anybody.\n\n"One log." There. Tied up. Of no value.\n\nI believe that\'s the first lie in either book. It looks very well there.',
    goals: [find('wreck_1', 'The boat nobody has claimed'), find('raft_1', 'The raft on a rope'), find('wreck_2', 'The broken lighter')], pay: { gear: ['hands', 'offhand', 'neck'] },
  },
  coughs: {
    level: 11, name: 'Ask the Corn Lady', giver: 'philippa', after: ['chandler'], minLevel: 9, weight: 1.4,
    text: 'They bring me their coughs. I did the candles, you understand. Sister Agnes did the coughs. But I have her book, and it is quite clear, as far as it goes.\n\n"Tansy, from the slope above the old bed, on the far side. Cure-all, from the south, under the willows, where it is wet. Boil till it is brown." And then she has written, "Ask the Corn Lady."\n\nI do not know if that is an ingredient. There is one, she is up the road toward the gallows. She is made of straw. It seems a little late to start asking which part Agnes was joking in.\n\nWould you do all of it?',
    wait: 'If the Corn Lady says how long it wants boiling, I should be very glad to know.',
    done: 'You combed her hair. And did she? No. No, of course.\n\nWell, I have put it all in, and I stood over it, and I said, out loud, in an empty kitchen, "Excuse me, is it brown yet?" And do you know, it was.\n\nThey have stopped coughing. The whole of Water Lane. I have no idea which part of it did that. So I have written underneath, for whoever comes after me, "Do all of it."',
    goals: [find('herb_2', 'Tansy, off the far slope'), find('herb_3', 'Cure-all, from the south'), find('idol_1', 'The Corn Lady, asked')], pay: { gear: ['chest', 'neck', 'ring'], goods: { potion: 3 } },
  },
  bottles: {
    level: 11, name: 'Dear Hester', giver: 'anstey', ender: 'sorrel', after: ['withies'], minLevel: 9, weight: 1.7,
    text: 'I\'d seven bottles in the eel trap once, all in one morning. I was nineteen. There were letters in. "Dear Hester", and "Dear Hester", the whole lot. He was on this side of the water, and she was on that.\n\nI\'m not Hester. I put them back. I thought that the river ought to have another go.\n\nI\'ve had thirty years to think about that. And now they\'ve begun to turn up. One\'s been seen right out by the tor. It gives things back when it\'s done with them.\n\nWould you fetch me some? I ought to have taken them to her. I was shy. It says in one of them where she went.',
    wait: 'They\'re not private. Well, they are. But he did put them in a river.',
    done: 'Who\'s asking?\n\nNobody\'s called me that in thirty years. He called me Sorrel, my husband, after the horse. He had a very dry cellar. That was quite true.\n\nI never got one of these. I stood by that willow every evening till October, with a red petticoat on a stick. I thought that he\'d lost interest.\n\nGive me a minute. Mind the bar.\n\nI\'ve still got it, you know, the petticoat. I\'m going to take it down to the water, on Sunday. I don\'t care who sees.',
    goals: [[find('page_5', 'A letter, near the Fold'), find('page_4', 'A letter, out by the tor'), find('page_1', 'A letter, down in the south'), find('page_8', 'A letter that is not from him')], [see('Take them to Hester, in Oxcombe')]], pay: { gear: ['ring', 'neck', 'trinket'] },
  },
  bounds: {
    level: 11, name: 'Ours', giver: 'coram', after: ['downriver'], minLevel: 9, weight: 1.5,
    text: 'Once a year we walk round the parish. Everybody, with a stick. You go from one mark to the next, and you hit it, and you say, "Ours."\n\nWe\'ve not done it for two winters. Nobody cares to go past the last house. And if you don\'t say it, it stops being true. There\'s been a man here with a white hand on his coat asking where our line runs, and I didn\'t like how he asked.\n\nIt goes by the bowman\'s grave. Then there\'s the dew pond, and the big nest, and round by the crab trees. Would you do it? I\'ll lend you the stick.',
    wait: 'Hit it properly. And say it aloud. It doesn\'t count if you only think it.',
    done: 'The pond\'s dry? My grandmother dropped her wedding ring in that pond. On purpose, I believe.\n\nAnd you said it, every time? It always made me feel a fool, and then about halfway round it stopped doing that.\n\nI heard you, did you know? I was in the yard. And somebody a long way off, up by the crab trees, shouted, "Ours." And old Mrs Hobley looked up from her bucket, and she said it as well.',
    goals: [find('grave_1', 'The bowman\'s grave'), find('hollow_1', 'The dew pond'), find('eyrie_1', 'The big nest'), find('fruit_2', 'The crab trees')], pay: { gear: ['shoulders', 'legs', 'offhand'] },
  },
  hats: {
    level: 12, name: 'Left Over Right', giver: 'tully', after: ['wrong_way'], minLevel: 10, weight: 1.6,
    text: 'Dead men are my trade, so I get told about them. There\'s three clerks been found by the road, the Host\'s, one after another. And every one had his hat laid over his face.\n\nThat\'s manners. That\'s what I\'d have done. You don\'t pick that up in a fight, somebody\'s got to have shown you. And I only ever showed one person. I\'d a lad to hold the ladder.\n\nI don\'t ask you to catch anybody. Go and have a look at them for me, and see how the hands are folded. Everybody does it right over left. It wants to be left over right.',
    wait: 'There\'s one up north of the town, and two down in the south-east. Put the hat back after, how it was.',
    done: 'Left over right. Yes.\n\nNick. He held that ladder for six years, and he always looked at his boots. And the week that they first brought me somebody who\'d only been short of a sheep, he put it down. He said, "I don\'t think I\'m cut out for this, Mr Tully." I thought, no. You\'re too soft.\n\nThere\'s always some money gone, out of those satchels. And there\'s widows in Oxcombe who find some on the step.\n\nI\'ve not seen anybody. Nor have you.',
    goals: [find('courier_2', 'The one north of the town'), find('courier_1', 'The one below the old bed'), find('courier_3', 'The one furthest out')], pay: { gear: ['chest', 'hands', 'back'] },
  },
  cleared: {
    level: 12, name: 'The Last Column', giver: 'clemency', after: ['vats'], minLevel: 10, weight: 1.5,
    text: 'There\'s a word we use. "Cleared." It goes in the last column. I must have written it three hundred times. I do a very neat C.\n\nI never asked what it looks like. One doesn\'t, it isn\'t on the form. I\'ve got two of them here, both in my hand, both farms. Would you go and see? And then come and tell me. Not what was taken. I know what was taken.\n\nAnd there\'s a man living rough, out beyond the far one, who used to sit at my desk. Eben Notch. He taught me to carry. Ask him if he\'s well.',
    wait: 'You needn\'t make it sound any better. I\'d know.',
    done: 'They\'d labelled the jars. For next winter.\n\nAnd the other one shut the door, and left the key in it? "Shut it after you." Yes. I see.\n\nHe\'s counting backwards. He would. He always said that you prove a sum from the bottom up. How far has he got? Six thousand?\n\nThere\'s three hundred in there that are mine. I think I\'d better go up on Sundays and do them with him. I\'ll bring my own pencil.',
    goals: [find('cellar_2', 'The farm with its door on'), find('cellar_1', 'The farm out by the tor'), find('hermit_1', 'Eben Notch, asked if he is well')], pay: { gear: ['wrists', 'head', 'trinket'] },
  },
  still_whistles: {
    level: 12, name: 'As If You Were Late', giver: 'rosamund', after: ['grey_nan'], minLevel: 10, weight: 1.6,
    text: 'I had four dogs. I buried three.\n\nFan I never found. I still whistle, last thing at night. And on Tuesday the wind was from the east, and I whistled, and something barked. Once. That\'s how she does it. As if you\'d interrupted her.\n\nThere\'s a shepherd they\'ve got in a cage, down toward the river. He was out on the east side all spring, he\'ll know. And there are wolf wires over there, past Oxcombe. I\'ve heard of dogs in them. And there\'s a den. If it was wolves, I\'d want to know that as well.',
    wait: 'One ear up, one ear down. She\'ll look at you as if you were late.',
    done: 'She came up the hill at a quarter past nine, by herself. I\'d got my back turned.\n\nShe went all round the fold, the whole way, and had a look at every one of them, and she moved two that weren\'t where she\'d left them. And then she sat down on my foot.\n\nThree years! I said, "Where have you been?" And she looked at me. You know.',
    goals: [find('captive_1', 'The shepherd in the cage'), find('snare_2', 'The wolf wires, past Oxcombe'), find('den_3', 'The den, looked into')], pay: { gear: ['back', 'feet', 'ring'] },
  },
  in_pieces: {
    level: 12, name: 'The One Who Said Something', giver: 'frye', after: ['tenth'], minLevel: 10, weight: 1.7,
    text: 'I have it in the book, in ink. "There are nine." I was very happy about that for almost a week.\n\nAnd now a carter tells me there\'s a stone in a field by Wethercross that talks about her sisters. I said, how many? He hadn\'t liked to ask.\n\nI\'ve had reports of four. Somebody has broken her up with hammers and put her about the county, as if they\'d wanted her out of hearing of the others. One is only a mouth. I\'m told that it asks a question.\n\nWould you read them, and remember how it goes? I\'d come. But I\'ve said good evening to one of that family already.',
    wait: 'If the mouth asks you something, do answer. I believe that it\'s been waiting for some time.',
    done: '"The hammers had a white hand on the handle." You\'re sure? It says that, in the stone?\n\nThen this isn\'t the first time. I\'ve two hundred years of parish books here, and I\'ve been through them for wool, and weddings, and whose pig. And there\'s a gap. Four winters, and nobody\'s written down a thing. I\'d put "a damp period".\n\nThey\'ve been here before. And they went away again! Somebody must have made them. And nobody thought to mention it.\n\nI shall need more ink.',
    goals: [find('stone_6', 'The last thing she said'), find('riddle_1', 'The mouth, answered'), find('stone_2', 'The stone in the north-east'), find('stone_5', 'The stone by Wethercross')], pay: { gear: ['shoulders', 'trinket', 'neck'] },
  },
};
