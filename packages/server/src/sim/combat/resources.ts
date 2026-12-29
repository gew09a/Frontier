import { AT_HOME, CLASSES, OUT_OF_COMBAT_MS, TICK_MS, talentMods, threatPercent } from '@frontier/shared';
import { mealPerSecond } from '../../world/purse.ts';
import { boonsAt } from '../../world/settlements/counter.ts';
import { traitsOf, type PlayerEntity } from '../entities.ts';
import { forEach } from '../faults.ts';
import type { Zone } from '../zone.ts';

const DT = TICK_MS / 1000;
/** Fraction of max HP per second once the fight is over. In the second world one meets the next ones sooner: about ten seconds after an ordinary fight, and no longer (tests/bots/frontEven.ts, "sits"). */
const REST_REGEN = AT_HOME ? 0.06 : 0.08;
/** One percent of spirit heals one percent better, and brings mana and focus back two percent faster. */
const SPIRIT_REGEN = 2;

export function gainResource(p: PlayerEntity, amount: number): void {
  p.self.res = Math.max(0, Math.min(p.self.mres, p.self.res + amount));
}

/** Per-tick bookkeeping that is about time passing: combat flag, regeneration, threat readout. */
export function runUpkeep(zone: Zone): void {
  for (const p of zone.players.values()) p.engaged = false;
  for (const e of zone.awake.values()) {
    for (const id of e.threat.entries.keys()) {
      const p = zone.players.get(id);
      if (p) p.engaged = true;
    }
  }
  forEach(zone, zone.players, 'upkeep', keepUp);
}

function keepUp(zone: Zone, p: PlayerEntity): void {
  const { self } = p;
  if (p.state === 'dead') { self.combat = false; self.threat = 0; return; }
  self.combat = p.engaged || zone.now - p.lastCombatAt < OUT_OF_COMBAT_MS;
  p.state = self.combat ? 'combat' : 'idle';
  const res = CLASSES[p.classId].resource;
  // Spirit brings back what comes back by itself. Rage does not: it only ever goes.
  gainResource(p, ((self.combat ? res.regen : res.regenOoc) * (res.regen > 0 ? 1 + SPIRIT_REGEN * p.stats.spirit : 1) + p.mods.regen + talentMods(traitsOf(p)).self.regen) * DT);
  const meal = p.activeAuras.length > 0 ? mealPerSecond(zone, p) : 0;
  if (!self.combat && p.hp < p.stats.maxHp) p.hp = Math.min(p.stats.maxHp, p.hp + p.stats.maxHp * (REST_REGEN * boonsAt(zone, p.move.x, p.move.z).regen + meal) * DT);
  const target = p.target === null ? undefined : zone.enemies.get(p.target);
  self.threat = target && target.threat.entries.has(p.id) ? threatPercent(target.threat, p.id) : 0;
  pruneCooldowns(p, zone.now);
}

/** `cds` lists only what is still cooling down. Replaced, never mutated (see entities.ts). */
function pruneCooldowns(p: PlayerEntity, now: number): void {
  let expired = false;
  for (const id in p.self.cds) if (p.self.cds[id]! <= now) { expired = true; break; }
  if (expired) p.self.cds = Object.fromEntries(Object.entries(p.self.cds).filter(([, end]) => end > now));
}
