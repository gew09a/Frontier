import { find } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Is it cold up there? Out to the places of Frostmere that nobody had been sent to, for somebody who would like to know. Levels 33 to 36. */
export const WARM: Readonly<Record<string, TaleDraft>> = {
  hand_to_his_head: {
    level: 35, name: 'He Put His Hand to His Head', giver: 'host', after: ['front_room'], minLevel: 32, weight: 1.5,
    text: 'I met one of them on the path. It was in the west, two months ago, or three. He stopped, and he put his hand to his head, like that. I said, "Good evening." He did not answer. I thought that he was thinking. I do not like to hurry people.\n\nThis morning I could still see him from the stairs. He is still thinking.\n\nWill you see if he has finished? And in the east there is a bell on a post, and I am told that my name is beside it. I have never had a bell. There is a plant on the way there with white lace on. I have walked round it for three hundred winters. See if they have stepped on it.',
    wait: 'If he says something, do not interrupt him. It will have taken him a long time.',
    done: 'He had a letter? "Is it cold up there?"\n\nOh. He was cold. And I stood there and talked to him about the evening.\n\nI have had him brought in. He is on the bench by the big fire, with his hand up. It may be that he will put it down. I have known that to happen, with ice. One must not count on it.\n\nAnd the board says that the bell is only for me, and not for sheep. That was kind of somebody. I will ring it, if he wakes.',
    goals: [find('courier_1', 'The one who is still thinking'), find('herb_2', 'The plant with white lace on'), find('bell_1', 'The bell with a name on')], pay: { gear: ['neck', 'back', 'trinket'] },
  },
  not_the_bridge: {
    level: 36, name: 'He\'ll Know If You Make It Up', giver: 'lob', after: ['the_stacks'], minLevel: 33, weight: 1.4,
    text: 'An elk won\'t go if you don\'t tell him why. And you can\'t fool him. I told this one that it was only as far as the bridge, once, and he\'s not believed a word I\'ve said since.\n\nHe\'s got a crack in a front hoof. He wants hoof lace on it, that\'s out east, and I said I\'d get him some, and he just looked at me. So somebody\'s got to really go.\n\nAnd there\'s a rise, on your way, where you can see the herds come by. He used to run behind them as a calf. He\'d like to know if they still come. Count the days, how long it takes them. He\'ll know if you make it up.',
    wait: 'I\'ve told him that you\'ve gone. He\'s gone to the gate to see if it\'s true.',
    done: 'Four days. And there\'s a little one at the back, who doesn\'t do anything else?\n\nI told him just as you said it. And he blew down my neck. That\'s what he did, when he was small. That was his whole job.\n\nHe\'s let me see to the foot. He stood like a lamb.\n\nAnd this afternoon I said to him, "It\'s eleven miles. It\'s uphill, it\'ll snow, and there\'s nothing at the other end but a man with a barrel." And he got up.',
    goals: [find('view_2', 'Where the herds go by'), find('herb_4', 'Hoof lace, out east')], pay: { gear: ['feet', 'waist', 'ring'] },
  },
  full_load: {
    level: 33, name: 'With the Teapot', giver: 'gower', after: ['to_elkford'], minLevel: 30, weight: 1.4,
    text: 'I\'d a bad back as a lad. Thirty years they\'ve called me Halfload. And upstairs I\'ve got old Tom Treble, who carried three at once till he was sixty. I can lift him with one arm. He won\'t eat.\n\nHe says that he could fancy a char. Not out of the shop! Out of the top lake, up north, through a hole. And there\'s frostcap grows near it, for his chest. He told me where it is, to the yard. He\'s carried past it nine thousand times.\n\nI\'d go. It\'s no distance. I said so to him, and he opened one eye, and he said, "With your back?"',
    wait: 'He\'s asked twice if you\'re back. He made out that he was asking about the weather.',
    done: 'He had the skin. He had the tail! He sat up for it.\n\nAnd then he looked at me, and he said, "Who carried it?" I said that you had. And he said, "And who\'s carried it up the stairs?"\n\nWell, I had. It was only a tray.\n\nHe thought about that. "With the teapot?" he said. "That\'s a full load, that is." And he had me help him to the top of the stairs, so that he could tell them all in the bar.\n\nSomebody\'s been out with a brush this morning, and painted over the Half.',
    goals: [find('fishing_1', 'A char, out of the top lake'), find('herb_3', 'Frostcap, for his chest')], pay: { gear: ['shoulders', 'hands', 'back'] },
  },
  in_case: {
    level: 36, name: 'Not Today, Jobst', giver: 'jobst', after: ['wolves_in'], minLevel: 33, weight: 1.3,
    text: 'I\'d like you to do something, and not say anything about it. There\'s a pine tree southeast of here, the last one there is. There\'s a lamp in it.\n\nShe used to climb up there to see if her man\'s sledge was coming. My neighbour, she was. Fourteen years. And she\'d bring me my pony back, of a Friday, and she\'d say, "Not today, Jobst."\n\nShe died this winter. And I thought, well, somebody had better. So I\'ve been going out there with a can of oil. Only now I\'ve done my knee.\n\nHere\'s the can. You needn\'t say who it\'s from. There\'s nobody to say it to.',
    wait: 'Trim the wick, or it smokes. She was particular about that.',
    done: 'It\'s lit? You can see it from the yard here, if you stand on the trough.\n\nI know that he isn\'t coming. I knew it the day he went. He came in here for the horse, and he didn\'t hire it. He bought it. You don\'t do that if you\'re coming back.\n\nI never told her. Fourteen years, I was going to tell her on the Friday.\n\nSo I\'ll keep the lamp going. It\'s only oil.',
    goals: [find('perch_1', 'The lamp in the last tree')], pay: { gear: ['neck', 'ring', 'head'] },
  },
  no_objection: {
    level: 36, name: 'No Objection Was Raised', giver: 'ambrose', after: ['bailiffs'], minLevel: 33, weight: 1.4,
    text: 'I have not been warm for fifty-three days. I state it as a fact. It isn\'t a complaint.\n\nThere is said to be a hot spring to the southwest. I have seen steam. As I understand it nobody owns it, and that\'s most irregular. Somebody ought to establish who is using it, and by what right. And whether there would be room.\n\nAnd while you are about it, there\'s a barrow to the west of here that is older than any of my papers. If there is somebody at home, I should be glad to know what he has to say on the question of title. I expect that he\'ll say "mine". They generally do.',
    wait: 'I had a towel with me. I can\'t think why I packed it. One is always more hopeful when one packs.',
    done: '"Nine persons, up to the chin. On inspection, foxes. They made room." You\'re quite sure that they made room?\n\nI went last night. I took off my hat, and I stated my name. And they moved along! Nobody asked me for anything. I kept looking for something to sign.\n\nOne of them put his chin on my shoulder. I have entered that as "no objection was raised".\n\nAnd the other gentleman didn\'t care to be asked. I\'ve put him with all the others who said "mine". It\'s quite a long list.',
    goals: [find('spring_1', 'Who is using the spring'), find('mound_1', 'Somebody older than the papers')], pay: { gear: ['chest', 'wrists', 'offhand'] },
  },
  two_soups: {
    level: 36, name: 'Stubborn', giver: 'tench', after: ['barrel'], minLevel: 33, weight: 1.4,
    text: 'He puts two bowls of soup on the counter. He looks at them, and he looks at you. They have been standing there since Tuesday. There is a skin on them.\n\nHe holds up two fingers. He points north. He moves one hand up and down, as if there were a fishing line in it. Then he puts his fists together, knuckle to knuckle, and shakes his head.\n\nIt is plain that he is going to say something, and you wait for it.\n\n"Stubborn," says Tench.\n\nHe takes an empty bottle off the shelf, turns it upside down, and points northeast. There is a deposit on the bottles.',
    wait: 'He has put a plate on top of each bowl. He moves the lamp a little nearer to them.',
    done: 'They come in behind you, the old one first. They sit down. Neither of them speaks, but the one pushes the salt across, and the other one uses it.\n\nTench holds the bottle up to the lamp, and looks into it with one eye. He puts it on the shelf with the label to the front.\n\nHe goes out at the back, and is gone for some time. When he comes in again he has two bowls, and they are hot.\n\n"Good," he says. It is the most that anybody has had out of him since April.',
    goals: [find('quarrel_1', 'Two who have not come to supper'), find('chart_1', 'The bottle')], pay: { gear: ['legs', 'feet', 'waist'] },
  },
  only_the_numbers: {
    level: 34, name: 'I Have Only the Numbers', giver: 'orfe', after: ['nine_hands'], minLevel: 31, weight: 1.4,
    text: 'I have the level of the lake for sixty years, and from my teacher for fifty before that. Each winter is a number. I was content with it.\n\nThen a child asked me, which was the worst? I could tell her the coldest, and I could tell her the longest. I didn\'t know the worst.\n\nFar up the north road there are stones where the people on top have given the winters names instead. Read me the first of those. And on the way there\'s a fir with candles on it. I keep the lamps here, I know everybody who does. I don\'t know who lights those. I have wondered for thirty years, and I\'m a little ashamed to ask.',
    wait: 'She has asked me again. I said that I had sent out for it.',
    done: '"The long one. We burned the chairs."\n\nI have that one. It is the year fourteen, eleven hands. I had put "severe".\n\nThey sat on the floor, then. I have ruled a second column.\n\nAnd the candles are nobody\'s? They are only there so that there is one? I went up last night to see for myself. There was a low one that had gone out, and I had my taper with me.\n\nI believe that one isn\'t meant to ask who does it. One is meant to have a taper.',
    goals: [find('shrine_1', 'The fir with candles on it'), find('stone_1', 'The first of the winters')], pay: { gear: ['head', 'trinket', 'neck'] },
  },
  not_too_loudly: {
    level: 34, name: 'Not Too Loudly', giver: 'mungo', after: ['boatyard'], minLevel: 31, weight: 1.4,
    text: 'There\'s a tree up northwest with rags on it, have you seen it? You tear a bit off your shirt, and you tie it on, and you say what you want. Not too loudly, they told me! So I whispered. And I\'ve been thinking ever since that I whispered it too quiet.\n\nGo and see if mine\'s still on, would you? It\'s blue. And read what the others wanted, I\'d love to know, they\'d never tell you!\n\nAnd there\'s timber up there, where the trees stop. I need a mast. Look along the edge and see if there\'s a straight one. Only don\'t say "mast" in here. They\'ll all look up, and feel ill.',
    wait: 'I\'ve been practising saying nothing. I got as far as the bridge of my own nose.',
    done: 'Somebody back. Somebody late and not dead. Somebody back. And one for a better class of cheese! That\'s mine! I meant it, too. It squeaks!\n\nAnd they come in here with all that, and they say "windy". And I say, "Isn\'t it!"\n\nI went and sat with Gudgeon. I didn\'t say one word. I\'ve never been so uncomfortable! And after about an hour he said, "She was called Lamprey." And he told me the whole of it.\n\nThere was a cheese on my step this morning. It doesn\'t squeak.',
    goals: [find('ribbons_1', 'The tree with rags on'), find('view_1', 'A straight one, for a mast')], pay: { gear: ['hands', 'offhand', 'legs'] },
  },
  dotted_line: {
    level: 33, name: 'The Dotted Line', giver: 'eleven', after: ['first_round'], minLevel: 30, weight: 1.5,
    text: 'I\'m going to do a second round! It goes further than anybody\'s. I\'ve drawn it. It\'s got a dotted line!\n\nThere\'s a hunters\' camp, right up north. And there\'s a stick with a rag on it, and that means something, it\'s in my book, it\'s a cache! And in between there\'s a grave. "He went ahead to light the fire." I stopped reading there.\n\nOnly Four says that one ought to know what\'s at the end of a dotted line before one goes along it. I said, how do you find that out? And she said, "Quiet." And then she said, "Send somebody."\n\nIt\'s quite far. I\'d have your supper on. I can do eggs!',
    wait: 'I\'ve done the eggs. I\'ve done them again. I\'m getting better at it, but there aren\'t many left.',
    done: 'They never found it? And they\'d got the tinderbox with them the whole time?\n\nI\'ve been thinking about that. The law says that you cut the same again, and you leave it for whoever\'s next. It doesn\'t say that it\'s got to be at a hut!\n\nSo I went. By myself! It took two days, and I was sick again. I\'ve cut a whole stack, and I\'ve left it by those stones, with a slate on top, to keep dry. I lit a fire, and sat by it a bit.\n\nIt wasn\'t on my dotted line, that. I\'ve put it in now.',
    goals: [find('hunt_1', 'The hunters, up north'), find('grave_2', 'He went ahead'), find('cache_2', 'A stick with a rag on it')], pay: { gear: ['chest', 'feet', 'weapon'] },
  },
};
