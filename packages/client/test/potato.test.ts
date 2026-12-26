import './potato.setup.ts';
import { describe, expect, it } from 'vitest';
import { DUNGEON_IDS, DUNGEONS, dungeonZone, valeScatter, valeStanding, ZONES } from '@frontier/shared';
import { graphicsNow, PLAIN, PLAIN_NAME } from '../src/render/graphics.ts';
import { FINESSE } from '../src/render/env/continent/detail.ts';
import { cardFrom, MODELS_M } from '../src/render/env/continent/planting.ts';
import { KIT, OPENED, type KitId } from '../src/render/env/kit/structures.ts';
import { drawn, keepsShape, PLAIN_TRIS } from '../src/render/env/kit/plain.ts';
import { createDungeon } from '../src/render/env/dungeon/index.ts';
import { createFrontier } from '../src/render/env/frontier/index.ts';
import { createEnvironment } from '../src/render/env/index.ts';
import { createVale } from '../src/render/env/vale/index.ts';
import { createWorldMaterial, LOOK, thrift, WAY } from '../src/render/materials/index.ts';
import { SURFACE_GLSL } from '../src/render/materials/surfaces.ts';
import * as THREE from 'three';

describe('a page opened for a very weak machine', () => {
  it('knows it from the first line on, and has one look', () => { expect([graphicsNow(), PLAIN, PLAIN_NAME, LOOK, WAY, thrift.on]).toEqual(['potato', true, ' plain', 'f', 'today', true]); });

  it('has short shaders without bumps, and every patch still finds its place', () => {
    expect(SURFACE_GLSL).not.toContain('uSurfBump'); expect(SURFACE_GLSL.length).toBeLessThan(5200);
    const lit = (THREE.ShaderLib as unknown as Record<string, { vertexShader: string; fragmentShader: string }>).toon!, s = { uniforms: {}, vertexShader: lit.vertexShader, fragmentShader: lit.fragmentShader };
    createWorldMaterial({ key: 't', seeThrough: true, grounded: true }).onBeforeCompile(s as never, null as never);
    expect(s.fragmentShader).not.toContain('uSurfBump'); expect(s.fragmentShader).not.toContain('underClouds( ('); expect(s.fragmentShader).toContain('surfRound( l, vTex'); expect(s.fragmentShader).toContain('smoothstep( fogNear, fogFar');
  });

  it('keeps in Briarvale everything one can run into, as far as the fog, and leaves out what covers the ground', () => {
    const vale = createVale(ZONES.briarvale); vale.setDetail!(0);
    const stands = [...vale.standing], at = new Map(stands.map((t) => [`${t.x.toFixed(1)}:${t.z.toFixed(1)}`, t]));
    let trees = 0; for (const p of valeScatter()) { const t = at.get(`${p.x.toFixed(1)}:${p.z.toFixed(1)}`); expect(t, `${p.kind} at ${p.x}, ${p.z}`).toBeDefined(); expect(t!.hide, p.kind).toBeGreaterThan(p.h > 2.5 ? 120 : 75); trees++; }
    expect(trees).toBeGreaterThan(400); expect(stands.length).toBeGreaterThan(trees + valeStanding().length);
    for (const s of valeStanding()) expect(stands.some((t) => Math.hypot(t.x - s.x, t.z - s.z) < 9), s.kind).toBe(true);
    expect(stands.some((t) => t.key.startsWith('bush'))).toBe(false);
    const names = new Set<string>(); vale.object.traverse((o) => names.add(o.name)); for (const gone of ['foliage']) expect(names).not.toContain(gone);
    vale.dispose();
  });

  it('shows big models as from far off, but never what one walks on, stands in or climbs', () => {
    const size = (k: KitId, v: number, d: 0 | 1): number => drawn(k, v, d).reduce((n, q) => n + q.poly.f.length / 3, 0);
    for (const k of ['mage_tower', 'oak_stair', 'broken_tower', 'stair_tower', 'keep', 'outlook', 'dock', 'boardwalk', 'tree_ring', 'stone_bridge', ...Object.values(OPENED).flat()]) if (k) expect(keepsShape(k), k).toBe(k !== 'burnt_frame');
    expect(size('townhouse', 0, 0)).toBe(size('townhouse', 0, 1)); expect(size('stone_bridge', 0, 0)).toBeGreaterThan(5 * size('stone_bridge', 0, 1));
    for (const k of ['cottage', 'oak', 'beech', 'willow', 'pine', 'cliff'] as const) for (let v = 0; v < KIT[k].variants; v++) { expect(size(k, v, 0), k).toBeLessThanOrEqual(PLAIN_TRIS); expect(size(k, v, 0), k).toBeGreaterThan(120); }
  });

  // Shapes are stored in fewer bytes here; whoever puts many into one has to know that, or a wood is white and a dungeon cannot be entered.
  it.each([['the Proving Field', () => createEnvironment(ZONES.sandbox)], ['the old Frontier', () => createFrontier(ZONES.frontier)], ...DUNGEON_IDS.map((id) => [id, () => createDungeon(dungeonZone(DUNGEONS[id]))] as const)] as const)('builds %s with colours and directions that make sense', (_name, make) => {
    const world = make(); let seen = 0;
    world.object.traverse((o) => {
      const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined, col = g?.getAttribute('color'), nor = g?.getAttribute('normal'); if (!col || !nor) return;
      let bright = 0, long = 0; for (let i = 0; i < col.count; i += 7) { bright = Math.max(bright, col.getX(i), col.getY(i), col.getZ(i)); long = Math.max(long, Math.hypot(nor.getX(i), nor.getY(i), nor.getZ(i))); }
      expect(bright, o.name).toBeLessThan(12); expect(long, o.name).toBeLessThan(1.1); seen++;
    });
    expect(seen).toBeGreaterThan(2); world.dispose();
  });

  it('has every tree of the continent either as a model or as a card up to where the fog closes', () => {
    for (const f of FINESSE) {
      expect(f.cards).toBeGreaterThan(150); expect(f.cover + f.dress + f.green + f.edge + f.groves).toBe(0);
      for (const [h, seed] of [[3.5, 1], [6, 77], [12, 991], [22, 12345]] as const) { const from = cardFrom({ h, seed }); expect(from).toBeGreaterThan(0); expect(from * f.trees[1]).toBeLessThanOrEqual(MODELS_M * f.trees[1] * 1.1); expect(from * f.trees[1]).toBeGreaterThan(40); }
    }
  });
});
