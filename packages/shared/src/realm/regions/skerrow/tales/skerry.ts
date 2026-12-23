import { ask, by, escort, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Sixty dead men and their socks, a bottle, and what time it was. Levels 19 to 22. */
export const SKERRY: Readonly<Record<string, TaleDraft>> = {
  smoke: {
    level: 19, name: 'Mist With a Chimney', giver: 'tib', ender: 'owen', after: ['eggs'], weight: 0.5,
    text: 'I\'m going to do it. No, you\'re going to do it, I\'ve got the horses. You go up the north road, right to the top, and you keep going after it says not to. There\'s a sign. It says "Plague", and you can see where it used to say "Flooding".\n\nAnd take the basket. There\'s eggs in it, and a pair of drawers, and about nine pounds of tobacco, that I\'ve been asked to leave on a rock. If it\'s monks, I\'ll eat the hat.',
    wait: 'North till there\'s no more north. Say Tib sent you. No, don\'t.',
    done: 'Shut the gate. Shut the gate! Were you followed?\n\nRight. Well, you\'ve seen us. I\'m Owen Tarry, lost with the Petrel. That\'s Walt, lost with the Rose, and he\'s Colm, off the Merry Dancer. There\'s sixty of us. We\'re all extremely dead. There was a lovely service.\n\nIt was only meant to be for the one winter. Is that eggs?',
    goals: [see('Find out who lights that stove')], pay: { goods: { boiled_egg: 3 } },
  },
  accounts: {
    level: 20, name: 'For One Winter', giver: 'owen', ender: 'thole', after: ['smoke'], weight: 0.5,
    text: 'The herring went. That was the start of it. One winter we ate the candles. Then Agnes Thole sat down with a pencil. The owners pay a penny a ton, for the widows, for each ship that\'s lost here. So there\'d have to be widows.\n\nNobody was to be hurt. Foreign crews got ten shillings, and a new name, and went home by the back way. Us, we were to sit up here till spring. Only there was never a way to stop. If one of us is alive then we all are, and it\'s a hanging, for her, and for every woman who ever signed. I\'ve written and asked her how long. Would you go and ask it to her face?',
    wait: 'She\'ll give you a biscuit. Get the answer first.',
    done: 'How long. Oh, dear. He was always one for "how long".\n\nI\'ve sixty to feed up there, and their wives to feed down here, and four hundred on the books at Dawnhold. If it stops, it must stop all on one day, with nobody owed a penny. I\'ve been trying to get it to come out for nineteen years. I\'m only ever one ship short.\n\nI\'m not a wicked woman. I\'ve looked into it. Have a biscuit, dear, and tell me who else you\'ve told.',
    goals: [see('Ask Agnes Thole how long')], pay: { goods: { suet_pudding: 2, potion: 1 } },
  },
  suet: {
    level: 20, name: 'The Lid', giver: 'owen', after: ['smoke'], weight: 0.7,
    text: 'Nell does a suet pudding. I\'ve tried to make it every Sunday for eleven years. I\'ve got the suet, I\'ve got the flour, I know that there\'s a bit of onion. And it comes out like a boot. The lads are very good about it. They\'ve built a wall.\n\nWould you ask her? You can\'t say who it\'s for. Say it\'s somebody you know. Just find out what it is that I do wrong.',
    wait: 'Don\'t say it\'s me. She\'ll know it\'s me. But don\'t say it.',
    done: 'Leave it alone. Two hours. And she said that, she said "trust it"?\n\n"It\'s still there when he\'s not looking."\n\nThat\'s the pudding she\'s talking about. Isn\'t it?\n\nWalt! Put the lid on! Put the lid on, and come away from it, and nobody\'s to go near it for two hours! I\'m going to sit on my hands.',
    goals: [ask('nell', 'Ask Nell about the pudding', 'Somebody you know. I see. And he\'s been lifting the lid, has he, to have a look? You tell somebody you know that he\'s to leave it alone. Two hours. He\'s to put the lid on, and go and sit down, and trust it. He never could. Tell him that it\'s still there when he\'s not looking.')], pay: { gear: 'ring', goods: { suet_pudding: 2 } },
  },
  kale: {
    level: 20, name: 'Good at Being Dead', giver: 'aldred', after: ['smoke'],
    text: 'I\'m the only man in Skerrow who was ever any good at it. The rest of them mope. I\'ve a bed of kale up on the Stair, out of the wind, and I\'ve got a chair, and it\'s been nine years since anybody asked me what I was thinking.\n\nThe trouble is the ones who come up the steps. They stand in it. They\'ve no feeling for a bed at all. And there\'ll be a frost tonight. If you\'d cover seven of the heads, and move the company along? If a voice asks you whether I\'m cold, I\'m not. That isn\'t her. It\'s much worse. It\'s polite.',
    wait: 'Tuck it in at the sides. It likes to feel that somebody\'s made an effort.',
    done: 'Splendid. There\'s one for you. Boil it for an hour, throw away the water, and then throw away the kale.\n\nThey\'ve begun talking about going home, haven\'t they? They\'ve all started shaving.\n\nI shall be asked. I shall say somebody ought to stay and keep the place aired. It isn\'t true, it\'s only that I\'m happy. I\'ve looked at that from every side, in my chair, and it\'s selfish, and I\'m going to do it.',
    goals: [use('kale', 7, 'Heads of kale tucked in', 'drowned_stair'), kill('empty', 6, 'Company moved along', 'drowned_stair')], pay: { gear: ['wrists', 'legs'] },
  },
  are_you_there: {
    level: 20, name: 'Number One', giver: 'isa', ender: 'edric', after: ['smoke', 'rum'], weight: 0.6,
    text: 'This came in, in the autumn. Green bottle. It\'s got a one in the corner, and a drawing of some rain. It says, "Are you there?" That\'s the whole of it.\n\nI\'ve asked off every boat that puts in. I say, have you a brother? They think I\'m simple. But you can\'t leave a thing like that. If somebody asks, somebody ought to say.\n\nYou\'ve been further up this coast than I have. Try it on whoever\'s up there. I don\'t need to be told who\'s up there.',
    wait: 'He can have the bottle if he wants it. The flower\'s mine.',
    done: 'That\'s his rain. He does it with the side of the nib.\n\nNumber one. But then he never had any of mine. I\'ve sent him four hundred letters. I gave them to Mr Lusk, for the post.\n\nEight years. He\'ll have thought, well, he\'ll have found a reason. He always finds some reason why one couldn\'t help it. He\'ll have been so kind about it. Has anybody got any paper?',
    goals: [see('Find whose rain it is')], pay: { gear: 'neck' },
  },
  yes: {
    level: 20, name: 'Yes', giver: 'edric', after: ['are_you_there'], weight: 0.9,
    text: 'I\'ve written it nine times. They were all four pages, and I\'ve burnt them. This one says "Yes". And I\'ve put in the weather. It\'s clearing up slightly, from the left.\n\nIt can\'t go in a bottle, the current only comes north. It can\'t go by the post. Would you carry it? He\'ll be at the very bottom of the country, on the beach, just up from a village that shouts. He\'ll tell you that he isn\'t waiting for anything. He\'ll have the kettle on.',
    wait: 'South, as far as there is any. If he\'s counting something, let him finish.',
    done: 'What did he do?\n\nHe read it, and folded it up, and said, "Well, that\'s all right, then." And after that he walked into the sea up to his knees, and stood there. In his good shoes.\n\nYes. That\'s him. At home he used to do it with the duck pond.',
    goals: [explore('drowned_stair', 'The beach at the bottom of the fen', { at: by('mudhaven_harbour'), r: 110 })], pay: { gear: ['back', 'trinket'] },
  },
  what_time: {
    level: 21, name: 'Two Chops', giver: 'isa', after: ['chief_mourner', 'light_coffins', 'are_you_there'], weight: 0.8,
    text: 'I\'ll say this once, and then I\'m going to gut these.\n\nNell Tarry buys two chops of a Friday. I\'ve seen her do it for eleven years. I see what Petra sells in tobacco. I can count, it\'s the one thing I do. So I know where theirs are, I\'ve always known. And if theirs are up there, and not one of them can look at me, then I know about mine.\n\nEight years I\'ve waited for somebody to walk down here and say it. I\'m tired. Go and ask Corwen Daw what time it was. That\'s all. Just ask him what time.',
    wait: 'He\'ll be in. He\'s always in.',
    done: 'A quarter past four.\n\nHe came down. Corwen. He stood where you\'re standing, and got it all out, and then he was sick in the harbour, and then he looked better. I gave him a cloth.\n\nSo Davin went back for the boy. And the boy went back for the cat. He\'d have been so cross with that cat.\n\nBy the wall, is he? I never knew where to stand.',
    goals: [ask('daw', 'Ask Corwen Daw what time it was', 'What time? Oh, God. A quarter past four. It was getting light. It was the wrong storm, it was ten times what we\'d asked for. The boat was full, and my Sim had gone back below for the cat, and Davin said, I\'ll get him. And he handed him down to me. And then there wasn\'t a ship there. We found him on the Thursday. He\'s by the wall. He\'s the only one who is. Tell her I\'m coming. Tell her I\'m coming down now.')], pay: { gear: ['ring', 'hands'] },
  },
  last_boat: {
    level: 22, name: 'Mind the Pudding', giver: 'owen', ender: 'nell', after: ['what_time', 'hawser', 'mast', 'suet'], hard: true, weight: 1.8,
    text: 'We\'ve had a talk. There was a good deal of shouting. And then young Sim got up, and he said there\'s a woman down there who\'s had to sit by herself for eight years because we hadn\'t the guts. Nobody shouted after that.\n\nSo we\'re going home. All of us, on one day, in one boat, and if they want to hang us they\'ll need more rope. There\'s some on the path who won\'t like it. They think that it\'s them who\'s expected. Would you go in front? I\'ve got a pudding, and I\'ve to keep it level.',
    wait: 'Don\'t run. If I run, it\'ll sink in the middle.',
    done: 'He put it down in front of me, on my own table, and it was perfect. Eleven years. I could have killed him.\n\nThey came up the street at noon. There wasn\'t a sound. All the doors were open, and we stood there, and they stood there, and nobody knew who was to start. And then Florrie Skell said, "Well, wipe your feet."\n\nYou\'ll have heard us. I should think they heard us in Dawnhold.\n\nThat\'s sixty in. And one by the wall.',
    goals: [escort('owen', 'drowned_stair', [['empty', 'empty'], ['pallbearer', 'empty'], ['empty', 'empty', 'keener']], 21, 'Owen walked down to the boat', 'Down there, look, at the bottom. Una\'s put a mast in her! Where would she get a mast? In you get, lads. Budge up. Budge up, and mind the pudding.')], pay: { gear: ['chest', 'legs', 'head'], rarity: 'rare' },
  },
  nil_return: {
    level: 22, name: 'It\'s for the Form', giver: 'quince', after: ['last_boat'], weight: 0.9,
    text: 'I\'ve got sixty perjurers, four hundred false certificates, and nineteen years of ships. It\'s the largest thing that anybody in the Excise has ever found. They\'d give me a desk. I think there\'d be a window.\n\nI\'ve written the report. It asks for lives lost on this coast, for the whole of the period. I\'ve put "One". I\'ve put his name, and that he was fetching a boy. That\'s all I\'ve put. Would you hand it in for me, at Dawnhold? I don\'t trust myself on the stairs. I might go up them.',
    wait: 'The Excise is by the river. There\'s a slot. It\'s easier if you don\'t look at it for long.',
    done: '"Is that all?" Is that what they said? Well, yes. It\'s all that I could find a body for.\n\nI thought I might stay on. If the ships are going to start arriving, somebody ought to count them. And I\'ve been asked to dinner. By Mr Daw! He says that he\'s eating.',
    goals: [explore('wreckers_beach', 'The capital, and the slot', { at: by('dawnhold'), r: 110 })], pay: { gear: ['offhand', 'back'], goods: { potion: 3 } },
  },
};
