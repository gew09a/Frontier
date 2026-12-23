import { by, escort, explore, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who has the drum, who had it before, and what they have been playing on it. Levels 28 to 30. */
export const APES: Readonly<Record<string, TaleDraft>> = {
  songbook: {
    level: 28, name: 'Only Tidying Up', giver: 'poll',
    text: 'My dear friend, you\'ve hands! Mine are full of thorns. I came up here to write down how they drum. I\'ve done sheep-callers, I\'ve done rowers, I\'ve done a man who sang to yeast. And on the very first evening, while I\'m tuning, they come down off the rock, ever so quietly, and they take the lot. The fiddle, the small pipes, the other fiddle.\n\nThey aren\'t playing them. They\'re in the nests, they\'ve made pillows of it. Five pieces, if you can. They hit the ground before they hit you, it\'s practically a courtesy.',
    wait: 'The long one with holes is mine. The long one without holes is a bone. Do check.',
    done: 'The small pipes! And the. Now what is that? That\'s a kettle. I\'ll take it, it\'s in tune.\n\nHere\'s what I can\'t get over. Three hours they\'ve had two fiddles and a set of pipes, and nobody has plucked one string. They have an instrument up there already, you see, and they\'re quite satisfied with it. They weren\'t robbing me. They thought I\'d dropped things. One of them had folded my coat.',
    goals: [use('instrument', 5, 'Instruments taken back', 'knuckles')], pay: { gear: ['feet', 'shoulders'] },
  },
  listen: {
    level: 28, name: 'The Other Half of It', giver: 'poll', after: ['songbook'],
    text: 'It\'s a drum. A real one, somebody built it, it\'s got a waist. You\'ll hear it when the light goes. Tum, tum, and tum, tum, and a rest, and you think, there, that\'s it, it\'s a work song. Only it isn\'t finished. There\'s another half, and it goes down where the first goes up.\n\nI can hear it perfectly well and I can\'t hear where it is. So stand in three places for me, the split rock, the big fig, the ledge at the north end, and point. I\'ll draw you on the map with your arm out, and where the lines cross, there he sits.',
    wait: 'Point with the whole arm. It\'s not rude, they do it themselves.',
    done: 'And they cross here. That\'s no nest. That\'s a flat stone, and it looks straight down into the old courts.\n\nSo they\'ve sat up there, father and son and son, since there were people down below to drum. They picked it up by ear. Two hundred years, and nobody to tell them which part of it mattered. They\'ll have kept everything. They wouldn\'t have known what one was allowed to lose.',
    goals: [{ t: 'explore', area: 'knuckles', r: 22, label: 'The split rock' }, { t: 'explore', area: 'knuckles', at: by('knuckles', 'e', 100), r: 22, label: 'The big fig' }, { t: 'explore', area: 'knuckles', at: by('knuckles', 'n', 105), r: 22, label: 'The ledge at the north end' }], pay: { gear: 'head' },
  },
  out_of_time: {
    level: 30, name: 'Out-of-Time', giver: 'poll', after: ['listen'], hard: true, weight: 1.7,
    text: 'Did you hear last night? Bang, bang, bang, until four in the morning! That isn\'t him. There\'s a young one with a red back, and he\'s pulled the old fellow off his stone and taken the drum, and he\'s no idea. He thinks it\'s for being loud with.\n\nAnd I\'ll tell you something foolish, it rains harder when he does it. I\'ve named him Out-of-Time. He\'s enormous, and he wants you to listen to him. When he pounds the ground, get in close. That\'s where it\'s quiet. It\'s generally so with drummers.',
    wait: 'Count four, and move on the four. He can\'t help coming down on the four.',
    done: 'Oh, the silence. I could kiss it.\n\nThey came down afterwards, all of them, and sat round the drum with their hands in their laps. Nobody would touch it. Then somebody gave a push, and there was a very small one out in the middle all by himself. He put one hand on it. And he looked round for the old one.\n\nWho wasn\'t there. He\'s over by the path, toward the Stair, with his back to everybody.',
    goals: [kill('out_of_time', 1, 'Out-of-Time silenced', 'knuckles')], pay: { gear: ['weapon', 'chest', 'hands'], rarity: 'rare' },
  },
  old_measure: {
    level: 30, name: 'Two, and Two, and a Rest', giver: 'old_measure', ender: 'poll', after: ['out_of_time'], weight: 1.2,
    text: 'He looks at you for some time. Then he looks up at the rock over the Stair Mouth, the flat one, where one can see the lake.\n\nHe pats his knee. Two, and two, and a rest. He holds up both hands in front of him, and they shake, and he puts them down again as if he had only been looking at the weather.\n\nHe gets to his feet, which takes a while. He stands beside you, waiting to be let go first, the way one does at a door.',
    wait: 'He is in no hurry. He has left it to you how fast to be old.',
    done: 'That\'s all of it. Both halves. I\'ve got it down.\n\nHe plays the first half as if he was carrying something up a long stair. And in the second he brings it down again and stands it by the door. I\'ve met that one in five countries. It\'s always a different tune, and it\'s always the same song. It\'s what you sing when somebody\'s been to stay, and it\'s late, and they\'ve a long way home.',
    goals: [escort('old_measure', 'stair_mouth', [['knuckle_ape'], ['ape_thrower', 'knuckle_ape'], ['ape_uncle']], 30, 'The old one brought to his stone', 'He lets himself down on the stone a little at a time. The drum is there, somebody has brought it. He lays both hands on it, flat, until they are still. Then he begins, in the right place.')], pay: { gear: ['trinket', 'waist'] },
  },
  good_night: {
    level: 30, name: 'How One Says Good Night', giver: 'poll', ender: 'vigil', after: ['old_measure'], weight: 0.8,
    text: 'I oughtn\'t to have this. I\'ve only got it in ink. The people up at Lantern Steps, they ring nine bells a day, I\'ve stood at the bottom and listened, and it\'s the first half. It\'s exactly the first half, a little faster than it ought to go, and there they stop. I\'d thought they were being modest.\n\nTake this page to the old lady, Long Vigil. Only don\'t hum it on the way. I hummed it last night, washing up, and a great many things went quiet at once.',
    wait: 'If she asks who gave it to me, say a musician. He is one.',
    done: 'Would you tap it for me? On the table. Slowly.\n\n"It was a long road, and you were good to come. Your lamp is by the door." My grandmother sang that, and her sister said, hush, that is not for now, that is for when somebody comes to fetch her. So we did not sing it. And then there was nobody left who knew what it was we were not singing.\n\nIt was with the apes, and they have not dropped a stitch. I must send them something. What do they like?',
    goals: [{ t: 'talk', label: 'Take the page to Long Vigil' }], pay: { gear: 'neck' },
  },
};
