import { ENEMIES, type EnemyId } from '@frontier/shared';
import { TAKE, foeFor, landOf, levelOf, muster, nodeOf, outpostNet, outpostOf, postTier, wornBy, type OutpostId } from '@frontier/shared/frontline';
import { isActive } from '../../../sim/activity.ts';
import { createEnemy, type EnemyEntity, type PlayerEntity } from '../../../sim/entities.ts';
import { addEntity, removeEntity } from '../../../sim/zone.ts';
import { leaveHim } from '../war/road.ts';
import { act } from '../war/run.ts';
import { lendHand, luckOf, type FrontWar } from '../war/state.ts';
import { fighting } from './bands.ts';
import { fights, frontIn, isUp, outpostSpawn, placeBy, warOf, type Camp, type Front } from './state.ts';
import { cameAt } from './ours/walls.ts';
import { holderOf, leavesPlace, walkTo } from './yards.ts';

/** What is fought over an outpost while somebody can see it: they come for one of ours; one of us stands where they have been thrown out, until our banner is up. */
const SEEN_M = 170, UNSEEN_M = 215, /** Out of the dark, so far away. */ FROM_M = 75, RUN = 4.2, /** Whoever is so near is there, for the rules. */ HERE_M = 60, /** And so near to the fire one puts up a banner. */ BANNER_M = 14, FREE_M = 26, /** So long nobody has to be seen there before nobody counts. */ BARE_MS = 6000, /** Whoever has come for one and is still further off than this after so long will not come any more. */ LATE_M = 90, LATE_MS = 75_000;
const upIn = (f: FrontWar, c: Camp): EnemyEntity[] => { const out: EnemyEntity[] = []; for (const id of c.foes) { const e = f.zone.enemies.get(id); if (!e) { c.foes.delete(id); f.foes.delete(id); } else if (e.state !== 'dead') out.push(e); } return out; };
const near = (p: PlayerEntity, d: { x: number; z: number }, m: number): boolean => Math.hypot(p.move.x - d.x, p.move.z - d.z) < m;

/** For the rules (`Around.posts`): how many of us are at which of them, and where men of flesh fight it out so that numbers keep out of it. */
export function aboutPosts(f: FrontWar): { near: Partial<Record<OutpostId, number>>; heads: Partial<Record<OutpostId, number>>; seen: Set<string> } | undefined {
  const o = frontIn(f.zone); if (!o || !f.war.front) return undefined; const here: Partial<Record<OutpostId, number>> = {}, heads: Partial<Record<OutpostId, number>> = {}, nearest = new Map<PlayerEntity, { id: OutpostId; m: number }>(), seen = new Set<string>();
  for (const c of o.camps.values()) { /* Whoever holds one is there as long as he stands there, and need not touch a key for it: our men are on their way to him. Anywhere else a window that somebody has left open does not count. */ const held = warOf(f).posts[c.d.id]!.held?.by === 'ours'; let n = 0; for (const p of f.zone.players.values()) if (p.state !== 'dead' && (held || isActive(f.zone, p)) && near(p, c.d, HERE_M)) { n++; const m = Math.hypot(p.move.x - c.d.x, p.move.z - c.d.z); if (m < (nearest.get(p)?.m ?? Infinity)) nearest.set(p, { id: c.d.id, m }); } if (n) here[c.d.id] = n; if (upIn(f, c).length) seen.add(c.d.id); }
  for (const [id, c] of o.columns) if (fighting(f, c)) seen.add(`band:${id}`);
  for (const { id } of nearest.values()) heads[id] = (heads[id] ?? 0) + 1; return { near: here, heads, seen };
}

