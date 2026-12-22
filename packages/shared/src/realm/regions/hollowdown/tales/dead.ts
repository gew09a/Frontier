import { ask, collect, escort, explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who was buried and who was not, and the way down to the abbey. Levels 10 to 14. */
export const DEAD: Readonly<Record<string, TaleDraft>> = {
  salt: {
    level: 11, name: 'The Same Salt', giver: 'tully', after: ['wrong_way'],
    text: 'Abel\'s sent you up with the salt, has he. He\'s a good man. He\'d never stand near me at market, but he sends salt.\n\nThey eat their own. That\'s how they keep the numbers up, you put one down, and by morning there\'s two, very full. So when you\'ve killed one, salt it. Seven of them. The rest will come and sniff, and go off it, and maybe they\'ll go off this hill.',
    wait: 'A good handful, on the open end. You\'ll know which is the open end by then.',
    done: 'One came and sat by the last of them till it got light. It didn\'t touch it. It looked at it, and it looked at me, the way they used to look at me when I\'d got the knot right.\n\nThirty years I\'ve been here. I never once thought about what was under it.',
    goals: [useOn('Bag of Salt', 'Salting it', 'dead', ['ghoul', 'gorged_ghoul'], 7, 'Ghouls salted', 'gallows_rise')], pay: { gear: ['chest', 'head'] },
  },
  midden: {
    level: 12, name: 'Who Wastes Nothing', giver: 'tully', after: ['salt'], hard: true, weight: 1.7,
    text: 'There\'s a mother to them. I\'d hoped not. She\'s dug herself in on the far side, and they bring her everything. She doesn\'t get up any more, she\'s too well fed.\n\nI hanged a man called Pate Wickham once, for a sheep. Very polite, asked if the rope was new. She\'s wearing his buckle. I know it, because I\'d thought at the time it was a pity.\n\nHer breath\'s the worst of it. Get round behind her. And don\'t let her have anybody back.',
    wait: 'Follow the ones that are carrying something.',
    done: 'You\'ve brought me the buckle. I didn\'t ask you to do that.\n\nWickham. There were two brothers, one of them had a farm. I\'ll walk over there. I don\'t suppose they\'ll have me in. But I can put it on the gate.',
    goals: [kill('mother_midden', 1, 'Mother Midden slain', 'gallows_rise')], pay: { gear: ['chest', 'legs', 'weapon'], rarity: 'rare' },
  },
  pennyfield: {
    level: 11, name: 'Very Full, and Very Light', giver: 'crouch', ender: 'philippa', after: ['wrong_way', 'pennies'],
    text: 'I bury who can pay. For who can\'t, the parish gave the abbey a field, and the abbey did it for nothing. Three hundred in Pennyfield since I\'ve been sexton. I\'ve lowered some of them myself, for company.\n\nThey were heavy. I remember that. Poor people, half starved, and it took four of us. I\'ve been thinking about that at night. Take a spade and open six. If I\'m wrong, I\'ll ask their pardon by name.',
    wait: 'South, down the fen road. It\'s the field with too many crosses for its size.',
    done: 'Stones. All of them?\n\nHe sold them the prayer, and he sold them the plot. And then he had the pennies, and he didn\'t even want the trouble of the digging. We sang over those. I led the singing.\n\nThank you. I should like to be by myself, please, and then I should like to go on.',
    goals: [use('pauper_grave', 6, 'Graves opened', 'pennyfield')], pay: { gear: ['shoulders', 'hands'] },
  },
  paid_in_full: {
    level: 12, name: 'Paid in Full', giver: 'philippa', after: ['pennyfield'],
    text: 'There are lights in Pennyfield at night. I thought it was people looking for their own. It isn\'t. It\'s what is left of them, looking for two pennies.\n\nEach had a slip from our Almoner. Name, day, and "paid in full". I\'d like as many of those as you can get. Six. You\'ll have to put them down to do it, I\'m sorry. Take the slip and tell them it\'s been noticed. Nobody ever told them it had been noticed.',
    wait: 'They\'ll have it in the hand. They never let go of a receipt, poor people.',
    done: 'Hanna Tye, Midsummer. A boy, no name, four years. Old Wat Pinner, he used to mend our gate.\n\nIt\'s Brother Osmund\'s writing. He had such a round hand. He taught it to me. And he\'s still there, isn\'t he? Somebody was taking the pennies back at night long after the water came.',
    goals: [collect('penny_shade', 6, 'Slips, paid in full', 'pennyfield', 0.55)], pay: { gear: ['back', 'waist'] },
  },
  almoner: {
    level: 13, name: 'Other People\'s Pennies', giver: 'philippa', after: ['paid_in_full'], hard: true, weight: 1.7,
    text: 'He taught me to write, and he taught me to swim. He was kind to anybody who was in front of him. I think that was the trouble. The dead aren\'t in front of you for long.\n\nHe has gone to ground in Pennyfield, in the one real grave there is, sitting on it. He\'ll call for the debtors when he\'s frightened. He\'ll want to explain himself. Don\'t let him finish, he\'s very good at it.',
    wait: 'He was the Almoner. He gave it away with one hand. We all watched the one hand.',
    done: 'How heavy it is. I\'d never have thought pennies could be so heavy.\n\nSix hundred and twelve. I shall want a lot of candles. No, don\'t help me count. It ought to be somebody from the house.',
    goals: [kill('almoner', 1, 'The Almoner laid down', 'pennyfield')], pay: { gear: ['weapon', 'neck', 'offhand'], rarity: 'rare' },
  },
  high_mark: {
    level: 12, name: 'Where the River Was', giver: 'philippa', ender: 'withy', after: ['forty_hundredweight'],
    text: 'The Wend didn\'t flood us. People say flood, but a flood goes down again. It moved. It got up out of a bed it had lain in for longer than there\'s been a county, and lay down further west. But it left an arm behind, over the fields, uphill, and in at our door.\n\nGo over the river and walk down the old bed for me. There are mooring stakes with the high water cut in them, year by year. Read me six. Then find Nan Withy, she traps eels there. She heard it go.',
    wait: 'It\'s dry. You\'ll keep expecting it not to be.',
    done: 'You\'ve been reading the stakes. I could have told you. It goes up a finger, a finger, a finger, every year they were putting people in with lead on. It wasn\'t rain. It was filling up.\n\nAnd then there\'s a year with no mark, and that\'s the year it went to give them back.',
    goals: [use('mooring_stake', 6, 'High marks read', 'old_bed'), { t: 'talk', label: 'Find Nan Withy' }], pay: { gear: ['feet', 'legs'] },
  },
  walking_home: {
    level: 13, name: 'Read Them Their Names', giver: 'withy', after: ['high_mark', 'paid_in_full'],
    text: 'They come up the old bed at night, walking. Upriver. They\'re going home, that\'s all it is. Only nobody\'s told them it\'s sixty years, and somebody else is living there, and they\'ve got hands like iron.\n\nThe Sister gave me a list. She thinks if you read them the name, they\'ll lie down. I tried it from up a tree. They look up. But they won\'t stop walking for it, not until they\'re about done in. So you\'ll have to do both. Seven of them.',
    wait: 'Get them slow first. Then read it out as if you were calling them in for supper.',
    done: 'I heard you go right down the line. "Hanna Tye." And then such a sigh, like taking a pan off.\n\nI\'ve known people buried in Wethercross with six horses who never had it said to them so nicely.',
    goals: [useOn('The Sister\'s List', 'Reading the name', 'weak', ['unclaimed', 'bell_walker'], 7, 'Names read out', 'old_bed')], pay: { gear: ['shoulders', 'ring', 'wrists'] },
  },
  third_step: {
    level: 13, name: 'The Third Step', giver: 'martin', after: ['high_mark'],
    text: 'I ran. You\'ll hear it from somebody. The porter had written "water at the third step" on his slate, and the Abbot said the bell would hold it, and everybody went in to sing. And I went out to see to the goat.\n\nThere\'s no goat. There never was a goat.\n\nI\'d like to go down to the edge and look at the door. I can\'t do it alone. I get as far as the willow. If you\'d walk in front, I think I could.',
    wait: 'If I stop, don\'t say anything. Only don\'t stop as well.',
    done: 'They were singing, did you hear? The low part, and then a rest. That\'s my rest. That\'s where I come in.\n\nThey\'ve kept it for me. Two years, every night, they\'ve got to that place and waited, and gone on without me. I thought they\'d be angry.',
    goals: [escort('martin', 'abbey_water', [['bell_walker'], ['bell_walker', 'bell_walker'], ['lay_brother']], 13, 'Martin taken to the water', 'Fourteen steps. I always thought it was twelve. You can see them all from here, going down.')], pay: { gear: ['head', 'back'] },
  },
  wayside: {
    level: 13, name: 'A Light on the Way Down', giver: 'martin', after: ['third_step'],
    text: 'We used to put candles along the path, for people who came to be healed. The drowned ones follow lights. I\'ve seen them turn their heads for a glow-worm.\n\nIf there were a few along the bank, away from the road, they\'d go to those and stand. They\'d not come up to the farms. Light six for me. I\'ve the Sister\'s own candles here, she sent me the half of them. She didn\'t write anything with it. She\'d counted them, though.',
    wait: 'Shield it with your hand until it\'s sure of itself.',
    done: 'They\'re standing round them. Look, all along there, like people at a fire. Nobody\'s hurting anybody.\n\nI used to think a light was for finding the way. I suppose sometimes it\'s so you know where you can stop.',
    goals: [use('chapel_candle', 6, 'Candles lit', 'abbey_water')], pay: { gear: ['hands', 'neck'] },
  },
  ferryman: {
    level: 14, name: 'Still on His Round', giver: 'joan', after: ['night_ferry', 'high_mark'], hard: true, group: 2, weight: 1.8,
    text: 'My father went over one night to fetch a doctor, and it was the night the river moved. I\'ve said he drowned. I\'ve said it so often it has a tune.\n\nHe\'s on the abbey water. I\'ve seen him. He\'s still poling, back and forth, and there\'s a landing he puts in at, and every time he looks up to see if there\'s somebody waiting to come home.\n\nHe was a big man, and he\'s bigger. Take a friend. Tell him he can ship the pole. Tell him Joan\'s got the boat.',
    wait: 'He won\'t want to stop. You\'ll have to stop him. That\'s what I\'m asking you, I do know that.',
    done: 'His pole. It\'s got my height cut in it, look, every birthday, up to there. He\'d stand me against it.\n\nNo, I\'m all right. I\'ve a passenger at six.',
    goals: [kill('old_ferryman', 1, 'The Old Ferryman relieved', 'abbey_water')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  forty_one: {
    level: 13, name: 'Forty-One', giver: 'philippa', after: ['almoner', 'third_step'],
    text: 'At dusk it rings. Once for each, that was the rule. I\'ve counted it every night for two years, and it\'s forty-one, and then it stops, and I lie there.\n\nI thought it was for the ones in the river. There are hundreds of those. But forty-one is how many of us were in the house.\n\nGo as near as you can to the abbey door, when you\'ve got the beads off six of the ones who walk there. They\'re ours, they\'ll have our beads. Then come and tell me who it is he\'s ringing for.',
    wait: 'Bone beads, forty-one to a string. We were very literal.',
    done: 'He\'s ringing for them. He never buried anybody he could sell, but he can\'t stop ringing. Every night he rings them up, and they get up, and they go in to sing.\n\nForty-one. Not forty-two. He hasn\'t counted himself. He\'d never have thought of it.',
    goals: [[collect(['lay_brother', 'sister_of_the_hook'], 6, 'Strings of beads', 'abbey_water', 0.55)], [explore('abbey_water', 'The abbey door', { r: 34 })]], pay: { gear: ['chest', 'legs', 'head'] }, weight: 1.2,
  },
  bell: {
    level: 14, name: 'The Abbot\'s Bell', giver: 'philippa', ender: 'maud', after: ['forty_one'], hard: true, group: 3, weight: 2.4,
    text: 'You can get in by the porter\'s lodge, the water\'s only waist deep there. After that I can\'t tell you, the house I knew was dry.\n\nHis name is Corvane. He was a very good abbot. The roof never leaked. Take people you trust with you, and tie up the bell when it\'s over, or it will only find somebody else to ring it.\n\nAnd then don\'t come to me. Go to Maud Tansley. Tell her how many, and let her write it down. She\'s the only person I know who\'ll get it right and not say anything kind.',
    wait: 'If you see a pair of shoes in there, quite dry, touch them for luck. They were hers.',
    done: 'Forty-one, and one more. Give me the names slowly.\n\nI\'ve a page here that\'s headed Sheep. I\'ll turn it over. There. Philippa will want to check it. She\'ll check it twice, and she\'ll say it\'s one short, and I\'ll tell her: no, love. We\'ve stopped there.',
    // The door of the dungeon for now. With the abbey merged: kill('abbot', 1, 'Abbot Corvane laid to rest', 'abbey_water', { inside: 'drowned_abbey' }).
    goals: [explore('abbey_water', 'The porter\'s lodge', { r: 26 })], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 15 },
  },
  at_the_door: {
    level: 13, name: 'Somebody at the Door', giver: 'beckett', after: ['walking_home'], weight: 1.3,
    text: 'I sell bolts. Everybody in Oxcombe has one of my bolts, and I\'ve got the best one, and every night about ten somebody knocks. Two, and then one. That\'s how she knocked when she had her hands full.\n\nShe went over with the ferry, two winters back. I\'ve not opened. I sit with my back against it and she stands there till it gets light.\n\nShe can\'t stay here. You\'d know the way back down. Would you walk with her? She doesn\'t like the dark. She\'d never say so. I\'ll open the door. I\'ll do that part.',
    wait: 'Go slow. She had a bad hip.',
    done: 'I heard the two of you go down the lane. I heard her stop at the gate, and shut it after her. It never shuts, that gate, you have to lift it.\n\nShe lifted it.',
    goals: [escort('edie', 'old_bed', [['ghoul', 'ghoul'], ['ghoul', 'gorged_ghoul'], ['ghoul', 'ghoul', 'ghoul']], 13, 'Edie Beckett seen home', 'She has stopped. She is looking at the boats, all of them moored, as if somebody had tidied. She pats your sleeve, twice, and then once.')], pay: { gear: ['ring', 'chest', 'waist'] },
  },
  bread: {
    level: 13, name: 'Bread on the Step', giver: 'coram', after: ['high_mark'],
    text: 'There\'s six farms out there and nobody in them. They didn\'t leave because of the dead ones. They left because the dead ones were so tired. They\'d come in from the field, sit down at the table, and look at the place where the plate goes.\n\nI can\'t have people back in there yet. But my wife\'s baked. Put a loaf on the step of each. If they\'ve something on the step, they mightn\'t want to come in.',
    wait: 'On the step, and don\'t knock. We\'ve all rather gone off knocking.',
    done: 'All six. She\'ll be pleased. She\'ll say what a waste of flour, and she\'ll do it again tomorrow.\n\nMy brother\'s is the one with the blue door. Did you see anybody? No. Well. He always did like the crust.',
    goals: [use('shut_door', 6, 'Loaves put out', 'home_farms'), kill(['ghoul', 'gorged_ghoul'], 6, 'Ghouls driven off', 'home_farms')], pay: { gear: ['legs', 'feet'] },
  },
  who_sent_you: {
    level: 12, name: 'Further Than the Ferry', giver: 'joan', ender: 'coram', after: ['high_mark'], weight: 0.5,
    text: 'There\'s a village on the far bank. Oxcombe. I used to take the smith\'s wife over on market days, and she\'d bring me back a bun.\n\nNobody\'s rung for the ferry from that side in a month. They\'ve gone quiet, and I know what kind of quiet it is, because we\'ve got the same one. Would you go and see? There\'s bridges, up north, if you\'d sooner stay dry.',
    wait: 'East, past the abbey stream, till you see the smith\'s smoke. If there\'s no smoke, knock loudly.',
    done: 'You didn\'t knock! Sorry. Sorry, that isn\'t how one says good evening. It\'s only that you\'re the first in weeks who didn\'t knock.\n\nFrom Joan. Is she still charging a penny? God, I\'d pay two.',
    goals: [see('Find the reeve of Oxcombe')],
  },
  names_for_maud: {
    level: 12, name: 'She Counts People Now', giver: 'maud', after: ['forty_hundredweight'],
    text: 'I\'ve had a letter from the Sister. Three pages, and all of it figures. I didn\'t know nuns wrote like that. I read it standing up.\n\nThere\'ll be people here who paid for a burial and got a stone. I have to tell them. I\'d like to be able to tell them something else as well. Go down to Pennyfield, and through the Osiers, and put down as many as you can of what\'s walking about there with our neighbours\' faces on. I\'ll be here. I\'ll be going from door to door, and then I\'ll be here.',
    wait: 'Both places. I don\'t want it said we only did the near one.',
    done: 'Eighteen doors. Nobody shouted. An old man in Tanner\'s Yard asked me if the stone was at least a nice one.\n\nI\'ve started a new book. I\'ve left the cover blank. I\'ll know what to call it when I see how thick it gets.',
    goals: [kill('unclaimed', 6, 'Laid down in Pennyfield', 'pennyfield'), kill('unclaimed', 6, 'Laid down in the Osiers', 'osiers'), ask('crouch', 'Tell the Sexton', 'Twelve? I\'ll want the shovel, then, and the other shovel. No, I\'ll do it. I\'d like to do some properly.')], pay: { gear: ['wrists', 'ring'] },
  },
};
