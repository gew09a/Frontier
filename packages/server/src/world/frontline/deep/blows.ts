import { ENEMY_ABILITIES, kindOfBody, type EnemyAbilityDef, type LifeKind } from '@frontier/shared';
import { BLOWS, blowOf, deepOn, openFor } from '@frontier/shared/frontline';
import { applyAura, refreshAuras } from '../../../sim/combat/auras.ts';
import type { Telegraph } from '../../../sim/combat/model.ts';
import { snapshotAttacker } from '../../../sim/combat/rules.ts';
import type { EnemyEntity, PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';

/** The heavy blow of whoever is far stronger than the one he fights, and what becomes of him when it strikes nobody (shared frontline/deep/blows.ts). Asked by the simulation; without the switch none of it is there. */
const LEGS: ReadonlySet<LifeKind> = new Set(['grazer', 'rooter', 'pack', 'loner', 'claws', 'coils', 'bird', 'drake', 'lurker', 'spinner', 'ape']);
const known = new Map<string, EnemyAbilityDef | null>();
function blowFor(e: EnemyEntity): EnemyAbilityDef | null {
  let b = known.get(e.def.id); if (b !== undefined) return b;
  const kind = kindOfBody(e.def), id = blowOf(e.def, e.def.abilities.some((a) => ENEMY_ABILITIES[a]?.telegraph), kind !== undefined && LEGS.has(kind));
  known.set(e.def.id, b = id === null ? null : ENEMY_ABILITIES[id] ?? null); return b;
}
export const farStronger = (e: EnemyEntity, p: PlayerEntity): boolean => deepOn() && e.level - p.level >= BLOWS.from - 1e-6;
/** What he winds up for now, or null: he fights as he always does. Not in the halls: there the fights are drawn up one by one. */
export const heavyBlow = (zone: Zone, e: EnemyEntity, foe: PlayerEntity): EnemyAbilityDef | null => (zone.dungeon === null && farStronger(e, foe) ? blowFor(e) : null);

/** A drawn blow has come down, and everybody has been judged. `caught`: it has struck somebody. */
export function cameDown(zone: Zone, t: Telegraph, caught: boolean): void {
  if (caught || !deepOn() || zone.dungeon) return;
  const e = zone.enemies.get(t.by.id), p = e?.target == null ? undefined : zone.players.get(e.target);
  if (!e || !p || e.state === 'dead' || e.state === 'evade' || e.def.rank !== 'normal' || !farStronger(e, p)) return;
  applyAura(zone, e, BLOWS.open, snapshotAttacker(e), zone.now);
  const a = e.activeAuras.find((q) => q.def.id === BLOWS.open); if (a) { a.end = Math.min(a.end, zone.now + openFor(e.level - p.level)); refreshAuras(e); }
}
