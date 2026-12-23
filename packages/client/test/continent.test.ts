import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { STUB_LAND, ZONES, type Land } from '@frontier/shared';
import { finish } from '../src/steps.ts';
import { PRACTICE_LAND } from '../src/preview/practice-land.ts';
import { createBuilder, newArrays } from '../src/render/env/continent/build.ts';
import { dayClock, hourAt, newHour } from '../src/render/env/continent/day.ts';
import { structureFeed, type Built } from '../src/render/env/continent/feed.ts';
import { FLAT, LEVELS, NODES, ORIGIN, QUADS, RIM, SIDE, across, cellOf, chunkIndex, columnOf, levelOf, nodeId, rowOf, sizeOf } from '../src/render/env/continent/grid.ts';
import { createContinent } from '../src/render/env/continent/index.ts';
import { createLabour, doTask, type FromWorker, type ToWorker } from '../src/render/env/continent/labour.ts';
import { createModels } from '../src/render/env/continent/models.ts';
import { createBuiltView } from '../src/render/env/continent/built.ts';
import { createMoodMix } from '../src/render/env/continent/moods.ts';
import { NEAR_M, SHADE_N, newPlanted, plantFar, plantNear } from '../src/render/env/continent/planting.ts';
import { createSelection, reachOf } from '../src/render/env/continent/select.ts';
import { createTerrain } from '../src/render/env/continent/terrain.ts';
import { createWorkshop } from '../src/render/env/continent/workshop.ts';

const chunkAt = (level: number, x: number, z: number): number => nodeId(level, Math.floor((x - ORIGIN) / sizeOf(level)), Math.floor((z - ORIGIN) / sizeOf(level)));
const corner = (id: number): [number, number, number] => { const l = levelOf(id), s = sizeOf(l); return [ORIGIN + columnOf(id, l) * s, ORIGIN + rowOf(id, l) * s, cellOf(l)]; };

describe('the grid', () => {
  it('numbers every chunk once, and back', () => {
    let n = 0;
    for (let l = 0; l < LEVELS; l++) for (const [i, j] of [[0, 0], [across(l) - 1, 0], [0, across(l) - 1], [across(l) - 1, across(l) - 1]] as const) { const id = nodeId(l, i, j); expect([levelOf(id), columnOf(id, l), rowOf(id, l)]).toEqual([l, i, j]); }
    for (let l = 0; l < LEVELS; l++) n += across(l) ** 2;
    expect(n).toBe(NODES);
  });
  it('splits squares along the diagonal feet walk on', () => {
    const idx = chunkIndex(), a = 3 * SIDE + 5, seen = new Set<string>();
    for (let t = 0; t < QUADS * QUADS * 6; t += 3) { const tri = [idx[t]!, idx[t + 1]!, idx[t + 2]!]; if (tri.includes(a) && tri.includes(a + SIDE + 1)) seen.add(tri.join()); }
    expect(seen.size).toBe(2);
    expect(Math.max(...idx)).toBe(FLAT + RIM - 1);
  });
});

