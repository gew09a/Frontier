import { GCD_MS, abilitiesForClass, empowering, resolveAbility, resolveAura, resolveField, type Ability, type AuraDef, type Effect } from '@frontier/shared';
import type { EnemyEntity, Entity } from '../../packages/server/src/sim/entities.ts';
import { against, isIn } from '../../packages/server/src/sim/combat/rules.ts';
import type { Arena, SimPlayer } from './arena.ts';
import { gap, open } from './rotations.ts';

/**
 * Somebody who can read tooltips and count: presses whatever does most for the second it takes,
 * given what is ready, what it costs and what already sticks to the target. Knows no class and no
 * talent by name, so every build is judged by the same player, and a new ability needs no new bot.
 */

/** What a point of Rage, Mana or Focus is worth, in shares of one's Power: about what the next best use of it would do. */
const WORTH = { warrior: 0.02, mage: 0.006, ranger: 0.014 } as const;
/** Pressed as soon as they are ready and there is something to fight: they make everything after them better. */
const BOONS = new Set(['rouse', 'blood_up', 'red_work', 'stoke', 'held_breath', 'both_of_us', 'old_pack', 'mark_prey', 'eye_of_storm', 'knife_dance', 'pyre', 'hollow_star', 'clear_mind']);
/** Never worth it for the damage: they are for other moments. */
const NOT_NOW = new Set(['taunt', 'defensive_stance', 'grit', 'brace', 'last_stone', 'no_one_passes', 'blink', 'disengage', 'lull', 'smoke_pot', 'field_dressing', 'glass_ward', 'call_hound', 'shield_bash', 'hush', 'rattling_shot', 'frost_nova', 'stillness', 'pinning_shot', 'worry_heels', 'hobble']);

const crits = (s: SimPlayer, extra: number, damage: number): number => 1 + Math.min(1, s.p.stats.crit + extra) * (0.5 + damage);

/** Everything an aura will still do to the target, if it is put there now. */
function overTime(a: Arena, s: SimPlayer, e: Entity, def: AuraDef, skill: number): number {
  if (!def.tick || def.tick.kind !== 'damage') return 0;
  const there = e.activeAuras.find((x) => x.def.id === def.id && x.by.id === s.p.id), left = there ? Math.max(0, there.end - a.now) : 0;
  return ((def.tick.base + def.tick.coeff * s.p.stats.power) * skill * Math.max(0, def.durationMs - left)) / def.tick.everyMs;
}

function worth(a: Arena, s: SimPlayer, e: Entity, def: Ability, foes: number, spills = false): number {
  const power = s.p.stats.power, resource = WORTH[s.p.classId] * power, crit = crits(s, def.crit, def.critDamage);
  const reached = def.area.k === 'single' ? 1 : Math.min(foes, def.area.maxTargets);
  let sum = 0;
  const each = (f: Effect, k: number): void => {
    if (f.t === 'damage') sum += (f.base + f.coeff * power) * def.skill * against(e, f.vs) * (isIn(e, 'stunned') ? f.vsStunned ?? 1 : 1) * crit * k;
    else if (f.t === 'aura' && f.on === 'target') sum += overTime(a, s, e, resolveAura(f.aura, s.p.build), def.skill) * k + (f.aura === 'split_plate' && (e.activeAuras.find((x) => x.def.id === 'split_plate')?.stacks ?? 0) < 5 ? power * 0.25 : 0);
    else if (f.t === 'resource') sum += Math.min(f.amount, s.p.self.mres - s.p.self.res) * resource;
    else if (f.t === 'splash' && spills) sum += sum * f.share * Math.min(Math.max(0, foes - 1), f.max);
    else if (f.t === 'reap') for (const id of f.auras) { const x = e.activeAuras.find((y) => y.def.id === id); if (x?.def.tick) sum += ((x.def.tick.base + x.def.tick.coeff * power) * x.by.skill * (f.mult - 1) * Math.max(0, x.end - a.now)) / x.def.tick.everyMs + ((x.def.tick.base + x.def.tick.coeff * power) * x.by.skill * Math.max(0, x.end - a.now) * 0.35) / x.def.tick.everyMs; }
    else if (f.t === 'pet' && f.order === 'strike') sum += (f.base + f.coeff * power) * crit;
    else if (f.t === 'field') { const d = resolveField(f.field, s.p.build, def.id), n = d.trap ? 1 : d.ms / d.everyMs; for (const g of d.effects) if (g.t === 'damage') sum += (g.base + g.coeff * power) * def.skill * n * Math.min(foes, d.max); for (const g of d.finale ?? []) if (g.t === 'damage') sum += (g.base + g.coeff * power) * def.skill * Math.min(foes, d.max); }
  };
  for (const f of def.effects) each(f, reached * (def.repeat?.times ?? 1));
  return sum - def.cost * resource;
}

