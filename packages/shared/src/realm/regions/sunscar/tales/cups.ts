import { find } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What lies between the places in the Sunscar, and who is wondering about it. By the finds that are there (finds/lore/sunscar.ts). Levels 30 to 34. */
export const CUPS: Readonly<Record<string, TaleDraft>> = {
  not_asking: {
    level: 30, name: 'I\'m Not Asking', giver: 'juna', after: ['spilled'], minLevel: 28, weight: 1.5,
    text: 'Is there a well south of here with no lid, no lock and no number? I\'m not asking. I\'m the judge. If I ask, then I\'ll have to know, won\'t I?\n\nBut if somebody were to go for a walk? And if they happened to be thirsty? And if there were people there, would they look frightened? Would some of them be small?\n\nAnd there\'s a head in the sand, further on, I\'m told, that says good afternoon. Is he all right? Does he want a hat? And somebody\'s buried something, with a rag on a stick, and is that evidence? You see why I can\'t go myself?',
    wait: 'Have you been? No, don\'t tell me. Have you had a nice walk?',
    done: 'And you haven\'t been there? Good. And neither have they? How many of them haven\'t been there? Nineteen?\n\nWas it sweet?\n\nDo you know that there\'s a form for an unmarked well? It wants a number. I\'ve put "none", and that isn\'t a lie, is it? It hasn\'t got one. And where it says "location", I\'ve put "elsewhere".\n\nDid he like the hat? Was it that one? Isn\'t it better on him?',
    goals: [find('spring_1', 'A well nobody has been to'), find('deserter_1', 'A head, and whether it wants a hat'), find('cache_2', 'Something that may be evidence')], pay: { gear: ['head', 'neck', 'ring'] },
  },
  deep_keel: {
    level: 31, name: 'What Did He Want With a Keel?', giver: 'isko', after: ['a_hand_lower'], minLevel: 29, weight: 1.6,
    text: 'There\'s an old boy west of here with a chair and a fishing line. In the sand! He\'s waiting for the tide. Everybody has a laugh. I did. I took him out a bucket, once.\n\nOnly I\'ve got a boat. It\'s all that I was ever left. It\'s never been in more than a yard of river. And it\'s got a keel on it as deep as that! Now what did my great-grandfather want with a keel?\n\nGo and sit with him for a bit, would you? And look about you. There\'s bees out there, and what do they drink? And there\'s nine cups, that somebody\'s set out in a row, and I never knew what for.',
    wait: 'Don\'t laugh. If he says that it\'s further off than yesterday, just say, "Is it?"',
    done: 'You heard it? Both of you? A long way down?\n\nI\'ll tell you what I\'ve done. I\'ve given that boat a coat of tar. I told my wife that it\'s for the worms. And she looked at it, and she looked at me, and she went and got the other brush.\n\nAnd I walked out to him. I said, "When it comes, which way will it come from?" And he showed me. He didn\'t have to think.\n\nSo I\'ve turned her round. She\'s facing the right way now.',
    goals: [find('hermit_1', 'The old boy with the line'), find('grave_1', 'Nine cups in a row'), find('bees_1', 'Bees, and what they drink')], pay: { gear: ['legs', 'back', 'trinket'] },
  },
  by_law: {
    level: 31, name: 'There Can\'t Be, by Law', giver: 'mirel', after: ['spilled'], minLevel: 29, weight: 1.5,
    text: 'You haven\'t asked. Everybody does, in the end. "What is in it?" Well, it\'s stoneleaf. It drinks once in eleven years, and it keeps it. One squeezes.\n\nAnd I\'m out. I\'ve had an order from the Host, for four hundred, and they don\'t say please. It grows north of here, in two places, and a good way to the west. One takes it by the root, and one ought to be polite about it. And I want honey, out of a dead tree in the northeast, or people make a face.\n\nI do rather hope that you won\'t tell anybody. I\'d have to say that there\'s water in it. And there can\'t be, by law.',
    wait: 'By the root. If it goes limp in your hand, it\'s sulking. Say something nice.',
    done: 'That\'s a good one. That\'s a very old one. It\'ll have been my mother\'s rain, that.\n\nI\'ve put up forty. And I\'ve written to the Host. "I regret that I cannot fill your order. I find that there is water in it. It would have to be declared, in triplicate, by the cup, by whoever drinks it."\n\nThey sent a sergeant to say they\'d do without. He held the bottle as if it had bitten him.\n\nWould you like one? It\'s yours, you squeezed it. There\'s nothing in it.',
    goals: [find('herb_7', 'Stoneleaf, in the north'), find('herb_5', 'Stoneleaf, over by the reeds'), find('herb_3', 'Stoneleaf, in the west'), find('bees_2', 'Honey, so nobody makes a face')], pay: { gear: ['wrists', 'hands', 'neck'] },
  },
  one_cup_still: {
    level: 32, name: 'It\'s All One Cup', giver: 'lio', after: ['shrinking'], minLevel: 30, weight: 1.6,
    text: 'Somebody\'s written down a cup of water, and who it went to, and who they gave it to, and he had them sign for it every time, and it goes on and on, and it\'s all ONE CUP, and I\'ve only got the middle!\n\nIt blew in at the door. A camel driver had it, off a man on foot, and he says that makes them quits, and I\'ve been trying to work out if it does, and I think it does, but then where did the cup go? It\'s in my head all night. It\'s like a tap.\n\nThere\'s more of it. One\'s been seen north of the town, and one\'s a long way south, and one\'s out toward the Awning. You\'ll know them, there\'s a ring on them, where he stood it down.',
    wait: 'It\'ll have a ring on. Everything\'s got a ring on, if you\'ve stood a cup on it. I love that.',
    done: 'A dog signed? Somebody held her paw?\n\nAnd that officer poured it out, in front of all of them. And then he was lying on his back, at noon, and forty-one people, and a camel, and the dog. They all had some left. They\'d saved it. For him!\n\n"Paid in full."\n\nI\'ve been doing it wrong. I\'ve been measuring what a cup holds. I\'ve been doing it for years, I\'ve got a brass ruler, with a lion on. I ought to have measured how far it goes.',
    goals: [find('page_3', 'The part with the dog'), find('page_1', 'Where it starts'), find('page_6', 'Where it ends')], pay: { gear: ['offhand', 'ring', 'head'] },
  },
  not_for_sale: {
    level: 32, name: 'The Only Shade for Miles', giver: 'bo', after: ['sold_on'], minLevel: 30, weight: 1.4,
    text: 'There\'s a big shade out east and nobody\'s SELLING it! Dova\'s brother told me. He says you could get a whole market under. It\'s bones, he says, it\'s all ribs, and it just stands there and does shade all day for nothing.\n\nI want to know how big. I want to know if I could carry it.\n\nAnd next to it there\'s a man made out of salt with his hand out. And Lio says that he\'s asking, and Otta says that he\'s giving. And if he\'s giving, then I want one bath, please. That\'s what I owe. And the interest.',
    wait: 'Pace it out. Big ones. I do it in hat brims, but you\'ve only got the one.',
    done: 'As big as a hall? With birds in? And you just went in and stood there, and nobody came?\n\nWell, that\'s bad for business, that is.\n\nAnd you couldn\'t tell? If he was asking, or he was giving? I think I know. I think that he\'s forgotten. He put his hand out for something, and then he got made of salt.\n\nI\'m going to go and stand next to him with the big hat. He\'s been out in the sun all this time! I shan\'t charge him. I\'ll put it on his slate.',
    goals: [find('idol_1', 'The salt man, and which it is'), find('bones_1', 'The shade, and how big')], pay: { gear: ['back', 'waist', 'shoulders'] },
  },
  never_filled_in: {
    level: 33, name: 'A Corner You Never Filled In', giver: 'aunt', after: ['rain_map'], minLevel: 30, weight: 1.6,
    text: 'You have a map of where it rained. You drew it on a hide, with your finger, and you sleep under it. And there\'s a corner of it, in the east, that you\'ve left bare.\n\nYou always said that nothing fell there. That wasn\'t true. That was about the one who is speaking. You never went. There\'s a tent there, with somebody in it who was sent away, and you didn\'t like to look in.\n\nYou\'ll go, though. You\'ve the feet for it. There\'s a nest on the way, and a dune that has walked off what it was sitting on, and a stone about a king with a bucket. And then come back, and tell you who\'s in the tent.',
    wait: 'You\'ll be told not to drink there. You\'ll drink.',
    done: 'She gives it away? To whoever comes, in the night? And they don\'t sign?\n\n"It is only a small jar. It does not seem to know that." You see. You had thought that it would be somebody dreadful.\n\nYou\'ll draw it in. Not blue. It never rained there, that\'s quite true. You\'ll draw a little tent, and then a ring round it, as you do for the others. You\'ll have to explain that to whoever has the map after you. You\'re looking forward to it.',
    goals: [find('eyrie_1', 'The nest on the way'), find('hollow_2', 'What the dune had been sitting on'), find('stone_2', 'The king with the bucket'), find('hermit_2', 'Who is in the tent')], pay: { gear: ['chest', 'feet', 'neck'] },
  },
  one_says_it: {
    level: 34, name: 'One of Them Says It Back', giver: 'merle', after: ['hiccups'], minLevel: 31, weight: 1.5,
    text: 'Nineteen years I wasn\'t to talk to anybody! And now I can, and I\'ve used them all up. They see me coming, and they go in.\n\nThere\'s date trees out west, with names. And there\'s one that says thank you, if you pick any. I\'d go and live there!\n\nAnd there\'s a boat, past the last house, out in the sand with her oars in. I rowed for nineteen years, I\'d like to know that she\'s all right.\n\nAnd there\'s a bit of paper blown up against a rock, in the north. It\'s off that man who wrote down everybody that ever had a drink from him. Fetch me that. I\'d like to have something to read out. They can\'t go in if I start while they\'re eating.',
    wait: 'You\'ve to say it first. "Thank you." Out loud. And then wait.',
    done: 'Did it? Did it say it? Or was it more of a rustle?\n\nNo. Don\'t tell me. I\'m going to go and ask it myself. I\'ll take a rug.\n\n"The man on foot gave it to him, as he had fallen off. He says that this makes them quits." Quits! With a camel driver! Oh, I like that. I read it to them over the soup, and nobody went in. Gran said, "Read the bit with the camel driver again."\n\nI\'m to do it every Thursday. They\'ve put a chair out.',
    goals: [find('fruit_5', 'The trees with names'), find('page_2', 'The paper in the north'), find('wreck_2', 'A boat with her oars in')], pay: { gear: ['shoulders', 'ring', 'legs'] },
  },
  day_shift: {
    level: 34, name: 'Not Now, I\'m Working', giver: 'nila', after: ['light_on'], minLevel: 31, weight: 1.5,
    text: 'You go about by day. You said so. It works, you said. So tell me something.\n\nThere\'s a man sits against a rock, south of here. I\'ve been past him every night for two years with my hands full. And he\'s holding out a letter to me. Ever so polite. And I say, "Not now, I\'m working." I feel dreadful about it. What does he want?\n\nAnd there\'s a great flat rock, a long way out east, that I sleep under, some days. People say that there\'s a view. I\'ve never seen a view! I\'ve only ever seen what\'s under it. Would you go up, and tell me what it is I\'ve been carrying all that water through?',
    wait: 'Tell him I\'m sorry. Tell him that I had a king under each arm.',
    done: 'Hats? It\'s about the budget for hats?\n\nTwo years! I\'ve lain awake over that! I thought that it was from his mother.\n\nAnd you can see all of it? From up there? The Pan, and the road, and the Row, right out to where it goes blue? What\'s blue?\n\nHuh. It looks like that. I go through there every night, and I\'d thought that it was black.\n\nI\'m going to stop up, one morning. I\'ll take a stool. Don\'t you tell anybody. I\'m supposed to work nights.',
    goals: [find('courier_1', 'The man with the letter'), find('view_9', 'The view from the rock')], pay: { gear: ['feet', 'weapon', 'trinket'] },
  },
  thought_better: {
    level: 31, name: 'Thought Better of It', giver: 'senna', after: ['sold_on'], minLevel: 29, weight: 1.4,
    text: 'There\'s only one other thing that does what I do. It comes down out of the sky, and it points at something, and that\'s that. It hasn\'t been here for a hundred and ninety years.\n\nBut where it did come down it left glass. You find it in the sand, like a root. I use it to teach with. It\'s what it looks like when somebody very strong has had second thoughts.\n\nI\'m down to my last one. There\'s some by the Quay, and there\'s some out west. And on your way there\'s an old king, up to his chin, who asks people things. Would you ask him what it was like? He\'ll have been standing there.',
    wait: 'Dig round it. Don\'t pull. It\'s been one piece for longer than anybody I know.',
    done: 'Look at that. You see where it was going? Straight down, and it meant it. And then there, about as deep as my arm, it\'s turned aside.\n\nThere was something under it. There was something down there, and it saw it, at the last moment, and it went round.\n\nI give one of these to every pupil, when they leave me. They ask what it\'s for. I tell them it\'s so that they\'ve got something in their pocket to hold on to, just before.\n\nHe said "nothing"? The king? Well. He\'d know.',
    goals: [find('ore_7', 'Storm glass, by the Quay'), find('ore_1', 'Storm glass, in the west'), find('riddle_1', 'The king up to his chin')], pay: { gear: ['offhand', 'trinket', 'hands'] },
  },
  late_not_dead: {
    level: 32, name: 'Late and Not Dead', giver: 'tahl', after: ['in_step'], minLevel: 30, weight: 1.5,
    text: 'I had a band once. I told you. Nine of them, with a drum. I was in front. I\'d said walk, walk, stop, and they were laughing, and they did it all together, for a joke.\n\nThere\'s a tree, east of the Awning, with rags on. You tie one on, and you say what you want. I did that, the first year. I\'ve not been past it since. I go round.\n\nWould you look if it\'s still up? It\'s a bit of red sash. And there\'s a rock, further south, where you can see all of the road at once. You might look down it for me, while you\'re there. I know. But you might look.',
    wait: 'Walk, walk, stop. Even you. You\'ve got careless.',
    done: 'It\'s still up. And what\'s it say? No, it doesn\'t say anything. It\'s a sash.\n\n"Let him be late and not dead." That\'s somebody else\'s? Next to mine?\n\nSo there\'s two of us who\'ve stood there. I\'d thought that they\'d all be for rain.\n\nYou looked down the road, and there was nobody. No. I know. But there were tracks? One, and one, and then a gap?\n\nThat\'s somebody who walks right. I don\'t know who it is. But that\'s somebody that somebody\'s taught.',
    goals: [find('ribbons_1', 'A red sash, still up'), find('view_5', 'All of the road at once')], pay: { gear: ['neck', 'feet', 'back'] },
  },
};
