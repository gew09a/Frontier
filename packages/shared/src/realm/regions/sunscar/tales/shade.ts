import { between, by, escort, explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The first cup is on the law. Wells, a customs shed, and how one walks. Levels 28 to 32, and the lessons. */
export const SHADE: Readonly<Record<string, TaleDraft>> = {
  first_cup: {
    level: 28, name: 'The First One\'s on the Law', giver: 'orru',
    text: 'Stop there. Hand flat on top of the cup, please, while you\'re holding it. Like that. You\'ll get used to it, and after that you\'ll do it with other people\'s.\n\nThe first one\'s on the law. Drink it. Now you owe one cup. That isn\'t a lot, and if it\'s settled by noon it stays one. Somebody dropped a load of jars out on the Dry Side, and whatever\'s only cracked can be pitched, if it\'s pitched before it\'s empty. There\'s the pot, there\'s the brush. A thing for a thing: five jars, and I\'ll forget that you swallowed before I\'d finished talking.',
    wait: 'West, the way one comes in from the wet. A crack sweats. Go by the dark spots.',
    done: 'Five. That\'s your cup, and four over, so now the law owes you. Don\'t get excited, it\'s never paid anybody. But people like to have it in writing.\n\nYou\'d your hand over that cup when you came through the door just now, did you notice? There\'s nothing in it.',
    goals: [use('cracked_jar', 5, 'Jars pitched', 'dry_side')], pay: { gear: ['feet', 'hands'], goods: { flat_bread: 3 } },
  },
  eleven: {
    level: 28, name: 'Eight, and Three More', giver: 'bessa', after: ['first_cup'],
    text: 'I\'d pay you not to repeat this, only then there would be something to repeat.\n\nWe\'re Eight-Fathom. It\'s on the door. You let out eight fathoms of rope and you hear the bucket land. Last month it didn\'t land. I let out nine, I let out ten. I\'ve the rope here, look, eleven, and I\'ve singed the end so that nobody can count it. What are we, if that gets about?\n\nThere are more wells out on the Thorn Flats, with cords on. Would you go and read four of them? Tell me it\'s everybody. I would so like it to be everybody.',
    wait: 'A knot to a fathom, and count from the top. If anybody asks, you\'re admiring the rope.',
    done: 'Not one? All four of them just where they always were?\n\nThen it isn\'t the water that has gone down. It\'s only ours. And we\'d had them here not a week before, from the Measure, to inspect. Two of them went down on a rope, and they took ever such a time about it, and they\'d a big flat stone with them.\n\nI gave them cake.',
    goals: [use('well_cord', 4, 'Well cords counted', 'thorn_flats')], pay: { gear: ['wrists', 'waist'] },
  },
  customs: {
    level: 29, name: 'Oil', giver: 'bessa', after: ['eleven'],
    text: 'My Kesh trades over the hills. He sends jars home with the caravans, sealed, and he writes "oil" on them. It\'s not oil. The Measure keeps a customs shed on the Thorn Flats, several, and they\'ve had his last three loads off me, and put them down as oil. They know. There\'s an officer out there with clean hair.\n\nBring me six of them, if you can. I don\'t want it for the water. Well, I do want it for the water, I\'m not a stone. But he puts his hand in before he seals them. He thinks I don\'t know. There\'s always a bit too little in, and it\'s just as much as a hand.',
    wait: 'If they stop you, it\'s oil. Everybody will be so relieved if you say that it\'s oil.',
    done: 'Set them down there and shut the door.\n\nLet me look. This one\'s to the wrist. And this one. Oh, and here he\'s gone right up over the cuff, he must have had a bad day.\n\nThen he\'s well. He\'s got thin, though.',
    goals: [use('rain_jar', 6, 'Jars of "oil"', 'thorn_flats'), kill(['officer', 'crossbow'], 6, 'Customs men dealt with', 'thorn_flats')], pay: { gear: ['neck', 'back'] },
  },
  full_cup: {
    level: 29, name: 'It Rattles', giver: 'rufa', after: ['first_cup'],
    text: 'I buy it by the cup, I sell it by the cup, and I\'ve had four guests in a week tell me that their cup rattles. So I tipped one out, into another cup, naturally. Pebbles. Nice ones, all washed. It was more than half pebbles, and I\'d paid for it full.\n\nIt\'s that lot over at Colossus Feet. They fill them there, with a scarf round the top so it doesn\'t show. I\'ve got fifty people here on short measure, and I\'m the one who smiled at them. Tip out six of theirs, and if you meet the ones who do the filling, feel free to have a word.',
    wait: 'South-west. You\'ll see the toes first.',
    done: 'You tipped them out? All six? On to the ground? No, into a bucket. Of course into a bucket. I went quite cold.\n\nI\'ve stood a fresh cup by everybody\'s bed tonight. I told them it was a feast day. They asked me which, and I said the Feast of Pebbles, and do you know, nobody laughed.',
    goals: [use('false_cup', 6, 'False cups tipped out', 'the_feet'), kill(['short_seller', 'slinger'], 6, 'Pebble men spoken to', 'the_feet')], pay: { gear: ['shoulders', 'chest'] },
  },
  corrow: {
    level: 31, name: 'Half of It Is Stones', giver: 'rufa', after: ['full_cup'], hard: true, weight: 1.6,
    text: 'He\'s called Corrow. He had the stall by the third tree. He used to say that everything in the world is half stones, and it\'s only a question of who tells you.\n\nHe told me once that his little girl had died in a dry year holding a full cup. She\'d been told not to touch it, it was to pay the Measure with, and she didn\'t touch it. So I know why he does it. I\'d just like him to stop doing it to me. He\'s got a tent between the Feet. He\'ll have handfuls of grit ready, he goes for the eyes. And he\'s partners, don\'t forget.',
    wait: 'He\'ll offer you a drink. Lift it before you say yes.',
    done: 'He never spent it. Did you see? It\'s all here. There\'s enough to buy that girl a well.\n\nAnd look at this, right down at the bottom, wrapped up. It\'s a cup. It\'s full. There\'s not one stone in it, there\'s wax round the rim, and it\'s been carried about for years. What am I supposed to do with that? I can\'t sell it. I can\'t very well drink it. I\'ve put it on the shelf over the bar with a hand on it. I mean, everybody who goes past does it. I never asked them to.',
    goals: [kill('corrow', 1, 'Pebble Corrow slain', 'the_feet')], pay: { gear: ['weapon', 'offhand'], rarity: 'rare' },
  },
  next_case: {
    level: 30, name: 'Next Case', giver: 'teo', after: ['first_cup'], hard: true, weight: 1.6,
    text: 'You\'ll have seen the Judge. Not Juna in Saltgate, the other one. It sits on the gallows post on the Thorn Flats, in a white collar, and when a man\'s dying of thirst it comes and stands next to him, ever so patient. When he stops, it leans over and has a listen.\n\nThey say it was a judge, that gave somebody a cup he\'d no right to, and he has to sit there till he\'s let off. It\'s had two of my customers. I say, case dismissed. It calls the others in when it\'s losing, and when it opens its beak to give sentence, don\'t let it get to the end.',
    wait: 'If it bows, don\'t bow back. My brother-in-law bowed back.',
    done: 'What, nothing? It didn\'t turn into anything? Well, there you are. A bird. I\'ve always said that it was a bird.\n\nWhat\'s that it\'s got on its legs? Those are bracelets. Seven, eight, all pushed on over the foot, it must have taken it hours. That one\'s Hanne Five-Fathom\'s. I went to school with Hanne.\n\nI wish it had been a judge.',
    goals: [kill('next_case', 1, 'Next Case adjourned', 'thorn_flats')], pay: { gear: ['head', 'trinket'], rarity: 'rare' },
  },
  not_from_here: {
    level: 29, name: 'Somebody Who Isn\'t From Here', giver: 'orru', ender: 'juna', after: ['eleven'], weight: 0.5,
    text: 'There\'s a judge up in Saltgate who wants a stranger. She didn\'t say what for, and I asked what she\'d give me for one, and she said, would a thank-you do? I\'ve never been so insulted. I\'m sending her you.\n\nFollow the road north till you come to a gate with nothing on either side of it. You pay at the gate. Yes, you could walk round. I\'ve often thought so. You\'ll see people stop and think so, and look at it, and get out their purse.',
    wait: 'Juna Thirty-Fathom. She\'ll ask you things. It doesn\'t mean anything, she asks the cat things.',
    done: 'Did Orru send you? Did he say what I\'d offered? Was he very hurt?\n\nAnd you walked in at the gate, and paid, and you had your hand over the cup the whole time that you were talking to me? How long have you been in the country? Four days? Doesn\'t that frighten you at all?',
    goals: [see('Report to the judge in Saltgate')], pay: { goods: { date_goat: 3, potion: 2 } },
  },
  out_of_step: {
    level: 32, name: 'Walk, Walk, Stop', giver: 'tahl', ender: 'nele', weight: 1.2,
    text: 'Walk, walk, stop. Walk. Walk walk, stop. No, don\'t do mine! Do one of your own. If two people out here walk alike, then that\'s a drum, and there\'s something under the sand that\'s fond of a drum. It\'s how I lost the last lot. They\'d seen the awning, they were so glad that they all began to sing.\n\nI have to get up the road to Nele. I can keep my own feet untidy, or I can look behind me. I can\'t do the two at once, I\'ve been sitting here since yesterday finding that out.',
    wait: 'Think of two songs. One for each foot.',
    done: 'He came in at a hop. I\'ve seen men come in here crawling, and on their knees thanking the poles, I never saw one come in at a hop and a skip and then stand on one leg.\n\nI\'ve put him by the bread. He says that he\'s all right if nobody claps. He\'s a good man, he\'s only been on his own with it. Here, that\'s from the pot, everybody puts in for whoever brings one home.',
    goals: [escort('tahl', 'awning', [['dune_worm'], ['bailiff_bird', 'bailiff_bird'], ['dune_worm', 'dune_worm']], 32, 'Tahl brought to the awning', 'There it is. There it is. No. No singing. Walk, stop. I\'m not singing. You\'d have to hold my mouth shut, though, I would take it kindly.')], pay: { gear: ['legs', 'feet'] },
  },
  // ── Lessons ──
  not_a_drop: {
    level: 30, name: 'Not a Drop', giver: 'otta', classId: 'warrior',
    text: 'This is a full cup. It goes on top of your shield. That\'s the shield you are going to fight with.\n\nThe night scorpions in the Red Bowl, west of here. Seven. They strike once and then they think about it. People flap, when they fight. They jump about, they use themselves up. Do it so that nobody watching would know anything had happened. Bring me back the cup.',
    wait: 'You\'re dripping. I can see it from here.',
    done: 'Half. That\'s good. The first time I did it I came back with the handle.\n\nWe were nine days in the Bowl once with forty cups for sixty people. The ones who died first weren\'t the weak ones. They were the ones who kept telling the others to hurry up. Here. It\'s heavy. You\'ll move it less.',
    goals: [kill('night_scorpion', 7, 'Scorpions, without spilling', 'red_bowl')], pay: { gear: ['weapon', 'offhand'], ilvl: 32 }, weight: 1.2,
  },
  in_a_hurry: {
    level: 30, name: 'Sand in a Hurry', giver: 'senna', classId: 'mage',
    text: 'What\'s a dust devil? Sand in a hurry, with things in it. Now what\'s glass? Sand that somebody has stopped. You see where I\'m going. I go there about once a week, it\'s such fun.\n\nHere\'s the lens. In the Red Bowl, out of the wind. Wear one of them down until it\'s only turning over in its sleep, then get the sun on it through this, and hold still, and do hold it the right way round. It sets. And one can see everything it ever picked up! Bring me five. I collect them.',
    wait: 'If your sleeve is smoking, turn it over. The lens. And the sleeve.',
    done: 'Oh, that\'s a good one. A spoon, a sparrow, half a kite. This has got a letter in it, can you read it? "And when it rains, come home."\n\nWell. I\'ve no idea how long that\'s been going round. I had one last year with a child\'s shoe in, and I took it back out to where you find them and I broke it. I don\'t know why. It seemed as if it had been on its way.',
    goals: [useOn('Burning Lens', 'Holding it very still', 'weak', ['dust_devil'], 5, 'Dust devils set in glass', 'red_bowl')], pay: { gear: ['weapon', 'offhand'], ilvl: 32 }, weight: 1.2,
  },
  where_you_would_be: {
    level: 32, name: 'Where You Would Be', giver: 'young_one', classId: 'ranger',
    text: 'You always shoot where it is. By then it\'s gone. So then you shoot where it will be, everybody learns that one, and that\'s all right for rabbits.\n\nBut you want to shoot where you would be, if you were it. That\'s what this thing on the face is for! You look at it till you forget which one\'s you. Go out in the Long Dunes and lie down in three places, on the high one, in the dip, and at the wheel that\'s sticking up. Wait till you want something that you never wanted before. That\'s when you know. Then come and tell your friend here what it was.',
    wait: 'If you only want your supper, that\'s still you.',
    done: 'Wet? You wanted it to be wet? Down there, all of them? But that\'s sad. You thought they\'d want to eat you.\n\nYou\'ll tell your aunt. That was about, never mind, you know who it was about. Have this one. It pulls a bit to the left, you\'ve always liked that about it.',
    goals: [{ t: 'explore', area: 'long_dunes', at: by('long_dunes', 'n', 90), r: 24, label: 'The high dune' }, { t: 'explore', area: 'long_dunes', r: 24, label: 'The dip' }, { t: 'explore', area: 'long_dunes', at: by('long_dunes', 'se', 100), r: 24, label: 'The wheel' }], pay: { gear: ['weapon', 'offhand'], ilvl: 34 }, weight: 1.2,
  },
  a_hand_lower: {
    level: 30, name: 'A Hand Lower', giver: 'isko', weight: 0.7,
    text: 'I haven\'t got a well, so I look at the river. There\'s a nail in my wall, at the water, my father put it in, and since the new moon it\'s been a hand above. Now, the Measure can only sell what comes down. So it isn\'t them, for once. It\'s up there, where it comes from. The riders\' country.\n\nThe road goes with it all the way up to Drywell. Would you ride up as far as the last bend for me, before the grass starts, and have a look what colour it is? Brown is somebody\'s cattle. Red would be somebody\'s cousin.',
    wait: 'North, and keep it on your right hand. When there\'s flies you\'ve gone past it.',
    done: 'Clear? Clear, and low, and hoof marks down both sides, as wide as a street. Then that\'s the whole herd come down to drink, and that means there\'s nothing left for them further up.\n\nYou know, I\'ve sat here all my life thinking that we were the last in the queue. We\'re second from last. If you\'re going that way, tell them that the nail\'s still there. My father knew some people in Drywell. They used to float him down a cheese.',
    goals: [explore('ribbon', 'The last bend below the grass', { at: between('saltgate', 'drywell', 0.36, { within: 200 }), r: 45 })], pay: { goods: { date_goat: 3, swift: 2 } },
  },
};
