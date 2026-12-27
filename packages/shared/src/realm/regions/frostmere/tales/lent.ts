import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/**
 * An army that calls itself the Host, in a country where that is somebody's name. It came, it brought nothing, and it was
 * lent a hand. What it does here, and to whom. Levels 31 to 37.
 */
export const LENT: Readonly<Record<string, TaleDraft>> = {
  one_more_lamp: {
    level: 32, name: 'One More Than There Should Be', giver: 'gudgeon', after: ['no_roof'], minLevel: 29, weight: 1.4,
    text: 'I go along the lamps at night, in my head, to get to sleep. There were two hundred and six. I know who trims each one, and if it smokes.\n\nI was at a hundred and forty, last week, and I opened my eyes. There was one more. It was up on the hill, to the northwest, and it was red.\n\nBream went up there to say good evening to it. One does. That was the Monday. He came home on the Thursday, and they had had him carrying stones. They call it the Numb Hand. They sit behind it and they look at us.\n\nI can\'t get past a hundred and forty now. Would you put it out?',
    wait: 'It isn\'t that it\'s bright. I don\'t mind bright. It\'s that nobody knows whose it is.',
    done: 'It\'s dark up there. I went out to look. There was nothing to see, and I stood there for some time and saw it.\n\nI got to two hundred and six last night. And then I thought, there\'ll be one of them who\'s got left behind. He\'ll be up on that hill without a light, and it\'s cold. So I\'ve hung a lamp at the end of the row, facing that way. One of ours.\n\nThat\'s two hundred and seven. I\'m afraid that I don\'t know who it\'s for.',
    goals: [hold('numb_hand', 'The Numb Hand put out')], pay: { gear: ['head', 'hands', 'ring'] },
  },
  didnt_fall_off: {
    level: 32, name: 'It Didn\'t Fall Off', giver: 'binder', after: ['to_elkford'], minLevel: 29, weight: 1.4,
    text: 'Everything in this shop fell off a sledge. I say so, it\'s on the sign. I\'ve never once been believed.\n\nWell, this time it didn\'t! There\'s a bar across the road, a long way northeast, up past the second lake. The Frozen Bar. And they took it off. All eleven boxes, very carefully! They gave me a hand down.\n\nAnd they\'ve a man there who writes labels. I\'ve never had a label on anything. "Nails, 40 lb. Wants sorting." It does want sorting! I\'ve been saying so for years.\n\nI\'d like my boxes back. And could you see if he\'s done the one with the string in? I\'d only like to know what he called it.',
    wait: 'Eleven. There was a twelfth, but that one really did fall off.',
    done: 'All eleven. And look! "String, various, too short." That\'s it! That\'s exactly what it is!\n\nHe came by, the label man. He\'d got his coat on inside out, and he wondered if I\'d anything in the way of work. I said that I\'d a whole shop.\n\nHe\'s been at it for two days. He\'s found a harp.\n\nOnly now people come in and they can see what things are. I\'ve sold more since Tuesday than I have since the spring. I don\'t know that I care for it.',
    goals: [hold('frozen_bar', 'The Frozen Bar lifted')], pay: { gear: ['feet', 'back', 'offhand'] },
  },
  one_blanket: {
    level: 33, name: 'I Gave Him One', giver: 'ruffe', after: ['barrel'], minLevel: 30, weight: 1.5,
    text: 'One came in. A soldier. In March. Rags on his feet.\n\nI gave him a blanket. You do.\n\nHe said thank you. And he went back up, and he told them where he\'d got it. He was only being nice.\n\nNext day there was a paper. "Blankets, as before, forty." I sent them. Then it was oil. Then it was stoves, and they took Tench\'s, with the soup on.\n\nThey\'re up the north road. A long way. Blue Toes. They\'ve got everything we have, up there, and they\'re still cold. It\'s the boots. Nobody ever sends them boots.\n\nI\'m a shopkeeper. I don\'t know what one does. Make them go home.',
    wait: 'Long road. Take a fish. Don\'t give it to anybody.',
    done: 'Gone? Good.\n\nThirty-one blankets. That\'s not bad. You can tell which were ours. They smell.\n\nHe came in again, that one. On his way south. He had Tench\'s stove on his back. The soup had set.\n\nHe put the blanket down. I said no, I\'d given him that. So he put down a penny, for the paper. He\'d been thinking about that paper the whole winter.\n\nI gave him boots. I told him, not a word to anybody.',
    goals: [hold('blue_toes', 'Blue Toes sent home')], pay: { gear: ['legs', 'shoulders', 'back'] },
  },
  by_the_day: {
    level: 34, name: 'Paid by the Day', giver: 'wenna', after: ['nineteen'], minLevel: 31, weight: 1.5,
    text: 'Stint\'s not cutting, so there\'s no work. I don\'t blame him. That\'s a hundred and forty people with nothing to do with their hands but look at them.\n\nAnd then a fellow comes round. "Sawyers, by the day." Forty of mine went. It\'s straight over the water, on the north shore, Frostsaw. They\'re taking the trees down. There weren\'t many. People up here know them by name.\n\nThey were to have their money on the Saturday. And on the Saturday he read out to them what they\'d eaten.\n\nThey owe him, now. Every day they cut, they owe him a bit more. I had to have it explained to me, it\'s that clever. Get them out of it.',
    wait: 'Watch the big blade. If it\'s humming, stand still. If it stops humming, don\'t.',
    done: 'They came round by the shore, all forty, with the long saws on their shoulders. You could hear the blades wobble.\n\nOne of them had the book. He was going to put it in the stove, and I said, no, give it here. We sat down with it, the lot of us, and did it honest. What they\'d cut, and what they\'d ate.\n\nHe owes us eleven pound four and six. I\'ve sent him the bill. I\'ve put "by the day" on it.\n\nI can count up to eight on my hands. It\'s surprising how often that\'s enough.',
    goals: [hold('frostsaw', 'Frostsaw stopped')], pay: { gear: ['chest', 'hands', 'waist'] },
  },
  red_mittens: {
    level: 34, name: 'Two Hundred and Ten, Red', giver: 'odile', after: ['thicker_quilt'], minLevel: 31, weight: 1.8, hard: true,
    text: 'My mother saw them march by in the winter with their hands in their armpits. She said, "It hurts me to look at that." She\'d got red wool in, it was cheap. Two hundred and ten pairs! She took them over to the fort herself, on the sledge. She\'s eighty-one.\n\nSo now there\'s an order. Red isn\'t allowed. And they won\'t take them off! So the captain\'s got seventeen of them stood in the yard, with nothing on their hands at all, till they say that they\'re sorry.\n\nIt\'s east, along the road. Fort Mitten. Mother\'s got her coat on. I\'ve hidden the other boot. Please go, before she finds it.',
    wait: 'She\'s found the boot. I\'ve told her it\'s for the wrong foot, and she\'s thinking about it.',
    done: 'Seventeen. They sat in the shop in a row, with their hands in a bowl of dripping, and Mother went along and counted. Every finger, out loud. They\'re all there.\n\nNot one of them had said that he was sorry. But then the last one did. He said, "I\'m sorry, missus. I\'ve lost the left one."\n\nShe\'s doing him another. It won\'t match, there\'s no red to be had. He says that he doesn\'t mind. He asked if she could make it so that people would notice.',
    goals: [hold('fort_mitten', 'Fort Mitten taken')], pay: { gear: ['chest', 'weapon', 'hands'], rarity: 'rare' },
  },
  by_the_head: {
    level: 35, name: 'Dogs, by the Head', giver: 'aldis', after: ['major'], minLevel: 32, weight: 1.4,
    text: 'There\'s a bar across the route, just north of here. Sledge Toll. The post has right of way! It says so on the sledge.\n\nHe had a list. "Sledge, one. Dogs, by the head." I said, "I\'ve no dogs." And he looked it up, and he said, "It says ten." I said that it\'s an old list. And he said, "Then where are they?"\n\nI told him. I stood there in the road, and I told him where they are.\n\nHe wrote it down. "Dogs, ten, lost, not declared." And then he charged me for them.\n\nI paid it. It\'s the post, it goes through. But I\'m not going to do that twice.',
    wait: 'I\'ve got the receipt here. I\'ve been trying to think where one files it.',
    done: 'Is it up? The bar? Right up?\n\nI\'ve been through. There and back, twice, with nothing on the sledge, and I rang the bell. That\'s not in the timetable.\n\nHis list was in the hut. He\'d only put "dogs". So I wrote them in first, all ten. Major, Biscuit, Mrs. Hall, the two Toms. It took up most of the page. And then I struck them out, one line each, with a ruler.\n\nThat\'s how it\'s done. You can\'t strike out what was never put down.',
    goals: [hold('sledge_toll', 'The bar at Sledge Toll lifted')], pay: { gear: ['feet', 'wrists', 'neck'] },
  },
  good_attendance: {
    level: 35, name: 'A Very Good Attendance', giver: 'lowe', after: ['gall'], minLevel: 32, weight: 1.5,
    text: 'I had forty on Sunday! They marched in, in step, and they took their hats off. I\'ve only the one sermon with me, it\'s about doorsteps, and I gave them all of it.\n\nThey were so attentive. They looked at the pews, and they looked at the beams. One of them had a folding rule, and he got up in the middle of it and went along the wall. I thought, well, he\'s moved.\n\nThey were measuring! They\'re from Kettle Camp, northwest of here, and it\'s for the stoves. They\'ve put us down as "Church, one, dry."\n\nI told them that it\'s somebody\'s house. They asked me if he was using it.',
    wait: 'I thought I might chain myself to the pulpit, but there\'s no chain. I\'ve tied my scarf to it.',
    done: 'Nobody at all, on Sunday. And not a board gone!\n\nI preached it anyway. I got as far as "welcome", and somebody coughed. There was one at the back. He had a folding rule sticking out of his pocket.\n\nHe wanted to know if it would be in order for him to see to the third step. It\'s an inch out. It\'s been bothering him ever since he measured it.\n\nSo that\'s one. I know it isn\'t forty. But he came in by himself, you see. Nobody was calling out the time.',
    goals: [hold('kettle_camp', 'Kettle Camp broken up')], pay: { gear: ['legs', 'head', 'trinket'] },
  },
  sixty_one_names: {
    level: 35, name: 'Before I Get to Four', giver: 'maren', after: ['mrs_purchase', 'harmonium'], minLevel: 32, weight: 1.5,
    text: 'One, two, three, four. There was a man here from the mammoth people. He put one finger on the bottom key, and he said a name to it. He was very polite about it. And then I knew what I\'d been playing on.\n\nI\'ve asked him for the others. There\'s sixty-one. He\'s told me nineteen, and I say them while I practise.\n\nAnd there\'s a place on the north shore, the Tusk Pits. They dig up the old ones, from before anybody cut names in, and they press them into buttons. For uniforms.\n\nI teach the harmonium. I\'m not a person who does things. One, two, three. Stop it for me, would you, before I get to four.',
    wait: 'I\'ve got to twenty-six. The one with the crack is called Oda.',
    done: 'I knew it had stopped. I was in the second line, and there was nothing to play against. You could hear their button press from here, did you know? It was always a little behind the beat.\n\nThe felt coats have put the old ones back in the ground. It took all day, they were so careful. And then there weren\'t any names to say. They only stood there.\n\nI\'d had the harmonium brought up on a cart. I said that I could play something. It\'s flat. Nobody minded that it was flat.',
    goals: [hold('tusk_pits', 'The Tusk Pits closed')], pay: { gear: ['shoulders', 'ring', 'neck'] },
  },
  on_the_landing: {
    level: 35, name: 'A Light on the Landing', giver: 'host', after: ['front_room'], minLevel: 32, weight: 1.4,
    text: 'There is a light on the landing. It was not I who left it.\n\nIt is very small. It is on a stick, to the southeast, and there are some of your people round it. When I get up they light it. When I sit down they put it out. I do not know why they take such an interest.\n\nI blew on it. I was careful. Three of them fell over, and one rang a bell, and now there are more sticks.\n\nI have not slept since. One cannot sleep when somebody is awake and looking at one. Would you ask them to come down, and go to bed?',
    wait: 'Do not shout at them. It is late.',
    done: 'It is dark on the stairs. I had forgotten how many stars there are.\n\nYou have brought their book. Read it to me, it is too small. "She got up. She looked at the door on the wall. She sat down."\n\nAnd the next night?\n\nAnd the next?\n\nI did not know that I do that. I thought that I looked at it now and then.',
    goals: [hold('whiteout_beacon', 'The Whiteout Beacon put out')], pay: { gear: ['head', 'wrists', 'trinket'] },
  },
  addressed: {
    level: 36, name: 'To the Host', giver: 'aldis', ender: 'host', after: ['last_post', 'front_room'], minLevel: 33, weight: 0.7,
    text: 'I\'ve nineteen letters, all for the one address. "The Host, Frostmere." They\'ve been coming since May. And there\'s only one Host that I ever heard of, and she lives up the stairs.\n\nSo that\'s where I took them. I put them on the step. And she sent for me! Well, a hand came out. She can\'t read them, they\'re too small. She\'d thought that they were seeds.\n\nNow, I deliver. I\'m not to read aloud, it\'s in the regulations, under "singing". But you could. The twentieth came this morning. It\'s marked "urgent". They\'re all marked that. Take it up to her, and read her the lot.',
    wait: 'Say "post" when you go in. She likes that. She says it back.',
    done: '"Send four hundred beds." "Send oil." "Send another giant. The first is slow."\n\nThey write this to me? And at the bottom it says who has written it. It says, "the Host".\n\nBut that is I.\n\nThey came, and they did not bring anything, and they took the beds. There is a word for that. It is not "host". It is not "guest" either.\n\nOne of them was here in the spring. He asked if I could lend them a hand with a wall. One says yes to that. So I lent them Hrold.',
    goals: [see('Read her the letters')], pay: { gear: ['ring', 'neck'] },
  },
  a_door_on: {
    level: 37, name: 'It\'s Got a Door On', giver: 'thole', after: ['the_list'], minLevel: 34, weight: 1.8, hard: true,
    text: 'It\'s got a door on! That fort of theirs, just north, by the water. The Icehouse. Oak, with iron on, and a bolt like my arm. It\'s the only door for forty miles!\n\nI went over, only to look. I stood there the whole afternoon. And at six o\'clock a man came and shut it.\n\nYou\'ve no idea. It goes "thunk", and then there\'s a sort of a click. I had to sit down.\n\nAnd then I heard them, behind it. They\'ve people in there. They\'ve got the baker, it was over a loaf. And I thought, sixteen years, and I never once shut mine on anybody. That isn\'t what it\'s for!\n\nI want that open. I\'m saying so. Me.',
    wait: 'I\'ll stand here. If they come out this way I\'ll say "halt". I\'ve never had to mean it.',
    done: 'Wide open. They came out past me, eleven of them, and I stood there, and I said, "Mind the step." I\'ve been waiting since April to say that.\n\nAnd then there was only me and the door. There was nobody looking. So I shut it.\n\nThunk. Click.\n\nAnd then I opened it again. I\'ve put a brick there, to hold it. It\'s a good door. There was never anything wrong with the door.',
    goals: [hold('icehouse_fort', 'The Icehouse opened')], pay: { gear: ['weapon', 'legs', 'offhand'], rarity: 'rare' },
  },
  one_shovel: {
    level: 37, name: 'Reed, One Shovel', giver: 'constant', after: ['see_to_stove'], minLevel: 34, weight: 1.5,
    text: 'I\'ve joined up. That is, I haven\'t. A man came, and he said, "Can you dig?" And I said yes, and my wife said, "He can\'t," and then I thought, can I?\n\nSo I went to see. It\'s out east, Shovel Camp. They dig the snow off the road, and then it snows. I was there for a morning. And I said that I\'d just go home and see to the stove. And they laughed, and I went! Nobody had ever tried that. They\'d been told they couldn\'t.\n\nThere\'s two hundred of them there yet. I\'ve walked to the bridge and back nine times.\n\nSomebody ought to do something. I\'m quite certain of it. I\'ve never been certain before. It\'s horrible.',
    wait: 'I\'ll wait here. Or I\'ll come. No. I\'ll wait here.',
    done: 'They\'ve gone home? They just put them down, and went?\n\nI told my wife that I\'d started that. She said, "You went to see to the stove." And I said, yes! That\'s how it\'s done! You say that you\'ve something to see to, and you go and see to it.\n\nThey\'ve left all the shovels, standing up in the snow. Two hundred. It looks like people.\n\nI\'ve brought one back. We\'ll want it, if we stay. If we go we\'ll want it more.',
    goals: [hold('shovel_camp', 'Shovel Camp sent home')], pay: { gear: ['shoulders', 'waist', 'back'] },
  },
  lent: {
    level: 37, name: 'Lent, Not Given', giver: 'host', after: ['addressed', 'on_the_landing'], minLevel: 34, weight: 2.4, hard: true, group: 3,
    text: 'Hrold is my sister\'s boy. He is not clever. He is very good with stones.\n\nI said to them, "He is lent." I said it twice. They were to bring him back when the wall was up. It is called Rimewall, it is to the southwest, and it is finished. He is still there. They have given him an axe, and a chair. They have told him that he is a lord. He has always believed what one tells him.\n\nHe had ten fingers when he went.\n\nThey will not send him home, and he will not want to come. He is proud of the chair. Take your friends. You will have to hit him quite hard. He will not mind it afterwards.',
    wait: 'Do not sit in the chair. He is particular about the chair.',
    done: 'He came up the stairs this morning, with his hat in his hand, and a great lump on his head. He is very proud of the lump. He says that it was you, and that you are no bigger than a boot.\n\nI counted them. Nine.\n\nHe asked if the wall may stay. It is a good wall. I said that it must have a door in it, then. He had not thought of that. He has gone down again to make one.\n\nI said, only until supper. He said, "As you like."',
    goals: [hold('rimewall', 'Rimewall taken')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 38 },
  },
};
