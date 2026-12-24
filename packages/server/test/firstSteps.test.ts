import { BRIARVALE, LESSONS, PEOPLE, TALES, VALE_STRAW, type ClassId } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { setTale } from '../src/world/vale/tales.ts';

const TRAINER = { warrior: 'ysolde', mage: 'quillon', ranger: 'tamsin' } as const;
const beside = (a: Arena, s: SimPlayer, x: number, z: number): void => { teleportPlayer(a.zone, s.p, x, z); a.run(200); };

describe.each(['warrior', 'mage', 'ranger'] as const)('the first five minutes of a %s', (c: ClassId) => {
  it('bring a free lesson, somebody to try it on who does not hit back, a weapon and level 2', () => {
    const a = createArena(BRIARVALE, 4, { start: 'briarvale' }), s = a.join(c), who = PEOPLE[TRAINER[c]], first = LESSONS[c][0]!, straw = VALE_STRAW.find((o) => o.classId === c)!;
    // As if from Hobb: with what the errand to him has paid.
    setTale(s.p, 'tale:lesson', 'ready');
    s.p.self.xp += TALES['tale:welcome']!.rewards.xp;
    beside(a, s, who.x + 1, who.z + 1);
    expect(s.p.self.known[first.abil]).toBeUndefined();
    s.do({ t: 'quest', action: 'turnin', questId: 'tale:lesson' });
    a.run(200);
    expect(s.p.self.known[first.abil]).toBe(1);
    expect(a.events('learned').map((e) => e.abil)).toEqual([first.abil]);
    s.do({ t: 'quest', action: 'accept', questId: `tale:drill_${c}` });
    a.run(1200);
    const mine = s.p.tales.active.find((t) => t.id === `tale:drill_${c}`);
    expect(mine).toBeDefined();
    const last = [...s.messages].reverse().find((m) => m.t === 'tales')!;
    expect(last.t === 'tales' && last.log.find((t) => t.id === mine!.id)!.goals[0]).toMatchObject({ x: Math.round(straw.x), z: Math.round(straw.z) });
    beside(a, s, straw.x, straw.z + 2);
    const man = a.enemy('straw_man', a.zone.enemies.size ? [...a.zone.enemies.values()].filter((e) => e.def.id === 'straw_man').findIndex((e) => Math.hypot(e.move.x - straw.x, e.move.z - straw.z) < 2) : 0), at = { ...man.move }, hp = s.p.hp;
    s.face(man.id); s.attack(man.id);
    let struck = 0;
    a.run(60_000, () => { if (a.now % 1500 < 50) { s.face(man.id); s.cast(first.abil, man.id); struck++; } return man.state === 'dead'; });
    expect(man.state).toBe('dead');
    expect(struck).toBeGreaterThan(1);
    // He has not moved, and nobody has been hurt.
    expect(Math.hypot(man.move.x - at.x, man.move.z - at.z)).toBeLessThan(0.1);
    expect(s.p.hp).toBe(hp);
    beside(a, s, who.x + 1, who.z + 1);
    s.do({ t: 'quest', action: 'turnin', questId: `tale:drill_${c}` });
    a.run(200);
    expect(s.p.level).toBe(2);
    expect(s.p.inv.bag.some((i) => i.rarity === 'uncommon')).toBe(true);
    a.run(12_000);
    expect([...a.zone.enemies.values()].filter((e) => e.def.id === 'straw_man' && e.state !== 'dead')).toHaveLength(VALE_STRAW.length);
  });
});

describe('Pip', () => {
  it('runs along to the gate and no further, and is there when one comes back', () => {
    const a = createArena(BRIARVALE, 4, { start: 'briarvale' }), s = a.join('warrior'), pip = (): { x: number; z: number } => [...a.zone.npcs.values()].find((e) => e.person?.id === 'pip')!.move, home = { x: PEOPLE.pip.x, z: PEOPLE.pip.z };
    const said = (): string[] => a.events('say').map((e) => e.text), walk = (x: number, z: number, ms: number): void => { a.run(ms, () => { const d = s.walkTo(x, z); s.input.yaw = Math.atan2(x - s.p.move.x, z - s.p.move.z); return d < 1.5; }); s.halt(); };
    s.p.god = true;
    a.run(3000);
    expect(Math.hypot(pip().x - home.x, pip().z - home.z)).toBeLessThan(0.5);
    setTale(s.p, 'tale:drill_warrior', 'done'); setTale(s.p, 'tale:farm', 'active');
    beside(a, s, 8, 121.5);
    walk(-20, 121.5, 12_000);
    expect(Math.hypot(pip().x - s.p.move.x, pip().z - s.p.move.z)).toBeLessThan(6);
    expect(said().some((t) => /two hundred and fifteen/.test(t))).toBe(true);
    walk(-60, 121, 12_000);
    a.run(12_000);
    expect(pip().x).toBeGreaterThan(-43);
    expect(said().some((t) => /not allowed past here/.test(t))).toBe(true);
    beside(a, s, -152, 190);
    a.run(40_000);
    expect(Math.hypot(pip().x - home.x, pip().z - home.z)).toBeLessThan(1);
    beside(a, s, -40, 121);
    a.run(9000);
    expect(said()).toContain('You came BACK!');
    expect(Math.hypot(pip().x - s.p.move.x, pip().z - s.p.move.z)).toBeLessThan(4);
    a.run(60_000);
    expect(Math.hypot(pip().x - home.x, pip().z - home.z)).toBeLessThan(1);
    expect(said().filter((t) => t === 'You came BACK!')).toHaveLength(1);
  });
});

