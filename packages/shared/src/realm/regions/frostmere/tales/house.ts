import { ask, collect, defend, escort, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The people whose floor the lake is, and a thing that nobody has asked them. Levels 34 to 37. */
export const HOUSE: Readonly<Record<string, TaleDraft>> = {
  as_you_like: {
    level: 34, name: 'I Do a Very Good Scratch', giver: 'wilmot', after: ['the_list'],
    text: 'You see before you the Giant! Thirty midwinters, on stilts, in a beard. "And how LONG will ye stay, little folk?" And Grandmother Ansa says, "Until the ice goes out, your worship," and winks, and the hall roars. I scratch my head. I do a very good scratch.\n\nThis year they don\'t meet my eye.\n\nThe bargain itself is cut into the Moot Stone. I have never been, one has the play. Would you take rubbings of it, both sides, hers and ours? And then ask Sool\'s Second what her side says. I should like, for once, to know my line.',
    wait: 'Three rubbings. The wind gets round the back of it, hold the paper down with your knee.',
    done: '"As you like."\n\nShe knew. She stood there, with that little woman winking up at her, and she knew perfectly well that it never goes out. And she said, "As you like." So that nobody need feel they\'d been given something.\n\nOh dear. Thirty years I\'ve scratched my head for them. Four hundred people laughing. I have been playing the wrong part.',
    goals: [[use('moot_mark', 3, 'Marks rubbed', 'moot_stone')], [ask('speaker', 'Show it to Sool\'s Second', 'The little hand says "until the ice goes out". That\'s yours, it\'s very neat. The big one isn\'t a number, and it isn\'t a year. It\'s what they say when somebody asks if he can have the end of the loaf. "As you like." No, that\'s all of it. There\'s nothing else there.')]], pay: { gear: ['neck', 'feet'] }, weight: 1.2,
  },
  skirting: {
    level: 35, name: 'Behind the Skirting', giver: 'wainscot', after: ['nine_hands'],
    text: 'You don\'t live with giants, nobody could, you live in the wall! My mother left me on the hill one bad year, and a foot went by, and there was a crack, and in I went. Fifty years. I\'ve never had to carry anything bigger than a crumb. You should see the crumbs!\n\nOnly the kitchen\'s up all night now and I can\'t get to the shelves. I need salt. One can\'t live without salt. Five lumps, the grey, it\'s out in the pantry on the shelf stones. Weevils on it, mind. Do that, and I\'ll tell you what the soup\'s for.',
    wait: 'The grey. If it\'s white, it\'s somebody\'s tooth.',
    done: 'Oh, that\'s the good stuff, put it down, I\'ll lick it later.\n\nThere\'s a supper, see, when a guest goes home. The last night. Everything on the table, and they sing, and in the morning the guest takes his hat. And after that he isn\'t one. That\'s the rule. If he\'s still there when the plates are cleared, then he\'s in the house, and he\'s little, and he isn\'t a guest.\n\nThere\'s only one other thing that\'s little and lives in a house. I ought to know. They put down traps.',
    goals: [use('salt_lump', 5, 'Lumps of salt', 'pantry'), kill('pantry_weevil', 9, 'Weevils swept off', 'pantry')], pay: { gear: ['shoulders', 'wrists'] },
  },
  place_cards: {
    level: 35, name: 'A Place for You', giver: 'wainscot', after: ['skirting'],
    text: 'I\'ve had a look along the big shelf. Bowls! Little ones! All washed, in rows. They never owned a little bowl in their lives. Somebody\'s made those, with those hands. I nearly cried.\n\nNow the kitchen\'s going round with the cards to go in front of them. Get me some. Six. The scullions have them in the apron, and you needn\'t be nice about it, that lot aren\'t the ones who made the bowls.\n\nI want to see how many are coming. And I want to see what\'s on the back.',
    wait: 'Front pocket. The back one\'s snuff.',
    done: 'That\'s the Ambles. That\'s a man with a broom. And that\'s the village that lives under the floor, look, somebody\'s drawn them a lamp.\n\nFour hundred and twelve places.\n\nTurn one over. Go on. On the front it\'s the writing of her upstairs, that says "a place for you". On the back it\'s the kitchen\'s. I know that knot. I\'ve lived in the pantry, I see it every day. It\'s the one they tie on the meat.',
    goals: [collect(['scullion', 'kettle_hand'], 6, 'Place cards', 'kettle_rim', 0.5)], pay: { gear: ['ring', 'waist'] },
  },
  front_room: {
    level: 35, name: 'Bring Something You Would Miss', giver: 'speaker', ender: 'host', after: ['as_you_like'], weight: 1.1,
    text: 'Somebody had better go up there and talk to the giant. I can\'t, I\'m a guest in good standing, and I\'ve my people to think of. You\'re nobody in particular. It\'s the best thing to be.\n\nWe say the Host. It\'s her house, all of it, up to the sky. Go in by the front. Don\'t count her things. Don\'t thank her, she\'ll think you\'re off. Take something with you, it doesn\'t matter what, so long as you\'d miss it.\n\nAnd she\'s slow. When you think that she hasn\'t heard you, that\'s her looking for the kindest way to put it.',
    wait: 'Go up. When the steps come to your chin, that\'s them.',
    done: 'Come in. Mind the step. It was not made for you.\n\nYou are from the lake. I am sorry. I saw it first forty winters ago, they were cutting up the floor. I thought, they want to go, and they do not like to say so. How hard they work at it.\n\nI did not know that it was so bad here. Nobody told me. I would have done something.\n\nI had your doors carried down first. When you came, you gave us one. It is over there, on the wall. I look at it every day.',
    goals: [explore('upstairs', 'The top of the stairs', { r: 30 })], pay: { gear: ['back', 'neck'] },
  },
  shoes: {
    level: 36, name: 'Yes, Yes', giver: 'host', after: ['front_room', 'place_cards'], hard: true, weight: 1.8,
    text: 'You say that you do not want to go. Say it again. I am old, I would like to hear it twice.\n\nThen there must be no supper. I will go down and tell them. Only I cannot go down. My shoes are in the kitchen, to be cleaned. They have been there since June. My soup comes up cold, and when I call down the stairs, somebody says, "Yes, yes."\n\nIt has grown very loud down there. The Under-Cook has my shoes. I do not think that he is cleaning them. Will you see?',
    wait: 'There are two. I am sorry. They are not small.',
    done: 'Both. And you carried them. That was far, for you.\n\nHe had nailed them to the floor. I have known him since he stood on a box to reach the table. I expect that he told you a house must be cleaned after guests. I expect that he said it nicely, he was always a polite boy.\n\nI let them cook, and I sat up here, and I looked at my door. One is told "yes, yes", and one is so glad to be told.',
    goals: [kill('under_cook', 1, 'The Under-Cook out of the kitchen', 'kettle_rim'), use('big_shoe', 2, 'Shoes prised loose', 'kettle_rim')], pay: { gear: ['weapon', 'feet', 'offhand'], rarity: 'rare' },
  },
  supper: {
    level: 36, name: 'It Was a Very Good Kitchen', giver: 'host', after: ['shoes'], hard: true, group: 3, weight: 2,
    text: 'I have my shoes now, and I can go down the stairs. But not down the Kettle. The ladder was made when I was young.\n\nShe is at the bottom. We call her Cook. She is the best there ever was. For three hundred winters I have let you eat out of the pantry, and she has counted every mammoth. She is right, her count is always right. And she has told them who is to be the last course.\n\nTake your friends with you. Put out the fire. And put the lid on when you go, if you can move it. Things fall in.',
    wait: 'Walk with the ladle. It goes round the way the sun does.',
    done: 'It is quiet. I can hear the wind on the stairs again.\n\nShe used to make a bread, when I was ill. I will not find out now how that was done.\n\nThere are four hundred and twelve bowls. My doorkeeper made those. He broke a great many before he had one. Now he has asked me what he is to do with them. I said, leave them out.',
    goals: [kill('cook', 1, 'The kitchen closed', 'kettle_rim', { inside: 'giants_kettle' })], pay: { gear: ['chest', 'legs', 'ring'], rarity: 'rare' },
  },
  taster: {
    level: 36, name: 'More Salt', giver: 'wainscot', after: ['place_cards'], hard: true, group: 3, weight: 1.8,
    text: 'There was a hedgehog. A real one! He\'d the other end of the wall. We never spoke, he\'d a very low opinion of me, but we\'d sort of nod. He went for a crumb on Thursday and the Taster had him. Popped him in, tried him, said "more salt".\n\nHe tastes everything that goes in that kettle. He\'s halfway down, on a shelf, with a spoon. He\'ll have you in his cheek as soon as look at you.\n\nI\'m not brave. I\'ve only ever been small. But I thought, somebody ought to mention that hedgehog.',
    wait: 'If he gets one of you in his cheek, hit him, hit him till he spits. He\'ll be ever so cross.',
    done: 'He spat him out? Alive? All sticky, and in a temper? Oh, that\'s him! That\'s him all over!\n\nHe\'s back in his end. I could hear him, turning round and round. I left him a bit of the grey salt, on a leaf. He\'s pushed it out again.\n\nIt\'s so nice, isn\'t it? Neighbours.',
    goals: [kill('taster', 1, 'The Taster off his food', 'kettle_rim', { inside: 'giants_kettle' })], pay: { gear: ['wrists', 'shoulders', 'trinket'], rarity: 'rare' },
  },
  downstairs: {
    level: 37, name: 'Good Evening', giver: 'host', ender: 'cordula', after: ['shoes'], hard: true, weight: 1.6,
    text: 'I have my shoes on. I would like to go down and look at the stone. I have not been down since your grandmother\'s grandmother.\n\nThey tell me that I have a price. There is a paper with my face on it. It is not very like. And the kitchen says that I am confused, and must be brought in.\n\nWalk with me. Somebody who is not afraid of me. Or who is, and walks anyway. Go in front, please. I cannot always see what is at my feet. That has been the trouble all along.',
    wait: 'Is that a road? It is very narrow. I will put one foot on it.',
    done: 'We saw her go by. All of us, standing in our gaps. The Reeds\' barn has been crooked for ten years, and she stopped, and put one finger to it, and it was straight. Then she looked along the street, and she said, "Good evening."\n\nAnd nobody said a word. Four hundred people. I had my mouth open. I had the words in it.\n\nI\'ve been sitting here since. I\'ve written "First" on this paper three times.',
    goals: [escort('host', 'moot_stone', [['ivory_man', 'ivory_man', 'ivory_hook'], ['scullion', 'scullion'], ['bailiff', 'bailiff', 'bailiff_bow'], ['kettle_hand']], 36, 'The Host seen down the stairs', 'The stone is smaller. No. That is rude. I was going to say, there is my hand. And there is the little one. She had such a grip.')], pay: { gear: ['legs', 'head', 'weapon'], rarity: 'rare' },
  },
  nobody_asked: {
    level: 37, name: 'Nobody Has Asked', giver: 'cordula', ender: 'host', after: ['downstairs'], hard: true, weight: 2.4,
    text: 'I\'ve been through everything we have. The charter, the play, Ambrose\'s opinion, that\'s nine pages. In three hundred years we have told her how long, and how clever we are, and under what clause. Nobody has ever asked her if we could stay.\n\nI want it done properly. Wenna\'s cup, on the stone, filled. Go to Wilmot, and Stint, and Old Bleak, and ask if they\'ll stand there with me. Then set it out, and stay by it until it\'s been seen. What\'s left of that kitchen won\'t care for it.\n\nI shall say it myself. I\'ve been practising. It keeps coming out as a list.',
    wait: 'Up to the brim. Don\'t put it at the edge, she might not see it. No, she will. Put it in the middle.',
    done: 'I saw the lamps. All along the shore, and it was daytime. And I saw the cup. I remember that cup. A boy drew the face on it. He said that it was me.\n\nThe one with the lists came. She said, "Please." Then she said, "Third," and then she did not say anything.\n\nNobody asked me this before. I must think about it. I am very slow, I am sorry, you must not wait up. You had better have your doors back while I think.',
    goals: [[ask('wilmot', 'Ask Wilmot Dray', 'What are my lines? None? I just stand there, as myself? Good heavens. I\'ll need a hat.'), ask('stint', 'Ask Aurel Stint', 'I would have to close the office. On a weekday. Yes. Yes, one moment, I\'ll write a note for the door. For the gap. For whoever might, no. No, I\'ll just come.'), ask('bleak', 'Ask Old Bleak', 'Out there? Under all of that? Will there be lamps? We\'ve two hundred lamps. We could bring those.')], [defend('guest_cup', [['scullion', 'scullion'], ['kettle_hand', 'scullion'], ['house_singer', 'scullion', 'scullion'], ['kettle_hand', 'kettle_hand']], 37, 'The cup on the stone', 'moot_stone')]], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 38 },
  },
};
