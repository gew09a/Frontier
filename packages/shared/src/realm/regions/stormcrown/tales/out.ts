import { explore, kill } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Out to the places of the Stormcrown that nobody had been sent to. */
export const OUT: Readonly<Record<string, TaleDraft>> = {
  dont_look_round: {
    level: 45, name: 'Don\'t Look Round', giver: 'perrock', after: ['forty_fourth'], minLevel: 42, weight: 1.5,
    text: 'There\'s a road goes down from the top, east of here. You\'d not know it for one. It\'s forty paces wide, and nobody\'s ever trod on it. It\'s where they come down, in the autumn. I used to walk in front, with the bowl.\n\nI was ten. You don\'t lead them, you know. You only walk, and you don\'t look round. You can feel it on your neck, like a door open.\n\nI came by it, on my way here. There\'s nets over it. There\'s people there catching the young ones, for what\'s in them. You can\'t have that on the Drive. It wants to be clear. It\'s nearly the time of year.',
    wait: 'I\'d come along. Only I\'d lose my place.',
    done: 'Clear? Right down to the bend?\n\nI went over there this morning. I\'d only meant to look. I\'d got it down as wider. But then, I was small.\n\nAnd I turned my back to the hill, the way you do, and I walked. Ten steps. I\'d nothing in my hands. And there was a cold came up behind me, just on the neck.\n\nI didn\'t look round. You\'re not supposed to. It\'ll only have been weather.',
    goals: [explore('long_drive', 'The Drive, down to the bend'), kill(['rain_thief', 'cloud_netter'], 6, 'Nets, and whose they are', 'long_drive')], pay: { gear: ['chest', 'back', 'ring'] },
  },
};
