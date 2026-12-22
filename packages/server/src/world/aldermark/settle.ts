import { keepCells, siteById, waystoneAt, waystoneSites, wildSpawns, type ZoneId } from '@frontier/shared';
import { createRegionLife, type LifeSource } from '../../sim/regions.ts';
import type { SafeCircle } from '../../sim/safe.ts';
import type { Zone } from '../../sim/zone.ts';
import { COACH_STOP, stone } from '../journeys.ts';
import { raiseWaystones } from './ways.ts';

/** Sets the continent up: life by cells, the waystones and the peace around them, and the coaches to other zones. */

/** Enemies stop this far from a waystone. */
const STONE_SAFE = 11;

/** What lives where nobody has written anything better. */
const wild: LifeSource = { id: 'wild', cell: (cx, cz) => ({ spawns: wildSpawns(cx, cz).map((s, i) => ({ ...s, key: String(i) })) }) };

export function settleAldermark(zone: Zone): void {
  keepCells(8000);
  zone.sleeps = true;
  zone.life = createRegionLife(wild);
  zone.safe = waystoneSites().map((s): SafeCircle => {
    const town = s.kind === 'capital' || s.kind === 'town' || s.kind === 'village' || s.kind === 'harbour', at = town ? s : waystoneAt(s);
    return { node: null, x: at.x, z: at.z, r: town ? Math.max(STONE_SAFE, s.r) : STONE_SAFE, town };
  });
  raiseWaystones(zone);
}

/** Beside the stone, on the side where nobody comes out. */
const beside = (id: string, right: number, back: number): { x: number; z: number; yaw: number } => {
  const at = waystoneAt(siteById(id)!), s = Math.sin(at.yaw), c = Math.cos(at.yaw);
  return { x: at.x - c * right - s * back, z: at.z + s * right - c * back, yaw: at.yaw };
};

export function linkAldermark(zones: ReadonlyMap<ZoneId, Zone>): void {
  const land = zones.get('continent');
  if (!land) return;
  if (zones.has('briarvale') && siteById('briarvale_gate')) {
    const at = beside('briarvale_gate', 4.5, 0.5);
    stone(land, at.x, at.z, 'Carter Bram\'s Brother', { zone: 'briarvale', at: COACH_STOP, prompt: 'Take the coach back to Briarvale' }, 'folk_carter', at.yaw);
  }
  if (zones.has('frontier') && siteById('dawnhold')) {
    const at = beside('dawnhold', 4.5, 0.5);
    stone(land, at.x, at.z, 'Marshal of the Road', { zone: 'frontier', at: null, prompt: 'Ride out to the burning frontier' }, 'folk_carter', at.yaw);
  }
}
