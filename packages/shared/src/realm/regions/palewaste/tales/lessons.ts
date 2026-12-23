import { by, collect, explore, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** One for each trade. Level 37. */
export const LESSONS: Readonly<Record<string, TaleDraft>> = {
  nine_tenths: {
    level: 37, name: 'Nine Tenths of It', giver: 'averil', after: ['expected'], weight: 1.2, classId: 'warrior',
    text: 'Stand there. Good. How long can you do that for? No, don\'t tell me, everybody says a number.\n\nIt\'s nine tenths of it. The hitting\'s nothing, a goat can hit. It\'s standing in one place while something looks at you, and not saying to yourself, "I might just move that foot."\n\nThere\'s a gate, a long way west, and the best standers in the world. Pick a spot in front of the tall tower, and stand opposite. One of them\'ll blink. They blink about once a year. When they do they\'ll all come at once, and you\'ll be so pleased to have something to do that you\'ll be twice the size.',
    wait: 'What\'s your left hand doing? You see? You don\'t know. It\'s got bored and gone off by itself.',
    done: 'How long? You don\'t know? Good! That\'s the right answer. That\'s the first time you\'ve given me the right answer.\n\nI did it when I was seventeen. I stood there from noon till it was dark. There was one who\'d got a robin\'s nest in his visor, it was so old that it was stone. And I thought, he\'ll have stood there and let it.\n\nI came home, and my mother said, "You\'ve grown." I hadn\'t. I\'d only stopped fidgeting.',
    goals: [explore('old_gate', 'Opposite the tall tower', { at: by('old_gate', 'w', 60, { want: 'flat', within: 50 }), r: 18 }), kill('gate_sentry', 6, 'Those who blinked first', 'old_gate')], pay: { gear: ['chest', 'offhand'], ilvl: 39 },
  },
  out_of_politeness: {
    level: 37, name: 'Out of Politeness', giver: 'osmund', after: ['expected'], weight: 1.2, classId: 'mage',
    text: 'You throw things. I\'ve seen you. You point, and you shout, and off it goes. Nobody\'s ever taught you to listen, have they? How do you suppose that the frost knows where you want it?\n\nIt\'s paying attention. All the time! It\'s the only thing in this place that is. So you have to be worth it.\n\nThere are chimney pots outside the walls, to the north, with a palace on the other end. Put your ear to five of them. There\'ll be nothing. Then there\'ll be a sort of nothing that\'s got a shape. When you can hear that, there\'s a few footmen about, and you can try saying something back. Not loudly. It\'s embarrassed for you already.',
    wait: 'If you can hear the sea, that\'s you. If you can hear forks, that\'s them.',
    done: 'What was it? The fourth one?\n\nSomebody breathing in. As if they were just about to say something. Yes! That\'s it, that\'s the whole of it! It\'s been like that for nine hundred years. The entire palace has breathed in.\n\nYou felt it, then, when you cast. It didn\'t go off with a bang, did it? It leaned.\n\nI\'ve had eleven pupils. Ten of them told me that they\'d heard the wind. I gave them their certificates.',
    goals: [use('chimney_pot', 5, 'Chimneys listened at', 'low_town'), kill(['footman', 'court_archer'], 6, 'Something said back', 'low_town')], pay: { gear: ['weapon', 'offhand'], ilvl: 39 },
  },
  over_the_shoulder: {
    level: 37, name: 'Reading Over a Shoulder', giver: 'fenn', after: ['expected'], weight: 1.2, classId: 'ranger',
    text: 'Snow\'s a letter. It\'s not to you. You\'re reading it over somebody\'s shoulder, so you want to be quick, and you want to breathe through your nose.\n\nThere\'s skuas on the garden, northwest. Watch one. He\'ll go round, and round, and he\'ll look at everything, and there\'ll be one place that he doesn\'t look at. That\'s where it is, whatever it is he\'s after. He doesn\'t want the others to see him looking.\n\nSo you look at where they don\'t. And then you get your arrow there before he does. Six. And bring me a feather off each, from the left side. I\'ll tell you which of them was lying.',
    wait: 'Blink before. Not during. Everybody blinks during.',
    done: 'That one was lying. That one was lying. That one, no, he was only stupid, that\'s an honest bird.\n\nYou\'ve got it. You hit this one while he was still making up his mind.\n\nMy father could do it with people. He\'d come in, and he\'d look round the table at us, and he\'d say, "Who\'s been crying?" We\'d never any of us looked at each other. That\'s how he knew.\n\nI don\'t do it with people. You find that you know what everybody\'s getting for their birthday.',
    goals: [collect('bald_skua', 6, 'Feathers, left side', 'kitchen_garden', 0.6)], pay: { gear: ['weapon', 'hands'], ilvl: 39 },
  },
};
