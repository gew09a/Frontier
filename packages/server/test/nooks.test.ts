import { BRIARVALE, GOODS, NOOKS, PEOPLE, collisionForZone, nookAt, nookSpots, resolveCollisions, valeHeight } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createArena } from '../../../tests/bots/arena.ts';
import { findsFrom } from '../src/db/tales.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';

const world = collisionForZone(BRIARVALE);
/** Somewhere to stand in this one, if there is any such place. */
function stand(o: { id: string; x: number; z: number; r: number }): { x: number; z: number } | null {
  for (let q = 0; q < o.r; q += 0.4) for (let i = 0; i < 24; i++) {
    const x = o.x + Math.sin((i / 24) * Math.PI * 2) * q, z = o.z + Math.cos((i / 24) * Math.PI * 2) * q, at = resolveCollisions(world, x, z, 0.4);
    if (Math.hypot(at.x - x, at.z - z) < 0.01 && nookAt(x, z)?.id === o.id) return { x, z };
  }
  return null;
}

describe('ways in and ways up', () => {
  it('each sort has at least one place in the vale where one can stand', () => {
    expect(new Set(NOOKS.map((n) => n.id)).size).toBe(NOOKS.length);
    for (const n of NOOKS) {
      const spots = nookSpots().filter((s) => s.id === n.id);
      expect(spots.length, n.id).toBeGreaterThan(0);
      expect(spots.some((s) => stand(s) !== null), `${n.id}: nowhere to stand`).toBe(true);
      for (const g of Object.keys(n.goods ?? {})) expect(GOODS[g], `${n.id}: ${g}`).toBeDefined();
      // Two short breaths on a card, and nobody has to scroll.
      expect(n.line.length, n.id).toBeLessThan(64);
      expect(n.line, n.id).not.toMatch(/\.$|\u2014|\.\.\./);
    }
  });
  it('is up where it says up', () => {
    for (const n of NOOKS) if (n.up !== undefined) { const s = nookSpots().map((o) => (o.id === n.id ? stand(o) : null)).find((o) => o !== null)!; expect(valeHeight(s.x, s.z), n.id).toBeGreaterThan(n.up); }
  });
  it('counts once, pays a little, and is still known tomorrow', () => {
    const a = createArena(BRIARVALE, 4, { start: 'briarvale' }), s = a.join('mage'), inn = stand(nookSpots().find((o) => o.id === 'find:nook_inn')!)!, xp = s.p.self.xp;
    teleportPlayer(a.zone, s.p, inn.x, inn.z);
    a.run(1000);
    expect(a.events('nook').map((e) => e.id)).toEqual(['find:nook_inn']);
    expect(s.p.self.xp - xp).toBe(NOOKS.find((n) => n.id === 'find:nook_inn')!.xp);
    expect(s.p.inv.goods.stew).toBe(1);
    teleportPlayer(a.zone, s.p, 0, 130); a.run(1000);
    teleportPlayer(a.zone, s.p, inn.x, inn.z); a.run(1000);
    expect(a.events('nook')).toHaveLength(1);
    expect(findsFrom(JSON.parse(JSON.stringify(s.p.finds)))).toEqual({ 'find:nook_inn': 2 });
  });
  it('Posy stands behind her bar, within reach of whoever leans on it', () => {
    const { x, z } = PEOPLE.posy, at = resolveCollisions(world, x, z, 0.4);
    expect(Math.hypot(at.x - x, at.z - z)).toBeLessThan(0.05);
    expect(nookAt(x, z)?.id).toBe('find:nook_inn');
  });
});
