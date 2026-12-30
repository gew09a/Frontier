import { ENEMIES, OUT_OF_SIGHT_M, type EnemyId } from '@frontier/shared';
import { SOLDIER_BODIES, foeFor, landOf, levelOf, linkBetween, muster, nodeOf, pointsFrom, tierAt, whereIs, wornBy, wornIn, type ConvoyWar } from '@frontier/shared/frontline';
import { requestState } from '../../../sim/ai/types.ts';
import { createEnemy, createNpc, type EnemyEntity, type NpcEntity } from '../../../sim/entities.ts';
import { addEntity, emitAt, removeEntity } from '../../../sim/zone.ts';
import { ON_THE_ROAD } from './sayings.ts';
import { nameOfPerson } from '../../settlements/people.ts';
import { freshSoldier } from './soldiers.ts';
import { giveRole, luckOf, nearestTo, type Cart, type FrontWar } from './state.ts';

/** Whoever is on the road: numbers in the rules, wagons, guards and enemies as soon as somebody is near enough to see them. */
const APPEAR_M = OUT_OF_SIGHT_M, VANISH_M = OUT_OF_SIGHT_M + 40;
/** Metres between two wagons, and where a guard walks: beside the wagon and behind it. */
const GAP_M = 9.5;
const FILES: readonly (readonly [aside: number, behind: number])[] = [[2.7, -1.5], [-2.7, -1.5], [2.7, 4], [-2.7, 4], [2.9, 9], [-2.9, 9], [0, 14], [1.5, 15]];
const spot = { x: 0, z: 0, yaw: 0 };

/** Once a second. */
export function tendRoad(f: FrontWar): void {
  const known = new Set<number>();
  for (const c of f.war.convoys) {
    known.add(c.id);
    const p = whereIs(f.plan, c, 0, spot), d = nearestTo(f.zone, p.x, p.z), cart = f.carts.get(c.id);
    if (cart) { if (d > VANISH_M && !busy(f, cart)) vanish(f, c.id); else { refill(f, c, cart); chat(f, c, cart); } } else if (d < APPEAR_M && (f.zone.land?.warm(p.x, p.z, 14, 1) ?? 0) === 0) appear(f, c);
  }
  for (const id of f.carts.keys()) if (!known.has(id)) vanish(f, id, true);
}
/** One of those beside a wagon of people who are moving in says something to whoever walks with them, now and then, as long as nobody is after them. */
const WALKS_M = 24, FIRST_MS = 9000, EVERY_MS = 21_000;
function chat(f: FrontWar, c: ConvoyWar, cart: Cart): void {
  const { zone } = f, t = cart.talk ??= { at: 0, n: c.id * 3 };
  if (!c.ours || c.kind !== 'pioneers' || c.halted || c.ambush?.out) { t.at = zone.now + FIRST_MS; return; }
  if (t.at === 0) t.at = zone.now + FIRST_MS;
  if (zone.now < t.at) return;
  const men = cart.guards.map((id) => zone.npcs.get(id)).filter((e): e is NpcEntity => e !== undefined && e.state !== 'dead'), e = men[t.n % Math.max(1, men.length)];
  if (!e || nearestTo(zone, e.move.x, e.move.z) > WALKS_M) return;
  t.at = zone.now + EVERY_MS;
  emitAt(zone, { e: 'say', id: e.id, text: ON_THE_ROAD[t.n++ % ON_THE_ROAD.length]!, aside: true }, e.move.x, e.move.z);
}
const busy = (f: FrontWar, cart: Cart): boolean => { for (const id of cart.men) { const e = f.zone.enemies.get(id); if (e && e.state !== 'dead' && e.threat.entries.size > 0) return true; } return false; };

