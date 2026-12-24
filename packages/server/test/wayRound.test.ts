import { ENEMIES, TICK_MS } from '@frontier/shared';
import { valeSpawns } from '../../shared/src/vale/wild.ts';
import { describe, expect, it } from 'vitest';
import { addThreatTo } from '../src/sim/combat/threat.ts';
import { createEnemy, type EnemyEntity } from '../src/sim/entities.ts';
import { wayRound } from '../src/sim/ai/wayRound.ts';
import { addEntity, removeEntity } from '../src/sim/zone.ts';
import { play, type Played } from './realmPlay.ts';

/** Whoever is after somebody finds the door, and the end of the log. */
const g: Played = play('briarvale', 'warrior'); g.p.level = 12;
const { zone, p } = g, far = (e: EnemyEntity): number => Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z);
const after = (id: 'wolf' | 'skeleton', x: number, z: number): EnemyEntity => { const e = createEnemy(zone.nextId(), ENEMIES[id], 1, x, z, 0, 0, null, zone.collision); addEntity(zone, e); addThreatTo(zone, e, p.id, 50); return e; };
/** Seconds until it stands before one, or null. */
function comes(e: EnemyEntity, secs: number): number | null {
  for (let t = 0; t < secs * 1000; t += TICK_MS) { p.hp = p.stats.maxHp; g.run(TICK_MS); if (far(e) < 2.6) return t / 1000; }
  return null;
}

describe('getting round what stands in the way', () => {
  it('the wolves Greymaw calls come round his log', () => {
    g.go(155, 268);
    for (const e of [...zone.enemies.values()]) if (far(e) < 60) removeEntity(zone, e.id);
    for (const [x, z] of [[163.4, 269.2], [162, 265.5], [163.2, 267.1]] as const) { const e = after('wolf', x, z), t = comes(e, 8); expect(t, `from ${x}, ${z}`).not.toBeNull(); removeEntity(zone, e.id); }
  });
  it('nobody in the Barrowfield is a prisoner in his own crypt', () => {
    const homes = [[233, -203], [273, -180], [262, -150], [293, -159], [240, -237]] as const, stuck: string[] = [];
    for (const [hx, hz] of homes) {
      const s = valeSpawns().filter((q) => q.enemy === 'skeleton').sort((a, b) => Math.hypot(a.x - hx, a.z - hz) - Math.hypot(b.x - hx, b.z - hz))[0]!;
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + 0.4, x = s.x + Math.sin(a) * 11, z = s.z + Math.cos(a) * 11;
        g.go(x, z); for (const e of [...zone.enemies.values()]) if (far(e) < 60) removeEntity(zone, e.id);
        const e = after('skeleton', s.x, s.z); if (comes(e, 12) === null) stuck.push(`${hx},${hz} from ${Math.round((a * 180) / Math.PI)}: at ${e.move.x.toFixed(1)},${e.move.z.toFixed(1)} ${e.state}`);
        removeEntity(zone, e.id);
      }
    }
    expect(stuck).toEqual([]);
  }, 60_000);
  it('and whoever comes out of one does not come out into a pair of others', () => {
    const all = valeSpawns(), inside = all.filter((e) => e.area === 'barrowfield' && e.habit?.doing === 'sway'); expect(inside.length).toBeGreaterThanOrEqual(5);
    for (const d of inside) for (const o of all) if (o.camp !== d.camp && !o.route) expect(Math.hypot(o.x - d.x, o.z - d.z), `${o.enemy} at ${o.x.toFixed(0)},${o.z.toFixed(0)}`).toBeGreaterThan(14.9);
  });
  it('a fight among the barrows has room, and the guardians stay with the graves', () => {
    const all = valeSpawns().filter((e) => !e.route), camps = [...new Set(all.filter((e) => e.area === 'barrowfield').map((e) => e.camp))].map((c) => all.filter((e) => e.camp === c));
    const crowded = camps.map((g) => new Set(all.filter((o) => o.camp !== g[0]!.camp && g.some((m) => Math.hypot(m.x - o.x, m.z - o.z) < 20)).map((o) => o.camp)).size);
    expect(camps.length, 'and it is not empty either').toBeGreaterThan(16); expect(crowded.reduce((n, x) => n + x, 0) / camps.length).toBeLessThan(0.7);
    expect(all.filter((e) => e.enemy === 'barrow_guard' && e.area === 'barrowfield').every((e) => e.x > 190)).toBe(true);
  });
  it('one search costs little, found or not', () => {
    g.go(155, 268); let worst = 0;
    for (const to of [{ x: 163.4, z: 269.2 }, { x: 155, z: 283 }, { x: 400, z: 400 }]) { wayRound(zone, p.move, to, 0.6, 1.4); const t = performance.now(); for (let i = 0; i < 10; i++) wayRound(zone, p.move, to, 0.6, 1.4); worst = Math.max(worst, (performance.now() - t) / 10); }
    console.log(`way round: ${worst.toFixed(2)} ms at worst`); expect(worst).toBeLessThan(8);
  });
});