const isReady = (a: Arena, s: SimPlayer, def: Ability): boolean => (s.p.self.cds[def.id] ?? 0) <= a.now + 40 && s.p.self.res >= def.cost && (!def.needsPet || s.p.self.pet !== null) && !(def.cooldownMs > 0 && s.p.casting?.def.id === def.id);
export const inHand = (s: SimPlayer, id: string): Ability | null => (s.p.build.known[id] ? resolveAbility(id, s.p.build, empowering(id, s.p.activeAuras.map((x) => x.def.id))) : null);

/** Nobody spends what they have once a minute on a boar, and nobody presses the next key in the very moment it opens. */
export interface Habits { /** Longest cooldown they do not think twice about. */ spendMs: number; reactionMs: number; /** Counts what splashes over to others (marks of the second world). */ spills?: boolean; /** What he leaves alone just now, whatever it would do: nothing that wakes somebody who sleeps. */ leaves?(def: Ability): boolean; /** Sees when somebody is nearly done, and does not draw for long on him. */ enough?: boolean }
export const EVERYDAY: Habits = { spendMs: 30_000, reactionMs: 350 };

/** One decision per tick. `foes`: how many stand close together. Without `habits`: flawless, and everything at once. */
export function playGreedy(a: Arena, s: SimPlayer, e: EnemyEntity, foes = 1, habits?: Habits): void {
  if (s.p.state === 'dead') return;
  s.face(e.id);
  if (!s.p.self.auto || s.p.target !== e.id) s.attack(e.id);
  if (s.p.queued) return;
  if (habits && Math.max(s.p.self.gcdEnd, s.p.casting?.end ?? 0) + habits.reactionMs > a.now) return;
  const near = gap(s, e), busy = s.p.casting !== null;
  let best: Ability | null = null, most = 0;
  for (const d of abilitiesForClass(s.p.classId)) {
    if (NOT_NOW.has(d.id) || (d.id === 'clear_mind' && s.p.self.res > s.p.self.mres * 0.45)) continue;
    const def = inHand(s, d.id);
    if (!def || habits?.leaves?.(def) || (habits && def.cooldownMs > habits.spendMs) || !isReady(a, s, def) || (def.range > 0 && near > def.range - 0.5) || (def.area.k === 'aroundSelf' && !def.allies && near > def.area.r - 0.3) || (def.area.k === 'frontCone' && near > def.area.r - 0.3)) continue;
    // Boons that would run out unused wait for what they are for.
    if (BOONS.has(def.id)) { if (busy || (def.gcd && !open(a, s)) || (def.id === 'mark_prey' && isIn(e, 'marked'))) continue; if (def.id === 'red_work' && s.p.self.res < 20) continue; press(s, def, e); return; }
    if (!def.gcd) { const w = worth(a, s, e, def, foes, habits?.spills); if (w > 0 && !busy) { press(s, def, e); return; } continue; }
    const all = worth(a, s, e, def, foes, habits?.spills), w = (habits?.enough && def.area.k === 'single' ? Math.min(all, e.hp) : all) / Math.max(GCD_MS, def.castMs);
    if (w > most) { most = w; best = def; }
  }
  if (best && open(a, s)) press(s, best, e);
}

function press(s: SimPlayer, def: Ability, e: EnemyEntity): void {
  s.do({ t: 'cast', req: -1, abil: def.id, target: def.target === 'enemy' ? e.id : null, seq: s.p.control.receivedSeq, using: [...def.agreed] });
}