function appear(f: FrontWar, c: ConvoyWar): void {
  const cart: Cart = { wagons: [], guards: [], men: new Set(), at: c.at };
  f.carts.set(c.id, cart);
  if (c.ours) for (let i = 0; i < c.count; i++) {
    const p = whereIs(f.plan, c, i * GAP_M, spot), e = createNpc(f.zone.nextId(), 'thing', c.kind === 'pioneers' ? 'Settlers\' Wagon' : 'Supply Wagon', null, p.x, p.z, p.yaw, f.zone.collision, { body: `front_team_${c.kind === 'pioneers' ? 2 : 1}` });
    e.kind = 'object'; e.wire.k = 'object'; e.awakeUntil = Infinity;
    addEntity(f.zone, giveRole(e, { job: 'wagon', node: c.to, key: `wagon.${i}`, convoy: c.id }));
    cart.wagons.push(e.id);
  }
  refill(f, c, cart);
}
/** As many of both sides as the rules count, no more and no fewer; whoever is missing comes from behind. */
function refill(f: FrontWar, c: ConvoyWar, cart: Cart): void {
  if (c.ours) {
    cart.guards = cart.guards.filter((id) => f.zone.npcs.has(id));
    for (let i = cart.guards.length; i < Math.ceil(c.guard); i++) {
      const [aside, behind] = FILES[i % FILES.length]!, p = whereIs(f.plan, c, behind, spot), x = p.x + Math.cos(p.yaw) * aside, z = p.z - Math.sin(p.yaw) * aside, e = createNpc(f.zone.nextId(), 'guard', nameOfPerson(`convoy${c.id}`, `${i}`), null, x, z, p.yaw, f.zone.collision, { body: SOLDIER_BODIES[(i + 1) % SOLDIER_BODIES.length]! });
      e.worn = wornIn('crude');
      e.awakeUntil = Infinity;
      addEntity(f.zone, giveRole(e, { job: 'soldier', node: c.to, key: `guard.${i}`, convoy: c.id }));
      f.soldiers.set(e.id, freshSoldier({ post: { x, z, yaw: p.yaw }, node: null, convoy: c.id, aside, behind }));
      cart.guards.push(e.id);
    }
    if (c.ambush?.out) { const alive = living(f, cart).length; for (let i = alive; i < Math.ceil(c.ambush.men); i++) raider(f, c, cart, i, c.ambush.men); }
    return;
  }
  const alive = living(f, cart).length, want = Math.ceil(c.count);
  if (alive < want && cart.men.size === 0) marchers(f, c, cart, want);
}
const living = (f: FrontWar, cart: Cart): EnemyEntity[] => { const out: EnemyEntity[] = []; for (const id of cart.men) { const e = f.zone.enemies.get(id); if (e && e.state !== 'dead') out.push(e); else if (!e) cart.men.delete(id); } return out; };

