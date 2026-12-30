import { cutOff, HORN, SOLDIER_BODIES, hornAnswers, linksOf, nodeOf, pointsFrom, route, wornIn, type NodeId, type WireSquad } from '@frontier/shared/frontline';
import { createNpc, type NpcEntity, type PlayerEntity } from '../../../sim/entities.ts';
import { addEntity, emitAt, removeEntity } from '../../../sim/zone.ts';
import { nameOfPerson } from '../../settlements/people.ts';
import { insideOf } from '../playing.ts';
import { act } from './run.ts';
import { freshSoldier, walk } from './soldiers.ts';
import { giveRole, nearestTo, selfOf, type FrontWar, type Soldier, type Squad } from './state.ts';

/**
 * The war horn (shared/src/frontline/horn.ts): some of the garrison of the nearest place of ours run to whoever has blown it, march
 * where he walks, fight whom he fights and go home when their time is over, when he sends them, or when he is no more. Nobody gives
 * them any other order.
 */
type Pt = { x: number; z: number };
/** Metres between two steps of a trail, and how many of them are kept. */
const STEP_M = 2.5, KEPT = 400;
/** Nearer than this they walk in line; further off they follow his steps. */
const LINE_M = 13;
/** Whoever is so far behind and seen by nobody has run the piece by the time somebody looks. */
const BEHIND_M = 75, UNSEEN_M = 60;
/** He is down: so long they stand over him before they go. */
const ALONE_MS = 25_000;
/** Where each walks: beside him and behind, never before his feet. */
const PLACES: readonly (readonly [aside: number, behind: number])[] = [[2.3, 1.2], [-2.3, 1.2], [1.3, 3.4], [-1.3, 3.4]];

const say = (p: PlayerEntity, text: string, kind: 'info' | 'error' = 'info'): void => { p.outbox.push({ t: 'notice', text, kind }); };
/** From a node to somebody, along the roads and then straight on. */
function roadTo(f: FrontWar, from: NodeId, to: Pt): Pt[] {
  const { plan } = f, home = nodeOf(plan, from), out: Pt[] = [{ x: home.yard.x, z: home.yard.z }];
  if (Math.hypot(home.x - to.x, home.z - to.z) > home.r) {
    // The point of a road that is nearest to him, and the node one comes to it from.
    let best: { way: number; i: number } | null = null, d = Infinity;
    plan.ways.forEach((w, way) => { w.points.forEach(([x, z], i) => { const q = Math.hypot(x - to.x, z - to.z); if (q < d) { d = q; best = { way, i }; } }); });
    if (best !== null) {
      const { way, i } = best as { way: number; i: number }, w = plan.ways[way]!, legs = (id: NodeId): NodeId[] | null => (id === from ? [] : route(plan, from, id, () => true)), a = legs(w.a), b = legs(w.b), viaA = a !== null && (b === null || a.length <= b.length), last = viaA ? w.a : w.b;
      let at = from; for (const id of (viaA ? a : b) ?? []) { const l = linksOf(plan, at).find((k) => k.to === id)!; out.push(...pointsFrom(plan, l.way, at).map(([x, z]) => ({ x, z }))); at = id; }
      const pts = pointsFrom(plan, way, last), n = viaA ? i : w.points.length - 1 - i; out.push(...pts.slice(0, n + 1).map(([x, z]) => ({ x, z })));
    }
  }
  return [...out, { x: to.x, z: to.z }];
}

