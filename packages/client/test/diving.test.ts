import { describe, expect, it } from 'vitest';
import { BRIARVALE, CONTINENT, DIVING, ON_FOOT, SWIMMING, collisionForZone, installLand, landInstalled, mulberry32, waterAt, type CollisionWorld, type Land, type SelfMove, type WireCommand, type ZoneDef } from '@frontier/shared';
import { Prediction } from '../src/net/Prediction.ts';
import { FakeServer, pipe } from './helpers.ts';

const { readLand } = await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { readLand(): Land };
if (!landInstalled()) installLand(readLand());
/** Exactly what the wire leaves of a number. */
const wire = (v: number): number => Math.round(v * 1e5) / 1e5;

/** `minutes` of somebody who has no plan: down, up, along the bed, under the jetties, out and in again, now and then a dash. */
function swim(zone: ZoneDef, at: { x: number; z: number }, frames: number, seed: number, minutes: number): { worst: number; seen: number; under: number; above: number; dry: number; deepest: number; dashes: number } {
  const here: CollisionWorld = collisionForZone(zone), there: CollisionWorld = collisionForZone(zone), client = new Prediction(here, at.x, at.z, 0), server = new FakeServer(at.x, at.z, 0, there), rng = mulberry32(seed);
  server.round = wire;
  const out = { worst: 0, seen: 0, under: 0, above: 0, dry: 0, deepest: 0, dashes: 0 };
  const up = pipe<WireCommand[]>(frames, (c) => server.input(c)), down = pipe<SelfMove>(frames, (m) => { const off = client.reconcile(m); if (off > 0.03) out.seen++; out.worst = Math.max(out.worst, off); });
  let mx = 0, mz = 0, my = 0, req = 0;
  for (let n = 0; n < 3600 * minutes; n++) {
    const s = client.state;
    if (n % 45 === 0) {
      // Not too far from where it began: that is where the water is.
      const home = Math.atan2(at.x - s.x, at.z - s.z), a = Math.hypot(at.x - s.x, at.z - s.z) > 32 ? home : rng() * 6.28, p = Math.max(-1, Math.min(1, rng() * 2.6 - 1.4));
      mx = Math.sin(a) * (1 - Math.abs(p) * 0.8); mz = Math.cos(a) * (1 - Math.abs(p) * 0.8); my = rng() < 0.15 ? 0 : p; if (rng() < 0.12) mx = mz = my = 0;
    }
    client.step(mx, mz, Math.atan2(mx, mz), rng() < 0.01, my);
    if (rng() < 0.002 && !client.dashing) { const p = { dx: Math.sin(n), dz: Math.cos(n), distance: 9, seconds: 0.42, hop: 4.6 }; client.dash(++req, p); client.confirmDash(req); server.dash(client.seq, p); out.dashes++; }
    if (s.mode === DIVING) { out.under++; out.deepest = Math.max(out.deepest, (waterOf(here, s.x, s.z) ?? s.y) - s.y); } else if (s.mode === SWIMMING) out.above++; else if (s.mode === ON_FOOT) out.dry++;
    if (client.unsent >= 2) up.send(client.takeBatch());
    up.frame(); if (n % 3 === 2) { server.tick(); down.send(server.move()); } down.frame();
  }
  return out;
}
const waterOf = (w: CollisionWorld, x: number, z: number): number | null => (w.under ?? { water: w.water! }).water(x, z)?.level ?? null;

describe('prediction in the water', () => {
  // `frames` in each direction: 0, 33, 60, 100 ms each way.
  for (const frames of [0, 2, 4, 6]) it(`Stillmere's lake, ${Math.round((frames * 1000) / 60)} ms each way: nobody sees a correction`, () => {
    const all = [[214, 60], [194, 66], [232, 40], [226, 24]].map(([x, z], i) => swim(BRIARVALE, { x: x!, z: z! }, frames, 40 + i + frames * 7, 2.5));
    for (const r of all) { expect(r.worst, JSON.stringify(r)).toBeLessThan(0.05); expect(r.seen).toBe(0); }
    const sum = (f: (r: (typeof all)[number]) => number): number => all.reduce((a, r) => a + f(r), 0);
    console.log(`${frames}: under ${(sum((r) => r.under) / 3600).toFixed(1)} min, on top ${(sum((r) => r.above) / 3600).toFixed(1)}, dry ${(sum((r) => r.dry) / 3600).toFixed(1)}, ${sum((r) => r.dashes)} dashes, down to ${Math.max(...all.map((r) => r.deepest)).toFixed(1)} m, worst ${(Math.max(...all.map((r) => r.worst)) * 1000).toFixed(3)} mm`);
    expect(sum((r) => r.under)).toBeGreaterThan(9000); expect(sum((r) => r.above)).toBeGreaterThan(1500); expect(sum((r) => r.dry)).toBeGreaterThan(300);
  }, 200_000);

  it('rivers with a current and the sea, at 0 and 120 ms', () => {
    const spots: { x: number; z: number; kind: string }[] = [];
    for (let x = -4300; x < 4400; x += 61) for (let z = -4300; z < 4400; z += 67) { const w = waterAt(x, z); if (w && w.kind !== 'lava' && w.depth > (w.kind === 'river' ? 2.4 : 5) && spots.filter((s) => s.kind === w.kind).length < 3) spots.push({ x, z, kind: w.kind }); }
    let worst = 0, under = 0;
    for (const [i, s] of spots.entries()) { const r = swim(CONTINENT, s, i % 2 === 0 ? 0 : 7, 900 + i, 1); worst = Math.max(worst, r.worst); under += r.under; expect(r.worst, `${s.kind} at ${s.x}, ${s.z}`).toBeLessThan(0.2); expect(r.seen, `${s.kind} at ${s.x}, ${s.z}`).toBeLessThanOrEqual(1); }
    console.log(`${spots.map((s) => s.kind).join(', ')}: ${(under / 3600).toFixed(1)} min under, worst ${(worst * 1000).toFixed(3)} mm`);
    expect(new Set(spots.map((s) => s.kind)).size).toBeGreaterThan(1); expect(under).toBeGreaterThan(5000);
  }, 300_000);
});
