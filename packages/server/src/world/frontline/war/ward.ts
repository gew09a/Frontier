import { ENEMIES, THINGS, type EnemyId, type ThingId } from '@frontier/shared';
import { WARD, foeFor, isOurs, landOf, levelOf, linksOf, mainGate, muster, nodeOf, pointsFrom, ringAt, streetsOf, tierAt, wardStands, wornBy, type NodeId } from '@frontier/shared/frontline';
import { requestState } from '../../../sim/ai/types.ts';
import { tauntEnemy } from '../../../sim/combat/threat.ts';
import { createEnemy, createNpc } from '../../../sim/entities.ts';
import { addEntity, removeEntity } from '../../../sim/zone.ts';
import { castersOf, closeChorus, openChorus } from '../gear/chorus.ts';
import { leaveHim } from './road.ts';
import { act } from './run.ts';
import { lendHand, luckOf, nearestTo, type FrontWar, type Gate, type Site } from './state.ts';

/** The ward in a gate of theirs (shared/src/frontline/ward.ts) while somebody is near: what hangs there, the circle before it, and who comes out at whoever speaks. */
const SEEN_M = 230, HELPS_M = 11, GRIPS_MS = 9000, IDLE_MS = 12_000;
/** Of those who march along, so many speak; the others keep the rest off their backs. */
const VOICES = 2;

/** Once a second for every place that is laid out. */
export function tendWard(f: FrontWar, s: Site): void {
  const { zone } = f, d = nodeOf(f.plan, s.id), had = f.gates.get(s.id);
  let near = false; for (const p of zone.players.values()) if (Math.hypot(p.move.x - d.x, p.move.z - d.z) < d.r + SEEN_M) { near = true; break; }
  if (!near || !s.layout || !wardStands(f.plan, f.war, s.id)) { if (had) takeDown(f, s.id, had); return; }
  const g = had ?? hang(f, s);
  if (g) sally(f, s.id, g);
}
function takeDown(f: FrontWar, id: NodeId, g: Gate): void {
  for (const [k, r] of f.foes) if (r.t === 'gate' && r.node === id) { f.foes.delete(k); const e = f.zone.enemies.get(k); if (e && e.state !== 'dead') leaveHim(f, e); }
  f.gates.delete(id); closeChorus(f.zone, g.circle); removeEntity(f.zone, g.ward); }

