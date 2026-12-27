import { collect, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Candlecross, not one chink, and who it is that knocks so low on the door. Levels 36 to 40. */
export const SHUTTERS: Readonly<Record<string, TaleDraft>> = {
  chinks: {
    level: 36, name: 'Not One Chink', giver: 'hesper', after: ['to_candlecross'],
    text: 'Light gets out, and something comes up to it, and breathes on the glass all night. So not one chink.\n\nThe High Numbers have got slack, out east. Where you see light, stuff it. Here\'s wax. Six.',
    calls: 'If there\'s somebody standing there already, go round behind him!',
    wait: 'Press it with your thumb till it\'s warm. If you can still see your thumb, more wax.',
    done: 'I went up on the wall. Black as a boot, all the way to the trees.\n\nAnd they\'d moved off? Slowly. They would. And they look back. My mother used to say they weren\'t really looking, it was only their hats.',
    goals: [use('chink', 6, 'Chinks stuffed with wax', 'high_numbers')], pay: { gear: ['chest', 'head'] },
  },
  knock: {
    level: 36, name: 'Low Down on the Door', giver: 'cress', after: ['to_candlecross'],
    text: 'Something knocks at my door, every evening. Right down low, by the step. People talk louder till it stops, but there\'s only me at Forty.\n\nThey\'ve something in their hands. They go to the High Numbers. Find out what?',
    calls: 'Three, and a stop, and three! It never tries the handle!',
    wait: 'Three, and a stop, and three. It never tries the handle.',
    done: 'Bowls. They were holding them out? Ninety years we\'ve been shouting so as not to hear somebody ask for something.\n\nAnd they\'ve kept it so clean. What do you put in it?',
    goals: [collect('knocker', 6, 'What they had in their hands', 'high_numbers', 0.55)], pay: { gear: ['wrists', 'ring'] },
  },
  never_crowed: {
    level: 36, name: 'The Eleventh of His Line', giver: 'ferris', after: ['to_candlecross'], weight: 0.9,
    text: 'That\'s Hector. There\'s always been a cock at Nineteen, and not one has ever crowed. What would he crow at?\n\nHis hens are out in the High Numbers. Somebody left the run open. It was me. Five?',
    calls: 'They answer to Hen! All of them!',
    wait: 'They answer to Hen. All of them.',
    done: 'Count them, Hector. He can\'t count, but I like him to feel in charge.\n\nHe nearly did it again last night. He takes a breath, and you think, here we go. You don\'t like to go to bed, you see. In case.',
    goals: [use('pale_hen', 5, 'Hens brought home to Nineteen', 'high_numbers')], pay: { gear: ['trinket', 'back'] },
  },
  sunk_lamps: {
    level: 38, name: 'With a Ribbon On', giver: 'isbel', after: ['chinks'], minLevel: 37,
    text: 'That\'s not stars, in the Blackwater. I got one up in the net. It was a lamp, and it was lit. I put it back.\n\nWould you bring up five, off the shallows? Look at the bases.',
    calls: 'Lift slowly! They\'ve been asleep!',
    wait: 'Lift slowly. They\'ve been asleep.',
    done: 'Four, eleven, twenty-nine. The first that were ever made. And a silk ribbon on each. Somebody rowed out at night, and let them down one at a time. You\'d not tie a ribbon on a thing you were throwing away.\n\nI\'ll put them back.',
    goals: [use('sunk_lamp', 5, 'Lamps brought up', 'blackwater')], pay: { gear: ['neck', 'hands'] },
  },
  what_colour: {
    level: 39, name: 'Don\'t Tell Me What I Want to Hear', giver: 'ure', after: ['chinks'], minLevel: 37,
    text: 'I\'m ninety-six, and I\'ve seen the sky. Nobody believes it.\n\nThere\'s a pool north, past Dimhollow, that never got the news. It\'s still got it in there. Go and look. And don\'t tell me what I want to hear!',
    calls: 'Put your face right to it! Wait till you\'ve stopped minding it!',
    wait: 'Get right down and put your face to it. If all you see is your face, wait till you\'ve stopped minding it.',
    done: 'Say it again. Blue. I told them it was blue! And was there a white bit? That moved? There was. I\'d forgotten that.\n\nWhen you\'re the only one who saw it. I\'d begun to think I was a silly little girl who\'d seen a plate.',
    goals: [{ t: 'explore', area: 'still_pool', r: 24, label: 'Looked into the Still Pool' }], pay: { gear: ['head', 'ring'] },
  },
  fourth_candle: {
    level: 38, name: 'What You Put in It', giver: 'cress', after: ['knock', 'tell_her'],
    text: 'So that\'s what goes in the bowl. A light.\n\nBut they\'ve been told no so long that they come at you, in the High Numbers. Tire one out, and then put a candle end in. Six.',
    calls: 'Light it first, then let go! I don\'t want them thinking it\'s a trick!',
    wait: 'Light it first, then let go. I don\'t want them thinking it\'s a trick.',
    done: 'It knocked, and I\'d my hand on the latch already. It took the light in both hands, and made me a bow, and went and did the next door.\n\nIt didn\'t say anything about the ninety years. I\'d have said something.',
    goals: [useOn('Lit Candle End', 'Putting it in the bowl', 'weak', 'knocker', 6, 'Bowls with something in', 'high_numbers')], pay: { gear: ['shoulders', 'waist'] },
  },
  landlord: {
    level: 40, name: 'Has Been Very Patient', giver: 'cress', after: ['fourth_candle'], hard: true, group: 2, weight: 1.8, minLevel: 38,
    text: 'They\'ve stopped coming. The last one pointed up the hill, and ran. There\'s a big one, by the Still Pool, and he won\'t wait to be asked in.\n\nI don\'t say he isn\'t owed. But you can\'t be owed Mrs Pettifer next door.',
    calls: 'And take him the bowl back! After, I mean! When he can hold it!',
    wait: 'Take him the bowl back. After, I mean. When he can hold it.',
    done: 'He sat down? With his knees up? And you put a light in, and he got smaller. He\'ll have been that size to begin with. It\'s only waiting that does it.\n\nThey\'re back. Third candle, on the dot. I\'ve had to buy a second tin.',
    goals: [kill('landlord_north', 1, 'The Landlord of the North sat down', 'still_pool')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
};
