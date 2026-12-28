import { randomUUID } from 'node:crypto';
import { crudeKit } from '@frontier/shared/frontline';
import { recalcStats } from '../../../sim/combat/progression.ts';
import type { PlayerEntity } from '../../../sim/entities.ts';

/** What the camp has for everybody: something for every place, and the other weapon of his class in the bag. */
export function dressForTheWar(p: PlayerEntity): void {
  const { gear, bag } = crudeKit(p.classId, randomUUID);
  p.inv = { ...p.inv, gear, bag: [...p.inv.bag, ...bag] };
  recalcStats(p);
}
