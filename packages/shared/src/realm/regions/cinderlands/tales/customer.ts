import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/**
 * What the Host does in the Cinderlands, and to whom. This is where it lives, and it has always been a good customer: it buys
 * ladders, swords, glass and hands, and pays on the nail. One after another they find out what for. Levels 41 to 46 (the Kiln itself is 50), and it
 * ends at the Kiln, with the man who has kept up the only road to it.
 */
export const CUSTOMER: Readonly<Record<string, TaleDraft>> = {
  just_watch: {
    level: 41, name: 'We\'ll Just Watch, Then', giver: 'wilf', after: ['ricks'], minLevel: 39, weight: 1.2,
    text: 'There\'s soldiers in a camp over to the west, and they keep a fire watch. It\'s very reasonable. Eight squash a week, and if your barn goes up they\'ll come and put it out.\n\nI said no, thank you, I\'ve got a bucket. And the man said, "That\'s all right. We\'ll just watch, then."\n\nAnd they did! I had a rick go up on Tuesday, all by itself, in the wet. And there they were along the fence, six of them, with their arms folded. One of them said, "That wants water, that does."\n\nI\'ve a squash in there who\'s been told that she\'s going to win a prize. I can\'t have her listening to that sort of thing.',
    wait: 'Stand upwind. And if anything\'s on fire when you get there, just watch.',
    done: 'They\'ve gone? Well, I\'ll tell you what I did. I went up there with a chair. There was a tent still going, and I sat down in front of it, and I folded my arms.\n\nIt\'s no good. I stuck it for about a minute. Then I went and put it out.\n\nI\'ve told her that she can come out from under the sack. She\'s put on two pounds. That\'ll be the relief.',
    goals: [hold('firewatch_camp', 'The Firewatch Camp cleared')], pay: { gear: ['back', 'waist', 'feet'] },
  },
  would_not_say: {
    level: 42, name: 'Would Not Say', giver: 'ottoline', after: ['faces'], minLevel: 39, weight: 1.2,
    text: 'Careful, that\'s a nose! I was taking my angels down to the town, eleven of them, in straw. You know who they are. I do wish that I didn\'t.\n\nThere\'s a gate on the road, just north. And a fellow with a lamp lifts the cloth, and he looks, and he takes his hat off. And then he gets his book out! "Eleven persons, white, travelling without papers."\n\nI said that they\'re plaster. He said it was tuppence a head, and that they were to answer for themselves. He asked them their names. One after another!\n\nAnd he waited, each time. I\'ve never been so cold in my life.',
    wait: 'They\'ve kept them. They\'re standing in the shed, in a row. Somebody\'s hung numbers on them.',
    done: 'All eleven. That one\'s lost a thumb. That\'s all right, I can do a thumb.\n\nI\'ve got his book here. Eleven lines, and under "name" it says, "Would not say". All the way down. I sat there with my pencil. And then I thought, Ruta would know. Ruta knew the lot of them.\n\nSo we\'ve filled it in. It took us until supper. It\'s the only list there is, did you know that? Nobody\'d ever made a list.',
    goals: [hold('slag_gate', 'The Slag Gate opened')], pay: { gear: ['head', 'wrists', 'neck'] },
  },
  hoo: {
    level: 42, name: 'Hoo', giver: 'corm', after: ['short_rope'], minLevel: 39, weight: 1.2,
    text: 'Rope\'s short. Thirty-one fathom. It was twenty-eight on Monday.\n\nListened. There\'s a noise. Not water. It goes "hoo".\n\nWent and looked. There\'s a light on the hill, east. Soldiers\'. Never goes out. No wood. No oil. There\'s a pipe, and it goes down. Same place my rope goes.\n\nIt\'s her breath that they\'re burning. I think it\'s what the water sits on. I don\'t know. I only know the rope.\n\nPut it out.',
    wait: 'Shh. Hear that? "Hoo."',
    done: 'Dropped a stone.\n\nIt\'s still a long way. But it\'s stopped saying "hoo".\n\nTwenty-nine, this morning. Twenty-nine!\n\nHad to sit down. Told Hamo about it. He said, "What\'s got into you? You\'re chattering."',
    goals: [hold('pilot_light', 'The Pilot Light put out')], pay: { gear: ['hands', 'offhand', 'ring'] },
  },
  very_red: {
    level: 43, name: 'Very, Very Red', giver: 'sabra', after: ['trunks'], minLevel: 40, weight: 1.2,
    text: 'I\'ve a boat out there that won\'t come in! I\'ve another one behind it! They\'re going round and round like ducks!\n\nIt\'s that beacon. Soldiers have put it on the south point, and it\'s, well, it\'s red. It\'s very, very red. You know how we are about that. A captain comes round the headland, and there it is, as high as a church, and he thinks the whole quay\'s gone up. And he\'s off to sea again before you can wave!\n\nThey do it on purpose. Nothing gets in, so nobody gets out. I\'ve sixty on the list. I\'ve a man who\'s been saying goodbye to his wife since Monday. They\'ve run out of things.',
    wait: 'South, on the point. Sand, not water! Water only makes it cross.',
    done: 'They\'re in! Both of them! There\'s a third behind, I don\'t even know whose that is!\n\nAnd I stood on the steps with my list, and that man went up the plank with his bag. He got to the top, and he looked at her, and he came down again. He said that he\'d got used to it.\n\nSo I\'ve one berth free. Where to? No? Well. I ask everybody.',
    goals: [hold('quay_beacon', 'The Quay Beacon put out')], pay: { gear: ['chest', 'back', 'trinket'] },
  },
  other_sort: {
    level: 44, name: 'Never the Other Sort', giver: 'edda', after: ['supper'], minLevel: 41, weight: 1.4,
    text: 'One up, two up. It\'s no good, I\'ve lost count. I\'ve never sold so much in my life! There\'s a pit, northeast of here, where they dig the clay for the Kiln. They sent a man with a cart, and he wanted sixty fathom of rope. And the month after, sixty. And sixty. Paid on the nail! I\'ve bought a hat.\n\nAnd last night I was sat here winding, and it came to me. I\'ve got two sorts. There\'s rope for coming down and there\'s rope for going up. I always ask people which.\n\nThey\'ve never once bought the other sort.',
    wait: 'Take this with you. It\'s the dear one. No, I don\'t want anything for it.',
    done: 'There\'s two hundred of them on the grass there, eating our bread. They came up it, one behind the other. I stood at the top and I did the count. One up, two up. I got right to the end! You don\'t, as a rule.\n\nI\'ve put the hat on a pole, for the crows.\n\nI still ask. I don\'t ask which sort any more, though. I ask what it\'s for.',
    goals: [hold('clay_pits', 'The Clay Pits shut')], pay: { gear: ['legs', 'shoulders', 'wrists'] },
  },
  six_days: {
    level: 44, name: 'Six Days a Sweep', giver: 'nat', after: ['forty_ladders'], minLevel: 41, weight: 1.2,
    text: 'I\'ve been a sweep for six days. Don\'t tell Gwenda.\n\nThere\'s a yard west of here where they sift ash for the Kiln, and they wanted people with a broom. I said, "I\'ve got a broom!" And they let me sweep! All day! I lay there at night with my arms hurting, and I thought, that\'s it, that\'s what it\'s like.\n\nIt\'s old ash, it\'s from the buried places. It goes through a sieve, and they keep the fine. What stays in the sieve goes on a heap. I said that I\'d sweep that up as well.\n\nIt\'s buttons. It\'s buttons and buckles, and half a mouth organ.\n\nI left my broom there. I don\'t want it.',
    wait: 'You can leave the broom. Well. If it\'s only lying there.',
    done: 'She knew! She\'d known since the Monday. She said that I came home with my sleeves rolled up.\n\nI said, "Does it count?" She had a good long think about it. She said, "No. A sweep takes it off people. You\'d got it the wrong way round."\n\nAnd then she went over there with me, with all of them, and we did the heap. Every button\'s been washed. They\'re on trays, for anybody who\'d like to look. She didn\'t say if that counted. She\'d brought my broom, though.',
    goals: [hold('ash_sifters', 'The Ash Sifters stopped')], pay: { gear: ['hands', 'feet', 'chest'] },
  },
  horse_one: {
    level: 44, name: 'Horse, One', giver: 'bartle', minLevel: 41, weight: 1.2,
    text: 'They\'ve taken my horse. It\'s a requisition, I\'ve got a paper. "Horse, one." I\'ve only got one. She\'s what makes it a stables.\n\nShe\'s in that camp to the east, on the Warm Ground. They\'ve picked it because you can sleep there without a blanket. Nobody\'s asked himself why it\'s warm.\n\nI told them about the ladders. I said that she\'s frightened of ladders. And drums, and hats. And of anybody called Godfrey, I don\'t know why. The sergeant said that the Host had no use for a frightened horse.\n\nI said, "Then you can give her back!" And he said that I\'d misunderstood him.',
    wait: 'East. She\'ll be the one who\'s standing furthest off from everything. Say, "It\'s only me."',
    done: 'There she is. There\'s my girl. It\'s only me.\n\nShe\'s brought another one! Look at it, it won\'t come in. It\'s a great big thing, it\'s been in the war. It\'s frightened of her.\n\nSo that\'s two. That\'s a proper stables, that is. I\'ve put it on the sign, "Horses". I had to go up a ladder for the S. I did it at night, so that she\'d never know.',
    goals: [hold('warm_ground', 'Warm Ground cleared')], pay: { gear: ['legs', 'waist', 'neck'] },
  },
  for_the_white: {
    level: 45, name: 'It\'s for the White', giver: 'juniper', ender: 'verity', after: ['cards'], minLevel: 42, weight: 1.4,
    text: 'Hold this to the light for me, dear. They gave it me at that yard, up northeast. I\'d brought them a window, and they were ever so polite.\n\nIsn\'t it white? I\'ve carried glass since I was twelve and I never saw a white like it. It\'s as thin as a petal. They make the cups for the officers. And it goes in the paint, for the coats. For all those hands.\n\nI said, "However do you get it so white?" And the lad said, "It\'s bone, missus." I said, "Cow?" And he looked at his boots.\n\nI\'ve drunk out of that, dear. You\'d better go and shut it. And then tell Verity Glim. She\'ll know what one does.',
    wait: 'There\'s a wall there of little sacks, tied up with ribbon. I\'d taken it for flour.',
    done: 'How many? No. Don\'t tell me in sacks.\n\nI ask everybody. I sit down with them, and I say, what would you like to be? They say a jug. They say a doorknob. It takes some people a year. Nobody asked these. Somebody looked at them, and said, "White."\n\nBring them in here to me. I can\'t ask them now. But I can put them on the table by the window, and leave them be until I\'ve thought of something. I\'ve told the town that it may be a while.',
    goals: [[hold('bone_ash_yard', 'The Bone Ash Yard shut')], [see('Tell Verity Glim')]], pay: { gear: ['ring', 'trinket', 'head'] },
  },
  no_coal: {
    level: 44, name: 'Where\'s Your Coal?', giver: 'kester', after: ['back_door'], minLevel: 41, weight: 1.7, hard: true,
    text: 'I\'m not much of a one for talking. It\'s about the back door.\n\nI leave it open. You know what for. There\'s been nobody in for a week. I put the dish down. Nobody.\n\nThere\'s a fort up to the west, Crucible. It\'s got nine big pots, and no coal heap. I make things hot for a living, I notice that. So I went and had a look underneath.\n\nThey\'ve got salamanders in there. One to a pot, with a lid on. You don\'t have to stoke them, you see. They just go on. It\'s only that they\'d like to come out.\n\nI\'ve sold that fort four hundred swords. You\'d better pick one up.',
    wait: 'Lift the lids slowly. And stand to one side. They\'ll be in a hurry.',
    done: 'Nine, and two little ones. I heard them on the step. I kept my back turned, they don\'t like to be watched coming in.\n\nThere\'s one that\'s got its nose in the corner behind the forge. I\'ve told it that there isn\'t a lid. I\'ve taken the lids off everything. The stew\'s got flies in.\n\nI\'ve had an order from the Kiln, for spears. I sent it back. I put, "No coal."',
    goals: [hold('fort_crucible', 'Fort Crucible taken')], pay: { gear: ['weapon', 'hands', 'chest'], rarity: 'rare' },
  },
  room_four: {
    level: 46, name: 'People Leave in the Night', giver: 'maro', after: ['trunks'], minLevel: 43, weight: 1.7, hard: true,
    text: 'It\'s cheap because people leave in the night. I always say that, it gets a laugh. They pay up, they\'ve a berth for the morning, and they\'re gone by four. I thought, they\'re excited.\n\nOnly nobody\'s ever written. You\'d think there\'d be one card.\n\nSo I stopped up. And at three there\'s a cart, with rags round the wheels, and two men with a list. It\'s Sabra\'s list! They\'d bought a copy! "Room four, carpenter." They take them up to Fort Tongs.\n\nTwo years I\'ve changed those sheets, and thought, well, good luck to you, wherever you\'ve got to.\n\nIt\'s four hundred yards. It\'s just up there. You can see it from the window.',
    wait: 'Room four was a carpenter. Room six had a parrot.',
    done: 'They came down the hill this morning, and they stood about outside, and nobody cared to be the first one in. I said, "Your bed\'s made." What else can you say? They\'d paid for it.\n\nRoom four\'s still here. He\'s doing the doors. He\'s putting a bolt on every one of them, on the inside, and he won\'t take a penny.\n\nI\'ve had to put the price up. Nobody leaves in the night.',
    goals: [hold('fort_tongs', 'Fort Tongs taken')], pay: { gear: ['weapon', 'offhand', 'back'], rarity: 'rare' },
  },
  forty_six_flues: {
    level: 46, name: 'It Goes Whump', giver: 'gwenda', after: ['good_ash', 'his_warmth', 'six_days'], minLevel: 43, weight: 1.8, hard: true,
    text: 'We\'ve had a letter! "To the Captain of Sweeps. Soot Fort, forty-six flues, to be done by the new moon." Eleven years I\'ve been waiting for somebody to write me that.\n\nDo you know what a flue\'s like when nobody\'s touched it since it was built? I went and had a look, southeast, off the ridge. They\'ve had one go already. It goes whump. It takes the roof off, and then it snows black for a week.\n\nI\'ve forty sweeps, and we\'re going to do those flues. Properly! But I\'m not doing it for them, and I\'m not doing it with them in there.\n\nYou see to the inside. We\'ll be on the roof.',
    wait: 'Don\'t let anybody light anything. And if I shout "Mind your edge", lie down.',
    done: 'Forty-six! Did you see Nat go up the big one? He was singing! You\'re not to sing in a flue, it brings it down. I hadn\'t the heart.\n\nAnd we stood up there, after, all in a row. Three up, one on the rope, and one to watch the sky. My arms are killing me. Look at my face! I\'ve not had a face like that since I was thirty.\n\nI\'ve written them out a bill. I know. I just wanted to write one.',
    goals: [hold('soot_fort', 'Soot Fort taken')], pay: { gear: ['shoulders', 'legs', 'head'], rarity: 'rare' },
  },
  the_sea: {
    level: 46, name: 'One Customer, North, Regular', giver: 'sund', after: ['eleven_years', 'no_coal'], minLevel: 43, weight: 2.4, hard: true, group: 3,
    text: 'Three hundred and ninety-one steps, in this town. I\'ve had them counted, for visitors. Do you know what paid for them?\n\nI do. I\'ve known since the second storey. "One customer, north, regular." We make the pipes, and the valves, and the great leather lungs. They\'ve built a thing up to the northeast that breathes. It blows on the Kiln, day and night. There\'s a forewoman there who does two shifts, and both of them are the night one.\n\nI hear it when I go up to bed. In, and out. I tell people that it\'s the sea.\n\nI should like to be asked about it one day at supper, and have something to say. Take friends. It\'s got us all inside it.',
    wait: 'You can hear it from the square. When it holds its breath, get behind something.',
    done: 'I couldn\'t sleep, it was so quiet. I went down into the square in my nightshirt, and there they all were. Half the town, sitting on the steps.\n\nSomebody said, "What was that noise, then, all this time?" And nobody said the sea.\n\nIt\'ll cost us. There\'ll be no fourth storey. Gideon Stair says good, it\'s only further to fall.\n\nI\'ve written it up in the book. "One customer, north. Closed."',
    goals: [hold('bellows', 'The Bellows stopped')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 47 },
  },
  the_pen: {
    level: 46, name: 'Who Ask for Nothing', giver: 'penhallow', after: ['brandle'], minLevel: 43, weight: 2.4, hard: true, group: 3,
    text: 'I\'ve had a gentleman at the hatch. Not about wages. He\'d a form. Oh dear, it\'s here somewhere.\n\n"How many, who do not eat. How many, who do not sleep. How many, who ask for nothing."\n\nI\'m rather good at forms. I had the pen in my hand. And I thought, four hundred and six. They\'d never want a tent. They\'d go wherever they were sent, and say thank you. And the Host has that place to the east, the Quench, where they put people in the water while they\'re hot, to see which ones hold.\n\nI told him that the pen was broken. It isn\'t. It\'s on a string. He\'s coming back on Thursday.',
    wait: 'I\'ve locked the hatch. I\'ve put the cabinet against it. I\'m going to sit on the cabinet.',
    done: 'He came back. I saw him on the road, quite wet. He went straight by.\n\nI told them about it, through the bricks. I said that somebody had been asking for them. And Evan Amory said, "Was it for something nice?"\n\nI said no. I said I\'d told him that they were busy. I do hope that was right. I\'ve never turned anybody away before! I had to sit down. I should very much like to do it again.',
    goals: [hold('quench', 'The Quench taken')], pay: { gear: ['weapon', 'shoulders', 'trinket'], rarity: 'epic', ilvl: 47 },
  },
  one_road_in: {
    level: 46, name: 'One Road In', giver: 'crumb', after: ['the_sea', 'the_pen', 'for_the_white'], minLevel: 46, weight: 3, hard: true, group: 5,
    text: 'There\'s one road in. It\'s a good road.\n\nThat\'s mine. I\'ve mended it for thirty years. Nobody asked me to, it was a road and it was broken. You could take a full cup over that stretch. And everything they ever sent out went over it. Every cart, every boot, to the Downs, to Skerrow, everywhere. Smooth as you like. Not a rattle.\n\nI stopped on Monday. I dug a hole in it. I sat and looked at it, and a cart went round.\n\nIt\'s not going to be enough, is it, a hole? There\'s somebody in there with a thumb like a shovel. Get all the people you can. I\'ve put planks over. You\'ll want it smooth.',
    wait: 'East. Keep to the middle, the edge is only gravel. If there\'s a loose one, shout. I\'ll see to it after.',
    done: 'It\'s out. I\'ve had that glow on the back of my neck for thirty years. I put my hand up, and it was only my neck.\n\nThey\'ll be coming out of there for weeks. From all over. There\'s some won\'t know where they are.\n\nSo I\'ve filled the hole in. And I\'ve put a stone up at the first bend. I\'m no good at words, I asked Ottoline. It hasn\'t got any names on. It says "Home", and then there\'s arrows, all the different ways.',
    goals: [hold('kiln', 'The fire in the Kiln put out')], pay: { gear: ['weapon', 'chest', 'back'], rarity: 'epic', ilvl: 48 },
  },
};
