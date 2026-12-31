import type * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';

/** Who stands in the character window, and wherever else one person is drawn by himself: an empty frame is the one thing that may not be. */
describe('the figure in a window', () => {
  const card = {} as THREE.WebGLRenderer, A = { chest: 'chest/footman/iron' }, B = { chest: 'chest/scrap/rust' };
  afterEach(() => { vi.restoreAllMocks(); for (const m of ['models/cast/index', 'characters/view', 'characters/registry']) vi.doUnmock(`../src/render/${m}.ts`); });
  /** `dressed`: his model is here; `shown`: and its pictures are on the card of the window. By chest. */
  async function window_() {
    vi.resetModules(); const dressed = new Set<string>(), shown = new Set<string>(), sent: string[] = [], clock = { t: 0 }, put: string[] = [], gone: string[] = []; vi.spyOn(performance, 'now').mockImplementation(() => clock.t);
    const chest = (d: { gear: Record<string, string> | null }): string => d.gear?.chest ?? 'none';
    vi.doMock('../src/render/characters/registry.ts', () => ({ definitionFor: () => ({ ours: true }) }));
    vi.doMock('../src/render/models/cast/index.ts', () => ({ castSoon: (_b: string, d: never) => () => dressed.has(chest(d)), castFor: (_b: string, d: never) => (dressed.has(chest(d)) ? { model: { shows: () => shown.has(chest(d)), deliver: () => { sent.push(chest(d)); } } } : null) }));
    vi.doMock('../src/render/characters/view.ts', () => ({ createCharacterView: (def: { ours?: boolean }, d: { seed: number; gear: Record<string, string> | null }) => { const v = { ours: !!def.ours, seed: d.seed, on: chest(d as never), setGear: (g: Record<string, string>) => { v.on = g.chest!; }, dispose: () => { gone.push(`${v.seed}`); } }; return v; } }));
    const { createFigure } = await import('../src/render/characters/outfits/figure.ts'), f = createFigure(() => card, (v) => { put.push((v as unknown as { ours: boolean }).ours ? 'ours' : 'model'); });
    return { f, dressed, shown, sent, clock, put, gone, now: () => f.now() as unknown as { ours: boolean; seed: number; on: string } };
  }
  it('is himself in the first picture if he is on the card, and one of ours if not, until he is', async () => {
    const a = await window_(); a.dressed.add(A.chest); a.shown.add(A.chest); a.f.be('warrior', 7, A); expect(a.now()).toMatchObject({ ours: false, seed: 7, on: A.chest }); expect(a.put).toEqual(['model']);
    // The model is here, its pictures wait behind a whole camp: they are asked for, and meanwhile there is somebody.
    const b = await window_(); b.dressed.add(A.chest); b.f.be('warrior', 7, A); expect(b.now()).toMatchObject({ ours: true, on: A.chest }); for (let i = 0; i < 5; i++) b.now(); expect(b.sent.length).toBeGreaterThan(3); expect(b.put).toEqual(['ours']);
    b.shown.add(A.chest); expect(b.now()).toMatchObject({ ours: false }); expect(b.put).toEqual(['ours', 'model']); expect(b.gone).toEqual(['7']);
  });
  it('keeps his old clothes on until the new ones are there, but not for good', async () => {
    const { f, dressed, shown, clock, put, now } = await window_(); dressed.add(A.chest); shown.add(A.chest); f.be('warrior', 7, A); f.be('warrior', 7, B);
    expect(now()).toMatchObject({ ours: false, on: A.chest }); dressed.add(B.chest); expect(now().on).toBe(A.chest); shown.add(B.chest); expect(now()).toMatchObject({ ours: false, on: B.chest }); expect(put).toEqual(['model']);
    f.be('warrior', 7, { chest: 'chest/never/iron' }); clock.t += 2000; expect(now().on).toBe(B.chest); clock.t += 2000; expect(now()).toMatchObject({ ours: true, on: 'chest/never/iron' });
  });
  it('is somebody else at once', async () => {
    const { f, dressed, shown, now } = await window_(); dressed.add(A.chest); shown.add(A.chest); f.be('warrior', 7, A); f.be('mage', 8, B); expect(now()).toMatchObject({ ours: true, seed: 8, on: B.chest });
    f.be('mage', 8, A); expect(now()).toMatchObject({ ours: false, seed: 8, on: A.chest }); f.dispose(); expect(f.now()).toBeNull();
  });
});
