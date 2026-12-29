import { ABILITIES } from '../data/abilities.ts';
import { AURAS } from '../data/auras.ts';
import type { Effect, PlayerAbilityDef, TargetState } from '../data/types.ts';
import { MARK_TALENTS } from '../frontline/gear/marks/talents.ts';
import { KNACKS } from '../frontline/gear/mastery.ts';
import { TALENTS } from './trees/index.ts';
import type { AbilityFilter, AbilityMods, AuraShifts, PetMods, Proc, SelfMods, Talents } from './types.ts';

/** All talents of one person added up. Worked out once per set of talents, then only read. */
export interface TalentMods {
  readonly stats: Readonly<{ hp: number; power: number; armor: number; crit: number }>;
  readonly self: Readonly<SelfMods>;
  readonly pet: Readonly<PetMods>;
  readonly procs: readonly Proc[];
  /** Abilities that come from talents. */
  readonly grants: readonly string[];
  /** More damage to targets in a state, with everything. */
  readonly vs: readonly (readonly [TargetState, number])[];
  readonly abilities: ReadonlyMap<string, AbilityShape>;
  readonly auras: ReadonlyMap<string, Readonly<AuraShifts>>;
}
/** What has become of one ability. */
export interface AbilityShape {
  readonly mods: Readonly<AbilityMods>;
  readonly also: readonly Effect[];
  readonly vs: Readonly<Partial<Record<TargetState, number>>>;
  /** Talents that had a hand in it, for the tooltip. */
  readonly by: readonly string[];
}

const SELF: SelfMods = { done: 0, taken: 0, takenPhysical: 0, takenMagic: 0, takenWeak: 0, takenFire: 0, takenShadow: 0, threat: 0, speed: 0, autoDamage: 0, autoHaste: 0, autoGain: 0, regen: 0, maxResource: 0, gainWhenHurt: 0, block: 0, dodge: 0 };
const PET: PetMods = { damage: 0, haste: 0, crit: 0, critDamage: 0 };
const ABILITY: AbilityMods = { might: 0, crit: 0, critDamage: 0, threat: 0, castMs: 0, cooldownMs: 0, cost: 0, range: 0, radius: 0, targets: 0, times: 0, fieldMs: 0 };
const AURA: AuraShifts = { ms: 0, might: 0, taken: 0, takenPhysical: 0, done: 0, threat: 0, speed: 0, haste: 0, petHaste: 0, regen: 0, crit: 0, stacks: 0 };

/** Adds up without the crumbs of binary fractions: three times 0.1 is 0.3 here. */
function add<T extends object>(into: T, mod: Partial<T>): void {
  for (const k of Object.keys(mod) as (keyof T)[]) into[k] = (Math.round(((into[k] as number) + (mod[k] as number)) * 1e6) / 1e6) as T[keyof T];
}

const heals = (a: PlayerAbilityDef): boolean => a.effects.some((f) => f.t === 'heal' || (f.t === 'aura' && !AURAS[f.aura]!.harmful && (AURAS[f.aura]!.tick?.kind === 'heal' || AURAS[f.aura]!.absorb !== undefined)) || (f.t === 'field' && a.school === 'holy'));
const named = (of: AbilityFilter): of is readonly string[] => Array.isArray(of);
export function matches(of: AbilityFilter, a: PlayerAbilityDef): boolean {
  if (named(of)) return of.includes(a.id);
  return 'schools' in of ? of.schools.includes(a.school) && !heals(a) : heals(a);
}

type Draft = { mods: AbilityMods; also: Effect[]; vs: Partial<Record<TargetState, number>>; by: string[] };

function addUp(talents: Talents): TalentMods {
  const stats = { hp: 0, power: 0, armor: 0, crit: 0 }, self = { ...SELF }, pet = { ...PET }, procs: Proc[] = [], grants: string[] = [];
  const vs = new Map<TargetState, number>(), abilities = new Map<string, Draft>(), auras = new Map<string, AuraShifts>();
  const shape = (abil: string, by: string): Draft => {
    let d = abilities.get(abil);
    if (!d) abilities.set(abil, d = { mods: { ...ABILITY }, also: [], vs: {}, by: [] });
    if (!d.by.includes(by)) d.by.push(by);
    return d;
  };
  for (const [id, rank] of Object.entries(talents)) {
    // What a weapon has taught somebody, and what is marked on his gear, works like a talent, but is in no tree and costs no point.
    const def = TALENTS[id], mark = def ? undefined : MARK_TALENTS[id], knack = def || mark ? undefined : KNACKS[id], classId = def?.tree.classId ?? mark?.classId ?? knack?.classId;
    if (!classId || rank < 1) continue;
    const mine = Object.values(ABILITIES).filter((a) => a.classId === classId);
    const each = (of: AbilityFilter, fn: (d: Draft) => void): void => { for (const a of mine) if (matches(of, a) || (a.standsFor !== undefined && matches(of, ABILITIES[a.standsFor]!))) fn(shape(a.id, id)); };
    for (const m of def ? def.mods(rank) : mark ? mark.mods(rank) : knack!.mods) {
      switch (m.t) {
        case 'stats': { const { t: _, ...rest } = m; add(stats, rest); break; }
        case 'self': add(self, m.mod); break;
        case 'pet': add(pet, m.mod); break;
        case 'grant': grants.push(m.abil); break;
        case 'proc': procs.push({ ...m.proc, id }); break;
        case 'ability': each(m.of, (d) => add(d.mods, m.mod)); break;
        case 'also': for (const a of mine) if (a.id === m.of || a.standsFor === m.of) shape(a.id, id).also.push(...m.effects); break;
        case 'vs': if (m.of) each(m.of, (d) => { d.vs[m.state] = (d.vs[m.state] ?? 0) + m.share; }); else vs.set(m.state, (vs.get(m.state) ?? 0) + m.share); break;
        case 'aura': for (const a of m.of) { let x = auras.get(a); if (!x) auras.set(a, x = { ...AURA }); add(x, m.mod); } break;
      }
    }
  }
  return { stats, self, pet, procs, grants, vs: [...vs], abilities, auras };
}

const known = new WeakMap<Talents, TalentMods>();
/** THE sum of somebody's talents. Cached by the object, which is replaced and never changed. */
export function talentMods(talents: Talents): TalentMods {
  let m = known.get(talents);
  if (!m) known.set(talents, m = addUp(talents));
  return m;
}
export const NO_TALENTS: Talents = Object.freeze({});
