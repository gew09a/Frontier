import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import c from '../src/preview/concept/zones/floating_mountains.ts';
it('p', async () => {
  const L: string[] = [], t0 = Date.now(), list = await c.shots.two!.own!.build!({ ground: () => 0, shot: 'two', eye: c.shots.two!, put: (u, x, y, z) => { if (z < 60) L.push(`${u} ${x.toFixed(1)} ${y.toFixed(1)} ${z.toFixed(1)}`); } }); L.push(`built ${Date.now() - t0} ms, ${list.length}`);
  list.forEach((o, i) => { const m = o as THREE.Mesh, p = m.geometry?.getAttribute('position'); if (!p || o instanceof THREE.InstancedMesh) return; let n = 0, hi = -1e9; for (let k = 0; k < p.count; k++) { const x = p.getX(k) + m.position.x, y = p.getY(k) + m.position.y, z = p.getZ(k) + m.position.z; if (z > -8 && z < 20 && Math.abs(x - 2) < 8 && y > 300) { n++; hi = Math.max(hi, y); } } if (n) L.push(`${i} ${(m.material as THREE.Material).name} n${n} ${hi.toFixed(2)} of ${p.count}`); });
  writeFileSync('/tmp/w-logs/concept/b/probe.txt', L.join('\n'));
}, 200000);
