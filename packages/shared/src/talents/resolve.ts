import { ABILITIES } from '../data/abilities.ts';
import { AURAS } from '../data/auras.ts';
import { FIELDS, type FieldDef } from '../data/fields.ts';
import { skillOf } from '../data/training.ts';
import type { Area, AuraDef, Effect, Empowerment, PlayerAbilityDef, TargetState } from '../data/types.ts';
import { talentMods, type AbilityShape } from './mods.ts';
import type { Build } from './types.ts';

/** An ability in somebody's hands. Everything here is ready to use: rank, talents, and the auras they count on are in it. */
export interface Ability extends PlayerAbilityDef {
  readonly rank: number;
  /** Multiplies damage, healing, shielding, and what it leaves behind. */
  readonly skill: number;
  /** Added to the chance, and to the multiplier, of a critical hit. */
  readonly crit: number;
  readonly critDamage: number;
  readonly threatShare: number;
  /** Auras on the caster it gets something out of. */
  readonly using: readonly string[];
  /** Those of them client and server have to agree on, because they change the cast bar, the price or the cooldown. */
  readonly agreed: readonly string[];
  /** Talents that had a hand in it. */
  readonly by: readonly string[];
}

const NONE: readonly string[] = [];
const FASTEST_CAST_MS = 500;
const round = (v: number): number => Math.round(v * 1000) / 1000;

/** Does this aura change what both sides show at the key press? */
export const needsAgreement = (e: Empowerment): boolean => e.cast !== undefined || e.cost !== undefined || e.cooldown !== undefined;
/** Which of the auras somebody wears have something to give to this ability. */
export function empowering(abil: string, auras: Iterable<string>): readonly string[] {
  let out: string[] | null = null;
  const like = Object.hasOwn(ABILITIES, abil) ? ABILITIES[abil]!.standsFor : undefined;
  for (const id of auras) if (AURAS[id]?.empowers?.of.some((o) => o === abil || o === like)) (out ??= []).push(id);
  return out ? out.sort() : NONE;
}

function wider(area: Area, radius: number, targets: number): Area {
  if (area.k === 'single' || (radius === 0 && targets === 0)) return area;
  return { ...area, r: round(area.r + radius), maxTargets: area.maxTargets + targets };
}

/** Talents that give more against burning, slowed or half-dead targets add to what the ability already has. */
function sharper(f: Effect, vs: AbilityShape['vs'] | undefined): Effect {
  if ((f.t !== 'damage' && f.t !== 'heal') || !vs || Object.keys(vs).length === 0) return f;
  const out: Partial<Record<TargetState, number>> = { ...f.vs };
  for (const [state, share] of Object.entries(vs) as [TargetState, number][]) out[state] = round((out[state] ?? 1) + share);
  return { ...f, vs: out };
}

const shapeOf = (def: PlayerAbilityDef, build: Build): AbilityShape | undefined => { const { abilities } = talentMods(build.talents); return abilities.get(def.id) ?? (def.standsFor ? abilities.get(def.standsFor) : undefined); };
function work(def: PlayerAbilityDef, build: Build, using: readonly string[]): Ability {
  const { mods, also, vs, by } = shapeOf(def, build) ?? PLAIN;
  const rank = build.known[def.id] ?? 1;
  let castMs = def.castMs > 0 ? Math.max(FASTEST_CAST_MS, def.castMs + mods.castMs) : 0, cooldownMs = Math.max(0, def.cooldownMs + mods.cooldownMs), cost = def.cost * (1 + mods.cost), might = mods.might, crit = mods.crit;
  for (const id of using) {
    const e = AURAS[id]!.empowers!;
    castMs *= e.cast ?? 1; cooldownMs *= e.cooldown ?? 1; cost *= e.cost ?? 1; might += e.might ?? 0; crit += e.crit ?? 0;
  }
  return {
    ...def, rank, using, by, agreed: using.length > 0 ? using.filter((id) => needsAgreement(AURAS[id]!.empowers!)) : NONE,
    skill: round(skillOf(def, rank) * (1 + might)), crit: round(crit), critDamage: mods.critDamage, threatShare: 1 + mods.threat,
    castMs: Math.round(castMs), cooldownMs: Math.round(cooldownMs), cost: Math.max(0, Math.round(cost)), range: def.range + (def.range > 0 ? mods.range : 0),
    area: wider(def.area, mods.radius, mods.targets), effects: [...def.effects, ...also].map((f) => sharper(f, vs)),
    ...(def.repeat ? { repeat: { times: def.repeat.times + mods.times, everyMs: def.repeat.everyMs } } : {}),
  };
}
const PLAIN: AbilityShape = { mods: { might: 0, crit: 0, critDamage: 0, threat: 0, castMs: 0, cooldownMs: 0, cost: 0, range: 0, radius: 0, targets: 0, times: 0, fieldMs: 0 }, also: [], vs: {}, by: [] };

