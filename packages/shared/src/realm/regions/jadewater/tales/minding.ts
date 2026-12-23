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
    done: 'Hammocks? Ten of them, in a row, with coffee? And one in a pit, with his umbrella up, and he is the owner of the pit?\n\nThey are quite well, then. They do not want supper. They have resigned, and they have not told anybody, because whoever is told must do something.\n\nI have written to the Host. "Your eleven inspectors have arrived, and have been made comfortable." I did not say where. It is all true. I shall go and unmake the beds.\n\nPerhaps I shall leave one.',
    goals: [find('deserter_1', 'The one who was sent last'), find('snare_1', 'One who has not got far'), find('courier_1', 'The man with their letters')], pay: { gear: ['chest', 'waist', 'offhand'] },
  },
  only_a_sock: {
    level: 30, name: 'A Bell That Does Not Ring', giver: 'vigil', after: ['late'], minLevel: 28, weight: 1.5,
    text: 'We have nine bells. There was a tenth, and we do not mention it. And now I hear that there is another, in the east, on a post, out in the wet.\n\nIt does not ring. The girl who brings the wood has seen it, and she says that it is wearing something.\n\nI have lain awake over it. You must understand that for us a bell that is not being rung is very loud. I listen for it. All night I hear it not ring.\n\nThere is a fig there, for when you are hungry, and somebody\'s great-grandmother, one goes round her on the left. Would you look at the bell, and tell me that it is nothing?',
    wait: 'Please do not ring it. But if you must, then nine times. And tell me first.',
    done: 'A sock! It is only a sock.\n\n"Not for sheep. Not for a bet." So somebody hung it there to frighten people with. And then somebody else walked out, all that way, in the rain, and gave it his own sock, so that nobody should be frightened. And he walked home with one cold foot.\n\nI slept. I slept until noon, and they rang six without me.\n\nI have sent a pair. They are wool. The one is for the bell.',
    goals: [find('bones_2', 'Somebody\'s great-grandmother'), find('fruit_4', 'A fig, for when one is hungry'), find('bell_1', 'The bell, and what it is wearing')], pay: { gear: ['neck', 'wrists', 'ring'] },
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
};
