import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { DUNGEONS, DUNGEON_IDS, dungeonZone, groundOf, type WireDungeon } from '@frontier/shared';
import { createDungeon } from '../src/render/env/dungeon/index.ts';
import { roofOver, roofsOf } from '../src/render/env/dungeon/roofs.ts';
import { sightSteps } from '../src/render/env/dungeon/sight.ts';

describe.each(DUNGEON_IDS)('the building of %s', (id) => {
  const def = DUNGEONS[id], g = groundOf(id);

  it('leaves room over everybody\'s head, stairs included', () => {
    const roofs = roofsOf(def);
    for (const f of def.floors) {
      const [ax, az] = f.shape[0]!, [bx, bz] = f.shape[2]!;
      for (const s of [0.12, 0.3, 0.5, 0.7, 0.88]) for (const t of [0.12, 0.3, 0.5, 0.7, 0.88]) {
        const x = ax + (bx - ax) * s, z = az + (bz - az) * t;
        if (!g.inside(x, z)) continue;
        const roof = roofOver(roofs, x, z);
        if (roof) expect(roof.height(x, z) - g.height(x, z), `${f.room} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(2.1);
      }
    }
  });

  it('knows which rooms see each other: neighbours always, never one way only', () => {
    const steps = sightSteps(def, g);
    let step = steps.next();
    while (!step.done) step = steps.next();
    const sees = step.value;
    for (const r of def.rooms) { expect(sees.get(r.id)!.has(r.id)).toBe(true); for (const o of sees.get(r.id)!) expect(sees.get(o)!.has(r.id), `${o} and ${r.id}`).toBe(true); }
  });

  it('can be put up without a graphics card, stays inside its budget, and follows doors and water', () => {
    const env = createDungeon(dungeonZone(def)), focus = new THREE.Vector3(def.checkpoints[0]!.x, 0, def.checkpoints[0]!.z);
    let stone = 0;
    env.object.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const geo = o.geometry as THREE.BufferGeometry, pos = geo.getAttribute('position') as THREE.BufferAttribute | undefined;
      if (/^(floor|walls|roof):/.test(o.name)) stone += geo.index!.count / 3;
      if (pos && !(o instanceof THREE.BatchedMesh)) for (const v of pos.array) if (!Number.isFinite(v)) throw new Error(`${o.name || o.type} has a corner nowhere`);
      const col = geo.getAttribute('color') as THREE.BufferAttribute | undefined;
      if (col && /^(floor|walls|roof):/.test(o.name)) { let bright = 0; for (const v of col.array) bright = Math.max(bright, v); expect(bright, o.name).toBeGreaterThan(0.02); expect(bright, o.name).toBeLessThan(4); }
    });
    expect(stone).toBeGreaterThan(5000);
    expect(stone).toBeLessThan(220_000);
    const pools: WireDungeon['pools'] = Object.fromEntries(def.pools.map((p) => { const y = p.levels[p.start]!; return [p.id, { from: y, to: y - 1, start: 1000, end: 2000 }]; }));
    let now = 0;
    env.setDungeon!({ id, size: 1, startedAt: 0, endedAt: null, open: def.gates.map((q) => q.id), used: [], bosses: {}, checkpoint: def.checkpoints[0]!.id, pools }, () => now);
    const camera = new THREE.PerspectiveCamera(); camera.position.copy(focus);
    for (now = 0; now < 2500; now += 50) env.update(0.05, now / 1000, focus, camera);
    for (const p of def.pools) { const m = env.object.getObjectByName(`water:${p.id}`)!; expect(m.position.y).toBeCloseTo(p.levels[p.start]! - 1, 3); }
    expect(env.ceiling!(focus.x, focus.z)).toBeGreaterThan(3);
    env.dispose();
    expect(env.object.parent).toBeNull();
  }, 60_000);
});
