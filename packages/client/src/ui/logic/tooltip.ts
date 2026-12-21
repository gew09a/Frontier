import { AURAS, CLASSES, type AbilityDef, type ItemInstance, type ItemStats, type PlayerAbilityDef } from '@frontier/shared';
import { seconds } from './format.ts';

export interface PowerView { power: number; /** Damage multiplier from my own auras. */ done: number }

/** Same spread as the server's rolls: ±6% on damage, ±5% on heals. */
const DMG_SPREAD = 0.06, HEAL_SPREAD = 0.05;

function range(base: number, coeff: number, power: number, spread: number, mult = 1): string {
  const v = (base + coeff * power) * mult;
  const lo = Math.max(1, Math.round(v * (1 - spread))), hi = Math.max(1, Math.round(v * (1 + spread)));
  return lo === hi ? String(lo) : `${lo}–${hi}`;
}

/** Ability description with {dmg} and {heal} worked out for the reader's own stats. */
export function describe(def: AbilityDef, s: PowerView): string {
  const dmg = def.effects.find((e) => e.t === 'damage');
  const heal = def.effects.find((e) => e.t === 'heal');
  return def.desc
    .replace('{dmg}', dmg ? range(dmg.base, dmg.coeff, s.power, DMG_SPREAD, s.done) : '0')
    .replace('{heal}', heal ? range(heal.base, heal.coeff, s.power, HEAL_SPREAD) : '0');
}

/** What the applied effect adds up to over its whole duration. The data text leaves that out. */
export function overTime(def: AbilityDef, s: PowerView): string | null {
  for (const e of def.effects) {
    if (e.t !== 'aura') continue;
    const a = AURAS[e.aura];
    if (!a?.tick || !a.durationMs) continue;
    const per = Math.max(1, Math.round((a.tick.base + a.tick.coeff * s.power) * (a.tick.kind === 'damage' ? s.done : 1)));
    const ticks = Math.floor(a.durationMs / a.tick.everyMs);
    return `${a.name}: ${per * ticks} ${a.tick.kind === 'heal' ? 'healing' : 'damage'} over ${seconds(a.durationMs)}.`;
  }
  return null;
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

export type StatKey = keyof ItemStats;
export const STAT_KEYS: readonly StatKey[] = ['power', 'armor', 'hp', 'crit'];
export const STAT_NAMES: Readonly<Record<StatKey, string>> = { power: 'Power', armor: 'Armor', hp: 'Health', crit: 'Critical chance' };

export function statText(k: StatKey, v: number): string {
  const sign = v > 0 ? '+' : v < 0 ? '−' : '';
  const n = Math.abs(v);
  return `${sign}${k === 'crit' ? `${Math.round(n * 1000) / 10}%` : Math.round(n)}`;
}

export interface StatDiff { k: StatKey; d: number }

/** Change in each stat if `item` replaced `worn`. Unchanged stats are left out. */
export function compareItems(item: ItemInstance, worn: ItemInstance | null): StatDiff[] {
  const out: StatDiff[] = [];
  for (const k of STAT_KEYS) {
    const d = (item.stats[k] ?? 0) - (worn?.stats[k] ?? 0);
    if (Math.abs(d) > 1e-6) out.push({ k, d });
  }
  return out;
}

/** Rough worth of a stat, only used to point an arrow up or down. */
const WORTH: Readonly<Record<StatKey, number>> = { power: 1, armor: 0.22, hp: 0.18, crit: 220 };
export function verdict(item: ItemInstance, worn: ItemInstance | null): 'better' | 'worse' | 'even' {
  let v = 0;
  for (const { k, d } of compareItems(item, worn)) v += d * WORTH[k];
  return v > 0.35 ? 'better' : v < -0.35 ? 'worse' : 'even';
}
