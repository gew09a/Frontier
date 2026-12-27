import { kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The box nobody has signed for (hollowdown/tales/hatbox.ts), among people who used to be good at something. Here one learns how somebody is let go. */
export const HATBOX: Readonly<Record<string, TaleDraft>> = {
  hatbox: {
    level: 42, name: 'Not Unclaimed', giver: 'dolly', ender: 'gunnora', minLevel: 40,
    text: 'I\'ve got eleven hatboxes in the back, and not one of them has anybody coming with it. You bring that in here again and I\'ll cry on it.\n\nHale, it says? There\'s a Hale up in Slagholm. Gunnora. She teaches people to stand in doorways. I\'d go round by the tents, only mind the lads there, they\'ve sold their trunks and they\'re not above starting on yours. Put it under your coat. Look fat.',
    wait: 'The Tents of the Leaving, and then up all the stairs. She\'ll be the one in the doorway.',
    done: 'That\'s Nessa. That\'s an N, and that\'s her. I\'ve a cousin in the Riven, Tobias, with horses, and it was his aunt who went. For a fortnight, they told us.\n\nWe\'re all like that. You give a Hale a thing to hold and go out of the room, and you can come back when you\'ve grown a beard.\n\nIs that hers? No. No, that\'s not hers, is it. That\'s for whoever\'s next. Well, about time.',
    goals: [kill(['slagjack', 'slagjack_slinger'], 8, 'Lads who like luggage', 'left_tents'), see('Ask Gunnora Hale')], pay: { gear: ['wrists', 'back'] },
  },
  hatbox_tap: {
    level: 43, name: 'Twice, on the Left', giver: 'gunnora', ender: 'gwenda', after: ['hatbox'],
    text: 'I\'ll show you how it\'s done, because there\'s a right way. When a fall came we stood in the doors, and held them up, and people ran out under our arms. And you didn\'t let go. You couldn\'t hear if it was over. So the next one came up behind you and tapped you on the shoulder. Twice, on the left. Then you let go, and not before.\n\nPractise. You\'ll go by the Cold Shoulder, and the drakes there want to come in where it\'s warm. Stand in the way, and don\'t let them. Then go on to Nine Brooms and ask Gwenda Rake what comes after. I never found out. I went into teaching.',
    wait: 'Stand in the drakes\' way on the Cold Shoulder. If there\'s a tap on the right, that\'s not us, that\'s a drake.',
    done: 'What comes after? You go home, and you sit down, and your hands keep going.\n\nI was captain of forty. And they said, that\'s it, thank you, the mountain\'s stopped. I was up a ladder at the time. I looked at that brush for a year.\n\nSo don\'t you tell her that it\'s over. Mind your edge! You tell her she can have the evening off. You can say yes to an evening.',
    goals: [kill(['shivering_drakeling', 'gutter_drake'], 8, 'Drakes not let past', 'cold_shoulder'), see('Ask the Captain of Sweeps')], pay: { gear: ['hands', 'shoulders'] },
  },
  hatbox_wages: {
    level: 45, name: 'Eightpence a Day, and a Lamp', giver: 'gwenda', ender: 'penhallow', after: ['hatbox_tap'], hard: true, weight: 1.5,
    text: 'And has she been paid? You ask that. We weren\'t. They said it was a calling.\n\nThere\'s one man in this country who can work it out, that\'s Penhallow, in the Foundry Yard, at the hatch. He\'s never been a day late or a penny short, poor soul. But they don\'t let strangers near a wages hatch, they\'ve got stokers on it who\'ve not been home since they were hired. Three up, one on the rope. I mean, bring your friends.',
    wait: 'The Foundry Yard. Mind the whistles. When there\'s nobody left to shout at you, knock at the hatch.',
    done: 'I\'m so sorry, may I see? A gate. One person. Days, nights and Sundays. For, oh. For how long?\n\nI\'ve done it twice, and it comes to the same. It isn\'t even very much. I could have paid it out of this drawer. Somebody only had to sign.\n\nI\'ve made out the slip. "Paid in full, and with apologies." I\'ve never written that last part on one before. There isn\'t a box for it. I wrote it over the edge.',
    goals: [kill(['sluiceman', 'sluice_archer', 'night_stoker'], 10, 'Yard men, off the hatch', 'foundry_yard'), see('Ask at the wages hatch')], pay: { gear: ['weapon', 'legs', 'trinket'], rarity: 'rare' },
  },
  hatbox_on: {
    level: 45, name: 'Coming Down', giver: 'penhallow', ender: 'stormcrown:gundel', after: ['hatbox_wages'], minLevel: 42, weight: 0.4,
    text: 'The way to the Riven goes over the Stormcrown. There\'s a hut there, the last one, with a Mrs. Ott, and she keeps two books. One\'s for people going up, and one\'s for people coming down. We correspond. About columns.\n\nShe writes that they never come out even. I\'m sending her my good ruler, would you take it? And if you\'d sign both books. It would be such a pleasure for her.',
    wait: 'The Stormcrown, and then Climbers\' Rest. It\'s the last hut. She\'ll ask you for your name before she asks how you are.',
    done: 'Name? Going up, is it.\n\nThat\'s from the paymaster! That\'s a proper edge, that is. Put the box by the stove. Not on. By.',
    goals: [see('Bring the ruler to the last hut')], pay: { goods: { potion: 2, swift: 1 } },
  },
};
