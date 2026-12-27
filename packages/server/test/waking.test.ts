import { CONTINENT, REGIONS, REGION_IDS, planOf, regionAt, siteById, waystoneSites, type RegionId } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { die, respawn } from '../src/sim/combat/death.ts';
import { respawnPoint } from '../src/sim/spawnPoint.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, spawnCharacter, spawnPlayer } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';
import { captureState } from '../src/db/state.ts';
import { beforeStone } from '../src/world/aldermark/ways.ts';
import { installRealLand } from '../src/world/land.ts';
import { partyCommand } from '../src/world/party/parties.ts';

let zone: Zone, world: ReturnType<typeof createWorld>;
beforeAll(() => { installRealLand(); world = createWorld([CONTINENT], 11, 0, { start: 'continent' }); zone = world.zones.get('continent')!; }, 240_000);

const low = (r: RegionId): number => REGIONS[r].levels[0], EASIEST = Math.min(...REGION_IDS.map(low));
/** Two levels and more above somebody, and it is over his head, as in the vale. The easiest is for everybody: it is where one comes from. */
const isFor = (r: RegionId | null, level: number): boolean => r === null || low(r) < level + 2 || low(r) === EASIEST;

/** A step over every border there is: a hundred metres into one country from the other, by the names of both. */
const STEP = 100, MOST = 9;
interface Over { x: number; z: number; from: RegionId; into: RegionId }
let known: Map<string, Over[]> | null = null;
function borders(): Map<string, Over[]> {
  if (known) return known;
  const out = known = new Map<string, Over[]>(), { minX, maxX, minZ, maxZ } = CONTINENT.bounds;
  for (let x = minX; x <= maxX; x += 50) for (let z = minZ; z <= maxZ; z += 50) {
    const into = regionAt(x, z);
    if (into) for (const [dx, dz] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]] as const) {
      const from = regionAt(x + dx, z + dz);
      if (from && from !== into) { const k = `${from} > ${into}`; out.set(k, [...out.get(k) ?? [], { x, z, from, into }]); }
    }
  }
  // Spread along the whole of it, not the first few of one corner.
  for (const [k, all] of out) out.set(k, all.filter((_, i) => i % Math.ceil(all.length / MOST) === 0));
  return out;
}

describe('waking up', () => {
  it('is never in a country over one\'s head, on whichever side of a border one has fallen, and whatever stones one has touched', () => {
    const all = borders(), bad: string[] = [], every = waystoneSites().map((s) => s.id);
    expect(all.size).toBeGreaterThan(20);
    for (const [k, steps] of all) for (const s of steps) for (const level of new Set([low(s.from), REGIONS[s.from].levels[1], low(s.into)])) for (const ways of [[], every]) {
      const at = respawnPoint(zone, s.x, s.z, 0, ways, null, level), where = regionAt(at.x, at.z);
      if (!isFor(where, level)) bad.push(`${k} at ${s.x}, ${s.z}, level ${level}${ways.length ? ' with every stone' : ''}: wakes up in ${where}`);
    }
    expect([bad.length, bad.slice(0, 12)]).toEqual([0, []]);
  }, 240_000);

  it('is no further away than the nearest fire of the country one has fallen in, if one is strong enough for it, and in no stronger one', () => {
    for (const steps of borders().values()) for (const s of steps.slice(0, 3)) {
      const at = respawnPoint(zone, s.x, s.z, 0, [], null, low(s.into)), where = `fallen at ${s.x}, ${s.z} in ${s.into}`;
      const fire = Math.min(...planOf(s.into)!.wakes.map((w) => Math.hypot(w.x - s.x, w.z - s.z)));
      expect(low(regionAt(at.x, at.z)!), where).toBeLessThanOrEqual(low(s.into));
      // Beside it, not on it, and before a stone, not in it.
      expect(Math.hypot(at.x - s.x, at.z - s.z), where).toBeLessThan(fire + 12);
    }
  }, 240_000);

  it('is at any stone one has touched that is near enough, also at those that people have raised, if one is strong enough for its country', () => {
    const all = waystoneSites(), every = all.map((s) => s.id);
    expect(all.filter((s) => !siteById(s.id)).length, 'raised by people').toBeGreaterThan(0);
    for (const s of all) {
      const stone = beforeStone(s), x = stone.x + 20, at = respawnPoint(zone, x, stone.z, 0, every, null, low(s.region));
      expect(Math.hypot(at.x - x, at.z - stone.z), `${s.id} of ${s.region}`).toBeLessThan(20 + 12);
    }
  }, 240_000);

  it('is in the easiest country for whoever is too weak for all of them', () => {
    for (const steps of borders().values()) { const s = steps[0]!, at = respawnPoint(zone, s.x, s.z, 0, [], null, 3); expect(low(regionAt(at.x, at.z)!)).toBe(EASIEST); }
  }, 240_000);

  it('is together with a friend who is near enough to come, and strong enough for that country', () => {
    const over = [...borders()].find(([k]) => k === 'skerrow > gloamwood')![1], s = over[Math.floor(over.length / 2)]!;
    const big = spawnPlayer(zone, 'Ann', 'warrior'), small = spawnPlayer(zone, 'Ben', 'ranger'); big.level = 38; small.level = 20;
    partyCommand(world, big, { k: 'invite', name: 'Ben' }); partyCommand(world, small, { k: 'accept' });
    /** Where he wakes up with her standing at so many metres from the fire there. */
    const fire = respawnPoint(zone, s.x, s.z, 0), wakes = (away: number): RegionId | null => { teleportPlayer(zone, big, fire.x + away, fire.z); teleportPlayer(zone, small, s.x, s.z); die(zone, small, null); respawn(zone, small); return regionAt(small.move.x, small.move.z); };
    expect(regionAt(fire.x, fire.z)).toBe('gloamwood');
    expect(wakes(200)).toBe('gloamwood');
    expect(isFor(wakes(400), 20), 'she is too far away').toBe(true);
    big.level = 21; expect(isFor(wakes(200), 20), 'she is no help there herself').toBe(true);
    big.level = 38; teleportPlayer(zone, big, fire.x + 200, fire.z); die(zone, big, null); teleportPlayer(zone, small, s.x, s.z); die(zone, small, null); respawn(zone, small);
    expect(isFor(regionAt(small.move.x, small.move.z), 20), 'she lies on the ground as well').toBe(true);
  });

  it('goes the same way for whoever closes the game on the ground and comes back later', () => {
    const steps = [...borders()].find(([k]) => k === 'skerrow > gloamwood')![1], s = steps[Math.floor(steps.length / 2)]!;
    const p = spawnPlayer(zone, 'Una', 'mage'); p.level = 20; teleportPlayer(zone, p, s.x, s.z);
    die(zone, p, null);
    const state = captureState(p);
    respawn(zone, p);
    expect(isFor(regionAt(p.move.x, p.move.z), 20)).toBe(true);
    const { player } = spawnCharacter(world, { id: 'later', name: 'Una', classId: 'mage', lease: 'x', version: 1, rewards: [], state });
    expect(isFor(regionAt(player.move.x, player.move.z), 20), `woke up in ${regionAt(player.move.x, player.move.z)}`).toBe(true);
  });
});
