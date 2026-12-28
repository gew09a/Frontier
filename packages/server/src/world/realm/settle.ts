import { BOOKS, ENEMIES, PEOPLE, PLACES, THINGS, placeAt, planOf, realmCell, regionAt, settleRealm, taleXp, type PlaceId, type RealmSpawn } from '@frontier/shared';
import { grantXp } from '../../sim/combat/progression.ts';
import { createNpc, type EnemyEntity, type PlayerEntity } from '../../sim/entities.ts';
import { openAir } from '../../sim/openAir.ts';
import { addLife, type CellFigure, type CellSpawn, type LifeSource } from '../../sim/regions.ts';
import type { SafeCircle } from '../../sim/safe.ts';
import { emitAt, type SpawnSlot, type Zone } from '../../sim/zone.ts';
import { watch } from '../townsfolk.ts';
import { creditPlaces } from '../vale/tales.ts';
import { runCalls } from '../vale/calls.ts';
import { folkIn, runHubs } from './day.ts';
import { runLeavers } from './leavers.ts';
import { runScenes } from './scenes.ts';
import { runWayside } from '../wayside/index.ts';
import { runPieces } from '../vale/pieces.ts';
import { layPieces } from './pieces/index.ts';

/** Fills the regions of the continent with the people, things and enemies their books speak of, cell by cell, and keeps them going. */

const written = new Set<string>(BOOKS.map((b) => b.id));

/** A figure nobody else would name like that, and that is the same one tomorrow. */
const figure = (key: string, make: CellFigure['make']): CellFigure => ({ key, make });
const REALM: LifeSource = {
  id: 'realm',
  cell(cx, cz, zone) {
    const c = realmCell(cx, cz);
    // Whoever only lives there: they have a day of their own (day.ts).
    const folk = folkIn(cx, cz, zone);
    if (c.spawns.length + c.people.length + c.things.length + folk.length + c.guards.length + c.chests.length === 0) return null;
    const away = zone.realm?.away, spawns = c.spawns.map((s, i): CellSpawn => spawnOf(s, i)), w = zone.collision;
    const figures: CellFigure[] = [
      ...c.people.filter((id) => !away?.has(id)).map((id) => figure(id, (z) => { const d = PEOPLE[id]; return createNpc(z.nextId(), 'person', d.name, null, d.x, d.z, d.yaw, w, { person: d, ...(d.stable ? { way: stableWay(d.area) } : {}) }); })),
      ...folk,
      ...c.guards.map((g, i) => figure(`guard ${i}`, (z) => createNpc(z.nextId(), 'guard', 'Town Guard', null, g.x, g.z, g.yaw, w))),
      ...c.chests.map((g, i) => figure(`chest ${i}`, (z) => createNpc(z.nextId(), 'storehouse_chest', 'Storehouse', null, g.x, g.z, g.yaw, w))),
      ...c.things.map((t, i) => figure(`${t.id} ${i}`, (z) => createNpc(z.nextId(), 'thing', THINGS[t.id].name, null, t.x, t.z, t.yaw, w, { thing: THINGS[t.id] }))),
    ];
    return { spawns, figures };
  },
  owns: (x, z) => { const r = regionAt(x, z); return r !== null && written.has(r); },
};
function spawnOf(s: RealmSpawn, i: number): CellSpawn {
  return { key: `${s.camp} ${s.enemy} ${i}`, enemy: s.enemy, x: s.x, z: s.z, roam: s.roam, level: s.level, ...(s.mild ? { mild: true } : {}), ...(s.respawnMs ? { respawnMs: s.respawnMs } : {}), ...(s.route ? { route: s.route } : {}), ...(s.haunts ? { haunts: s.haunts } : {}) };
}
/** Coaches go wherever the stones go. The hub's own place is the one it does not offer. */
function stableWay(area: PlaceId): string {
  const region = PLACES[area].region, name = area.slice(area.indexOf(':') + 1), hub = region ? planOf(region)?.book.draft.hubs[name] : undefined, stones = region ? planOf(region)!.stones : {};
  return hub && Object.hasOwn(stones, hub.at.by) ? hub.at.by : area;
}

/** After the continent has been set up: everybody moves in, and enemies are told where they are not wanted. */
export function moveIn(zone: Zone): void {
  if (!zone.life) return;
  zone.realm = { away: new Set(), scenes: [] };
  // One list, replaced as a whole: see sim/safe.ts.
  zone.safe = [...zone.safe, ...BOOKS.flatMap((b) => planOf(b.id)!.safe.map((s): SafeCircle => ({ node: null, x: s.x, z: s.z, r: s.r, town: s.town })))];
  addLife(zone, REALM);
  layPieces();
}
/** Before that: the waystones have to know where the hubs want them. */
export const surveyRealm = settleRealm;

/** The next one of a rare kind turns up somewhere else; a patrol sets out along its way. Called for everybody who appears. */
export function onArrival(zone: Zone, e: EnemyEntity, slot: SpawnSlot): void {
  const { haunts, route } = slot.spawn;
  if (haunts && haunts.length > 1) {
    const at = haunts[Math.floor(zone.rng() * haunts.length)]!, p = openAir(zone, at.x, at.z, ENEMIES[e.def.id].radius);
    e.home.x = e.move.x = p.x; e.home.z = e.move.z = p.z; e.move.y = zone.collision.height(p.x, p.z);
    zone.grid.update(e);
  }
  if (route && route.length > 1) {
    const first = route.reduce((b, q, i) => (Math.hypot(q.x - e.move.x, q.z - e.move.z) < Math.hypot(route[b]!.x - e.move.x, route[b]!.z - e.move.z) ? i : b), 0);
    // Side by side, not in each other's steps.
    e.march = { path: route.map((q) => ({ x: q.x, z: q.z })), next: Math.min(route.length - 1, first + 1), aside: (e.id % 3 - 1) * 1.3, arrived: false, siege: null, patrol: true, gate: 0, prowlAt: 0, yard: null };
  }
}

/** Zone system: gates are watched, used things come back, places are found. */
export function runRealm(zone: Zone): void {
  // Briarvale looks after its own: world/vale/folk.ts.
  if (!zone.realm || zone.vale || zone.players.size === 0) return;
  if (zone.tick % 2 === 0) for (const e of zone.npcs.values()) {
    if (e.role === 'guard') { if (zone.now >= e.nextSwingAt) watch(zone, e); } else if (e.thing && e.state === 'dead' && zone.now >= e.backAt) e.state = 'idle';
  }
  if (zone.tick % 10 === 0) for (const p of zone.players.values()) if (p.state !== 'dead') { discover(zone, p); creditPlaces(p); }
  runScenes(zone);
  runLeavers(zone);
  runPieces(zone);
  runCalls(zone);
  runHubs(zone);
  runWayside(zone);
}

/** What a first visit is worth: more where it takes courage. */
const discoveryXp = (id: PlaceId): number => { const { levels } = PLACES[id], region = PLACES[id].region; return levels ? taleXp(levels[0], 0.22) : taleXp(region ? planOf(region)!.book.def.levels[0] : 1, 0.12); };
function discover(zone: Zone, p: PlayerEntity): void {
  const here = placeAt(zone.def.id, p.move.x, p.move.z);
  if (here === null || p.seen.includes(here)) return;
  p.seen = [...p.seen, here];
  p.outbox.push({ t: 'places', seen: [...p.seen] });
  emitAt(zone, { e: 'discovered', area: here }, p.move.x, p.move.z, p.id);
  grantXp(zone, p, discoveryXp(here), 'discovery');
}
