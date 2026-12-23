import { use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/** An army that has found out how to save on dinner, and what that is like for the neighbours. Levels 37 to 42. */
export const RATIONS: Readonly<Record<string, TaleDraft>> = {
  returned: {
    level: 37, name: 'Returned to Owner', giver: 'goose', after: ['due_at_eight'], weight: 1.4,
    text: 'Somebody\'s sent me a receipt. I like a receipt. I\'ve got eleven hundred of them. But I\'ve got to have sent something first!\n\n"Received from Whitefall. Old soldiers, sixty."\n\nThat\'s the first ones. That\'s the ones who marched in. They\'re buried to the southwest, standing up, in file, so that they\'d be ready. And that lot have opened a quarry on them. The Grave Quarry, it says so on the heading. They haven\'t even troubled to think of another name.\n\nI never signed those out! I\'d have known. Go and get them back. And don\'t you put your name to anything.',
    wait: 'If they want it in triplicate, take all three.',
    done: 'All sixty? In the right order?\n\nYou can tell by the boots. We put them back, and old Thursday called the roll, and there\'s some who say that they were answered. I didn\'t hear it. I wrote it down, though.\n\nI\'ve cancelled the receipt. I\'ve got a stamp for it, "Returned to Owner". I\'ve had it all my life and I\'d never had it out of the box. It\'s got a little bird on it. I don\'t know why it should have a bird.',
    goals: [hold('grave_quarry', 'The Grave Quarry shut')], pay: { gear: ['chest', 'waist', 'ring'] },
  },
  stand_relieved: {
    level: 38, name: 'I Don\'t Think We\'ve Got One', giver: 'turnip', after: ['turned_out'], minLevel: 36, weight: 1.4,
    text: 'It\'s nothing to do with me. I\'m off duty. But there\'s a picket out to the west, that lot\'s. Thirty men. They were posted there two winters ago, and nobody\'s been to relieve them, and nobody\'s told them to come in.\n\nI hear them at night. They challenge each other. "Halt, who goes there?" "It\'s me, Dennis." "Password?" And then there\'s a long wait. And somebody says, "I don\'t think that we\'ve got one, Dennis."\n\nI can\'t sleep. I\'m Relief. It\'s what we\'re for!\n\nThey\'ll fight you, they\'ve been told to. But knock them down kindly.',
    wait: 'I\'ve got the soup on. I\'ve done it for thirty-one. You never know, there might be a corporal.',
    done: 'They came in on the stroke of ten. In step, more or less.\n\nI said, "I relieve you." I know that I\'m only the inn, but somebody\'d got to. And their sergeant stood there with his mouth open. He couldn\'t do the other half. He\'d never been told that there was one.\n\nIt was Dennis who said it. "I stand relieved."\n\nHe\'s had four bowls. He wants to know what you have to do to get a name like Turnip.',
    goals: [hold('forgotten_picket', 'The Forgotten Picket relieved')], pay: { gear: ['legs', 'wrists', 'back'] },
  },
  presently: {
    level: 39, name: 'It\'s Presently Now', giver: 'yarrow', after: ['transferred', 'fill_in'], minLevel: 37, weight: 1.8, hard: true,
    text: 'They wrote home. All of them. We used to give the letters to the Captain on a Sunday. And we\'d say, "When will they go, sir?" You know what he said.\n\nThere\'s a crate. It\'s in the fort, Fort Hoarfrost, south of here. It\'s under his desk, and he puts his feet on it. Four hundred men, two years. Sabeth says that he never even opened them to see what was in them. I\'d sooner he had. I\'d sooner that somebody\'d read them.\n\nI\'ve put down the shovel, and I said I\'d not pick up anything else. But I lay awake all night thinking about his feet.\n\nWe\'ll come as far as the ditch. I can\'t ask more of them.',
    wait: 'It\'s got "Biscuits" on the side. They never sent us any biscuits.',
    done: 'It took four of us to carry it. There\'s eleven hundred.\n\nI don\'t know who you\'d send them to now. People move. So we sat round the fire, and we opened one. It was Tobias. "Dear Mum, the food is all right." And nobody laughed. We all knew what the food was.\n\nWe\'re doing one every night. Finch does the voices.\n\nThere\'s a lot of them who say that they\'ll be home presently. Well. It\'s presently now.',
    goals: [hold('fort_hoarfrost', 'Fort Hoarfrost taken')], pay: { gear: ['weapon', 'chest', 'head'], rarity: 'rare' },
  },
  by_the_ledge: {
    level: 39, name: 'The Dog Won\'t Go Past It', giver: 'orrin', after: ['expected'], minLevel: 36, weight: 1.4,
    text: 'The dog won\'t go up the road! He\'s forty times great-grandson to the King\'s own, that dog, and he sat down and he howled at it.\n\nThere\'s a crack in the ice, just northeast. Everybody knows it, you go round by the flags. And that lot have moved the flags! They\'ve put up a gate at the one place where you can get across, the Crevasse Gate, and they charge you for it. And if you don\'t care to pay they say, "There\'s a way round, just there." And they point.\n\nHe\'s got a good ear, my dog. I put my head over the edge. There\'s somebody down there. He\'s singing. He says he\'s quite all right, he\'s got a ledge.',
    wait: 'He\'s got as far as the ninth verse. You can hear it from the yard when the wind\'s right.',
    done: 'That\'s the carter, and the carter\'s lad, and a gentleman in brushes! They\'d been on that ledge for three days with a box of candles and a ham. They\'d got up a choir.\n\nThey\'re in the back room. I\'ve put them by the fire, and they won\'t stop. I\'ve had "The Bold Carter" since four o\'clock.\n\nI\'ve put the flags back. The dog showed me. He went along the edge, and he sat down at each place, just so. He\'s not mine, you know, really. He\'s the King\'s. I only take him round.',
    goals: [hold('crevasse_gate', 'The Crevasse Gate taken down')], pay: { gear: ['feet', 'waist', 'offhand'] },
  },
  minus_sixpence: {
    level: 39, name: 'Minus Sixpence', giver: 'sill', after: ['please_sign'], minLevel: 37, weight: 1.4,
    text: 'They have taken our name. I do not think that they know.\n\nIt is what we say, for what he owes us. "The king\'s arrears." My mother said it when there was no supper. And now there is a bar across the road, south of here, and it is painted on a board. "The King\'s Arrears. Pay Here." I was so glad. I thought, at last, there is an office!\n\nI took the book. I said, "I have come about the arrears." He said, "Sixpence." I said, "No, it is you who." He said, "Sixpence."\n\nI paid it. So for nine hundred years of snow we have now had minus sixpence. My uncle must not hear of it.',
    wait: 'I have not entered it. I do not know which side of the page it goes on.',
    done: 'You have brought a box. What is in it?\n\nIt is sixpences. There are so many. This is not from him. This is from people who went by on the road. I cannot take money for snow from somebody who has not ordered any.\n\nI have put the box beside the road, with a card on it. "Please take what is yours."\n\nThey have been so honest! It is empty, and there is one sixpence left. I believe that it is mine.',
    goals: [hold('kings_arrears', 'The King\'s Arrears closed')], pay: { gear: ['hands', 'neck', 'shoulders'] },
  },
  born_in_a_barn: {
    level: 39, name: 'Were You Born in a Barn?', giver: 'merrily', after: ['both_names'], minLevel: 37, weight: 1.5,
    text: 'You\'d have liked Nan. She kept the ferry house, and she\'d never let anybody pay. I\'ve had her for three years, I asked for her again. You get used to a person.\n\nAnd I went up to the Rows this morning to tell her about the pipe. And there\'s a hole.\n\nThey\'ve a camp southeast of here, Ice Cellar. They keep them there on shelves till there\'s a wagonload. So that they won\'t spoil! And she hated the cold. She\'d have every door in the place shut. "Were you born in a barn?" she\'d say. I say it now, and I look round, and it\'s her.\n\nI can\'t be her if I don\'t know where she is. I don\'t know how to stand.',
    wait: 'I\'ve kept her chair. Somebody went to sit in it, and I made a noise.',
    done: 'There she is. She\'s no weight at all.\n\nI\'ve got her by the stove. It\'s only for the one evening, Tib says that it isn\'t regular. And I sat down across from her. I didn\'t do the voice. It\'d have been rude, with her there.\n\nSo we just sat. And it was nice. And then somebody came in, and he left the door open behind him.\n\nAnd I swear to you that I never opened my mouth.',
    goals: [hold('ice_cellar_camp', 'Ice Cellar Camp broken up')], pay: { gear: ['chest', 'head', 'trinket'] },
  },
  am_i_very_late: {
    level: 39, name: 'Am I Very Late?', giver: 'bram', minLevel: 37, weight: 1.4,
    text: 'Laugh if you want to. I sell seals. I don\'t see things.\n\nThere\'s that Pale Lantern, northeast, up on its pole. They lit it in the autumn. And every night about nine there\'s a lady comes up to it, over the snow, in dancing shoes. And she says, "Am I very late?" And that lot fall about! They say, "You\'ve missed the soup, darling." And she says, "Oh dear," ever so nicely, and she goes away again.\n\nShe\'s looking for a light, you see. Somebody ought to have put one out for her, that first night, and nobody did. And now there\'s one, and it\'s the wrong one.\n\nI\'d put it out myself, only I\'ve a bad shoulder, and I\'m frightened.',
    wait: 'She\'s got no coat on. That\'s what gets me. She never says that she\'s cold.',
    done: 'It\'s out? And did she come?\n\nI went up there. I took the lamp off the sledge, I\'m not saying why. I stood about where the pole was, and I felt a fool. And round about nine there she is. "Am I very late?"\n\nAnd I said, "No, ma\'am. They\'re waiting for you." I don\'t know what made me. I never tell anybody anything, I say, "That\'s fourpence."\n\nShe said thank you. She asked me what my name was. And I told her! Nobody up here knows that.',
    goals: [hold('pale_lantern', 'The Pale Lantern put out')], pay: { gear: ['back', 'ring', 'trinket'] },
  },
  only_the_knee: {
    level: 40, name: 'It Was a Very Unusual Knee', giver: 'wat', after: ['both_names'], minLevel: 38, weight: 1.4,
    text: 'It\'s Wat\'s knee. I\'ve had it since March. It\'s a right nuisance on the steps. And on Tuesday I got out of bed, and it was gone.\n\nYou\'d think I\'d be pleased! I went down those steps like a boy. And I got to the bottom, and I thought, hold on. Where is he?\n\nThey\'ve a works, a long way east, the Knucklebone. It\'s dice, and buttons, and those little things that go on umbrellas. They don\'t want the whole of you, they only want the good bits. And that was a very unusual knee. He\'d broken it twice.\n\nIt\'s my year! I signed for him. I can\'t hand him back in the spring with bits off.',
    wait: 'I did a cartwheel yesterday. I felt terrible about it.',
    done: 'Is that it? Give it here. Oh, you beauty. That\'s got a point on it like a hat.\n\nThey\'d drilled it. They\'d got it down as a coat peg.\n\nI\'ve put it in with him. I told him all about it, I thought that he\'d want to know. And I walked home, and I came to the steps.\n\nOw!\n\nOw. Oh, that\'s better. No, you don\'t understand. That\'s him. That\'s old Wat!',
    goals: [hold('knucklebone_works', 'The Knucklebone Works stopped')], pay: { gear: ['legs', 'hands', 'neck'] },
  },
  white_as_a_plate: {
    level: 41, name: 'As White as a Plate', giver: 'finch', after: ['presently'], minLevel: 38, weight: 1.4,
    text: 'We do it at night. That\'s the whole point of it. There\'s a bit of star, and you can hear the others, and nobody\'s got to look at anybody.\n\nAnd now they\'ve got a light. It\'s just north, right on the edge, the Sea Ice Beacon. They turn it on the holes. And you\'re stood there with a shovel, as white as a plate, and there\'s your shadow, it\'s forty foot long.\n\nThey don\'t shoot. They put it on you, and they leave it on you. You can hear them laughing.\n\nI don\'t mind getting shot at. I can\'t do it with somebody looking. That\'s how they used to count us.',
    wait: 'I did half a one last night with my eyes shut. I think that it was the wrong half.',
    done: 'There. That\'s a proper dark. You can hear your own ears.\n\nI was out there last night, I\'d got my shovel in, and there was somebody next to me going at it as well. I could hear him breathing. I said, "Is that you, Yarrow?" And he said, "No. I was on the light."\n\nThat\'s all that he said. We did the whole of number ninety-one. He isn\'t very good.\n\nI gave him the soft side.',
    goals: [hold('sea_ice_beacon', 'The Sea Ice Beacon put out')], pay: { gear: ['wrists', 'shoulders', 'offhand'] },
  },
  problem: {
    level: 41, name: 'He\'s Always Been a Problem', giver: 'hanneke', after: ['they_keep_stopping'], minLevel: 38, weight: 1.8, hard: true,
    text: 'They\'ve had my dogs! Eleven of them! I was out on the ice, and I came back, and there\'s a bit of paper on the stake. "Dogs, draught, eleven. Palisade Sixty."\n\nIt\'s just south, you can see it from here. You can hear it! That\'s Button. That\'s Two Suppers. Lady doesn\'t bark, she sighs.\n\nThey\'ve given them numbers. They\'ve got them on one long chain, in order of size! You can\'t put Two Suppers behind Lady. There\'s things between those two that you don\'t know about.\n\nI\'d walk up there and whistle, and I\'d get shot. So I\'m asking you. Get me the gate open, and I\'ll do the whistling.',
    wait: 'That\'s four of them started. When Problem joins in you\'ll know about it.',
    done: 'Did you see them go? Straight across the parade ground on a sixty-foot chain, with a captain on the end of it!\n\nIt was Problem who\'d got the bolt out of the wall. For six years I\'ve had people tell me that I ought to be rid of that dog.\n\nThey\'d been fed, I\'ll say that. There was some lad who\'d given them all names. He\'d got every one of them wrong. He\'d called Lady "Fred".\n\nHe\'s over there. He came along with the chain. I\'ve told him that he can start with the harness.',
    goals: [hold('palisade_sixty', 'Palisade Sixty taken')], pay: { gear: ['weapon', 'legs', 'feet'], rarity: 'rare' },
  },
  borrowed: {
    level: 41, name: 'They Don\'t Have to Match', giver: 'halloran', minLevel: 39, weight: 1.4,
    text: 'I\'m only the carrier. I was told four hundred chairs, and they needn\'t match. I\'ve been to every village this side of the Cinderlands. People just let you have them, if you\'ve got the coat on.\n\nThey\'re all out there now, to the north, in rows. And last night I saw ours. It\'s got a burn on the arm. I\'d carried it out past my own mother, and I\'d put it on the sheet as "one, oak".\n\nThere\'s generally a name underneath. Would you turn six of them over, and see whose they are? And there\'s diggers walking about. They never sit! There\'s a folding one on the cart. If you knock one of them down, put him on it for a minute.',
    wait: 'I\'ve got the sheet here. "One, pine." "One, pine." "One, small."',
    done: '"Ours." "Dad\'s. Don\'t." "Bess is four and this is my chair."\n\nNo, don\'t read me any more. Go on. Read me another one.\n\n"Halloran may stand." That\'s my sister! She\'d have been six!\n\nI\'ve turned the cart round. It\'ll take me till the summer after next. I\'ve got to knock at every single door, and say what it is that I\'ve got, and they\'ll look at me. Well. They can look. I\'m going to take the coat off first.',
    goals: [use('borrowed_chair', 6, 'Chairs turned over', 'other_table'), useOn('Folding Chair', 'Getting him to sit', 'dead', 'no_rations', 5, 'Diggers sat down', 'other_table')], pay: { gear: ['waist', 'head', 'shoulders'] },
  },
  on_the_list: {
    level: 42, name: 'His Dinner Is Ready', giver: 'josse', after: ['signed_pell', 'borrowed'], minLevel: 39, weight: 2.4, hard: true, group: 3,
    text: 'I know where he is. It\'s the Court of Shovels, east of here. And he\'s laid a table.\n\nHe\'s got four hundred men who don\'t eat, and he\'s so proud of them. And he\'s heard that there\'s another four hundred, under the ice, who have never once asked for their supper. And they\'ll do as they\'re told by whoever\'s in the big chair. So he\'s sent for the chair.\n\nHe isn\'t wicked! He thinks that he\'s saving.\n\nTake your friends. I\'ll come as far as the door. He\'ll read out what you\'re entitled to, and then he\'ll take it off you. And when he does, you tell him that his dinner\'s ready. Somebody should have.',
    wait: 'I\'ve made it. It\'s only stew. I haven\'t had any. I keep on putting the spoon down.',
    done: 'He stopped? When you said it?\n\nHe\'d got his pencil up. He said, "Whose?" And I said, "Yours, Edmund." I\'d got it with me, under a cloth.\n\nHe looked at it. And then he looked round at all of them, and he said, "After the men."\n\nSo we went down the rows. It was Nan\'s recipe. They couldn\'t eat it, of course. But they sat down. And then he did.\n\nI went out there this morning, and I put my arm down. He\'s in.',
    goals: [hold('court_of_shovels', 'The Court of Shovels risen')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 43 },
  },
};
