import { describe, expect, it } from 'vitest';
import {
  BRIARVALE, ON_FOOT, PLAYER_RADIUS, PLAYER_SPEED, STEP_UP, VALE_BOUNDS, VALE_STRUCTURES, collisionForZone, copyMoveState, createMoveState, lakeAt, mulberry32, resolveCollisions, stepMovement, valeHeight,
  type Collider, type MoveState,
} from '../src/index.ts';

/**
 * Hundreds of people jumping about Briarvale wherever chance takes them, for minutes. Nobody may end up on a town wall,
 * inside a house without having come through its door, in the deep of the lake or beyond the hills; and nobody may get stuck.
 */
const world = collisionForZone(BRIARVALE), HOPPERS = 260, SECONDS = 90;

/** Inside something that nobody gets onto: further in than pushing out ever leaves anybody. */
function within(s: MoveState): Collider | null {
  for (const c of world.query(s.x, s.z, PLAYER_RADIUS)) {
    const dx = s.x - c.x, dz = s.z - c.z;
    const inside = c.k === 'circle' ? Math.hypot(dx, dz) < c.r - 0.05 : (() => { const n = Math.sin(c.yaw), k = Math.cos(c.yaw); return Math.abs(dx * k - dz * n) < c.hx - 0.05 && Math.abs(dx * n + dz * k) < c.hz - 0.05; })();
    if (!inside) continue;
    const p = resolveCollisions(world, s.x, s.z, PLAYER_RADIUS, -Infinity, s.y + STEP_UP);
    if (Math.hypot(p.x - s.x, p.z - s.z) > 0.2) return c;
  }
  return null;
}

/** Is there a way out for somebody who looks for one? Straight on, hopping, in one of so many directions, and round one corner. */
function wayOut(s: MoveState): boolean {
  const t = createMoveState(s.x, s.z, 0, world);
  const run = (way: number, ticks: number): void => { for (let i = 0; i < ticks; i++) stepMovement(t, { seq: i, mx: Math.sin(way), mz: Math.cos(way), yaw: way, jump: i % 25 === 12 }, PLAYER_SPEED, world); };
  for (let a = 0; a < 24; a++) for (const turn of [0, 1.2, -1.2]) {
    copyMoveState(s, t); run((a / 24) * Math.PI * 2, 45); run((a / 24) * Math.PI * 2 + turn, 90);
    if (Math.hypot(t.x - s.x, t.z - s.z) > 4) return true;
  }
  return false;
}

describe('hopping all over Briarvale', () => {
  it('leaves nobody where nobody should be, and nobody stuck', () => {
    const roll = mulberry32(20261224), bad: string[] = [], stuck: string[] = [];
    let onThings = 0, far = 0;
    for (let n = 0; n < HOPPERS; n++) {
      // Every other one begins beside something that was built: that is where one tries.
      const by = VALE_STRUCTURES[Math.floor(roll() * VALE_STRUCTURES.length)]!, a = roll() * Math.PI * 2;
      const x = n % 2 ? by.x + Math.sin(a) * 6 : VALE_BOUNDS.minX + 20 + roll() * (VALE_BOUNDS.maxX - VALE_BOUNDS.minX - 40), z = n % 2 ? by.z + Math.cos(a) * 6 : VALE_BOUNDS.minZ + 20 + roll() * (VALE_BOUNDS.maxZ - VALE_BOUNDS.minZ - 40);
      const free = resolveCollisions(world, x, z, PLAYER_RADIUS);
      if (lakeAt(free.x, free.z) < 1.05) continue;
      const s = createMoveState(free.x, free.z, 0, world);
      let way = roll() * Math.PI * 2, hold = 0, asked = 0, moved = 0, lastX = s.x, lastZ = s.z;
      for (let i = 0; i < SECONDS * 60; i++) {
        if (hold-- <= 0) { way += (roll() - 0.5) * 3; hold = 20 + Math.floor(roll() * 90); }
        const px = s.x, pz = s.z;
        stepMovement(s, { seq: i, mx: Math.sin(way), mz: Math.cos(way), yaw: way, jump: roll() < 0.06 }, PLAYER_SPEED, world);
        far = Math.max(far, Math.hypot(s.x - px, s.z - pz));
        if (s.on) onThings++;
        if (i % 15 === 0) { const c = within(s); if (c) bad.push(`in ${c.tag} at ${s.x.toFixed(1)}/${s.z.toFixed(1)}, ${(s.y - valeHeight(s.x, s.z)).toFixed(1)} up`); }
        // Fifteen seconds of running every which way, and not two metres from where one was?
        asked++; moved = Math.max(moved, Math.hypot(s.x - lastX, s.z - lastZ));
        if (asked === 900) { if (moved < 2 && !wayOut(s)) stuck.push(`${s.x.toFixed(1)}/${s.z.toFixed(1)}`); asked = 0; moved = 0; lastX = s.x; lastZ = s.z; }
      }
      if (Math.abs(s.y - world.height(s.x, s.z)) > 4 && s.grounded && s.mode === ON_FOOT) bad.push(`${(s.y - world.height(s.x, s.z)).toFixed(1)} m up at ${s.x.toFixed(1)}/${s.z.toFixed(1)}`);
    }
    expect([...new Set(bad)].slice(0, 12)).toEqual([]);
    expect(stuck).toEqual([]);
    expect(far).toBeLessThan(0.6);
    expect(onThings).toBeGreaterThan(2000);
  }, 240_000);
});
