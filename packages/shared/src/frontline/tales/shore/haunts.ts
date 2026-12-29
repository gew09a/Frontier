import type { EnemyId } from '../../../data/enemies.ts';
import type { TaleDef } from '../../../realm/tale.ts';
import { frontHides } from '../../gear/materials.ts';
import { ALWAYS, place, type Pen } from '../write.ts';
import { COUNTRY, THRESHOLD } from './nodes.ts';

/**
 * What people of ours want done on the grounds nobody fights a war over (../../haunts), and about the beasts between here and there: so many of these, those things
 * off them, the one at the back. No place changes hands for it. One of them is a page of the first evening, so that everybody has stood among them after ten minutes.
 */
const foe = (...ids: string[]): readonly EnemyId[] => ids.map((id) => `front:${id}` as EnemyId), FELLING = place(THRESHOLD, '_felling'), ROUND = place(THRESHOLD, '_round');
const YARD = foe('feller', 'hauler', 'barker'), HIDE = frontHides(COUNTRY[THRESHOLD])[0]![1], WOOD = 'wreck_oak';
export const haunts = ({ quest }: Pen): readonly TaleDef[] => [
  quest(THRESHOLD, 'felling', {
    page: 3, name: 'Nine Days a Sawmill', giver: 'shore:wat', after: ['pot'], open: ALWAYS, deeds: 60, goods: { potion: 2, [WOOD]: 4 },
    text: 'I had a sawmill. For nine days. On the tenth they came through the wood and asked whose it was, and I said, yours, by the look of you.\n\nEverything here wants beams, and they\'ve got my beams. Go down there and thin them out. Eight will do. I\'d like to hear it get quieter.',
    calls: 'Take the ones on the outside first! They\'ve got axes! They\'re paid by the tree!',
    wait: 'South, in the firs, wherever it\'s stopped being firs. They stand well apart, they don\'t like each other\'s chopping.',
    done: 'I heard that. There were eleven of them going, and then there were three, and then somebody dropped something on his foot.\n\nTomorrow there\'ll be eight new ones. But tonight we\'ve fetched two cartloads, and some of it\'s yours.',
    goals: [{ t: 'kill', enemies: YARD, count: 8, label: 'Vhar at the sawmill', area: FELLING }],
  }),
  quest(THRESHOLD, 'saws', {
    name: 'With the Teeth Still In', giver: 'shore:wat', after: ['pot'], open: ALWAYS, deeds: 50, goods: { potion: 1, [WOOD]: 4 },
    text: 'And they\'ve got my saws. Six blades. I had them made for me. They\'ve taken them out of the frames and carry them about, I don\'t want to know what for.\n\nIf you\'re in among them anyway, have a look at their belts.',
    wait: 'As long as your arm, and blue along the back. If there\'s hair in it, wipe it off. I don\'t need to know.',
    done: 'Four, five, six. That one\'s had its teeth turned round. Who does that? Who sits down of an evening and does that?\n\nNever mind. It still cuts. It only cuts angrily.',
    goals: [{ t: 'collect', from: YARD, chance: 0.6, count: 6, label: 'Wat\'s saw blades', area: FELLING }],
  }),
  quest(THRESHOLD, 'yard_hounds', {
    name: 'Good Dogs, Bad Company', giver: 'shore:hamo', after: ['felling'], open: ALWAYS, deeds: 40, goods: { potion: 2, [HIDE]: 3 },
    text: 'We can\'t get a man near that yard at night. They\'ve got dogs there. They sleep all day, and they hear a boot being laced.\n\nI like dogs. I\'ve had three. I\'m asking you because I can\'t.',
    wait: 'They lie at the edges, asleep. If you go past them on your way to somebody else, they won\'t be.',
    done: 'Thank you. Don\'t tell me about it.\n\nTonight we go down and bring back what we can carry. If I hear barking I\'ll think it\'s one of mine.',
    goals: [{ t: 'kill', enemies: foe('yard_hound'), count: 4, label: 'Yard Hounds', area: FELLING }],
  }),
  quest(THRESHOLD, 'kerf', {
    name: 'Takes a Little More Each Time', giver: 'shore:wat', after: ['felling'], open: ALWAYS, deeds: 90, goods: { potion: 2, [WOOD]: 6 }, gear: { slot: 'waist', ilvl: 12, rarity: 'uncommon' }, hard: true,
    text: 'There\'s one who runs it. Kerf. That\'s what one calls the bit of wood that\'s gone after the saw\'s been through. Nobody gets it. It\'s just gone.\n\nHe asked me where I was from, very politely. My brother answered him. Go and be rude to him for me.',
    calls: 'He\'s got two before him, at the tents! See to those first!',
    wait: 'By the tents, at the back. He stands there and looks at everybody who\'s stopped working.',
    done: 'You\'re sure? You looked?\n\nHe had this on. It was my brother\'s. It goes round somebody your size, it always did. Wear it. I\'d like to see it walk about.',
    cheers: 'If anybody asks, it\'s a sawmill! It\'s mine! It\'s got nine days!',
    goals: [{ t: 'kill', enemies: foe('kerf'), count: 1, label: 'Kerf, who runs the yard', area: FELLING }],
  }),
  quest(THRESHOLD, 'followers', {
    name: 'What Comes After the Horses', giver: 'shore:kit', after: ['muster'], open: ALWAYS, deeds: 50, goods: { potion: 2, [HIDE]: 4 },
    text: 'Six horses, and since we got here they all sleep standing in the middle, with their tails together. They know something.\n\nI went out and looked at the ground. It goes round us. Every night a bit closer. Hounds or wolves or cats, I don\'t mind what you call them. Eight fewer.',
    wait: 'Anything out there with paws that looks at you first. In the wood they\'re grey, and along the shore they\'re the colour of the shore.',
    done: 'Two of them have lain down. Look at that. That one\'s snoring.\n\nThe skins are yours. I don\'t want them in here, he\'d only start again.',
    goals: [{ t: 'kill', enemies: foe('wild_trunk_wolf', 'wild_wrack_hound', 'wild_gull_cat', 'wild_low_wolf', 'wild_bark_bear', 'wild_reed_cat'), count: 8, label: 'Whatever goes round the camp on paws', area: ROUND }],
  }),
];