const abilities = new WeakMap<Build, Map<string, Ability>>();
/**
 * THE way to an ability as somebody uses it: base definition, rank, talents, and the auras in
 * `using` (see `empowering`). The same question gives the same object, so results may be compared.
 */
export function resolveAbility(id: string, build: Build, using: readonly string[] = NONE): Ability | null {
  const def = Object.hasOwn(ABILITIES, id) ? ABILITIES[id]! : null;
  if (!def || (def.classId !== build.classId && !def.anyone)) return null;
  let mine = abilities.get(build);
  if (!mine) abilities.set(build, mine = new Map());
  const key = using.length > 0 ? `${id}+${using.join('+')}` : id;
  let a = mine.get(key);
  if (!a) mine.set(key, a = work(def, build, using));
  return a;
}

const auras = new WeakMap<Build, Map<string, AuraDef>>();
/** The same for what they put on somebody. */
export function resolveAura(id: string, build: Build | null): AuraDef {
  const def = AURAS[id];
  if (!def) throw new Error(`unknown aura ${id}`);
  const shift = build ? talentMods(build.talents).auras.get(id) : undefined;
  if (!build || !shift) return def;
  let mine = auras.get(build);
  if (!mine) auras.set(build, mine = new Map());
  let a = mine.get(id);
  if (a) return a;
  const k = 1 + shift.might, plus = (v: number | undefined, by: number): number | undefined => (by === 0 ? v : round((v ?? 1) + by));
  a = {
    ...def, durationMs: def.durationMs > 0 ? def.durationMs + shift.ms : 0, maxStacks: def.maxStacks + shift.stacks,
    damageTakenMult: plus(def.damageTakenMult, shift.taken), physicalTakenMult: plus(def.physicalTakenMult, shift.takenPhysical), damageDoneMult: plus(def.damageDoneMult, shift.done), threatMult: plus(def.threatMult, shift.threat),
    speedMult: shift.speed === 0 ? def.speedMult : Math.max(0, round((def.speedMult ?? 1) + shift.speed)), attackSpeedMult: plus(def.attackSpeedMult, shift.haste), petHaste: plus(def.petHaste, shift.petHaste),
    ...(def.regen !== undefined || shift.regen ? { regen: (def.regen ?? 0) + shift.regen } : {}), ...(def.crit !== undefined || shift.crit ? { crit: round((def.crit ?? 0) + shift.crit) } : {}),
    ...(def.tick ? { tick: { ...def.tick, base: def.tick.base * k, coeff: def.tick.coeff * k } } : {}),
    ...(def.absorb ? { absorb: { base: def.absorb.base * k, coeff: def.absorb.coeff * k, ...(def.absorb.hp !== undefined ? { hp: def.absorb.hp * k } : {}) } } : {}),
    ...(def.pulse ? { pulse: { ...def.pulse, base: def.pulse.base * k, coeff: def.pulse.coeff * k } } : {}),
  };
  mine.set(id, a);
  return a;
}

/** And for what they leave on the ground, by which ability: a wider one, a longer one. */
export function resolveField(id: string, build: Build | null, abil: string | null): FieldDef {
  const def = FIELDS[id];
  if (!def) throw new Error(`unknown field ${id}`);
  const mods = build && abil ? talentMods(build.talents).abilities.get(abil)?.mods : undefined;
  if (!mods || (mods.radius === 0 && mods.fieldMs === 0 && mods.targets === 0)) return def;
  return { ...def, r: round(def.r + mods.radius), ms: def.ms + mods.fieldMs, max: def.max + mods.targets };
}
