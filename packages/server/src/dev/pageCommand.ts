import { PEOPLE, REGIONS, REGION_IDS, TALES, countryOf, pageLine, pagesOf, regionAt, regionOf, type RegionId, type TaleDef } from '@frontier/shared';
import type { PlayerEntity } from '../sim/entities.ts';
import { zoneOf, type World } from '../sim/world.ts';
import { setOut } from '../sim/zone.ts';
import { makeReady } from './ready.ts';

const plain = (s: string): string => s.toLowerCase().replace(/^the\s+/, '').replace(/[^a-z]+/g, '');
const landCalled = (text: string): RegionId | undefined => REGION_IDS.find((r) => plain(r) === plain(text) || plain(REGIONS[r].name) === plain(text)) ?? REGION_IDS.find((r) => plain(REGIONS[r].name).startsWith(plain(text)));
/** All that has to be behind somebody who is told this. */
function before(t: TaleDef, out = new Set<string>()): Set<string> { for (const a of t.after) if (!out.has(a)) { out.add(a); before(TALES[a]!, out); } return out; }

/**
 * `/page 5 hollowdown`: before whoever has the fifth page of that country's thread, of the level it is for, dressed and taught, with all that comes
 * before it done and nothing of that country besides. So one can look at any piece of the way without having walked it.
 */
export function toPage(world: World, p: PlayerEntity, n: number, land?: string): { ok: boolean; text: string } {
  const told = REGION_IDS.filter((r) => pagesOf(r).length > 0), region = land ? landCalled(land) : regionAt(p.move.x, p.move.z);
  if (!world.zones.has('continent')) return { ok: false, text: 'There is no continent on this server.' };
  if (!region || !told.includes(region)) return { ok: false, text: `Pages there are in ${told.map((r) => countryOf(r)).join(', ')}: /page 1 ${told[0] ?? 'hollowdown'}.` };
  const t = pagesOf(region)[n - 1];
  if (!t) return { ok: false, text: `${countryOf(region)} has ${pagesOf(region).length} pages.` };
  if (p.state === 'dead') return { ok: false, text: 'First you have to get up again.' };
  const behind = before(t), elsewhere = (id: string): boolean => TALES[id]?.region !== region;
  p.tales = { ...p.tales, done: [...new Set([...p.tales.done.filter(elsewhere), ...behind])], active: p.tales.active.filter((x) => elsewhere(x.id)) };
  makeReady(world, p, t.level, undefined, true);
  const who = PEOPLE[t.giver], from = zoneOf(world, p);
  setOut(from, { player: p, to: 'continent', at: { x: who.x + Math.sin(who.yaw) * 3, z: who.z + Math.cos(who.yaw) * 3, yaw: who.yaw + Math.PI } });
  return { ok: true, text: `${pageLine(t)}. ${who.name} has it.${regionOf(who.id) === region ? '' : ' That is over the border.'}` };
}