describe('a chunk', () => {
  const land = PRACTICE_LAND, builder = createBuilder(land), out = newArrays();
  it('near the eye is exactly the ground feet stand on', () => {
    for (const [x, z] of [[-2200, 1300], [1150, -200], [-4000, -1700], [3000, 2900]] as const) {
      const id = chunkAt(0, x, z), [x0, z0, cell] = corner(id);
      finish(builder.build(id, out));
      for (let j = 0; j < SIDE; j += 7) for (let i = 0; i < SIDE; i += 7) expect(out.h[(j * SIDE + i) * 2]).toBeCloseTo(land.height(x0 + i * cell, z0 + j * cell), 3);
      expect(out.lo).toBeLessThanOrEqual(out.hi);
    }
  }, 60_000);
  it('knows how the next coarser grid would draw it', () => {
    const id = chunkAt(1, 600, 300);
    finish(builder.build(id, out));
    const h = (i: number, j: number, k: 0 | 1): number => out.h[(j * SIDE + i) * 2 + k]!;
    for (const [i, j] of [[4, 6], [20, 32]] as const) expect(h(i, j, 1)).toBe(h(i, j, 0));
    expect(h(5, 6, 1)).toBeCloseTo((h(4, 6, 0) + h(6, 6, 0)) / 2, 3);
    expect(h(4, 7, 1)).toBeCloseTo((h(4, 6, 0) + h(4, 8, 0)) / 2, 3);
    expect(h(5, 7, 1)).toBeCloseTo((h(4, 6, 0) + h(6, 8, 0)) / 2, 3);
    // And the coarser chunk does draw it that way.
    const [x0, z0, cell] = corner(id), at = out.h.slice(), up = chunkAt(2, x0 + 1, z0 + 1), [px, pz, pc] = corner(up);
    finish(builder.build(up, out));
    const u = (x0 + 8 * cell - px) / pc, v = (z0 + 10 * cell - pz) / pc;
    expect(out.h[(v * SIDE + u) * 2]).toBeCloseTo(at[(10 * SIDE + 8) * 2 + 1]!, 3);
  }, 60_000);
  it('has water where the land has some, at its level', () => {
    const id = chunkAt(0, -900, -2700), [x0, z0, cell] = corner(id);
    finish(builder.build(id, out));
    expect(out.wet).toBeGreaterThan(0);
    for (let j = 0; j < SIDE; j += 8) for (let i = 0; i < SIDE; i += 8) { const w = land.water(x0 + i * cell, z0 + j * cell), v = j * SIDE + i; if (w) expect(out.level[v * 2]).toBeCloseTo(w.level, 2); }
    finish(builder.build(chunkAt(0, -2500, 1300), out));
    expect(out.sunk).toBe(false);
  }, 60_000);
  it('out at sea is nothing but sea', () => {
    finish(builder.build(nodeId(0, 1, 1), out));
    expect(out.sunk).toBe(true);
    expect(out.wet).toBe(QUADS * QUADS * 6);
  }, 60_000);
});

describe('what is drawn from where', () => {
  const all = createSelection(() => 88);
  for (let id = 0; id < NODES; id++) all.built(id, 0, 40);
  it('covers the whole square once, finer near than far', () => {
    for (const [x, y, z] of [[0, 5, 0], [-2200, 40, 1300], [4000, 900, -4000]] as const) {
      all.update(x, y, z);
      let area = 0;
      for (let i = 0; i < all.count; i++) area += sizeOf(levelOf(all.drawn[i]!)) ** 2;
      expect(area).toBe(sizeOf(LEVELS - 1) ** 2);
      expect(all.wantedCount).toBe(0);
      for (let i = 0; i < all.count; i++) { const id = all.drawn[i]!, l = levelOf(id); if (l > 0) expect(all.distance(id)).toBeGreaterThanOrEqual(reachOf(l - 1, 88)); }
    }
    all.update(-2200, 5, 1300);
    expect(levelOf(all.drawn.subarray(0, all.count).find((id) => { const [x, z] = corner(id), s = sizeOf(levelOf(id)); return x <= -2200 && z <= 1300 && x + s > -2200 && z + s > 1300; })!)).toBe(0);
    // From high above nobody needs the finest.
    all.update(-2200, 700, 1300);
    for (let i = 0; i < all.count; i++) expect(levelOf(all.drawn[i]!)).toBeGreaterThan(0);
  });
  it('never leaves a hole while pieces are missing', () => {
    const s = createSelection(() => 88);
    s.update(0, 5, 0);
    expect(s.count).toBe(0); expect(levelOf(s.wanted[0]!)).toBe(LEVELS - 1);
    for (let k = 0; k < 60; k++) {
      s.update(0, 5, 0);
      if (!s.wantedCount) break;
      if (k > 0) { let area = 0; for (let i = 0; i < s.count; i++) area += sizeOf(levelOf(s.drawn[i]!)) ** 2; expect(area).toBe(sizeOf(LEVELS - 1) ** 2); }
      s.built(s.wanted[0]!, 0, 40);
    }
  });
});

/** Everything of a flight that does not need a graphics card. */
const pilot = (land: Land) => {
  const labour = createLabour(createWorkshop(land), null), terrain = createTerrain(labour);
  return { labour, terrain, fly(eye: THREE.Vector3, ms: number): number { terrain.look(eye); terrain.order(); const t = performance.now(); labour.work(t + ms, false); return performance.now() - t; } };
};

