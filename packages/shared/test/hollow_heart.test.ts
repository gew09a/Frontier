import { describe, expect, it } from 'vitest';
import { DUNGEONS, ENEMIES, groundOf, insideShape, type EnemyAbilityDef } from '../src/index.ts';
import { playThrough } from '../src/dungeons/check.ts';
import { HEART_ABILITIES } from '../src/dungeons/hollow_heart/people.ts';
import { DIAL, KNOTS } from '../src/dungeons/hollow_heart/layout.ts';
import { TALES } from '../src/realm/tables.ts';

const def = DUNGEONS.hollow_heart, ground = groundOf('hollow_heart'), abil = (id: string): EnemyAbilityDef => HEART_ABILITIES.find((a) => a.id === id)!, mark = (id: string): { x: number; z: number; yaw?: number } => def.marks[id]!;
/** Every metre of floor of a room. */
function floorOf(room: string): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [], { minX, maxX, minZ, maxZ } = ground.bounds;
  for (let x = minX; x < maxX; x++) for (let z = minZ; z < maxZ; z++) if (ground.roomAt(x, z)?.id === room) out.push({ x, z });
  return out;
}

describe('the Hollow Heart', () => {
  it('only goes up: every checkpoint lies above the one before, or as high', () => {
    const ys = def.checkpoints.map((c) => ground.height(c.x, c.z));
    for (let i = 1; i < ys.length; i++) expect(ys[i]!, def.checkpoints[i]!.id).toBeGreaterThan(ys[i - 1]!);
  });
  it('is played from the crack to the heart, and what stands beside the way is not on it', () => {
    const { order } = playThrough(def), at = (e: string): number => order.indexOf(e);
    for (const [a, b] of [['boss:ames:down', 'boss:vat:down'], ['boss:vat:down', 'use:spigot'], ['use:spigot', 'boss:deathwatch:down'], ['boss:deathwatch:down', 'boss:stayed:down'], ['boss:stayed:down', 'boss:subtenant:down'], ['use:warm_patch', 'use:chest_window'], ['boss:deathwatch:down', 'use:hatch']] as const) { expect(at(a), a).toBeGreaterThanOrEqual(0); expect(at(a), `${a} before ${b}`).toBeLessThan(at(b)); }
  });
  it('has those the quests of the Elderwood ask for', () => {
    const asked = Object.values(TALES).flatMap((t) => t.goals).flatMap((g) => (g.t === 'kill' && g.inside === 'hollow_heart' ? g.enemies : []));
    expect(asked.length).toBeGreaterThan(1);
    for (const e of asked) expect(def.bosses.some((b) => b.enemy === e), e).toBe(true);
  });
  it('has a wheel beside every tap, and somebody standing at it is out of its jet when it opens', () => {
    const jet = def.hazards.find((h) => h.id === 'spout')!.shape as { len: number; thick: number };
    for (const k of ['n', 'e', 's', 'w']) {
      const w = def.fixtures.find((f) => f.id === `wheel_${k}`)!, t = mark(`tap_${k}`), x = w.x + Math.sin(w.yaw) * 1.1, z = w.z + Math.cos(w.yaw) * 1.1;
      expect(w.again).toBe(true); expect(Math.hypot(w.x - t.x, w.z - t.z), k).toBeLessThan(5);
      expect(insideShape({ k: 'line', len: jet.len, width: jet.thick }, t.x, t.z, t.yaw!, x, z), `the jet of ${k} reaches its own wheel`).toBe(false);
    }
  });
  it('has three knotholes above the dust, with room for five in each', () => {
    const { levels } = def.pools.find((p) => p.id === 'dust')!;
    for (const k of KNOTS) {
      const dry = floorOf('clock').filter((p) => Math.hypot(p.x - k.x, p.z - k.z) < 3.2 && ground.height(p.x, p.z) > levels.flood! + 0.12);
      expect(dry.length, `knothole at ${k.x}, ${k.z}`).toBeGreaterThanOrEqual(5);
      // From where he stands one gets there while he counts.
      expect(Math.hypot(k.x - DIAL.x, k.z - DIAL.z)).toBeLessThan((abil('e_twelve').castMs / 1000) * 3.4);
    }
  });
  it('has two halves in its last room: one is his, and nobody can say that both were', () => {
    const { shape } = abil('e_its_side').telegraph!, his = (h: string, x: number, z: number): boolean => insideShape(shape, mark(h).x, mark(h).z, mark(h).yaw!, x, z);
    for (const [a, b] of [['half_w', 'half_e'], ['half_n', 'half_s']] as const) {
      const all = floorOf('heart'), in_a = all.filter((p) => his(a, p.x, p.z)), in_b = all.filter((p) => his(b, p.x, p.z));
      expect(all.filter((p) => his(a, p.x, p.z) && his(b, p.x, p.z)).length, `${a} and ${b}`).toBeLessThan(all.length * 0.05);
      for (const half of [in_a, in_b]) { expect(half.length / all.length).toBeGreaterThan(0.38); expect(half.length / all.length).toBeLessThan(0.62); }
    }
  });
  it('leaves one lit corner when the lease is up, big enough for five and near enough to run to', () => {
    const { shape, } = abil('e_lease_is_up').telegraph! as { shape: { k: 'ring'; inner: number; r: number } }, all = floorOf('heart');
    for (const m of ['amber_n', 'amber_e', 'amber_s', 'amber_w']) {
      const { x, z } = mark(m);
      expect(all.filter((p) => Math.hypot(p.x - x, p.z - z) < shape.inner - 0.4).length, m).toBeGreaterThanOrEqual(12);
      expect(Math.max(...all.map((p) => Math.hypot(p.x - x, p.z - z))), `${m}: everything else is dark`).toBeLessThan(shape.r);
      expect(Math.max(...all.map((p) => Math.hypot(p.x - x, p.z - z))) - shape.inner).toBeLessThan((abil('e_lease_is_up').castMs / 1000) * 7);
    }
  });
  it('teaches before it asks: what a boss does that has to be broken, jumped or left in a line, somebody ordinary has done', () => {
    const met = new Set(def.packs.flatMap((p) => p.members.flatMap((m) => ENEMIES[m.enemy].abilities))), has = (f: (a: EnemyAbilityDef) => boolean): boolean => HEART_ABILITIES.some((a) => met.has(a.id) && f(a));
    expect(has((a) => a.interruptible && a.telegraph !== undefined), 'a cast to break or to run from').toBe(true);
    for (const k of ['line', 'ring', 'cone', 'circle'] as const) expect(has((a) => a.telegraph?.shape.k === k), k).toBe(true);
    expect(has((a) => a.effects.some((e) => e.t === 'aura' && e.aura === 'set_fast')), 'something that holds the feet').toBe(true);
  });
});
