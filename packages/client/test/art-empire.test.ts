import { afterEach, describe, expect, it, vi } from 'vitest';
import { FOOTPRINTS } from '@frontier/shared';
import { areasOf } from '../../../scripts/art/areas.ts';
import { castThing, type ArtThing } from '../src/render/env/kit/grown/thing.ts';
import type { LandCorners, LandModel } from '../src/render/env/kit/grown/format.ts';
import { grown } from '../src/render/env/kit/grown/on.ts';
import { flames } from '../src/render/frontline/empireKit.ts';
import { ART, artFor } from '../src/render/frontline/artKit.ts';
import { artOf } from '../src/render/frontline/reignPack.ts';
import { KIT, type KitId } from '../src/render/env/kit/structures.ts';
import { LAND_LAYER } from '../src/render/materials/landPage.ts';

/** The Empire's things as somebody else has made them (?land=new), without any of them being here. */
afterEach(() => { grown.on = false; vi.resetModules(); delete (globalThis as { frontierWorld?: string }).frontierWorld; });
/** How wide they were delivered, metres. */
const WIDE: Readonly<Record<string, number>> = { wall_a: 4.04, wall_b: 4.04, barricade_a: 3 };

describe('who is played by a thing of the art team', () => {
  it('nobody unless one asks for it, and in the old world nobody ever', () => {
    expect(artOf('war_tent', 0)).toBeNull(); expect(artOf('reign_small', 0)).toBeNull(); grown.on = true; for (const k of Object.keys(ART)) expect(artFor(k, 0), k).toBeNull();
  });
  it('in the second world by its name and by the lot it is drawn in, and what has no row stays ours', async () => {
    vi.resetModules(); (globalThis as { frontierWorld?: string }).frontierWorld = 'frontline';
    const [{ artOf: of }, { grown: on }] = await Promise.all([import('../src/render/frontline/reignPack.ts'), import('../src/render/env/kit/grown/on.ts')]);
    expect(of('war_tent', 1)).toBeNull(); on.on = true; expect(of('war_tent', 1)!.parts[0]!.model).toBe('empire_tent_b'); expect(of('reign_small', 0)!.parts[0]!.model).toBe('empire_banner_b'); expect(of('vhar_hall', 0)).toBeNull(); expect(of('vhar_temple', 0)).toBeNull();
  }, 60_000);
  it('only kinds there are; a burnt banner has no cloth of theirs, and a length of wall is as long as ours', () => {
    for (const [k, looks] of Object.entries(ART)) { expect(KIT[k as KitId], k).toBeDefined(); expect(looks.length, k).toBeGreaterThan(0); for (const t of looks) for (const p of t!.parts) expect(p.model, k).toMatch(/^empire_[a-z]+_[ab]$/); }
    for (const t of ART.vhar_burnt_banner!) expect(t!.parts[0]!.without).toContain('cloth');
    for (const k of ['field_palisade', 'field_half_palisade', 'vhar_spikes', 'spike_wall'] as const) for (const t of ART[k]!) { const { size, model } = t!.parts[0]!, f = FOOTPRINTS[k] as { hx: number }, long = (size as readonly number[])[0]! * WIDE[model.slice(7)]!; expect(long, k).toBeGreaterThanOrEqual(f.hx * 2); expect(long, k).toBeLessThan(f.hx * 2 + 0.1); }
  });
});

describe('one shape out of their models and our fire', () => {
  /** Two triangles, one of cloth and one of wood, a metre to the right. */
  const c: LandCorners = { position: Float32Array.from([1, 0, 0, 2, 0, 0, 1, 1, 0, 1, 0, 1, 2, 0, 1, 1, 1, 1]), normal: new Int8Array(24).map((_, i) => (i % 4 === 2 ? 127 : 0)), grow: new Uint8Array(24).fill(255), uv: new Float32Array(12), leaf: Uint8Array.from([4, 4, 4, 8, 8, 8]), index: Uint16Array.from([0, 1, 2, 3, 4, 5]) };
  const m: LandModel = { file: '', levels: [], sheets: [3, -1], colours: ['#94795c', '#97211c', '#cdbb98', '#5a483b'], neutral: '#b1b1b1', high: 1, girth: null }, cast = (t: ArtThing, d: 0 | 1 = 0) => castThing(t, d, t.parts.map(() => ({ m, c })), (f, q, seed) => flames([...f.at], f.h, q, seed));
  it('is as large as asked, wears its sheet, and every corner has the colour of what it is made of', () => {
    const g = cast({ parts: [{ model: 'x', size: [2, 1, 1], at: [0, 5, 0] }] }), p = g.getAttribute('position'), col = g.getAttribute('color'); expect(p.getX(1)).toBe(4); expect(p.getY(2)).toBe(6); expect(g.getAttribute('aTexN').getW(0)).toBe(LAND_LAYER + 3);
    expect(col.getX(0) / col.getY(0)).toBeGreaterThan(8); expect(col.getX(3) / col.getY(3)).toBeLessThan(2);
  });
  it('can be without something, dyed otherwise, and moved apart where one goes through', () => {
    const bare = cast({ parts: [{ model: 'x', without: ['cloth'] }] }); expect([...bare.index!.array]).toEqual([3, 4, 5]);
    const dark = cast({ parts: [{ model: 'x', dyes: { wood: '#000000' } }] }).getAttribute('color'); expect(dark.getX(3)).toBe(0); expect(dark.getX(0)).toBeGreaterThan(0);
    const wide = cast({ parts: [{ model: 'x', spread: { from: 0.5, to: 1, by: 3 } }] }).getAttribute('position'); expect(wide.getX(0)).toBe(4); expect(wide.getX(1)).toBe(5);
  });
  it('has its fire where the bowl is, and it glows', () => {
    const g = cast({ parts: [{ model: 'x' }], fires: [{ at: [0, 9, 0], h: 2, size: 1, reach: 5 }] }), p = g.getAttribute('position'), fx = g.getAttribute('aFx'); expect(p.count).toBeGreaterThan(6); for (let i = 6; i < p.count; i++) { expect(fx.getX(i)).toBe(1); expect(p.getY(i)).toBeGreaterThanOrEqual(8.9); } expect(g.index!.count).toBeGreaterThan(6);
  });
});

describe('a mask of whole areas', () => {
  /** A .png whose points are not packed: `inflate` hands them on as they are. */
  const png = (...px: readonly (readonly number[])[]): Uint8Array => { const raw = [0, ...px.flat()], b = new Uint8Array(8 + 25 + 12 + raw.length), v = new DataView(b.buffer); v.setUint32(8, 13); v.setUint32(12, 0x49484452); v.setUint32(16, px.length); v.setUint32(20, 1); b[24] = 8; b[25] = 6; v.setUint32(33, raw.length); v.setUint32(37, 0x49444154); b.set(raw, 41); return b; }, same = (b: Uint8Array): Uint8Array => b;
  it('says which colour lies where, and is none if one runs into the other', () => {
    const at = areasOf(png([0, 0, 0, 0], [255, 0, 0, 0], [0, 255, 0, 0], [0, 0, 0, 255]), same)!; expect([0.1, 0.3, 0.6, 0.9, 1.3, -0.1].map((u) => at(u, 0.5))).toEqual([0, 1, 2, 4, 1, 4]);
    expect(areasOf(png([0, 0, 0, 0], [128, 0, 0, 0]), same)).toBeNull(); expect(areasOf(png([255, 255, 0, 0]), same)).toBeNull();
  });
});
