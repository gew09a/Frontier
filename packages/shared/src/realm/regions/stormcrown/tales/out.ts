import { explore, find, kill } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Out to the places of the Stormcrown that nobody had been sent to. */
export const OUT: Readonly<Record<string, TaleDraft>> = {
  dont_look_round: {
    level: 45, name: 'Don\'t Look Round', giver: 'perrock', after: ['forty_fourth'], minLevel: 42, weight: 1.5,
    text: 'There\'s a road goes down from the top, east of here. The beasts come down it in the autumn. I walked in front, with the bowl.\n\nThere\'s nets over it now, and people. Could you clear it?',
    calls: 'I\'d come along! Only I\'d lose my place!',
    wait: 'I\'d come along. Only I\'d lose my place.',
    done: 'I went over this morning. I\'d got it down as wider. But then, I was small. I turned my back to the hill, and I walked. And there was a cold came up behind me.\n\nI didn\'t look round. It\'ll only have been weather.',
    goals: [explore('long_drive', 'The Drive, down to the bend'), kill(['rain_thief', 'cloud_netter'], 6, 'Netters and thieves seen off', 'long_drive')], pay: { gear: ['chest', 'back', 'ring'] },
  },
  somebody_cold: {
    level: 44, name: 'Somebody Cold', giver: 'tirza', after: ['washing'], minLevel: 42, weight: 1.5,
    text: 'There\'s a cloud gone off the line. I said, "Who\'d pinch a cloud?" My husband said, "Somebody cold."\n\nLook in the snow hole, west, and under the banks to the north. I don\'t want it back! It wants airing.',
    calls: 'Hang it by the thick end! Say that! By the thick end!',
    wait: 'Hang it by the thick end. Say that. By the thick end.',
    done: 'A girl. With it round her, all the way round? I\'ll hang another out, by the path, where she could just reach it.\n\nAnd he took his boots off, the good ones, and put them out as well. First time since the spring.',
    goals: [find('hollow_1', 'The hole that the climbers use'), find('runaway_1', 'Somebody under a bank')], pay: { gear: ['feet', 'back', 'hands'] },
  },
  are_you_all_right: {
    level: 45, name: 'One Calls, and One Waits', giver: 'sabeen', after: ['damp_rag'], minLevel: 42, weight: 1.6,
    text: 'There is a stone to the east with its mouth open. I called, and it answered, in my own words! And then I thought, is that only me?\n\nSpeak to it in yours. And bring white grass, from the south, for a cough.',
    calls: 'If it answers in your language, do not tell me in front of her!',
    wait: 'She is asleep. No. She is not asleep.',
    done: 'Yes. I knew it on the way down. But my cousin\'s girl has been going up there since. "Are you all right?" she calls. And it asks her, "Are you all right?" And she says that she is.\n\nNobody had asked her.',
    goals: [find('herb_2', 'White grass, for a cough'), find('riddle_1', 'The stone with its mouth open')], pay: { gear: ['neck', 'trinket', 'chest'] },
  },
};
