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