/** Once a second: as many as the rules count have come for it. Those who have marched here before our eyes are the first of them (bands.ts). */
export function tendFights(f: FrontWar, o: Front): void {
  const { zone, plan } = f;
  for (const c of o.camps.values()) {
    const w = warOf(f).posts[c.d.id]!, men = upIn(f, c), far = Math.min(Infinity, ...[...zone.players.values()].map((p) => Math.hypot(p.move.x - c.d.x, p.move.z - c.d.z)));
    if (!w.fight) { delete c.late; if (c.foes.size) over(f, o, c, men); continue; }
    if (far > (men.length ? UNSEEN_M : SEEN_M)) { for (const e of men) if (!fights(e)) { c.foes.delete(e.id); f.foes.delete(e.id); removeEntity(zone, e.id); } continue; }
    const net = outpostNet(plan), post = outpostOf(net, w.fight.from as OutpostId), from = post ?? nodeOf(plan, w.fight.from as never), of = post ? placeBy(f, post) : nodeOf(plan, w.fight.from as never).id, tier = postTier(plan, f.war, of), level = levelOf(plan, of, tier, 'scout'), a = Math.atan2(from.x - c.d.x, from.z - c.d.z), want = Math.ceil(w.fight.left - 1e-6);
    for (const e of men) if (e.march?.siege !== `outpost:${c.d.id}` && !fights(e)) at(f, c, e);
    // Whoever hangs back somewhere, at blows with something else, takes nothing from anybody; and as long as he counted nobody of ours could join it.
    c.late ??= new Map(); for (const e of men) { if (Math.hypot(e.move.x - c.d.x, e.move.z - c.d.z) < LATE_M) { c.late.delete(e.id); continue; } const since = c.late.get(e.id) ?? zone.now; c.late.set(e.id, since); if (zone.now - since < LATE_MS) continue; c.late.delete(e.id); c.foes.delete(e.id); f.foes.delete(e.id); leaveHim(f, e); act(f, { t: 'front', d: { t: 'foe', id: c.d.id, n: 1 } }); }
    for (let i = men.length; i < want; i++) {
      const side = ((i % 3) - 1) * 2.4, back = FROM_M + Math.floor(i / 3) * 2.6, x = c.d.x + Math.sin(a) * back + Math.cos(a) * side, z = c.d.z + Math.cos(a) * back - Math.sin(a) * side, id = foeFor(muster(tier, want, want > 4 && tier > 0)[i % want]!, level, luckOf(`${c.d.id}:${zone.tick}:${i}`), { land: landOf(of), man: i }) as EnemyId;
      const e = createEnemy(zone.nextId(), ENEMIES[id], level, x, z, a + Math.PI, 0, null, zone.collision); e.worn = wornBy(plan, landOf(of), id, tier); addEntity(zone, e); c.foes.add(e.id); f.foes.set(e.id, { t: 'outpost', id: c.d.id }); at(f, c, e);
    }
  }
}
/** Before our line they do not run at the fire but at the barricade, all at one spot. */
const at = (f: FrontWar, c: Camp, e: EnemyEntity): void => { const b = holderOf(c) === 'ours' ? cameAt(f, c.d.id, e.move) : null; if (b) { const k = ((e.id % 5) - 2) * 1.5, x = b.x + Math.cos(b.yaw) * k, z = b.z - Math.sin(b.yaw) * k; walkTo(f.zone, e, [{ x, z }], RUN, `outpost:${c.d.id}`, 0, { x: b.x, z: b.z, from: 0, to: 4 }); return; } atFire(f, c, e); };
const atFire = (f: FrontWar, c: Camp, e: EnemyEntity): void => walkTo(f.zone, e, [{ x: c.d.x, z: c.d.z }], RUN, `outpost:${c.d.id}`, ((e.id % 3) - 1) * 1.7, { x: c.d.x, z: c.d.z, from: 2, to: 11 });
/** It is decided. If it is theirs now they stay and sit down; otherwise whoever is left of them goes. */
function over(f: FrontWar, o: Front, c: Camp, men: readonly EnemyEntity[]): void {
  const w = warOf(f).posts[c.d.id]!, stays = w.by === 'theirs' || w.held?.by === 'theirs';
  for (const e of men) { if (fights(e)) continue; c.foes.delete(e.id); f.foes.delete(e.id); if (!stays) { leaveHim(f, e); continue; } c.come.push({ x: e.move.x, z: e.move.z, after: o.ids, until: f.zone.now + 4000 }); removeEntity(f.zone, e.id); }
}

/** Nobody of theirs is left there: whoever of us stands at the fire gets our banner up, quicker with more hands. Whoever goes away finds it a little further back again when he returns. */
export function tendBanners(f: FrontWar, o: Front, dt: number): void {
  const { zone } = f;
  for (const id of o.raise.keys()) if (!o.camps.has(id)) o.raise.delete(id);
  for (const c of o.camps.values()) {
    const { d } = c, w = warOf(f).posts[d.id]!, had = o.raise.get(d.id) ?? 0; if (holderOf(c) === 'ours' || w.by === 'ours' || w.held?.by === 'ours') { o.raise.delete(d.id); continue; }
    const who = [...zone.players.values()].filter((p) => p.state !== 'dead' && isActive(zone, p) && near(p, d, BANNER_M));
    // Some are counted there, and nobody is to be seen: they are gone, whatever has become of them.
    if (who.length && w.men >= 0.5 && !w.fight && !isManned(f, c)) { c.bare ??= zone.now; if (zone.now - c.bare > BARE_MS) { delete c.bare; const n = Math.ceil(w.men); c.men.forEach((_, i) => leavesPlace(f, d.id, i)); act(f, { t: 'front', d: { t: 'fell', id: d.id, n } }); } } else delete c.bare;
    const free = w.men < 0.5 && !w.fight && !isWatched(f, c);
    // As long as he stands there nothing is lost: with one of theirs before him it only stops.
    const now = who.length ? had + (free ? dt / Math.max(TAKE.least, TAKE.ms / (1 + 0.5 * (who.length - 1))) : 0) : Math.max(0, had - dt / 40_000);
    if (now >= 1) { o.raise.delete(d.id); lendHand(f, `post:${d.id}`, who); act(f, { t: 'front', d: { t: 'raise', id: d.id } }); } else if (now > 0) o.raise.set(d.id, now); else o.raise.delete(d.id);
  }
}
/** One of those who belong here is alive, and not far. */
const isManned = (f: FrontWar, c: Camp): boolean => f.zone.grid.query(c.d.x, c.d.z, HERE_M, []).some((e) => e.kind === 'enemy' && isUp(e) && outpostSpawn((e as EnemyEntity).slot?.spawn)?.outpost === c.d.id);
/** Somebody of theirs who belongs here, or is after one of us, still stands near it. What the wild sends is nobody's soldier. */
function isWatched(f: FrontWar, c: Camp): boolean {
  for (const e of f.zone.grid.query(c.d.x, c.d.z, FREE_M, [])) if (e.kind === 'enemy' && isUp(e)) { const q = e as EnemyEntity; if (!q.friend && !q.mild && (outpostSpawn(q.slot?.spawn)?.outpost === c.d.id || f.foes.has(q.id) || (q.threat.entries.size > 0 && q.slot !== null && ('party' in q.slot.spawn || 'front' in q.slot.spawn)))) return true; }
  return false;
}
