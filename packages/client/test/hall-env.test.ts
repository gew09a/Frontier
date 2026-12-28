import { createLiveLamps } from '../src/render/env/dungeon/live.ts';
import { createLightRig } from '../src/render/env/lights.ts';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { DUNGEONS, DUNGEON_IDS, collisionForZone, dungeonZone, groundOf, onSheet, type WireDungeon } from '@frontier/shared';
import { touches } from '../src/render/closed.ts';
import { createDungeon } from '../src/render/env/dungeon/index.ts';
import { roofOver, roofsOf } from '../src/render/env/dungeon/roofs.ts';
import { sightSteps } from '../src/render/env/dungeon/sight.ts';
import { boxOf } from '../src/render/env/dungeon/flat.ts';
import { surfaceUniforms, viewFocus, worldUniforms } from '../src/render/materials/index.ts';
import { LOOKS } from '../src/render/env/dungeon/looks/index.ts';
import { QuickBatch } from '../src/render/env/quickBatch.ts';

describe.each(DUNGEON_IDS)('the building of %s', (id) => {
  const def = DUNGEONS[id], g = groundOf(id);

  it.runIf(!LOOKS[id])('leaves room over everybody\'s head, stairs included', () => {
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

  it.runIf(LOOKS[id])('can be put up as a world without a graphics card, stays inside its budget, and leaves the lens air wherever one stands', () => {
    const env = createDungeon(dungeonZone(def)), start = def.checkpoints[0]!, focus = new THREE.Vector3(start.x, g.height(start.x, start.z), start.z), camera = new THREE.PerspectiveCamera();
    (env.object.userData as { whole(): void }).whole();
    const stone = env.object.getObjectByName('stone') as QuickBatch; expect(stone).toBeInstanceOf(QuickBatch);
    // All that is great lies in one mesh: three million triangles of it, near and far dress together, is as much as a weak machine can keep.
    const pos = stone.geometry.getAttribute('position').array, idx = stone.geometry.index!.count / 3; expect(idx).toBeGreaterThan(200_000); expect(idx).toBeLessThan(4_000_000);
    let lost = 0; for (const v of pos) if (!Number.isFinite(v)) lost++; expect(lost).toBe(0);
    const pools: WireDungeon['pools'] = Object.fromEntries(def.pools.map((p) => { const y = p.levels[p.start]!; return [p.id, { from: y, to: y - 1, start: 1000, end: 2000 }]; }));
    let now = 0; env.setDungeon!({ id, size: 1, startedAt: 0, endedAt: null, open: def.gates.map((q) => q.id), used: [], bosses: {}, checkpoint: start.id, pools }, () => now);
    camera.position.copy(focus).y += 3; for (now = 0; now < 2500; now += 50) env.update(0.05, now / 1000, focus, camera);
    for (const p of def.pools) { const m = env.object.getObjectByName(`water:${p.id}`); if (m) expect(m.position.y).toBeCloseTo(p.levels[p.start]! - 1, 3); }
    // Over every floor, one above the other too, there is room for somebody and for the lens over his shoulder: asked of the rock itself.
    const air = { lo: 0, hi: 0 }, tight = new Map<string, string>(), world = collisionForZone(dungeonZone(def));
    for (const t of g.tiers) for (const f of t.pieces) { const b = boxOf(f.shape); for (const u of [0.25, 0.5, 0.75]) for (const v of [0.25, 0.5, 0.75]) {
      const x = b.x0 + (b.x1 - b.x0) * u, z = b.z0 + (b.z1 - b.z0) * v, at = t.at(x, z); if (!at || ![[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.4, 0.4], [-0.4, 0.4], [0.4, -0.4], [-0.4, -0.4]].every(([a, c]) => t.inside(x + a!, z + c!))) continue;
      // Nobody stands in a pier or a shelf.
      const sx = onSheet(x, t.sheet); if (world.query(sx, z, 0.45).some((c) => touches(c, sx, z, 0.45))) continue;
      focus.set(x, at.y, z); env.update(0, 3, focus); env.closed!(x, z)!.air!(world, x, z, 0.3, air);
      if (air.hi - at.y < 2.3) tight.set(`${t.id}/${at.room.id}`, `${(air.hi - at.y).toFixed(1)} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    } }
    expect(Object.fromEntries(tight)).toEqual({});
    env.dispose(); expect(env.object.parent).toBeNull();
  }, 120_000);

  it.runIf(!LOOKS[id])('can be put up without a graphics card, stays inside its budget, and follows doors and water', () => {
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
    const air = { lo: 0, hi: 0 }; env.closed!(focus.x, focus.z)!.air!(collisionForZone(dungeonZone(def)), focus.x, focus.z, 0.3, air); expect(air.hi - air.lo).toBeGreaterThan(3 - 0.6);
    // Seen from behind, floors, walls and vaults are there too, and dark. And whoever is in a room that is not drawn is not to be drawn either.
    let sides = 0; env.object.traverse((o) => { if (o instanceof THREE.Mesh && /^(floor|walls|roof):/.test(o.name)) { sides++; expect((o.material as THREE.Material).side, o.name).toBe(THREE.DoubleSide); } }); expect(sides).toBeGreaterThan(def.rooms.length * 2);
    for (const r of def.rooms) {
      const s = def.floors.find((f) => f.room === r.id)!.shape, x = s.reduce((n, p) => n + p[0], 0) / s.length, z = s.reduce((n, p) => n + p[1], 0) / s.length, at = g.roomAt(x, z)?.id; if (at === undefined) continue;
      const drawn = env.object.getObjectByName(`walls:${at}`) ?? env.object.getObjectByName(`floor:${at}`); expect(env.sees!(x, z), at).toBe(drawn!.visible);
    }
    env.dispose();
    expect(env.object.parent).toBeNull();
  }, 60_000);
});

describe('whoever stands in the light', () => {
  /** What falls on somebody at z from a ray of daylight at 0: how strong the lamp shines on his chest, and how bright all the rest is. */
  const stand = (z: number, painted: number): { lamp: number; rest: number } => {
    const rig = createLightRig(18), live = createLiveLamps([{ x: 0, y: 1.6, z: 0, r: 0.8, g: 1.1, b: 1.25, reach: 11, flame: 0, room: 'hall' }], (_x, _y, _z, _nx, _ny, _nz, _room, out) => { out[0] = out[1] = out[2] = painted; }, rig);
    for (let t = 0; t < 4; t += 0.05) live.update(0.05, t, 0, 0, z, 'hall', new Set(['hall']));
    const p = live.object.children[0] as THREE.PointLight, d = p.position.distanceTo(new THREE.Vector3(0, 1.2, z)); return { lamp: p.intensity / d ** p.decay, rest: rig.hemi.color.g };
  };
  it('is not burnt white by a lamp that hangs in his chest', () => {
    const far = stand(4, 0.6).lamp; expect(far).toBeGreaterThan(0.5);
    for (const z of [0, 0.3, 1, 1.8, 3]) expect(stand(z, 0.6).lamp, `${z} m`).toBeLessThan(far * 1.1);
    expect(stand(9, 0.6).lamp).toBeLessThan(far * 0.5);
  });
  it('has at least so much light to be seen by, and never so much that steel turns white', () => {
    expect(stand(9, 0.05).rest).toBeGreaterThan(0.45); expect(stand(9, 2.4).rest).toBeLessThan(0.75); expect(stand(9, 2.4).rest).toBeGreaterThan(stand(9, 0.8).rest);
  });
});

it.each(DUNGEON_IDS)('%s, built ahead and thrown away again, leaves the picture of whoever is outside as it is', (id) => {
  const shared = () => JSON.stringify([worldUniforms.uHaze.value, worldUniforms.uHazeSun.value, worldUniforms.uFogNorth.value, worldUniforms.uWind.value, surfaceUniforms.uWet.value, viewFocus.on]);
  worldUniforms.uHaze.value.set(0.1, 0.2, 0.3, 0.4); surfaceUniforms.uWet.value = 0.77; viewFocus.on = true; const was = shared();
  createDungeon(dungeonZone(DUNGEONS[id])).dispose(); expect(shared()).toBe(was); worldUniforms.uHaze.value.set(0, 0, 0, 0); surfaceUniforms.uWet.value = 0.6; viewFocus.on = false;
}, 120_000);
