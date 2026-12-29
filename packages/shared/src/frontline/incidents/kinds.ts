import { SLIGHTLY } from '../size.ts';
import type { TroubleDef, TroubleKind } from './types.ts';

/**
 * The kinds of trouble there are. A further kind is an entry here and, if somebody new is in it, a draft in foes.ts. Times are hours of play: nothing grows
 * while everybody sleeps. A stage is made for a group of so many (`people`), like a dungeon: who is there moves its numbers only a little (`forThem`).
 */
const S = 1000, MIN = 60 * S, HOUR = 60 * MIN;
/** Where the drums of a war gate stand: to its right, behind it, to its left, and which way they are beaten. */
const DRUMS = [[10.4, 1.2, 1.46], [0.4, -10.6, 3.1], [-10.4, -0.8, -1.65]] as const;
export const TROUBLES: Readonly<Record<TroubleKind, TroubleDef>> = {
  // Their singers have raised a gate behind our lines. Three drums hold it open; whoever goes for one of them has the next squad out of it on his hands.
  rift: {
    kind: 'rift', where: 'rift', when: ['front', 'pacified'], share: 3, rest: 2 * HOUR, face: 'front:road_chief',
    stages: [
      { name: 'A War Gate', todo: 'Break the drums that hold it open', people: 3, parts: { who: 'front:war_drum', at: DRUMS }, guards: [['front:spear', 'front:axe', 'front:spear', 'front:slinger'], ['front:axe', 'front:spear', 'front:singer', 'front:hound']], far: 19,
        press: { who: ['front:spear', 'front:axe', 'front:hound', 'front:slinger', 'front:spear'], men: 4, most: 6, every: 40 * S }, keeper: null, does: null, until: HOUR, pays: { deeds: 160, best: 2, other: 0, stuff: 6 } },
      { name: 'A Loud War Gate', todo: 'Break the drums, and stop whoever sings to them', people: 5, parts: { who: 'front:war_drum', at: DRUMS }, guards: [['front:spear', 'front:axe', 'front:spear', 'front:slinger', 'front:slinger'], ['front:axe', 'front:spear', 'front:singer', 'front:hound', 'front:hound'], ['front:spear', 'front:spear', 'front:axe', 'front:slinger', 'front:singer']], far: 21,
        press: { who: ['front:spear', 'front:axe', 'front:spear', 'front:slinger', 'front:hound', 'front:singer'], men: 6, most: 11, every: 34 * S }, keeper: { who: 'front:gate_singer', left: 1 }, does: { harm: 'haunt', n: 1, every: 12 * MIN }, until: 35 * MIN, pays: { deeds: 280, best: 3, other: 1, stuff: 8 } },
      { name: 'A Road Through the Gate', todo: 'Break the drums, and bring down whoever leads them', friends: true, people: 10, parts: { who: 'front:war_drum', at: DRUMS }, guards: [['front:spear', 'front:axe', 'front:spear', 'front:spear', 'front:slinger', 'front:slinger'], ['front:axe', 'front:axe', 'front:spear', 'front:singer', 'front:hound', 'front:hound'], ['front:spear', 'front:spear', 'front:axe', 'front:slinger', 'front:slinger', 'front:singer'], ['front:breaker', 'front:spear', 'front:spear', 'front:axe', 'front:singer']], far: 23,
        press: { who: ['front:spear', 'front:spear', 'front:axe', 'front:slinger', 'front:axe', 'front:singer', 'front:hound', 'front:hound'], men: 8, most: 18, every: 32 * S, on: true }, keeper: { who: 'front:road_chief', left: 1 }, does: { harm: 'breach', n: 18, every: 30 * MIN }, until: null, pays: { deeds: 450, best: 5, other: 3, stuff: 12 } },
    ],
  },
  // The old one of the country comes home to its den and does not eat alone.
  den: {
    kind: 'den', where: 'den', when: ['front', 'pacified'], share: 2, rest: 3 * HOUR, face: '@old',
    stages: [{ name: 'The Old One Is Home', todo: 'Bring it down before it has eaten everything', people: 1, parts: { who: '@old', at: [[0.6, 2, 0]] }, guards: [['@pack', '@pack'], ['@pack', '@pack']], far: 20, press: null, keeper: null, does: { harm: 'rob', n: 3, every: 10 * MIN }, until: 100 * MIN, pays: { deeds: 120, best: 2, other: 0, stuff: 4 } }],
  },
  // Quiet has come back to the land, and with it one hears them knocking.
  ruin: {
    kind: 'ruin', where: 'ruin', when: ['pacified'], share: 2, rest: 4 * HOUR, face: 'front:stone_sleeper',
    stages: [
      { name: 'Knocking Under the Stones', todo: 'Put both sleepers back to sleep', people: 2, parts: { who: 'front:stone_sleeper', at: [[-4.6, -4.6, 0.12], [4.6, -4.4, -0.16]] }, guards: [['front:bone_servant', 'front:bone_servant'], ['front:bone_servant', 'front:bone_archer']], far: 17, press: null, keeper: null, does: null, until: 70 * MIN, pays: { deeds: 180, best: 2, other: 1, stuff: 6 } },
      { name: 'The Dead Walk', todo: 'Put the sleepers down, and whoever woke them', people: 3, parts: { who: 'front:stone_sleeper', at: [[-4.6, -4.6, 0.12], [4.6, -4.4, -0.16]] }, guards: [['front:bone_servant', 'front:bone_servant'], ['front:bone_servant', 'front:bone_archer'], ['front:bone_servant', 'front:bone_archer']], far: 19,
        press: { who: ['front:bone_servant', 'front:bone_archer', 'front:bone_servant'], men: 3, most: 5, every: 40 * S }, keeper: { who: 'front:first_king', left: 0 }, does: { harm: 'haunt', n: 1, every: 10 * MIN }, until: null, friends: true, pays: { deeds: 320, best: 4, other: 2, stuff: 10 } },
    ],
  },
};
/** How often. `gap`: hours of play from the end of one to the beginning of the next, by how many are on; `atOnce`: so many at most. A list goes by numbers of people, the last that fits counts. */
export const TROUBLE_PACE = {
  first: 25 * MIN, again: 6 * MIN,
  by: [
    { people: 1, gap: [35 * MIN, 55 * MIN], atOnce: 1 }, { people: 4, gap: [22 * MIN, 38 * MIN], atOnce: 2 }, { people: 9, gap: [14 * MIN, 24 * MIN], atOnce: 3 }, { people: 18, gap: [9 * MIN, 16 * MIN], atOnce: 4 },
  ],
  /** Nobody has come back for so long: what was broken is whole again. */ mends: 8 * MIN,
  /** So many places of ours besides the one at the portal, before anything of this begins. */ nodes: 1,
} as const;
export const stageNow = (t: { kind: TroubleKind; stage: number }): (typeof TROUBLES)[TroubleKind]['stages'][number] => { const s = TROUBLES[t.kind].stages; return s[Math.min(t.stage, s.length - 1)]!; };
/** Of what a stage is made for, with so many people there: a little less for few, a little more for many. */
export const forThem = (s: { readonly people: number }, there: number): number => Math.max(SLIGHTLY[0], Math.min(SLIGHTLY[1], Math.max(1, there) / s.people));
/** So much thicker than for one person is what holds it, a drum above all. */
export const thickOf = (s: { readonly people: number }): number => 1 + (s.people - 1) * 0.8;
