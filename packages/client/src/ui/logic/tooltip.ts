import { AURAS, CLASSES, rankMult, type AbilityDef, type PlayerAbilityDef } from '@frontier/shared';
import { seconds } from './format.ts';

export interface PowerView { power: number; /** Damage multiplier from my own auras. */ done: number; /** How well I know this ability. */ rank?: number }

/** Same spread as the server's rolls: ±6% on damage, ±5% on heals. */
const DMG_SPREAD = 0.06, HEAL_SPREAD = 0.05;

function range(base: number, coeff: number, power: number, spread: number, mult = 1): string {
  const v = (base + coeff * power) * mult;
  const lo = Math.max(1, Math.round(v * (1 - spread))), hi = Math.max(1, Math.round(v * (1 + spread)));
  return lo === hi ? String(lo) : `${lo}–${hi}`;
}

export interface AbilityNumbers { dmg: string | null; heal: string | null; /** What the applied effect adds up to over its whole duration. */ over: { name: string; kind: 'heal' | 'damage'; total: number; ms: number } | null }
/** What an ability does, worked out for somebody's own stats and rank. */
export function numbersOf(def: AbilityDef, s: PowerView): AbilityNumbers {
  const m = rankMult(s.rank ?? 1);
  const dmg = def.effects.find((e) => e.t === 'damage'), heal = def.effects.find((e) => e.t === 'heal');
  const out: AbilityNumbers = {
    dmg: dmg ? range(dmg.base, dmg.coeff, s.power, DMG_SPREAD, s.done * m) : null,
    heal: heal ? range(heal.base, heal.coeff, s.power, HEAL_SPREAD, m) : null, over: null,
  };
  for (const e of def.effects) {
    if (e.t !== 'aura') continue;
    const a = AURAS[e.aura];
    if (!a?.tick || !a.durationMs) continue;
    // The server rolls and rounds every tick by itself; over the whole time that evens out.
    const per = (a.tick.base + a.tick.coeff * s.power) * m * (a.tick.kind === 'damage' ? s.done : 1), ticks = Math.floor(a.durationMs / a.tick.everyMs);
    out.over = { name: a.name, kind: a.tick.kind, total: Math.max(ticks, Math.round(per * ticks)), ms: a.durationMs };
    break;
  }
  return out;
}

/** Ability description with {dmg} and {heal} worked out for the reader's own stats. */
export function describe(def: AbilityDef, s: PowerView): string {
  const n = numbersOf(def, s);
  return def.desc.replace('{dmg}', n.dmg ?? '0').replace('{heal}', n.heal ?? '0');
}

/** The part the data text leaves out: what goes on afterwards. */
export function overTime(def: AbilityDef, s: PowerView): string | null {
  const o = numbersOf(def, s).over;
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
