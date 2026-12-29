import type { Known } from '../data/training.ts';
import type { ClassId, Effect, School, TargetState } from '../data/types.ts';

/** Three to a class. */
export type TreeId = 'bulwark' | 'red_harvest' | 'stormblood' | 'cinderwright' | 'starless' | 'hearthkeeper' | 'deadeye' | 'briarfoot' | 'packbond';
export type Role = 'tank' | 'healer' | 'damage';

/** Talent id → points in it. What is not in there has none. Replaced, never mutated. */
export type Talents = Readonly<Record<string, number>>;

/** What somebody has made of themselves: all that decides how their abilities work. Replaced as a whole when any of it changes. */
export interface Build { readonly classId: ClassId; /** Abilities and their ranks, those from talents included. */ readonly known: Known; readonly talents: Talents }

/**
 * What a talent does, in data. Numbers are for the rank they were asked for (see TalentDef.mods),
 * and everything of the same kind adds up: two times 5% is 10%.
 */
export type TalentMod =
  /** Shares of what class and gear give; crit is added as it is. */
  | { t: 'stats'; hp?: number; power?: number; armor?: number; crit?: number }
  | { t: 'self'; mod: Partial<SelfMods> }
  | { t: 'ability'; of: AbilityFilter; mod: Partial<AbilityMods> }
  /** Something the ability does on top. */
  | { t: 'also'; of: string; effects: readonly Effect[] }
  /** More damage to targets in this state: with one ability, or with everything. */
  | { t: 'vs'; state: TargetState; share: number; of?: AbilityFilter }
  | { t: 'aura'; of: readonly string[]; mod: Partial<AuraShifts> }
  | { t: 'grant'; abil: string }
  | { t: 'proc'; proc: Omit<Proc, 'id'> }
  | { t: 'pet'; mod: Partial<PetMods> };

/** Abilities by name, or all of these schools, or everything that heals or shields. */
export type AbilityFilter = readonly string[] | { readonly schools: readonly School[] } | { readonly healing: true };

/** About the person. Shares unless it says otherwise; 0 is nothing. */
export interface SelfMods {
  done: number; taken: number; takenPhysical: number; takenMagic: number;
  /** While below 35% health. */
  takenWeak: number;
  /** Of these kinds, on top of the rest: linings of the second world (frontline/gear/marks). */
  takenFire: number; takenShadow: number;
  threat: number; speed: number;
  autoDamage: number; autoHaste: number;
  /** Points per hit with the weapon, per second, at most, and per 100% of health lost. */
  autoGain: number; regen: number; maxResource: number; gainWhenHurt: number;
  /** Chance to stop part of a physical blow with the shield, and to step out of an ordinary attack altogether. */
  block: number; dodge: number;
}

/** About an ability. Added to what is written down. */
export interface AbilityMods {
  /** Share: damage, healing, shielding and whatever it leaves behind. */
  might: number;
  crit: number;
  /** Added to the multiplier of critical hits. */
  critDamage: number;
  threat: number;
  castMs: number; cooldownMs: number;
  /** Share of the price. */
  cost: number;
  range: number; radius: number; targets: number; times: number;
  /** How long whatever it leaves on the ground lasts. */
  fieldMs: number;
}

/** About an aura this person puts on somebody. */
export interface AuraShifts {
  ms: number;
  /** Share: what it does per tick, and what it swallows. */
  might: number;
  /** Added to its multipliers. */
  taken: number; takenPhysical: number; done: number; threat: number; speed: number; haste: number; petHaste: number;
  regen: number; crit: number; stacks: number;
}

export interface PetMods { damage: number; haste: number; crit: number; critDamage: number }

/** `hit`, `crit`: with an ability. `auto`: with the weapon. `tick`: damage over time. `low`: fell below 35% health. `cast`: went off, whatever it hit. */
export type Trigger = 'hit' | 'crit' | 'auto' | 'tick' | 'kill' | 'heal' | 'healCrit' | 'hurt' | 'low' | 'block' | 'dodge' | 'cast' | 'interrupt' | 'petHit' | 'petCrit';

/** Something that happens now and then. Only ever decided by the server. */
export interface Proc {
  /** The talent it comes from. */
  id: string;
  on: Trigger;
  /** Only with these abilities, or ticks of these auras. */
  of?: readonly string[];
  schools?: readonly School[];
  chance: number;
  /** Not more often than this. */
  everyMs?: number;
  then: readonly Effect[];
}

export interface TalentDef {
  id: string;
  name: string;
  /** Both from 0. A row opens with 5 points in the tree for each row above it. */
  row: number;
  col: number;
  /** Most points that go into it. */
  max: number;
  /** Has to be full first. In the same column or the one next to it: the arrow must fit. */
  needs?: string;
  /** What it does at this rank, for people. Made from the same numbers as `mods`. */
  text(rank: number): string;
  mods(rank: number): readonly TalentMod[];
}

export interface TreeDef {
  id: TreeId;
  classId: ClassId;
  name: string;
  role: Role;
  /** Under the name: what to expect. */
  blurb: string;
  talents: readonly TalentDef[];
}
