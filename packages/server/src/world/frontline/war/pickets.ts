import { CELL_M, ENEMIES, type EnemyId } from '@frontier/shared';
import { PLACE_SIZE, SOLDIER_BODIES, foeFor, inLine, landOf, levelOf, muster, nodeOf, picketOf, sizesOf, tierAt, whyNotMan, wornBy, wornIn, type PicketDef } from '@frontier/shared/frontline';
import { requestState } from '../../../sim/ai/types.ts';
import { createEnemy, createNpc, type EnemyEntity } from '../../../sim/entities.ts';
import { stir, type CellFigure, type CellSpawn, type LifeSource } from '../../../sim/regions.ts';
import { addEntity, removeEntity } from '../../../sim/zone.ts';
import { nameOfPerson } from '../../settlements/people.ts';
import type { FrontSpawn } from './people.ts';
import { leaveHim } from './road.ts';
import { freshSoldier } from './soldiers.ts';
import { inSquad, placeIn, squadSpots, type SquadSpot } from './squads.ts';
import { giveRole, luckOf, nearestTo, type FrontWar } from './state.ts';

/** The pickets while somebody can see them (the rules are in shared/src/frontline/war/pickets.ts): theirs in squads for one to three of us, ours round a fire, or nobody and ash. */
const SEEN_M = 170, UNSEEN_M = 215, ABOUT_M = 55, FROM_M = 70, AT_M = 11, Z = PLACE_SIZE.picket;
interface Post { alive: boolean[]; spots: readonly SquadSpot[] | null; life: string }
const posts = new WeakMap<FrontWar, Map<string, Post>>();
const postOf = (f: FrontWar, id: string): Post => { let m = posts.get(f); if (!m) posts.set(f, m = new Map()); let p = m.get(id); if (!p) m.set(id, p = { alive: [], spots: null, life: '' }); return p; };
const sizes = sizesOf(Z.stands, Z.squad);

/** So many people at each. */
export function aboutPickets(f: FrontWar): Record<string, number> { const out: Record<string, number> = {}; for (const p of f.zone.players.values()) for (const q of f.plan.pickets) if (Math.hypot(q.x - p.move.x, q.z - p.move.z) < q.r + ABOUT_M) out[q.id] = (out[q.id] ?? 0) + 1; return out; }
export function picketManFell(f: FrontWar, s: FrontSpawn): void { postOf(f, s.picket!).alive[s.man] = false; }
const foesAt = (f: FrontWar, id: string): EnemyEntity[] => { const out: EnemyEntity[] = []; for (const [k, r] of f.foes) if (r.t === 'picket' && r.picket === id) { const e = f.zone.enemies.get(k); if (e && e.state !== 'dead') out.push(e); } return out; };

/** Once a second. */
export function tendPickets(f: FrontWar): void {
  const { zone, plan } = f;
  for (const d of plan.pickets) {
    const w = f.war.pickets[d.id]!, p = postOf(f, d.id), far = nearestTo(zone, d.x, d.z), men = Math.ceil(w.men);
    while (p.alive.length < Z.stands) p.alive.push(true);
    if (w.by === 'them') { let up = p.alive.filter(Boolean).length; for (let i = p.alive.length - 1; i >= 0 && up > men; i--) if (p.alive[i]) { p.alive[i] = false; up--; } for (let i = 0; i < p.alive.length && up < men; i++) if (!p.alive[i]) { p.alive[i] = true; up++; } }
    const life = `${inLine(plan, f.war, d.id) ? 'line' : w.by}|${w.by === 'them' ? p.alive.map(Number).join('') : Math.ceil(w.guard)}|${w.fight ? 1 : 0}`;
    if (life !== p.life) { p.life = life; if (far < 260) stir(zone, d.x, d.z, d.r + 40); }
    fight(f, d, far);
  }
}
/** They have come for one of ours, and somebody sees it. */
function fight(f: FrontWar, d: PicketDef, far: number): void {
  const w = f.war.pickets[d.id]!, men = foesAt(f, d.id), { zone, plan } = f;
  if (!w.fight || w.by !== 'ours') { for (const e of men) { f.foes.delete(e.id); leaveHim(f, e); } return; }
  if (far > (men.length ? UNSEEN_M : SEEN_M)) { for (const e of men) if (e.threat.entries.size === 0) { f.foes.delete(e.id); removeEntity(zone, e.id); } return; }
  // Those who have marched here on the road are the first of them.
  for (const [k, r] of f.foes) if (r.t === 'march' && men.length < Math.ceil(w.fight.left) && !f.war.convoys.some((o) => o.id === r.convoy)) { const e = zone.enemies.get(k); if (e && e.state !== 'dead' && Math.hypot(e.move.x - d.x, e.move.z - d.z) < 120) { f.foes.set(k, { t: 'picket', picket: d.id }); f.stragglers.delete(k); march(e, d); men.push(e); } }
  const from = nodeOf(plan, w.fight.from), tier = tierAt(plan, f.war, from.id), level = levelOf(plan, from.id, tier, 'scout'), a = Math.atan2(from.x - d.x, from.z - d.z), want = Math.ceil(w.fight.left - 1e-6);
  for (let i = men.length; i < want; i++) {
    const side = ((i % 3) - 1) * 2.2, back = FROM_M + Math.floor(i / 3) * 2.4, x = d.x + Math.sin(a) * back + Math.cos(a) * side, z = d.z + Math.cos(a) * back - Math.sin(a) * side, id = foeFor(muster(tier, want, false)[i % want]!, level, luckOf(`${d.id}:${i}`), { land: landOf(from.id), man: i });
    const e = createEnemy(zone.nextId(), ENEMIES[id as EnemyId], level, x, z, a + Math.PI, 0, null, zone.collision); e.worn = wornBy(plan, landOf(from.id), id, tier); e.awakeUntil = Infinity; addEntity(zone, e); march(e, d); f.foes.set(e.id, { t: 'picket', picket: d.id });
  }
}
function march(e: EnemyEntity, d: PicketDef): void { e.march = { path: [{ x: e.move.x, z: e.move.z }, { x: d.x, z: d.z }], next: 1, aside: ((e.id % 3) - 1) * 1.6, arrived: false, siege: `picket:${d.id}`, patrol: false, run: 4.4, gate: 0, yard: { x: d.x, z: d.z, from: 2, to: 8 }, prowlAt: 0 }; e.awakeUntil = Infinity; if (e.threat.entries.size === 0) requestState(e, 'march'); }
/** For the rules: who stands at which of ours that is fought over. */
export function picketFights(f: FrontWar): Record<string, { foes: number; friends: number }> {
  const out: Record<string, { foes: number; friends: number }> = {};
  for (const d of f.plan.pickets) {
    if (!f.war.pickets[d.id]!.fight) continue; const men = foesAt(f, d.id); if (!men.length) continue; let friends = 0;
    for (const p of f.zone.players.values()) if (p.state !== 'dead' && Math.hypot(p.move.x - d.x, p.move.z - d.z) < 32) friends++;
    for (const [k, s] of f.soldiers) if (s.picket === d.id) { const e = f.zone.npcs.get(k); if (e && e.state !== 'dead') friends++; }
    out[d.id] = { foes: men.filter((e) => Math.hypot(e.move.x - d.x, e.move.z - d.z) < AT_M).length, friends };
  }
  return out;
}