/** In the gate through which one comes from the nearest place of ours. */
function hang(f: FrontWar, s: Site): Gate | null {
  const { zone, plan } = f, d = nodeOf(plan, s.id), gates = s.layout!.things.filter((t) => t.kind === 'gate' && t.of === 'them');
  if (!gates.length) return null;
  const r = ringAt(d), main = r.gates[mainGate(d, r.gates)], town = main && streetsOf(d) ? [...gates].sort((a, b) => Math.hypot(a.x - main.x, a.z - main.z) - Math.hypot(b.x - main.x, b.z - main.z))[0] : undefined, from = [...linksOf(plan, s.id)].sort((a, b) => Number(isOurs(f.war.nodes[b.to])) - Number(isOurs(f.war.nodes[a.to])) || a.length - b.length)[0]!, road = pointsFrom(plan, from.way, s.id);
  const far = (g: { x: number; z: number }): number => Math.min(...road.map(([x, z]) => Math.hypot(x - g.x, z - g.z))), g = town ?? [...gates].sort((a, b) => far(a) - far(b))[0]!;
  const l = Math.hypot(g.x - d.x, g.z - d.z) || 1, ox = (g.x - d.x) / l, oz = (g.z - d.z) / l;
  // Before the gate, on the road that leads to it.
  const at = road.map(([x, z]) => ({ x, z })).filter((q) => Math.hypot(q.x - d.x, q.z - d.z) > l).sort((a, b) => Math.abs(Math.hypot(a.x - g.x, a.z - g.z) - WARD.outM) - Math.abs(Math.hypot(b.x - g.x, b.z - g.z) - WARD.outM))[0] ?? { x: g.x + ox * WARD.outM, z: g.z + oz * WARD.outM };
  const e = createNpc(zone.nextId(), 'thing', 'Gate Ward', null, g.x, g.z, Math.atan2(ox, oz), zone.collision, { thing: THINGS['hung_ward' as string as ThingId] });
  addEntity(zone, e);
  const gate: Gate = { ward: e.id, circle: 0, x: at.x, z: at.z, inside: { x: g.x - ox * 11, z: g.z - oz * 11 }, spokenAt: null, nextAt: 0, sallies: 0 };
  gate.circle = openChorus(zone, {
    x: at.x, z: at.z, yaw: Math.atan2(g.x - at.x, g.z - at.z), aim: e.id,
    helpers: () => voicesFor(f, gate),
    broken: (voices) => { lendHand(f, s.id, voices); takeDown(f, s.id, gate); act(f, { t: 'ward', node: s.id }); },
  });
  f.gates.set(s.id, gate);
  return gate;
}
/** Soldiers who march with one of the speakers, or are near for another reason: two of them know the words. */
function voicesFor(f: FrontWar, g: Gate): number[] {
  const out: number[] = [];
  for (const [id, s] of f.soldiers) { s.speaks = false; if (out.length >= VOICES || s.squad === null) continue; const e = f.zone.npcs.get(id); if (!e || e.state === 'dead' || Math.hypot(e.move.x - g.x, e.move.z - g.z) > HELPS_M) continue; s.speaks = true; out.push(id); }
  return out;
}
/** They come out at whoever speaks. What comes is missing inside. */
function sally(f: FrontWar, id: NodeId, g: Gate): void {
  const { zone, plan } = f, casters = castersOf(zone, g.circle);
  if (casters.length === 0) { g.spokenAt = null; for (const s of f.soldiers.values()) s.speaks = false; } else if (g.spokenAt === null) { g.spokenAt = zone.now; g.nextAt = Math.max(g.nextAt, zone.now + WARD.firstMs); }
  for (const [k, r] of f.foes) if (r.t === 'gate' && r.node === id) {
    const e = zone.enemies.get(k); if (!e) { f.foes.delete(k); continue; } if (e.state === 'dead') continue;
    // Nobody left to go for: in again, and he counts once more.
    if (e.threat.entries.size > 0 || casters.length > 0) { r.idle = undefined; if (r.back) { r.back = undefined; e.march = null; } } else if ((r.idle ??= zone.now) + IDLE_MS < zone.now) {
      if (!r.back) { r.back = true; e.march = { path: [{ x: e.move.x, z: e.move.z }, { x: g.x, z: g.z }, g.inside], next: 1, aside: 0, arrived: false, siege: `gate:${id}`, patrol: false, run: 3, gate: 0, yard: null, prowlAt: 0 }; requestState(e, 'march'); }
      if (Math.hypot(e.move.x - g.inside.x, e.move.z - g.inside.z) < 3 || nearestTo(zone, e.move.x, e.move.z) > 90) { f.foes.delete(k); removeEntity(zone, k); act(f, { t: 'sally', node: id, men: -1 }); }
    }
    if (casters.length === 0) continue;
    // Never mind the man with the shield: the one who speaks.
    const near = casters.map((c) => zone.entities.get(c)!).filter(Boolean).sort((a, b) => Math.hypot(a.move.x - e.move.x, a.move.z - e.move.z) - Math.hypot(b.move.x - e.move.x, b.move.z - e.move.z));
    const p = near.find((c) => c.kind === 'player');
    if (p && Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z) < 20 && !r.gripped) { r.gripped = true; tauntEnemy(zone, e, p.id, GRIPS_MS); }
  }
  if (g.spokenAt === null || zone.now < g.nextAt) return;
  let people = 0; for (const p of zone.players.values()) if (p.state !== 'dead' && Math.hypot(p.move.x - g.x, p.move.z - g.z) < 45) people++;
  const men = Math.min(WARD.most, Math.round(WARD.men + Math.max(0, people - 1) * WARD.perPerson), Math.floor(f.war.budget[id] ?? 0));
  g.nextAt = zone.now + WARD.everyMs;
  // Those who are out already are enough, as long as most of them stand: whoever is sent back twice does not meet everybody at once the third time.
  let out = 0; for (const [k, r] of f.foes) if (r.t === 'gate' && r.node === id && zone.enemies.get(k)?.state !== 'dead') out++;
  if (men < 1 || out >= Math.max(3, Math.round(men * 1.6))) return;
  act(f, { t: 'sally', node: id, men });
  const tier = tierAt(plan, f.war, id), level = levelOf(plan, id, tier), kinds = muster(tier, men, false), yaw = Math.atan2(g.x - g.inside.x, g.z - g.inside.z);
  for (let i = 0; i < men; i++) {
    const aside = ((i % 3) - 1) * 1.7, back = Math.floor(i / 3) * 1.8, x = g.inside.x + Math.cos(yaw) * aside - Math.sin(yaw) * back, z = g.inside.z - Math.sin(yaw) * aside - Math.cos(yaw) * back;
    const e = createEnemy(zone.nextId(), ENEMIES[foeFor(kinds[i]!, level, luckOf(`${id}:sally${g.sallies}:${i}`), { land: landOf(id), man: i, good: nodeOf(plan, id).good }) as EnemyId], level, x, z, yaw, 0, null, zone.collision);
    e.march = { path: [{ x, z }, { x: g.x + (x - g.x) * 0.15, z: g.z + (z - g.z) * 0.15 }], next: 1, aside: 0, arrived: false, siege: `gate:${id}`, patrol: false, run: 5, gate: 0, yard: { x: g.x, z: g.z, from: 1.5, to: 6 }, prowlAt: 0 };
    e.worn = wornBy(plan, landOf(id), e.def.id, tier); e.awakeUntil = Infinity; requestState(e, 'march'); addEntity(zone, e);
    f.foes.set(e.id, { t: 'gate', node: id });
  }
  g.sallies++;
}
