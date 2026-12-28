import { describe, expect, it } from 'vitest';
import { clockAt, onRide, rideOf } from '@frontier/shared';
import type { DungeonLife } from '../src/world/instances/life.ts';
import { ABBEY, house, spot } from './abbeyHouse.ts';

/** The dead who can be laid to rest, those who light candles, and being carried in for one of them. */
const phase = (l: DungeonLife): string => clockAt(ABBEY.clocks![0]!, l.clocks.bell!, l.zone.now).phase, some = (l: DungeonLife, id: string) => [...l.packs.get(id)!.alive].map((k) => l.zone.enemies.get(k)!);
describe('the dark row', () => {
  it('gets up at the stroke for whoever comes, and never again once she has her pennies', () => {
    for (const laid of [false, true]) {
      const h = house(1), { l, p } = h; h.run(1000); if (laid) { h.use(p, 'penny_bowl'); h.use(p, 'hanna'); expect(l.done.has('use:hanna')).toBe(true); }
      const lies = some(l, 'lain_west'), e = lies[0]!; h.put(p, 83, 131); for (let i = 0; i < 2000 && phase(l) !== 'still'; i++) h.run(50); h.put(p, e.move.x + 0.4, e.move.z + 2.2); p.god = true; h.run(4000);
      expect(lies.some((x) => x.threat.entries.size > 0), String(laid)).toBe(!laid); if (laid) expect(e.ai.doing).toBe('sleep');
    }
  }, 60_000);
  it('two pennies are two pennies, wherever they come from', () => {
    for (const from of ['penny_bowl', 'loose_step', 'twelfth_pennies']) { const h = house(1); h.p.god = true; h.empty(); h.use(h.p, 'hanna'); expect(h.l.done.has('use:hanna')).toBe(false); h.use(h.p, from); expect(h.l.done.has('pennies'), from).toBe(true); h.use(h.p, 'hanna'); expect(h.l.done.has('use:hanna'), from).toBe(true); }
  });
});
describe('candles', () => {
  it('whichever of them somebody snuffs, he who lights them comes to it, and goes back to his round', () => {
    const h = house(1), { l, p } = h; p.god = true; l.hidden.add(p.id);
    for (const k of [1, 2, 3, 4]) { const at = ABBEY.marks[`candle_${k}`]!, f = l.fixtures.get(`candle_${k}`)!; let near = Infinity; for (let i = 0; i < 2000 && phase(l) !== 'go'; i++) h.run(50); h.use(p, f.fixture!.id); h.put(p, 83, 131); const w = some(l, 'lamplighters')[0]!; h.run(34_000, () => { near = Math.min(near, Math.hypot(w.move.x - at.x, w.move.z - at.z)); }); expect(near, `candle ${k}`).toBeLessThan(2.5); h.run(30_000); expect(l.packs.get('lamplighters')!.errand, `candle ${k}`).toBeNull(); }
  }, 60_000);
});
describe('the boat', () => {
  it('carries whoever lies down in it, unhurt and unseen, to the table, and the needles look up', () => {
    const h = house(2), { l, p } = h, q = h.all[1]!, r = rideOf(ABBEY, 'barrow_boat')!; for (const id of [...l.packs.get('crane_gang')!.alive]) l.zone.enemies.delete(id); h.put(q, 43.6, 5); h.use(p, 'barrow_boat'); expect(p.aboard).toBe(true); h.run(3000); expect(q.aboard).toBe(true);
    const w = l.riders.get(p.id)!, at = onRide(r, w, l.zone.now, { x: 0, y: 0, z: 0, yaw: 0 }); expect(Math.hypot(p.move.x - at.x, p.move.z - at.z)).toBeLessThan(0.5); const hp = p.hp; h.run(26_000); expect(p.hp).toBe(hp); h.run(5000); expect(p.aboard).toBe(false);
    const t = spot(ABBEY.marks.table!); for (const x of h.all) expect(Math.hypot(x.move.x - t.x, x.move.z - t.z)).toBeLessThan(4); expect(some(l, 'sewers').some((e) => e.threat.entries.size > 0)).toBe(true);
  }, 60_000);
});
