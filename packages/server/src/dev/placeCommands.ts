import { AT_HOME, holdDef, holdLayout, CONTINENT_BOUNDS, DOORSTEP_M, PLAYER_SPEED, dungeonDoors, giants, REGIONS, REGION_IDS, contSites, regionAt, siteName, waterAt, waystoneSites, type RegionId, type Site } from '@frontier/shared';
import { FRONT_PLAN, EXITS, NEAR_LANDS } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../sim/entities.ts';
import { zoneOf, type World } from '../sim/world.ts';
import { setOut } from '../sim/zone.ts';
import { beforeStone } from '../world/aldermark/ways.ts';
import { goToFront } from './frontPlaces.ts';

/** Dev commands for getting about in a land this size. */

interface Place { name: string; x: number; z: number; yaw: number }
type Answer = { ok: boolean; text: string };

/** Up here one sees where one has come out. */
const ARRIVE_AT_M = 45;
const GRID = 160;

/** Somewhere dry in the middle of a region that has no place of its own yet. */
function heartOf(region: RegionId): Place | null {
  const b = CONTINENT_BOUNDS, inside: { x: number; z: number }[] = [];
  for (let x = b.minX + GRID / 2; x < b.maxX; x += GRID) for (let z = b.minZ + GRID / 2; z < b.maxZ; z += GRID) if (regionAt(x, z) === region && !waterAt(x, z)) inside.push({ x, z });
  if (inside.length === 0) return null;
  const mx = inside.reduce((n, p) => n + p.x, 0) / inside.length, mz = inside.reduce((n, p) => n + p.z, 0) / inside.length;
  const at = inside.reduce((a, c) => (Math.hypot(c.x - mx, c.z - mz) < Math.hypot(a.x - mx, a.z - mz) ? c : a));
  return { name: REGIONS[region].name, ...at, yaw: 0 };
}

/** Before a dungeon, not in its door: in there all is black. Where people come out, and looking at it. */
const beforeDoor = (s: Site): Omit<Place, 'name'> | null => { const d = dungeonDoors().find((q) => q.x === s.x && q.z === s.z); return d ? { x: d.x + Math.sin(d.yaw) * DOORSTEP_M, z: d.z + Math.cos(d.yaw) * DOORSTEP_M, yaw: d.yaw + Math.PI } : null; };
const placeOf = (s: Site): Place => ({ name: siteName(s), ...(waystoneSites().includes(s) ? beforeStone(s) : beforeDoor(s) ?? { x: s.x, z: s.z, yaw: s.yaw }) });
const RANK: Readonly<Partial<Record<Site['kind'], number>>> = { capital: 0, town: 1, gate: 2, village: 3, harbour: 4, waystone: 5 };
function placeIn(region: RegionId): Place | null {
  const best = contSites().filter((s) => s.region === region && RANK[s.kind] !== undefined).sort((a, b) => RANK[a.kind]! - RANK[b.kind]!)[0];
  return best ? { ...placeOf(best), name: `${REGIONS[region].name}, ${siteName(best)}` } : heartOf(region);
}

/** Where one sees the whole of a giant from, by her id: the pass above the First One, the shore before the Aunt. */
const BEFORE_GIANT: Readonly<Record<string, readonly [number, number]>> = { first: [966, 2174], sea: [-959, 2668] };
const giantCalled = (fits: (s: string) => boolean): Place | null => {
  for (const { giant: g } of giants.giantForms()) { const at = BEFORE_GIANT[g.id]; if (at && fits(g.name)) return { name: g.name, x: at[0], z: at[1], yaw: Math.atan2(g.x - at[0], g.z - at[1]) }; }
  return null;
};

/** A node of the second world, by its id or a part of its name: the camp itself, or two dozen steps before the gate of whoever has it. */
function nodeCalled(want: string): Place | null {
  const plain = (s: string): string => s.toLowerCase().replace(/^the /, ''), n = AT_HOME ? undefined : FRONT_PLAN.nodes.find((o) => o.id === want) ?? FRONT_PLAN.nodes.find((o) => plain(o.name).startsWith(want));
  if (!n) return null;
  const hold = holdDef(n.id);
  if (!hold) return { name: n.name, x: n.banner.x, z: n.banner.z, yaw: n.banner.yaw };
  const { door } = holdLayout(hold, 'host', 3), l = Math.hypot(door.x - hold.x, door.z - hold.z) || 1, x = door.x + ((door.x - hold.x) / l) * 24, z = door.z + ((door.z - hold.z) / l) * 24;
  return { name: n.name, x, z, yaw: Math.atan2(hold.x - x, hold.z - z) };
}

/** One of the zones round the coast, by its name or that of a country in it: a few steps behind its gate, looking in. */
function neighborCalled(fits: (s: string) => boolean): Place | null {
  const n = NEAR_LANDS.find((o) => fits(o.id) || fits(o.name) || o.countries.some((c) => fits(c.id) || fits(c.name))), e = n && (EXITS.find((o) => o.id === n.exit) ?? (n.door && { x: n.door[0], z: n.door[1], yaw: n.door[2] + Math.PI })); if (!n || !e) return null;
  return { name: n.name, x: e.x - Math.sin(e.yaw) * 40, z: e.z - Math.cos(e.yaw) * 40, yaw: e.yaw + Math.PI };
}

/** What somebody means who types this: an id first, then a name, then part of either. */
export function findPlace(text: string): Place | null {
  const plain = (s: string): string => s.toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim(), want = plain(text), sites = contSites();
  if (!want) return null;
  const node = nodeCalled(want);
  if (node) return node;
  for (const fits of [(s: string) => plain(s) === want, (s: string) => plain(s).startsWith(want), (s: string) => plain(s).includes(want)]) {
    const near = neighborCalled(fits); if (near) return near;
    const site = sites.find((s) => fits(s.id)), region = REGION_IDS.find((r) => fits(r) || fits(REGIONS[r].name));
    if (site) return placeOf(site);
    if (region) return placeIn(region);
    const named = sites.find((s) => fits(siteName(s)));
    if (named) return placeOf(named);
    const giant = giantCalled(fits);
    if (giant) return giant;
  }
  return null;
}

export function goTo(world: World, p: PlayerEntity, to: string): Answer {
  if (!world.zones.has('continent')) return { ok: false, text: 'There is no continent on this server.' };
  const there = AT_HOME ? null : goToFront(world, p, to);
  if (there) return there;
  const at = findPlace(to);
  if (!at) return { ok: false, text: `Nothing on the map is called "${to}". Regions: ${REGION_IDS.join(', ')}.` };
  if (p.state === 'dead') return { ok: false, text: 'First you have to get up again.' };
  // The way everybody travels, so that the ground there is planted by the time they stand on it.
  setOut(zoneOf(world, p), { player: p, to: 'continent', at, up: ARRIVE_AT_M });
  return { ok: true, text: at.name };
}

export function hurry(p: PlayerEntity, factor: number): Answer {
  p.haste = factor;
  return { ok: true, text: factor === 1 ? 'Your usual pace.' : `${factor} times as fast: ${(PLAYER_SPEED * factor).toFixed(0)} m/s on foot.` };
}
