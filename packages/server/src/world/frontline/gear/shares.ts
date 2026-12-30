import { deedKey, isOurs, shareKey, sharesOf, type NodeId } from '@frontier/shared/frontline';
import { sendInventory } from '../../../sim/combat/loot.ts';
import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import { emitAt, type Zone } from '../../../sim/zone.ts';
import { changePurse, goodsOf } from '../../purse.ts';
import { refreshBuild } from '../../talents.ts';
import { warIn } from '../war/state.ts';

/** Somebody has done something for this place. Written down once an hour at most: it is only the week that matters. */
export function workedFor(p: PlayerEntity, node: NodeId, now = Date.now()): void {
  if (!p.front || now - (p.front.mastery[deedKey(node)] ?? -Infinity) < 3_600_000) return;
  p.front = { ...p.front, mastery: { ...p.front.mastery, [deedKey(node)]: now } };
  refreshBuild(p);
}
/** What the places of ours have put by for him (shared/src/frontline/gear/shares.ts), all that lies there at once, at whatever bench he stands. */
export function takeShares(zone: Zone, p: PlayerEntity, place: NpcEntity | null, now = Date.now()): void {
  const f = warIn(zone), refuse = (text: string): void => { p.outbox.push({ t: 'notice', kind: 'error', text }); };
  if (!f || !p.front) return;
  if (!place) return refuse('You need to be at a bench to do that.');
  const all = sharesOf((n) => { const s = f.war.nodes[n]; return isOurs(s) && s.phase !== 'contested'; }, p.front.mastery, now), mine = all.filter((s) => s.earned), due = mine.filter((s) => s.at <= now);
  if (due.length === 0) return refuse(all.length === 0 ? 'None of our settlements has any shares to give yet.' : mine.length === 0 ? 'There is no share for you. You get one if you have helped a settlement this week.' : 'You have already taken your share today.');
  const goods: Record<string, number> = {};
  for (const s of due) goods[s.id] = (goods[s.id] ?? 0) + s.n;
  p.front = { ...p.front, mastery: { ...p.front.mastery, ...Object.fromEntries(due.map((s) => [shareKey(s.node), now])) } };
  refreshBuild(p);
  p.inv = changePurse(p.inv, 0, goods);
  // His to use, and not to give away.
  p.inv = { ...p.inv, kept: Object.fromEntries([...new Set([...Object.keys(p.inv.kept ?? {}), ...Object.keys(goods)])].map((id) => [id, Math.min(goodsOf(p.inv, id), (p.inv.kept?.[id] ?? 0) + (goods[id] ?? 0))])) };
  emitAt(zone, { e: 'loot', items: [], goods, from: 'quest' }, p.move.x, p.move.z, p.id);
  sendInventory(p);
  p.saveNow = true;
}
