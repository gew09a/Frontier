import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { BIOME_GROWTH, CELL_M, NEAR_SHOWN, NEAR_ZONES, decodeLand, growthOf, type LandData, type LandMeta, type NearId } from '@frontier/shared';
import { NEAR_GOODS } from '@frontier/shared/frontline';

/** The land files of the zones round the Saltmouth Coast (scripts/worldgen/nearzone.py). */
type Meta = LandMeta & { at?: [number, number] };
const read = (dir: string): LandData & { meta: Meta } => {
  const file = (n: string): Buffer => readFileSync(fileURLToPath(new URL(`../../shared/assets/${dir}/${n}`, import.meta.url))), meta = JSON.parse(file('land.json').toString()) as Meta, blob = file('land.bin');
  return decodeLand(meta, Object.fromEntries(meta.layers.map((l) => [l.name, new Uint8Array(inflateSync(blob.subarray(l.at, l.at + l.bytes)))]))) as LandData & { meta: Meta };
};
const IDS = Object.keys(NEAR_ZONES) as NearId[], coast = read('frontline');
/** Where the roads leave the coast, on the coast's map; and for the zone behind two of them, where they leave those. */
const EXITS: Readonly<Partial<Record<NearId, readonly [number, number]>>> = { eastwood: [2855, 555], moors: [2690, -2530], westcape: [-3150, -1600], southcape: [275, 3365] };
const raw = (l: LandData, x: number, z: number): number => l.meta.low + l.meta.step * l.height[Math.round((z + 5120) / 5) * l.heightN + Math.round((x + 5120) / 5)]!;

const BEHIND: Readonly<Partial<Record<NearId, readonly (readonly [NearId, number, number])[]>>> = { forest: [['eastwood', 4890, 2981], ['southcape', 4560, 4400]] };

describe('the zones round the coast', () => {
  it('are shown to nobody who has not asked', () => { expect(NEAR_SHOWN).toBeNull(); });
  for (const id of IDS) it(`${id}: a sound file, on whole cells, with the ground of the coast where the road comes in`, () => {
    const l = read(`frontline/${id}`), [ox, oz] = l.meta.at!;
    expect([ox % CELL_M, oz % CELL_M].map(Math.abs)).toEqual([0, 0]);
    for (const c of NEAR_ZONES[id].countries) expect(l.meta.regions).toContain(c.id);
    for (const b of l.meta.biomes) expect(BIOME_GROWTH).toHaveProperty(b);
    for (const [to, gx, gz] of BEHIND[id] ?? []) { const o = read(`frontline/${to}`), [px, pz] = o.meta.at!; for (let d = -5; d <= 5; d += 5) expect(Math.abs(raw(l, gx + d - ox, gz + d - oz) - raw(o, gx + d - px, gz + d - pz)), `${id} and ${to} at their gate`).toBeLessThan(6); }
    if (!EXITS[id]) return; const [ex, ez] = EXITS[id];
    for (let dx = -10; dx <= 10; dx += 5) for (let dz = -10; dz <= 10; dz += 5) expect(Math.abs(raw(l, ex + dx - ox, ez + dz - oz) - raw(coast, ex + dx, ez + dz)), `${ex + dx}, ${ez + dz}`).toBeLessThan(0.03);
  });
  it('has not one tree on the moors', () => {
    const l = read('frontline/moors'), stones = new Set(['boulder', 'crag', 'tor', 'menhir', 'stump', 'snowrock', 'iceblock', 'log']);
    for (const c of NEAR_ZONES.moors.countries) for (const b of ['moorheath', 'silvergrass', 'marsh', 'scree'] as const) { expect(l.meta.biomes).toContain(b); for (const [k] of growthOf(b, c.id).kinds) expect(stones, `${b}: ${k}`).toContain(k); }
  });
  it('have one raw good each, and one of each kind', () => { expect(NEAR_GOODS.map((g) => g.zone).sort()).toEqual(IDS.filter((id) => EXITS[id]).sort()); expect(new Set(NEAR_GOODS.map((g) => g.family)).size).toBe(4); });
});
