import { KITS, isAwake, knackOf, practise, type KitId } from '@frontier/shared/frontline';
import { refreshBuild } from '../../talents.ts';
import type { PlayerEntity } from '../../../sim/entities.ts';
import { emitAt, type Zone } from '../../../sim/zone.ts';
import { did } from './did.ts';

/** So long he has fought with these (counted by wear.ts, written with the wear): it adds up, and one day the weapon has nothing more to hide from him (shared/src/frontline/gear/mastery.ts). */
export function writeMastery(zone: Zone, p: PlayerEntity, fought: ReadonlyMap<KitId, number>): void {
  if (!p.front) return;
  let m = p.front.mastery;
  const woken: KitId[] = [];
  for (const [kit, ms] of fought) { const r = practise(m, kit, ms); m = r.mastery; if (r.woke) woken.push(kit); }
  if (m === p.front.mastery) return;
  p.front = { ...p.front, mastery: m };
  refreshBuild(p);
  for (const kit of woken) {
    did(zone, p, 'mastered', kit);
    emitAt(zone, { e: 'learned', abil: knackOf(kit)!.id, rank: 1 }, p.move.x, p.move.z, p.id);
    p.outbox.push({ t: 'notice', kind: 'info', text: `${KITS[kit].name}: you know it now. ${knackOf(kit)!.text}` });
  }
}
/** Dev: this well he knows what is in his hands, in percent. */
export function setMastery(zone: Zone, p: PlayerEntity, kit: KitId, share: number, whole: number): string {
  if (!p.front || !knackOf(kit)) return 'There is nothing in that to know.';
  p.front = { ...p.front, mastery: { ...p.front.mastery, [kit]: 0 } };
  writeMastery(zone, p, new Map([[kit, Math.max(1, share * whole)]]));
  return isAwake(p.front.mastery, kit) ? knackOf(kit)!.text : `${KITS[kit].name}: ${Math.round(share * 100)} %.`;
}
