import type { PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';
import { changePurse } from '../purse.ts';
import { dressForTheWar } from './gear/kit.ts';
import { NOBODY_YET } from './types.ts';

/** Somebody steps out of the portal for the first time, with what the camp can spare: a crude kit (gear/kit.ts), and four things he can do (gear/learning.ts). */
export function beginOnTheShore(_zone: Zone, p: PlayerEntity): void {
  p.skills = null;
  p.front = NOBODY_YET;
  dressForTheWar(p);
  p.inv = changePurse(p.inv, 0, { potion: 5, stew: 5, horse_brown: 1, camp_kit: 1 });
  p.hp = p.stats.maxHp;
}
