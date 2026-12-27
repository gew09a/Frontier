import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Here and not with the client's tests, because those are handed empty style sheets. */
const CSS = new URL('../../client/src/ui/css/', import.meta.url);
/** Marks that lie on a map by `transform: translate(…)`, set from outside (dom.ts, placeOf). What is drawn inside them (::before) may turn and grow. */
const PLACED = /^\.(?:mini__(?:mate|dot|pin|ring|goal)|mate|map__me)(?:\.[\w-]+)*$/;

describe('marks on a map', () => {
  it('are never scaled or turned themselves: that also stretches the way from the corner of the map, and they stand somewhere else', () => {
    const wrong: string[] = [];
    let seen = 0;
    for (const file of readdirSync(CSS).filter((f) => f.endsWith('.css'))) {
      const css = readFileSync(new URL(file, CSS), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      for (const [, selectors = '', body = ''] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const marks = selectors.split(',').map((s) => s.trim()).filter((s) => PLACED.test(s));
        seen += marks.length;
        if (/(?:^|[;\s])(?:scale|rotate)\s*:\s*(?!none)/.test(body)) wrong.push(...marks.map((s) => `${file}: ${s}`));
      }
    }
    expect(seen).toBeGreaterThan(8);
    expect(wrong).toEqual([]);
  });
});