describe('a long flight', () => {
  it('keeps to a fixed number of buffers, and everything goes when it ends', () => {
    const { terrain, labour, fly } = pilot(STUB_LAND), eye = new THREE.Vector3(), geos = new Set<unknown>();
    let most = 0;
    for (let k = 0; k < 1500; k++) {
      // Two minutes at 120 m/s and more, from one corner to the other and back.
      const t = k / 1500, a = Math.min(1, t * 2) - Math.max(0, t * 2 - 1);
      eye.set(-4600 + 9200 * a, 220 + 120 * Math.sin(k * 0.02), -4300 + 8600 * a);
      fly(eye, 8);
      for (const o of terrain.object.children) geos.add((o as THREE.Mesh).geometry);
      most = Math.max(most, terrain.stats.slots);
    }
    expect(terrain.stats.built).toBeGreaterThan(200);
    expect(most).toBeLessThanOrEqual(176);
    expect(geos.size).toBe(terrain.stats.slots + terrain.stats.ponds);
    let gone = 0;
    for (const g of geos) (g as THREE.BufferGeometry).addEventListener('dispose', () => { gone++; });
    terrain.dispose(); labour.dispose();
    expect(gone).toBe(geos.size);
  }, 120_000);
  it('works in slices', () => {
    // The same chunk several times, and of every slice the quickest: what is left is what the slice costs, not what else the machine was doing.
    const builder = createBuilder(PRACTICE_LAND), out = newArrays(), id = chunkAt(1, -2200, 1300), best: number[] = [];
    for (let run = 0; run < 6; run++) { const steps = builder.build(id, out); let i = 0; for (;;) { const t = performance.now(), s = steps.next(), took = performance.now() - t; best[i] = Math.min(best[i] ?? Infinity, took); i++; if (s.done) break; } }
    expect(best.length).toBeGreaterThan(20);
    // As a share of the whole: milliseconds would say more about the machine than about the slices.
    expect(Math.max(...best) / best.reduce((a, b) => a + b, 0)).toBeLessThan(0.15);
  }, 60_000);
});

/** A worker that does its work when told to, on this side. */
function helper(land: Land) {
  const shop = createWorkshop(land, (cx, cz) => land.scatter(cx, cz)), box: ToWorker[] = [];
  const worker = { onmessage: null as ((e: { data: FromWorker }) => void) | null, onerror: null, terminate() { box.length = 0; }, postMessage(m: ToWorker) { box.push(m); } };
  return { shop, box, worker, answer(n: number): void { for (; n > 0 && box.length; n--) { const m = box.shift()!; worker.onmessage!({ data: { n: m.n, a: finish(doTask(shop, m.t)) } }); } } };
}
describe('a helper', () => {
  it('gets what was ordered before it was ready, and only a few things at a time', () => {
    const h = helper(PRACTICE_LAND), labour = createLabour(h.shop, () => h.worker as unknown as Worker), done: number[] = [];
    for (let i = 0; i < 6; i++) labour.ask({ k: 'cell', cx: i, cz: 0, dress: false }, () => { done.push(i); });
    expect(h.box.length).toBe(0);
    h.worker.onmessage!({ data: { ready: true } });
    expect(h.box.length).toBeGreaterThan(0); expect(h.box.length).toBeLessThan(6);
    // Whoever waits lends a hand with what the helper has not begun.
    labour.work(0, true); expect(done.length).toBe(0); labour.work(Infinity, true);
    const mine = done.length;
    expect(mine).toBeGreaterThan(0);
    h.answer(20);
    expect([...done].sort()).toEqual([0, 1, 2, 3, 4, 5]); expect(labour.under('cell')).toBe(0);
    labour.dispose();
  });
  it('that dies leaves its work to this side', () => {
    const h = helper(PRACTICE_LAND), labour = createLabour(h.shop, () => h.worker as unknown as Worker); let n = 0;
    h.worker.onmessage!({ data: { ready: true } });
    for (let i = 0; i < 4; i++) labour.ask({ k: 'cell', cx: i, cz: 1, dress: false }, () => { n++; });
    h.worker.onmessage!({ data: { n: 0, error: 'gone' } });
    expect(labour.helped).toBe(false);
    while (labour.work(Infinity, false)) { /* all of it */ }
    expect(n).toBe(4); labour.dispose();
  });
});

