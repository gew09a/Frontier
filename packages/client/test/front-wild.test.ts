import { describe, expect, it, vi } from 'vitest';

/** The world has to be named before the first module of the game is loaded. */
vi.hoisted(() => { (globalThis as { frontierWorld?: string }).frontierWorld = 'frontline'; });

describe('what lives in the country', () => {
  it('has a body that is drawn, and whoever lies in the ground can get up out of it', async () => {
    const { WILD_KINDS } = await import('@frontier/shared/frontline'), { pastimeClips } = await import('../src/render/characters/clips/pastimes.ts'), { KNOWN_CHARACTERS, definitionFor } = await import('../src/render/characters/registry.ts');
    for (const k of WILD_KINDS) {
      expect(KNOWN_CHARACTERS, `${k.id}: ${k.draft.body}`).toContain(k.draft.body);
      const clips = pastimeClips(definitionFor(k.draft.body, 'enemy').rig);
      if (k.way === 'ambush') expect(clips[k.buried ? 'buried' : 'sleep'] ?? clips.bask, k.id).toBeDefined();
    }
  }, 60_000);
});

describe('the caves', () => {
  it('have something of their own in every sort of country, made of whole numbers and not of too many triangles', async () => {
    const { GROWS } = await import('../src/render/env/caves/nature.ts'), { ROCKS } = await import('../src/render/env/caves/rock.ts'), { propGeometry } = await import('../src/render/env/kit/prop.ts');
    for (const [nature, g] of Object.entries(GROWS)) {
      expect(ROCKS).toHaveProperty(nature);
      for (const [where, list] of [['floor', g.floor], ['roof', g.roof]] as const) for (const [i, make] of list.entries()) for (let v = 0; v < 6; v++) {
        const geo = propGeometry(make(v)); geo.computeBoundingBox(); const { min, max } = geo.boundingBox!, name = `${nature}, ${where} ${i}, ${v}`;
        for (const n of [min.x, min.y, min.z, max.x, max.y, max.z]) expect(Number.isFinite(n), name).toBe(true);
        expect((geo.index?.count ?? geo.getAttribute('position').count) / 3, name).toBeLessThan(2600);
        if (where === 'roof') { expect(max.y, name).toBeLessThan(0.3); expect(min.y, name).toBeGreaterThan(-2.4); } else { expect(max.y, name).toBeGreaterThan(0.1); expect(max.y, name).toBeLessThan(2.4); }
      }
    }
  }, 60_000);
});
