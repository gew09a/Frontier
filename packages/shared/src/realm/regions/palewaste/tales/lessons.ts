import { by, collect, explore, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** One for each trade. Level 37. */
export const LESSONS: Readonly<Record<string, TaleDraft>> = {
  nine_tenths: {
    level: 37, name: 'Nine Tenths of It', giver: 'averil', after: ['expected'], weight: 1.2, classId: 'warrior',
    text: 'The hitting\'s nothing, a goat can hit. Nine tenths of it is standing there while something looks at you.\n\nThere\'s a gate, a long way west, and the best standers in the world. Stand opposite the tall tower.',
    calls: 'What\'s your left hand doing? You see? It\'s got bored and gone off!',
    wait: 'What\'s your left hand doing? You see? You don\'t know. It\'s got bored and gone off by itself.',
    done: 'How long? You don\'t know? Good! That\'s the first time you\'ve given me the right answer.\n\nI did it when I was seventeen. My mother said, "You\'ve grown." I hadn\'t. I\'d only stopped fidgeting.',
    goals: [explore('old_gate', 'Opposite the tall tower', { at: by('old_gate', 'w', 60, { want: 'flat', within: 50 }), r: 18 }), kill('gate_sentry', 6, 'Those who blinked first', 'old_gate')], pay: { gear: ['chest', 'offhand'], ilvl: 39 },
  },
  out_of_politeness: {
    level: 37, name: 'Out of Politeness', giver: 'osmund', after: ['expected'], weight: 1.2, classId: 'mage',
    text: 'You point, and you shout, and off it goes. Nobody\'s ever taught you to listen.\n\nThere are chimneys outside the walls, north, with a palace on the other end. Put your ear to five. Then answer some footmen.',
    calls: 'If you can hear the sea, that\'s you! If you hear forks, that\'s them!',
    wait: 'If you can hear the sea, that\'s you. If you can hear forks, that\'s them.',
    done: 'Somebody breathing in. As if they were about to say something. Yes! The entire palace has breathed in, for nine hundred years.\n\nI\'ve had eleven pupils. Ten told me they\'d heard the wind. I gave them their certificates.',
    goals: [use('chimney_pot', 5, 'Chimneys listened at', 'low_town'), kill(['footman', 'court_archer'], 6, 'Something said back', 'low_town')], pay: { gear: ['weapon', 'offhand'], ilvl: 39 },
  },
  over_the_shoulder: {
    level: 37, name: 'Reading Over a Shoulder', giver: 'fenn', after: ['expected'], weight: 1.2, classId: 'ranger',
    text: 'There\'s skuas on the garden, northwest. Watch one. There\'s one place he doesn\'t look at. That\'s where it is, whatever he\'s after.\n\nGet your arrow there before he does. Six, and a feather off each.',
    calls: 'The left side! I\'ll tell you which of them was lying!',
    wait: 'Blink before. Not during. Everybody blinks during.',
    done: 'That one was lying. That one. No, he was only stupid, that\'s an honest bird.\n\nMy father could do it with people. I don\'t. You find that you know what everybody\'s getting for their birthday.',
    goals: [collect('bald_skua', 6, 'Feathers, left side', 'kitchen_garden', 0.6)], pay: { gear: ['weapon', 'hands'], ilvl: 39 },
  },
};
