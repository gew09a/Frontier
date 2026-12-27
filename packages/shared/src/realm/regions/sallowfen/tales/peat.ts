import { by, collect, explore, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What is laid in the peat to keep, who digs it up, and seven people who put their hands up. Levels 13 to 15. */
export const PEAT: Readonly<Record<string, TaleDraft>> = {
  pegs: {
    level: 14, name: 'Land in Prospect', giver: 'ambrose', after: ['not_a_moth', 'clean_window'],
    text: 'Welcome, my dear friend, to Lot Fourteen. That is the smell of opportunity.\n\nWe set out pegs at the Cuttings, and every night something pushes them up. Would you drive in seven? The Directors are always moved by pegs.',
    calls: 'Firmly, if you please! Do picture the barley!',
    wait: 'Do picture the barley. It helps with the mallet.',
    done: 'Seven! There is a great deal of authority in a peg.\n\nAh. There goes the end one, do you see? It went up quite slowly, as though somebody were handing it to me. Well. The Directors did not ask how deep.',
    goals: [use('survey_peg', 7, 'Pegs driven in', 'cuttings')], pay: { gear: ['legs', 'head'] },
  },
  six_feet: {
    level: 14, name: 'Six Feet Too High', giver: 'ambrose', after: ['pegs'],
    text: 'The sea stands at nought. The water here stands at six feet. It has no business to.\n\nWould you hold the staff for me at three places? I believe that somebody has put in a plug.',
    calls: 'The Cuttings, the Give, and that town of string! And upright, like a good child!',
    wait: 'Upright. The bubble should sit in the middle, like a good child.',
    done: 'Six feet, six feet, and six feet and a thumb. It is still coming up.\n\nI was born in a cellar. I swore I would find every inch of wet in the world and run it off. I\'ve never before met any that was being kept.',
    goals: [explore('cuttings', 'The staff at the Cuttings', { r: 20 }), explore('stringtown', 'The staff in Stringtown', { r: 20 }), explore('give', 'The staff on the Give', { at: by('give', 'ne', 90), r: 20 })], pay: { gear: ['ring', 'waist'] },
  },
  faces: {
    level: 14, name: 'If It\'s Got Eyelashes', giver: 'dorcas', after: ['not_a_moth'],
    text: 'I\'d a lad on the fourth step this morning, and he stopped, and he took his cap off.\n\nThey lay their dead in the peat, and nobody told us. Would you wash six of the faces, at the Cuttings? Somebody might know them.',
    calls: 'Cold water and your sleeve! Go round the eyes last!',
    wait: 'Cold water and your sleeve. Go round the eyes last.',
    done: 'He\'s only asleep. And that one, wait now, I know that nose. That\'s the Reeve\'s nose.\n\nOnly he\'s been in there ninety years. And he\'s got a hazel stake through his shirt.',
    goals: [use('peat_face', 6, 'Faces washed', 'cuttings')], pay: { gear: ['shoulders', 'hands'] },
  },
  put_back: {
    level: 14, name: 'Brown Side Up', giver: 'dorcas', after: ['faces', 'clean_window'],
    text: 'Some of them don\'t care for the air. They get up. They\'re not angry, they\'re cold, only they\'ve hands like gateposts.\n\nPut seven of them down again, at the Cuttings, and lay a good wet turf on the chest.',
    calls: 'Brown side up! I don\'t know that it matters! Do it for me!',
    wait: 'Brown side up. I don\'t know that it matters. Do it for me.',
    done: 'It\'s gone quiet all along the bank.\n\nI used to do that for a cold lamb. A sack on it, and then your hand on the sack. You\'d feel it stop shaking.',
    goals: [useOn('Wet Turf', 'Laying it on', 'dead', 'peat_man', 7, 'Laid back to keep', 'cuttings')], pay: { gear: ['chest', 'waist'] },
  },
  cart_uphill: {
    level: 18, name: 'An Awkward Shape', giver: 'dorcas', after: ['put_back', 'answer'], weight: 0.9,
    text: 'There\'s a cart gone up to Wethercross, before we knew. I loaded it in the dark, and one piece was an awkward shape.\n\nGo up and see if it\'s still under the tarpaulin.',
    calls: 'By the market, past the stone sheep! A wheat-ear on the side!',
    wait: 'Over the bridge and up, till there\'s a stone sheep. The cart has a wheat-ear on the side.',
    done: 'The bailiff had it weighed. And she\'s sent it back down to us, with a blanket on, and a note. "One, not counted as peat."\n\nMaud Tansley. I sold her sheep for twenty years, and was frightened of her the whole time. I might write.',
    goals: [explore('cuttings', 'The peat cart in Wethercross', { at: by('hollowdown_town'), r: 60 })], pay: { gear: 'back', goods: { eel_pie: 2 } },
  },
  likeness: {
    level: 15, name: 'A Good Likeness', giver: 'ansel', after: ['clean_window'],
    text: 'Whoever\'s laid to keep gets a post, with their face on. But some have been planed off.\n\nYou\'ve got thumbs. Feel down seven of them, and tell me what\'s been left.',
    calls: 'On the north side! Eyes shut! You\'ll see it better!',
    wait: 'Eyes shut. You\'ll see it better.',
    done: 'A man with a plane is a man in a hurry. This one was laughing, there\'s the crease.\n\nAnd these scratches by the grass, that\'s a word. It\'s the same on every one, very small. "Against."',
    goals: [use('face_post', 7, 'Posts felt for a face', 'posts')], pay: { gear: ['neck', 'wrists'] },
  },
  stakes: {
    level: 16, name: 'Three Cuts and a Turn', giver: 'ansel', after: ['likeness', 'faces', 'short_reed'], hard: true, weight: 1.3,
    text: 'There are men laid past the posts with a stake at each corner. So they shouldn\'t drift, my father said.\n\nI\'d like to see four of those stakes. You\'ll have to take them off the men they were put through.',
    calls: 'Hazel! Look at the sharp end, and tell me how many cuts!',
    wait: 'Hazel. Look at the sharpened end, and tell me how many cuts.',
    done: 'Three cuts and a turn of the wrist. That isn\'t how you do a stake. That\'s how you do a chin.\n\nIt\'s my great-grandfather\'s knife. I\'ve still got it. I did the baker with it on Thursday.',
    goals: [collect('staked_man', 4, 'Hazel stakes', 'posts', 0.65)], pay: { gear: ['legs', 'chest'] },
  },
  first_nay: {
    level: 16, name: 'Any Against', giver: 'ansel', after: ['stakes'], hard: true, group: 2, weight: 1.7,
    text: 'There was a vote. Forty for, seven against. What about, nobody will say.\n\nThe first hand up was the Reeve\'s brother. He was put under the ring of stones. He\'s not under it now.',
    calls: 'He\'ll ask if there are any more against! It\'d be civil to say yes!',
    wait: 'He\'ll ask if there are any more against. It would be civil to say yes.',
    done: 'He put his arm up again? At the end?\n\nThen that\'s how I\'ll cut him. All seven, with the arm up, like people trying to stop a boat. And I\'ll set them along the road, where one has to walk past.',
    goals: [kill('first_nay', 1, 'The First Nay counted', 'posts')], pay: { gear: ['weapon', 'head', 'offhand'], rarity: 'rare' },
  },
};
