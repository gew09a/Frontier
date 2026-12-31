import * as THREE from 'three';
import { WONDER_KINDS } from '../../shared/src/realm/wonders/kinds.ts';
import { describe, expect, it } from 'vitest';
import {
  AREAS, BRIARVALE, FOOTPRINTS, LAKE, QUARRY, TOWN, VALE_FIELD, VALE_STRUCTURES, WATER_Y, lakeAt, valeHeight, valeLand, valeRoadDistance, valeScatter, type ScatterKind, type StructureKind,
  FIND_FOOTPRINTS, HOST_FOOTPRINTS, PLACE_FOOTPRINTS,
} from '@frontier/shared';
import { groundTypeIn } from '../src/render/env/frontier/ground.ts';
import { kitSteps } from '../src/render/env/frontier/batch.ts';
import { groundMeshSteps } from '../src/render/env/frontier/groundMesh.ts';
import { propGeometry } from '../src/render/env/kit/prop.ts';
import { FRONTIER_KINDS, KIT, structureScale, type KitId } from '../src/render/env/kit/structures.ts';
import { drawnAs, valeKinds, valeSteps, type ValeEnvironment } from '../src/render/env/vale/index.ts';
import { landSteps } from '../src/render/env/vale/land.ts';
import { MOOD_COUNT, moodShares } from '../src/render/env/vale/mood.ts';
import { SHEET, waterGeometry } from '../src/render/env/vale/water.ts';
import { finish } from '../src/steps.ts';

const SCATTER: readonly ScatterKind[] = ['tree', 'pine', 'deadtree', 'boulder', 'obsidian', 'oak', 'beech', 'fir', 'snag', 'birch', 'willow', 'webtree'];
const STRUCTURES = Object.keys(FOOTPRINTS) as StructureKind[], VALE_ONLY = STRUCTURES.filter((k) => !FRONTIER_KINDS.includes(k));

/** How far a model reaches between knee and head, where one bumps into it. */
function reach(g: THREE.BufferGeometry, from = 0.25, to = 1.5): { x: number; z: number; r: number } {
  const p = g.getAttribute('position'), idx = g.index!.array, out = { x: 0, z: 0, r: 0 };
  for (let t = 0; t < idx.length; t += 3) {
    const v = [0, 1, 2].map((k) => idx[t + k]!), ys = v.map((i) => p.getY(i));
    if (Math.max(...ys) < from || Math.min(...ys) > to) continue;
    // A tall post has its corners far over and under this height: there it is measured where it is cut through at the hip.
    for (const [i, j] of [[v[0]!, v[1]!], [v[1]!, v[2]!], [v[2]!, v[0]!]] as const) { const a = p.getY(i) - 1, b = p.getY(j) - 1; if (a * b >= 0) continue; const f = a / (a - b), x = p.getX(i) + (p.getX(j) - p.getX(i)) * f, z = p.getZ(i) + (p.getZ(j) - p.getZ(i)) * f; out.x = Math.max(out.x, Math.abs(x)); out.z = Math.max(out.z, Math.abs(z)); out.r = Math.max(out.r, Math.hypot(x, z)); }
    for (const i of v) if (p.getY(i) >= -0.6 && p.getY(i) <= to + 1.2) { out.x = Math.max(out.x, Math.abs(p.getX(i))); out.z = Math.max(out.z, Math.abs(p.getZ(i))); out.r = Math.max(out.r, Math.hypot(p.getX(i), p.getZ(i))); }
  }
  return out;
}

