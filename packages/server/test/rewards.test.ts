import { ENEMIES, INVENTORY_SIZE, MAX_LEVEL, playerStats, rollItem, xpForKill, xpToNext, type EnemySpawn, type ItemInstance } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { die } from '../src/sim/combat/death.ts';
import { canLoot } from '../src/sim/combat/loot.ts';
import { grantXp } from '../src/sim/combat/progression.ts';
import { addThreatTo } from '../src/sim/combat/threat.ts';
import type { EnemyEntity } from '../src/sim/entities.ts';
import { createArena, emptyField, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';

const mob = (enemy: EnemySpawn['enemy'], x = 0, z = 0, over: Partial<EnemySpawn> = {}): EnemySpawn => ({ enemy, x, z, roam: 0, ...over });
const item = (base: string, uid: string, ilvl = 5): ItemInstance => rollItem(base, ilvl, 'rare', () => 0.5, uid);

/** The champion always drops something. */
function killChampion(fighters: (a: Arena) => SimPlayer[]): { a: Arena; e: EnemyEntity; crew: SimPlayer[] } {
  const a = createArena(emptyField([mob('champion')]), 21);
  const e = a.enemy('champion');
  const crew = fighters(a);
  for (const s of crew) addThreatTo(a.zone, e, s.p.id, 5);
  die(a.zone, e, crew[0]!.p.id);
  a.run(50);
  return { a, e, crew };
}

describe('loot', () => {
  it('belongs to everyone who fought, individually, and to nobody else', () => {
    const { a, e, crew } = killChampion((a) => [a.join('warrior', 0, 4), a.join('mage', 0, 15)]);
    const [w, m] = crew as [SimPlayer, SimPlayer];
    const bystander = a.join('ranger', 1, 4);
    expect([w, m, bystander].map((s) => canLoot(e, s.p.id))).toEqual([true, true, false]);
    bystander.do({ t: 'loot', id: e.id });
    a.run(50);
    expect(bystander.p.inv.bag).toEqual([]);

    m.do({ t: 'loot', id: e.id });
    a.run(50);
    expect(m.p.inv.bag).toEqual([]);
    expect(m.messages).toContainEqual({ t: 'notice', text: 'Too far away to loot.', kind: 'error' });

    w.do({ t: 'loot', id: e.id });
    a.run(50);
    expect(w.p.inv.bag.length).toBeGreaterThan(0);
    expect(w.messages.some((x) => x.t === 'inv' && x.inv.bag.length === w.p.inv.bag.length)).toBe(true);
    expect([w, m].map((s) => canLoot(e, s.p.id))).toEqual([false, true]);
    // Everything that drops can be used by its owner.
    for (const i of w.p.inv.bag) expect(['sword', 'plate', 'charm', 'ember']).toContain(i.base);
    w.do({ t: 'loot', id: e.id });
    a.run(50);
    expect(a.events('loot')).toHaveLength(1);
  });

  it('leaves what does not fit, and says so', () => {
    const { a, e, crew } = killChampion((a) => [a.join('warrior', 0, 4)]);
    const w = crew[0]!;
    const drops = e.loot!.get(w.p.id)!.items.length;
    w.p.inv = { ...w.p.inv, bag: Array.from({ length: INVENTORY_SIZE }, (_, i) => item('charm', `x${i}`)) };
    w.do({ t: 'loot', id: e.id });
    a.run(50);
    expect(w.p.inv.bag).toHaveLength(INVENTORY_SIZE);
    expect(canLoot(e, w.p.id)).toBe(true);
    expect(w.messages).toContainEqual({ t: 'notice', text: 'Your bag is full.', kind: 'error' });
    w.do({ t: 'destroyItem', uid: 'x0' });
    if (drops > 1) w.do({ t: 'destroyItem', uid: 'x1' });
    w.do({ t: 'loot', id: e.id });
    a.run(50);
    expect(canLoot(e, w.p.id)).toBe(false);
  });

  it('removes corpses in time and refills the spawn independently of them', () => {
    const a = createArena(emptyField([mob('skirmisher', 0, 0, { respawnMs: 3000 })]), 3);
    const e = a.enemy('skirmisher');
    die(a.zone, e, null);
    a.run(2900);
    expect(a.zone.enemies.size).toBe(1);
    a.run(200);
    expect(a.enemy('skirmisher').id).not.toBe(e.id);
    expect(a.enemy('skirmisher').hp).toBe(ENEMIES.skirmisher.hp);
    expect(a.zone.enemies.has(e.id)).toBe(true);
    a.run(23_000);
    expect(a.zone.enemies.has(e.id)).toBe(false);
  });
});

describe('gear', () => {
  it('changes real stats, keeps the health percentage, and swaps in place', () => {
    const a = createArena(emptyField([]), 3);
    const w = a.join('warrior', 0, 0);
    const [plate, better, staff] = [item('plate', 'plate'), item('plate', 'better', 9), item('staff', 'staff')];
    w.p.inv = { ...w.p.inv, bag: [plate, better, staff] };
    w.p.hp = w.p.stats.maxHp / 2;
    w.do({ t: 'equip', uid: 'plate' });
    a.run(50);
    expect(w.p.inv.gear.armor).toBe(plate);
    expect(w.p.stats).toEqual(playerStats('warrior', 1, { gear: [plate] }));
    expect(w.p.self.stats.armor).toBe(w.p.stats.armor);
    expect(w.p.hp / w.p.stats.maxHp).toBeCloseTo(0.5, 1);
    expect(w.p.inv.total).toEqual(plate.stats);
    w.do({ t: 'equip', uid: 'better' });
    a.run(50);
    expect(w.p.inv.gear.armor).toBe(better);
    expect(w.p.inv.bag.map((i) => i.uid)).toEqual(['plate', 'staff']);
    w.do({ t: 'equip', uid: 'staff' });
    w.do({ t: 'equip', uid: 'nonsense' });
    a.run(50);
    expect(w.p.inv.gear.weapon).toBeNull();
    // Worn gear cannot be destroyed by accident.
    w.do({ t: 'destroyItem', uid: 'better' });
    w.do({ t: 'unequip', slot: 'armor' });
    a.run(50);
    expect(w.p.stats).toEqual(playerStats('warrior', 1));
    expect(w.p.inv.bag.map((i) => i.uid)).toEqual(['plate', 'staff', 'better']);
  });
});

describe('experience', () => {
  it('pays everyone who took part and announces levels', () => {
    const { a, crew } = killChampion((a) => [a.join('warrior', 0, 4), a.join('mage', 0, 15)]);
    const each = xpForKill(ENEMIES.champion.xp, ENEMIES.champion.level, 1, 2);
    expect(a.events('xp').map((x) => x.amt)).toEqual([each, each]);
    expect(each).toBeGreaterThan(xpToNext(1));
    for (const s of crew) {
      expect(s.p.level).toBe(2);
      expect(s.p.self).toMatchObject({ xp: each - xpToNext(1), xpNext: xpToNext(2) });
      expect(s.p.hp).toBe(playerStats(s.p.classId, 2).maxHp);
    }
    expect(a.events('level').map((l) => l.lvl)).toEqual([2, 2]);
  });

  it('stops at the level cap', () => {
    const a = createArena(emptyField([]), 3);
    const w = a.join('warrior', 0, 0);
    grantXp(a.zone, w.p, 1e9, 'quest');
    expect(w.p.level).toBe(MAX_LEVEL);
    expect(w.p.self).toMatchObject({ xp: 0, xpNext: 0 });
    grantXp(a.zone, w.p, 500, 'quest');
    expect(w.p.self.xp).toBe(0);
  });
});

describe('death and respawn', () => {
  it('leaves a corpse that cannot act, then brings the player back whole with nothing lost', () => {
    const a = createArena(emptyField([mob('skirmisher')]), 3);
    const e = a.enemy('skirmisher');
    const m = a.join('mage', 0, 4);
    const robe = item('robe', 'robe');
    m.p.inv = { ...m.p.inv, bag: [robe] };
    m.p.self.xp = 50;
    m.p.hp = 5;
    a.run(15_000, () => m.p.state === 'dead');
    a.run(100);
    expect(a.events('death')).toMatchObject([{ id: m.p.id, by: e.id }]);
    const spot = { x: m.p.move.x, z: m.p.move.z };
    m.input.mx = 1;
    const req = m.cast('arcane_blast', e.id);
    m.do({ t: 'equip', uid: 'robe' });
    m.do({ t: 'auto', on: true });
    a.run(3000);
    expect(m.result(req)).toBe('dead');
    expect({ x: m.p.move.x, z: m.p.move.z }).toEqual(spot);
    expect(m.p.self.auto).toBe(false);
    expect(m.p.inv.gear.armor).toBeNull();
    expect(m.p.hp).toBe(0);

    m.halt();
    m.do({ t: 'respawn' });
    a.run(50);
    expect(m.p).toMatchObject({ state: 'idle', hp: m.p.stats.maxHp, level: 1 });
    expect(m.p.self).toMatchObject({ xp: 50, cds: {}, gcdEnd: 0 });
    expect(m.p.inv.bag).toEqual([robe]);
    expect(Math.hypot(m.p.move.x - a.zone.def.spawn.x, m.p.move.z - a.zone.def.spawn.z)).toBeLessThan(2);
    expect(m.messages.some((x) => x.t === 'zone')).toBe(true);
    expect(m.p.auras.map((x) => x.id)).toEqual(['spawn_shield']);
    // Living players cannot "respawn" as a free escape.
    m.p.move.z = 0;
    m.do({ t: 'respawn' });
    a.run(50);
    expect(m.p.move.z).toBeCloseTo(0, 1);
  });

  it('spawn protection absorbs everything and ends with the first hostile act', () => {
    const a = createArena(emptyField([mob('skirmisher')]), 3);
    const e = a.enemy('skirmisher');
    const r = a.join('ranger', 0, 15);
    die(a.zone, r.p, null);
    r.do({ t: 'respawn' });
    a.run(50);
    r.p.move.x = 0; r.p.move.z = 3;
    a.run(500);
    // Enemies leave the freshly risen alone.
    expect(e.state).toBe('idle');
    r.cast('quick_shot', e.id);
    a.run(50);
    expect(r.p.auras).toEqual([]);
    a.run(1000);
    expect(e.target).toBe(r.p.id);
  });
});
