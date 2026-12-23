import { collect, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Four hundred graves, talked to every Sunday, with nobody in them. Something came to see what was wanted. Levels 18 to 21. */
export const CHAPEL: Readonly<Record<string, TaleDraft>> = {
  light_coffins: {
    level: 18, name: 'Lift One End', giver: 'crake', after: ['ballast'],
    text: 'YOU THERE. Forgive me. You there. There\'s something wrong with my graves. I\'ve four hundred, and I know there\'s nothing in them but gravel, one is told, it\'s quite usual. But somebody has been getting out.\n\nThe ladies come every Sunday. They sit down, and each of them talks to hers for an hour. They\'ve done that for twenty years. I suppose if you knock at a door for so long, then something will come and see what you want. Go along the rows for me, and lift one end of seven. I\'ve a bad back. And I believe that I\'d rather not know.',
    wait: 'Bend your knees. You won\'t need to. But bend them.',
    done: 'Six came up with one hand. Then even the stones have gone. THE STONES HAVE LEFT. Forgive me.\n\nAnd the seventh wouldn\'t lift. You tried it twice.\n\nWhich row? By the wall. Yes. That one took six of us. I remember that nobody would look at anybody.\n\nI\'d be obliged if you didn\'t mention it. I\'d be particularly obliged if you didn\'t mention it at the Hard.',
    goals: [use('light_grave', 7, 'Coffins lifted', 'salt_chapel')], pay: { gear: ['waist', 'hands'] },
  },
  no_trouble: {
    level: 18, name: 'A Whale on the Lid', giver: 'florrie', after: ['jumper'],
    text: 'He came home with nothing on his feet. Well, he\'d been in the sea. So I thought, he\'ll want his boots, and they\'d be in his chest, off the Merry Dancer. What\'s left of her is across the water in the Bone Yard. Nobody goes in the chests. It\'s not thought nice.\n\nWould you look in six or so? His has got a whale on the lid. I did it with a hot poker, when we were courting. It came out more like a slipper.',
    wait: 'If he\'s in the window when you go by, give him a wave. He\'ll get there. It takes him a minute.',
    done: 'That\'s my whale. Was it empty? The boots gone, and his razor, and the good shirt. Now who\'d take a drowned man\'s razor, and leave the chest?\n\nWell, he\'ll have to have slippers.\n\nI don\'t ask him about it. I put his tea by him, and he holds it till it\'s cold, and then he gives it back to me with both hands. He never used to give it back.',
    goals: [use('folded_things', 6, 'Sea chests looked into', 'bone_yard')], pay: { gear: ['feet', 'ring'] },
  },
  gravel: {
    level: 19, name: 'Answers to William', giver: 'crake', after: ['light_coffins'],
    text: 'I\'ve found the stones. Or they\'ve found me, they were at morning prayers. They\'ve got up! It seems that one has only to call a heap of gravel William for eleven years, and bring it flowers, and in the end it feels that something is expected.\n\nThey\'re only going home. They\'ll get as far as somebody\'s kitchen, and they\'ll sit down, and it\'ll go through the chair. Put down seven for me, and read them what\'s on the card. "You were very good. You can be stones now." I wrote it this morning. You needn\'t shout.',
    wait: 'If one takes its hat off, it isn\'t a hat. Read it the card.',
    done: 'Did they go quietly? One of them said thank you? What sort of a voice was it?\n\nGravelly. No, naturally. I beg your pardon.\n\nDo you know, it was the best congregation that I ever had. They came to every service, and they stayed to the end, and I used to stand up there on a wet Sunday and think, NOBODY IS LISTENING.',
    goals: [useOn('Father Crake\'s Card', 'Reading out the card', 'dead', 'ballast', 7, 'Put down, and thanked', 'salt_chapel')], pay: { gear: ['legs', 'chest'] },
  },
  ribbon: {
    level: 19, name: 'More Grief Than Dead', giver: 'crake', after: ['light_coffins'],
    text: 'It\'s the crying, you see. I\'ve done the sum. Four hundred funerals, and at every one of them the whole town has wept, and wept thoroughly. AND ONE BODY. No. I didn\'t say that. I\'ve had a long day.\n\nSo there\'s all that grief, and nobody that it belongs to, and it has got up. It goes about at night, looking for somebody to be about. They\'ve got ribbon on, yards of it. If you\'d get me five lengths, I might be able to roll it up and put it away.',
    wait: 'When they draw breath, stop them. It\'s the second verse that does the harm.',
    done: 'This is all Petra\'s ribbon. She must have made a fortune.\n\nIt\'s heavy, for what it is. I\'ll put it in the drawer with the christening robe. We\'ve not had that out for seven years.\n\nPeople do come and ask me about that. Why are there no small children in the Haven, Father? What can be the matter with the place? And I say, WELL, THINK.',
    goals: [collect('keener', 5, 'Lengths of black ribbon', 'salt_chapel', 0.6)], pay: { gear: ['neck', 'wrists'] },
  },
  late_thole: {
    level: 19, name: 'So Good of You to Come', giver: 'crake', after: ['gravel', 'ribbon'], hard: true, weight: 1.6,
    text: 'There\'s one I can\'t shift. The Late Mr Thole. It was the best funeral we ever did, we had plumes, and Mrs Thole spoke for forty minutes. She made him up from beginning to end. I knew the man, he was perfectly ordinary. And now there\'s what she described, walking about up there.\n\nHe\'s very large. He\'s extremely considerate. He takes hold of one\'s hand, and asks if one is warm enough, and he doesn\'t let go. I\'ve lost a verger. Would you see to him? Try not to let him introduce you to anybody.',
    wait: 'He\'ll say that you shouldn\'t have. Agree with him.',
    done: 'He thanked you for coming? HE WOULD.\n\nI\'ve been to tell Mrs Thole. She had a little cry. Then she said, "Well, that\'s twice, Father. I don\'t think we\'ll run to plumes."\n\nShe asked me if he\'d suffered. I said, "Which?" And she gave me such a look. And then a biscuit.',
    goals: [kill('late_thole', 1, 'The Late Mr Thole seen off', 'salt_chapel')], pay: { gear: ['weapon', 'offhand', 'waist'], rarity: 'rare' },
  },
  proof: {
    level: 20, name: 'Proof of Life', giver: 'colm', after: ['smoke', 'no_trouble'],
    text: 'I\'ve watched him through the glass since February. He\'s got my chair. He\'s got my side of the bed. And I can\'t go home and tell him to hop it, because I\'m dead, aren\'t I? And he\'s deader. He\'s got the better claim.\n\nIt\'s not only mine. They\'re all off home, the Empties, they come up that stair thinking they\'re us. So here\'s my pipe. I lit it this morning. Get one of them good and tired, and hold that under its nose. That\'s a living man\'s pipe. I\'ve said so to myself so often, I\'d like a second opinion.',
    wait: 'Keep it going. It\'s got to be warm. I don\'t know why, I\'d just feel better.',
    done: 'And they lay down? Just like that?\n\nIt\'s a terrible thing, but I felt sorry for them. They\'d only got the one idea, and it was a nice one. Go home, sit down, don\'t upset anybody. I was never as good at it as that. I used to come in shouting about the gate.\n\nMind you, somebody should. I can see it from here. It\'s hanging off.',
    goals: [useOn('Colm\'s Pipe', 'Holding it under the nose', 'weak', 'empty', 6, 'Empties shown the pipe', 'drowned_stair')], pay: { gear: ['chest', 'feet'] },
  },
  chief_mourner: {
    level: 21, name: 'Taken So Young', giver: 'sim', after: ['proof'], hard: true, weight: 1.7,
    text: 'It\'s got all our names. It\'s at the top of the Stair, with nine faces, and they take turns. It\'s all the crying that anybody\'s ever done about us, and it goes down the list. "Simeon Daw, taken so young." I was fourteen. I had spots.\n\nAnd you lie there, and you think, maybe I am. Four of the lads have got up in the night and gone along and lain down in front of it. They\'re not hurt. They just think that they ought to be. I\'d like to not be cried at for a bit. Would you mind?',
    wait: 'When it breathes in, that\'s the time. All nine do it at once.',
    done: 'They got up! All four. They said they were starving.\n\nIt did my dad as well, did you hear? It had got him just right. Only he wasn\'t crying. He was saying, "I\'m sorry, Mrs Rowan. I\'m sorry, Mrs Rowan." There wasn\'t any more to it than that.\n\nWhat\'s he sorry to her for? It was Mr Rowan who fetched me. He handed me down into the boat, and he said, sit still. He\'ll have got home all right. Won\'t he?',
    goals: [kill('chief_mourner', 1, 'The Chief Mourner hushed', 'drowned_stair')], pay: { gear: ['weapon', 'head', 'back'], rarity: 'rare' },
  },
};
