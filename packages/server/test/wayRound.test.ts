import { ENEMIES, TICK_MS, VALE_BOUNDS, getsUp, isWall, lakeAt, resolveCollisions } from '@frontier/shared';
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
    const homes = [[233, -203], [273, -180], [262, -150], [293, -159], [240, -237]] as const, stuck: string[] = []; let slid = 0;
    for (const [hx, hz] of homes) {
      const s = valeSpawns().filter((q) => q.enemy === 'skeleton').sort((a, b) => Math.hypot(a.x - hx, a.z - hz) - Math.hypot(b.x - hx, b.z - hz))[0]!;
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + 0.4, x = s.x + Math.sin(a) * 11, z = s.z + Math.cos(a) * 11;
        // On a wall nobody stands: from there one slides down to him.
        if (isWall(zone.collision, x, z)) { slid++; continue; }
        g.go(x, z); for (const e of [...zone.enemies.values()]) if (far(e) < 60) removeEntity(zone, e.id);
        const e = after('skeleton', s.x, s.z); if (comes(e, 12) === null) stuck.push(`${hx},${hz} from ${Math.round((a * 180) / Math.PI)}: at ${e.move.x.toFixed(1)},${e.move.z.toFixed(1)} ${e.state}`);
        removeEntity(zone, e.id);
      }
    }
    expect(stuck).toEqual([]); expect(slid).toBeLessThan(4);
  }, 60_000);
  it('and whoever comes out of one does not come out into a pair of others', () => {
    const all = valeSpawns(), inside = all.filter((e) => e.area === 'barrowfield' && e.habit?.doing === 'sway'); expect(inside.length).toBeGreaterThanOrEqual(5);
    for (const d of inside) for (const o of all) if (o.camp !== d.camp && !o.route) expect(Math.hypot(o.x - d.x, o.z - d.z), `${o.enemy} at ${o.x.toFixed(0)},${o.z.toFixed(0)}`).toBeGreaterThan(14.9);
  });
  it('a fight among the barrows has room, and the guardians stay with the graves', () => {
    const all = valeSpawns().filter((e) => !e.route), camps = [...new Set(all.filter((e) => e.area === 'barrowfield').map((e) => e.camp))].map((c) => all.filter((e) => e.camp === c));
    const crowded = camps.map((g) => new Set(all.filter((o) => o.camp !== g[0]!.camp && g.some((m) => Math.hypot(m.x - o.x, m.z - o.z) < 20)).map((o) => o.camp)).size);
    expect(camps.length, 'and it is not empty either').toBeGreaterThan(16); expect(crowded.reduce((n, x) => n + x, 0) / camps.length).toBeLessThan(0.8);
    expect(all.filter((e) => e.enemy === 'barrow_guard' && e.area === 'barrowfield').every((e) => e.x > 190)).toBe(true);
  });
  /** Pairs of places on either side of a real wall of Briarvale: somebody above, and his enemy six metres off at its foot. With a way round within reach of the search, or without. */
  const walls = (withWay: boolean, most: number): { up: { x: number; z: number }; foot: { x: number; z: number } }[] => {
    const out: { up: { x: number; z: number }; foot: { x: number; z: number } }[] = [], w = zone.collision, free = (x: number, z: number): boolean => { const q = resolveCollisions(w, x, z, 0.9); return Math.hypot(q.x - x, q.z - z) < 1e-6 && !isWall(w, x, z) && lakeAt(x, z) > 1.2; };
    for (let z = VALE_BOUNDS.minZ + 60; z < VALE_BOUNDS.maxZ - 60 && out.length < most; z += 7) for (let x = VALE_BOUNDS.minX + 60; x < VALE_BOUNDS.maxX - 60 && out.length < most; x += 7) {
      if (!free(x, z) || out.some((o) => Math.hypot(o.up.x - x, o.up.z - z) < 40)) continue;
      for (let k = 0; k < 8; k++) { const fx = x + Math.sin(k * 0.785) * 6.5, fz = z + Math.cos(k * 0.785) * 6.5; if (w.height(x, z) - w.height(fx, fz) < 4.5 || !free(fx, fz) || getsUp(w, fx, fz, x, z)) continue; if (((wayRound(zone, { x: fx, z: fz }, { x, z }, 0.7, 1.4) ?? wayRound(zone, { x: fx, z: fz }, { x, z }, 0.45, 1.4, zone.scramble, 1, 1500)) !== null) === withWay) { out.push({ up: { x, z }, foot: { x: fx, z: fz } }); break; } }
    }
    return out;
  };
  it('nobody scrambles up a wall any more: where there is a way round it he takes that', () => {
    const at = walls(true, 10); expect(at.length).toBe(10); const late: string[] = [];
    for (const { up, foot } of at) { g.go(up.x, up.z); for (const e of [...zone.enemies.values()]) if (far(e) < 60) removeEntity(zone, e.id); const e = after('wolf', foot.x, foot.z), t = comes(e, 14); if (t === null) late.push(`${foot.x.toFixed(0)}, ${foot.z.toFixed(0)}: ${e.state}, at ${e.move.x.toFixed(0)}, ${e.move.z.toFixed(0)}`); removeEntity(zone, e.id); }
    expect(late.length / at.length, late.join('; ')).toBeLessThan(0.15);
  }, 90_000);
  it('nobody on a rock has a target that stands still: it comes, or bites, or goes home, whatever the dice say', () => {
    const at = walls(false, 6); expect(at.length).toBeGreaterThan(3); const wrong: string[] = []; let home = 0, bitten = 0;
    for (const { up, foot } of at) for (let k = 0; k < 5; k++) {
      // Other dice each time: what is right only now and then is not right.
      for (let q = 0; q < k * 3 + 1; q++) zone.rng();
      g.go(up.x, up.z); for (const e of [...zone.enemies.values()]) if (far(e) < 60) removeEntity(zone, e.id);
      const e = after('wolf', foot.x, foot.z), start = zone.now; let gave = false, busy = start, idle = 0, up1 = 0, y = e.move.y;
      for (let t = 0; t < 14_000 && !gave; t += TICK_MS) {
        // One step this way, one step that way, as somebody does who shoots meanwhile.
        if (k % 2) { p.move.x = up.x + Math.sin(t / 300) * 0.5; p.spd = 3; }
        // By the swing and not by the wound: whoever plays here cannot be hurt.
        const due = e.nextSwingAt; p.hp = p.stats.maxHp; g.run(TICK_MS); gave = e.state === 'evade';
        const bite = t > 0 && e.nextSwingAt > due; if (bite) bitten++; if (bite || e.spd > 1.5) busy = zone.now; idle = Math.max(idle, zone.now - busy);
        if (e.move.grounded && isWall(zone.collision, e.move.x, e.move.z)) up1 += Math.max(0, e.move.y - y); y = e.move.y;
      }
      if (gave) home++; if (idle > 5000 || up1 > 1) wrong.push(`${foot.x.toFixed(0)}, ${foot.z.toFixed(0)}, ${k}: a target for ${(idle / 1000).toFixed(1)} s, ${up1.toFixed(1)} m up on walls`);
      removeEntity(zone, e.id);
    }
    expect(wrong).toEqual([]); expect(home).toBeGreaterThan(0); expect(bitten).toBeGreaterThan(20);
  }, 200_000);
  it('one search costs little, found or not', () => {
    g.go(155, 268); let worst = 0;
    for (const to of [{ x: 163.4, z: 269.2 }, { x: 155, z: 283 }, { x: 400, z: 400 }]) { wayRound(zone, p.move, to, 0.6, 1.4); const t = performance.now(); for (let i = 0; i < 10; i++) wayRound(zone, p.move, to, 0.6, 1.4); worst = Math.max(worst, (performance.now() - t) / 10); }
    console.log(`way round: ${worst.toFixed(2)} ms at worst`); expect(worst).toBeLessThan(8);
  });
});
