import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { SANDBOX, type ZoneId } from '@frontier/shared';
import type { EnvironmentView } from '../src/contracts.ts';
import { GONE_MS, NEAR_M, canBuildAhead, createDoorAhead, type Walker } from '../src/game/doorAhead.ts';
import { createWorldLoader, type Sources } from '../src/game/worldLoader.ts';

const MILL: ZoneId = 'sunken_mill', LIGHT: ZoneId = 'stormglass_light';
const walker = (x: number, o: Partial<Walker> = {}): Walker => ({ at: { x, z: 0 }, flying: false, fighting: false, frameMs: 16.7, lastMs: 16.7, ...o });

describe('on the way to a door', () => {
  const make = (able = true) => { const did: string[] = [], a = createDoorAhead({ loader: { ahead: (z) => { did.push(`build ${z}`); }, forget: (z) => { did.push(`forget ${z}`); } }, doors: [{ id: MILL, x: 0, z: 0 }, { id: LIGHT, x: 5000, z: 0 }], able }); let now = 0; return { did, a, go: (w: Walker, ms = 1000) => { now += ms; a.update(now, w); } }; };
  it('it begins within a hundred and twenty metres, once, on foot and not from the air', () => {
    const t = make(); t.go(walker(NEAR_M + 5)); t.go(walker(40, { flying: true })); expect(t.did).toEqual([]);
    t.go(walker(NEAR_M - 5)); t.go(walker(30)); t.go(walker(3)); expect(t.did).toEqual([`build ${MILL}`]);
  });
  it('it is given back to nobody before he has been far away for a minute, and then once', () => {
    const t = make(); t.go(walker(50)); t.go(walker(260)); t.go(walker(260), GONE_MS - 2000); t.go(walker(240)); t.go(walker(260), GONE_MS - 2000); expect(t.did).toEqual([`build ${MILL}`]);
    t.go(walker(300), 3000); t.go(walker(300), GONE_MS); expect(t.did).toEqual([`build ${MILL}`, `forget ${MILL}`]);
    t.go(walker(100)); expect(t.did.at(-1)).toBe(`build ${MILL}`);
  });
  it('inside, however long, nothing is given back', () => { const t = make(); t.go(walker(50)); for (let i = 0; i < 40; i++) t.go({ ...walker(0), at: null }, 60_000); expect(t.did).toEqual([`build ${MILL}`]); });
  it('there is time for it only while pictures are in time, and never in a fight', () => {
    const t = make(); t.go(walker(50)); expect(t.a.spare).toBe(true); t.go(walker(50, { fighting: true }), 16); expect(t.a.spare).toBe(false);
    t.go(walker(50, { frameMs: 30 }), 16); expect(t.a.spare).toBe(false); t.go(walker(50, { lastMs: 60 }), 16); expect(t.a.spare).toBe(false); t.go(walker(50), 16); expect(t.a.spare).toBe(true);
  });
  it('and not at all on machines that have no room for two places', () => {
    const t = make(false); t.go(walker(10)); expect(t.did).toEqual([]);
    expect(canBuildAhead({ plain: true, sharesMemory: false, memoryGb: 16 })).toBe(false); expect(canBuildAhead({ plain: false, sharesMemory: true, memoryGb: 4 })).toBe(false);
    expect(canBuildAhead({ plain: false, sharesMemory: true, memoryGb: 8 })).toBe(true); expect(canBuildAhead({ plain: false, sharesMemory: false, memoryGb: 4 })).toBe(true); expect(canBuildAhead({ plain: false, sharesMemory: true })).toBe(true);
  });
});