describe('the building kit', () => {
  it('has a near and a far model for everything that can stand anywhere', () => {
    for (const k of [...STRUCTURES, ...SCATTER]) {
      // Only something to run into (realm/wonders/limbs.ts).
      if (k === 'limb') continue;
      const e = KIT[k];
      expect(e, k).toBeDefined();
      for (let v = 0; v < e.variants; v++) {
        const near = propGeometry(e.build(v, 0)).index!.count, far = propGeometry(e.build(v, 1)).index!.count;
        expect(near, `${k}:${v} near`).toBeGreaterThan(0); expect(far, `${k}:${v} far`).toBeGreaterThan(0);
        expect(far, `${k}:${v} is no cheaper from afar`).toBeLessThanOrEqual(near);
      }
    }
  });

  it('keeps what stands in Briarvale about as big as what one bumps into', () => {
    // Steps, eaves, branches and stakes may stick out a little; a wall may not end a metre before its collider does.
    // Arms over one's head, and threads that give way, are not in anybody's path.
    const AIRY: ReadonlySet<StructureKind> = new Set(['signpost', 'scarecrow', 'cocoon']);
    // A fallen roof lies around its chimney, knee high; one steps over it.
    const STREWN: ReadonlySet<StructureKind> = new Set(['chimney_stack']);
    // Shafts, ropes, awnings, branches, roots and what lies about: one walks through, over or under them. The body itself is what stops one. (One walks up the temple: server/test/frontReign.test.ts does.)
    const TRAILING: ReadonlySet<StructureKind> = new Set(['refuge_half_tent', 'refuge_wall', 'refuge_saw', 'refuge_kitchen', 'refuge_pen', 'refuge_bell', 'refuge_names', 'refuge_saved', 'refuge_house_1', 'refuge_house_2', 'refuge_house_3', 'refuge_house_4', 'ours_bank', 'ours_abatis', 'ours_spikes', 'ours_wagon', 'vhar_temple', 'vhar_temple_cold', 'vhar_stakes', 'field_barricade', 'field_stakes', 'field_half_palisade', 'field_stumps', 'unlit_tree', 'boring_bar', 'great_stump', 'barrel_stack', 'heart_oak', 'oak_tower', 'named_tree', 'long_table', 'bramble', 'dug_pit', 'fallen_oak', 'tithe_scale', 'tithe_desk', 'drawn_clamp', 'pay_wagon', 'cage_wagon', 'cut_face', 'stone_sled', 'web_veil', 'silk_shroud', 'ferry_post', 'hull_house', 'sash_mast', 'grave_light', 'war_table', 'drying_sail', 'topiary', 'ogre_table', 'hay_cover', 'harvest_wagon', 'mill_wheel', 'reed_bittern', 'sunk_coach', 'root_plate', 'sunk_house', 'lantern_tree', 'great_bell', 'sluice']);
    for (const k of VALE_ONLY) {
      // The large things in the middles of places have a test of their own for this, limbs and all (wonder-models.test.ts).
      if (k in WONDER_KINDS) continue;
      const f = FOOTPRINTS[k], loose = TRAILING.has(k) ? 12 : /* Props and stakes lean out of our own line, ropes and shafts out of the camp. */ /^(ours|refuge)_/.test(k) ? 0.4 : 0;
      // The continent's places are measured in places.test.ts, where their rubble is.
      if (f.k === 'none' || f.k === 'gate' || k in PLACE_FOOTPRINTS || k in HOST_FOOTPRINTS || k in FIND_FOOTPRINTS || k === 'crane' || k === 'silk_tree') continue; // A crane's jib is four metres up; a silk tree's threads are pegged out all round it.
      for (let v = 0; v < KIT[k].variants; v++) {
        const m = reach(propGeometry(KIT[k].build(v, 0))), name = `${k}:${v}`;
        if (f.k === 'box') {
          expect(m.x, `${name} too wide`).toBeLessThan(f.hx + 0.75 + loose); expect(m.z, `${name} too deep`).toBeLessThan(f.hz + 1.0 + loose);
          expect(m.x, `${name} too narrow`).toBeGreaterThan(f.hx * 0.72 - 0.15); expect(m.z, `${name} too shallow`).toBeGreaterThan(f.hz * 0.6 - 0.15);
        } else {
          expect(m.r, `${name} too wide`).toBeLessThan(f.r * 1.35 + (STREWN.has(k) ? 1.8 : AIRY.has(k) ? 1.1 : 0.5) + loose); expect(m.r, `${name} too narrow`).toBeGreaterThan(f.r * 0.55 - 0.1);
        }
      }
    }
  });

  it('leaves gates open as wide as they are to walk through', () => {
    const f = FOOTPRINTS.castle_gate, g = propGeometry(KIT.castle_gate.build(0, 0)), p = g.getAttribute('position');
    if (f.k !== 'gate') throw new Error('not a gate');
    let clear = Infinity;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5 && p.getY(i) < 2.6 && Math.abs(p.getZ(i)) < f.hz) clear = Math.min(clear, Math.abs(p.getX(i)));
    expect(clear).toBeGreaterThan(f.open * 0.8);
  });

  it('keeps the boughs of old trees above the camera', () => {
    const low = Math.min(...valeScatter().filter((p) => p.kind === 'oak').map((p) => p.s));
    for (const [k, least] of [['oak', 5], ['beech', 5.5], ['fir', 5], ['birch', 6], ['snag', 5], ['willow', 3.5]] as const) for (let v = 0; v < KIT[k].variants; v++) {
      const g = propGeometry(KIT[k].build(v, 0)), p = g.getAttribute('position');
      let y = Infinity;
      // What is lower than a man's chest is roots, earth and grass at its foot.
      for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) > 2.2 && p.getY(i) > 1.4) y = Math.min(y, p.getY(i) * low);
      expect(y, `${k}:${v}`).toBeGreaterThan(least);
    }
  });

  it('makes each zone pay for its own models only', () => {
    const vale = valeKinds(), built = [...finish(kitSteps(['fence', 'oak'])).keys()];
    expect(new Set(built.map((k) => k.split(':')[0]))).toEqual(new Set(['fence', 'oak']));
    for (const k of ['cinder_citadel', 'dark_keep', 'metro_wall', 'grand_spire'] as const) { expect(vale).not.toContain(k); expect(FRONTIER_KINDS).toContain(k); }
    for (const k of ['inn_open', 'mage_base', 'castle_wall', 'webtree'] as const) { expect(vale).toContain(k); expect(FRONTIER_KINDS as readonly KitId[]).not.toContain(k); }
    for (const s of VALE_STRUCTURES) expect(vale).toContain(drawnAs(s));
    for (const p of valeScatter()) expect(vale).toContain(p.kind);
  });

  it('stretches boxes only along their length', () => {
    const out = { x: 0, y: 0, z: 0 };
    structureScale({ kind: 'castle_wall', x: 0, z: 0, yaw: 0, s: 1.1, seed: 0 }, out); expect(out).toEqual({ x: 1.1, y: 1, z: 1 });
    structureScale({ kind: 'cliff', x: 0, z: 0, yaw: 0, s: 1.2, seed: 0 }, out); expect(out).toEqual({ x: 1.2, y: 1.2, z: 1.2 });
  });
});

