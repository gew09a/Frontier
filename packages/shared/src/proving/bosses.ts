import type { FrontFoeId } from '../frontline/foes.ts';
import { POWER, USUAL } from './kits.ts';
import { PROVING_ENEMIES, type BossId, type ProvingFoeId } from './bossFoes.ts';

/**
 * What each boss does and when, and what he is worth against three, five, ten and twenty-five. One size is not the other made longer: with more
 * people there are more who are marked and more helpers, and from ten on two have to take turns in front of the golem.
 * All of it is measured by bots (tests/bots/proving/bosses.ts).
 */
export const BOSS_SIZES = [3, 5, 10, 25] as const;
export type BossPeople = (typeof BOSS_SIZES)[number];

/** cast: he does it where he stands. marks: under so many of them at once. lines: from him through so many of them. helpers: they come when he has called. */
export type DeedKind = 'cast' | 'marks' | 'lines' | 'helpers';
export interface BossDeed {
  readonly ability: string; readonly how: DeedKind;
  /** Since the fight began, and from one to the next. */
  readonly firstMs: number; readonly everyMs: number;
  /** Only against so many and more. */
  readonly from?: BossPeople;
}
export interface BossSize {
  /** Times the health and the blows of his kind (bossFoes.ts). */
  readonly health: number; readonly blows: number;
  /** So many come when he calls. */
  readonly helpers: number;
  /** So many are marked at once. */
  readonly marks: number;
}
export interface Boss {
  readonly id: BossId; readonly foe: ProvingFoeId; readonly name: string;
  /** What a group needs for him, in one sentence. */
  readonly asks: string;
  readonly deeds: readonly BossDeed[];
  /** Who comes when he calls: one after the other, from the beginning again when there are more. */
  readonly helpers: readonly FrontFoeId[];
  /** Times his blows at power 100 and at 170: armor, wards and healing do not grow as evenly as he does, and he has to be the same work for everybody. */
  readonly grows: readonly [least: number, most: number];
  readonly sizes: Readonly<Record<BossPeople, BossSize>>;
}
const S = 1000, size = (health: number, blows: number, helpers: number, marks: number): BossSize => ({ health, blows, helpers, marks });
const name = (id: BossId): string => PROVING_ENEMIES[`proving:${id}`]!.name;

export const BOSSES: readonly Boss[] = [
  {
    id: 'golem', foe: 'proving:golem', name: name('golem'), asks: 'Hits hard. Bring a tank and a healer, and interrupt him when he repairs himself.', helpers: [],
    deeds: [
      { ability: 'proving:fist', how: 'cast', firstMs: 5 * S, everyMs: 11 * S },
      { ability: 'proving:crush', how: 'cast', firstMs: 9 * S, everyMs: 12 * S, from: 10 },
      { ability: 'proving:rocks', how: 'marks', firstMs: 14 * S, everyMs: 15 * S },
      { ability: 'proving:quake', how: 'cast', firstMs: 20 * S, everyMs: 21 * S },
      { ability: 'proving:mend', how: 'cast', firstMs: 34 * S, everyMs: 38 * S },
    ],
    grows: [0.81, 0.92],
    sizes: { 3: size(3.2, 1.75, 0, 1), 5: size(6.1, 1.65, 0, 2), 10: size(10.5, 1.65, 0, 4), 25: size(27, 2.1, 0, 9) },
  },
  {
    id: 'warchief', foe: 'proving:warchief', name: name('warchief'), asks: 'Calls helpers, and is hard to hurt until they are dead.', helpers: ['front:axe', 'front:singer', 'front:spear', 'front:slinger', 'front:axe'],
    deeds: [
      { ability: 'proving:cleave', how: 'cast', firstMs: 6 * S, everyMs: 11 * S },
      { ability: 'proving:call', how: 'helpers', firstMs: 14 * S, everyMs: 46 * S },
      { ability: 'proving:spears', how: 'lines', firstMs: 20 * S, everyMs: 14 * S },
      { ability: 'proving:roar', how: 'cast', firstMs: 26 * S, everyMs: 25 * S },
    ],
    grows: [0.84, 0.92],
    sizes: { 3: size(2.4, 2.4, 1, 1), 5: size(4, 2.25, 3, 2), 10: size(8, 2.45, 6, 4), 25: size(18, 2.55, 14, 9) },
  },
  {
    id: 'storm', foe: 'proving:storm', name: name('storm'), asks: 'Hits softly, but nobody can stand still for long.', helpers: [],
    deeds: [
      { ability: 'proving:bolt', how: 'marks', firstMs: 4 * S, everyMs: 8 * S },
      { ability: 'proving:static', how: 'cast', firstMs: 10 * S, everyMs: 19 * S },
      // The second comes right after the first: out, and in again.
      { ability: 'proving:clap', how: 'cast', firstMs: 15 * S, everyMs: 30 * S },
      { ability: 'proving:eye', how: 'cast', firstMs: 18 * S, everyMs: 30 * S },
      { ability: 'proving:gale', how: 'lines', firstMs: 24 * S, everyMs: 15 * S },
    ],
    grows: [1.06, 0.93],
    sizes: { 3: size(3.6, 1.85, 0, 2), 5: size(6, 1.95, 0, 3), 10: size(12, 2.12, 0, 6), 25: size(26, 1.95, 0, 14) },
  },
];
export const BOSS_IDS: readonly BossId[] = BOSSES.map((b) => b.id);
export const bossOf = (id: BossId): Boss => BOSSES.find((b) => b.id === id)!;
/** The table for so many: the smallest that holds them. */
export const sizeFor = (b: Boss, people: number): BossSize => b.sizes[BOSS_SIZES.find((n) => n >= people) ?? 25];
/** What his blows are worth at this power, between the two ends of `grows`; the table is written for 140. */
export const growsTo = (b: Boss, power: number): number => (power <= USUAL.power ? b.grows[0] + ((1 - b.grows[0]) * (power - POWER.least)) / (USUAL.power - POWER.least) : 1 + ((b.grows[1] - 1) * (power - USUAL.power)) / (POWER.most - USUAL.power));
export const deedsFor = (b: Boss, people: number): readonly BossDeed[] => b.deeds.filter((d) => people >= (d.from ?? 0));
/** From here on he is in a hurry: everything comes so much sooner. */
export const HURRY = { below: 0.3, times: 0.8 } as const;
/** At this share of the longest time he begins to hit much harder: nobody waits him out. */
export const RAGE_AT = 0.8, RAGE_AURA = 'proving:rage';
