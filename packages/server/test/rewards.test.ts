import { ABILITIES, CLASSES, ENEMIES, GCD_MS, hasted, INVENTORY_SIZE, MAX_LEVEL, canEquip, gearStats, playerStats, rollItem, xpForKill, xpToNext, type EnemySpawn, type ItemInstance } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { die } from '../src/sim/combat/death.ts';
import { canLoot } from '../src/sim/combat/loot.ts';
import { grantXp } from '../src/sim/combat/progression.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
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
    for (const i of w.p.inv.bag) expect(canEquip(i, 'warrior'), i.name).toBe(true);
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
  const on = (...bag: ItemInstance[]): { a: Arena; w: SimPlayer; send(m: Parameters<SimPlayer['do']>[0]): void; bag(): string[] } => {
    const a = createArena(emptyField([]), 3), w = a.join('warrior', 0, 0);
    w.p.level = 5;
    w.p.inv = { ...w.p.inv, bag };
    return { a, w, send: (m) => { w.do(m); a.run(50); }, bag: () => w.p.inv.bag.map((i) => i.uid) };
  };

  it('changes real stats, keeps the health percentage, and swaps in place', () => {
    const [plate, better, staff] = [item('plate', 'plate'), item('plate', 'better', 9), item('staff', 'staff')], { w, send, bag } = on(plate, better, staff);
    w.p.hp = w.p.stats.maxHp / 2;
    send({ t: 'equip', uid: 'plate' });
    // Putting it on makes it theirs.
    expect(w.p.inv.gear.chest).toEqual({ ...plate, bound: true });
    expect(w.p.stats).toEqual(playerStats('warrior', 5, { gear: [plate] }));
    expect(w.p.self.stats.armor).toBe(w.p.stats.armor);
    expect(w.p.hp / w.p.stats.maxHp).toBeCloseTo(0.5, 1);
    expect(w.p.inv.total).toEqual(gearStats([plate]));
    send({ t: 'equip', uid: 'better' });
    expect(w.p.inv.gear.chest?.uid).toBe('better');
    expect(bag()).toEqual(['plate', 'staff']);
    send({ t: 'equip', uid: 'staff' });
    send({ t: 'equip', uid: 'nonsense' });
    expect(w.p.inv.gear.mainhand).toBeNull();
    // Worn gear cannot be destroyed by accident.
    send({ t: 'destroyItem', uid: 'better' });
    send({ t: 'unequip', slot: 'chest' });
    expect(w.p.stats).toEqual(playerStats('warrior', 5));
    expect(bag()).toEqual(['plate', 'staff', 'better']);
  });

  it('asks for the level, and says which', () => {
    const { w, send } = on(item('plate', 'later', 20));
    send({ t: 'equip', uid: 'later' });
    expect(w.p.inv.gear.chest).toBeNull();
    expect(w.messages).toContainEqual({ t: 'notice', text: 'You need to be level 16 for that.', kind: 'error' });
  });

  it('a weapon for two hands takes both, needs room for what comes off, and lets go when a shield comes', () => {
    const { w, send, bag } = on(item('sword', 'sword'), item('shield', 'shield'), item('greatsword', 'great'));
    for (const uid of ['sword', 'shield']) send({ t: 'equip', uid });
    expect([w.p.inv.gear.mainhand?.uid, w.p.inv.gear.offhand?.uid]).toEqual(['sword', 'shield']);
    w.p.inv = { ...w.p.inv, bag: [...w.p.inv.bag, ...Array.from({ length: INVENTORY_SIZE - 1 }, (_, i) => item('ring', `r${i}`))] };
    send({ t: 'equip', uid: 'great' });
    expect(w.p.inv.gear.mainhand?.uid).toBe('sword');
    expect(w.messages).toContainEqual({ t: 'notice', text: 'Your bag is full.', kind: 'error' });
    send({ t: 'destroyItem', uid: 'r0' });
    send({ t: 'equip', uid: 'great' });
    expect([w.p.inv.gear.mainhand?.uid, w.p.inv.gear.offhand]).toEqual(['great', null]);
    expect(bag().slice(0, 2)).toEqual(['sword', 'shield']);
    expect(bag()).toHaveLength(INVENTORY_SIZE);
    send({ t: 'equip', uid: 'shield' });
    expect([w.p.inv.gear.mainhand, w.p.inv.gear.offhand?.uid]).toEqual([null, 'shield']);
  });

  it('knows two fingers: the free one first, the one that was asked for, and one for the other', () => {
    const { w, send } = on(item('ring', 'a', 2), item('ring', 'b', 6), item('ring', 'c', 7));
    for (const uid of ['a', 'b', 'c']) send({ t: 'equip', uid });
    // The worse one went.
    expect([w.p.inv.gear.finger1?.uid, w.p.inv.gear.finger2?.uid]).toEqual(['c', 'b']);
    send({ t: 'equip', uid: 'a', place: 'finger2' });
    expect(w.p.inv.gear.finger2?.uid).toBe('a');
    send({ t: 'swapWorn', a: 'finger1', b: 'finger2' });
    expect([w.p.inv.gear.finger1?.uid, w.p.inv.gear.finger2?.uid]).toEqual(['a', 'c']);
    send({ t: 'swapWorn', a: 'finger1', b: 'chest' });
    send({ t: 'equip', uid: 'b', place: 'head' });
    expect(w.p.inv.gear.head).toBeNull();
    expect([w.p.inv.gear.chest, w.p.inv.gear.finger1?.uid]).not.toContain(undefined);
  });

  it('only weapons can be changed in a fight, and that costs a moment; when it is over, everything can', () => {
    const a = createArena(emptyField([mob('skirmisher')]), 3), e = a.enemy('skirmisher'), w = a.join('warrior', 0, 6);
    w.p.level = 5;
    w.p.god = true;
    w.p.inv = { ...w.p.inv, bag: [item('sword', 'sword'), item('plate', 'plate')] };
    addThreatTo(a.zone, e, w.p.id, 5);
    a.run(100);
    w.do({ t: 'equip', uid: 'plate' });
    w.do({ t: 'equip', uid: 'sword' });
    a.run(50);
    expect(w.p.inv.gear.chest).toBeNull();
    expect(w.messages).toContainEqual({ t: 'notice', text: 'Only weapons can be changed in a fight.', kind: 'error' });
    expect(w.p.inv.gear.mainhand?.uid).toBe('sword');
    expect(w.p.self.gcdEnd).toBeGreaterThan(a.now + 500);
    // The moment the last of them is down, still out of breath.
    w.p.lastCombatAt = a.now;
    die(a.zone, e, w.p.id);
    a.run(100);
    expect(w.p.self.combat).toBe(true);
    w.do({ t: 'equip', uid: 'plate' });
    a.run(50);
    expect(w.p.inv.gear.chest?.uid).toBe('plate');
  });

  it('the bag can be put in order, by hand and by itself', () => {
    const { send, bag } = on(item('ring', 'ring'), item('staff', 'staff'), item('sword', 'sword'), item('plate', 'plate'));
    send({ t: 'moveItem', uid: 'ring', to: 2 });
    expect(bag()).toEqual(['sword', 'staff', 'ring', 'plate']);
    send({ t: 'moveItem', uid: 'sword', to: 30 });
    expect(bag()).toEqual(['staff', 'ring', 'plate', 'sword']);
    send({ t: 'sortBag' });
    // What a warrior cannot use goes to the back.
    expect(bag()).toEqual(['sword', 'plate', 'ring', 'staff']);
  });

  it('others see what one wears, as a whole and only when it changes', () => {
    const { a, w, send } = on(item('plate', 'plate'), item('ring', 'ring'));
    const seen = () => w.p.wire.gear;
    expect(seen()).toEqual({});
    send({ t: 'equip', uid: 'plate' });
    const now = seen();
    expect(now).toEqual({ chest: w.p.inv.gear.chest!.look });
    send({ t: 'moveItem', uid: 'ring', to: 5 });
    a.run(100);
    expect(seen()).toBe(now);
    // A ring is nobody's business.
    send({ t: 'equip', uid: 'ring' });
    expect(seen()).toEqual({ chest: w.p.inv.gear.chest!.look });
  });

  /** A level 5 mage and something that stands still and hits back softly. */
  function bout(extra: Partial<SimPlayer['p']['stats']>): { a: Arena; m: SimPlayer; e: EnemyEntity } {
    const a = createArena(emptyField([mob('skirmisher', 0, 0, { level: 5 })]), 5), m = a.join('mage', 0, 14), e = a.enemy('skirmisher');
    m.p.level = 5;
    e.def = { ...e.def, abilities: [], speed: 0, chaseSpeed: 0, auto: { ...e.def.auto, range: 50 } };
    e.stats = { ...e.stats, maxHp: 1e9, crit: 0 };
    e.hp = 1e9;
    m.p.stats = { ...m.p.stats, maxHp: 1e6, ...extra };
    m.p.hp = 1e6;
    m.face(e.id);
    a.run(50);
    return { a, m, e };
  }

  it('haste shortens casts and the pause between abilities, to the same millisecond as the client works it out', () => {
    for (const haste of [0, 0.25]) {
      const { a, m, e } = bout({ haste }), req = m.cast('firebolt', e.id);
      a.run(50);
      expect(m.result(req)).toBeNull();
      expect(m.p.cast!.end - m.p.cast!.start).toBeCloseTo(hasted(ABILITIES.firebolt!.castMs, haste), 1);
      expect(m.p.self.gcdEnd - m.p.cast!.start).toBeCloseTo(hasted(GCD_MS, haste), 1);
    }
  });

  it('guard takes the edge off every blow, whatever kind it is', () => {
    const taken = (guard: number): number => { const { a, m, e } = bout({ guard, armor: 0 }); addThreatTo(a.zone, e, m.p.id, 5); a.run(20_000); return 1e6 - m.p.hp; };
    expect(taken(0.2) / taken(0)).toBeCloseTo(0.8, 1);
  });

  it('spirit brings mana back faster, and mends more', () => {
    const { a, m } = bout({ spirit: 0.5, crit: 0 });
    m.p.lastCombatAt = Infinity;
    m.p.self.res = 0;
    a.run(4000);
    expect(m.p.self.res).toBeCloseTo(CLASSES.mage.resource.regen * 4 * 2, 0);
    expect(snapshotAttacker(m.p).mending).toBe(1.5);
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
    expect(m.p.inv.gear.chest).toBeNull();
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
