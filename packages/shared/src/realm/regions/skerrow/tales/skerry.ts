import { ask, by, escort, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Sixty dead men and their socks, a bottle, and what time it was. Levels 19 to 22. */
export const SKERRY: Readonly<Record<string, TaleDraft>> = {
  smoke: {
    level: 19, name: 'Mist With a Chimney', giver: 'tib', ender: 'owen', after: ['eggs'], weight: 0.5,
    text: 'Go right up the north road, past the sign. It says "Plague", and you can see where it used to say "Flooding".\n\nAnd take the basket. If it\'s monks, I\'ll eat the hat.',
    calls: 'Say Tib sent you! No, don\'t!',
    wait: 'North till there\'s no more north. Say Tib sent you. No, don\'t.',
    done: 'Shut the gate! Were you followed?\n\nRight. I\'m Owen Tarry, lost with the Petrel. That\'s Walt, lost with the Rose. There\'s sixty of us. We\'re all extremely dead. There was a lovely service. It was only meant to be for the one winter. Is that eggs?',
    goals: [see('Find out who lights that stove')], pay: { goods: { boiled_egg: 3 } },
  },
  accounts: {
    level: 20, name: 'For One Winter', giver: 'owen', ender: 'thole', after: ['smoke'], weight: 0.5,
    text: 'The owners pay the widows, for each ship that\'s lost here. So there\'d have to be widows.\n\nIf one of us is alive then we all are, and it\'s a hanging. Ask Agnes Thole how long.',
    calls: 'She\'ll give you a biscuit! Get the answer first!',
    wait: 'She\'ll give you a biscuit. Get the answer first.',
    done: 'How long. He was always one for "how long".\n\nIt must stop all on one day, with nobody owed a penny. I\'m only ever one ship short. Have a biscuit, dear, and tell me who else you\'ve told.',
    goals: [see('Ask Agnes Thole how long')], pay: { goods: { suet_pudding: 2, potion: 1 } },
  },
  suet: {
    level: 20, name: 'The Lid', giver: 'owen', after: ['smoke'], weight: 0.7,
    text: 'Nell does a suet pudding. Eleven years I\'ve tried to make it, and it comes out like a boot. The lads have built a wall.\n\nWould you ask her what I do wrong?',
    calls: 'Don\'t say it\'s me! She\'ll know it\'s me! But don\'t say it!',
    wait: 'Don\'t say it\'s me. She\'ll know it\'s me. But don\'t say it.',
    done: 'Leave it alone. Two hours. "It\'s still there when he\'s not looking." That\'s the pudding she\'s talking about. Isn\'t it?\n\nWalt! Put the lid on, and nobody\'s to go near it! I\'m going to sit on my hands.',
    goals: [ask('nell', 'Ask Nell about the pudding', 'Somebody you know. I see. And he\'s been lifting the lid, has he, to have a look? You tell somebody you know that he\'s to leave it alone. Two hours. He\'s to put the lid on, and go and sit down, and trust it. He never could. Tell him that it\'s still there when he\'s not looking.')], pay: { gear: 'ring', goods: { suet_pudding: 2 } },
  },
  kale: {
    level: 20, name: 'Good at Being Dead', giver: 'aldred', after: ['smoke'],
    text: 'I\'m the only man here who was ever any good at being dead. I\'ve a bed of kale up on the Stair.\n\nThere\'ll be a frost. If you\'d cover seven, and move six of the Empties off it?',
    calls: 'Tuck it in at the sides! It likes to feel that somebody\'s made an effort!',
    wait: 'Tuck it in at the sides. It likes to feel that somebody\'s made an effort.',
    done: 'There\'s one for you. Boil it for an hour, throw away the water, and then throw away the kale.\n\nThey\'ve begun talking about going home. I shall say somebody ought to stay and keep the place aired. It isn\'t true, it\'s only that I\'m happy.',
    goals: [use('kale', 7, 'Heads of kale tucked in', 'drowned_stair'), kill('empty', 6, 'Company moved along', 'drowned_stair')], pay: { gear: ['wrists', 'legs'] },
  },
  are_you_there: {
    level: 20, name: 'Number One', giver: 'isa', ender: 'edric', after: ['smoke', 'rum'], weight: 0.6,
    text: 'This came in. Green bottle. It says, "Are you there?" If somebody asks, somebody ought to say.\n\nTry it on whoever\'s up the top of this coast. I don\'t need to be told who.',
    calls: 'He can have the bottle. The flower\'s mine.',
    wait: 'He can have the bottle if he wants it. The flower\'s mine.',
    done: 'That\'s his rain. He does it with the side of the nib. But I\'ve sent him four hundred letters. I gave them to Mr Lusk, for the post.\n\nEight years. He\'ll have found a reason, and been so kind about it. Has anybody got any paper?',
    goals: [see('Find whose rain it is')], pay: { gear: 'neck' },
  },
  yes: {
    level: 20, name: 'Yes', giver: 'edric', after: ['are_you_there'], weight: 0.9,
    text: 'I\'ve written it nine times. The rest were four pages. This one says "Yes". And I\'ve put in the weather.\n\nWould you carry it? He\'ll be on the beach at Mudhaven, at the bottom of the country.',
    calls: 'He\'ll say he isn\'t waiting for anything! He\'ll have the kettle on!',
    wait: 'South, as far as there is any. If he\'s counting something, let him finish.',
    done: 'What did he do?\n\nHe read it, and said, "Well, that\'s all right, then." And after that he walked into the sea up to his knees. In his good shoes. Yes. That\'s him. At home he used to do it with the duck pond.',
    goals: [explore('drowned_stair', 'The beach at the bottom of the fen', { at: by('mudhaven_harbour'), r: 110 })], pay: { gear: ['back', 'trinket'] },
  },
  what_time: {
    level: 21, name: 'Two Chops', giver: 'isa', after: ['chief_mourner', 'light_coffins', 'are_you_there'], weight: 0.8,
    text: 'Nell Tarry buys two chops of a Friday. I can count. So I know where theirs are. And if not one of them can look at me, then I know about mine.\n\nGo and ask Corwen Daw what time it was.',
    calls: 'That\'s all. Just ask him what time. He\'s always in.',
    wait: 'He\'ll be in. He\'s always in.',
    done: 'A quarter past four.\n\nHe came down and got it all out, and then he was sick in the harbour.\n\nSo Davin went back for the boy. And the boy went back for the cat. By the wall, is he? I never knew where to stand.',
    goals: [ask('daw', 'Ask Corwen Daw what time it was', 'What time? Oh, God. A quarter past four. It was getting light. It was the wrong storm, it was ten times what we\'d asked for. The boat was full, and my Sim had gone back below for the cat, and Davin said, I\'ll get him. And he handed him down to me. And then there wasn\'t a ship there. We found him on the Thursday. He\'s by the wall. He\'s the only one who is. Tell her I\'m coming. Tell her I\'m coming down now.')], pay: { gear: ['ring', 'hands'] },
  },
  last_boat: {
    level: 22, name: 'Mind the Pudding', giver: 'owen', ender: 'nell', after: ['what_time', 'hawser', 'mast', 'suet'], hard: true, weight: 1.8,
    text: 'There\'s a woman who\'s sat by herself for eight years because we hadn\'t the guts. So we\'re going home. All of us, in one boat.\n\nThere\'s some on the path who won\'t like it. Would you go in front?',
    calls: 'I\'ve got a pudding, and I\'ve to keep it level! Don\'t run!',
    wait: 'Don\'t run. If I run, it\'ll sink in the middle.',
    done: 'It was perfect. Eleven years. I could have killed him.\n\nThey came up the street at noon, and nobody knew who was to start. And then Florrie Skell said, "Well, wipe your feet." You\'ll have heard us. That\'s sixty in. And one by the wall.',
    goals: [escort('owen', 'drowned_stair', [['empty', 'empty'], ['pallbearer', 'empty'], ['empty', 'empty', 'keener']], 21, 'Owen walked down to the boat', 'Down there, look, at the bottom. Una\'s put a mast in her! Where would she get a mast? In you get, lads. Budge up. Budge up, and mind the pudding.')], pay: { gear: ['chest', 'legs', 'head'], rarity: 'rare' },
  },
  nil_return: {
    level: 22, name: 'It\'s for the Form', giver: 'quince', after: ['last_boat'], weight: 0.9,
    text: 'I\'ve got sixty perjurers. They\'d give me a desk. I think there\'d be a window.\n\nThe report asks for lives lost. I\'ve put "One". Would you hand it in, at Dawnhold? I don\'t trust myself on the stairs.',
    calls: 'There\'s a slot, by the river! Don\'t look at it for long!',
    wait: 'The Excise is by the river. There\'s a slot. It\'s easier if you don\'t look at it for long.',
    done: '"Is that all?" Well, yes. It\'s all that I could find a body for.\n\nIf the ships are going to start arriving, somebody ought to count them. And I\'ve been asked to dinner. By Mr Daw! He says that he\'s eating.',
    goals: [explore('wreckers_beach', 'The capital, and the slot', { at: by('dawnhold'), r: 110 })], pay: { gear: ['offhand', 'back'], goods: { potion: 3 } },
  },
};