/** Hills and a few trees, and no question to it costs anything: what is measured here is the scenery, not the land. */
const TOY: Land = {
  ...STUB_LAND, height: (x, z) => 14 + 9 * Math.sin(x * 0.011) * Math.cos(z * 0.013), water: () => null, biome: () => 'meadow', biomes: (_x, _z, out) => Object.assign(out, { a: 'meadow', b: 'meadow', c: 'meadow', wa: 1, wb: 0, wc: 0 }), region: () => 'hollowdown', road: () => 40, roads: [], rivers: [], lakes: [], sites: [],
  scatter: (cx, cz) => Array.from({ length: 7 }, (_, i) => ({ kind: i % 3 ? 'oak' as const : 'boulder' as const, x: cx * 64 + 5 + i * 8, z: cz * 64 + ((i * 23) % 60), yaw: i, s: 1, seed: i * 77 + cx + 500, r: 0.8, h: i % 3 ? 26 : 2 })),
};

describe('the whole scenery', () => {
  it('follows a flight, notices when somebody is put down elsewhere, and leaves nothing behind', () => {
    const land = TOY, h = helper(land), labour = createLabour(h.shop, () => h.worker as unknown as Worker);
    const env = createContinent({ ...ZONES.continent, spawn: { x: -2200, z: 1300, yaw: 0 } }, { land, trees: (cx, cz) => land.scatter(cx, cz), labour }), cam = new THREE.PerspectiveCamera(), at = new THREE.Vector3(-2200, 0, 1300);
    h.worker.onmessage!({ data: { ready: true } });
    const frame = (i: number): number => { at.y = Math.max(0, land.height(at.x, at.z)) + 60; cam.position.set(at.x - 8, at.y + 3, at.z); const t = performance.now(); env.update(1 / 60, i / 60, at, cam); return performance.now() - t; };
    const took: number[] = [];
    for (let i = 0; i < 300; i++) { at.x += 2; took.push(frame(i)); h.answer(2); }
    took.sort((a, b) => a - b);
    expect(took[150]!).toBeLessThan(3); expect(env.arrived).toBe(1);
    const some = env.models.items.size;
    expect(some).toBeLessThan(4000);
    at.set(3000, 0, 2900); frame(0);
    expect(env.arrived).toBeLessThan(1);
    for (let i = 0; i < 4000 && env.arrived! < 1; i++) { frame(i); h.answer(4); }
    expect(env.arrived).toBe(1);
    env.setDetail!(0); frame(1); env.dispose();
    expect(env.models.items.size).toBe(0); expect(env.object.parent).toBeNull();
  }, 120_000);
});

describe('woods as cards', () => {
  it('it is dark under a tree and nowhere else, and a crown reaches over into the square next door', () => {
    const one = { kind: 'oak' as const, x: 255, z: 100, yaw: 0, s: 1, seed: 7, r: 1, h: 25 }, trees = (cx: number, cz: number) => (cx === 3 && cz === 1 ? [one] : []), at = (a: Uint8Array, x: number, z: number): number => a[Math.floor((z / NEAR_M) * SHADE_N) * SHADE_N + Math.floor((x / NEAR_M) * SHADE_N)]!;
    const here = finish(plantNear(PRACTICE_LAND, trees, 0, 0, newPlanted(false))), there = finish(plantNear(PRACTICE_LAND, trees, 1, 0, newPlanted(false)));
    expect(here.count).toBe(1); expect(there.count).toBe(0);
    expect(at(here.shade, 254, 100)).toBeGreaterThan(180); expect(at(here.shade, 200, 100)).toBe(0);
    expect(at(there.shade, 1, 100)).toBeGreaterThan(100); expect(at(there.shade, 40, 100)).toBe(0);
  });
  it('groves stand on the ground as it is drawn that far away', () => {
    const land = PRACTICE_LAND, out = finish(plantFar(land, -3, 1, newPlanted(true))), chunk = newArrays(), id = chunkAt(4, -3 * 1024 + 1, 1025), [x0, z0, cell] = corner(id);
    expect(out.count).toBeGreaterThan(20);
    finish(createBuilder(land).build(id, chunk));
    for (let i = 0; i < out.count; i += 7) {
      const u = (out.at[i * 4]! - x0) / cell, v = (out.at[i * 4 + 2]! - z0) / cell, c = Math.floor(u), r = Math.floor(v), fx = u - c, fz = v - r, h = (a: number, b: number): number => chunk.h[((r + b) * SIDE + c + a) * 2]!;
      if (c < 0 || r < 0 || c >= QUADS || r >= QUADS) continue;
      const y = fx >= fz ? h(0, 0) + (h(1, 0) - h(0, 0)) * fx + (h(1, 1) - h(1, 0)) * fz : h(0, 0) + (h(1, 1) - h(0, 1)) * fx + (h(0, 1) - h(0, 0)) * fz, below = y - out.foot[i * 2]!;
      // Sunk a little, more on a slope, and never above it.
      expect(below).toBeGreaterThan(1.1); expect(below).toBeLessThan(7.5);
    }
  }, 60_000);
  it('the same trees as up close, and groves only where there is a wood', () => {
    const trees = (cx: number, cz: number) => PRACTICE_LAND.scatter(cx, cz), a = finish(plantNear(PRACTICE_LAND, trees, -9, -3, newPlanted(false)));
    let tall = 0;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) tall += trees(-36 + i, -12 + j).filter((p) => p.h > 3).length;
    expect(a.count).toBe(tall);
    for (let i = 0; i < a.count; i++) expect(a.what[i * 4]!).toBeLessThan(a.subjects.length);
    expect(finish(plantFar(PRACTICE_LAND, 3, 2, newPlanted(true))).count).toBeLessThan(finish(plantFar(PRACTICE_LAND, -3, -1, newPlanted(true))).count);
  }, 60_000);
});

