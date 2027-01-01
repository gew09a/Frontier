import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { PlayerEntity } from '../src/sim/entities.ts';
import type { NodeId, OutpostId, War } from '@frontier/shared/frontline';

/** A place that is shut in: who is counted there and who is seen, what hunger does while people of ours stand on the ring, who holds a post, and that a fort has one way in. World and front have to be named before the first module of the game is loaded. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; process.env.FRONT = '1'; });
const load = async () => ({ s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), build: await import('../src/sim/building.ts'), state: await import('../src/world/frontline/war/state.ts'), death: await import('../src/sim/combat/death.ts'), o: await import('../src/world/frontline/outposts/state.ts') });
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);
const MIN = 60_000;

function game() {
  const world = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone = world.startZone, p: PlayerEntity = m.world.spawnPlayer(zone, 'Orla', 'warrior'); p.god = true; let now = 0; const f = m.state.warIn(zone)!;
  return { zone, p, f, /** `still`: he touches no key. */ step(ms: number, still = false) { for (let t = 0; t < ms; t += 50) { if (!still) p.lastInputAt = now; m.world.tickWorld(world, now += 50); p.outbox.length = 0; for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); } } };
}
describe('a fort', () => {
  it('has one way in: with the gate shut nobody walks in beside it, wherever it lies', () => {
    const { zone, f } = game(), net = m.f.outpostNet(f.plan), c = zone.collision, G = 0.5, R = 44, N = (2 * R) / G + 1, open: string[] = [], free = (x: number, z: number): boolean => { const q = m.s.resolveCollisions(c, x, z, 0.45); return Math.hypot(q.x - x, q.z - z) < 0.02; }; expect(net.keys.length).toBeGreaterThan(40);
    for (const i of net.keys) {
      const d = net.sites[i]!.post!, t = m.f.thingsAt(f.plan, d, { side: 'theirs', level: 16, gone: false, shut: true }), { fire } = m.f.yardOf(f.plan, d, 'theirs'); m.build.putUp(zone, 'try', m.f.builtOf(t.structures, t.clears));
      const at = (k: number): { x: number; z: number } => ({ x: fire.x - R + (k % N) * G, z: fire.z - R + Math.floor(k / N) * G }), been = new Uint8Array(N * N), list: number[] = [], mid = (N * N - 1) / 2; for (const o of [4, -4, 4 * N, -4 * N, 6, -6, 6 * N, -6 * N]) { const q = at(mid + o); if (free(q.x, q.z)) { been[mid + o] = 1; list.push(mid + o); } } expect(list.length, d.id).toBeGreaterThan(0);
      for (const k of list) { const p = at(k); if (Math.hypot(p.x - fire.x, p.z - fire.z) > 39) { open.push(`${d.id} ${d.lie}`); break; } for (const o of [1, -1, N, -N]) { const j = k + o; if (j < 0 || j >= N * N || been[j]) continue; const q = at(j); if (!free(q.x, q.z) || Math.abs(c.height(q.x, q.z) - c.height(p.x, p.z)) > G * m.s.CONTINENT_CLIMB + 0.25 || !free((p.x + q.x) / 2, (p.z + q.z) / 2)) continue; been[j] = 1; list.push(j); } }
      m.build.putUp(zone, 'try', null);
    }
    expect(open).toEqual([]);
  }, 240_000);
});
