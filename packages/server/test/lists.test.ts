import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { addAll } from '@frontier/shared';

/** Where lists grow with the land and its towns. */
const GROWING = ['shared/src/realm/plan.ts', 'shared/src/realm/bake.ts', 'client/src/render/env/continent/index.ts', 'client/src/render/env/continent/realm.ts', 'client/src/render/env/continent/feed.ts', 'client/src/render/env/continent/ways.ts', 'client/src/render/env/settlements/source.ts'];

describe('long lists', () => {
  it('are joined however long they are', () => { const to = [0]; addAll(to, Array.from({ length: 500_000 }, (_, i) => i)); expect(to).toHaveLength(500_001); });
  it.each(GROWING)('are never the arguments of one call in %s', (file) => {
    const text = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8'), found = [...text.matchAll(/\.(?:push|unshift|splice)\(\.\.\.(?!\[)/g)].map((m) => `line ${text.slice(0, m.index).split('\n').length}`);
    expect(found, 'addAll(to, from) instead').toEqual([]);
  });
});
