import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
import { ABILITIES, TREES, abilitiesForClass, fillTree, type Ability, type ClassId } from '@frontier/shared';
import { EDGE, PIT, PIT_GATES, PVP, edgeOf, edgeOver, usualKit } from '@frontier/shared/proving';
import { createArena, emptyField, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { school } from '../../../tests/bots/school.ts';
import { recalcStats } from '../src/sim/combat/progression.ts';
import { resetCasting } from '../src/sim/combat/playerCasts.ts';
import { refreshBuild } from '../src/world/talents.ts';
import { createDuel } from '../src/world/proving/duel.ts';

/** One against one and a friend of his: a, his rival, his friend. */
function ring(c: ClassId, tree = 0, others: ClassId = 'warrior', far = 2.5) {
  const a = createArena(emptyField([]), 5), me = a.join(c, 0, 0), foe = a.join(others, 0, far), friend = a.join(others, 1.2, far);
  const sides = new Map([[me.p.id, 0], [friend.p.id, 0], [foe.p.id, 1]]), state = { live: true };
  a.zone.duel = createDuel((id) => sides.get(id) ?? null, () => state.live);
  for (const s of a.players) { school(s.p, 20); s.p.talents = fillTree(TREES[s.p.classId][s === me ? tree : 0]!, 15); refreshBuild(s.p); recalcStats(s.p); s.p.hound = s.p.build.known.call_hound !== undefined; s.p.hp = s.p.stats.maxHp = 5000; }
  me.face(foe.p.id); foe.face(me.p.id); a.run(100);
  return { a, me, foe, friend, state };
}
const use = (a: Arena, s: SimPlayer, abil: string, target: number | null, ms = 3500): number => { resetCasting(s.p); s.p.self.res = s.p.self.mres; const n = s.cast(abil, target); a.run(ms); return n; };
const everything = (['warrior', 'mage', 'ranger'] as const).flatMap((c) => TREES[c].flatMap((t, i) => abilitiesForClass(c).filter((d) => ring(c, i).me.p.build.known[d.id]).map((d) => [c, i, t.id, d.id] as const)));
const hurts = (d: Ability | (typeof ABILITIES)[string]): boolean => !!d && d.target !== 'ally' && (d.target === 'enemy' || d.effects.some((f) => f.t === 'damage' || (f.t === 'aura' && f.on === 'target' && !('allies' in d && d.allies))));

describe('players against each other', () => {
  it('knows every ability that is there', () => { expect(new Set(everything.map((e) => e[3])).size).toBeGreaterThan(40); });

  it.each(everything.filter((e) => hurts(ABILITIES[e[3]]!)))('%s %i %s: %s reaches the rival and never the friend', (c, tree, _name, abil) => {
    const { a, me, foe, friend } = ring(c, tree);
    a.run(1500);
    const n = use(a, me, abil, foe.p.id);
    expect(me.result(n)).toBe(null);
    const at = (id: number): number => a.log.filter((e) => ('dst' in e && e.dst === id && e.src !== id && (e.e === 'dmg' || e.e === 'aura'))).length;
    expect(at(foe.p.id)).toBeGreaterThan(0);
    expect(a.log.filter((e) => e.e === 'dmg' && e.dst === friend.p.id)).toEqual([]);
    expect(friend.p.activeAuras.filter((x) => x.def.harmful).map((x) => x.def.id)).toEqual([]);
  });

  it('refuses a friend as a target, and helps nobody on the other side', () => {
    const { a, me, foe, friend } = ring('mage', 2);
    expect(me.result(use(a, me, 'firebolt', friend.p.id))).toBe('badTarget');
    me.p.hp = 1000; foe.p.hp = 1000;
    use(a, me, 'arcane_mend', foe.p.id);
    expect(a.events('heal').map((e) => e.dst)).toContain(me.p.id); expect(a.events('heal').map((e) => e.dst)).not.toContain(foe.p.id);
    friend.p.hp = 1000; use(a, me, 'arcane_mend', friend.p.id);
    expect(a.events('heal').map((e) => e.dst)).toContain(friend.p.id);
  });
  it('strikes and bites by itself, as against an enemy', () => {
    const { a, me, foe } = ring('ranger', 2); me.attack(foe.p.id); a.run(6000);
    const src = new Set(a.events('dmg').filter((e) => e.dst === foe.p.id).map((e) => e.src));
    expect(src.has(me.p.id)).toBe(true); expect(src.size).toBe(2); expect(foe.p.self.combat).toBe(true);
  });
  it('hurts nobody before it begins and after it is over, whatever is still in the air or in the blood', () => {
    const { a, me, foe, state } = ring('mage');
    use(a, me, 'ember_brand', foe.p.id, 300); state.live = false; const hp = foe.p.hp; a.run(8000);
    expect(foe.p.hp).toBeGreaterThanOrEqual(hp); expect(me.result(use(a, me, 'firebolt', foe.p.id))).toBe('badTarget');
  });
  it('holds nobody for ever: shorter every time, and then not at all', () => {
    const { a, me, foe } = ring('warrior'), ms: number[] = [];
    for (let i = 0; i < 5; i++) { resetCasting(me.p); const from = a.now; me.cast('shield_bash', foe.p.id); a.run(200); while (foe.p.mods.stunned) a.run(50); ms.push(a.now - from); }
    expect(ms[0]).toBeGreaterThan(1400); expect(ms[1]).toBeLessThan(ms[0]! * 0.7); expect(ms[2]).toBeLessThan(ms[1]!); expect(ms.slice(3)).toEqual([200, 200]);
    a.run(PVP.again.withinMs); resetCasting(me.p); me.cast('shield_bash', foe.p.id); a.run(1500); expect(foe.p.mods.stunned).toBe(true);
  });
  it('stops a cast, and keeps the other one from casting again for a while, but not from what goes off at once', () => {
    const { a, me, foe } = ring('ranger', 0, 'mage', 8);
    foe.cast('firebolt', me.p.id); a.run(600); expect(foe.p.casting).not.toBe(null);
    me.cast('rattling_shot', foe.p.id); a.run(300); expect(foe.p.casting).toBe(null);
    expect(foe.result(foe.cast('firebolt', me.p.id))).toBe('pending'); a.run(200);
    const n = foe.cast('firebolt', me.p.id); a.run(100); expect(foe.result(n)).toBe('cooldown');
    const k = foe.cast('arcane_blast', me.p.id); a.run(100); expect(foe.result(k)).toBe(null);
    a.run(3200); const l = foe.cast('firebolt', me.p.id); a.run(100); expect(foe.result(l)).toBe(null);
  });
  it('lets somebody fall without losing anything', () => {
    const { a, me, foe } = ring('warrior'), gear = foe.p.inv; me.attack(foe.p.id); a.run(500); foe.p.hp = 5; use(a, me, 'savage_strike', foe.p.id, 1000);
    expect(foe.p.state).toBe('dead'); expect(a.events('death')).toMatchObject([{ id: foe.p.id, by: me.p.id }]); expect(foe.p.inv).toBe(gear); expect(a.events('xp')).toEqual([]); expect(me.p.self.auto).toBe(false);
  });
  it('goes by walls as well', () => {
    const a = createArena(PIT, 1), me = a.join('mage', -18.5, -8), foe = a.join('mage', -18.5, 4), sides = new Map([[me.p.id, 0], [foe.p.id, 1]]);
    a.zone.duel = createDuel((id) => sides.get(id) ?? null, () => true); a.zone.collision.swap(PIT_GATES, []); me.face(foe.p.id); a.run(100);
    expect(me.result(use(a, me, 'firebolt', foe.p.id, 100))).toBe('los');
  });
});

describe('everywhere else', () => {
  it('no player is ever a target for another one', () => {
    const a = createArena(emptyField([]), 5), me = a.join('mage', 0, 0), other = a.join('warrior', 0, 4);
    me.face(other.p.id); a.run(100);
    expect(a.zone.duel).toBe(null); expect(me.result(use(a, me, 'firebolt', other.p.id))).toBe('badTarget');
    use(a, me, 'frost_nova', null); expect(a.events('dmg')).toEqual([]); expect(other.p.hp).toBe(other.p.stats.maxHp);
  });
});

describe('what a blow is worth', () => {
  it('is less among people than against enemies, and depends on who they are', () => {
    const d = createDuel(() => null, () => true, (id) => (id === 1 ? usualKit('warrior', 'bulwark') : id === 2 ? usualKit('mage', 'cinderwright') : null));
    expect(d.worth(3, 4)).toBe(PVP.damage);
    expect(d.worth(2, 1)).toBeCloseTo(PVP.damage * edgeOver(usualKit('mage', 'cinderwright'), usualKit('warrior', 'bulwark'))); expect(d.worth(2, 1)).not.toBeCloseTo(d.worth(1, 2));
  });
  it('goes evenly from one rank to the next, and never makes anybody worth twice as much', () => {
    for (const c of ['warrior', 'mage', 'ranger'] as const) for (const { id } of TREES[c]) {
      const at = (rank: number): number => edgeOf({ tree: id, rank });
      expect(at(0)).toBe(EDGE[id][0]); expect(at(1)).toBe(EDGE[id][0]); expect(at(4)).toBe(EDGE[id][1]); expect(at(16)).toBe(EDGE[id][4]); expect(at(99)).toBe(EDGE[id][4]);
      expect(at(7)).toBeCloseTo((EDGE[id][1] + EDGE[id][2]) / 2);
      for (let r = 1; r <= 16; r++) { expect(at(r)).toBeGreaterThan(0.85); expect(at(r)).toBeLessThan(1.15); }
    }
  });
});
