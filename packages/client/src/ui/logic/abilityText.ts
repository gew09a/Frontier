import { CLASSES, resolveAbility, resolveAura, resolveField, skillOf, talentMods, type Ability, type AuraDef, type Build, type Effect, type PlayerAbilityDef, type WireAura } from '@frontier/shared';
import { seconds } from './format.ts';
import { auraDamage } from './power.ts';

/** What an ability says about itself, in the numbers of whoever is reading. Pure. */
export interface PowerView {
  power: number;
  /** Damage multiplier from my own auras and talents. */
  done: number;
  /** For wards that are worth a share of it. */
  maxHp?: number;
  /** My talents. Without them: the ability as it is written down. */
  build?: Build | null;
  /** How well I know this ability, where that is not in the build (lessons I have not taken). */
  rank?: number;
}
/** The view of whoever sits here. */
export function myView(s: { build: Build | null; self: { stats: { power: number } } | null; me: { maxHp: number; auras: readonly WireAura[] } | null }): PowerView {
  return { power: s.self?.stats.power ?? 0, done: auraDamage(s.me?.auras ?? []) * (1 + (s.build ? talentMods(s.build.talents).self.done : 0)), maxHp: s.me?.maxHp ?? 0, build: s.build };
}

/** Same spread as the server's rolls: ±6% on damage, ±5% on heals. */
const DMG_SPREAD = 0.06, HEAL_SPREAD = 0.05;

function range(base: number, coeff: number, power: number, spread: number, mult = 1): string {
  const v = (base + coeff * power) * mult;
  const lo = Math.max(1, Math.round(v * (1 - spread))), hi = Math.max(1, Math.round(v * (1 + spread)));
  return lo === hi ? String(lo) : `${lo}–${hi}`;
}

const isResolved = (d: PlayerAbilityDef): d is Ability => 'skill' in d;
/** The ability as this reader has it, or would have it at `rank`. */
export function inHands(def: PlayerAbilityDef, s: PowerView): PlayerAbilityDef & { skill: number } {
  if (isResolved(def)) return def;
  const known = s.build ? resolveAbility(def.id, s.rank === undefined ? s.build : { ...s.build, known: { ...s.build.known, [def.id]: s.rank } }) : null;
  return known ?? { ...def, skill: skillOf(def, s.rank ?? 1) };
}

export interface AbilityNumbers {
  dmg: string | null; heal: string | null; ward: string | null;
  /** What the applied effect adds up to over its whole duration. */
  over: { name: string; kind: 'heal' | 'damage'; total: number; ms: number } | null;
}
interface Parts { effects: readonly Effect[]; auras: readonly AuraDef[]; fieldMs: number; r: number; finale: readonly Effect[] }

function partsOf(def: PlayerAbilityDef, build: Build | null): Parts {
  const f = def.effects.find((e) => e.t === 'field'), field = f?.t === 'field' ? resolveField(f.field, build, def.id) : null;
  const effects = field ? field.effects : def.effects;
  const auras = effects.flatMap((e) => (e.t === 'aura' || e.t === 'toggleAura' ? [resolveAura(e.aura, build)] : e.t === 'pet' && e.order === 'strike' && e.aura ? [resolveAura(e.aura, build)] : []));
  return { effects, auras, fieldMs: field && !field.trap ? field.ms : 0, r: field ? field.r : def.area.k === 'single' ? 0 : def.area.r, finale: field?.finale ?? [] };
}

/** What an ability does, worked out for somebody's own stats, rank and talents. */
export function numbersOf(raw: PlayerAbilityDef, s: PowerView): AbilityNumbers {
  const def = inHands(raw, s), { effects, auras } = partsOf(def, s.build ?? null), k = def.skill;
  const dmg = effects.find((e) => e.t === 'damage'), heal = effects.find((e) => e.t === 'heal'), ward = auras.find((a) => a.absorb)?.absorb;
  const out: AbilityNumbers = {
    dmg: dmg?.t === 'damage' ? range(dmg.base, dmg.coeff, s.power, DMG_SPREAD, s.done * k) : null,
    heal: heal?.t === 'heal' ? range(heal.base, heal.coeff, s.power, HEAL_SPREAD, k) : null,
    ward: ward ? String(Math.round((ward.base + ward.coeff * s.power) * k + (ward.hp ?? 0) * (s.maxHp ?? 0))) : null, over: null,
  };
  const a = auras.find((x) => x.tick && x.durationMs > 0);
  if (a?.tick) {
    // The server rolls and rounds every tick by itself; over the whole time that evens out.
    const per = (a.tick.base + a.tick.coeff * s.power) * k * (a.tick.kind === 'damage' ? s.done : 1), ticks = Math.floor(a.durationMs / a.tick.everyMs);
    out.over = { name: a.name, kind: a.tick.kind, total: Math.max(ticks, Math.round(per * ticks)), ms: a.durationMs };
  }
  return out;
}

