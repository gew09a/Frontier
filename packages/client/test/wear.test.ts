import { beforeAll, describe, expect, it } from 'vitest';
import { BOOKS, STUB_LAND, contRoadDistance, isHouse, planOf, realmCell, theLand, cellGround } from '@frontier/shared';
import { finish } from '../src/steps.ts';
import { PER_THING, WEAR_CELL, WEAR_N, newWear, traceOf, wearOf } from '../src/render/env/continent/wear.ts';
import { DRESS_KIT, type DressKind } from '../src/render/env/kit/biomes/index.ts';
import { propGeometry } from '../src/render/env/kit/prop.ts';
import { TALL, edgeCell } from '../src/render/env/continent/strewn.ts';
import { skirtCell } from '../src/render/env/continent/skirts.ts';

const { installRealLand } = await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { installRealLand(): void };
beforeAll(() => { installRealLand(); });

type Put = readonly [kind: string, x: number, z: number, yaw: number];
/** A meadow without roads, and on it what one likes. Ground counted from the middle of the picture. */
function worn(list: readonly Put[], road: (x: number, z: number) => number = () => 99): (channel: number, x: number, z: number) => number {
  const kinds = [...new Set(list.map((l) => l[0]))], half = (WEAR_N * WEAR_CELL) / 2, things = Float32Array.from(list.flatMap(([k, x, z, yaw]) => [kinds.indexOf(k), x, z, yaw, 1]));
  expect(things.length).toBe(list.length * PER_THING);
  // Far out at sea, where no plan has a town or a track.
  const { px } = finish(wearOf({ road: (x, z) => road(x + 40_000, z), water: STUB_LAND.water }, () => [], { x0: -40_000 - half, z0: -half, kinds, things: things.map((v, i) => (i % PER_THING === 1 ? v - 40_000 : v)) }, newWear()));
  return (c, x, z) => px[(Math.floor((z + half) / WEAR_CELL) * WEAR_N + Math.floor((x + half) / WEAR_CELL)) * 4 + c]!;
}

describe('ground worn by what stands on it', () => {
  it('is trodden round a fire and between it and the tents, black at the fire and green in the open', () => {
    const at = worn([['campfire', 0, 0, 0], ['tent', 8, 0, -Math.PI / 2], ['tent', -2, 9, Math.PI]]);
    expect(at(0, 1.5, 0.5)).toBeGreaterThan(200); expect(at(0, 4.5, 0)).toBeGreaterThan(150); expect(at(0, -1, 5.5)).toBeGreaterThan(150); expect(at(2, 0.4, 0.4)).toBeGreaterThan(200);
    expect(at(0, -30, -30)).toBe(0); expect(at(2, 9, 9)).toBe(0);
  });
  it('is never a disc: its rim is half as far again one way as another', () => {
    for (const x of [0, 13, 29, 51]) {
      const at = worn([['campfire', x, 0, 0]]), far = Array.from({ length: 24 }, (_, k) => { const a = (k / 24) * Math.PI * 2; for (let d = 0.5; d < 16; d += 0.4) if (at(0, x + Math.sin(a) * d, Math.cos(a) * d) < 140) return d; return 16; });
      expect(Math.max(...far) / Math.min(...far), `${x}: ${far.map((v) => v.toFixed(1)).join(' ')}`).toBeGreaterThan(1.5);
    }
  });
  it('leads from a door to the road, and round what stands in the way', () => {
    const list: Put[] = [['cottage', 0, 0, 0]], road = (_x: number, z: number): number => Math.max(0, Math.abs(z - 22) - 2), at = worn(list, road);
    for (const z of [6, 10, 14, 18]) expect(Math.max(...Array.from({ length: 13 }, (_, i) => at(0, i - 6, z))), `at ${z}`).toBeGreaterThan(110);
    const past = worn([...list, ['well', 0.4, 11, 0]], road); expect(past(0, 0.4, 11)).toBeGreaterThan(0);
  });
  it('has rubble under a broken wall, and drifts behind it and not before it', () => {
    const at = worn([['ruin_wall', 0, 0, Math.PI / 3], ['stone_wall', 40, 0, Math.PI / 3]]);
    expect(at(1, 0.5, 0.5)).toBeGreaterThan(90); expect(at(1, 40, 0)).toBe(0);
    expect(at(3, 40 + 0.86 * 2, 0.51 * 2)).toBeGreaterThan(110); expect(at(3, 40 - 0.86 * 3, -0.51 * 3)).toBe(0);
  });
  it('knows what every kind leaves behind, and leaves alone what leaves nothing', () => { expect(traceOf('campfire').fire).toBe(true); expect(traceOf('burnt_house').soot).toBeDefined(); expect(traceOf('burnt_house').rubble).toBeDefined(); expect(traceOf('stone_wall').lee).toBeGreaterThan(0); expect(Object.keys(traceOf('lamp_post'))).toEqual([]); });
});

