import { ENEMIES, OUT_OF_SIGHT_M, type EnemyId } from '@frontier/shared';
import { SOLDIER_BODIES, placeOnWay, foeFor, landOf, levelOf, metresAlong, muster, nodeOf, outpostNet, outpostOf, postTier, wayOfBand, wornBy, wornIn, type Band, type NodeId, type OutpostId } from '@frontier/shared/frontline';
import { createEnemy, createNpc, type EnemyEntity } from '../../../sim/entities.ts';
import { joinFight } from '../../../sim/combat/threat.ts';
import { addEntity, removeEntity } from '../../../sim/zone.ts';
import { nameOfPerson } from '../../settlements/people.ts';
import { leaveHim } from '../war/road.ts';
import { freshSoldier } from '../war/soldiers.ts';
import { giveRole, luckOf, nearestTo, type FrontWar } from '../war/state.ts';
import { fights, frontIn, isUp, placeBy, warOf, type Column, type Front } from './state.ts';
import { walkTo } from './yards.ts';

/** Whoever goes from one outpost to the next, or comes from a place with timber on a wagon: a number in the rules, and people as soon as somebody is near enough to see them. One can walk with ours, and stop theirs. */
const APPEAR_M = OUT_OF_SIGHT_M, VANISH_M = OUT_OF_SIGHT_M + 40, /** Two and two, so far apart; the wagon goes before those who walk beside it. */ FILE_M = 2.3, CART_M = 2.5, STEP = { on: 2.3, cart: 1.9 } as const;
const spot = { x: 0, z: 0, yaw: 0 };
/** Where the k-th of them walks: beside the wagon, or two and two; how far to the side, and how far behind the first. */
const ABREAST = [-0.8, 0.8, -2.4, 2.4] as const, RANK_M = 1.7;
const place = (k: number, of: number, cart: boolean, body = false): readonly [aside: number, behind: number] => (body ? [ABREAST[k % 4]!, Math.floor(k / 4) * RANK_M] : cart ? [k % 2 ? 2.6 : -2.6, -1.2 + Math.floor(k / 2) * 3.4] : of === 1 ? [0, 0] : [(k % 2 ? 1 : -1) * (0.95 + (k % 3) * 0.12), Math.floor(k / 2) * FILE_M + (k % 2) * 0.5]);
/** Of theirs, or a soldier of ours: whoever of them is up. */
const upOf = (f: FrontWar, c: Column): number[] => [...c.men.keys()].filter((id) => isUp(c.side === 'theirs' ? f.zone.enemies.get(id) : f.zone.npcs.get(id)));
export const fighting = (f: FrontWar, c: Column): boolean => [...c.men.keys()].some((id) => { if (c.side === 'theirs') { const e = f.zone.enemies.get(id); return isUp(e) && fights(e as EnemyEntity); } const e = f.zone.npcs.get(id); return isUp(e) && e.state === 'combat'; });

