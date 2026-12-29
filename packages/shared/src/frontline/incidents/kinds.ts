import type { TroubleDef, TroubleKind } from './types.ts';

/**
 * The kinds of trouble there are. A further kind is an entry here and, if somebody new is in it, a draft in foes.ts. Times are hours of play: nothing grows
 * while everybody sleeps. Numbers of men are for one person; rules.ts and the server make more of them for more.
 */
const S = 1000, MIN = 60 * S, HOUR = 60 * MIN;
export const TROUBLES: Readonly<Record<TroubleKind, TroubleDef>> = {
  // A piece of the hole we came by. Three posts hold it open; whoever breaks them has company while he does it.
  rift: {
    kind: 'rift', where: 'rift', when: ['front', 'pacified'], share: 3, rest: 2 * HOUR, face: 'front:door_holder',
    stages: [
      { name: 'A Tear in the Air', todo: 'Break the posts that hold it open', parts: { who: 'front:tear_post', at: [[10.4, 1.2, 1.46], [0.4, -10.6, 3.1], [-10.4, -0.8, -1.65]] }, guards: [['front:husk', 'front:husk'], ['front:husk', 'front:left_behind']], far: 19,
        press: { who: ['front:husk', 'front:ash_flock', 'front:left_behind'], men: 2, most: 3, every: 36 * S }, keeper: null, does: null, until: HOUR, pays: { deeds: 160, best: 2, other: 0, stuff: 6 } },
      { name: 'A Wide Tear', todo: 'Break the posts, and whoever minds', parts: { who: 'front:tear_post', at: [[10.4, 1.2, 1.46], [0.4, -10.6, 3.1], [-10.4, -0.8, -1.65]] }, guards: [['front:husk', 'front:husk'], ['front:husk', 'front:left_behind'], ['front:husk', 'front:ash_flock', 'front:ash_flock']], far: 21,
        press: { who: ['front:husk', 'front:left_behind', 'front:husk', 'front:ash_flock'], men: 2, most: 4, every: 28 * S }, keeper: { who: 'front:lamp_eater', left: 1 }, does: { harm: 'haunt', n: 1, every: 12 * MIN }, until: 35 * MIN, pays: { deeds: 280, best: 3, other: 1, stuff: 8 } },
      { name: 'An Open Door', todo: 'Break the posts and bring down whoever holds the door', friends: true, parts: { who: 'front:tear_post', at: [[10.4, 1.2, 1.46], [0.4, -10.6, 3.1], [-10.4, -0.8, -1.65]] }, guards: [['front:husk', 'front:husk'], ['front:husk', 'front:left_behind'], ['front:husk', 'front:husk'], ['front:lamp_eater']], far: 23,
        press: { who: ['front:husk', 'front:husk', 'front:left_behind', 'front:ash_flock'], men: 2, most: 4, every: 28 * S, on: true }, keeper: { who: 'front:door_holder', left: 1 }, does: { harm: 'breach', n: 5, every: 30 * MIN }, until: null, pays: { deeds: 450, best: 5, other: 3, stuff: 12 } },
    ],
  },
  // The old one of the country comes home to its den and does not eat alone.
  den: {
    kind: 'den', where: 'den', when: ['front', 'pacified'], share: 2, rest: 3 * HOUR, face: '@old',
    stages: [{ name: 'The Old One Is Home', todo: 'Bring it down before it has eaten everything', parts: { who: '@old', at: [[0.6, 2, 0]] }, guards: [['@pack', '@pack'], ['@pack', '@pack']], far: 20, press: null, keeper: null, does: { harm: 'rob', n: 3, every: 10 * MIN }, until: 100 * MIN, pays: { deeds: 120, best: 2, other: 0, stuff: 4 } }],
  },
  // Quiet has come back to the land, and with it one hears them knocking.
  ruin: {
    kind: 'ruin', where: 'ruin', when: ['pacified'], share: 2, rest: 4 * HOUR, face: 'front:stone_sleeper',
    stages: [
      { name: 'Knocking Under the Stones', todo: 'Put both sleepers back to sleep', parts: { who: 'front:stone_sleeper', at: [[-4.6, -4.6, 0.12], [4.6, -4.4, -0.16]] }, guards: [['front:bone_servant', 'front:bone_servant'], ['front:bone_servant', 'front:bone_archer']], far: 17, press: null, keeper: null, does: null, until: 70 * MIN, pays: { deeds: 180, best: 2, other: 1, stuff: 6 } },
      { name: 'The Dead Walk', todo: 'Put the sleepers down, and whoever woke them', parts: { who: 'front:stone_sleeper', at: [[-4.6, -4.6, 0.12], [4.6, -4.4, -0.16]] }, guards: [['front:bone_servant', 'front:bone_servant'], ['front:bone_servant', 'front:bone_archer'], ['front:bone_servant', 'front:bone_archer']], far: 19,
        press: { who: ['front:bone_servant', 'front:bone_archer'], men: 2, most: 3, every: 40 * S }, keeper: { who: 'front:first_king', left: 0 }, does: { harm: 'haunt', n: 1, every: 10 * MIN }, until: null, friends: true, pays: { deeds: 320, best: 4, other: 2, stuff: 10 } },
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
  /** Whoever is there keeps it from growing; and everybody more than one makes so much more of what comes. */ perPerson: 0.55, mostPeople: 6,
  /** So many places of ours besides the one at the portal, before anything of this begins. */ nodes: 1,
} as const;
export const stageNow = (t: { kind: TroubleKind; stage: number }): (typeof TROUBLES)[TroubleKind]['stages'][number] => { const s = TROUBLES[t.kind].stages; return s[Math.min(t.stage, s.length - 1)]!; };
/** So much thicker is a post for so many people. */
export const thickFor = (people: number): number => 1 + (Math.max(1, Math.min(TROUBLE_PACE.mostPeople, people)) - 1) * 0.8;
/** So many more come for so many people. */
export const crowdOf = (people: number): number => 1 + (Math.max(1, Math.min(TROUBLE_PACE.mostPeople, people)) - 1) * TROUBLE_PACE.perPerson;