describe('buildings', () => {
  it('come and go with what the sources say', () => {
    const models = createModels(), view = createBuiltView(models, () => 3), eye = new THREE.Vector3(10, 5, 10), house = (x: number, seed: number): Built => ({ kind: 'cottage', x, z: 20, yaw: 0, s: 1, seed });
    let list = [house(20, 1), house(40, 2)];
    structureFeed.add({ id: 'test', structures: (cx, cz) => (cx === 0 && cz === 0 ? list : []), clears: (cx, cz) => (cx === 0 && cz === 0 ? [{ x: 20, z: 20, r: 8 }] : []) });
    view.look(eye); while (view.work(Infinity)) { /* all of it */ }
    expect(view.standing.size).toBe(2);
    expect(view.free(22, 22, 1)).toBe(false); expect(view.free(60, 60, 1)).toBe(true);
    const kept = [...view.standing].find((t) => t.x === 40)!;
    list = [house(40, 2), house(50, 3)];
    structureFeed.invalidate(0, 0);
    // The old one sinks before it is gone, the new one rises.
    expect(view.standing.size).toBe(2); expect(view.standing.has(kept)).toBe(true); expect(models.items.size).toBe(3);
    for (let i = 0; i < 80; i++) view.update(0.1);
    expect(models.items.size).toBe(2);
    view.look(new THREE.Vector3(5000, 5, 5000));
    expect(models.items.size).toBe(0);
    structureFeed.remove('test'); view.dispose(); models.dispose();
  });
});

describe('light', () => {
  it('goes round once a day, and is never flatter than shadows can stand', () => {
    const h = newHour();
    for (let i = 0; i < 480; i++) { hourAt(i / 480, h); expect(h.light.length()).toBeCloseTo(1, 5); expect(h.light.y).toBeGreaterThan(0.3); expect(h.strength).toBeGreaterThanOrEqual(0); expect(h.strength).toBeLessThanOrEqual(1); }
    expect(hourAt(0.5, h).day).toBe(1); expect(hourAt(0, h).day).toBe(0);
    let light = 0; for (let i = 0; i < 480; i++) if (hourAt(i / 480, h).day > 0.5) light++;
    expect(light / 480).toBeGreaterThan(0.6);
    dayClock.fixed = 0.3; expect(dayClock.now()).toBe(0.3); dayClock.fixed = null;
  });
  it('turns from one country into the next while one travels', () => {
    const mix = createMoodMix((x) => (x < 0 ? 'hollowdown' : 'gloamwood')), at = (x: number): number => { for (let i = 0; i < 100; i++) mix.update(0.2, x, 0, 0); return mix.now.sunI; };
    const down = at(-800), mid = at(0), dark = at(800);
    expect(mid).toBeLessThan(down); expect(mid).toBeGreaterThan(dark);
    expect(mix.home).toBe('gloamwood');
  });
});
