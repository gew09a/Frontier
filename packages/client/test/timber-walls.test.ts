import { describe, expect, it } from 'vitest';
import { DUNGEONS, groundOf } from '@frontier/shared';
import { STONES } from '../src/render/env/dungeon/world/gothic.ts';
import { Mason } from '../src/render/env/dungeon/world/mason.ts';
import { footed, houseWalls, type RoomsPlan } from '../src/render/env/dungeon/world/rooms.ts';

const def = DUNGEONS.sunken_mill, g = groundOf('sunken_mill'), t = g.tiers[0]!, room = 'tally';
const plan = (timber?: readonly string[], open = true): RoomsPlan => ({ stone: STONES.sand, outside: () => open, roomOf: (id) => def.rooms.find((r) => r.id === id)!, tiers: g.tiers, bare: new Set(), ...(timber ? { timber: new Set(timber) } : {}), seed: 5 });
const laid = (p: RoomsPlan, plain = false): Mason => { const m = new Mason(plain); houseWalls(m, t, p); return m; };
const places = (m: Mason): number[] => Array.from(m.build(null)!.getAttribute('position').array);

describe('walls of boards', () => {
  it('leave every wall alone that nobody asked for', () => {
    expect(places(laid(plan([])))).toEqual(places(laid(plan())));
  });
  it('stand on the same line as those of stone and come no further into the room than a post', () => {
    const only = (id: string): RoomsPlan => ({ ...plan([id]), bare: new Set(def.rooms.map((r) => r.id).filter((r) => r !== id)) }), walls = [...footed(t).filter((w) => w.kind === 'wall' && w.room === room), ...t.lintels.filter((l) => l.room === room)];
    expect(walls.length).toBeGreaterThan(3);
    for (const open of [true, false]) {
      const p = places(laid({ ...only(room), outside: () => open })); let most = 0; expect(p.length).toBeGreaterThan(300);
      for (let i = 0; i < p.length; i += 3) {
        const x = p[i]!, z = p[i + 2]!; expect(Number.isFinite(x + p[i + 1]! + z)).toBe(true);
        if (t.at(x, z)?.room.id !== room) continue;
        most = Math.max(most, Math.min(...walls.map((w) => { const l = Math.hypot(w.bx - w.ax, w.bz - w.az), u = Math.max(0, Math.min(1, ((x - w.ax) * (w.bx - w.ax) + (z - w.az) * (w.bz - w.az)) / (l * l))); return Math.hypot(x - w.ax - (w.bx - w.ax) * u, z - w.az - (w.bz - w.az) * u); })));
      }
      expect(most).toBeLessThan(0.3);
    }
  });
  it('cost no more than stone, near and far', () => {
    const all = def.rooms.map((r) => r.id); for (const plain of [true, false]) expect(laid(plan(all), plain).triangles).toBeLessThan(laid(plan(), plain).triangles * 1.05);
  });
});