describe('a place that is built ahead', () => {
  /** A scenery of forty steps that counts what happens to it. */
  const make = (spare = () => true, steps = 40) => {
    const seen = { built: 0, begun: 0, steps: 0, gone: 0, sent: 0, slices: [] as number[] };
    const env = (): EnvironmentView => ({ object: new THREE.Group(), dispose: () => { seen.gone++; } }) as unknown as EnvironmentView;
    const one = async () => function* () { seen.begun++; for (let i = 0; i < steps; i++) { const t = performance.now(); while (performance.now() - t < 1); seen.steps++; seen.slices.push(performance.now()); yield i / steps; } seen.built++; return env(); };
    const from: Sources = { scenery: { [MILL]: one, [LIGHT]: one }, modules: async () => ({ MODULES: [] }), surfaces: async () => null };
    const loader = createWorldLoader({ prepare: async () => { seen.sent++; }, frameMs: () => 16.7, spare }, from); return { loader, seen };
  };
  const zone = (id: ZoneId) => ({ id }) as never, until = (what: () => boolean) => vi.waitFor(() => { if (!what()) throw new Error('not yet'); }, { timeout: 8000, interval: 5 });

  it('a place with nothing to build is there at once, and after one has waited for it as well', async () => {
    const { loader } = make(); expect(loader.environment(SANDBOX)).not.toBeNull(); await loader.ready(SANDBOX.id, () => {}); expect(loader.environment(SANDBOX)).not.toBeNull();
  });
  it('is there when he comes, and is built once', async () => {
    const { loader, seen } = make(); loader.ahead(MILL); await until(() => seen.built === 1);
    // The card has not heard of it yet: that would be felt out here.
    expect(seen.sent).toBe(0); expect(loader.environment(zone(MILL))).toBeNull();
    await loader.ready(MILL, () => {}); expect(seen).toMatchObject({ begun: 1, built: 1, sent: 1, gone: 0 }); expect(loader.environment(zone(MILL))).not.toBeNull();
  });
  it('goes on in earnest from where it is if he walks straight in', async () => {
    const { loader, seen } = make(() => true, 200); loader.ahead(MILL); await until(() => seen.steps > 5); const before = seen.steps; expect(before).toBeLessThan(200);
    const shares: number[] = []; await loader.ready(MILL, (v) => { shares.push(v); }); expect(seen).toMatchObject({ begun: 1, built: 1, steps: 200, sent: 1 }); expect(shares.at(-1)).toBe(1); for (let i = 1; i < shares.length; i++) expect(shares[i]!).toBeGreaterThanOrEqual(shares[i - 1]!);
  });
  it('is given back if he turns round at the door, finished or half finished', async () => {
    const done = make(); done.loader.ahead(MILL); await until(() => done.seen.built === 1); done.loader.forget(MILL); expect(done.seen.gone).toBe(1); expect(done.loader.environment(zone(MILL))).toBeNull();
    const half = make(() => true, 400); half.loader.ahead(MILL); await until(() => half.seen.steps > 5); half.loader.forget(MILL); await new Promise((r) => setTimeout(r, 120)); const stopped = half.seen.steps; await new Promise((r) => setTimeout(r, 200)); expect(half.seen.steps).toBe(stopped); expect(half.seen).toMatchObject({ built: 0, sent: 0 });
    // And whoever comes back after all gets it whole.
    await half.loader.ready(MILL, () => {}); expect(half.seen).toMatchObject({ begun: 2, built: 1, sent: 1 });
  });
  it('is not taken from under the feet of somebody who is in it', async () => { const { loader, seen } = make(); loader.ahead(MILL); await loader.ready(MILL, () => {}); loader.settled(MILL); loader.forget(MILL); expect(seen.gone).toBe(0); expect(loader.environment(zone(MILL))).not.toBeNull(); });
  it('waits as long as there is no time for it', async () => { let free = false; const { loader, seen } = make(() => free); loader.ahead(MILL); await new Promise((r) => setTimeout(r, 400)); expect(seen.steps).toBe(0); free = true; await until(() => seen.built === 1); });
  it('takes six milliseconds of a picture and no more', async () => {
    const { loader, seen } = make(() => true, 60); loader.ahead(MILL); await until(() => seen.built === 1);
    // Without a browser a picture is sixteen milliseconds: what lies closer together was one slice.
    let run = 1, most = 1; for (let i = 1; i < seen.slices.length; i++) { run = seen.slices[i]! - seen.slices[i - 1]! < 8 ? run + 1 : 1; most = Math.max(most, run); } expect(most).toBeLessThanOrEqual(8);
  });
  it('stands back for a place somebody is waiting for', async () => { const { loader, seen } = make(() => true, 60); loader.ahead(MILL); await until(() => seen.steps > 3); await loader.ready(LIGHT, () => {}); expect(seen.built).toBe(1); expect(loader.environment(zone(LIGHT))).not.toBeNull(); await until(() => seen.built === 2); });
});
