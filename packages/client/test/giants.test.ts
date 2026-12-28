import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { contHeight, giants, installLand, landInstalled, settleRealm, type Land } from '@frontier/shared';
import { finish } from '../src/steps.ts';
import { flatShape } from '../src/render/env/giants/air.ts';
import { boughSkin, crownOf, FOLIAGE, leafSteps, roofOf } from '../src/render/env/giants/crown.ts';
import { floraSteps } from '../src/render/env/giants/flora.ts';
import { lampLight, lampsOf, runnerSteps } from '../src/render/env/giants/runner.ts';
import { createSkin, type Skin } from '../src/render/env/giants/skin.ts';
import { GRADES, trunkSteps } from '../src/render/env/giants/trunk.ts';

/** On the real ground. The files are read by server code, which the client must not be compiled against. */
const { installRealLand } = await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { installRealLand(): Land };
if (!landInstalled()) installLand(installRealLand());

/** What a giant may weigh, all of her: triangles. One of them stands before somebody at a time. */
const MAY = { near: 350_000, lean: 125_000, far: 62_000, plain: 40_000 } as const;

describe('a giant, drawn', () => {
  beforeAll(() => { settleRealm(); }, 60_000);
  let greens = 0;
  const wood = (f: giants.Form, grade: keyof typeof MAY): Skin => { const s = createSkin(), lamps = lampsOf(f, contHeight); finish(trunkSteps(f, s, GRADES[grade], contHeight, lampLight(lamps))); for (const c of giants.companyOf(f)) finish(trunkSteps(c, s, GRADES[grade], contHeight, () => 0)); if (grade !== 'plain') for (const b of roofOf(f, giants.companyOf(f), 6).boughs) boughSkin(b.list, s, grade === 'near' ? 6 : 3, b.of.giant.season); const green = createSkin(); finish(runnerSteps(f, s, grade === 'lean' ? 'plain' : grade, lamps, green)); if (grade === 'near' || grade === 'lean') finish(floraSteps(f, green, roofOf(f, giants.companyOf(f), 6).gaps, grade === 'lean' ? 0.45 : 1, contHeight, () => 0)); greens = green.faces; return s; };
  /** Room that a skin takes up, by its faces: below nothing if they look inwards. */
  const room = (g: THREE.BufferGeometry, m: THREE.Vector3): number => { const p = g.attributes.position!, i = g.index!, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let v = 0; for (let k = 0; k < i.count; k += 3) { a.fromBufferAttribute(p, i.getX(k)).sub(m); b.fromBufferAttribute(p, i.getX(k + 1)).sub(m); c.fromBufferAttribute(p, i.getX(k + 2)).sub(m); v += a.dot(b.cross(c)) / 6; } return v; };

  it('weighs what she may, near and far, and every corner of her is somewhere', () => {
    for (const f of giants.giantForms()) for (const grade of ['near', 'lean', 'far', 'plain'] as const) {
      const s = wood(f, grade), g = finish(s.build()), { heaps, gaps } = roofOf(f, giants.companyOf(f), 6), leaves = !heaps.length ? null : finish(leafSteps(f, grade === 'plain' ? heaps.filter((h) => h.roof) : heaps, gaps, FOLIAGE[grade]));
      expect(s.faces + greens + (leaves ? leaves.index!.count / 3 : 0), `${f.giant.id} ${grade}`).toBeLessThan(MAY[grade]);
      for (const q of leaves ? [g, leaves] : [g]) for (const name of ['position', 'normal', 'color']) expect((q.attributes[name]!.array as Float32Array).every(Number.isFinite), `${f.giant.id} ${grade} ${name}`).toBe(true);
      expect(g.boundingSphere!.radius).toBeLessThan(f.giant.high);
    }
  });
  it('is looked at from outside', () => { for (const f of giants.giantForms()) { const m = new THREE.Vector3(f.giant.x, f.y, f.giant.z), s = createSkin(); finish(trunkSteps(f, s, { ...GRADES.near, braids: false }, contHeight, () => 0)); expect(room(finish(s.build()), m)).toBeGreaterThan(100_000); const b = createSkin(); boughSkin(crownOf(f).boughs, b, 6, f.giant.season); expect(room(finish(b.build()), m)).toBeGreaterThan(0); } });
  it('has lamps along the way up, and light that falls through where leaves are few', () => {
    const f = giants.giantForms()[0]!, lamps = lampsOf(f, contHeight), { heaps, gaps } = roofOf(f, giants.companyOf(f), 6); expect(lamps.length).toBeGreaterThan(12);
    for (const l of lamps.filter((q) => q.fy < f.runner!.high + 1)) expect(l.y - Math.max(giants.giantFloor(l.x, l.z), contHeight(l.x, l.z))).toBeGreaterThan(2.1);
    expect(gaps.length).toBe(6); expect(flatShape(f, giants.companyOf(f), heaps).index!.count / 3).toBeLessThan(10_000);
  });
});
