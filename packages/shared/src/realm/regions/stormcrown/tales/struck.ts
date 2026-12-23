import { collect, defend, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Highanvil and the ridge. People who stand where it hits so that it does not hit somebody else. Levels 42 to 45. */
export const STRUCK: Readonly<Record<string, TaleDraft>> = {
  touch_ground: {
    level: 42, name: 'Ground First', giver: 'dorit', minLevel: 40, weight: 0.9,
    text: 'Ground first. Whole palm. Right, now you can shake.\n\nDorit. Nine. You\'re none, I can tell by the eyebrows.\n\nIt works like this. It wants to come down, and it comes down on whoever it knows. It knows all of us. So we moved up here, away from our kids, and put a mile of iron outside the gate for it to play with. Only the frost lifts the spikes, and then it gets bored and comes in to see what\'s for dinner.\n\nFive loose ones, up at the Iron Gate. Knock them in. If your teeth start to sing, let go of the hammer.',
    wait: 'Were they singing? High or low? Low\'s fine. Low\'s only interested.',
    done: 'Five, and both boots still on. That\'s better than my first day.\n\nThere\'s a cup with your name on it. We scratched it when you came through the gate. It\'s no compliment, we do it for everybody. It\'s just that when it does hit you, nobody\'s hands are steady enough to scratch one.\n\nTake it down to Marten, at the Rod Camp, a long way south, by Thunder Steps. He\'s one short. He\'s always one short.',
    goals: [use('ground_spike', 5, 'Earth spikes knocked in', 'iron_gate')], pay: { gear: ['feet', 'hands'] },
  },
  crows: {
    level: 42, name: 'What the Crows Are For', giver: 'joss', after: ['touch_ground'], minLevel: 41, weight: 0.9,
    text: 'Mind the horse. He\'s all right, he\'s only had it six. He likes to be told things before they happen.\n\nSee the crows on the wires? They sit there for the tingle. Fine. Everybody\'s got to have something. But they\'ve started pulling the wires off to take home. There\'s nests out there that light up at night.\n\nEight of them, round the Iron Gate. And tell the horse before you go. Just say, "I\'m off to see to the crows." He\'ll stand easier.',
    wait: 'You didn\'t tell him. He\'s been looking at the gate the whole time.',
    done: 'Eight. I\'d one of those nests down once. It was warm. There was a chick in it with its feathers straight out, all round, like a dandelion, and it looked so happy.\n\nI put it back up. Don\'t tell Dorit. It\'s the grown ones that ought to know better.',
    goals: [kill('storm_crow', 8, 'Storm crows brought down', 'iron_gate')], pay: { gear: ['back', 'waist'] },
  },
  four_hours: {
    level: 42, name: 'Four Hours', giver: 'marten', after: ['touch_ground'], minLevel: 41, weight: 1.3,
    text: 'Marten. Twelve. You\'ll be the one with the new cup.\n\nI\'m one short on the line. Ferris has gone deaf in the good one. It\'s four hours. You hold up the End Rod, and it comes. When it\'s come it sends a few of its friends to see who that was, and you see to them. Then you hold up the rod.\n\nYou\'ll ask me what it\'s for. Everybody asks around the second hour. Look between your boots. Straight down, there\'s a gap in the cloud sometimes, and there\'s a village in it. I don\'t know what it\'s called.',
    wait: 'Feet apart. Don\'t lock the knees. If you need to sneeze, sneeze early.',
    done: 'There. Four hours. Sit. Soup. Don\'t try to hold the spoon, put your face in it, we all do.\n\nDid you see it? With the washing out? That second one, the big one, that was going there. That was going right down their chimney. And somebody down there\'s just looked up and said, "It\'s missed us again."\n\nThat\'s all it\'s for. It\'s a good job, isn\'t it. Nobody ever wants it.',
    goals: [defend('great_rod', [['stray_squall', 'spark'], ['spark', 'spark', 'spark'], ['stray_squall', 'snow_yearling'], ['stray_squall', 'spark', 'spark']], 42, 'Four hours stood', 'rod_ridge')], pay: { gear: ['shoulders', 'chest', 'legs'] },
  },
  his_doing: {
    level: 42, name: 'His Doing', giver: 'marten', ender: 'winifred', after: ['four_hours'], minLevel: 41, weight: 0.6,
    text: 'You want to know who sends it? Same one who sends everything. Old man, on the top. Walked out on his own wedding, they say, and hasn\'t had a kind word for a soul since. Seventy years of throwing things.\n\nI don\'t hold with grudges. I\'ve had twelve off him and I\'d still give him soup.\n\nThere\'s a village down the hill where they\'ve all gone to tell him so. Thunder Steps. Mostly cake and greenhouses. Take them this pot, will you, and ask if they\'d like to come and hold a rod while they wait. I ask every year.',
    wait: 'Handle\'s hot. It\'s always hot. We don\'t know why either.',
    done: 'From the ridge? How kind. Put it with the others.\n\nWe did discuss the rods. It is minuted. It was felt that if one of us were holding a rod when the door opened, he would not be in his place, and then everybody behind him would have to consider how they felt about it.\n\nBut it is excellent soup. Would you kindly say that we said so? In those words. We should not like it thought that we had complained.',
    goals: [see('The soup handed over')],
  },
  told_them: {
    level: 43, name: 'Somebody You Know', giver: 'amity', ender: 'dorit', after: ['headmaster'], minLevel: 42, weight: 0.5,
    text: 'Would you do something for me that I ought to do myself?\n\nThey were shy, you see, when they came to me. They\'d come down anywhere. In ponds. So I gave them a rule, in the very first lesson, and I made them say it every morning for nineteen years. "If you don\'t know where to go, go to somebody you know."\n\nI thought it was kind. I did think that it was kind.\n\nEveryone in this town has moved away from their children because of that sentence. They\'ve been very good to me, they bring me coal. Will you tell Dorit? I\'ll be here. I\'ll have my coat on, in case.',
    wait: 'She\'s by the hall. It\'s all right, take your time. I\'ve my coat on.',
    done: 'Say it again. "Go to somebody you know."\n\nSo it\'s not after us. All those times. It\'s only, it doesn\'t know anybody else.\n\nNine! And I hit it with a shovel once. I feel dreadful.\n\nNo, she\'s not to go anywhere. You tell her to take her coat off. I\'ll come round. I\'ll bring the cups. Nineteen years, and she got them to sit down, and they remembered one thing that she said. I\'ve got two sons and I couldn\'t tell you as much.',
    goals: [see('Dorit told')],
  },
  a_word: {
    level: 43, name: 'A Word, Lost', giver: 'odd', ender: 'joss', after: ['touch_ground'], minLevel: 41,
    text: 'I\'m only once. It was a bad once. We were up a tree, my brother and me. He\'d dared me. It hit the tree, and I came down with a sense of north and a word gone.\n\nIt\'s a short one. I know where it goes. You say it, and then the other fellow says that it\'s all right. I get as far as there, and there\'s a hole.\n\nMarl would know. He was on the next branch. He\'s in the Elderwood now, and he shouts at soldiers. I write every year, and he writes back "SPEAK UP". Well, now he\'s answered, and the crows have had the postbag! It\'s in bits, all over the Iron Gate. Take them to Joss, he reads for me.',
    wait: 'You\'ll know his hand. It\'s all capitals. He writes like he talks.',
    done: 'Hold them flat. I\'ll do it out loud, the horse likes a letter.\n\n"ODD. SHORT, IS IT? AND THEN THE OTHER FELLOW SAYS IT\'S ALL RIGHT? IT\'S PUDDING. MARL."\n\nHang on. There\'s something on the back. It\'s tiny. He\'s rubbed it out, only he\'d pressed so hard that you can feel it with your thumb.\n\n"It\'s sorry. I shouldn\'t have dared him. I never found out how loud you say it. DON\'T TELL HIM."\n\nWell. I only read you the front. And he didn\'t hear a thing, did you? He says he didn\'t.',
    goals: [collect('storm_crow', 4, 'Pieces of a loud letter', 'iron_gate')], pay: { gear: ['neck', 'ring'] },
  },
  still_shouting: {
    level: 43, name: 'Well, What Did He Say?', giver: 'odd', after: ['a_word'], minLevel: 41, weight: 0.4,
    text: 'It\'s come! Joss walked straight past me with his collar up, so I know that it\'s come. The horse wouldn\'t look at me either.\n\nIs he well? Did he say? Is he still going grey just on the one side?\n\nNo, wait. Let me sit down for it. I\'ve been thirty years without that word, I don\'t want to be standing up when it goes in. Right. That way\'s north. I\'m ready. What is it?',
    wait: 'Go on. I\'m holding on to the bench.',
    done: 'Pudding.\n\nPUDDING? "I trod on your foot, pudding"? I know pudding! I\'ve had pudding!\n\nOh, he\'s laughing at me. He\'s sitting in that wood and he\'s laughing.\n\nWhat\'s that face for? Is there something on the back? Has he put it small? MARL has?\n\nNo. Don\'t tell me it. If he had to write it small, he\'s not got the hang of it any more than I have. So that\'s the pair of us. That\'s all right, then. I\'ll write and tell him that it\'s all right.',
    goals: [see('Odd told')],
  },
  in_bed: {
    level: 44, name: 'In Bed, of a Cold', giver: 'dorit', after: ['four_hours'], minLevel: 42,
    text: 'We lost Old Ferris on Sunday. Fifteen times it had him. Fifteen, that\'s the record. And he went and died in bed. Of a cold.\n\nWe\'ve told everybody that it was the sixteenth. I\'d be obliged if you\'d say the same.\n\nHe\'s to be let go tomorrow. That\'s what we do, up at the Drying Ground, just south-east of the town. You wait for a proper wind and then you open the bag, and somebody says where he\'s blowing to. But there\'s harpies sat all along the poles, passing remarks. Clear eight of them off, would you? He was a shy man. He\'d not like to be heckled.',
    wait: 'And see which way it\'s blowing. He\'d a sister at the coast.',
    done: 'South-west. That\'s not the coast.\n\nDoesn\'t matter. We stood in a row, and Marten said, "He\'s going over the ridge now," and "He\'s going over the Steps." And then he said, "He\'s going down over that village with the washing." And nobody said anything after that.\n\nYou know he did four hours a day, for thirty-one years? They\'ll be shaking him out of their sheets. They\'ll never know what it was. Have some soup.',
    goals: [kill('gale_harpy', 8, 'Harpies seen off', 'drying_ground')], pay: { gear: ['wrists', 'legs', 'head'] },
  },
  bell_names: {
    level: 44, name: 'One Bell, a Finger Wider', giver: 'tessa', after: ['touch_ground'], minLevel: 42,
    text: 'Other side. That one\'s ornamental.\n\nI make the bells for the beasts up there. Clouds, yes. You hang one on her neck, and you know where she is in a fog, because she IS a fog. Each one\'s got her name inside. They lose them on the poles at the Drying Ground, so fetch me five back, by the clapper, or you\'ll have company.\n\nThere\'s this one as well. Comes every spring, with the order for the rest. "One bell, for a boy." For fifty-five years. First one was for a neck like so. Six years old, I\'d say. And every year it\'s a finger wider. This one here would go round a blacksmith.',
    wait: 'By the clapper. If it rings, she\'ll come. And she\'ll expect to be fed.',
    done: 'Marigold. Gladys. Old Trouble. That\'s five, and she\'s bitten this one, look at that.\n\nYou\'re looking at the big one. Go on, pick it up. There\'s no name in it. I asked once, on the order form. I left a space for it, and it came back with the space still there and some cheese.\n\nYou don\'t ask a person twice. But I\'ll tell you this, I know about necks. Nobody grows that evenly. Whoever sends me that has not seen the lad. She\'s guessing.',
    goals: [use('lost_bell', 5, 'Bells picked up, quietly', 'drying_ground')], pay: { gear: ['trinket', 'waist'] },
  },
};