const whole = (v: number): string => String(Math.round(v * 10) / 10);
/** Ability description with everything in braces worked out. */
export function describe(raw: PlayerAbilityDef, s: PowerView): string {
  const def = inHands(raw, s), n = numbersOf(def, s), p = partsOf(def, s.build ?? null), lasting = p.auras.find((a) => a.durationMs > 0);
  const fill = (key: string): string => {
    switch (key) {
      case 'dmg': return n.dmg ?? '0';
      case 'heal': return n.heal ?? '0';
      case 'ward': return n.ward ?? '0';
      case 'over': return String(n.over?.total ?? 0);
      case 'sec': return whole((p.fieldMs || (lasting?.durationMs ?? 0)) / 1000);
      case 'r': return whole(p.r);
      case 'range': return whole(def.range);
      case 'n': return String(def.repeat?.times ?? 1);
      case 'gain': return whole(def.effects.reduce((sum, e) => sum + (e.t === 'resource' ? e.amount : 0), 0));
      case 'regen': return whole(p.auras[0]?.regen ?? 0);
      case 'taken': return whole(((p.auras[0]?.damageTakenMult ?? 1) - 1) * 100);
      case 'pulse': { const x = p.auras.find((a) => a.pulse)?.pulse; return x ? range(x.base, x.coeff, s.power, DMG_SPREAD, s.done * def.skill) : '0'; }
      case 'strike': { const x = def.effects.find((e) => e.t === 'pet' && e.order === 'strike'); return x?.t === 'pet' && x.order === 'strike' ? range(x.base, x.coeff, s.power, DMG_SPREAD, s.done * def.skill * (1 + (s.build ? talentMods(s.build.talents).pet.damage : 0))) : '0'; }
      case 'pack': { const x = def.effects.find((e) => e.t === 'pet' && e.order === 'pack'); return x?.t === 'pet' && x.order === 'pack' ? whole(x.ms / 1000) : '0'; }
      case 'finale': { const x = p.finale.find((e) => e.t === 'damage'); return x?.t === 'damage' ? range(x.base, x.coeff, s.power, DMG_SPREAD, s.done * def.skill) : '0'; }
      default: return '';
    }
  };
  return def.desc.replace(/\{(\w+)\}/g, (_m, key: string) => fill(key));
}

/** The part the data text leaves out: what goes on afterwards. */
export function overTime(def: PlayerAbilityDef, s: PowerView): string | null {
  const o = def.desc.includes('{over}') ? null : numbersOf(def, s).over;
  return o ? `${o.name}: ${o.total} ${o.kind === 'heal' ? 'healing' : 'damage'} over ${seconds(o.ms)}.` : null;
}

/** Cost, range, cast time and cooldown, in the order you need them while deciding what to press. */
export function facts(def: PlayerAbilityDef): string[] {
  const out: string[] = [];
  if (def.cost > 0) out.push(`${def.cost} ${CLASSES[def.classId].resource.name}`);
  out.push(def.castMs > 0 ? `${seconds(def.castMs)} cast` : 'Instant');
  if (def.range > 5) out.push(`${def.range} m range`);
  else if (def.range > 0) out.push('Melee');
  if (def.cooldownMs > 0) out.push(`${seconds(def.cooldownMs)} cooldown`);
  return out;
}

/** The two things one looks for in a list: what it costs, and how long one waits for it. */
export function gist(def: PlayerAbilityDef): string {
  const wait = def.castMs > 0 ? `${seconds(def.castMs)} cast` : def.cooldownMs > 0 ? `${seconds(def.cooldownMs)} cooldown` : 'Instant';
  return def.cost > 0 ? `${def.cost} ${CLASSES[def.classId].resource.name} · ${wait}` : wait;
}

const share = (mult: number): string => { const v = Math.round((mult - 1) * 1000) / 10; return `${v < 0 ? '−' : '+'}${Math.abs(v)}%`; };
/** What an aura says, in the numbers of whoever put it there; `stacks` of it. */
export function auraWords(def: AuraDef, stacks = 1): string {
  const of = (m: number | undefined): string => share(1 + ((m ?? 1) - 1) * stacks);
  const words: Readonly<Record<string, string>> = {
    taken: of(def.damageTakenMult), takenPhysical: of(def.physicalTakenMult), done: of(def.damageDoneMult), threat: of(def.threatMult), speed: share(def.speedMult ?? 1), haste: of(def.attackSpeedMult), regen: `+${whole(def.regen ?? 0)}`, crit: `+${whole((def.crit ?? 0) * 100)}%`,
  };
  return def.desc.replace(/\{(\w+)\}/g, (_m, key: string) => words[key] ?? '');
}
