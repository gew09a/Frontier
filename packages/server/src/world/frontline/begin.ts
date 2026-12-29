import { setDeeds } from '../../sim/combat/progression.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';
import { changePurse } from '../purse.ts';
import { dressForTheWar } from './gear/kit.ts';

/** Somebody steps out of the portal for the first time, with what the camp can spare: a crude kit (gear/kit.ts), and what his weapon and the first rank give him. */
export function beginOnTheShore(zone: Zone, p: PlayerEntity): void {
  p.skills = null;
  setDeeds(zone, p, 0);
  dressForTheWar(p);
  p.inv = changePurse(p.inv, 0, { potion: 5, stew: 5, horse_brown: 1, camp_kit: 1 });
  p.hp = p.stats.maxHp;
}
