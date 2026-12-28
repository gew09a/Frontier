import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { contHeight, giants, installLand, landInstalled, settleRealm, type Land } from '@frontier/shared';
import { finish } from '../src/steps.ts';
import { flatShape, gapsOf } from '../src/render/env/giants/air.ts';
import { boughSkin, crownOf, FOLIAGE, leafSteps } from '../src/render/env/giants/crown.ts';
import { lampLight, lampsOf, runnerSteps } from '../src/render/env/giants/runner.ts';
import { createSkin, type Skin } from '../src/render/env/giants/skin.ts';
import { GRADES, trunkSteps } from '../src/render/env/giants/trunk.ts';

/** On the real ground. The files are read by server code, which the client must not be compiled against. */
const { installRealLand } = await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { installRealLand(): Land };
if (!landInstalled()) installLand(installRealLand());

/** What a giant may weigh, all of her: triangles. One of them stands before somebody at a time. */
const MAY = { near: 180_000, lean: 50_000, far: 34_000, plain: 20_000 } as const;

describe('a giant, drawn', () => {
  beforeAll(() => { settleRealm(); }, 60_000);
  const wood = (f: giants.Form, grade: keyof typeof MAY): Skin => { const s = createSkin(), lamps = lampsOf(f, contHeight); finish(trunkSteps(f, s, GRADES[grade], contHeight, lampLight(lamps))); boughSkin(crownOf(f).boughs, s, grade === 'near' ? 6 : 3, f.giant.season); finish(runnerSteps(f, s, grade === 'lean' ? 'plain' : grade, lamps)); return s; };
  /** Room that a skin takes up, by its faces: below nothing if they look inwards. */
  const room = (g: THREE.BufferGeometry, m: THREE.Vector3): number => { const p = g.attributes.position!, i = g.index!, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let v = 0; for (let k = 0; k < i.count; k += 3) { a.fromBufferAttribute(p, i.getX(k)).sub(m); b.fromBufferAttribute(p, i.getX(k + 1)).sub(m); c.fromBufferAttribute(p, i.getX(k + 2)).sub(m); v += a.dot(b.cross(c)) / 6; } return v; };

  it('weighs what she may, near and far, and every corner of her is somewhere', () => {
    for (const f of giants.giantForms()) for (const grade of ['near', 'lean', 'far', 'plain'] as const) {
      const s = wood(f, grade), g = finish(s.build()), heaps = crownOf(f).heaps, leaves = grade === 'plain' || !heaps.length ? null : finish(leafSteps(f, heaps, FOLIAGE[grade]));
      expect(s.faces + (leaves ? leaves.index!.count / 3 : 0), `${f.giant.id} ${grade}`).toBeLessThan(MAY[grade]);
      for (const q of leaves ? [g, leaves] : [g]) for (const name of ['position', 'normal', 'color']) expect((q.attributes[name]!.array as Float32Array).every(Number.isFinite), `${f.giant.id} ${grade} ${name}`).toBe(true);
      expect(g.boundingSphere!.radius).toBeLessThan(f.giant.high);
    }
  });
  it('is looked at from outside', () => { for (const f of giants.giantForms()) { const m = new THREE.Vector3(f.giant.x, f.y, f.giant.z), s = createSkin(); finish(trunkSteps(f, s, { ...GRADES.near, braids: false }, contHeight, () => 0)); expect(room(finish(s.build()), m)).toBeGreaterThan(100_000); const b = createSkin(); boughSkin(crownOf(f).boughs, b, 6, f.giant.season); expect(room(finish(b.build()), m)).toBeGreaterThan(0); } });
  it('has lamps along the way up, and light that falls through where leaves are few', () => {
    const f = giants.giantForms()[0]!, lamps = lampsOf(f, contHeight), { heaps } = crownOf(f); expect(lamps.length).toBeGreaterThan(12);
    for (const l of lamps.filter((q) => q.fy < f.runner!.high + 1)) expect(l.y - Math.max(giants.giantFloor(l.x, l.z), contHeight(l.x, l.z))).toBeGreaterThan(2.1);
    expect(gapsOf(f, heaps, 6).length).toBe(6); expect(flatShape(f, heaps).index!.count / 3).toBeLessThan(4000);
  });
});
