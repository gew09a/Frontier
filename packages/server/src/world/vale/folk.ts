import {
  AREAS, NORTHWATCH_SAFE, THINGS, TOWN, VALE_PEOPLE, VALE_PERSON_IDS, VALE_GUARDS, VALE_RESPAWNS, VALE_VILLAGERS, areaAt, hashString, lakeAt, mulberry32, valeThings, type AreaId,
} from '@frontier/shared';
import { grantXp } from '../../sim/combat/progression.ts';
import { createNpc, type NpcEntity, type PlayerEntity } from '../../sim/entities.ts';
import type { SafeCircle } from '../../sim/safe.ts';
import { addEntity, emitAt, type Zone } from '../../sim/zone.ts';
import { runLeavers } from '../realm/leavers.ts';
import { runForty } from './forty.ts';
import { runScenes } from '../realm/scenes.ts';
import { watch } from '../townsfolk.ts';
import { runCalls } from './calls.ts';
import { runWayside } from '../wayside/index.ts';
import { runDay, settleDay, type ValeDay } from './day.ts';
import { lookInside } from './nooks.ts';
import { runPieces } from './pieces.ts';
import { runPip } from './pip.ts';
import { runNight, wallClock } from './night.ts';
import { leaveTraces } from './rare.ts';
import { creditPlaces, endSay } from './tales.ts';

/** Fills Briarvale with people and things, and keeps it going. */
export interface ValeLife { guards: readonly NpcEntity[]; things: readonly NpcEntity[]; /** Where one gets wet feet. */ wet(x: number, z: number): boolean; /** No water within a stone's throw. */ dry(x: number, z: number): boolean; day: ValeDay }

/** Around places where the dead wake up outside of town: enemies stop at the edge. */
const CAMP_SAFE = 9;

export function settleVale(zone: Zone): void {
  const add = (e: NpcEntity): NpcEntity => { addEntity(zone, e); return e; };
  const { collision } = zone, rng = mulberry32(hashString('vale folk'));
  zone.sleeps = true;
  zone.safe = [
    { node: null, x: TOWN.x, z: TOWN.z, r: TOWN.safe, town: true }, { node: null, x: AREAS.northwatch.x, z: AREAS.northwatch.z, r: NORTHWATCH_SAFE, town: true },
    ...VALE_RESPAWNS.filter((r) => Math.hypot(r.x - TOWN.x, r.z - TOWN.z) > TOWN.safe && Math.hypot(r.x - AREAS.northwatch.x, r.z - AREAS.northwatch.z) > NORTHWATCH_SAFE).map((r): SafeCircle => ({ node: null, x: r.x, z: r.z, r: CAMP_SAFE, town: false })),
  ];
  for (const id of VALE_PERSON_IDS) { const d = VALE_PEOPLE[id]; add(createNpc(zone.nextId(), 'person', d.name, null, d.x, d.z, d.yaw, collision, { person: d })); }
  for (const v of VALE_VILLAGERS) add(createNpc(zone.nextId(), 'villager', 'Villager', null, v.x, v.z, rng() * Math.PI * 2, collision));
  const guards = VALE_GUARDS.map((g) => add(createNpc(zone.nextId(), 'guard', 'Town Guard', null, g.x, g.z, g.yaw, collision)));
  // The chest stands before the storehouse door.
  add(createNpc(zone.nextId(), 'storehouse_chest', 'Storehouse', null, TOWN.x + 13.4, TOWN.z + 16.6, Math.PI, collision));
  const things = valeThings().map((t) => add(createNpc(zone.nextId(), 'thing', THINGS[t.id].name, null, t.x, t.z, t.yaw, collision, { thing: THINGS[t.id] })));
  // It may be broad daylight: those of the night wait for it.
  for (const s of zone.slots) if (s.spawn.night) s.respawnAt = Infinity;
  zone.vale = { guards, things, wet: (x, z) => lakeAt(x, z) < 0.97, dry: (x, z) => lakeAt(x, z) > 1.35, day: settleDay(zone) };
  // What tales set going: a place to hold, somebody to walk with, a patrol on its round.
  zone.realm = { away: new Set(), scenes: [] };
}

/** Zone system: gates are watched, used things come back, places are discovered. */
export function runVale(zone: Zone): void {
  const { vale } = zone;
  if (!vale || zone.players.size === 0) return;
  for (const g of vale.guards) if (zone.now >= g.nextSwingAt) watch(zone, g);
  for (const t of vale.things) if (t.state === 'dead' && zone.now >= t.backAt) t.state = 'idle';
  if (zone.tick % 40 === 13) leaveTraces(zone);
  if (zone.tick % 40 === 27) runNight(zone);
  if (zone.tick % 10 === 0) for (const p of zone.players.values()) { endSay(p, zone.now); discover(zone, p); lookInside(zone, p); if (p.state !== 'dead') creditPlaces(p); }
  runScenes(zone);
  runForty(zone);
  runLeavers(zone);
  runPieces(zone);
  runCalls(zone);
  runWayside(zone);
  runPip(zone);
  runDay(zone, vale.day, wallClock.now());
}

/** What a first visit is worth: a little, and more where it takes courage. */
const discoveryXp = (id: AreaId): number => (AREAS[id].levels ? 20 + 18 * AREAS[id].levels[0] : 20);

function discover(zone: Zone, p: PlayerEntity): void {
  const here = p.state === 'dead' ? null : areaAt(p.move.x, p.move.z);
  if (here === null || p.seen.includes(here)) return;
  p.seen = [...p.seen, here];
  p.outbox.push({ t: 'places', seen: [...p.seen] });
  emitAt(zone, { e: 'discovered', area: here }, p.move.x, p.move.z, p.id);
  grantXp(zone, p, discoveryXp(here), 'discovery');
}
