import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => { process.env.WORLD = 'frontline'; });
import { WILD_KINDS } from '@frontier/shared/frontline';
import { pastimeClips } from '../src/render/characters/clips/pastimes.ts';
import { KNOWN_CHARACTERS, definitionFor } from '../src/render/characters/registry.ts';

describe('what lives in the country', () => {
  it('has a body that is drawn, and whoever lies in the ground can get up out of it', () => {
    for (const k of WILD_KINDS) {
      expect(KNOWN_CHARACTERS, `${k.id}: ${k.draft.body}`).toContain(k.draft.body);
      const clips = pastimeClips(definitionFor(k.draft.body, 'enemy').rig);
      if (k.way === 'ambush') expect(clips[k.buried ? 'buried' : 'sleep'] ?? clips.bask, k.id).toBeDefined();
    }
  });
});
