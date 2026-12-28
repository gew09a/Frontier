import { DUNGEONS, groundOf, type DungeonId } from '@frontier/shared';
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
});