/** Nobody has a body there, so nobody may walk through something hard that is higher than a shin. What leans on a wall is out of reach of feet for as far as a shoulder is broad. */
describe('what lies about and stops nobody', () => {
  const SHIN = 0.36, ARM = 0.42, LARGEST: Readonly<Partial<Record<DressKind, number>>> = { masonry: 1.32, rubbleheap: 1.05, charred: 1.1, stumps: 1.2, deadbough: 1.15, campwaste: 1.3, creepers: 1.35, leaning: 1.06 }, BACKED: ReadonlySet<string> = new Set(['rubbleheap', 'leaning', 'creepers']);
  it('is no higher than a shin wherever feet can get', () => {
    const bad: string[] = [];
    for (const [k, most] of Object.entries(LARGEST) as [DressKind, number][]) for (let v = 0; v < DRESS_KIT[k].variants; v++) {
      const at = propGeometry(DRESS_KIT[k].build(v, 0).filter((q) => !q.poly.uv?.length)).getAttribute('position'); let y = 0; for (let i = 0; i < at.count; i++) if (!BACKED.has(k) || at.getZ(i) * most > ARM) y = Math.max(y, at.getY(i) * most);
      // Leaves and blades are soft and do not count; a twig may brush past a knee.
      if (y > SHIN + (k === 'deadbough' ? 0.12 : 0)) bad.push(`${k}:${v} ${y.toFixed(2)}`);
    }
    expect(bad).toEqual([]);
  });
});

describe('the edge of a wood', () => {
  it('has something tall in it, knows how tall that is, and keeps it four metres off every way', () => {
    for (const [k, h] of Object.entries(TALL) as [DressKind, number][]) { let y = 0; for (let v = 0; v < DRESS_KIT[k].variants; v++) { const at = propGeometry(DRESS_KIT[k].build(v, 0)).getAttribute('position'); for (let i = 0; i < at.count; i++) y = Math.max(y, at.getY(i)); } expect(Math.abs(y - h), `${k} is ${y.toFixed(2)}`).toBeLessThan(0.12); }
    const land = theLand(), trees = (cx: number, cz: number) => cellGround(cx, cz).scatter, bad: string[] = []; let high = 0, all = 0;
    for (const [x0, z0] of [[-2700, 1700], [-1700, -600], [-3300, 500]] as const) for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) for (const q of edgeCell(land, Math.floor(x0 / 64) + i, Math.floor(z0 / 64) + k, trees)) { all++; if ((TALL[q.kind] ?? 0) * q.s <= 1.16) continue; high++; if (contRoadDistance(q.x, q.z) < 4) bad.push(`${q.kind} ${q.x.toFixed(0)} ${q.z.toFixed(0)}`); }
    expect(all).toBeGreaterThan(900); expect(high).toBeGreaterThan(200); expect(bad).toEqual([]);
  });
});

describe('the skirts of walls and houses', () => {
  it('are the same for everybody, keep off the roads, and never stand before a door', () => {
    const land = theLand(), trees = (cx: number, cz: number) => cellGround(cx, cz).scatter; let all = 0; const kinds = new Set<string>(), bad: string[] = [];
    for (const { id } of BOOKS) {
      const p = planOf(id); if (!p) continue;
      const cells = new Map(p.structures.map((s) => [`${Math.floor(s.x / 64)} ${Math.floor(s.z / 64)}`, s] as const));
      for (const key of [...cells.keys()].filter((_, i) => i % 29 === 0)) {
        const [cx, cz] = key.split(' ').map(Number) as [number, number], list = skirtCell(land, cx, cz, trees); all += list.length;
        if (all % 3 === 0) expect(skirtCell(land, cx, cz, trees)).toEqual(list);
        for (const q of list) { kinds.add(q.kind); if (contRoadDistance(q.x, q.z) < 0.8) bad.push(`${id}: ${q.kind} on a road at ${q.x.toFixed(0)}, ${q.z.toFixed(0)}`); }
        for (const s of realmCell(cx, cz).structures) if (isHouse(s.kind)) for (const q of list) { const dx = q.x - s.x, dz = q.z - s.z, out = dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw), side = Math.abs(dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)); if (out > 0 && out < 4.8 && side < 0.9 && (q.kind === 'nettles' || q.kind === 'drift' || q.kind === 'leafdrift')) bad.push(`${id}: ${q.kind} before the door of ${s.kind} at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}`); }
      }
    }
    expect(all).toBeGreaterThan(400); for (const k of ['drift', 'leafdrift', 'nettles', 'ivy', 'charred']) expect(kinds, k).toContain(k);
    expect(bad.slice(0, 8)).toEqual([]);
  });
});
