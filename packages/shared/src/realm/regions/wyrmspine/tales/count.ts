import { explore, find, kill } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** How many knobs, how many helmets, how many of them there were. Out to the places nobody had been sent to. Levels 46 to 50. */
export const COUNT: Readonly<Record<string, TaleDraft>> = {
  mice: {
    level: 48, name: 'The Mice Ate the Wedding', giver: 'wisp', after: ['boots_off'], minLevel: 45, weight: 1.4,
    text: 'We write in flour. On the slate, with a finger. Chalk squeaks.\n\nOnly the mice like flour. They\'ve had the rota. They\'ve had the notice about the soup. And on Thursday they ate a wedding. Nobody came. He stood there, in his good socks.\n\nThere\'s dragon chalk. It\'s as soft as cheese, and it doesn\'t make a sound. There\'s a bank of it out east.\n\nAnd there\'s two men with bows, just southeast, having a row about a hole. One says that it went in, and the other one says that it came out. If they\'d whisper it I wouldn\'t mind. Would you see to that?',
    wait: 'Bring it in a sock. Two socks.',
    done: 'Look. I can do a whole word, and you\'d not hear it. I can underline.\n\nI\'ve done the wedding again, large, with a border. Everybody came. And nobody said a thing, and when it was her turn she said "I will" so quietly that he missed it. So she had to say it again.\n\nThat\'s the loudest thing that there\'s been in this street for years. He\'s still going about saying it. To himself. You can see his lips.',
    goals: [find('ore_1', 'Chalk that does not squeak'), find('hunt_1', 'Two men and a hole')], pay: { gear: ['hands', 'head', 'feet'] },
  },
  wants_a_subject: {
    level: 49, name: 'It Wants a Subject', giver: 'reader', after: ['wrong_house'], minLevel: 46, weight: 1.5,
    text: 'One collects first editions. There is one that one has never seen whole.\n\nIt is called "How to Kill a Dragon". It was never printed. The author went up to do the research, forty years ago, and he wrote as he walked, and the pages are still lying about, under stones. Chapter four is a long way up the north road. Chapter five is east of here, no distance. And the last one is northwest.\n\nPeople say that it gets better. One so rarely hears that of a book.\n\nOne doesn\'t go out on the hills oneself. One has the wrong shoes.',
    wait: 'Don\'t tell one how it ends. One always looks, but one likes to do it oneself.',
    done: '"It has read chapters one to four. It is of the opinion that I have a gift, but want a subject."\n\nOne had to put it down there and look out of the window.\n\n"Chapter One. How to Make Tea for a Dragon." So he got to the end, and he saw what it was about, and he began again! One has read a great many. Hardly anybody does that.\n\nHe\'d be eighty. One has written to ask if there\'s a chapter two. One didn\'t know the address. One has put "Up There", and one has put the kettle on.',
    goals: [find('page_4', 'Chapter four, up the north road'), find('page_5', 'Chapter five, to the east'), find('page_6', 'The last chapter, northwest')], pay: { gear: ['trinket', 'offhand', 'ring'] },
  },
  eleven_helmets: {
    level: 48, name: 'Paid in Advance', giver: 'wilmer', after: ['seams'], minLevel: 45, weight: 1.4,
    text: 'They hire a horse off me, to go up there. Dragonslayers. They pay in advance, I\'ve learnt that. I say, "Just give her a slap when you get there, she knows the way home." And she does. She always comes back.\n\nThere\'s a place out west where the ones who got out again hang up their helmets. I\'ve never been to look. I\'ve had a hundred and six horses come home, and I\'d like to know how many helmets there are. And I wouldn\'t, too.\n\nAnd there\'s a carter southwest of here, stuck up to the axle. That\'s one of mine that he\'s got in the shafts. I know what\'s the matter there, and he doesn\'t.',
    wait: 'If you see a grey, that\'s Duchess. Don\'t slap her. She\'s got her pride.',
    done: 'Asleep! I knew it! She does that. She\'ll do it halfway up a hill.\n\nEleven. Out of a hundred and six.\n\nWell. I tell you what I\'m going to do, I\'m going to ask them for their mother\'s address. I\'ll say that it\'s for the deposit. And then I\'ll write to her, and I\'ll say, he\'s gone up on the brown mare, and there\'s a coach on Thursday.\n\nThere was one in last night. I said, "Whose are you?" and he laughed. And I said, "No, I mean it. I\'ve got a pencil."',
    goals: [find('shrine_1', 'How many helmets there are'), find('mired_1', 'The carter, and the horse')], pay: { gear: ['legs', 'waist', 'back'] },
  },
  a_fourth: {
    level: 48, name: 'There Was a Fourth', giver: 'ploughshare', after: ['she_says'], minLevel: 45, weight: 1.4,
    text: 'There were. Four. Of us. Nobody. Says.\n\nShe was. The small one. She had not. Got a name yet. She was. Still. Choosing. She went out. Too far. In the winter.\n\nIt is. Northeast. By the road.\n\nI have. Not been. I plough. This way. And then. I plough. That way. I always. Turn round. Before.\n\nWould you. See. If she is. All right there.',
    wait: 'She wanted. To be called. Bucket. We said. There is. A Bucket.',
    done: 'Blue. Stones?\n\nShe liked. Blue. I did not. Bring them. I thought. That nobody. Had been.\n\nThey were. Pushed. With a nose. Then. It was. My sister. All that way. All those. Years. And she. Never. Said.\n\nI did not. Turn round. This morning. I went. On. I had. A blue one. It came up. In the furrow. I have been. Keeping it. In my cheek. I did not know. What for.',
    goals: [find('bones_1', 'The small one')], pay: { gear: ['chest', 'hands', 'ring'] },
  },
  other_sort: {
    level: 50, name: 'The Other Sort', giver: 'auberon', after: ['lid'], minLevel: 47, weight: 1.4,
    text: 'I\'ve rather gone off ballads. I know how they\'re made. So I have begun a collection of the other sort, and I\'ve got one, and I should like to have two.\n\nThere\'s a grave to the west, with two swords on it and a ladle. I must have ridden past that a hundred times, on the wooden horse. I used to tell people that it was the cook\'s.\n\nAnd there was an inn, up north of here, the Dragon Slayers\' Arms. They all stopped there for the night. One hears about the ones who won. I should like to know what the others had left in the cloakroom. Only so that somebody has asked.',
    wait: 'I\'ve had the wooden horse put away. The dog sleeps in it.',
    done: '"He went up to kill one. He stayed to cook for it. It did the digging."\n\nAnd that\'s the whole of it? Let me sit down.\n\nWith four strokes. And it brings him sheep.\n\nI did it at four o\'clock. I\'d no sword, I\'d borrowed a ladle. There were nine people and a child. I said it just as it stands, and then I stopped. I\'ve never in my life been so frightened.\n\nNobody clapped. And then the child asked if she could hold the ladle.',
    goals: [find('grave_1', 'Two swords and a ladle'), find('cellar_1', 'What they left at the inn')], pay: { gear: ['shoulders', 'head', 'offhand'] },
  },
  the_thirtieth: {
    level: 47, name: 'From the Other End', giver: 'clem', after: ['coal'], minLevel: 45, weight: 1.5,
    text: 'That chalk up on the Knobs, that\'s mine. When I was a lad I was going to count her. All the way down her back, from the town, one, two, three. I got to thirty, and I sat down.\n\nThere was a girl. She\'d started from the other end. She\'d a goat with her, and she said that I was doing it wrong.\n\nSo I never got on with it. We married, and had the bakery. We lost her six winters back, and Peg does the lighting now. That used to be her mother\'s.\n\nAnd yesterday Peg asked me how many there are. It\'s southeast, a fair step. There\'s cats on it. Would you count the rest? From thirty.',
    wait: 'She used blue. Mine was white. I only had what was in the bakery, it was mostly flour.',
    done: 'Another thirty-one. And the last of them\'s got a mark on it, in blue. "31."\n\nShe told me that she\'d lost count. She always said so, whenever it came up. "I\'d lost count, so I thought I might as well sit down." She\'d not lost count. She\'d got it written there. She\'d seen me sitting on the next one, and she stopped.\n\nTwenty years, and she never let on!\n\nSixty-one. I\'ll go and tell Peg. I\'ll just stand here for a bit first. It\'s the flour, it gets in your eyes.',
    goals: [explore('knobs', 'The thirtieth, and the rest'), kill(['quill_cat', 'terrace_ram', 'rib_bats'], 8, 'Knobs cleared', 'knobs')], pay: { gear: ['feet', 'waist', 'neck'] },
  },
  a_tune: {
    level: 47, name: 'Not Till It\'s Ready', giver: 'harbottle', after: ['room'], minLevel: 45, weight: 1.5,
    text: 'I\'m not a talker. That was Tom.\n\nThere\'s the Rope-Walk, southeast. Her sinews, hung up. When it\'s going to rain they go tight. Tom used to walk down there with a stick and get a tune out of it. You\'d hear it all over town. You\'d get your washing in.\n\nIt\'s been raining since Sunday, and nobody\'s had their washing in.\n\nI can\'t do it. I\'ve no ear. But there\'s marrow men in there, cutting it up for bootlaces. And there\'s one, the long one, by the middle. That\'s where he used to start. See if it\'s still tight. Give it a knock.',
    wait: 'Not hard. He never did it hard.',
    done: 'I heard it! That was you! I\'d a blade in the fire and I put it down. It\'s ruined. I don\'t care.\n\nIt was only the one note. He\'d have laughed.\n\nI went up there after. I took a hammer, it\'s all that I\'ve got. I gave it a knock, and then the next one. It\'s like the forge. You wait till it\'s ready, and then you\'re not to be late.\n\nIt wasn\'t a tune. But when I came down they\'d all got their washing in. The whole street. They never said anything.\n\nAnd then it rained.',
    goals: [explore('rope_walk', 'The long one, where Tom began'), kill(['marrow_man', 'marrow_slinger', 'carrion_judge'], 6, 'Bootlace cutters seen off', 'rope_walk')], pay: { gear: ['weapon', 'hands', 'wrists'] },
  },
};
