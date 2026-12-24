import { AREAS, PEOPLE } from '@frontier/shared';
import { createNpc, type EnemyEntity } from '../../sim/entities.ts';
import { addEntity, removeEntity, type Zone } from '../../sim/zone.ts';
import { sendsHome } from '../realm/leavers.ts';
import { calls, personOf } from './pieces.ts';

/**
 * One puff is a man. Nat Pilling does forty, in a row, and everybody on the hill can count. They are not beaten and nobody
 * gets anything for it: they pick up their pikes and go to tell somebody, and after a while they are sent back up.
 */
const { x: X, z: Z } = PEOPLE.nat, FAR_M = AREAS.lookout.r + 12;
const SAYS: readonly (readonly [ms: number, who: 'nat', text: string])[] = [[500, 'nat', 'Stand back. ONE.'], [2700, 'nat', 'Seventeen. Eighteen. Look at them!'], [5600, 'nat', 'Thirty-nine. And a FAT one!']];
/** The fire itself, and how long the last of them takes to the top. */
const FIRE = { x: 194, z: -84.5 }, SMOKE_MS = 16_500;
const RUN_AT = 6600, PACE = 6.6, /** Until somebody has sent them back up. */ BACK_MS = 80_000;
const COUNTED = ['Forty? FORTY?', 'I make it thirty-nine!', 'Nobody said forty!', 'That\'s all of them! That\'s MORE than all of them!', 'Count again! No, RUN and count again!', 'He only gets paid for one at a time!'] as const;
interface Show { from: number; said: number; smoke: number; ran: boolean }
const shows = new WeakMap<Zone, Show>();

/** From his fire. While he is at it nobody can ask him for more. */
export function doForty(zone: Zone): void {
  if (shows.has(zone)) return;
  const e = createNpc(zone.nextId(), 'thing', '', null, FIRE.x, FIRE.z, 0, zone.collision, { body: 'forty_puffs' });
  addEntity(zone, e);
  shows.set(zone, { from: zone.now, said: 0, smoke: e.id, ran: false });
}

/** Those who can be spared: nobody who has his hands full, and not the big fellow with the lantern. He has seen forty before. */
const canRun = (e: EnemyEntity): boolean => (e.def.id === 'levyman' || e.def.id === 'levy_bow') && e.state !== 'dead' && e.threat.entries.size === 0 && e.slot !== null && Math.hypot(e.move.x - X, e.move.z - Z) < FAR_M;

/** Zone system. */
export function runForty(zone: Zone): void {
  const s = shows.get(zone);
  if (!s) return;
  const age = zone.now - s.from, next = SAYS[s.said];
  if (next && age >= next[0]) { s.said++; calls(zone, next[1], next[2]); }
  if (age > SMOKE_MS) { if (zone.npcs.has(s.smoke)) removeEntity(zone, s.smoke); shows.delete(zone); return; }
  if (age < RUN_AT || s.ran) return;
  s.ran = true;
  let k = 0;
  for (const e of [...zone.enemies.values()]) if (canRun(e)) {
    // Nobody falls. Their place on the hill is free, and after a while there is somebody in it again.
    e.slot!.entityId = null; e.slot!.respawnAt = zone.now + BACK_MS * (0.85 + zone.rng() * 0.3); e.slot = null;
    sendsHome(zone, e, 'pym', COUNTED[k++ % COUNTED.length]!, PACE);
  }
  if (personOf(zone, 'nat')) calls(zone, 'nat', 'Where are they going? They haven\'t seen the end of it!');
}