describe('the land of Briarvale', () => {
  const cover = finish(landSteps());

  it('is drawn exactly where feet stand', () => {
    const mesh = finish(groundMeshSteps(cover, cover.land)), chunks = mesh.object.children as THREE.Mesh[], step = VALE_FIELD.cell;
    let checked = 0, area = 0;
    for (const c of chunks) {
      const p = c.geometry.getAttribute('position'), idx = c.geometry.index!.array;
      // The rim hangs down on purpose; every other corner lies on the ground.
      for (let i = 0; i < p.count; i++) { const h = valeLand(p.getX(i), p.getZ(i)), d = h - p.getY(i); expect(Math.min(Math.abs(d), Math.abs(d - 2.2))).toBeLessThan(1e-3); checked++; }
      const fine = Math.abs(p.getX(idx[1]!) - p.getX(idx[0]!)) <= step + 1e-6;
      if (!fine) continue;
      // The finest level also has to agree in the middle of its triangles: same grid, same diagonal.
      for (let t = 0; t < idx.length; t += 3) {
        const [a, b, d] = [idx[t]!, idx[t + 1]!, idx[t + 2]!], x = (p.getX(a) + p.getX(b) + p.getX(d)) / 3, z = (p.getZ(a) + p.getZ(b) + p.getZ(d)) / 3;
        if (Math.abs(valeLand(x, z) - (p.getY(a) + p.getY(b) + p.getY(d)) / 3) > 1e-3) throw new Error(`feet would sink at ${x.toFixed(1)}, ${z.toFixed(1)}`);
        area += step * step * 0.5;
      }
    }
    expect(checked).toBeGreaterThan(60_000);
    const b = VALE_FIELD.bounds;
    expect(area).toBeCloseTo((b.maxX - b.minX) * (b.maxZ - b.minZ), 0);
    mesh.dispose();
  });

  it('holds water in the lake and nowhere else', () => {
    const p = waterGeometry().getAttribute('position');
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); expect(p.getY(i)).toBe(WATER_Y); expect(lakeAt(x, z)).toBeLessThan(1.05); expect(Math.hypot(x - QUARRY.x, z - QUARRY.z)).toBeGreaterThan(300); }
    // The sheet ends under the shore, not in the air above it.
    for (let a = 0; a < 6.28; a += 0.05) { const sx = Math.sin(a), sz = Math.cos(a), r = SHEET / lakeAt(LAKE.x + sx, LAKE.z + sz); expect(valeHeight(LAKE.x + sx * r, LAKE.z + sz * r)).toBeGreaterThan(WATER_Y + 0.05); }
    // The quarry is a hole, but a dry one.
    const [rx, rz] = QUARRY.floor[8]!; expect(valeHeight(QUARRY.x + rx * 1.35, QUARRY.z + rz * 1.35) - valeHeight(QUARRY.x, QUARRY.z)).toBeGreaterThan(8); expect(valeHeight(QUARRY.x, QUARRY.z)).toBeGreaterThan(WATER_Y + 2);
  });

  it('sounds underfoot like it looks', () => {
    const at = (x: number, z: number) => groundTypeIn('briarvale', x, z);
    expect(at(TOWN.x + 6, TOWN.z + 6)).toBe('stone');
    expect(at(QUARRY.x, QUARRY.z)).toBe('stone');
    expect(at(AREAS.webwood.x, AREAS.webwood.z)).toBe('ash');
    let road = 0, meadow = 0;
    for (let x = -60; x < 60; x += 5) for (let z = 0; z < 60; z += 5) { const d = valeRoadDistance(x, z); if (d < -0.5) { road++; expect(at(x, z)).toBe('dirt'); } else if (d > 8) { meadow++; expect(at(x, z)).toBe('grass'); } }
    expect(road).toBeGreaterThan(3); expect(meadow).toBeGreaterThan(50);
  });

  it('gives every place one whole mood', () => {
    const out = new Float32Array(MOOD_COUNT);
    for (let x = -320; x <= 320; x += 20) for (let z = -320; z <= 320; z += 20) { moodShares(x, z, out); expect(out.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 4); for (const v of out) expect(v).toBeGreaterThanOrEqual(-1e-6); }
    // Woods, firs and moor each have a light of their own, and the open country between them the plain one.
    const lights = new Set<number>();
    for (let x = -300; x <= 300; x += 10) for (let z = -300; z <= 300; z += 10) { moodShares(x, z, out); const best = out.indexOf(Math.max(...out)); if (out[best]! > 0.7) lights.add(best); }
    expect(lights.size).toBe(MOOD_COUNT);
    moodShares(TOWN.x, TOWN.z, out); expect(out[1]).toBeGreaterThan(0.95);
  });
});

