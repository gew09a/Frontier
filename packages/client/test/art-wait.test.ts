import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CharacterDesc } from '../src/contracts.ts';

/** Whoever has a model that is on its way is nobody until it is here: making him a body of ours in between is what made pictures stand still. */
describe('a body that is on its way', () => {
  afterEach(() => { vi.restoreAllMocks(); vi.doUnmock('../src/render/models/cast/index.ts'); });
  const folk: CharacterDesc = { kind: 'npc', def: 'folk_smith', name: 'Berrit Holt', seed: 5, scale: 1, level: 1, wait: true };
  async function characters(flows = false) {
    vi.resetModules(); const here = { is: false }, clock = { t: 1000 }, castFor = vi.fn(() => null); vi.spyOn(performance, 'now').mockImplementation(() => clock.t);
    vi.doMock('../src/render/models/cast/index.ts', () => ({ castFor, castSoon: (_b: string, d: CharacterDesc) => (d.def === 'folk_child' ? null : () => here.is), castFlows: () => flows, castAhead() {}, castComing: () => false }));
    return { make: (await import('../src/render/characters/index.ts')).createCharacter, here, clock };
  }
  it('is waited for by nobody in particular, as tall as he will be, and nothing is made for him', async () => {
    const { make, here, clock } = await characters(), v = make(folk); expect(v.dressing).toBe(true); expect(v.triangles).toBe(0); expect(v.height).toBeGreaterThan(1.4);
    expect(v.awaits!(5)).toBe(false); clock.t += 900; expect(v.awaits!(5)).toBe(false); here.is = true; expect(v.awaits!(5)).toBe(true);
    v.update(0.016, { speed: 1, moveAngle: 0, grounded: true, vy: 0 }); v.setDead(true, true); v.dispose();
  });
  it('is not waited for too long: then he gets one of ours, and still changes over when it comes', async () => {
    const { make, here, clock } = await characters(), v = make(folk); clock.t += 2100; expect(v.awaits!(5)).toBe(true); v.dispose();
    const old = make(folk); expect(old.dressing).toBe(false); expect(old.triangles).toBeGreaterThan(100); expect(old.awaits!(5)).toBe(false); here.is = true; expect(old.awaits!(5)).toBe(true); old.dispose();
    // Somebody who may strike gets it sooner; while others keep coming everybody waits longer.
    const foe = make({ ...folk, kind: 'enemy', def: 'wolf' }); here.is = false; clock.t += 1100; expect(foe.awaits!(5)).toBe(true); foe.dispose();
    const busy = await characters(true), w = busy.make(folk); busy.clock.t += 5000; expect(w.awaits!(5)).toBe(false); busy.clock.t += 4000; expect(w.awaits!(5)).toBe(true); w.dispose();
  });
  it('is there at once for whoever may not wait, and for whoever nobody has made one for', async () => {
    const { make } = await characters(); for (const d of [{ ...folk, wait: false }, { ...folk, def: 'folk_child' }]) { const v = make(d); expect(v.dressing).toBe(false); expect(v.triangles).toBeGreaterThan(100); v.dispose(); }
  });
});