/** He has blown it. With men at his side it sends them home. */
export function blowHorn(f: FrontWar, p: PlayerEntity): void {
  const { zone } = f, now = zone.now, had = f.squads.get(p.id);
  if (p.state === 'dead' || p.mods.stunned) return;
  if (had && !had.home) { had.home = true; had.until = now; say(p, 'Your soldiers are returning home.'); return; }
  const wait = (f.hornAt.get(selfOf(p)) ?? -Infinity) - now;
  if (wait > 0) return say(p, `The war horn is on cooldown: ${Math.ceil(wait / 1000)} sec.`, 'error');
  if (had) return say(p, 'Your soldiers are still on their way home.', 'error');
  if (cutOff(f.plan, f.war, p.move.x, p.move.z)) return say(p, 'The war horn can\'t be heard behind enemy lines.', 'error');
  const answer = hornAnswers(f.plan, (id) => { const n = f.war.nodes[id]; return { phase: n.phase, gar: Math.ceil(n.garrison - 1e-6), plots: n.plots, ring: nodeOf(f.plan, id).ring }; }, p.move.x, p.move.z);
  if (!answer) return say(p, 'There are no soldiers available nearby.', 'error');
  const home = nodeOf(f.plan, answer.node), trail = roadTo(f, answer.node, p.move), s: Squad = { from: answer.node, of: answer.men, men: new Set(), until: now + HORN.forMs, home: false, trail, gone: 0, aloneAt: null, told: '' };
  act(f, { t: 'muster', node: answer.node, n: answer.men });
  const site = f.sites.get(answer.node)!, posts = (site.layout?.posts ?? []).slice(0, Math.ceil(f.war.nodes[answer.node].garrison) + answer.men).reverse();
  for (let i = 0; i < answer.men; i++) {
    const q = posts[i] ?? { x: home.banner.x + (i % 2 ? 2 : -2), z: home.banner.z + 2 + i, yaw: home.banner.yaw }, e = createNpc(zone.nextId(), 'guard', nameOfPerson(home.seed, `horn${f.war.ids}.${now}.${i}`), null, q.x, q.z, q.yaw, zone.collision, { body: SOLDIER_BODIES[i % SOLDIER_BODIES.length]! }), [aside, behind] = PLACES[i % PLACES.length]!;
    e.worn = wornIn('crude'); e.awakeUntil = Infinity;
    addEntity(zone, giveRole(e, { job: 'soldier', node: answer.node, key: `horn.${i}` }));
    f.soldiers.set(e.id, freshSoldier({ post: { x: q.x, z: q.z, yaw: q.yaw }, node: null, convoy: null, squad: p.id, aside, behind }));
    s.men.add(e.id);
  }
  f.squads.set(p.id, s); f.hornAt.set(selfOf(p), now + HORN.againMs);
  emitAt(zone, { e: 'horn', id: p.id }, p.move.x, p.move.z);
  say(p, `${answer.men} soldiers from ${home.name} are coming to help you.`);
}

/** Every tick, before the soldiers move: where their man is, and whether it is time. */
export function tendSquads(f: FrontWar): void {
  const { zone } = f, now = zone.now;
  for (const [id, s] of f.squads) {
    const p = zone.players.get(id);
    for (const m of s.men) if (!zone.npcs.has(m)) { s.men.delete(m); f.soldiers.delete(m); }
    if (s.men.size === 0) { f.squads.delete(id); if (p) { say(p, s.home ? 'Your soldiers have returned home.' : 'All of your soldiers have fallen.', s.home ? 'info' : 'error'); tellSquad(f, p, null); } continue; }
    if (!s.home) {
      const inside = p ? null : insideOf(zone, id);
      // Through a door they do not follow. They stand before it until he comes out or their time is up.
      if (inside) { s.aloneAt = null; if (now >= s.until) { say(inside.p, 'Your soldiers have to return home.'); turnBack(f, s); } }
      else if (!p || p.state === 'dead') { s.aloneAt ??= now; if (!p || now - s.aloneAt > ALONE_MS) turnBack(f, s); }
      else {
        s.aloneAt = null;
        const last = s.trail.at(-1)!; if (Math.hypot(last.x - p.move.x, last.z - p.move.z) > STEP_M) { s.trail.push({ x: p.move.x, z: p.move.z }); if (s.trail.length > KEPT) { s.trail.shift(); s.gone++; } }
        if (now >= s.until) { say(p, 'Your soldiers have to return home.'); turnBack(f, s); }
      }
    } else if (s.aloneAt === null) turnBack(f, s);
    if (p) tellSquad(f, p, s);
  }
}
/** By the road, from wherever the first of them stands. */
function turnBack(f: FrontWar, s: Squad): void {
  const first = f.zone.npcs.get([...s.men][0]!);
  s.home = true; s.aloneAt = f.zone.now; s.gone = 0;
  s.trail = first ? roadTo(f, s.from, first.move).reverse() : [];
  for (const m of s.men) { const q = f.soldiers.get(m); if (q) q.leg = 0; }
}
const shown = (f: FrontWar, s: Squad): WireSquad => { let up = 0, down = 0; for (const m of s.men) if (f.zone.npcs.get(m)?.state === 'dead') down++; else up++; return { from: s.from, up, down, of: s.of, left: Math.max(0, Math.round(s.until - f.zone.now)), ...(s.home ? { home: true as const } : {}) }; };
export function tellSquad(f: FrontWar, p: PlayerEntity, s: Squad | null): void {
  const squad = s && shown(f, s), key = squad ? `${squad.up}/${squad.down}/${squad.home ?? ''}` : '';
  if (s) { if (s.told === key) return; s.told = key; }
  p.outbox.push({ t: 'squad', squad, again: Math.max(0, Math.round((f.hornAt.get(selfOf(p)) ?? 0) - f.zone.now)) });
}

