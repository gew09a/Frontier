import { describe, expect, it } from 'vitest';
import { COMPANY, ENEMIES, FINDS, FIND_ENEMIES, FIND_KIND_IDS, FIND_LIST, FOOTPRINTS, LORE, foeFor, type EnemyId, type FindEffect, type FindText } from '@frontier/shared';
import { FIND_KIT } from '../src/render/env/continent/finds/models/index.ts';
import { KNOWN_CHARACTERS } from '../src/render/characters/registry.ts';
import { findIcon } from '../src/ui/logic/finds.ts';

/** What finds name, and only the client can draw. */
const drawn = new Set(KNOWN_CHARACTERS);
describe('what finds look like', () => {
  it('everybody one meets there has a body', () => {
    const wrong: string[] = [], look = (where: string, l: string | undefined): void => { if (l !== undefined && !drawn.has(l)) wrong.push(`${where}: nobody looks like ${l}`); };
    // Every text there is, laid out or not: the next layout may bring it out.
    for (const [region, l] of Object.entries(LORE)) for (const [kind, texts] of Object.entries(l!.texts)) texts!.forEach((t, i) => { look(`${region} ${kind} ${i + 1}`, t.who?.look); });
    for (const f of FIND_LIST) look(f.id, f.text.who?.look);
    for (const [kind, l] of Object.entries(COMPANY)) for (const [, , who] of l!) look(kind, who);
    expect(wrong).toEqual([]);
  });
  it('so has everything that bites', () => {
    const wrong: string[] = [], foes = (t: FindText): string[] => { const deep = (l: readonly FindEffect[]): string[] => l.flatMap((e) => (e.t === 'foes' ? [...e.who, ...deep(e.then ?? [])] : e.t === 'luck' ? e.of.flatMap((o) => deep(o.gives)) : [])); return [...deep(t.gives ?? []), ...(t.choices ?? []).flatMap((c) => deep(c.gives))]; };
    for (const [id, e] of Object.entries(FIND_ENEMIES)) if (!drawn.has(e.body ?? id)) wrong.push(`${id}: ${e.body}`);
    for (const f of FIND_LIST) foes(f.text).forEach((who, i) => { const id = foeFor(f, who as EnemyId, i); if (!drawn.has(ENEMIES[id].body ?? id)) wrong.push(`${f.id}: ${id} is a ${ENEMIES[id].body}`); });
    expect(wrong).toEqual([]);
  });
  it('there is a model for every piece of its own, and a mark for every kind', () => {
    for (const k of Object.keys(FOOTPRINTS).filter((k) => k.startsWith('f_'))) expect(Object.hasOwn(FIND_KIT, k), k).toBe(true);
    for (const k of FIND_KIND_IDS) expect(findIcon(k), k).toMatch(/\S/);
    expect(Object.keys(FINDS).length).toBeGreaterThan(1000);
  });
});
