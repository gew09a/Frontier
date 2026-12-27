import { ask, explore, kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The box nobody has signed for (hollowdown/tales/hatbox.ts), past the people here who are all waiting for something. */
export const HATBOX: Readonly<Record<string, TaleDraft>> = {
  hatbox: {
    level: 25, name: 'It Can\'t Come In', giver: 'lubin', ender: 'sefa', after: ['flint'], minLevel: 24,
    text: 'I\'ve thought about it all night. It rattles, so it can\'t come in. It says "by hand", so I can\'t send it. And it\'s "to the Keeper of the Gate", and I had to read that part to myself several times, because it isn\'t me.\n\nTake it round the outside. There\'s a wagon goes by with two hundred boxes on it, and they\'ve never lost one for long. Ask for Sefa. It\'s laughers all the way, by the Kettles. They think everything\'s funny.',
    calls: 'I\'d have looked after it!',
    wait: 'Past the Kettles. Look where you put your feet, and listen for wheels.',
    done: 'Another box! Is it anybody? No? Then it\'s light, I\'ll say that for it, and I\'ll put it up beside my mother for the night.\n\nTwenty-six years, though. I\'ve had the rope for eleven, and I know to the hour whose fault that is. Is there somebody whose fault that is?',
    goals: [kill(['laugher', 'veldt_runner'], 8, 'The Kettles, quietened', 'kettles'), see('Find Sefa and the wagon')], pay: { gear: ['feet', 'hands'] },
  },
  hatbox_fence: {
    level: 27, name: 'Eighteen on Thursday', giver: 'sefa', ender: 'hadric', after: ['hatbox'],
    text: 'There\'s a gate I know of, and it\'s well and truly shut. The Red Fence. There\'s a man sits outside it with a saddle on his knees, waiting his turn, and he\'s so polite about it that I want to push him over.\n\nHe\'d know every keeper it ever had. Only you\'ll have to come by the Thorn Ride, and Ogan\'s lot don\'t care for people with a box. They think you\'ve come to stay.',
    calls: 'Don\'t let him make you wait as well!',
    wait: 'Through the Thorn Ride to the Red Fence. He\'ll be the one sitting very straight.',
    done: 'I have made enquiries. There are nine keepers here, one to a ring, and each of them has a hat already.\n\nTwenty-six years. I have eighteen, on Thursday. I had thought that I was rather a long case. Would you tell them, when you get there, that somebody has asked after them? One doesn\'t like to push in.',
    goals: [kill(['saddle_guard', 'saddle_archer'], 8, 'Riders got past', 'thorn_ride'), see('Ask the man outside the Red Fence')], pay: { gear: ['legs', 'back'] },
  },
  hatbox_cold: {
    level: 29, name: 'Held It Open', giver: 'hadric', ender: 'sunniva', after: ['hatbox_fence'], hard: true, weight: 1.5,
    text: 'I am told there was once a gate up in the Cold Grass. For the mammoths, when there were still people to lead them. Two posts and a bar, and somebody stood there every spring and counted them through.\n\nNobody has led them for years, so I suppose that nobody has relieved the person at the gate. I should not care to be forgotten up there. There are wolves. I would come, but I might be called.',
    calls: 'If they call my name, you will say that I am just coming!',
    wait: 'North, where the grass snaps. Not alone, I should think. Ask for whoever is left of the nine who led them.',
    done: 'That was me. I was on the gate the year it stopped. You lift the bar and you say their names, and they go through one by one. And that spring they went through, and none of ours came after.\n\nI held it open for a month. In case. You feel a fool, and you can\'t think what else to do with your hands.\n\nIt\'s not mine, that. Mine\'s finished. You find the one that isn\'t.',
    goals: [kill(['cold_wolf'], 8, 'Wolves in the Cold Grass', 'cold_grass'), explore('cold_grass', 'Where the bar was', { r: 40 }), see('Find who was on the gate')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  hatbox_on: {
    level: 29, name: 'Somebody Will Have Signed', giver: 'sunniva', ender: 'jadewater:crewe', after: ['hatbox_cold'], minLevel: 26, weight: 0.4,
    text: 'I\'d try a harbour. If a person was sent to mind something and never came home, there\'ll have been a ship, or a book with a ship in it. Somebody will have signed.\n\nThere\'s one southwest, where it rains, and the Highmarch is in between. Stop at Craghollow and get dry, there\'s an innkeeper who asks after everybody that goes over the pass. You\'ll be wet before you see it. I\'ve only ever fallen as far as here, or I\'d show you.',
    calls: 'It\'s warmer down there! I\'m told that\'s not a comfort!',
    wait: 'Craghollow first. Haysend\'s horses will take you back over, if you\'ve been. Then on down to Verdance, in Jadewater. The harbourmaster. Put something over the box.',
    done: 'I\'m so sorry, I don\'t sign for parcels. I did it once. I sat down in this chair, only for a moment, to put my name to one, and that\'s fourteen years ago.\n\nPut it there, where I can see it. No, further off. Is that all there is on the label? "Keeper of the Gate"? Oh, the poor thing. I wonder what they sat down for.',
    goals: [[ask('highmarch:dag', 'Stop at the Prop in Craghollow', 'A hatbox! Over the pass with that! You\'ve been all the way in, then. Is it still yellow?\n\nSit by the stove. And nobody had it? Nobody at all? I\'ll tell you what I\'ve learnt in here. Everybody\'s got something that\'s for somebody else.\n\nVerdance is down the south side. You\'ll smell it.')], [see('Ask the harbourmaster of Verdance')]], pay: { goods: { potion: 2, swift: 1 } },
  },
};
