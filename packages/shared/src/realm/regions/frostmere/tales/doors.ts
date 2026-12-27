import { collect, defend, escort, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Every door in Hearthmere is gone, and somebody has packed them in straw. Levels 30 to 33. */
export const DOORS: Readonly<Record<string, TaleDraft>> = {
  arrivals: {
    level: 30, name: 'Halt, Who Goes There', giver: 'thole', ender: 'cordula', weight: 0.4,
    text: 'Halt. Who goes there?\n\nSorry. I\'m the doorkeeper. Sixteen years I\'ve stood here, and in April somebody took the door. I was leaning on it.\n\nYou\'ll want the Housekeeper, that\'s what we call whoever runs the place. Cordula Frane, at the hall. Don\'t knock. People will try, and then they stand there with their hand up, and it\'s embarrassing for everybody.',
    wait: 'It\'s the hall with a carpet hanging in front of it.',
    done: 'You came in without knocking. Thank you. The last one knocked on the wall.\n\nSo. First, it\'s every door in Hearthmere, down to the hen houses. Second, nobody has seen who. Third, that\'s what I say in public, and in here I\'ll tell you that the footprint on my step was as long as I am.',
    goals: [see('Speak with the Housekeeper')],
  },
  bare_frames: {
    level: 30, name: 'Which Side the Hinge Was', giver: 'emmot', after: ['arrivals'],
    text: 'Four hundred and twelve doors! In one spring! I\'ve taken on two lads and a cousin. My father had this shop forty years and thought a wedding chest was a good week.\n\nI feel terrible, of course.\n\nBut I can\'t hang a door on a guess, and nobody will go out to measure the farms. They\'re in the Draughts, just south, that\'s not its name, that\'s what it\'s become. Take my rule and do six frames. Width, height, and which side the hinge was.',
    wait: 'Width first. If you put it the other way round I\'ll make you a very good table.',
    done: 'Good clear figures. And you\'ve written "screws on the sill" here. And here. On all of them?\n\nIn a row. Somebody with hands the size of a hearthrug undid eighteen little brass screws, and laid them out on the windowsill where one would find them.\n\nI\'ve been robbed twice in my life. They never once left me the screws.',
    goals: [use('bare_frame', 6, 'Frames measured', 'draughts')], pay: { gear: ['hands', 'waist'] },
  },
  wolves_in: {
    level: 30, name: 'By the Stove', giver: 'cordula', after: ['arrivals'],
    text: 'A wolf doesn\'t come into a house. It\'s the door it minds, it thinks of the door as somebody. Last week the Ambles woke up and there were three of them lying by the stove. They\'d only come in where it was warm, and then the baby cried.\n\nBy Sunday it was seven. Put down eight of them for me, out in the Draughts, and light a fire where there\'s nobody home. Four hearths would do. A fire\'s nearly a door.',
    wait: 'Wolves and hearths. I don\'t mind about the order.',
    done: 'I slept last night. I\'ve a wardrobe that I push across the gap, with a saucepan on top of it, and I lay there and listened to nothing at all.\n\nThe Ambles have gone, though. They put everything on a sledge and said it was only until there was a door. That\'s the ninth family. They all say only until.',
    goals: [kill('shore_wolf', 8, 'Shore wolves slain', 'draughts'), use('cold_hearth', 4, 'Hearths lit', 'draughts')], pay: { gear: ['legs', 'chest'] },
  },
  thicker_quilt: {
    level: 30, name: 'A Thicker Quilt', giver: 'odile', after: ['arrivals'],
    text: 'A quilt isn\'t a door. I tell them so when I sell it to them. It keeps the light out, and it keeps your neighbour\'s opinions out if he has a soft voice. Wind walks straight through.\n\nBristle, though. You pack it with rime hog, a hand deep, and it hangs like a board, and it smells so bad that nothing with a nose will come near. I\'ve got the cloth, I\'ve got the thread, and I\'ve got a waiting list with my own mother on it. Six good bundles.',
    wait: 'Off the shoulder, where it\'s thickest. Not the belly, that\'s cushions.',
    done: 'Phew. Yes, that\'s it. Stand over there with it. No, over there.\n\nMother\'s had the first one. She says it\'s like sharing a room with my father. She was crying, I think with the smell, but she won\'t send it back.',
    goals: [collect('rime_hog', 6, 'Bundles of bristle', 'draughts', 0.6)], pay: { gear: ['back', 'head'] },
  },
  to_elkford: {
    level: 31, name: 'Nine Words', giver: 'cordula', ender: 'tilda', after: ['wolves_in', 'bare_frames'], weight: 0.4,
    text: 'Read that. It\'s from the head porter at Elkford, on the back of a weighbill. "Found your doors. Come and look. Bring somebody tall."\n\nThat\'s all of it. I\'ve looked for the joke. Tilda Hundredweight hasn\'t made one since I\'ve known her.\n\nEast along the road and over the bridge. I\'d go myself, but I can\'t leave the house open.',
    wait: 'She\'ll tell you what you weigh. Let her.',
    done: 'Eleven stone nine, with the boots. Don\'t tell me I\'m wrong.\n\nYou\'re not very tall. Never mind, it was so that you could see over. It\'s all down there on the grass. Not only the doors. I\'ve carried for thirty years, and I walked round that lot twice, and then I took my cap off.',
    goals: [see('Speak with Tilda Hundredweight')],
  },
  see_to_stove: {
    level: 31, name: 'See to the Stove', giver: 'constant', ender: 'cordula', after: ['to_elkford'],
    text: 'We\'re leaving. That is, we left, on Monday, and got as far as this. My wife says we should go on, and I said so too, until she said it, and now I think we ought to go back and see to the stove. She thought that as well, until I did.\n\nI\'d know better if I were standing in the kitchen. Would you walk back with me? She\'ll stop here with the sledge. That way one of us will be right.',
    wait: 'I\'m coming. I only want to look back once. No, I\'ve done it. No.',
    done: 'That\'s Constant Reed, sweeping. He\'s left us three times since April, and every time he gets as far as Elkford and remembers the stove.\n\nI used to laugh. But he\'s the only one who has ever come back at all, and I\'ve a bag packed myself. It\'s under the desk. I\'d be glad if you hadn\'t heard that.',
    goals: [escort('constant', 'hearthmere', [['shore_wolf', 'shore_wolf'], ['gut_crow', 'gut_crow'], ['rime_hog']], 31, 'Constant Reed walked home', 'That\'s our house. It looks just as it did, only you can see right in, as far as the chair. I thought I\'d feel something, and then I\'d know. I just feel like sweeping up.')], pay: { gear: ['feet', 'wrists'] },
  },
  the_stacks: {
    level: 31, name: 'Straw Between', giver: 'tilda', after: ['to_elkford'],
    text: 'I\'ll say it plain. Somebody has brought half of Hearthmere down here and put it on the grass. Beds, churns, a font. Each house by itself, with a path between so that one can get at it. I couldn\'t have done it better. I couldn\'t have done it.\n\nWalk in among it and have a look. Then get me six of the tags, off different stacks, they\'re knotted string. Whoever put them there is still about. They\'re big, and they\'re very particular about people touching things.',
    wait: 'Take the string off gently. Whoever tied that meant it to stay tied.',
    done: 'Heavy at the bottom. The glass in the middle of the bedding. And on top of each one, where you\'d have it first when you got wherever it was, a box with the children\'s things.\n\nI\'ve known thieves. I\'ve known removers, God help me. A thief packs for himself. Whoever did this packed for them.',
    goals: [[explore('stacks', 'In among the stacks', { r: 30 })], [use('packing_tag', 6, 'Tags untied', 'stacks')]], pay: { gear: ['shoulders', 'back'] },
  },
  harmonium: {
    level: 32, name: 'Sixty-One Keys', giver: 'maren', after: ['the_stacks'], weight: 1.2,
    text: 'One, two, three, four. That\'s how long it takes me to lose my temper, so I\'ll be quick. They\'ve taken my harmonium. Sixty-one keys, two stops, and it came over the pass on an elk.\n\nIt\'s among the stacks with a blanket round it. You can\'t carry it and neither can I. But if somebody sat down and played, I\'d hear it from the bridge, and I\'d know if they\'ve cracked the bellows.\n\nPlay anything. I should think they\'ll come when they hear it. I should think they\'ll want it to stop.',
    wait: 'Both feet on the pedals, and keep going. It\'s the stopping that sounds bad.',
    done: 'It\'s flat. It was flat before. I was worried they\'d mended it.\n\nThere was one of the big ones there at the end. Tilda had the glass on him. She says he didn\'t go for you till the second verse. Before that he stood behind the doors with his head on one side.\n\nI could feel it in the bridge. One, two, three, four. He was tapping his foot.',
    goals: [defend('harmonium', [['gut_crow', 'gut_crow'], ['shore_wolf', 'shore_wolf', 'shore_wolf'], ['house_porter']], 32, 'The harmonium played', 'stacks')], pay: { gear: ['neck', 'offhand'] },
  },
  dish_boy: {
    level: 33, name: 'Breakages', giver: 'tilda', after: ['the_stacks'], hard: true, weight: 1.6,
    text: 'There\'s one who doesn\'t pack. A young one. He came through last night and walked over two stacks for the noise of it, and he took the spoons out of all the rest. In a sack. He was chewing one.\n\nThe others don\'t like him either. I saw one of them clip him round the ear, and it knocked a tree down.\n\nHe\'s sitting out there with his sack. He throws plates, and he isn\'t aiming, which is worse. Get it back for me. There are people with nothing left to eat with but a knife.',
    wait: 'Follow the broken crockery.',
    done: 'Four hundred and odd. He\'d sucked them clean, I\'ll say that for him.\n\nNow come and see this. You know he trod on Rafe Binder\'s cart. This morning it was back on its wheels, mended, with wooden pegs, and on the seat there was a lump of silver as big as a loaf. No note.\n\nI know what that is. I\'ve paid it often enough. That\'s breakages.',
    goals: [kill('dish_boy', 1, 'The Dish-Boy sent home', 'stacks')], pay: { gear: ['weapon', 'legs', 'trinket'], rarity: 'rare' },
  },
  the_list: {
    level: 33, name: 'The Other End of the String', giver: 'tilda', ender: 'speaker', after: ['dish_boy'],
    text: 'It\'s the string I can\'t leave alone. Every stack\'s got a tag, and the big ones have got the rest of it. A long cord on the belt, all knots. That\'s a packing list. I\'d know one in the dark.\n\nI can\'t read it. But there\'s a woman of the mammoth people who sells felt on the market at Hearthmere, Sool\'s Second, and she reads knots. Get me three cords off the porters. You\'ll have to knock them down for it. I\'m sorry about that. I\'ve come to think rather highly of them.',
    wait: 'On the belt, at the back. Mind the hands.',
    done: 'Give it here. Door. Door. Door with a hole for a cat. Bed, child, "too short soon". They\'re very thorough.\n\nThis big knot at the top is on all three. It isn\'t the one for stealing. They have one, it\'s the same as their word for mice. This one means "for the journey".\n\nThey think you\'re leaving. They\'ve been carrying your things to the door for you.',
    goals: [collect('house_porter', 3, 'Packing cords', 'stacks', 0.7)], pay: { gear: ['chest', 'ring'] }, weight: 1.2,
  },
  only_until: {
    level: 36, name: 'Only Until', giver: 'cordula', after: ['the_list', 'place_cards'], weight: 1.3,
    text: 'First. Nine families have left us since April. They all said it was only until there was a door. Second, I wrote to Tilda to ask how they\'d looked when they went over the bridge. She weighs everybody.\n\nShe\'s only weighed three of them.\n\nI haven\'t told anybody the third thing. You\'ve been up to the edge of that kettle. You said that they had cupboards standing about up there, with a latch on the outside. I don\'t want to know what you think. I want you to go and open them.',
    wait: 'All of them. If one\'s empty, open it anyway.',
    done: 'The Ambles are in my office, wrapped in the carpet. Twenty-six people, and not a scratch on anybody.\n\nThey say they were very well looked after. Dumplings, four times a day. Whenever they put the spoon down, somebody enormous would look in and ask if they\'d like some more. The baby has gained half a stone.\n\nMrs Amble keeps saying how kind they were. Nobody here has had the heart to tell her.',
    goals: [use('pot_cupboard', 6, 'Cupboards opened', 'kettle_rim')], pay: { gear: ['chest', 'hands', 'shoulders'] },
  },
};
