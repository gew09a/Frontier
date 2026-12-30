import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCharacter } from '../src/render/characters/index.ts';
import { definitionFor } from '../src/render/characters/registry.ts';
import { createCharacterView } from '../src/render/characters/view.ts';
import { castFor, castReady } from '../src/render/models/cast/index.ts';
import { ART_LIST, loadArt } from '../src/render/models/store.ts';

/** Whoever has not packed any models (npm run art), and that is nearly everybody, has the game as it was. */
describe('without models made by hand', () => {
  const asked = vi.fn(() => Promise.reject(new Error('nobody is to be asked')));
  beforeEach(() => { vi.stubGlobal('fetch', asked); }); afterEach(() => { vi.unstubAllGlobals(); });
  it('nothing is asked for, and nobody waits', async () => {
    expect(ART_LIST).toBe('');
    expect(await loadArt()).toBeNull(); expect(await castReady()).toBe(false); expect(await castReady(5)).toBe(false);
    expect(asked).not.toHaveBeenCalled();
  });
  it('wolves, guards and soldiers are made as ever', () => {
    for (const [def, kind] of [['wolf', 'enemy'], ['guard', 'npc'], ['snow_wolf', 'enemy'], ['ours.sword', 'npc']] as const) expect(castFor(def, { kind, def })).toBeNull();
    const desc = { kind: 'npc', def: 'guard', seed: 4, scale: 1, level: 1 } as const, now = createCharacter(desc), was = createCharacterView(definitionFor('guard', 'npc'), desc);
    expect(now.triangles).toBe(was.triangles); expect(now.height).toBe(was.height);
    now.dispose(); was.dispose(); expect(asked).not.toHaveBeenCalled();
  });
});