it('is built in small steps, moves with the player and cleans up after itself', () => {
  const steps = valeSteps(BRIARVALE);
  let last = 0, count = 0, view: ValeEnvironment;
  for (;;) {
    const s = steps.next();
    if (s.done) { view = s.value; break; }
    // The loading bar never runs backwards.
    expect(s.value).toBeGreaterThanOrEqual(last - 1e-9); expect(s.value).toBeLessThanOrEqual(1);
    last = s.value; count++;
  }
  expect(count).toBeGreaterThan(200);
  const focus = new THREE.Vector3();
  for (const a of Object.values(AREAS)) {
    focus.set(a.x, valeHeight(a.x, a.z), a.z);
    for (let i = 0; i < 20; i++) view.update(0.05, i * 0.05, focus);
    expect(view.mood.fogFar).toBeGreaterThan(view.mood.fogNear + 40);
  }
  // From one step of detail to another every distance glides, and comes back to what it was.
  const all = [...view.standing], now = (): number[] => all.flatMap((t) => [t.lod, t.hide]), middle = now(), go = (secs: number): void => { for (let t = 0; t < secs; t += 0.1) view.update(0.1, 9, focus); };
  const seen: number[][] = [middle];
  for (const level of [3, 0, 2] as const) {
    view.setDetail!(level); expect(now()).toEqual(seen.at(-1)); go(1.5); const half = now(), was = seen.at(-1)!; go(3); const end = now(); seen.push(end);
    let moved = 0; end.forEach((v, i) => { if (v === was[i]) return; moved++; expect((half[i]! - was[i]!) / (v - was[i]!), `${all[i >> 1]!.key} at step ${level}`).toBeCloseTo(0.5, 1); }); expect(moved).toBeGreaterThan(1000);
  }
  expect(seen[3]).toEqual(middle); seen[1]!.forEach((v, i) => { expect(v).toBeGreaterThanOrEqual(middle[i]!); expect(seen[2]![i]!).toBeLessThanOrEqual(middle[i]!); });
  view.dispose();
});
