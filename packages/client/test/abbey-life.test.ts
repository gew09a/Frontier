import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { groundOf } from '@frontier/shared';
import { CHIMNEYS, createAbbeyLife } from '../src/render/env/dungeon/looks/abbeyLife.ts';
import { keelOver } from '../src/render/env/dungeon/world/keel.ts';

/** What goes on in the valley by itself: nobody walks into it, nothing of it hangs in the air, and it leaves when it should. */
const g = groundOf('drowned_abbey'), ground = g.tiers[0]!;
describe('life in the valley', () => {
  it('a boat goes over now and then, from bank to bank, never over the church', () => {
    let on = 0; for (let now = 0; now < 74_000 * 8; now += 500) { const k = keelOver(now); if (!k) continue; on++; expect(Math.hypot(k.x - 22, k.z + 88)).toBeGreaterThan(60); }
    expect(on * 0.5).toBeGreaterThan(200); expect(on * 0.5).toBeLessThan(340);
  });
  it('faces are at windows over the street, and go when one comes near or the bell rings; snails keep to the ground', () => {
    const life = createAbbeyLife(g), faces = life.object.children.filter((c) => c instanceof THREE.Mesh && (c.material as THREE.Material).type === 'ShaderMaterial' && c.name !== 'brook') as THREE.Mesh[], eye = new THREE.Vector3();
    expect(faces.length).toBeGreaterThan(4); expect(CHIMNEYS.length).toBeGreaterThan(8);
    let seen = 0; const spots: string[] = [];
    for (const f of faces) {
      const nx = Math.sin(f.rotation.y), nz = Math.cos(f.rotation.y), look = (d: number, from: number): boolean => { eye.set(f.position.x + nx * d, f.position.y - 2, f.position.z + nz * d); for (let i = 0; i < 400; i++) life.update(0.1, from + i * 100, null, eye); return f.visible; };
      const under = ground.at(f.position.x + nx * 2.5, f.position.z + nz * 2.5); if (under) expect(f.position.y - under.y).toBeGreaterThan(2.2);
      let any = false; for (let t = 0; t < 31_000 && !any; t += 6000) any = look(15, t); if (any) seen++;
      expect(look(4, 60_000), 'nobody looks one in the eye').toBe(false); spots.push(`${f.position.x.toFixed(1)},${f.position.z.toFixed(1)},${f.position.y.toFixed(1)} yaw ${((Math.atan2(-nx, -nz) * 180) / Math.PI).toFixed(0)} from ${(f.position.x + nx * 13).toFixed(1)},${(f.position.z + nz * 13).toFixed(1)}`);
    }
    expect(seen).toBe(faces.length);
    const snails: string[] = []; for (let x = -80; x < 10; x += 15) { eye.set(x, 25, 105); life.update(0.1, 5000, null, eye); for (let i = 0; i < 25; i++) life.update(0.1, 5000, null, eye); for (const m of life.object.children) if (m instanceof THREE.Mesh && m.scale.x > 1.1 && m.visible && !faces.includes(m)) { expect(m.position.y - ground.height(m.position.x, m.position.z)).toBeLessThan(0.02); snails.push(`${m.position.x.toFixed(1)},${m.position.z.toFixed(1)}`); } }
    expect(snails.length).toBeGreaterThan(20); console.log(spots.join(' | ')); console.log(snails.slice(0, 40).join(' '));
    life.dispose();
  });
});
