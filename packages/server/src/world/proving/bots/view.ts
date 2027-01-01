import { resolveAura, type Ability } from '@frontier/shared';
import { canSee, edgeDistance } from '../../../sim/combat/rules.ts';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';

/** What a bot sees when it looks round: who is for it and who against, who is after it, and what kind of fighter each of them is. */
export interface View { rivals: PlayerEntity[]; friends: PlayerEntity[] }
export function look(zone: Zone, p: PlayerEntity): View {
  const rivals: PlayerEntity[] = [], friends: PlayerEntity[] = [];
  for (const o of zone.players.values()) { if (o.state === 'dead') continue; if (zone.duel!.rivals(p.id, o.id)) rivals.push(o); else if (!zone.duel!.watches(o.id)) friends.push(o); }
  return { rivals, friends };
}
/** Fights with a blade: every warrior, and whoever has put his points into a knife. */
export const isBlade = (p: PlayerEntity): boolean => p.classId === 'warrior' || p.build.known.long_knife !== undefined;
export const isMender = (p: PlayerEntity): boolean => p.build.known.arcane_mend !== undefined;
/** As fast as he is now, against somebody who runs free. */
export const pace = (p: PlayerEntity): number => (p.activeAuras.some((a) => a.def.stun) ? 0 : p.mods.speed);
/** So long he still stands or limps, ms. */
export const heldFor = (p: PlayerEntity, now: number): number => p.activeAuras.reduce((t, a) => (a.def.harmful && (a.def.stun || (a.def.speedMult ?? 1) < 0.6) ? Math.max(t, a.end - now) : t), 0);
export const stunned = (p: PlayerEntity): boolean => p.activeAuras.some((a) => a.def.stun);
/** Any blow would wake him. */
export const asleep = (p: PlayerEntity): boolean => p.activeAuras.some((a) => a.def.fragile === true && a.def.stun === true);
export const share = (p: PlayerEntity): number => p.hp / p.stats.maxHp;
/** Who is after him. */
export const hunters = (v: View, p: PlayerEntity): PlayerEntity[] => v.rivals.filter((r) => r.target === p.id);
export const inReach = (zone: Zone, p: PlayerEntity, o: PlayerEntity, def: Ability): boolean => (def.range <= 0 || edgeDistance(p, o) <= def.range - 0.2) && canSee(zone, p, o);

/** What one keeps for when it goes badly: whatever makes him take less, or swallows, or heals him by and by. */
export type Save = 'great' | 'small' | null;
const GREAT_MS = 45_000;
export function saves(p: PlayerEntity, def: Ability): Save {
  if (def.target !== 'self') return null;
  for (const f of def.effects) {
    if (f.t !== 'aura' || f.on !== 'self') continue;
    const a = resolveAura(f.aura, p.build);
    if (a.harmful || p.activeAuras.some((x) => x.def.id === a.id)) continue;
    if ((a.damageTakenMult ?? 1) < 1 || a.absorb || a.tick?.kind === 'heal') return def.cooldownMs >= GREAT_MS ? 'great' : 'small';
  }
  return null;
}
/** Makes everything after it better for a while. By name, because nothing in their words says that one waits with them for the right moment. */
export const BOONS: ReadonlySet<string> = new Set(['rouse', 'blood_up', 'red_work', 'stoke', 'held_breath', 'both_of_us', 'old_pack', 'mark_prey', 'eye_of_storm', 'knife_dance', 'pyre', 'hollow_star']);
