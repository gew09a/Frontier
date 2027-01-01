import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FIELD, FIELD_RIM, PIT } from '@frontier/shared/proving';
import { environmentOf } from '../src/render/env/index.ts';
import { fieldLayout, fieldSteps, rimDistance } from '../src/render/env/proving/field.ts';
import { pitLayout } from '../src/render/env/proving/pit.ts';
import { finish } from '../src/steps.ts';

const env = finish(fieldSteps(FIELD)), rim = rimDistance();
const points = (name: string): THREE.BufferAttribute => (env.object.getObjectByName(name) as THREE.Mesh).geometry.getAttribute('position') as THREE.BufferAttribute;
/** How far outside the nearest box of the field a place is; 0 in one. */
const beside = (x: number, z: number, h = 0): number => Math.min(...FIELD.colliders.filter((c) => c.h >= h).map((c) => {
  if (c.k !== 'box') return Infinity;
  const dx = x - c.x, dz = z - c.z, cos = Math.cos(c.yaw), sin = Math.sin(c.yaw);
  return Math.hypot(Math.max(0, Math.abs(dx * cos - dz * sin) - c.hx), Math.max(0, Math.abs(dx * sin + dz * cos) - c.hz));
}));
function cost(object: THREE.Object3D): { triangles: number; calls: number } {
  const out = { triangles: 0, calls: 0 };
  object.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; const g = o.geometry as THREE.BufferGeometry, n = o instanceof THREE.InstancedMesh ? o.count : 1; if (n > 0) { out.calls++; out.triangles += (n * (g.index?.count ?? g.getAttribute('position').count)) / 3; } });
  return out;
}

describe('how the field looks', () => {
  it('has a rim that bends one way only, and knows its inside from its outside', () => {
    for (const p of FIELD_RIM) expect(Math.abs(rim(p.x, p.z))).toBeLessThan(1e-6);
    expect(rim(0, 0)).toBeLessThan(-30); expect(rim(0, 60)).toBeGreaterThan(10);
  });
  it('shows nothing solid inside that one could walk through', () => {
    const p = points('props'), wrong: string[] = [];
    // What hangs above the wall is out of everybody's reach.
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (rim(x, z) < 0 && y < 4.9 && beside(x, z, y - 0.1) > 0.3) wrong.push(`${x.toFixed(1)} ${y.toFixed(1)} ${z.toFixed(1)}`); }
    expect(wrong.slice(0, 5)).toEqual([]);
  });
  it('draws a wall, as high as it is, along every metre of every collider', () => {
    // From just over its top straight down: there it has to end, neither lower nor higher.
    const props = env.object.getObjectByName('props') as THREE.Mesh, ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0); ray.far = 1;
    for (const c of FIELD.colliders) {
      if (c.k !== 'box') throw new Error('a wall is a box');
      for (let t = 0.4 - c.hx; t < c.hx; t += 1.5) for (const side of [-0.7, 0, 0.7]) {
        const along = Math.cos(c.yaw), x = c.x + along * t + Math.sin(c.yaw) * side * c.hz, z = c.z - Math.sin(c.yaw) * t + along * side * c.hz;
        ray.set(new THREE.Vector3(x, c.h + 0.12, z), down);
        const top = ray.intersectObject(props)[0]?.point.y ?? 0;
        expect(Math.abs(top - c.h), `${c.tag} at ${x.toFixed(1)} ${z.toFixed(1)}`).toBeLessThan(0.1);
      }
    }
  });
  it('is level up to the wall', () => {
    const p = points('terrain'), layout = fieldLayout(FIELD);
    for (let i = 0; i < p.count; i++) if (rim(p.getX(i), p.getZ(i)) < 0.6) expect(p.getY(i)).toBe(0);
    for (const q of FIELD_RIM) expect(layout.height(q.x * 0.98, q.z * 0.98)).toBe(0);
  });
  it('keeps the floor dull and even where warnings are drawn', () => {
    const layout = fieldLayout(FIELD), c = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 }; let min = 1, max = 0;
    for (let x = -50; x <= 50; x += 2) for (let z = -38; z <= 38; z += 2) {
      if (rim(x, z) > -7) continue;
      layout.tone(x, z, 0, 0, c); c.getHSL(hsl, THREE.SRGBColorSpace); min = Math.min(min, hsl.l); max = Math.max(max, hsl.l); expect(hsl.s).toBeLessThan(0.25);
      expect(layout.grass(x, z)).toBe(0);
    }
    expect(max - min).toBeLessThan(0.16);
  });
  it('costs no more than the pit, with as many draws', () => {
    const field = cost(env.object), pit = cost(environmentOf(PIT, pitLayout(PIT)).object);
    expect(field.calls).toBeLessThanOrEqual(pit.calls); expect(field.triangles).toBeLessThan(pit.triangles * 1.25);
  });
});
