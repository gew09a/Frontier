import { isOurs, shareKey, sharesOf } from '@frontier/shared/frontline';
import { sendInventory } from '../../../sim/combat/loot.ts';
import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import { emitAt, type Zone } from '../../../sim/zone.ts';
import { changePurse } from '../../purse.ts';
import { refreshBuild } from '../../talents.ts';
import { warIn } from '../war/state.ts';

/** What the places of ours have put by for him (shared/src/frontline/gear/shares.ts), all that lies there at once, at whatever bench he stands. */
export function takeShares(zone: Zone, p: PlayerEntity, place: NpcEntity | null, now = Date.now()): void {
  const f = warIn(zone), refuse = (text: string): void => { p.outbox.push({ t: 'notice', kind: 'error', text }); };
  if (!f || !p.front) return;
  if (!place) return refuse('Step up to a bench for that.');
  const all = sharesOf((n) => { const s = f.war.nodes[n]; return isOurs(s) && s.phase !== 'contested'; }, p.front.mastery), due = all.filter((s) => s.at <= now);
  if (due.length === 0) return refuse(all.length === 0 ? 'No place of ours has anything put by yet.' : 'You have had your share for today.');
  const goods: Record<string, number> = {};
  for (const s of due) goods[s.id] = (goods[s.id] ?? 0) + s.n;
  p.front = { ...p.front, mastery: { ...p.front.mastery, ...Object.fromEntries(due.map((s) => [shareKey(s.node), now])) } };
  refreshBuild(p);
  p.inv = changePurse(p.inv, 0, goods);
  emitAt(zone, { e: 'loot', items: [], goods, from: 'quest' }, p.move.x, p.move.z, p.id);
  sendInventory(p);
  p.saveNow = true;
}
