import { beforeAll, describe, expect, it, vi } from 'vitest';

/** What the bench shows somebody who has never seen it. The world has to be named before the first module of the game is loaded. */
vi.hoisted(() => { (globalThis as { frontierWorld?: string }).frontierWorld = 'frontline'; });
const load = async () => ({ w: await import('../src/ui/logic/workbench.ts'), f: await import('@frontier/shared/frontline'), s: await import('@frontier/shared'), c: await import('@frontier/shared/crafts') });
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); }, 60_000);
const fresh = (cls: 'warrior' | 'mage' | 'ranger', goods: Record<string, number> = {}) => { let n = 0; const kit = m.f.crudeKit(cls, () => `k${n++}`); return { gear: kit.gear, bag: kit.bag, goods, coins: 0 } as never; };
const crafts = () => ({ ...m.c.NO_CRAFTS, now: m.c.OPEN_TRADES });
const asked = (parts: number[]) => [{ id: 'tale:shore:first' as const, status: 'active' as const, parts, goals: [] }];

describe('the first page of the bench', () => {
  it('has the weapon the smith asked for on top, and with four beech and two iron everybody can make it', () => {
    for (const cls of ['warrior', 'mage', 'ranger'] as const) {
      const none = m.w.offersFor(cls, fresh(cls), crafts(), asked([0, 0, 0, 0]) as never), top = none[0]!;
      expect([cls, top.asked, top.ready, top.item.slot === 'mainhand' || top.item.slot === 'twohand']).toEqual([cls, true, false, true]); expect(none.some((o) => o.ready)).toBe(false); expect(none.length).toBeGreaterThan(8);
      const now = m.w.offersFor(cls, fresh(cls, { wreck_oak: 4, strand_iron: 2 }), crafts(), asked([4, 2, 0, 0]) as never)[0]!; expect([cls, now.asked, now.ready, now.gain > 0]).toEqual([cls, true, true, true]);
    }
  });
  it('shows what can be made before what cannot, each thing once, for my class alone, and nothing that is no better than what I wear', () => {
    const all = m.w.offersFor('warrior', fresh('warrior', { wreck_oak: 9, strand_iron: 9, red_flax: 3 }), crafts(), []), firstNo = all.findIndex((o) => !o.ready);
    expect(firstNo).toBeGreaterThan(0); expect(all.slice(firstNo).every((o) => !o.ready)).toBe(true); expect(new Set(all.map((o) => o.pattern.base)).size).toBe(all.length);
    for (const o of all) { expect(o.gain, o.item.name).toBeGreaterThan(0); expect(m.s.ITEM_BASES[o.pattern.base]!.classes ?? ['warrior']).toContain('warrior'); }
    expect(all.slice(0, firstNo).some((o) => o.item.slot === 'hands')).toBe(true);
  });
  it('what the smith gives for it is enough for gloves, whoever one is', () => {
    const goods = m.s.TALES['tale:shore:first']!.rewards.goods!;
    for (const cls of ['warrior', 'mage', 'ranger'] as const) expect([cls, m.w.offersFor(cls, fresh(cls, { ...goods }), crafts(), []).some((o) => o.ready && o.item.slot === 'hands')]).toEqual([cls, true]);
  });
  it('says where to get what is missing, and which way', () => {
    const iron = { id: 'strand_iron', name: 'Iron ore', have: 0, need: 2, family: 'metal' as const };
    expect(m.w.whereToGet(iron, { dx: 70, dz: -70 })).toMatch(/gray lumps in the rocks. The nearest is 100 m northeast of here/); expect(m.w.whereToGet(iron, null)).toMatch(/gray lumps/); expect(m.w.whereToGet({ ...iron, id: 'grass_hide', family: 'hide' }, null)).toMatch(/hunt goats/);
    expect([m.w.wayTo(0, -1), m.w.wayTo(1, 0), m.w.wayTo(0, 1), m.w.wayTo(-1, 0), m.w.wayTo(-1, -1)]).toEqual(['north', 'east', 'south', 'west', 'northwest']);
  });
});
