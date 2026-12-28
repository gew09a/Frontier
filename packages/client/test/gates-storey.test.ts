import { DUNGEONS, groundOf, type DungeonId } from '@frontier/shared';
import type { Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { createGates } from '../src/render/env/dungeon/gates.ts';

/** A shut door nobody sees is the worst thing a house can have: the one on the night bridge hung under the valley, and people ran into nothing. */
describe('gates stand where they shut', () => {
  it.each(Object.keys(DUNGEONS) as DungeonId[])('%s: each of them on its own storey, and there for whoever is in its room', (id) => {
    const def = DUNGEONS[id], g = groundOf(id), made = createGates(def, g, (_x, _y, _z, _a, _b, _c, _r, out) => { out[0] = out[1] = out[2] = 1; }), wrong: string[] = [];
    for (const d of def.gates) {
      const t = (d.tier && g.tiers.find((q) => q.id === d.tier)) || g, y = t.height(d.x, d.z), room = ('at' in t ? t.at(d.x, d.z)?.room.id : undefined) ?? g.roomAt(d.x, d.z)?.id, mine = made.object.children.filter((m) => m.name === `gate:${d.kind}` && Math.hypot(m.position.x - d.x, m.position.z - d.z) <= d.w);
      if (!mine.length) continue;
      if (!mine.some((m) => m.position.y > y - 0.5 && m.position.y < y + d.h + 0.5)) wrong.push(`${d.id}: drawn at ${mine.map((m) => m.position.y.toFixed(1)).join(', ')}, stands at ${y.toFixed(1)}`);
      made.refresh(new Set(room ? [room] : [])); if (!mine.some((m) => m.layers.mask === 1)) wrong.push(`${d.id}: not seen from ${room}`);
    }
    made.dispose(); expect(wrong).toEqual([]);
  });
  it('nothing of a gate that goes up is seen above its lintel, and below it nothing is missing', () => {
    const def = DUNGEONS.drowned_abbey, g = groundOf('drowned_abbey'), d = def.gates.find((q) => q.id === 'hythe_gate')!, y = g.height(d.x, d.z), made = createGates(def, g, (_x, _y, _z, _a, _b, _c, _r, out) => { out[0] = out[1] = out[2] = 1; });
    const mine = made.object.children.filter((m) => m.name === `gate:${d.kind}` && Math.hypot(m.position.x - d.x, m.position.z - d.z) < 0.1) as Mesh[]; expect(mine).toHaveLength(2);
    const span = (): [number, number] => { let lo = Infinity, hi = -Infinity; for (const m of mine) { if (!m.visible) continue; const q = m.geometry, n = q.index?.count ?? q.getAttribute('position').count, { start, count } = q.drawRange; for (let k = start; k < Math.min(n, start + count); k++) { const v = q.getAttribute('position').getY(q.index ? q.index.getX(k) : k) * m.scale.y + m.position.y - y; lo = Math.min(lo, v); hi = Math.max(hi, v); } } return [lo, hi]; };
    expect(span()[1]).toBeGreaterThan(d.h - 0.5); made.set(['hythe_gate'], false); let last = -1, seen = 0;
    for (let k = 0; k < 60; k++) { made.update(0.05); const [lo, hi] = span(); if (lo === Infinity) break; seen++; expect(hi).toBeLessThan(d.h + 0.25); expect(lo).toBeGreaterThanOrEqual(last - 0.01); last = lo; }
    expect(seen).toBeGreaterThan(30); expect(last).toBeGreaterThan(d.h * 0.8); made.dispose();
  });
});
