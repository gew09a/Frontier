import { by, escort, explore, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who has the drum, who had it before, and what they have been playing on it. Levels 28 to 30. */
export const APES: Readonly<Record<string, TaleDraft>> = {
  songbook: {
    level: 28, name: 'Only Tidying Up', giver: 'poll', after: ['put_back'],
    text: 'My dear friend, you\'ve hands! I came to write down how they drum up here. And they come down off the rock, ever so quietly, and take the lot. The fiddle, the small pipes, the other fiddle.\n\nThey\'ve made pillows of it. Five pieces?',
    calls: 'The long one with holes is mine! The long one without is a bone! Do check!',
    wait: 'The long one with holes is mine. The long one without holes is a bone. Do check.',
    done: 'The small pipes! And that\'s a kettle. I\'ll take it, it\'s in tune.\n\nThree hours, and nobody has plucked one string. They have a drum already, you see. They thought that I\'d dropped things. One of them had folded my coat.',
    goals: [use('instrument', 5, 'Instruments taken back', 'knuckles')], pay: { gear: ['feet', 'shoulders'] },
  },
  listen: {
    page: 7, level: 28, name: 'The Other Half of It', giver: 'poll', ender: 'blount', after: ['put_back', 'songbook'],
    text: 'Guests! That drum is "good night". One plays it when they go home. The apes have kept it up by ear for two hundred years. So somebody hasn\'t gone.\n\nStand in three places, and point. Then ask Doctor Blount. Her guests won\'t get up.',
    calls: 'Point with the whole arm! It\'s not rude, they do it themselves!',
    wait: 'Point with the whole arm. It\'s not rude, they do it themselves.',
    done: 'Ignace sends you? About a guest who won\'t go home. Where does he think I\'d get a guest?\n\nI\'ve eleven people who won\'t wake up. Look. That one\'s tapping his foot. Two, and two, and a rest. I\'d never noticed.',
    goals: [{ t: 'explore', area: 'knuckles', r: 22, label: 'The split rock' }, { t: 'explore', area: 'knuckles', at: by('knuckles', 'e', 100), r: 22, label: 'The big fig' }, { t: 'explore', area: 'knuckles', at: by('knuckles', 'n', 105), r: 22, label: 'The ledge at the north end' }], pay: { gear: 'head' },
  },
  out_of_time: {
    level: 31, name: 'Out-of-Time', giver: 'poll', after: ['listen', 'with_her'], hard: true, weight: 1.7,
    text: 'Bang, bang, bang, until four in the morning! That isn\'t him. A young one with a red back has pulled the old fellow off his stone and taken the drum.\n\nWhen he pounds the ground, get in close. That\'s where it\'s quiet.',
    calls: 'Count four, and move on the four! He can\'t help the four!',
    wait: 'Count four, and move on the four. He can\'t help coming down on the four.',
    done: 'Oh, the silence. They sat round the drum, and nobody would touch it. Then a very small one put one hand on it, and looked round for the old one.\n\nWho isn\'t there. He\'s by the path to the Stair, with his back to everybody.',
    goals: [kill('out_of_time', 1, 'Out-of-Time silenced', 'knuckles')], pay: { gear: ['weapon', 'chest', 'hands'], rarity: 'rare' },
  },
  old_measure: {
    level: 31, name: 'Two, and Two, and a Rest', giver: 'old_measure', ender: 'poll', after: ['out_of_time'], weight: 1.2,
    text: 'He looks at you for some time. Then he looks up at the flat rock over the Stair Mouth.\n\nHe pats his knee. Two, and two, and a rest. Then he stands beside you, and waits to be let go first.',
    wait: 'He is in no hurry. He has left it to you how fast to be old.',
    done: 'That\'s all of it. Both halves. I\'ve got it down.\n\nHe carries something up a long stair, and then he stands it by the door. It\'s what you sing when somebody\'s been to stay, and they\'ve a long way home.',
    goals: [escort('old_measure', 'stair_mouth', [['knuckle_ape'], ['ape_thrower', 'knuckle_ape'], ['ape_uncle']], 30, 'The old one brought to his stone', 'He lets himself down on the stone a little at a time. The drum is there, somebody has brought it. He lays both hands on it, flat, until they are still. Then he begins, in the right place.')], pay: { gear: ['trinket', 'waist'] },
  },
  good_night: {
    level: 31, name: 'How One Says Good Night', giver: 'poll', ender: 'vigil', after: ['old_measure'], weight: 0.8,
    text: 'I\'ve only got it in ink. Up at Lantern Steps they ring nine bells a day, and it\'s exactly the first half of this, and there they stop.\n\nTake it to Long Vigil. Only don\'t hum it. Things go quiet.',
    calls: 'If she asks who gave it to me, say a musician!',
    wait: 'If she asks who gave it to me, say a musician. He is one.',
    done: '"It was a long road, and you were good to come. Your lamp is by the door." My grandmother sang that, and her sister said, hush, that is for when somebody comes to fetch her.\n\nThe apes have not dropped a stitch. What do they like?',
    goals: [{ t: 'talk', label: 'Take the page to Long Vigil' }], pay: { gear: 'neck' },
  },
};
