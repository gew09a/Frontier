import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/**
 * What the Host does in the Amberveldt, and to whom. Everybody here waits for his turn, and there is one crime, which is to push
 * in. The Host does not know that it is a queue. Levels 25 to 30.
 */
export const PUSHED: Readonly<Record<string, TaleDraft>> = {
  not_handed_in: {
    level: 25, name: 'Didn\'t Hand In Their Flint', giver: 'lubin', after: ['flint'], minLevel: 23, weight: 1.3,
    text: 'Flint, steel, lens, pipe. You handed yours in. Everybody hands it in! I\'ve a bishop\'s tinderbox in there. I had a man who gave me his wooden leg, because it squeaked and he couldn\'t be sure.\n\nAnd there\'s soldiers up west, on the rise, and they\'ve got a fire going. In a basket! On a pole! The Lower Lamp, they call it. In the wind!\n\nI walked out there with the box. I said, "Evening. Flint." And they laughed. And I said, "You\'ll get a token."\n\nI stood there with it held out. I\'m not a big man. Go and get it off them. They can have a token.',
    wait: 'One each. I don\'t care how many there are. I\'ve got a whole bag.',
    done: 'Four flints, two steels and a burning-glass. Thank you. That\'s how it\'s done.\n\nI\'ve put a label on. "Lower Lamp, party of five, not collected."\n\nThey never came for their tokens. Do you think that I should send them on? I\'ve written "Mind how you go" on the back. I do that for everybody.',
    goals: [hold('lower_lamp', 'The Lower Lamp put out')], pay: { gear: ['hands', 'waist', 'ring'] },
  },
  every_bucket: {
    level: 25, name: 'I Had Every Bucket Out', giver: 'sedge', after: ['sparks'], minLevel: 23, weight: 1.3,
    text: 'You know what I\'ve been waiting for. Eleven years! And last night somebody shouts, "Fire on the ridge!" And I had the bell going, I had every bucket out, I had forty people in their nightshirts in a line right down to the lake!\n\nAnd it\'s a lamp. It\'s a great big lamp, and soldiers sat round it, eating. The Upper Lamp.\n\nThey said that it was authorised.\n\nI\'ve never been so. I had my good helmet on. And they\'ve got a bucket. One! And it\'s got their boots in. Will you please go up there, and give me one single reason to stand these people down.',
    wait: 'Sand. Not water, sand. Then stamp. Then wait ten minutes, and stamp again. People never do the second stamp.',
    done: 'Is it out? Did you do the second stamp?\n\nRight. Then I can log it. "Upper Lamp. Attended. Extinguished." That\'s the first one in the book. Look at that. It\'s a lovely clean page, that, I\'ve been turning past it for eleven years.\n\nI know it wasn\'t the big one. Don\'t you tell me that it wasn\'t the big one.\n\nI\'m going to polish the bell.',
    goals: [hold('upper_lamp', 'The Upper Lamp put out')], pay: { gear: ['head', 'back', 'trinket'] },
  },
  sixty_of_them: {
    level: 26, name: 'After You, I Said', giver: 'marno', after: ['place_stones'], minLevel: 24, weight: 1.3,
    text: 'I let them go first. One does. They came up behind me, sixty of them, with tents, and they looked as if they\'d come a long way. I said, "After you."\n\nThey\'ve stopped just in front. Dry Halter, that\'s the camp. And I\'ve been standing behind them ever since. And people come along, and they say, "Who\'s last?" and I say, "I am," and they get in behind me. There\'s nineteen of us now.\n\nAnd yesterday I asked, only to be friendly, what they were waiting for. And he said, "We\'re not waiting."\n\nThey\'re not in the queue. They\'re not in the queue at all! We\'ve been queueing for some tents.',
    wait: 'Say "excuse me" first. I\'d feel better about it. You needn\'t wait for them to answer.',
    done: 'They\'ve gone. And we all shuffled up. It took us most of the afternoon, nobody liked to be the first to take a step.\n\nIt\'s a funny thing. There wasn\'t anything there. It was just some more ground.\n\nI\'ve had a word with the ones behind. I said that I was very sorry, I\'d led them wrong. And a lady with a goat said that it was the nicest three weeks she\'d had since her husband went ahead.\n\nThey\'ve asked if I\'d do it again.',
    goals: [hold('dry_halter', 'Dry Halter moved along')], pay: { gear: ['feet', 'legs', 'neck'] },
  },
  not_written: {
    level: 26, name: 'He Asked Me to Write It', giver: 'geese', after: ['muddy_sticks'], minLevel: 24, weight: 1.3,
    text: 'There is a gate to the southwest, on the way that I go. It was not there in the dry year, nor the one after. A man sits in it with a book. He said, "Pass." I said, "I am passing." He said that I must have one.\n\nHe asked me what I am called. I said, "Two Geese, Late." He asked me which I was. He wished to have it written down, so that he would know me the next time.\n\nI said, "But will you not remember?" And he looked at me, and he did not know what I meant.\n\nI have been through eleven times. Each time he asks me what I am called. I find that I am sorry for him. But I have cloth to sell.',
    wait: 'Tell him that it is the twelfth time. He had egg on his sleeve the fourth.',
    done: 'You have brought me the book. It is kind. I cannot read.\n\nSo many people. And he had to put them all in here, because he had nowhere else. It is quite heavy.\n\nI will give it to the singer. She will have it said to her, once, and then we can burn it.\n\nHe has gone, I think. He was thirty, and he had a cough, and he was fond of eggs. There. Now somebody has kept him.',
    goals: [hold('pass_book', 'The Pass Book closed')], pay: { gear: ['wrists', 'offhand', 'back'] },
  },
  her_green: {
    level: 27, name: 'They\'re Lying on It', giver: 'vanna', after: ['third_time'], minLevel: 25, weight: 1.4,
    text: 'Three years out of three. You know. We\'ve burnt, and we\'ve gone without, and we\'ve burnt again. And this year it\'s coming up. I\'d lie down on the ground, with my chin on it, to see it. It was as long as an eyelash!\n\nThere\'s a whole company of them camped on it. Out west. Flattened Grass, they\'ve called it. They thought that was funny.\n\nIt\'s not grass, yet. It\'s what we\'ve got. Cinders has stood here with her head over the fence for a year, and she\'s never once put a foot on it. She\'s a horse! She knows!\n\nMy husband says it\'s luck. I\'m not to answer him any more when he says that.',
    wait: 'Go round the edge. Please. If you\'ve got to fight, do it on the track.',
    done: 'It\'s all yellow. There\'s sixty squares, where the tents were, as yellow as a dog\'s tooth.\n\nI got down and had a look. And there\'s a white bit, at the bottom. And if you put your nose right on it, the white bit\'s got a green bit in.\n\nIt\'s lying down. It isn\'t dead. It\'s only lying down.\n\nCinders got over the fence. She went right out into the middle, and she stood there. She didn\'t eat any. She just stood in a square, so that nobody else could.',
    goals: [hold('flattened_grass', 'Flattened Grass cleared')], pay: { gear: ['chest', 'hands', 'neck'] },
  },
  with_one: {
    level: 27, name: 'Marit, With One', giver: 'marit', after: ['up_north'], minLevel: 25, weight: 1.5,
    text: 'Marit, with Two. No. I\'ve got to stop that.\n\nThey came for horses. "One in two," he said. He had it on a paper. And I thought, well, they can\'t do that with mine, it\'s the two of them, you don\'t halve that. And he looked at them, and he said, "There, that\'s easy, then."\n\nThis one\'s never been by himself. He\'s not eating. He keeps moving over. In the stall. To make room.\n\nThey\'ve got them down south, at the Horse Lines, in rows, by size. She\'ll be the one who\'s standing in half a space. You know why. She\'s left the other half.',
    wait: 'She\'ll come to you if you stand too close. She\'s used to it.',
    done: 'He heard her before I did. He was down the track with the gate on him. He was wearing the gate!\n\nAnd they didn\'t make a fuss. They stood there, side by side, and they both breathed out. And then she bit him.\n\nSo that\'s all right.\n\nMarit, with Two. It\'s not a bad thing to be able to say. I\'ve two sets of opinions about it, and for once it\'s the same one.',
    goals: [hold('horse_lines', 'The Horse Lines let go')], pay: { gear: ['legs', 'shoulders', 'ring'] },
  },
  inside_of_it: {
    level: 27, name: 'Look on the Inside', giver: 'tilt', after: ['by_the_ton'], minLevel: 25, weight: 1.3,
    text: 'I\'ve been getting leather cheap. I\'d a man come round, "straight from the yard", he said, half what I\'d pay in Drywell. You don\'t ask. Well, I didn\'t ask.\n\nAnd I was cutting a coat, and I turned it over. They burn the mark on the outside, the Ollen, and it goes through. You can see it from the back, like writing on a window. It was three little stones in a row. That\'s Halda\'s sister\'s lot. I\'ve had supper there.\n\nShe\'d never sell. They call them by their names.\n\nIt\'s down south, the yard. Hidescrape. I\'ve got eleven coats cut out of it. I\'ve got one on.',
    wait: 'I\'ve taken it off. I\'m cold. I\'m going to stay cold till you\'re back.',
    done: 'Were there any left standing? How many? Then somebody\'d better walk them home. In order.\n\nI went over to Drywell with what I\'d got. I\'d folded it. And I got in the queue to see her, and I stood there with it for two hours, and I thought that I\'d be sick.\n\nShe looked at it. She put her hand flat on it. She said, "That\'s Seventh. He was always in front."\n\nI\'m not to be forgiven. But she said that I could come again next week. She said that I\'d be fourth.',
    goals: [hold('hidescrape', 'Hidescrape shut')], pay: { gear: ['chest', 'back', 'waist'] },
  },
  no_stone: {
    level: 27, name: 'First, They\'ve No Stone', giver: 'halda', after: ['pushers'], minLevel: 25, weight: 1.7, hard: true,
    text: 'First, look north. Second, you\'ll have seen it. That\'s a fort. Palisade Thirty. It\'s got a number, so I went over to ask who was twenty-nine.\n\nThey didn\'t know. They\'d no stone down. They\'d come over the hill, and they\'d seen a gap, and they\'d built on it.\n\nThird. That gap was being kept. It was for the Lows, they\'ve been gone two winters, and everybody knows it\'s theirs, and everybody walks round it. You can leave a gap here for forty years. It\'s what we\'ve got instead of walls.\n\nI\'ve dealt with shoving. This isn\'t shoving. They\'ve no idea that there\'s anybody else.',
    wait: 'First, the captain. Second, the fire. If you do it the other way round he\'ll only light it again.',
    done: 'First, thank you. Second, the Lows are back.\n\nThey came up the track this morning, all seven, with a handcart. And they went and stood in the gap. There was still a post in it, and she hung her hat on that.\n\nAnd nobody\'d said a word to them. But old Bern, who\'s next behind, he moved his chair back about a foot. So that they\'d have room for the cart.\n\nThird. I had something in my eye. That\'s not on the list, I\'m just telling you.',
    goals: [hold('palisade_thirty', 'Palisade Thirty taken')], pay: { gear: ['weapon', 'chest', 'legs'], rarity: 'rare' },
  },
  all_the_same: {
    level: 28, name: 'Soup Has Had a Letter', giver: 'bettan', after: ['foals'], minLevel: 26, weight: 1.7, hard: true,
    text: 'Soup\'s had a letter. It\'s not a nice one.\n\n"Horse, brown, fifteen hands. To report to Fort Harness." They\'ve got a thing there like a long rail, and they put forty on it, side by side, and they all go when it goes. They don\'t have names on it. They have a hook.\n\nI read it to him. He\'s not said that he won\'t. He ate it.\n\nYou\'ll not find me saying that every horse here\'s a wit. But I\'ve known a good many, and there weren\'t two that you\'d mix up in the dark. And I\'ve been up to the fence there. And they\'ve all got the same face on.',
    wait: 'Undo the third one from the left first. He\'s not stupid. He\'ll do the rest.',
    done: 'They\'d forgotten how to go one at a time. They came out of there all forty in a row, with nothing holding them.\n\nSo Soup went and stood in the way. He\'s not a big horse. And they got to him, and they had to go round. Some went left, and some went right, and there was one who went over.\n\nAnd after that you couldn\'t have called them a row.\n\nThe one who went over\'s called Not Really. I didn\'t name him. He told Joren.',
    goals: [hold('fort_harness', 'Fort Harness taken')], pay: { gear: ['weapon', 'shoulders', 'hands'], rarity: 'rare' },
  },
  aged_unfit: {
    level: 29, name: 'Aged, Unfit', giver: 'kasper', after: ['up_north'], minLevel: 27, weight: 1.4,
    text: 'The Bishop\'s thirty-one. He\'s got four teeth, and he\'s not blind in the left one. He kicked a colonel last week. I\'d not say it was an accident.\n\nAnd now there\'s a paper. "Aged, unfit, to be sent to the Yard." I said, "What yard?" He said, "It\'s not wasted, you know. It holds chairs together."\n\nThey boil them.\n\nI\'ve shod half of what\'s up there. I put the same nail in, always, a bit crooked, on the off hind. I know that I\'m not a man who cries. It\'s southeast, the Glue Yard. Don\'t go in by the front, there\'s a heap. You\'re not to look for crooked nails.',
    wait: 'I\'m not worried about him. He\'s gone round behind the forge, and he\'s got his back to the wall. He\'s waiting for them.',
    done: 'Nineteen, still on their feet. There\'s not one of them under twenty-five. They came in at a walk, and they looked at everything, like old people getting off a coach.\n\nI\'ve no room for nineteen. I said so to the Bishop. He\'s not moved over. But he\'s not kicked anybody.\n\nI did go up there. I know what I said. There\'s a lot of nails.\n\nI\'ve got them in a bucket. I\'m going to make something. Not a horseshoe. A gate, I thought, that opens from the inside.',
    goals: [hold('glue_yard', 'The Glue Yard shut')], pay: { gear: ['feet', 'waist', 'trinket'] },
  },
  door_on_water: {
    level: 29, name: 'A Door on the Water', giver: 'hat', after: ['a_door'], minLevel: 27, weight: 1.7, hard: true,
    text: 'I have found a better one! This door is to the southeast, and it is as high as four of us, and there are men on top of it. And do you know what is behind it? Water!\n\nIt is the hole where we drink. We have always drunk there. It was the one place that had no owner, because everybody has to bend down.\n\nI asked if I might see it open. And he said, "It opens for those who are allowed." I have thought about it for nine days. You told me that a door is to keep out the wind.\n\nThen he is keeping it from us as if we were weather. I do not like doors any more. I should like it to be open, and then I should like it not to be there.',
    wait: 'Is it still a door, if you go through beside it? You might try that.',
    done: 'There is nothing there! There is a hole in the ground, with water in it, and one can see it from everywhere!\n\nWe all went. There were some of the Ollen, and they stood in a line, and the Tessar, and somebody from the town with a jug. And everybody bent down.\n\nI kept one plank. I have thought about what to do with it. I laid it flat, at the edge, where it is muddy.\n\nOne can stand on it. It is the best door I have ever seen.',
    goals: [hold('waterhole_fort', 'The Waterhole opened')], pay: { gear: ['weapon', 'head', 'offhand'], rarity: 'rare' },
  },
  bad_back: {
    level: 30, name: 'Can\'t Be Helped', giver: 'tolle', after: ['fell_off'], minLevel: 27, weight: 1.3,
    text: 'It\'s shut! There\'s a gate, just south of here, right across the track. Dustgate. The wagon can\'t get through. It can\'t be helped! We\'ll just have to stop here, I said, and I put my feet up. It\'s the best news I\'ve had in eleven years.\n\nAnd then I looked round. Sefa was still stood there with the rope over her shoulder. She\'d not put it down. I said, "You can put that down." She said, "I don\'t know how."\n\nThey want tuppence for each one that\'s in the boxes. "Persons, two hundred and six." She\'s got it in her apron. She\'s been saving it, for a stone for her mother.\n\nMy back\'s a lot better, as it happens.',
    wait: 'I\'d come with you. No, I would! I\'m only saying that somebody\'s got to hold the wagon.',
    done: 'It\'s open? Then we\'ll be off. Yes. No, I\'ve got it, give it here.\n\nShe didn\'t want to let go. I had to undo her fingers. And I put it over my shoulder, and I thought, that\'s not heavy. And then I leaned on it.\n\nWell! It\'s heavy.\n\nI did it as far as where the gate had been, though. There and a bit. And she walked at the side. She didn\'t know what to do with her arms. She kept picking things up off the ground, little stones, and carrying them.',
    goals: [hold('dustgate', 'Dustgate opened')], pay: { gear: ['shoulders', 'neck', 'legs'] },
  },
  two_banners: {
    level: 29, name: 'I Will Say It Exactly', giver: 'rain', ender: 'bettan', after: ['carry_one'], minLevel: 27, weight: 0.7,
    text: 'One of us carries two banners. He was called Khesh. I will say it exactly.\n\nIt was the ninth day of the short summer, nineteen years ago. A man came with an ash-grey coat. He said, "Whose river is that?" And Khesh said, "Ours." He said, "Yours?" And Khesh said, "If you like." It was a joke. Everybody was hot.\n\nAnd the man had it written down, and gave him money, and he took it. He thought that one cannot sell a river. He laughed.\n\nHe is not laughing now. He sits in the north, in the Bitter Kraal, and he cannot come home, because we would remember. Tell it to the one with Soup. They live nearest.',
    wait: 'You have left out "It was hot". It matters. He was not wicked. He was hot.',
    done: 'He sold it for a joke? That\'s not nothing.\n\nAnd they\'ve not let him up since. He\'s got their flag in the one hand, and his own in the other. I\'ve seen him. He stands on the wall there at night, and he holds them both as far apart as he can.\n\nI\'d not say that I\'m sorry for him. I\'d not say that I\'m not.\n\nSoup, we\'ll have to do something about this. No. He says after supper.',
    goals: [see('Tell Bettan, and Soup')], pay: { gear: ['ring', 'trinket'] },
  },
  they_remember: {
    level: 30, name: 'He Can\'t Go Home', giver: 'bettan', after: ['two_banners', 'all_the_same'], minLevel: 27, weight: 2.4, hard: true, group: 3,
    text: 'I\'ve been up by the Bitter Kraal. I\'d not call it a nice walk.\n\nThey\'ve got everything in there that ever ran about up here. It\'s all in rings, it\'s all facing the same way, and he\'s in the middle. Khesh. And the river comes in at one side and it goes out at the other, and it\'s got a gate at both ends.\n\nIt wasn\'t his. That\'s not the worst of it. The worst of it is that he\'s never once told anybody it was a joke.\n\nYou\'ll not manage it by yourself. I\'m not saying that you\'d do badly. Take two or three, and somebody with a loud voice. If he puts down either of those flags, let him.',
    wait: 'Soup\'s standing by the door. It\'s not that he\'s worried. He just happens to be standing by the door.',
    done: 'He put them down? Which one first?\n\nNo. Don\'t tell me. It\'s not our business. That\'s for the singer, she\'ll want to have it exactly.\n\nThe river\'s come down past the tents. It\'s as brown as tea, and it\'s got a hurdle in it. And everybody\'s stood along the bank with their horses. Nobody said that it was ours.\n\nSoup went in up to his belly. He\'s not a horse who shows his feelings. He sat down in it.',
    goals: [hold('bitter_kraal', 'The Bitter Kraal taken')], pay: { gear: ['weapon', 'chest', 'neck'], rarity: 'epic', ilvl: 31 },
  },
  first_wagon: {
    level: 30, name: 'They Were Somebody\'s Wheels', giver: 'sefa', after: ['bad_back', 'no_stone'], minLevel: 27, weight: 2.4, hard: true, group: 3,
    text: 'You\'ve seen it. Down south, past Drywell. They call it Wheelwreck. There\'s a wall round it as high as a house, and it\'s all wheels.\n\nThere were nine wagons, did you know that? When I was small. There was one for each road. You\'d meet another one, at the crossings, and everybody would stop, and you\'d go along and say good evening to each other\'s. My mother used to hold me up.\n\nWe\'re the only one left. I always thought that the others had just got tired.\n\nI know those wheels. That\'s Aunt Bren\'s, with the blue hub. I don\'t know where they put what was in the boxes. I\'ve got to know that. I can\'t take any more on, but I\'ve got to know.',
    wait: 'If you find boxes, don\'t open them. Only read me the lids.',
    done: 'All eight? In the cellar? In rows?\n\nAnd nobody\'d opened them. No. They only wanted the wheels.\n\nThat\'s eleven hundred, and there\'s one of me, and Tolle\'s back. And I sat down in the road. I didn\'t know what to do, I\'ve never not known, you just pull.\n\nAnd there\'s people coming down the track. From Drywell, in a line. And the horse people. I thought that they\'d come to look. And Halda has got a rope over her shoulder. She said, "First, which one\'s next?"',
    goals: [hold('wheelwreck', 'Wheelwreck taken')], pay: { gear: ['weapon', 'shoulders', 'back'], rarity: 'epic', ilvl: 31 },
  },
};
