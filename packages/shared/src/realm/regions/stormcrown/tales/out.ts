import { explore, find, kill } from '../../../author.ts';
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
  somebody_cold: {
    level: 44, name: 'Somebody Cold', giver: 'tirza', after: ['washing'], minLevel: 42, weight: 1.5,
    text: 'There\'s a cloud gone off the line. A grey one, a double, I\'d only just got it white. I said to him, "Who\'d pinch a cloud?" And he said, "Somebody cold."\n\nHe does that. He\'ll say nothing from the Tuesday, and then he\'s right.\n\nIt\'ll be somebody on their own. There\'s a snow hole, to the west, that the climbers use, look in there first. And there\'s banks to the north of here that a person could get in under. I don\'t want it back! It\'s only that it wants airing, or it drips. Somebody ought to say.',
    wait: 'Hang it by the thick end. Say that. By the thick end.',
    done: 'A girl. With a knife. And she\'s got it round her, all the way round?\n\nThey came for her brother, and he was out. So they said that she\'d do.\n\nI\'ve hung another one out. I\'ve put it at the end, by the path, where you could just reach it, and I went in, and I shut the door. I said to him, "Don\'t you look." He said, "I wasn\'t."\n\nAnd then he got up. And he took his boots off, the good ones, and he put them out there as well. He\'s not had those off since the spring.',
    goals: [find('hollow_1', 'The hole that the climbers use'), find('runaway_1', 'Somebody under a bank')], pay: { gear: ['feet', 'back', 'hands'] },
  },
  are_you_all_right: {
    level: 45, name: 'One Calls, and One Waits', giver: 'sabeen', after: ['damp_rag'], minLevel: 42, weight: 1.6,
    text: 'When my people are lost, one calls, and one waits, and somebody calls back. We have been calling for two years.\n\nThere is a stone to the east with its mouth open. I stood before it, and I called, as we do at home. And something called back! In my own words! I ran down here and told my daughter that there are others.\n\nThen I thought about it. I have not slept. Would you go, and speak to it in your language? If it answers you in yours, do not tell me in front of her.\n\nThere is a white grass on the slope to the south that is good for a cough. Bring that as well. Then there is something to say that we were waiting for.',
    wait: 'She is asleep. No. She is not asleep.',
    done: 'It said what you said.\n\nYes. I knew it on the way down. One always knows, on the way down.\n\nBut she was listening, my daughter. And she has been up there since, by herself. I followed her. She stands in front of it, and she calls, "Are you all right?" And it asks her. "Are you all right?" it says. And she says that she is.\n\nNobody had asked her. I had not thought of it.',
    goals: [find('herb_2', 'White grass, for a cough'), find('riddle_1', 'The stone with its mouth open')], pay: { gear: ['neck', 'trinket', 'chest'] },
  },
};
