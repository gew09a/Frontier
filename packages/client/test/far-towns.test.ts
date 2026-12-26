import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { BOOKS, CELL_M, contHeight, layTown, planOf, takeTown, theLand, townIsLaid, townOf, type HubPlan } from '@frontier/shared';
import { createBuiltView } from '../src/render/env/continent/built.ts';
import { structureFeed, type Built } from '../src/render/env/continent/feed.ts';
import { createModels, type Thing } from '../src/render/env/continent/models.ts';
import { showRealm } from '../src/render/env/continent/realm.ts';
import { streetsNow } from '../src/render/env/continent/streets.ts';
import { createWorkshop } from '../src/render/env/continent/workshop.ts';
import { surfaceOf } from '@frontier/shared/town';
import { forgetTowns } from '../../shared/src/realm/builtTown.ts';

// The land comes from the server's files; its types are not ours.
const { installRealLand } = await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { installRealLand(): void };
const idOf = (h: HubPlan): string => BOOKS.flatMap((b) => [...planOf(b.id)?.places ?? []]).find(([, p]) => p.hub === h)![0];
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });
const nameOf = (b: Built): string => `${b.look ?? b.kind} ${b.x.toFixed(2)} ${b.z.toFixed(2)}`;
let hubs: HubPlan[] = [], hide: () => void = () => { /* nothing yet */ };
const source = () => [...structureFeed.all()].find((s) => s.id === 'realm')!;
const cellsOf = (h: HubPlan): [number, number][] => { const r = h.r + CELL_M, out: [number, number][] = []; for (let i = Math.floor((h.square.x - r) / CELL_M); i <= Math.floor((h.square.x + r) / CELL_M); i++) for (let j = Math.floor((h.square.z - r) / CELL_M); j <= Math.floor((h.square.z + r) / CELL_M); j++) out.push([i, j]); return out; };

describe('towns seen from afar', () => {
  beforeAll(() => { installRealLand(); hide = showRealm(); hubs = BOOKS.flatMap((b) => [...planOf(b.id)?.places.values() ?? []].flatMap((p) => (p.hub?.town ? [p.hub] : []))).slice(0, 6); });
  it('stand at once, from the plan, and nobody works a town out for them', () => {
    expect(hubs.length).toBeGreaterThan(3); let n = 0;
    for (const h of hubs) { expect(townIsLaid(h)).toBe(false); for (const [i, j] of cellsOf(h)) n += source().structures(i, j, true).length; expect(townIsLaid(h), 'nobody has laid it').toBe(false); }
    expect(n).toBeGreaterThan(100); expect(source().rough!(...cellsOf(hubs[0]!)[Math.floor(cellsOf(hubs[0]!).length / 2)]!)).toBe(true);
  });
  it('come over from the helper as bare data and are the same town, and then every house stands where it stood, higher by a kerb at most', () => {
    const h = hubs[0]!, id = idOf(h), all = cellsOf(h), before = new Map(all.map((c) => [c.join(), new Map(source().structures(...c, true).map((b) => [nameOf(b), b]))])); let pieces = 0, houses = 0, more = 0;
    const job = createWorkshop(theLand()).town(id); let s = job.next(); while (!s.done) { pieces++; s = job.next(); } const own = s.value, sent = structuredClone(own);
    forgetTowns(); expect(townIsLaid(h)).toBe(false); takeTown(h, sent); expect(townOf(h)).toBe(sent); expect(sent).toEqual(own);
    const [g, w] = [surfaceOf(sent), surfaceOf(own)], [a, b] = [streetsNow(sent, g), streetsNow(own, w)]; expect(a.children.length).toBeGreaterThan(0);
    for (const [i, m] of a.children.entries()) expect((m as THREE.Mesh).geometry.getAttribute('position').array).toEqual((b.children[i] as THREE.Mesh).geometry.getAttribute('position').array);
    expect(townIsLaid(h)).toBe(true); expect(pieces, 'in pieces').toBeGreaterThan(20);
    for (const c of all) {
      expect(source().rough!(...c)).toBe(false); const now = new Map(source().structures(...c, true).map((b) => [nameOf(b), b])), was = before.get(c.join())!; more += now.size - was.size;
      for (const [k, b] of was) { if (/steps/.test(k)) continue; houses++; const q = now.get(k); expect(q, k).toBeDefined(); if (b.y !== undefined && q!.y !== undefined) expect(Math.abs(q!.y - b.y), k).toBeLessThan(0.5); expect(Math.abs((q!.lift ?? 0) - (b.lift ?? 0)), k).toBeLessThan(0.5); }
    }
    expect(houses).toBeGreaterThan(20); expect(more, 'what lies between the houses').toBeGreaterThan(40);
  });
  it('are not asked for what nobody could see from there, and get it when one comes near enough', () => {
    let asked = 0; const post = { kind: 'well', x: 4832, z: 32, yaw: 0, s: 1, seed: 1 } as Built, models = createModels(), view = createBuiltView(models, () => 0), go = (x: number): number => { view.look(new THREE.Vector3(x, 5, 32)); while (view.work(Infinity)) { /* all of it */ } return [...view.standing].filter((t) => t.x === post.x).length; };
    structureFeed.add({ id: 'test-reach', reach: 900, structures: (cx, cz) => { asked++; return cx === 75 && cz === 0 ? [post] : []; } });
    expect(go(3600)).toBe(0); expect(asked).toBeLessThan(900); expect(go(3900)).toBe(0); expect(go(4500)).toBe(1); structureFeed.remove('test-reach'); view.dispose(); models.dispose();
  });
  it('end up the same whether one has come from afar or was there from the start', () => {
    const h = hubs[1]!, look = (steps: readonly number[]): string[] => {
      const models = createModels(), view = createBuiltView(models, contHeight); models.hush(false);
      for (const d of steps) { view.look(new THREE.Vector3(h.square.x + d, 20, h.square.z)); if (d === 600) { const steps = layTown(h); if (steps) while (!steps.next().done) { /* as the surveyor has it done on the way there */ } view.complete(); } while (view.work(Infinity)) { /* all of it */ } }
      const out = [...view.standing].map((t: Thing) => `${t.key} ${t.x.toFixed(2)} ${t.y.toFixed(3)} ${t.z.toFixed(2)}`).filter((_, i, l) => l.length > i).sort(); view.dispose(); models.dispose(); return out;
    };
    const near = (l: string[]): string[] => l.filter((k) => { const [, x, , z] = k.split(' ').map(Number); return Math.hypot(x! - h.square.x, z! - h.square.z) < 300; });
    expect(townIsLaid(h)).toBe(false); const came = near(look([2000, 1400, 600, 0])), was = near(look([0])); expect(was.length).toBeGreaterThan(200); expect(came).toEqual(was); hide();
  });
});
