import type * as THREE from 'three';
import { AREAS, BRIDGES, BROOK, VALE_ROADS, brookAt, valeHeight, valeRoadDistance } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { SPECIES, createCompany } from '../src/render/env/vale/company.ts';
import { MODELS, dryFor, whoLives } from '../src/render/env/vale/life.ts';
import { TROUT, createTrout } from '../src/render/env/vale/trout.ts';

/** Keeps what the company would draw: who is to be seen, as what, and where. */
function stage() {
  const names = Object.keys(MODELS), ids = Object.fromEntries(names.map((n, i) => [n, i])), all: { on: boolean; model: number; x: number; y: number; z: number }[] = [];
  const mesh = {
    addInstance: (g: number) => all.push({ on: true, model: g, x: 0, y: 0, z: 0 }) - 1, setVisibleAt: (i: number, v: boolean) => { all[i]!.on = v; }, setGeometryIdAt: (i: number, g: number) => { all[i]!.model = g; },
    setMatrixAt: (i: number, m: THREE.Matrix4) => { all[i]!.x = m.elements[12]!; all[i]!.y = m.elements[13]!; all[i]!.z = m.elements[14]!; },
  };
  const company = createCompany(mesh as unknown as THREE.BatchedMesh, ids, { height: valeHeight, who: (x, z) => whoLives(x, z), clear: (x, z, r) => dryFor(x, z, r) && valeRoadDistance(x, z) > 2.5 });
  return { company, near: (x: number, z: number, m: number) => all.filter((b) => b.on && Math.hypot(b.x - x, b.z - z) < m).map((b) => ({ ...b, name: names[b.model]! })) };
}

describe('small animals keep one company', () => {
  it('knows a model for each of them', () => { for (const k of Object.values(SPECIES)) for (const m of [k.still, k.low, k.moving]) expect(MODELS).toHaveProperty(m); });

  it('is there along every road of the vale, and changes with the ground', () => {
    const s = stage(), kinds = new Set<string>(); let t = 0, with_ = 0, all = 0, most = 0;
    for (const road of VALE_ROADS) for (let i = 1; i < road.points.length; i++) {
      // At a run, thirty pictures a second.
      const a = road.points[i - 1]!, b = road.points[i]!, len = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(len / 0.23));
      for (let k = 0; k < n; k++) { t += 1 / 30; s.company.update(1 / 30, t, a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n); }
      const seen = s.near(b.x, b.z, 45); all++; if (seen.length) with_++; most = Math.max(most, seen.length); for (const q of seen) kinds.add(q.name.replace(/Fly|Run|Leap|Peck|Eat/, ''));
    }
    console.log(`company: somebody within 45 m at ${((with_ / all) * 100).toFixed(0)} % of ${all} places, at most ${most}, ${[...kinds].join(' ')}`);
    expect(with_ / all).toBeGreaterThan(0.8); expect(kinds.size).toBeGreaterThan(5); expect(most).toBeLessThan(43);
  });

  it('knows which animals belong to which place, and that birds sleep at night', () => {
    const met = (id: keyof typeof AREAS, night: number): Set<string> => { const { x, z, r } = AREAS[id], out = new Set<string>(); for (let i = 0; i < 90; i++) { const a = i * 2.4, d = 0.6 * r * Math.sqrt((i + 0.5) / 90); for (const s of whoLives(x + Math.sin(a) * d, z + Math.cos(a) * d, night)) out.add(s); } return out; };
    for (const id of Object.keys(AREAS) as (keyof typeof AREAS)[]) { expect(met(id, 0).size, id).toBeGreaterThan(0); for (const s of met(id, 1)) expect(['deer', 'rabbit', 'squirrel', 'frog'], `${id} by night`).toContain(s); }
    expect(met('goldmeadow', 0)).toContain('goose'); expect(met('farshore', 0)).toContain('gull'); expect(met('southwood', 0)).not.toContain('sparrow'); expect(met('stillmere', 1)).toContain('frog');
  });

  it('runs from one\'s feet', () => {
    const s = stage(); let t = 0; const step = (x: number, z: number, n: number): void => { for (let i = 0; i < n; i++) { t += 1 / 30; s.company.update(1 / 30, t, x, z); } };
    step(-60, 200, 90); const one = s.near(-60, 200, 46)[0]!; expect(one).toBeDefined();
    const before = s.near(one.x, one.z, 3).length; step(one.x, one.z, 1); step(one.x, one.z, 75);
    expect(before).toBeGreaterThan(0); expect(s.near(one.x, one.z, 3).filter((b) => b.y < valeHeight(b.x, b.z) + 0.6).length).toBe(0);
  });
});

describe('trout in the Lark', () => {
  const all: { on: boolean; x: number; y: number; z: number }[] = [], mesh = { addInstance: () => all.push({ on: true, x: 0, y: 0, z: 0 }) - 1, setVisibleAt: (i: number, v: boolean) => { all[i]!.on = v; }, setMatrixAt: (i: number, m: THREE.Matrix4) => { all[i]!.x = m.elements[12]!; all[i]!.y = m.elements[13]!; all[i]!.z = m.elements[14]!; } };
  const swim = createTrout(mesh as unknown as THREE.BatchedMesh, 0); let t = 0; const wait = (x: number, z: number, s: number): void => { for (let i = 0; i < s * 60; i++) { t += 1 / 60; swim(1 / 60, t, x, z); } };
  it('stand in the water and nowhere else, wherever one looks into it, and are not there for anybody far away', () => {
    const met = new Set<number>(); let none = 0;
    for (let i = 0; i < BROOK.length; i += 6) { wait(BROOK[i]!.x + 4, BROOK[i]!.z + 4, 0.4); let n = 0; all.forEach((f, k) => { if (!f.on) return; n++; met.add(k); const b = brookAt(f.x, f.z); expect(b.d, `trout ${k}`).toBeLessThan(1.9); expect(f.y).toBeLessThan(b.y - 0.1); /* under a bridge the land means its boards */ if (!BRIDGES.some((q) => Math.hypot(q.x - f.x, q.z - f.z) < 7)) expect(f.y, `trout ${k} at ${f.x.toFixed(0)}, ${f.z.toFixed(0)}`).toBeGreaterThan(valeHeight(f.x, f.z) - 0.05); }); if (!n) none++; }
    expect(met.size).toBe(TROUT); expect(none).toBeLessThan(BROOK.length / 6 / 5); wait(0, -200, 0.1); expect(all.filter((f) => f.on)).toHaveLength(0);
  });
  it('dart away from somebody who wades in, and come back', () => {
    const p = BROOK[Math.floor(BROOK.length / 2)]!; wait(p.x + 12, p.z + 12, 1); const one = all.filter((f) => f.on).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]!, was = { ...one };
    wait(was.x + 0.5, was.z + 0.5, 2); expect(Math.hypot(one.x - was.x, one.z - was.z)).toBeGreaterThan(3); wait(was.x + 14, was.z + 14, 60); expect(Math.hypot(one.x - was.x, one.z - was.z)).toBeLessThan(3);
  });
});