/** Out of the bushes on both sides, a little ahead. */
function raider(f: FrontWar, c: ConvoyWar, cart: Cart, i: number, of: number): void {
  const { zone, plan } = f, p = whereIs(plan, c, -9, spot), tier = tierAt(plan, f.war, c.ambush!.from), level = levelOf(plan, c.to, tier, tier < 2 ? 'scout' : undefined), side = i % 2 ? 1 : -1, off = 19 + (i % 3) * 2.5, along = (Math.floor(i / 2) - of / 4) * 3;
  const x = p.x + Math.cos(p.yaw) * side * off + Math.sin(p.yaw) * along, z = p.z - Math.sin(p.yaw) * side * off + Math.cos(p.yaw) * along, id = foeFor(muster(tier, Math.max(2, Math.ceil(of)))[i % Math.max(2, Math.ceil(of))]!, level, luckOf(`${c.id}:${i}`), { land: landOf(c.ambush!.from), man: i }), here = whereIs(plan, c, 2, { x: 0, z: 0, yaw: 0 });
  const e = createEnemy(zone.nextId(), ENEMIES[id as EnemyId], level, x, z, Math.atan2(here.x - x, here.z - z), 0, null, zone.collision);
  e.march = { path: [{ x, z }, { x: here.x + (x - here.x) * 0.12, z: here.z + (z - here.z) * 0.12 }], next: 1, aside: 0, arrived: false, siege: `raid:${c.id}`, patrol: false, run: 5.2, gate: 0, yard: { x: here.x, z: here.z, from: 2.4, to: 7 }, prowlAt: 0 };
  e.worn = wornBy(plan, landOf(c.ambush!.from), id, tier); e.awakeUntil = Infinity; requestState(e, 'march'); addEntity(zone, e);
  cart.men.add(e.id); f.foes.set(e.id, { t: 'raid', convoy: c.id });
}
/** A party on its way: two by two, along what is left of the road and in through the gate. */
function marchers(f: FrontWar, c: ConvoyWar, cart: Cart, n: number): void {
  const { zone, plan } = f, to = nodeOf(plan, c.via.at(-1)!), tier = tierAt(plan, f.war, c.from), level = levelOf(plan, to.id, tier), kinds = muster(tier, n), way = pointsFrom(plan, c.way, c.from), here = whereIs(plan, c, 0, { x: 0, z: 0, yaw: 0 });
  let gone = 0, next = 1;
  while (next < way.length - 1 && gone + Math.hypot(way[next]![0] - way[next - 1]![0], way[next]![1] - way[next - 1]![1]) < c.at) { gone += Math.hypot(way[next]![0] - way[next - 1]![0], way[next]![1] - way[next - 1]![1]); next++; }
  const path = [{ x: here.x, z: here.z }, ...way.slice(next).map(([x, z]) => ({ x, z }))];
  let from = c.via[0]!;
  for (const id of c.via.slice(1)) { const l = linkBetween(plan, from, id); if (l) path.push(...pointsFrom(plan, l.way, from).slice(1).map(([x, z]) => ({ x, z }))); from = id; }
  path.push({ x: to.banner.x, z: to.banner.z });
  for (let i = 0; i < n; i++) {
    const p = whereIs(plan, c, Math.floor(i / 2) * 2.4, spot), aside = n === 1 ? 0 : i % 2 ? 1.3 : -1.3, x = p.x + Math.cos(p.yaw) * aside, z = p.z - Math.sin(p.yaw) * aside;
    const e = createEnemy(zone.nextId(), ENEMIES[(i === 0 && c.lead ? c.lead : foeFor(kinds[i]!, level, luckOf(`${c.id}:${i}`), { land: landOf(c.from), man: i })) as EnemyId], level, x, z, p.yaw, 0, null, zone.collision);
    e.march = { path: path.map((q) => ({ ...q })), next: 1, aside, arrived: false, siege: `front:${c.id}`, patrol: false, run: c.mps, gate: 0, yard: c.hostile ? { x: to.banner.x, z: to.banner.z, from: 2.5, to: 8 } : null, prowlAt: 0 };
    e.worn = wornBy(plan, landOf(c.from), e.def.id, tier); e.awakeUntil = Infinity; requestState(e, 'march'); addEntity(zone, e);
    cart.men.add(e.id); f.foes.set(e.id, { t: 'march', convoy: c.id });
  }
}
/** Nobody sees them any more, or they are done. `done`: whoever is left of theirs stays where he is until nobody looks, or is wanted at the banner. */
export function vanish(f: FrontWar, id: number, done = false): void {
  const cart = f.carts.get(id);
  if (!cart) return;
  f.carts.delete(id);
  for (const w of [...cart.wagons, ...cart.guards]) { f.soldiers.delete(w); removeEntity(f.zone, w); }
  for (const m of cart.men) { const e = f.zone.enemies.get(m), was = f.foes.get(m); if (was?.t === 'banner' || was?.t === 'loot') continue; f.foes.delete(m); if (!e || e.state === 'dead') continue; if (done) leaveHim(f, e); else removeEntity(f.zone, m); }
}
export function leaveHim(f: FrontWar, e: EnemyEntity): void { e.march = null; e.home.x = e.move.x; e.home.z = e.move.z; e.roam = 5; if (e.threat.entries.size === 0) requestState(e, 'idle'); f.stragglers.add(e.id); }
export function tendStragglers(f: FrontWar): void {
  for (const id of f.stragglers) { const e = f.zone.enemies.get(id); if (!e || e.state === 'dead') f.stragglers.delete(id); else if (e.threat.entries.size === 0 && nearestTo(f.zone, e.move.x, e.move.z) > 80) { removeEntity(f.zone, id); f.stragglers.delete(id); } }
}

