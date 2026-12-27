import { collect, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Four hundred graves, talked to every Sunday, with nobody in them. Something came to see what was wanted. Levels 18 to 21. */
export const CHAPEL: Readonly<Record<string, TaleDraft>> = {
  light_coffins: {
    level: 19, name: 'Lift One End', giver: 'crake', after: ['in_his_cupboard'], minLevel: 18,
    text: 'There\'s only GRAVEL in them. There. I\'ve said it. One puts in a respectable weight, and one doesn\'t look up.\n\nBut lately somebody has been getting out. Go along the rows for me, and lift one end of six coffins. I\'d rather not know.',
    calls: 'Bend your knees! You won\'t need to! But bend them!',
    wait: 'Bend your knees. You won\'t need to. But bend them.',
    done: 'Then even THE STONES HAVE LEFT. Forgive me.\n\nAnd the sixth wouldn\'t lift. By the wall. Yes. That one took six of us. I\'d be particularly obliged if you didn\'t mention it at the Hard.',
    goals: [use('light_grave', 6, 'Coffins lifted', 'salt_chapel')], pay: { gear: ['waist', 'hands'] },
  },
  no_trouble: {
    level: 18, name: 'A Whale on the Lid', giver: 'florrie', after: ['jumper', 'over_the_water'],
    text: 'He came home with nothing on his feet. Well, he\'d been in the sea.\n\nHis boots will be in his chest, over the hill, in the Bone Yard. Would you look in six or so?',
    calls: 'His has got a whale on the lid! I did it with a poker! It looks like a slipper!',
    wait: 'If he\'s in the window when you go by, give him a wave. He\'ll get there. It takes him a minute.',
    done: 'That\'s my whale. The boots gone, and his razor, and the good shirt. Now who\'d take a drowned man\'s razor, and leave the chest?\n\nI put his tea by him, and he holds it till it\'s cold, and then he gives it back.',
    goals: [use('folded_things', 6, 'Sea chests looked into', 'bone_yard')], pay: { gear: ['feet', 'ring'] },
  },
  gravel: {
    level: 19, name: 'Answers to William', giver: 'crake', after: ['light_coffins', 'smoke'], minLevel: 18,
    text: 'I\'ve found the stones. They were at morning prayers! One calls gravel William for eleven years, and it feels that something is expected.\n\nPut down five, and read them this card. "You can be stones now."',
    calls: 'If one takes its hat off, duck! It isn\'t a hat! You needn\'t shout!',
    wait: 'If one takes its hat off, duck. It isn\'t a hat. Then read it the card.',
    done: 'One of them said thank you? What sort of a voice was it? Gravelly. No, naturally.\n\nDo you know, it was the best congregation that I ever had. They stayed to the end, and I used to stand up there and think, NOBODY IS LISTENING.',
    goals: [useOn('Father Crake\'s Card', 'Reading out the card', 'dead', 'ballast', 5, 'Put down, and thanked', 'salt_chapel')], pay: { gear: ['legs', 'chest'] },
  },
  ribbon: {
    level: 20, name: 'More Grief Than Dead', giver: 'crake', after: ['light_coffins', 'smoke'], minLevel: 18,
    text: 'Four hundred funerals. AND ONE BODY. No. I didn\'t say that.\n\nSo there\'s all that grief, and nobody that it belongs to, and it goes about at night in ribbon. Get me five lengths.',
    calls: 'When they draw breath, stop them! It\'s the second verse that does the harm!',
    wait: 'When they draw breath, stop them. It\'s the second verse that does the harm.',
    done: 'I\'ll put it in the drawer with the christening robe. We\'ve not had that out for seven years.\n\nPeople do come and ask me. Why are there no small children in the Haven, Father? And I say, WELL, THINK.',
    goals: [collect('keener', 5, 'Lengths of black ribbon', 'salt_chapel', 0.6)], pay: { gear: ['neck', 'wrists'] },
  },
  late_thole: {
    level: 20, name: 'So Good of You to Come', giver: 'crake', after: ['gravel', 'ribbon'], hard: true, weight: 1.6,
    text: 'There\'s one I can\'t shift. The Late Mr Thole. His widow made him up from beginning to end, and now there\'s what she described, walking about.\n\nHe takes one\'s hand, and he doesn\'t let go.',
    calls: 'He\'ll say that you shouldn\'t have! Agree with him!',
    wait: 'He\'ll say that you shouldn\'t have. Agree with him.',
    done: 'He thanked you for coming? HE WOULD.\n\nI\'ve told Mrs Thole. She said, "Well, that\'s twice, Father. I don\'t think we\'ll run to plumes." She asked me if he\'d suffered. I said, "Which?" And she gave me such a look. And then a biscuit.',
    goals: [kill('late_thole', 1, 'The Late Mr Thole seen off', 'salt_chapel')], pay: { gear: ['weapon', 'offhand', 'waist'], rarity: 'rare' },
  },
  proof: {
    level: 20, name: 'Proof of Life', giver: 'colm', after: ['smoke'], minLevel: 19,
    text: 'There\'s one gone home to my wife, and he\'s got my chair. And I can\'t tell him to hop it, because I\'m dead, aren\'t I?\n\nThey come up the Stair thinking they\'re us. Tire five of them, and hold my pipe under their noses.',
    calls: 'Keep it going! That\'s a living man\'s pipe! I\'d like a second opinion!',
    wait: 'Keep it going. It\'s got to be warm. I don\'t know why, I\'d just feel better.',
    done: 'And they lay down? I felt sorry for them. They\'d only got the one idea, and it was a nice one. Go home, sit down, don\'t upset anybody.\n\nI used to come in shouting about the gate. I can see it from here. It\'s hanging off.',
    goals: [useOn('Colm\'s Pipe', 'Holding it under the nose', 'weak', 'empty', 5, 'Empties shown the pipe', 'drowned_stair')], pay: { gear: ['chest', 'feet'] },
  },
  chief_mourner: {
    level: 21, name: 'Taken So Young', giver: 'sim', after: ['proof', 'you_never_saw_me'], hard: true, weight: 1.7,
    text: 'There\'s a thing at the top of the Stair, crying. "Simeon Daw, taken so young." I was fourteen. I had spots.\n\nFour of the lads have lain down in front of it. I\'d like to not be cried at. Would you mind?',
    calls: 'When it breathes in, that\'s the time! All nine faces at once!',
    wait: 'When it breathes in, that\'s the time. All nine faces do it at once.',
    done: 'They got up! They said they were starving.\n\nIt did my dad\'s voice as well. Only he wasn\'t crying. He was saying, "I\'m sorry, Mrs Rowan." What\'s he sorry to her for? It was Mr Rowan who fetched me. He\'ll have got home all right. Won\'t he?',
    goals: [kill('chief_mourner', 1, 'The Chief Mourner hushed', 'drowned_stair')], pay: { gear: ['weapon', 'head', 'back'], rarity: 'rare' },
  },
};
