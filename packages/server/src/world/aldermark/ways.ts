import { PLACES, planOf, siteById, siteName, siteNamed, wayById, waystoneAt, waystoneSites, type PlaceId, type Site } from '@frontier/shared';
import { createNpc, isAloft, type NpcEntity, type PlayerEntity } from '../../sim/entities.ts';
import { addEntity, setOut, type Zone } from '../../sim/zone.ts';
import { inReach } from '../questGiver.ts';
import { countDeed } from '../settlements/towns.ts';
import { AREAS, VALE_BOUNDS } from '@frontier/shared';

/** Waystones of the continent. Whoever has been to one can travel to it from any other, and wakes up at the nearest one when they die. */

/** So near one has touched it. */
const TOUCH_M = 9;
const LOOK_EVERY_TICKS = 10;
/** In front of the stone, not on it. */
const BEFORE_M = 3;

export function raiseWaystones(zone: Zone): void {
  for (const s of waystoneSites()) {
    const at = waystoneAt(s), e = createNpc(zone.nextId(), 'waystone', siteName(s), null, at.x, at.z, at.yaw, zone.collision, { way: s.id });
    e.radius = 0.9;
    addEntity(zone, e);
  }
}

/** Where somebody comes out of it. */
export function beforeStone(s: Site): { x: number; z: number; yaw: number } {
  const at = waystoneAt(s);
  return { x: at.x + Math.sin(at.yaw) * BEFORE_M, z: at.z + Math.cos(at.yaw) * BEFORE_M, yaw: at.yaw };
}

/** The nearest one this character has touched; the gate they came in by if there is none. */
export function nearestKnown(ways: readonly string[], x: number, z: number): Site | undefined {
  let best: Site | undefined, bestD = Infinity;
  for (const s of waystoneSites()) {
    if (!ways.includes(s.id)) continue;
    const d = Math.hypot(s.x - x, s.z - z);
    if (d < bestD) { best = s; bestD = d; }
  }
  return best ?? siteById('briarvale_gate') ?? waystoneSites()[0];
}

const tell = (p: PlayerEntity, open?: { npc: number; here: string }): void => { p.outbox.push({ t: 'ways', known: [...p.ways], ...(open ? { open } : {}) }); };

function learn(p: PlayerEntity, id: string): boolean {
  if (p.ways.includes(id)) return false;
  p.ways = [...p.ways, id];
  p.saveNow = true;
  return true;
}

/** Coaches go wherever the stones go. The hub's own place is the one it does not offer. */
export function stableWay(area: PlaceId): string {
  const region = PLACES[area].region, name = area.slice(area.indexOf(':') + 1), hub = region ? planOf(region)?.book.draft.hubs[name] : undefined, stones = region ? planOf(region)!.stones : {};
  // An author may have written `by('town')`: the stone goes by the name of the site.
  const site = hub && region ? siteNamed(region, hub.at.by)?.id ?? hub.at.by : area;
  return Object.hasOwn(stones, site) ? site : area;
}
/** Somebody has written ahead: the stables there expect him, and he can be driven to where he has never been. */
export function expectAt(p: PlayerEntity, area: PlaceId): void {
  if (!wayById(stableWay(area)) || !learn(p, stableWay(area))) return;
  tell(p); p.outbox.push({ t: 'notice', text: `${PLACES[area].name}: they expect you there. Any stables will take you.`, kind: 'zone' });
}

/** The Dawnhold Road leaves Briarvale here: from this line on one is on the way, coach or no coach. */
const ROAD_END = { x: VALE_BOUNDS.maxX - 5, z: AREAS.dawnroad.z, half: 11 };
const LOOK_AT_ROAD_EVERY = 5;
/** Whoever walks out of the vale comes out where the coach would have set them down. Not with wolves at their heels. */
function runRoads(zone: Zone): void {
  if (!zone.vale || !zone.coach || zone.tick % LOOK_AT_ROAD_EVERY !== 0) return;
  for (const p of zone.players.values()) {
    if (p.move.x < ROAD_END.x || Math.abs(p.move.z - ROAD_END.z) > ROAD_END.half || p.state === 'dead' || p.self.combat) continue;
    setOut(zone, { player: p, to: zone.coach.zone, at: zone.coach.at });
  }
}

/** Zone system: walking up to a stone is enough to be known by it, and following a road to its end enough to be gone. */
export function runWays(zone: Zone): void {
  runRoads(zone);
  if (!zone.life || zone.tick % LOOK_EVERY_TICKS !== 3 || zone.players.size === 0) return;
  for (const s of waystoneSites()) {
    const at = waystoneAt(s);
    for (const p of zone.players.values()) {
      if (Math.abs(p.move.x - at.x) > TOUCH_M || Math.abs(p.move.z - at.z) > TOUCH_M || p.state === 'dead' || isAloft(p) || !learn(p, s.id)) continue;
      tell(p);
      countDeed(zone, p, 'discovery');
      p.outbox.push({ t: 'notice', text: `${siteName(s)}: this stone knows you now.`, kind: 'zone' });
    }
  }
}

/** F on a stone: the list of the others. */
export function askStone(p: PlayerEntity, stone: NpcEntity): void {
  learn(p, stone.way!);
  tell(p, { npc: stone.id, here: stone.way! });
}

export function takeWay(zone: Zone, p: PlayerEntity, to: string): void {
  const refuse = (text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
  if (p.state === 'dead') return;
  const here = [...zone.npcs.values()].find((e) => e.way !== null && inReach(p, e)), site = wayById(to);
  if (!here) return refuse('You have to stand at a waystone.');
  if (p.self.combat) return refuse('The waystone stays silent while you are fighting.');
  if (!site || !p.ways.includes(to)) return refuse('You have never been there.');
  if (here.way === to) return refuse('You are there already.');
  setOut(zone, { player: p, to: zone.def.id, at: beforeStone(site) });
}