/** One of them, with nobody to fight: at his man's side, or after him. */
export function marchAlong(f: FrontWar, e: NpcEntity, s: Soldier): void {
  const { zone } = f, q = f.squads.get(s.squad!), m = e.move;
  if (!q) { s.squad = null; return; }
  const p = q.home ? undefined : zone.players.get(s.squad!), end = q.gone + q.trail.length;
  s.leg = Math.max(q.gone, Math.min(end, s.leg));
  if (q.home) {
    // Home, or far enough on the way that nobody can tell.
    const to = q.trail[s.leg - q.gone], d = nodeOf(f.plan, q.from);
    if (!to || Math.hypot(d.x - m.x, d.z - m.z) < 14 || nearestTo(zone, m.x, m.z) > UNSEEN_M) { q.men.delete(e.id); f.soldiers.delete(e.id); removeEntity(zone, e.id); act(f, { t: 'home', node: q.from, n: 1 }); return; }
    if (walk(zone, e, s, to.x, to.z, HORN.pace * 0.8, 1.2) <= 1.4) s.leg++;
    return;
  }
  if (!p) { e.spd = 0; return; }
  const gap = Math.hypot(p.move.x - m.x, p.move.z - m.z);
  if (gap < LINE_M && Math.abs(p.move.y - m.y) < 4) {
    s.leg = end;
    const { yaw } = p.move, x = p.move.x + Math.cos(yaw) * s.aside - Math.sin(yaw) * s.behind, z = p.move.z - Math.sin(yaw) * s.aside - Math.cos(yaw) * s.behind, d = Math.hypot(x - m.x, z - m.z);
    // Whoever only turns on the spot does not make them run round him.
    if (d < (p.spd > 0.5 ? 0.4 : 2.4)) { e.spd = 0; return; }
    walk(zone, e, s, x, z, Math.max(1.8, Math.min(HORN.hurry, d > 3 ? HORN.pace : p.spd + 0.6)), 0.3);
    return;
  }
  if (gap > BEHIND_M && nearestTo(zone, m.x, m.z) > UNSEEN_M) {
    // A run nobody sees: some twenty metres short of where he could be seen.
    const from = Math.max(0, s.leg - q.gone); let i = from, left = (HORN.hurry * 50) / 1000;
    while (i < q.trail.length && left > 0) { const t = q.trail[i]!, l = Math.hypot(t.x - m.x, t.z - m.z); if (l > left) { m.x += ((t.x - m.x) / l) * left; m.z += ((t.z - m.z) / l) * left; left = 0; } else { m.x = t.x; m.z = t.z; left -= l; i++; } }
    s.leg = q.gone + i; m.y = zone.collision.height(m.x, m.z); e.spd = HORN.hurry;
    return;
  }
  const to = q.trail[s.leg - q.gone];
  if (!to) { walk(zone, e, s, p.move.x, p.move.z, HORN.pace, 2); return; }
  if (walk(zone, e, s, to.x, to.z, gap > 22 ? HORN.hurry : HORN.pace, 0.8) <= 1.2) s.leg++;
}
/** Everybody back where he belongs, before the server goes. */
export function squadsHome(f: FrontWar): void { for (const [id, s] of f.squads) { act(f, { t: 'home', node: s.from, n: [...s.men].filter((m) => f.zone.npcs.get(m)?.state !== 'dead').length }); for (const m of s.men) { f.soldiers.delete(m); removeEntity(f.zone, m); } f.squads.delete(id); } }
