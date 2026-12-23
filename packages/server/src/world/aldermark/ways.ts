import { siteById, siteName, wayById, waystoneAt, waystoneSites, type Site } from '@frontier/shared';
import { createNpc, isAloft, type NpcEntity, type PlayerEntity } from '../../sim/entities.ts';
import { addEntity, type Zone } from '../../sim/zone.ts';
import { inReach } from '../questGiver.ts';
import { countDeed } from '../settlements/towns.ts';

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

/** Zone system: walking up to a stone is enough to be known by it. */
export function runWays(zone: Zone): void {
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
  zone.departures.push({ player: p, to: zone.def.id, at: beforeStone(site) });
}
