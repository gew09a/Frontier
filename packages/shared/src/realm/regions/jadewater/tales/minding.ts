import { find } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What lies between the places in Jadewater, and who is wondering about it. By the finds that are there (finds/lore/jadewater.ts). Levels 28 to 32. */
export const MINDING: Readonly<Record<string, TaleDraft>> = {
  only_a_moment: {
    level: 28, name: 'Hold Her a Moment', giver: 'cob', after: ['acting'], minLevel: 26, weight: 1.4,
    text: 'Mule or boat? I\'d a goat as well. I asked a fellow to hold her, just for a moment, while I saw to the boat. That was in the spring.\n\nI\'d turned my back, and there was a customer, and then it was raining. Well, it was raining before. And I thought, he\'ll be wondering where I\'ve got to. And every day I didn\'t go, it got harder to go.\n\nHe\'ll be southeast, by the water. There\'s a bit of an old ferry on the way, and a wagon that somebody\'s left. Would you see if she\'s all right? Don\'t say that it\'s me.',
    wait: 'White, with one ear. She\'ll have eaten his hat by now. I ought to have said.',
    done: 'Two kids? She\'s got two kids? And there\'s a fence, with a gate for each of them?\n\nAnd they both said she wasn\'t theirs. With a hand on her neck. Yes. I know how that is.\n\nNo, I shan\'t go. If I went, they\'d have to give her back. They\'d be ever so polite about it, and I\'d have a goat.\n\nI\'ll send a hat.',
    goals: [find('wagon_2', 'The wagon somebody left'), find('wreck_2', 'The bit of an old ferry'), find('quarrel_1', 'The goat, and who has her')], pay: { gear: ['waist', 'hands', 'back'] },
  },
  another_one: {
    level: 28, name: 'Dear Mr. Pell', giver: 'averill', after: ['deed'], minLevel: 26, weight: 1.6,
    text: 'There\'s another one! I\'m not the only one! They\'ve been finding papers, up north, in the wet. "Dear Mr. Pell, a lady came for string. I said that you would be back in ten minutes."\n\nI read that, and I had to sit down on a barrel.\n\nHe\'ll be somewhere about. I know just what he does. He stands across the road, in the rain, with his bag, and he looks at the sign. I\'d like to say something to him. I don\'t know what. I\'d like to say, go in, man.\n\nWould you find me the rest? I want to know how long he\'s been.',
    wait: 'It\'ll be about hats, or string. It\'s never about what it\'s about.',
    done: '"A man asked for the owner, and I said, Speaking." She said "Speaking"!\n\nAnd he stood there. And he took off his hat, and he put it on again, and he went away. Smiling.\n\nSo he doesn\'t want telling. He\'s done it better than I did. I hid behind a palm tree.\n\nI\'m going over there on Thursday. I\'ll walk straight in, like a person. I\'ll say, "Good morning, Miss Voss. I should like some string."',
    goals: [find('page_3', 'About the ground floor'), find('page_6', 'About the man across the street'), find('page_1', 'About the string')], pay: { gear: ['head', 'ring', 'neck'] },
  },
  the_top: {
    level: 29, name: 'Is There a Top?', giver: 'otho', after: ['bitterbark'], minLevel: 27, weight: 1.4,
    text: 'Is there a top to it? The rain. I asked Mr. Percy, and he said that it must be finite. I asked Doctor Blount what\'s finite, and she said, "Bedtime."\n\nThere\'s got to be! If you went up and up, there\'d be a place where it hadn\'t started yet. And it\'d be dry, and you could sit there, and you\'d look down, and it\'d be raining on everybody else.\n\nThere\'s a high bit in the south, by the sea. And there\'s a nest that\'s even higher. And there\'s a big long bone thing up the road, and you could stand on the end. I\'m not allowed. I\'m not allowed past the mule.',
    wait: 'Take somebody with you, Doctor Blount says. I said that you\'re a grown-up. She said, "Even so."',
    done: 'There is! There\'s a top! I knew it! I told her!\n\nAnd there were umbrellas? How many? Going round and round, by themselves, and nobody under them?\n\nEleven! Is it so that the birds don\'t get wet?\n\nI\'m going to have one. I\'ll hold on, and I\'ll go up, and I\'ll go round with them. I\'ll come down for supper. I said to Doctor Blount, and she said, "Eat your cabbage." But she looked up. I saw her.',
    goals: [find('bones_1', 'The end of the long bone thing'), find('eyrie_1', 'The nest that is even higher'), find('view_7', 'The top of it')], pay: { gear: ['head', 'feet', 'trinket'], goods: { eel_skewer: 3 } },
  },
  her_thursday: {
    level: 29, name: 'The Mules Have Been Told', giver: 'second_net', minLevel: 27, weight: 1.6,
    text: 'One of the mules is not with me. I do not say "lost". It would be rude to her.\n\nShe goes every year. She goes north, for nine days, and she comes back fat, and she is quite dry. I cannot explain that to anybody. She has honey on her nose. She looks at me as one looks at a person one is fond of.\n\nI should like to know what she has up there that is better than this. I do not want her to be fetched. Only follow her way. She will drink first, she is very particular about water. And there is a lamp that she likes to stand by.',
    wait: 'If you meet her, say good evening, and go round.',
    done: 'A dry place. The size of a chair. In all this country there is one, and she knew of it.\n\nAnd one leaves it after ten minutes, and one leaves it dry, for whoever is next. She never told me. I think that she was waiting for me to be old enough.\n\nI have spoken to the others. They may all go, one after another. I have written it on the stable door, with the days. I have put myself down for Thursday, behind the grey.',
    goals: [find('spring_1', 'Where she drinks'), find('shrine_1', 'Where she stands'), find('view_2', 'Why she is dry'), find('bees_2', 'What is on her nose')], pay: { gear: ['feet', 'legs', 'back'] },
  },
  eleven_beds: {
    level: 30, name: 'Eleven Beds', giver: 'half_fast', after: ['uphill'], minLevel: 28, weight: 1.6,
    text: 'Eleven beds! I had a letter. "Eleven inspectors of the Host. One night, with supper." So I made up eleven beds, and there was stew for eleven, and at eight o\'clock there was nobody.\n\nAt nine I ate it. That was not a sorrow. But it is three weeks now, and one does not like to take the beds apart, in case they are only late.\n\nThey were coming from the west, one by one, each to find out what had become of the last. There was a man with their letters, too, in the north. Would you look? Ask them whether they still want supper.',
    wait: 'If one of them is thin, bring him first.',
    done: 'Hammocks? In a row, with coffee? And two in pits, with their umbrellas up, and each is the owner of his pit?\n\nThey are quite well, then. They do not want supper. They have resigned, and they have not told anybody, because whoever is told must do something.\n\nI have written to the Host. "Your eleven inspectors have arrived, and have been made comfortable." I did not say where. It is all true. I shall go and unmake the beds.\n\nPerhaps I shall leave one.',
    goals: [find('deserter_1', 'The one who was sent last'), find('snare_1', 'One who has not got far'), find('snare_2', 'One who got a little further'), find('courier_1', 'The man with their letters')], pay: { gear: ['chest', 'waist', 'offhand'] },
  },
  only_a_sock: {
    level: 30, name: 'A Bell That Does Not Ring', giver: 'vigil', after: ['late'], minLevel: 28, weight: 1.5,
    text: 'We have nine bells. There was a tenth, and we do not mention it. And now I hear that there is another, in the east, on a post, out in the wet.\n\nIt does not ring. The girl who brings the wood has seen it, and she says that it is wearing something.\n\nI have lain awake over it. You must understand that for us a bell that is not being rung is very loud. I listen for it. All night I hear it not ring.\n\nThere are breadnuts on the way, and a fig, for when you are hungry, and somebody\'s great-grandmother, one goes round her on the left. Would you look at the bell, and tell me that it is nothing?',
    wait: 'Please do not ring it. But if you must, then nine times. And tell me first.',
    done: 'A sock! It is only a sock.\n\n"Not for sheep. Not for a bet." So somebody hung it there to frighten people with. And then somebody else walked out, all that way, in the rain, and gave it his own sock, so that nobody should be frightened. And he walked home with one cold foot.\n\nI slept. I slept until noon, and they rang six without me.\n\nI have sent a pair. They are wool. The one is for the bell.',
    goals: [find('bones_2', 'Somebody\'s great-grandmother'), find('fruit_8', 'Breadnuts, for the way'), find('fruit_4', 'A fig, for when one is hungry'), find('bell_1', 'The bell, and what it is wearing')], pay: { gear: ['neck', 'wrists', 'ring'] },
  },
  not_mine: {
    level: 30, name: 'Nobody Jumped', giver: 'nofeast', after: ['with_her'], minLevel: 28, weight: 1.4,
    text: 'I shall tell you a disgraceful thing. There is a stone snake, to the west, with a dry place in the middle of her, and people put into it whatever they have found. It is full! It has been full for two hundred years, and nobody has ever come to ask.\n\nSo I went. I put my hand in, up to the elbow, and I said, "MINE!"\n\nNobody jumped. There was nobody there. It was no fun at all.\n\nI took a hat, and I have not been able to sell it. It looks at me. Would you put it back? And look in the old ferry, and on the raft, whether somebody there has been looking for a hat.',
    wait: 'It is a good hat. That is what is the matter with it.',
    done: 'You put it back, and it was warm? The snake was warm?\n\nHm.\n\nI have been thinking about that. I say it twice a day, "Mine", and all the old ones jump, and I have a good laugh. But they jump because they think that somebody will be sorry. If there is nobody to be sorry then it is only a hat.\n\nDo not tell them that I said so. I have a reputation. This stool is MINE. There! Did you see her? She nearly dropped the fish.',
    goals: [find('raft_1', 'The raft, asked about a hat'), find('wreck_1', 'The old ferry, asked too'), find('idol_1', 'The hat, put back')], pay: { gear: ['head', 'shoulders', 'hands'] },
  },
  blue_cord: {
    level: 31, name: 'Three Things to Say', giver: 'nets', after: ['which_first'], minLevel: 29, weight: 1.7,
    text: 'There is a cord on this tower with nothing at the other end. It is the oldest. It is blue, and it is for the guest. It says, "with us". It does not say from whom.\n\nOne is taught not to put a finger on it. I have put a finger on it.\n\nThe people who built all this cut stones, and set them up along the way that the rain came. They are far apart. I think that somebody has moved them further, so that nobody should read them on the one day. I have heard of four. Would you read them for me? You need not tell me what you think. Only what it says.',
    wait: 'There is one to the southeast, not far. The others are in the north, and they are not near anything.',
    done: '"Say that we have taken good care of it. Say that it is not here. Say that it was like this when we found it."\n\nI have kept knots for thirty years. I know what that is. When somebody has three things to say, it is because he does not wish to give it back.\n\nSo it is not a guest. It never was. One does not hide a guest.\n\nI have tied it in. It goes over the hills, the cord, to the dry side. It is a very long one. I had to use my brother\'s.',
    goals: [find('stone_1', 'What was lent'), find('stone_2', 'What was received'), find('stone_4', 'What it had become'), find('stone_5', 'What to say, if they come')], pay: { gear: ['neck', 'trinket', 'offhand'] },
  },
  wrung_out: {
    level: 32, name: 'There Was a Letter', giver: 'yssa', after: ['keeping_him'], minLevel: 29, weight: 1.4,
    text: 'So it was ours. The whole time. And I\'ve stood here every night for nine years with a jar, and thought that I was stealing.\n\nThey could have said! They could have sent somebody over. It\'s a day\'s walk. There\'s farms all up this side, or there were, they\'d have known. And there\'s a stone up there, you told me about those stones. There was one that you never read me.\n\nGo and see what it says. I\'ll stop here. I\'m not fit to talk to. And see if there\'s anybody left in those houses who\'d remember.',
    wait: 'I\'m not crying. It\'s coming down from up there. Look.',
    done: '"They have not come for it. We have written."\n\nWritten.\n\nThere was a letter. My gran told me. It came over the hills in a skin bag, when her gran was small, and it was wet. It was wet right through. Nobody had ever seen a thing like it. And they never looked if it said anything! They wrung it out. Everybody got a sip.\n\nIt had been so good of somebody. That\'s what she always said. They\'d cried, she said. That somebody should send that.',
    goals: [find('cellar_1', 'A house on this side'), find('stone_3', 'The stone that was left out'), find('hollow_5', 'A drain with a shelf')], pay: { gear: ['ring', 'chest', 'legs'] },
  },
  behind_me: {
    level: 28, name: 'What\'s Behind You, Benno?', giver: 'benno', after: ['off_what'], minLevel: 26, weight: 1.5,
    text: 'Forty years I\'ve looked at that water. And my wife said to me on Sunday, "What\'s behind you?" I said, "What do you mean, behind me?" She said, "There\'s a whole country there, Benno."\n\nWell, I\'ve never looked! It\'s not the job. Things come from the front. My father looked at the front, and so did his.\n\nI can\'t turn round now, I\'d get a crick. Would you go, and tell me what there is? It\'s uphill, north, all trees. There\'s something with a bit of a roof on it that the apes see to. And somebody says there\'s a dry place, further round, but people say anything.',
    wait: 'I\'m listening. I\'m only not turning round.',
    done: 'Every day? They bring it a fresh mango, every day? And nobody\'s ever come for it, that they know of?\n\nWell! That\'s just like me and the beacon!\n\nI\'ve told her. I said, there\'s an ape back there who\'s got the same job as I have. She said, "Somebody ought to wave, then."\n\nSo I do it once a day. I turn round, and I wave. And then I turn back, quick. There\'s been nothing yet from the front.',
    goals: [find('chart_2', 'A paper, not under the stone'), find('shrine_2', 'The one the apes see to'), find('view_8', 'The dry place')], pay: { gear: ['back', 'neck', 'head'] },
  },
  try_again: {
    level: 30, name: 'Marked Try Again', giver: 'percy', after: ['resigned'], minLevel: 28, weight: 1.5,
    text: 'I\'ve two letters here that can\'t be delivered. They were in the Company\'s tray, marked "try again". I\'ve resigned, I know. But it\'s printed on them.\n\nThe one is for a Mr. Birch, "Ground Floor, Verdance". And there is no ground floor, it was a cellar for years, and then it was fish. I\'m told that he moved out this way, to the southeast, and that it is rather final.\n\nAnd the other is for "Whoever It Is, Low Door, Up the Hill". That\'s north. I\'ve no idea. I\'ve kept it in my hat.',
    wait: 'They\'re only circulars, I expect. I keep telling myself so.',
    done: '"GROUND FLOOR." With a foot of water over it. He\'d have liked that. He was a very consistent man.\n\nAnd the other door opened? As if it had been waiting for somebody to ask? Good heavens. Did they take the letter?\n\nI\'ve looked at the copies. They were circulars. "The Company regrets that your season has been extended."\n\nI\'m so glad that you didn\'t read it to them.',
    goals: [find('grave_2', 'Mr. Birch, Ground Floor'), find('mound_2', 'Whoever it is, Low Door')], pay: { gear: ['ring', 'offhand', 'waist'] },
  },
  so_am_i: {
    level: 30, name: 'A Rag on a Stick', giver: 'oil', after: ['aunts'], minLevel: 28, weight: 1.6,
    text: 'There were two of us who hunted the north side. The other was Fourth of Oil. We were born a day apart, and we agreed about everything. Then there was a matter of a spear. I said that it was with me. He said that it was with him.\n\nThat is nine years ago. He went to live somewhere wetter.\n\nAnd there is a stick up there, with a rag on it. It is how we used to mark a thing for each other. I walk round it. I have walked round it for nine years. You are nobody\'s brother. Would you dig?\n\nThere are breadnuts on the way, and a drain where we kept our things dry. I should like to know whether he still uses it.',
    wait: 'Dig with your hands. He would not have used iron.',
    done: 'A slate. And one word on it.\n\nDid the first letter lean back? Yes. He could never make it stand.\n\nNine years. I went past it, and I thought, he wants me to see that he is still angry. And he will have been sitting up in some tree, watching whether I dug.\n\nI have put up a rag for him. I only wrote, "So am I." Then I thought that he might take it the wrong way. So I have put the spear in with it.',
    goals: [find('fruit_2', 'Breadnuts, where they were'), find('hollow_2', 'The drain, and what is dry in it'), find('cache_2', 'The stick with the rag')], pay: { gear: ['weapon', 'feet', 'hands'] },
  },
  another_name: {
    level: 30, name: 'One That Nobody Is Using', giver: 'short_vigil', after: ['supper'], minLevel: 28, weight: 1.6,
    text: 'I am called Short because I was. Also because I fell asleep in it. One is given a name on one\'s first day, and one is not asked.\n\nThere is a fig tree, over in the northeast, that has eaten a temple, and it has left the face for last. The face asks for your name. You tell it, and it keeps it for you. I have always thought that it might have some to spare.\n\nIf you were there, and if it had one that nobody was using? There are mangoes on the way, and honey, if the tree is in a good temper. And there is a bottle, that has been lying there since my father\'s time. He always said that he would read it when it was drier.',
    wait: 'Nothing with a great deal of meaning in it. Something one can call up a stair.',
    done: '"I am given to you, and everybody else uses me more than you do." It said that?\n\nYes. I have thought about it all the way up the steps, with the basket.\n\nIt is not with me, then, my name. It is with my sister, and with the girl who does the lamps, and whoever is cross with me at six bells. I had only looked at it from the inside.\n\nI find that I should not like them to have to learn another one.\n\nIt was a very good mango. I ate it behind a pillar. There is no other way.',
    goals: [find('fruit_1', 'A mango, on the way'), find('bees_1', 'Honey, if they allow it'), find('chart_1', 'The bottle, read at last'), find('riddle_1', 'The face in the fig')], pay: { gear: ['head', 'trinket', 'legs'] },
  },
  three_noises: {
    level: 31, name: 'Three Noises', giver: 'yssa', after: ['at_home'], minLevel: 29, weight: 1.4,
    text: 'I don\'t sleep. You people don\'t notice it, do you? The noise! It never stops, it\'s like being talked to by somebody who won\'t sit down. All right. I can get used to that. I came here for that.\n\nBut there\'s two men, north of here, and they shout at each other, half the night. "It went in there!" "It came out again!" And then there\'s the third one. Something out to the northwest goes "ting". It\'s every time that a big drop hits it. And I lie here, and I wait for the next.\n\nAnd there\'s a leaf, further on, that people take for it. I don\'t want much. Eleven people have had too much.',
    wait: 'There. "Ting." Did you not hear that?',
    done: 'They\'ve gone home? Both of them? And they said thank you?\n\nAnd this is it. This is what goes "ting". It\'s only a bit of bell. Somebody\'ll have dropped it, two hundred years back, and it\'s been trying to tell people ever since.\n\nI\'ll take it home with me. I\'ll hang it by the door. It\'ll never make a sound, there, not in my life. But if it did.\n\nI\'d know before anybody. I\'d be up, with every pot in the house.\n\nI don\'t think that I want the leaf now.',
    goals: [find('hunt_1', 'Two men who shout'), find('ore_2', 'What goes ting'), find('herb_3', 'A leaf, not too much of it')], pay: { gear: ['head', 'ring', 'wrists'] },
  },
};
