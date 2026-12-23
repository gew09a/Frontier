import { by, collect, explore, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What is laid in the peat to keep, who digs it up, and seven people who put their hands up. Levels 13 to 15. */
export const PEAT: Readonly<Record<string, TaleDraft>> = {
  pegs: {
    level: 13, name: 'Land in Prospect', giver: 'ambrose',
    text: 'Welcome, my dear friend, to Lot Fourteen. I ask you to overlook the smell. That is the smell of opportunity, which has been lying in water.\n\nWe have set out pegs, to show where the drains will run, and every night they come loose. The cutters say that something pushes them up from below. The cutters are paid by the day. Would you drive seven of them in again? Firmly, if you please. The Directors are always moved by a row of pegs.',
    wait: 'Do picture the barley. It helps with the mallet.',
    done: 'Seven! I was just looking out at them. There is a great deal of authority in a peg.\n\nAh. No. There goes the end one, do you see? It went up quite slowly, as though somebody were handing it to me.\n\nWell. The Directors asked how many there were. They did not ask how deep.',
    goals: [use('survey_peg', 7, 'Pegs driven in', 'cuttings')], pay: { gear: ['legs', 'head'] },
  },
  six_feet: {
    level: 14, name: 'Six Feet Too High', giver: 'ambrose', after: ['pegs'],
    text: 'I shall tell you something in confidence, since you have an honest sort of mud on you. I have levelled this fen four times. The sea stands at nought, as one would hope. The water here, a mile from it, stands at six feet. It has no business to. Water is the one thing I have ever been able to rely upon to go down.\n\nTake the staff, and hold it upright for me at three places. I shall look through the glass. I believe that somebody has put in a plug, and I don\'t like to say so to the Reeve.',
    wait: 'Upright. The bubble should sit in the middle, like a good child.',
    done: 'Six feet, six feet, and six feet and a thumb. It is still coming up.\n\nI was born in a cellar, you know, in Dawnhold, by the docks. Every spring one put the chairs on the table, and then oneself on the chairs. My mother called it the river visiting. I swore I would find every inch of wet in the world and run it off. I\'ve never before met any that was being kept.',
    goals: [explore('folly', 'The staff at the Folly', { at: by('folly', 's', 60), r: 18 }), explore('hurry_bend', 'The staff at the river', { at: by('hurry_bend', { want: 'shore' }), r: 20 }), explore('bellwater', 'The staff at the Bellwater', { r: 20 })], pay: { gear: ['ring', 'waist'] },
  },
  faces: {
    level: 13, name: 'If It\'s Got Eyelashes', giver: 'dorcas',
    text: 'One spade down, that\'s fifty years. Two\'s a hundred. I\'d a lad on the fourth step this morning, and he stopped, and he took his cap off.\n\nThey lay them in there to keep. It\'s how it\'s done here, and nobody thought to tell us. We\'re cutting along, and there they are, only the faces, like somebody looking through a curtain. I can\'t put a spade past that. Would you wash them? Six or so. Then we can see if anybody knows them.',
    wait: 'Cold water and your sleeve. Go round the eyes last.',
    done: 'He\'s only asleep. She\'d bad teeth, poor love. And that one, wait now.\n\nI know that nose. I stood in front of that nose on Monday and it told me what I\'d pay for a landing. That\'s the Reeve\'s nose. Only he\'s been in there ninety years. And he\'s got a hazel stake through his shirt.',
    goals: [use('peat_face', 6, 'Faces washed', 'cuttings')], pay: { gear: ['shoulders', 'hands'] },
  },
  put_back: {
    level: 14, name: 'Brown Side Up', giver: 'dorcas', after: ['faces'],
    text: 'Some of them don\'t care for the air. I can\'t blame them. You\'re told you\'ll keep, you lie down, and next thing it\'s daylight and there\'s a shepherd.\n\nSo they get up. They\'re not angry, they\'re cold, only they\'ve hands like gateposts and I\'ve got lads down there with spades. You\'ll have to put them down again. Then do it right. A good wet turf on the chest, brown side up, that\'s what was on them. Seven. I\'ll cut you the turves myself. The Company needn\'t hear of it.',
    wait: 'Brown side up. I don\'t know that it matters. Do it for me.',
    done: 'It\'s gone quiet all along the bank. I\'ve moved the lads to the other side. If the gentleman asks, it\'s better turf. It\'s terrible turf.\n\nI used to do that for a cold lamb. A sack on it, and then your hand on the sack. You\'d feel it stop shaking.',
    goals: [useOn('Wet Turf', 'Laying it on', 'dead', 'peat_man', 7, 'Laid back to keep', 'cuttings')], pay: { gear: ['chest', 'waist'] },
  },
  cart_uphill: {
    level: 14, name: 'An Awkward Shape', giver: 'dorcas', after: ['put_back'], weight: 0.9,
    text: 'There\'s a cart gone. It went before we knew. Forty hundredweight, best black, sold to Wethercross for the winter. I loaded the bottom of it myself, in the dark, and there was one piece that was an awkward shape.\n\nIt\'ll be standing by the market there, under the tarpaulin, till the frost. Go up the road and see that it is. I\'ve a cousin in that town. I\'ve sat by her stove.',
    wait: 'Over the bridge and up, till there\'s a stone sheep. The cart has a wheat-ear on the side.',
    done: 'Still under the tarp? Nobody\'d touched it?\n\nThe bailiff had. She\'d have had it weighed. And she\'s sent it back down to us, with a blanket on, and a note. "One, not counted as peat."\n\nMaud Tansley. I sold her sheep for twenty years, and I was frightened of her the whole time. I might write.',
    goals: [explore('cuttings', 'The peat cart in Wethercross', { at: by('hollowdown_town'), r: 60 })], pay: { gear: 'back', goods: { eel_pie: 2 } },
  },
  likeness: {
    level: 14, name: 'A Good Likeness', giver: 'ansel',
    text: 'Whoever\'s laid to keep gets a post, and I cut their face on it. One goes out there of an evening and tells it how the week\'s been. So it wants to be like. I had a widow walk three miles back to me once about an ear.\n\nThere are some with no face. Planed off, clean, with a good tool, before my grandfather\'s time. I never cared to ask. My eyes are going, but you\'ve got thumbs. Feel down seven of them for me, on the north side, and tell me what\'s been left.',
    wait: 'Eyes shut. You\'ll see it better.',
    done: 'There\'s always something left. A man with a plane is a man in a hurry. That\'s a cleft chin. This one was laughing, there\'s the crease.\n\nAnd these scratches down by the grass, I\'d taken those for a family mark. That\'s a word. It\'s the same on every one of them, very small. "Against."',
    goals: [use('face_post', 7, 'Posts felt for a face', 'posts')], pay: { gear: ['neck', 'wrists'] },
  },
  stakes: {
    level: 15, name: 'Three Cuts and a Turn', giver: 'ansel', after: ['likeness', 'faces'], hard: true, weight: 1.3,
    text: 'There are some out past the posts with a hurdle laid over them and a stake at each corner. My father told me that was for the floods, so they shouldn\'t drift.\n\nI\'d like to see one of those stakes. I\'d like to see four. You\'ll have to take them off the men they were put through, and they\'ve had ninety years to be annoyed about it. I ought to come with you. But I shook hands with two of their grandchildren this morning, and I\'d like to be able to do it tomorrow.',
    wait: 'Hazel. Look at the sharpened end, and tell me how many cuts.',
    done: 'Three cuts, and a turn of the wrist to finish. That isn\'t how anybody does a stake. That\'s how you do a chin.\n\nIt\'s my great-grandfather\'s knife. He pegged them down, and then he went and carved each of them a face, and then he was told to take the faces off again.\n\nI\'ve still got it. I did the baker with it on Thursday.',
    goals: [collect('staked_man', 4, 'Hazel stakes', 'posts', 0.65)], pay: { gear: ['legs', 'chest'] },
  },
  first_nay: {
    level: 15, name: 'Any Against', giver: 'ansel', after: ['stakes'], hard: true, group: 2, weight: 1.7,
    text: 'I\'ve got their names now. If you tell people you know already, they\'ll tell you. There was a vote, in the Reeve\'s barn, the year after the hungry winter. Forty for, and seven against. What about, I can\'t get out of anybody. They remember they left something on the stove.\n\nThe first hand up was Corbin Threechairs, the Reeve\'s own brother. He was put under the ring of stones. He\'s not under it now. Take somebody with you. He\'ll think you\'ve come to count.',
    wait: 'He\'ll ask if there are any more against. It would be civil to say yes.',
    done: 'He put his arm up again? At the end?\n\nThen that\'s how I\'ll cut him. I\'d been worrying about the face, and it isn\'t the face, it\'s the arm. I\'ll do all seven of them with the arm up. They\'ll look like people trying to stop a boat.\n\nAnd I\'ll set them along the road, where one has to walk past.',
    goals: [kill('first_nay', 1, 'The First Nay counted', 'posts')], pay: { gear: ['weapon', 'head', 'offhand'], rarity: 'rare' },
  },
};
