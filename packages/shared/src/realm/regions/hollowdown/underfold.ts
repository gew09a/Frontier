import { kill, use } from '../../author.ts';
import type { EnemyDraft, PersonDraft, TaleDraft, ThingDraft } from '../../draft.ts';

/**
 * Under the White Ewe (caves/underfold.ts): who mows round her, and what for. They have done it since before anybody here could write, they
 * take one sheep in ten for it, and it has never come into their heads that this is stealing.
 */
const CHALK = '#d9d6c6';
const ENEMIES: Readonly<Record<string, EnemyDraft>> = {
  gallery_bat: { name: 'Gallery Bats', kind: 'swift', level: 10, body: 'bat_swarm', tint: [CHALK, 0.35], abilities: ['e_rend'], hide: 'bare', carries: 'none' },
  mower: { name: 'Mower', kind: 'fighter', level: 10, body: 'folk_farmer', tint: [CHALK, 0.62], abilities: ['e_sweep_round'], hide: 'leather', carries: 'mower' },
  knapper: { name: 'Knapper', kind: 'archer', level: 10, body: 'poacher', tint: [CHALK, 0.62], abilities: ['e_loose', 'e_piercing_shot'], hide: 'leather', carries: 'mower' },
  pale_tup: { name: 'Pale Tup', kind: 'brute', level: 10, body: 'ram', tint: ['#f0ece0', 0.75], abilities: ['e_trample'], carries: 'flock' },
  goodman_edge: { name: 'Goodman Edge', title: 'Whose Turn It Is', kind: 'fighter', rank: 'champion', level: 11, body: 'folk_farmer', scale: 1.3, tint: [CHALK, 0.8], abilities: ['e_sweep_round', 'e_heavy_blow', 'e_dread'], hide: 'leather', carries: 'chief' },
};
const PEOPLE: Readonly<Record<string, PersonDraft>> = {
  lisle: {
    name: 'Ambrose Lisle', title: 'Antiquary, Retired', look: 'folk_magister', at: 'white_ewe',
    lines: ['One writes to find out. I found out.', 'I sharpen. It is restful. You never have to say what it means.', 'Mind the water. It isn\'t deep, but it is somebody\'s.'],
    after: { whose_turn: ['It is a good edge. You will see that it is, when you\'ve done it a while.', 'She wants doing before the dew is off. There\'s no hurry. There never is.'] },
  },
};
const THINGS: Readonly<Record<string, ThingDraft>> = {
  lisle_leaf: { name: 'Leaf from a Notebook', verb: 'Pick up the leaf', doing: 'Reading', look: 'moonpetal', area: 'white_ewe', ms: 1400, back: 20 },
};
export const BELOW = { enemies: ENEMIES, people: PEOPLE, things: THINGS } as const;

export const UNDER: Readonly<Record<string, TaleDraft>> = {
  notes_stop: {
    level: 10, name: 'The Notes Stop', giver: 'frye', ender: 'lisle', after: ['chalk_ewe'],
    text: 'My predecessor\'s last page is a sum. Ninety paces of edge, one scythe, one night. It cannot be done, he writes, by fewer than nine.\n\nThere\'s a cut in the bank north of her. His leaves blow out of it when the wind is right. Would you go in? I have a knee.',
    calls: 'He was called Lisle! Ambrose Lisle! He would want to be cited!',
    wait: 'Four leaves would be a chapter. If you should find his pencil, don\'t bring me that.',
    done: 'Those are mine. You\'ve kept them dry, that was kind.\n\nLucian will want to know how it ends. It doesn\'t. That\'s the whole of it: it is done every night, and in the morning somebody is thanked for the weather.',
    goals: [use('lisle_leaf', 4, 'Leaves picked up', 'white_ewe')], pay: { gear: ['hands', 'feet'] },
  },
  whose_turn: {
    level: 11, name: 'Whose Turn It Is', giver: 'lisle', after: ['notes_stop'], minLevel: 10, hard: true, weight: 1.6,
    text: 'It goes round. One holds the scythe, and the rest hold the light. Goodman Edge has had it since my grandfather\'s time and won\'t put it down.\n\nHe\'s begun to cut further in than the edge. She\'s thinner than she was. You will have seen that from the nose.',
    calls: 'He takes the whole width with him when he swings! Stand close, or stand in Wethercross!',
    wait: 'He doesn\'t sleep. I\'ve sat here two years. I would have noticed.',
    done: 'So that\'s him. No, leave it. It was leaning on the wall a moment ago, and now it is leaning on you.\n\nThe handle\'s towards you. That\'s how they ask.',
    cheers: 'Tell Lucian she\'s mown! Don\'t tell him who by!',
    goals: [kill('goodman_edge', 1, 'Goodman Edge slain', 'white_ewe')], pay: { gear: ['weapon', 'back', 'trinket'], rarity: 'rare' },
  },
};
