import { ask, kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The box nobody has signed for (hollowdown/tales/hatbox.ts), where everything is owed to somebody. */
export const HATBOX: Readonly<Record<string, TaleDraft>> = {
  hatbox: {
    level: 31, name: 'It Has Got to Be Brass', giver: 'orru', ender: 'lio', after: ['first_cup'], minLevel: 29,
    text: 'Saltgate. It\'s a gate, and there\'s a boy in uniform who stands at it. I never heard that anybody sent him anything.\n\nYou\'ll go by the Feet. There\'s a crew there that plays with cups and pebbles, and they\'ll offer you double or nothing for the box. Don\'t play. I had a cousin who played, he was a Nine-Fathom like me. He\'s a Two now.',
    wait: 'By the Feet, and the pebble men will want a word. Then ask at Saltgate for the one who holds the ruler.',
    done: 'For the gate? I\'m on the gate! I\'m sort of the keeper, on Tuesdays, when Osmer\'s at his lunch! Is it a badge? It\'s got to be a brass badge, a proper one, with a number.\n\nIt\'s cloth, isn\'t it. You can tell from the noise.\n\nAnd whoever it\'s for, have they been at their gate all this time? Every day? Nobody could do that, you\'d want a wee. I\'m only saying.',
    goals: [kill(['short_seller', 'slinger'], 8, 'Pebble men, unplayed', 'the_feet'), see('Ask at the gate of Saltgate')], pay: { gear: ['hands', 'legs'] },
  },
  hatbox_glass: {
    level: 32, name: 'It Suits You', giver: 'lio', ender: 'aunt', after: ['hatbox'],
    text: 'There\'s people who can see things that haven\'t happened yet! In glass! They don\'t tell the Measure, because it isn\'t legal, but everybody knows. There\'s an aunt.\n\nSo you could just ask her who it\'s for. I\'d ask about my exam. They camp by the Glass Field, only some of them have gone a bit funny, the ones with the mirrors, and they don\'t like you looking. Don\'t look in the mirrors! I looked in one and I was ever so old, and I still only had the ruler on Tuesdays.',
    wait: 'The Glass Field, and then the camp. They call it Where You Are. I know. It\'s very annoying.',
    done: 'I remember this. You give it to her, and she sits down. It is a kitchen chair. She has beans.\n\nThen she puts it on your head. No. On hers? No, it\'s yours, I\'m looking straight at it. How odd. It suits you.\n\nI have told you too much. You\'ll have forgotten the important part by the time you get there, you did last time as well.',
    goals: [kill(['mirror_blade', 'mirror_bow', 'burning_glass'], 8, 'Mirror folk, not looked at', 'glass_field'), see('Ask the Aunt')], pay: { gear: ['back', 'ring'] },
  },
  hatbox_shore: {
    level: 34, name: 'Sealed, by Law', giver: 'aunt', ender: 'ebbe', after: ['hatbox_glass'],
    text: 'Today you are on the Salt Shore, and there are officers. They have seen a box with a lid tied down, and anything sealed is water. That is the law. They are going to pour it out to see.\n\nYou don\'t let them. I\'ve always liked that afternoon. Then you ask Ebbe about a gate, and he tells you that he hasn\'t got one, and he tells you about the frogs. You needn\'t listen to the part about the frogs.',
    wait: 'You\'re on the shore. You\'re just coming up to them. Mind the log.',
    done: 'Gate? We\'ve no gate. A gate would look as though there were something behind it.\n\nBut I\'ll tell you who does have one. The kings. There\'s a door at the top of the Broken Stair, and doormen on it, and they\'ve not had a wage since before salt. If anybody\'s owed a hat, it\'s them. I\'ll come along as far as the frogs. The frogs we haven\'t got.',
    goals: [kill(['officer', 'crossbow'], 8, 'Officers, unsatisfied', 'hook_shore'), see('Ask Ebbe Saltwater about a gate')], pay: { gear: ['shoulders', 'waist'] },
  },
  hatbox_doormen: {
    level: 35, name: 'Not Had a Wage Since', giver: 'ebbe', ender: 'rasko', after: ['hatbox_shore'], hard: true, weight: 1.5,
    text: 'The Broken Stair, then. They were told to let nobody up until the king came down, and he isn\'t coming down, he\'s a statue. They won\'t have it. You can\'t reason with a man who\'s never been contradicted by anybody but the weather.\n\nI\'d not go alone. If the hat\'s for one of them I\'ll eat it. With salt. After that, there\'s a man on the Tomb Road with camels. He\'ll take one look at you and name a price.',
    wait: 'The Broken Stair, and mind what falls. Then the man with the camels. Say a lower number.',
    done: 'You walked in and you walked out. I don\'t get many of those. I\'d a camel saddled.\n\nSo they weren\'t keeping a gate, they were keeping a rule. My sister\'s like that about feed. And yours is stood there still, and nobody\'s ever sent word that it\'s enough? Somebody should say it. That\'s what I\'d put in a box.',
    goals: [kill(['doorman', 'servant', 'buried_archer', 'table_stone'], 8, 'Doormen dismissed', 'broken_stair'), see('Ask the camel man on the Tomb Road')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  hatbox_on: {
    level: 35, name: 'Out of the Sun', giver: 'rasko', ender: 'frostmere:thole', after: ['hatbox_doormen'], minLevel: 32, weight: 0.4,
    text: 'You\'ve tried everybody with a gate. Then try somebody without. A caravan came by with a man who\'d been to Hearthmere, and he said there\'s a doorkeeper there who hasn\'t got a door. I thought, well, he\'ll have the time.\n\nIt\'s a long way north. If you\'ve been through the Highmarch, there\'s horses that\'ll take you back there, and that\'s half of it. But go by the Awning first. That\'s a good hat, and it\'s going to snow on it. Nele will sew you something.',
    wait: 'The Long Awning, and then north, till your breath shows. Ask for the doorkeeper. Be nice about the door.',
    done: 'Halt. Who goes. Is that a hat?\n\nFor a gate. I see. And has she still got it? The gate? It\'s there, is it, when she looks?\n\nSorry. That\'s nice. That\'s very nice for her. You bring that in out of the snow. We can\'t shut anything, but there\'s a corner.',
    goals: [[ask('nele', 'Have Nele sew the box a cover', 'It\'s a bit of a sail, and a bit of somebody\'s good tablecloth. There. You\'re halfway, you know. I say that to everybody, because it cheers them up. But with that box I\'ve worked it out on my fingers, and you\'re a good bit over.')], [see('Ask the doorkeeper of Hearthmere')]], pay: { goods: { potion: 2, swift: 1 } },
  },
};