/** Every tick: wheels turn. */
export function rollOn(f: FrontWar, dtMs: number): void {
  for (const c of f.war.convoys) {
    const cart = f.carts.get(c.id);
    if (!cart || !c.ours) continue;
    // What the rules say in steps of a second becomes a roll here; a little ahead of them is a little slower.
    const behind = c.at - cart.at, v = c.halted ? 0 : Math.max(0, Math.min(c.mps * 1.8, c.mps * (1 + (behind + c.mps * 0.5) * 0.12)));
    cart.at = Math.abs(behind) > 25 ? c.at : Math.min(c.length, cart.at + (v * f.fast * dtMs) / 1000);
    const shown = { from: c.from, via: c.via, at: cart.at };
    cart.wagons.forEach((id, i) => {
      const e = f.zone.npcs.get(id); if (!e) return;
      const p = whereIs(f.plan, shown, i * GAP_M, spot), a = whereIs(f.plan, shown, i * GAP_M - 3, { x: 0, z: 0, yaw: 0 }), yaw = Math.hypot(a.x - p.x, a.z - p.z) > 0.5 ? Math.atan2(a.x - p.x, a.z - p.z) : p.yaw, t = Math.atan2(Math.sin(yaw - e.move.yaw), Math.cos(yaw - e.move.yaw));
      e.move.x = p.x; e.move.z = p.z; e.move.y = f.zone.collision.height(p.x, p.z); e.move.yaw += Math.max(-0.05, Math.min(0.05, t)); e.spd = v;
    });
    for (const id of cart.guards) { const s = f.soldiers.get(id); if (!s) continue; const p = whereIs(f.plan, shown, s.behind, spot); s.post.x = p.x + Math.cos(p.yaw) * s.aside; s.post.z = p.z - Math.sin(p.yaw) * s.aside; s.post.yaw = p.yaw; }
  }
}
/** What the rules want to know: who stands at which wagon, and which party is held up by a fight. */
export function fightsOnTheRoad(f: FrontWar): { wagons: Record<number, { foes: number; friends: number }>; held: Set<number> } {
  const wagons: Record<number, { foes: number; friends: number }> = {}, held = new Set<number>();
  for (const c of f.war.convoys) {
    const cart = f.carts.get(c.id); if (!cart) continue;
    const men = living(f, cart);
    if (!c.ours) { if (men.some((e) => e.threat.entries.size > 0)) held.add(c.id); continue; }
    if (!c.ambush?.out) continue;
    const p = whereIs(f.plan, c, 3, spot);
    let friends = 0;
    for (const id of cart.guards) { const e = f.zone.npcs.get(id); if (e && e.state !== 'dead') friends++; }
    for (const q of f.zone.players.values()) if (q.state !== 'dead' && Math.hypot(q.move.x - p.x, q.move.z - p.z) < 26) friends++;
    wagons[c.id] = { foes: men.filter((e) => Math.hypot(e.move.x - p.x, e.move.z - p.z) < 11).length, friends };
  }
  return { wagons, held };
}
/** Parties of theirs whose first men stand before the banner they have come for: on foot they may be quicker than the rules reckon. */
export function atTheBanner(f: FrontWar): number[] {
  return f.war.convoys.filter((c) => {
    const cart = c.ours || !c.hostile ? undefined : f.carts.get(c.id); if (!cart) return false;
    const b = nodeOf(f.plan, c.via.at(-1)!).banner;
    return living(f, cart).some((e) => Math.hypot(e.move.x - b.x, e.move.z - b.z) < 26);
  }).map((c) => c.id);
}