/** Who lives in the cells round them. */
export const picketLife = (f: FrontWar): LifeSource => ({
  id: 'front-pickets',
  cell(cx, cz) {
    const x = (cx + 0.5) * CELL_M, z = (cz + 0.5) * CELL_M, spawns: CellSpawn[] = [], figures: CellFigure[] = [], here = (q: { x: number; z: number }): boolean => Math.floor(q.x / CELL_M) === cx && Math.floor(q.z / CELL_M) === cz;
    for (const d of f.plan.pickets) {
      if (Math.hypot(d.x - x, d.z - z) > CELL_M * 1.6 + d.r) continue;
      const w = f.war.pickets[d.id]!, p = postOf(f, d.id), { plan } = f, tier = tierAt(plan, f.war, d.near), level = levelOf(plan, d.near, tier, 'scout');
      if (inLine(plan, f.war, d.id)) continue;
      if (w.by === 'them') {
        const near = nodeOf(plan, d.near); p.spots ??= squadSpots(f.zone, { x: d.x, z: d.z, r: d.r + 14 }, sizes.length, { x: d.x * 2 - near.x, z: d.z * 2 - near.z }, [], 3, 9);
        p.alive.forEach((up, k) => {
          if (!up) return; const { squad, at } = inSquad(sizes, k), q = p.spots![squad % Math.max(1, p.spots!.length)]; if (!q) return; const s = placeIn(q, at, sizes[squad]!); if (!here(s)) return;
          const enemy = foeFor(muster(tier, sizes[squad]!, false)[at % sizes[squad]!]!, level, luckOf(`${d.id}.${k}`), { land: landOf(d.near), man: k, good: near.good }) as EnemyId, spawn: FrontSpawn = { key: `${d.id}.${k}`, front: d.near, camp_: 'captain', man: k, picket: d.id, enemy, worn: wornBy(plan, landOf(d.near), enemy, tier, 0), x: s.x, z: s.z, level, roam: 2.5, respawnMs: 24 * 3_600_000 };
          spawns.push({ ...spawn, ...({ camp: 9000 + squad }) });
        });
      } else if (w.by === 'ours') for (let i = 0; i < Math.ceil(w.guard); i++) {
        const a = d.yaw + (i - 1.5) * 1.1, s = { x: d.x + Math.sin(a) * 4.2, z: d.z + Math.cos(a) * 4.2 }; if (!here(s)) continue;
        figures.push({ key: `${d.id}/guard.${i}`, make: (zone) => { const e = createNpc(zone.nextId(), 'guard', nameOfPerson(d.id, `guard.${i}`), null, s.x, s.z, a, zone.collision, { body: SOLDIER_BODIES[i % SOLDIER_BODIES.length]! }); e.worn = wornIn('crude'); f.soldiers.set(e.id, freshSoldier({ post: { x: s.x, z: s.z, yaw: a }, node: null, convoy: null, picket: d.id })); return giveRole(e, { job: 'soldier', node: d.near, key: `picket.${i}` }); } });
      } else if (here(d)) figures.push({ key: `${d.id}/ground`, make: (zone) => { const e = createNpc(zone.nextId(), 'thing', 'Burnt Checkpoint', null, d.x, d.z, d.yaw, zone.collision, { body: 'find' }); e.kind = 'object'; e.wire.k = 'object'; return giveRole(e, { job: 'picket', node: d.near, key: d.id }); } });
    }
    return spawns.length + figures.length ? { spawns, figures } : null;
  },
  owns: (x, z) => f.plan.pickets.some((d) => Math.hypot(d.x - x, d.z - z) < d.r + 14),
});
export const picketWhy = (f: FrontWar, id: string): string | null => (picketOf(f.plan, id) ? whyNotMan(f.plan, f.war, id) : 'There is nothing here.');
