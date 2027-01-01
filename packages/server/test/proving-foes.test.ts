import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
import { AURAS, ENEMIES, ENEMY_ABILITIES } from '@frontier/shared';
import { provingMsgSchema } from '../../shared/src/validation/proving.ts';
import { BOSSES, BOSS_SIZES, FIELD_ORDER, GROUPS, PROVING_AURAS, USUAL_FOES, deedsFor, fieldLine, foeStats, growsTo, kindsToChoose, sizeFor, wavesOf } from '@frontier/shared/proving';

describe('what stands on the field', () => {
  it('has bosses made of things that exist, each with a table for every size', () => {
    for (const b of BOSSES) {
      expect(ENEMIES[b.foe]?.name).toBe(b.name); expect(ENEMIES[b.foe]?.rank).toBe('boss');
      for (const d of b.deeds) { const a = ENEMY_ABILITIES[d.ability]; expect(a, d.ability).toBeDefined(); expect(ENEMY_ABILITIES[a!.like!], d.ability).toBeDefined(); for (const f of a!.effects) if (f.t === 'aura') expect(AURAS[f.aura], f.aura).toBeDefined(); if (d.how === 'marks' || d.how === 'lines') expect(a!.telegraph).toBeDefined(); }
      for (const h of b.helpers) expect(ENEMIES[h], h).toBeDefined();
      for (let i = 1; i < BOSS_SIZES.length; i++) { const less = b.sizes[BOSS_SIZES[i - 1]!], more = b.sizes[BOSS_SIZES[i]!]; expect(more.health).toBeGreaterThan(less.health); expect(more.marks).toBeGreaterThanOrEqual(less.marks); expect(more.helpers).toBeGreaterThanOrEqual(less.helpers); }
    }
    for (const a of PROVING_AURAS) expect(AURAS[a.id]).toBeDefined();
  });
  it('announces everything that takes more than a little: on the ground, or by a cast one sees', () => {
    for (const b of BOSSES) for (const d of b.deeds) expect(ENEMY_ABILITIES[d.ability]!.castMs, d.ability).toBeGreaterThanOrEqual(1400);
  });
  it('asks for a second one who holds only from ten on', () => {
    const golem = BOSSES[0]!;
    expect(deedsFor(golem, 5).some((d) => d.ability === 'proving:crush')).toBe(false); expect(deedsFor(golem, 10).some((d) => d.ability === 'proving:crush')).toBe(true);
    for (const n of [10, 25]) expect(fieldLine(FIELD_ORDER, n).filter((k) => k.tree === 'bulwark').length).toBeGreaterThanOrEqual(2);
  });
  it('finds the table and the strength for so many', () => {
    const b = BOSSES[0]!; expect(sizeFor(b, 4)).toBe(b.sizes[5]); expect(sizeFor(b, 25)).toBe(b.sizes[25]);
    expect(growsTo(b, 140)).toBe(1); expect(growsTo(b, 100)).toBe(b.grows[0]); expect(growsTo(b, 170)).toBe(b.grows[1]);
  });
  it('has groups for one person, and the waves grow', () => {
    for (const g of GROUPS) for (const w of g.waves) for (const id of w) expect(ENEMIES[id], id).toBeDefined();
    expect(wavesOf({ ...USUAL_FOES, group: 'waves' }).length).toBeGreaterThan(5);
    expect(wavesOf({ ...USUAL_FOES, group: 'any', kind: 'front:hound', count: 3 })).toEqual([['front:hound', 'front:hound', 'front:hound']]);
  });
  it('lets one choose ordinary enemies, each as strong as asked, and nobody who commands or hides something', () => {
    const all = kindsToChoose(); expect(all.length).toBeGreaterThan(100); expect(new Set(all.map((e) => e.name)).size).toBe(all.length);
    for (const e of all) { expect(['normal', 'elite']).toContain(e.rank); for (const l of [12, 19]) { const s = foeStats(e, l); expect(s.maxHp, e.id).toBeGreaterThan(0); expect(Number.isFinite(s.power), e.id).toBe(true); } }
    const ok = (foes: unknown): boolean => provingMsgSchema.safeParse({ t: 'proving', do: 'foes', foes }).success;
    expect(ok(USUAL_FOES)).toBe(true);
    for (const wrong of [{ kind: 'proving:golem' }, { kind: 'nobody' }, { kind: '__proto__' }, { count: 6 }, { count: 0 }, { power: 999 }, { boss: 'hagmother' }, { group: 'all' }, { more: 1 }]) expect(ok({ ...USUAL_FOES, ...wrong }), JSON.stringify(wrong)).toBe(false);
  });
});
