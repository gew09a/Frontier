import { ENEMIES, type EnemyId } from '@frontier/shared';
import { behindOf, foeFor, landOf, levelOf, linkBetween, muster, nodeOf, pointOn, tierAt, wornBy, type NodeId } from '@frontier/shared/frontline';
import { requestState } from '../../../sim/ai/types.ts';
import { createEnemy, type EnemyEntity } from '../../../sim/entities.ts';
import { addEntity, removeEntity } from '../../../sim/zone.ts';
import { leaveHim } from './road.ts';
import { luckOf, nearestTo, type FrontWar } from './state.ts';

/** A banner that is fought over, while somebody is there to see it: waves come up the roads, soldiers and people hold them off. */
const SEEN_M = 170, UNSEEN_M = 215;
/** So far down the road a wave comes into sight, and so near one of them is at the banner. */
const FROM_M = 82, AT_BANNER_M = 10, DEFENDS_M = 30;

export const foesOf = (f: FrontWar, id: NodeId): EnemyEntity[] => { const out: EnemyEntity[] = []; for (const [k, r] of f.foes) if (r.t === 'banner' && r.node === id) { const e = f.zone.enemies.get(k); if (e && e.state !== 'dead') out.push(e); } return out; };

/** Once a second: as many of them as the rules count. Returns who stands where, for the rules; null: nobody sees it, and it goes by numbers. */
export function tendBanner(f: FrontWar, id: NodeId): { foes: number; friends: number } | null {
  const c = f.war.nodes[id].contest, d = nodeOf(f.plan, id), men = foesOf(f, id), far = nearestTo(f.zone, d.banner.x, d.banner.z);
  if (!c?.planted) { for (const e of men) { f.foes.delete(e.id); leaveHim(f, e); } return null; }
  if (far > (men.length ? UNSEEN_M : SEEN_M)) { for (const e of men) if (e.threat.entries.size === 0) { f.foes.delete(e.id); removeEntity(f.zone, e.id); } return null; }
  // Those who have marched here are the first of them.
  if (c.why === 'keeping') for (const [k, r] of f.foes) if (r.t === 'march' && c.from.length && !f.war.convoys.some((o) => o.id === r.convoy)) { const e = f.zone.enemies.get(k); if (e && e.state !== 'dead' && Math.hypot(e.move.x - d.x, e.move.z - d.z) < d.r + 220) { f.foes.set(k, { t: 'banner', node: id }); f.stragglers.delete(k); men.push(e); orders(f, id, e, [{ x: e.move.x, z: e.move.z }]); } else f.foes.delete(k); }
  const want = Math.ceil(c.left - 1e-6);
  for (let i = men.length; i < want; i++) send(f, id, i, want, c.from);
  let foes = 0, friends = 0;
  for (const e of men) if (Math.hypot(e.move.x - d.banner.x, e.move.z - d.banner.z) < AT_BANNER_M) foes++;
  for (const p of f.zone.players.values()) if (p.state !== 'dead' && Math.hypot(p.move.x - d.banner.x, p.move.z - d.banner.z) < DEFENDS_M) friends++;
  for (const [k, s] of f.soldiers) if (s.node === id) { const e = f.zone.npcs.get(k); if (e && e.state !== 'dead' && Math.hypot(e.move.x - d.banner.x, e.move.z - d.banner.z) < DEFENDS_M) friends++; }
  return { foes, friends };
}
function send(f: FrontWar, id: NodeId, i: number, of: number, from: readonly NodeId[]): void {
  const { zone, plan } = f, d = nodeOf(plan, id), side = from[i % Math.max(1, from.length)], l = side ? linkBetween(plan, side, id) : null, tier = tierAt(plan, f.war, id), level = levelOf(plan, id, tier);
  const way: { x: number; z: number }[] = [];
  if (l) for (let m = FROM_M; m > 8; m -= 12) { const p = pointOn(plan, l.way, side!, l.length - m); way.push({ x: p.x, z: p.z }); }
  else { const b = f.war.nodes[id].contest!.by, w = b === undefined ? undefined : f.plan.wilds.find((q) => q.id === b), a = w ? Math.atan2(w.x - d.banner.x, w.z - d.banner.z) + ((i % 3) - 1) * 0.12 : d.captain.yaw + Math.PI + (i % 3) * 0.4; way.push({ x: d.x + Math.sin(a) * FROM_M, z: d.z + Math.cos(a) * FROM_M }); }
  const p = way[0]!, q = way[1] ?? d.banner, yaw = Math.atan2(q.x - p.x, q.z - p.z), row = Math.floor(i / 3) * 2.2, aside = ((i % 3) - 1) * 2, x = p.x + Math.cos(yaw) * aside - Math.sin(yaw) * row, z = p.z - Math.sin(yaw) * aside - Math.cos(yaw) * row;
  const e = createEnemy(zone.nextId(), ENEMIES[(behindOf(f.plan, f.war.nodes[id].contest!.by, i) ?? foeFor(muster(tier, Math.max(1, of), false)[i % Math.max(1, of)]!, level, luckOf(`${id}:${f.war.nodes[id].contest!.wave}:${i}`), { land: landOf(side ?? id), man: i })) as EnemyId], level, x, z, yaw, 0, null, zone.collision);
  e.worn = wornBy(plan, landOf(side ?? id), e.def.id, tier);
  addEntity(zone, e);
  orders(f, id, e, way, aside);
  f.foes.set(e.id, { t: 'banner', node: id });
}
function orders(f: FrontWar, id: NodeId, e: EnemyEntity, way: readonly { x: number; z: number }[], aside = 0): void {
  const b = nodeOf(f.plan, id).banner;
  e.march = { path: [...way, { x: b.x, z: b.z }], next: Math.min(1, way.length), aside, arrived: false, siege: `banner:${id}`, patrol: false, run: 4.4, gate: 0, yard: { x: b.x, z: b.z, from: 2.2, to: 7.5 }, prowlAt: 0 };
  e.awakeUntil = Infinity;
  if (e.threat.entries.size === 0) requestState(e, 'march');
}
