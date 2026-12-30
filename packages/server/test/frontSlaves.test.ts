import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { frontierWorld?: string }).frontierWorld = 'frontline'; });
import { ENEMIES, type EnemyId } from '@frontier/shared';
import { FRONT_PLAN, FRONT_TALES, HAUNTS, foeFor, levelOf, muster, sizesOf, placeSize, sortsOf } from '@frontier/shared/frontline';
import { luckOf } from '../src/world/frontline/war/state.ts';

/** Elves and dwarves the Vhar make to fight and to work for them: nothing is harder or easier for them, nothing counts less, and there are never only slaves. */
const FOR = { elf_sling: 'slinger', elf_spear: 'spear', dwarf_spear: 'spear', dwarf_axe: 'axe', elf_feller: 'feller', elf_gleaner: 'gleaner', dwarf_hauler: 'hauler', dwarf_digger: 'digger' } as const;
const slave = (id: string): boolean => /^(front:)?(elf|dwarf)_/.test(id), of = (id: string) => ENEMIES[`front:${id}` as EnemyId];

describe('the slaves of the Vhar', () => {
  it('fight exactly as those whose place they take', () => {
    for (const [id, who] of Object.entries(FOR)) {
      const { id: _a, name, tint: _b, ...his } = of(id), { id: _c, name: _d, tint: _e, ...theirs } = of(who);
      expect(his, id).toEqual(theirs); expect(name).toBe(id.startsWith('elf_') ? 'Enslaved Elf' : 'Enslaved Dwarf'); expect(sortsOf(`front:${id}`)).toEqual(sortsOf(`front:${who}`));
    }
  });
  it('count in every quest that counts those', () => {
    const missing: string[] = [];
    for (const t of Object.values(FRONT_TALES)) for (const g of t.goals) {
      const list: readonly string[] = g.t === 'kill' ? g.enemies : g.t === 'collect' ? g.from : [];
      for (const [id, who] of Object.entries(FOR)) if (list.length > 1 && list.includes(`front:${who}`) && !list.includes(`front:${id}`)) missing.push(`${t.id}: ${id}`);
    }
    expect(missing).toEqual([]);
  });
  it('are about one in eight of the ordinary troops of a camp, and no squad is made of them alone', () => {
    let all = 0, held = 0; const alone: string[] = [];
    for (const d of FRONT_PLAN.nodes) for (const tier of [0, 1, 2, 3] as const) for (let camp = 0; camp < 8; camp++) {
      const sizes = sizesOf(12, placeSize(d).squad), level = levelOf(FRONT_PLAN, d.id, tier); let k = 0;
      sizes.forEach((n, q) => {
        const men = Array.from({ length: n }, (_, i) => { const man = k++; return foeFor(muster(tier, n, false)[(i + q) % n]!, level, luckOf(`${d.seed}c${camp}.${man}`), { land: 'shore', man, good: d.good }); });
        for (const id of men) if (slave(id) || /:(spear|axe|slinger)$/.test(id)) { all++; if (slave(id)) held++; }
        if (men.every(slave)) alone.push(`${d.name} ${camp}/${q}`);
      });
    }
    expect(alone).toEqual([]); expect(held / all).toBeGreaterThan(0.1); expect(held / all).toBeLessThan(0.15);
  });
  it('more dwarves where stone is broken, more elves where trees are felled, and nobody of them in a house or in command', () => {
    const count = (good: 'iron' | 'timber'): { elves: number; dwarves: number } => { const l = Array.from({ length: 4000 }, (_, i) => foeFor((['foot', 'foot', 'shot'] as const)[i % 3]!, 13, luckOf(`x${i}`), { land: 'shore', man: 1, good })); return { elves: l.filter((e) => /elf_/.test(e)).length, dwarves: l.filter((e) => /dwarf_/.test(e)).length }; };
    const dug = count('iron'), felled = count('timber'); expect(dug.dwarves).toBeGreaterThan(dug.elves * 1.5); expect(felled.elves).toBeGreaterThan(felled.dwarves * 1.5);
    for (const role of ['folk', 'levy', 'lead', 'captain', 'heavy', 'caster', 'hound'] as const) for (let i = 0; i < 400; i++) expect(slave(foeFor(role, 13, i / 400, { land: 'shore', man: 1 }))).toBe(false);
    // Without being told who stands beside him, and in another land, there is nobody of them.
    for (let i = 0; i < 400; i++) { expect(slave(foeFor('foot', 13, i / 400))).toBe(false); expect(slave(foeFor('foot', 13, i / 400, { land: 'elsewhere', man: 1 }))).toBe(false); }
  });
  it('are at work beside the others, never a whole pack of them', () => {
    for (const h of HAUNTS) for (const f of h.foes) { expect(slave(f.enemy) && f.pair === true, `${h.id}: ${f.enemy}`).toBe(false); if (f.last) expect(f.at.length).toBeGreaterThan(1); }
    const at = (id: string): string[] => HAUNTS.find((h) => h.id === id)!.foes.flatMap((f) => f.at.map(() => f.enemy)).filter(slave);
    expect(at('felling').filter((e) => e.startsWith('elf_')).length).toBeGreaterThan(at('felling').filter((e) => e.startsWith('dwarf_')).length); expect(at('scratchings').every((e) => e.startsWith('dwarf_'))).toBe(true);
  });
});