/** Once a second, after the rules. */
export function tendBands(f: FrontWar, o: Front): void {
  const known = new Set<number>(), { zone, plan } = f;
  for (const b of warOf(f).bands) {
    known.add(b.id); const c = o.columns.get(b.id), at = metresAlong(plan, b), way = wayOfBand(plan, b), p = placeOnWay(way, at, spot), far = nearestTo(zone, p.x, p.z);
    if (!c) { if (far < APPEAR_M && (zone.land?.warm(p.x, p.z, 14, 1) ?? 0) === 0) appear(f, o, b, at, way); continue; }
    // A patrol that has turned round: the same men, on another way.
    if (c.turn !== (b.turn ?? 0)) { c.turn = b.turn ?? 0; c.way = way; c.at = at; c.to = b.via.at(-1)!; for (const [id, k] of c.men) { const e = zone.enemies.get(id); if (isUp(e) && !fights(e)) onward(f, c, e, k, at); } }
    c.load = b.load; if (far > VANISH_M && !fighting(f, c)) { vanish(f, o, b.id); continue; }
    // Numbers have decided something where nobody was at blows here: whoever goes last has stayed behind.
    if (!fighting(f, c)) { const up = upOf(f, c); for (let n = up.length; n > Math.ceil(b.men - 1e-6) && n > 0; n--) drop(f, c, up[n - 1]!); }
    if (c.body) together(f, c);
    // After a fight they fall in again.
    if (c.side === 'theirs') for (const [id, k] of c.men) { const e = zone.enemies.get(id); if (isUp(e) && !fights(e) && (!e.march || e.march.arrived)) onward(f, c, e, k, at); }
  }
  for (const [id, c] of o.columns) if (!known.has(id)) arrived(f, o, id, c);
}
/** One of them has been struck: the others do not walk past him. */
const BESIDE_M = 32;
function together(f: FrontWar, c: Column): void {
  const up = [...c.men.keys()].flatMap((id) => { const e = f.zone.enemies.get(id); return isUp(e) ? [e as EnemyEntity] : []; }), hurt = up.find((e) => e.threat.entries.size > 0), who = hurt && [...hurt.threat.entries.keys()].find((id) => f.zone.players.has(id)); if (!hurt || who === undefined) return;
  let n = 0; for (const e of up) if (!fights(e) && Math.hypot(e.move.x - hurt.move.x, e.move.z - hurt.move.z) < BESIDE_M) joinFight(f.zone, e, who, 90 * (n++ % 6));
}
function drop(f: FrontWar, c: Column, id: number): void { c.men.delete(id); f.soldiers.delete(id); f.foes.delete(id); removeEntity(f.zone, id); }
function onward(f: FrontWar, c: Column, e: EnemyEntity, k: number, at: number): void {
  const [aside] = place(k, c.men.size, c.cart !== null, c.body), rest: { x: number; z: number }[] = []; let m = 0;
  c.way.forEach(([x, z], i) => { if (i) m += Math.hypot(x - c.way[i - 1]![0], z - c.way[i - 1]![1]); if (m > at + 3) rest.push({ x, z }); });
  if (rest.length) walkTo(f.zone, e, rest, c.job === 'haul' ? STEP.cart : STEP.on, `band:${c.to}`, aside); else leaveHim(f, e);
}

function appear(f: FrontWar, o: Front, b: Band, at: number, way: Column['way']): void {
  const { zone, plan } = f, c: Column = { side: b.side, men: new Map(), cart: null, at, way, load: b.load, to: b.via.at(-1)!, turn: b.turn ?? 0, job: b.job, body: b.why === 'back', helps: b.why === 'help' }, n = Math.max(1, Math.ceil(b.men - 1e-6)), cart = b.job === 'haul'; o.columns.set(b.id, c);
  if (cart) {
    const p = placeOnWay(way, at + CART_M, { x: 0, z: 0, yaw: 0 }), e = createNpc(zone.nextId(), 'thing', b.side === 'ours' ? 'Supply Wagon' : 'Vhar Wagon', null, p.x, p.z, p.yaw, zone.collision, { body: b.side === 'ours' ? 'front_team_1' : 'front_team_3' }); e.kind = 'object'; e.wire.k = 'object'; e.awakeUntil = Infinity; addEntity(zone, e); c.cart = e.id;
  }
  const home = homeOfBand(f, b), tier = postTier(plan, f.war, home), level = levelOf(plan, home, tier, 'scout'), kinds = muster(tier, Math.max(3, n), b.job === 'take' && n > 4 && tier > 0);
  for (let i = 0; i < n; i++) {
    const [aside, behind] = place(i, n, cart, c.body), p = placeOnWay(way, at - behind, spot), x = p.x + Math.cos(p.yaw) * aside, z = p.z - Math.sin(p.yaw) * aside;
    if (b.side === 'ours') {
      const e = createNpc(zone.nextId(), 'guard', nameOfPerson(`band${b.id}`, `${i}`), null, x, z, p.yaw, zone.collision, { body: SOLDIER_BODIES[(b.id + i) % SOLDIER_BODIES.length]! }); e.worn = wornIn('crude'); e.awakeUntil = Infinity; addEntity(zone, giveRole(e, { job: 'soldier', node: home, key: `band.${b.id}.${i}` }));
      f.soldiers.set(e.id, freshSoldier({ post: { x, z, yaw: p.yaw }, node: null, convoy: null, band: b.id, aside, behind })); c.men.set(e.id, i); continue;
    }
    const enemy = foeFor(kinds[i % kinds.length]!, level, luckOf(`${b.id}:${i}`), { land: landOf(home), man: i }), e = createEnemy(zone.nextId(), ENEMIES[enemy as EnemyId], level, x, z, p.yaw, 0, null, zone.collision); e.worn = wornBy(plan, landOf(home), enemy, tier); addEntity(zone, e); c.men.set(e.id, i); f.foes.set(e.id, { t: 'band', band: b.id }); onward(f, c, e, i, at);
  }
}
/** The place whose people they are. */
export const homeOfBand = (f: FrontWar, b: Pick<Band, 'home' | 'from'>): NodeId => { const post = outpostOf(outpostNet(f.plan), b.home as OutpostId); return post ? placeBy(f, post) : nodeOf(f.plan, b.home as NodeId).id; };

/** They are not on the road any more: there, or beaten. Whoever has come to stay sits down with the others; whoever has come for a fight begins it (fight.ts). */
function arrived(f: FrontWar, o: Front, id: number, c: Column): void {
  o.columns.delete(id); const { zone } = f, camp = o.camps.get(c.to as OutpostId), fight = camp && warOf(f).posts[camp.d.id]!.fight;
  if (c.cart !== null) removeEntity(zone, c.cart);
  for (const k of c.men.keys()) {
    const e = c.side === 'theirs' ? zone.enemies.get(k) : zone.npcs.get(k); f.foes.delete(k); if (!isUp(e)) { if (c.side === 'ours') { f.soldiers.delete(k); if (e) removeEntity(zone, k); } continue; }
    if (c.side === 'theirs' && camp && fight && c.job === 'take') { camp.foes.add(k); f.foes.set(k, { t: 'outpost', id: camp.d.id }); continue; }
    if (camp) { camp.come.push({ x: e.move.x, z: e.move.z, after: o.ids, until: zone.now + 4000 }); f.soldiers.delete(k); removeEntity(zone, k); continue; }
    if (c.helps && helpsIn(f, c, e as EnemyEntity)) continue;
    if (c.side === 'theirs') { if (Math.min(...[...zone.players.values()].map((p) => Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z))) < 90) leaveHim(f, e as EnemyEntity); else removeEntity(zone, k); } else { f.soldiers.delete(k); removeEntity(zone, k); }
  }
}
/** In the town they have come to help: with one of us in sight he goes at him; with nobody he is one of those who stand there. */
const HELP_M = 75;
function helpsIn(f: FrontWar, c: Column, e: EnemyEntity): boolean {
  let who = 0, far = HELP_M; for (const p of f.zone.players.values()) { const m = Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z); if (p.hp > 0 && m < far) { far = m; who = p.id; } } if (!who) return false;
  leaveHim(f, e); f.foes.set(e.id, { t: 'helper', node: nodeOf(f.plan, c.to as NodeId).id }); joinFight(f.zone, e, who, 90 * (e.id % 6)); return true;
}
export function vanish(f: FrontWar, o: Front, id: number): void { const c = o.columns.get(id); if (!c) return; o.columns.delete(id); if (c.cart !== null) removeEntity(f.zone, c.cart); for (const k of [...c.men.keys()]) drop(f, c, k); }

/** Every tick: ours keep to their way, wheels turn. */
export function rollBands(f: FrontWar): void {
  const { zone } = f, o = frontIn(zone); if (!o) return; const dt = Math.min(1000, zone.now - o.rolledAt) / 1000; o.rolledAt = zone.now; if (!o.columns.size) return;
  for (const b of warOf(f).bands) {
    const c = o.columns.get(b.id); if (!c) continue; const mps = c.job === 'haul' ? STEP.cart : STEP.on, stands = fighting(f, c), now = metresAlong(f.plan, b);
    // What the rules say in steps of a second becomes a walk here: a little ahead of them is a little slower.
    if (!stands) c.at = Math.abs(now - c.at) > 25 ? now : c.at + Math.max(0, Math.min(1.7, 1 + (now + mps * 0.5 - c.at) * 0.12)) * mps * dt * f.fast;
    const e = c.cart === null ? undefined : zone.npcs.get(c.cart); if (e) { const q = placeOnWay(c.way, c.at + CART_M, spot), t = Math.atan2(Math.sin(q.yaw - e.move.yaw), Math.cos(q.yaw - e.move.yaw)); e.move.x = q.x; e.move.z = q.z; e.move.y = zone.collision.height(q.x, q.z); e.move.yaw += Math.max(-0.08, Math.min(0.08, t)); e.spd = stands ? 0 : mps; }
    if (c.side === 'ours') for (const id of c.men.keys()) { const s = f.soldiers.get(id); if (!s) continue; const p = placeOnWay(c.way, c.at - s.behind, spot); s.post.x = p.x + Math.cos(p.yaw) * s.aside; s.post.z = p.z - Math.sin(p.yaw) * s.aside; s.post.yaw = p.yaw; }
  }
}
