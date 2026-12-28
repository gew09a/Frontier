import { describe, expect, it } from 'vitest';
import { DUNGEONS, DUNGEON_IDS, ENEMIES, PLAYER_SPEED, blowScale, countForPlayers, createMoveState, buildNav, dungeonScale, forPlayers, groundOf, interruptibleCastScale, isWide, mistakeScale, navField, paceScale, placed, lineOfSightBlocked, mulberry32, poolLevel, startDash, stepMovement, wayLength, WALL_M, type CollisionWorld } from '../src/index.ts';
import { checkDungeon, dungeonWorld, playThrough, startsOpen, walkingDistance } from '../src/dungeons/check.ts';

/** Everywhere one gets to from there on foot, with a hop or down a ledge, by feet and not by the grid of the ways: on a field of one metre, from storey to storey. */
function reachedFrom(world: CollisionWorld, inside: (x: number, z: number) => boolean, from: { x: number; z: number }): (x: number, z: number) => boolean {
  const key = (x: number, z: number): string => `${Math.round(x)} ${Math.round(z)}`, seen = new Set([key(from.x, from.z)]), queue = [from];
  for (let q = queue.pop(); q; q = queue.pop()) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
    if (seen.has(key(q.x + dx, q.z + dz))) continue;
    const m = createMoveState(q.x, q.z, 0, world), l = Math.hypot(dx, dz); for (let i = 0; i < 14; i++) stepMovement(m, { seq: i, mx: dx / l, mz: dz / l, yaw: 0, jump: false }, PLAYER_SPEED, world);
    if (!inside(m.x, m.z)) continue; const k = key(m.x, m.z); if (seen.has(k)) continue; seen.add(k); queue.push({ x: m.x, z: m.z });
  }
  return (x, z) => seen.has(key(x, z));
}

for (const id of DUNGEON_IDS) describe(id, () => {
  const def = DUNGEONS[id], ground = groundOf(id), wide = isWide(def);

  it('is written without mistakes, and can be played to the end', () => { expect(checkDungeon(def)).toEqual([]); });

  it('has no wall that reaches into another room', () => {
    // Where rooms meet askew, the jamb of a door may stand its own thickness in the next one. No wall goes on in there.
    const jamb = isWide(def) ? WALL_M + 0.2 : 0;
    for (const w of ground.walls) {
      const len = Math.hypot(w.bx - w.ax, w.bz - w.az);
      for (let s = 0.1; s < len - 0.05; s += 0.3) for (const d of [0.12, 0.45, WALL_M]) {
        if (Math.min(s, len - s) < jamb) continue;
        const x = w.ax + ((w.bx - w.ax) * s) / len - w.nx * d, z = w.az + ((w.bz - w.az) * s) / len - w.nz * d;
        expect(ground.inside(x, z), `${w.room}: the wall at ${x.toFixed(1)}, ${z.toFixed(1)} stands in ${ground.roomAt(x, z)?.id}`).toBe(false);
      }
    }
  });

  it('lets nobody out, however they jump and dash', () => {
    // Where the plan ends there may be water that gives everybody back (a `deep` without a shape): in there one may be, and nowhere else.
    const world = dungeonWorld(def, new Set(def.gates.map((g) => g.id))), rng = mulberry32(5), places = [...def.checkpoints, ...def.packs, ...def.bosses], sea = def.deeps?.find((q) => !q.shapes);
    for (const p of places) {
      let m = createMoveState(placed(def, p), p.z, 0, world), firm = { x: m.x, z: m.z };
      let a = rng() * 6.28;
      for (let i = 0; i < 1500; i++) {
        if (i % 40 === 0) a = rng() * 6.28;
        // Blink and leap as often as one likes.
        if (i % 90 === 45) startDash(m, Math.sin(a), Math.cos(a), 12, 0.15, rng() < 0.5 ? 4 : 0);
        stepMovement(m, { seq: i, mx: Math.sin(a), mz: Math.cos(a), yaw: a, jump: rng() < 0.05 }, PLAYER_SPEED * 1.3, world);
        if (ground.inside(m.x, m.z)) { if (m.grounded && i % 10 === 0) firm = { x: m.x, z: m.z }; continue; }
        // On the very brink, or on something that stands there, one is not out yet.
        const brink = (): boolean => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => ground.inside(m.x + Math.sin(k * 0.785) * 1.2, m.z + Math.cos(k * 0.785) * 1.2));
        if (!sea || (m.grounded && m.y >= sea.y && !brink())) throw new Error(`out of ${ground.roomAt(placed(def, p), p.z)?.id} at ${m.x.toFixed(2)}, ${m.z.toFixed(2)}, ${m.y.toFixed(1)}`);
        if (m.y < sea.y) m = createMoveState(firm.x, firm.z, 0, world);
      }
    }
  });

  it('shut gates hold', () => {
    const open = new Set(startsOpen(def)), world = dungeonWorld(def, open), rng = mulberry32(8), start = def.checkpoints[0]!, nav = buildNav(world, ground.inside, 0.5, true), from = { x: placed(def, start), z: start.z };
    // From everywhere: where does one get to with the doors as they are at the beginning, by the reckoning of the ways? Nobody gets anywhere else by running, leaping and dashing at a gate.
    const free = wide ? reachedFrom(world, ground.inside, from) : null;
    const may = (x: number, z: number): boolean => (free ? free(x, z) : wayLength(navField(nav, x, z, 700), from.x, from.z) < Infinity);
    for (const g of def.gates.filter((q) => !q.open)) for (const side of [1, -1]) {
      const gx = placed(def, g), at = { x: gx + Math.sin(g.yaw) * 2.4 * side, z: g.z + Math.cos(g.yaw) * 2.4 * side };
      if (!ground.inside(at.x, at.z) || !may(at.x, at.z)) continue;
      for (let n = 0; n < 6; n++) {
        const m = createMoveState(at.x, at.z, 0, world), home = Math.atan2(-Math.sin(g.yaw) * side, -Math.cos(g.yaw) * side); let a = home;
        for (let i = 0; i < 900; i++) {
          if (i % 45 === 0) a = home + (rng() - 0.5) * 3;
          if (i % 120 === 60) startDash(m, Math.sin(a), Math.cos(a), 12, 0.15, rng() < 0.4 ? 4 : 0);
          stepMovement(m, { seq: i, mx: Math.sin(a), mz: Math.cos(a), yaw: a, jump: rng() < 0.04 }, PLAYER_SPEED, world);
          if (m.grounded && i % 15 === 0 && ground.inside(m.x, m.z) && Math.hypot(m.x - gx, m.z - g.z) < 4 && (Math.sin(g.yaw) * (m.x - gx) + Math.cos(g.yaw) * (m.z - g.z)) * side < -1.2 && !may(m.x, m.z)) throw new Error(`through ${g.id} while it was shut, to ${m.x.toFixed(1)}, ${m.z.toFixed(1)} in ${ground.roomAt(m.x, m.z)?.id}`);
        }
      }
    }
  }, 60_000);

  it('keeps storeys apart', () => {
    const world = dungeonWorld(def, new Set(def.gates.map((g) => g.id)));
    // One looks down from a terrace, and is seen up there. But nobody looks through a floor.
    if (wide) {
      let over = 0;
      for (const f of [...def.floors, ...(def.lands ?? []).map((l) => ({ ...l, shape: l.outline }))]) if (f.tier) {
        const x = f.shape.reduce((s, p) => s + p[0], 0) / f.shape.length, z = f.shape.reduce((s, p) => s + p[1], 0) / f.shape.length, up = placed(def, { x, tier: f.tier });
        if (!ground.inside(up, z) || !ground.inside(x, z) || Math.abs(world.height(up, z) - world.height(x, z)) < 3) continue;
        over++; expect(lineOfSightBlocked(world, up, z, x, z) && lineOfSightBlocked(world, x, z, up, z), `${f.room} and ${ground.roomAt(x, z)?.id} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true);
      }
      expect(over).toBeGreaterThan(0); return;
    }
    for (const l of ground.ledges.filter((s) => s.hiA - s.loA > 4)) {
      const x = (l.ax + l.bx) / 2, z = (l.az + l.bz) / 2;
      expect(lineOfSightBlocked(world, x - l.nx, z - l.nz, x + l.nx, z + l.nz)).toBe(true);
    }
  });
});

describe('the Drowned Abbey', () => {
  const def = DUNGEONS.drowned_abbey;
  it('is played in the order it is meant to be, over the town as well as by way of the wine', () => {
    const { order } = playThrough(def), at = (e: string) => { expect(order, e).toContain(e); return order.indexOf(e); };
    expect(at('boss:gudgeon:down')).toBeLessThan(at('boss:scrivener:down'));
    expect(at('boss:precentor:down')).toBeLessThan(at('use:wheel_crypt'));
    expect(at('use:wheel_crypt')).toBeLessThan(at('use:wheel_bell'));
    expect(at('use:wheel_bell')).toBeLessThan(at('boss:abbot:down'));
    expect(at('boss:cellarer:down')).toBeGreaterThan(-1);
  });
  it('has a way back that is worth finding', () => {
    // From the harbour to the nave: round by the library, or straight through the great door once somebody has lifted the bar.
    const all = new Set(def.gates.map((g) => g.id)), far = new Set([...all].filter((g) => g !== 'great_door')), a = def.checkpoints.find((c) => c.id === 'hythe')!, b = def.bosses.find((x) => x.id === 'precentor')!;
    const round = walkingDistance(def, far, a.x, a.z, b.x, b.z, 1500), short = walkingDistance(def, all, a.x, a.z, b.x, b.z, 1500);
    expect(round).toBeLessThan(1500); expect(round).toBeGreaterThan(short + 150);
  });
});

describe('whoever comes alone', () => {
  it.each(Object.values(DUNGEONS).map((d) => [d.id, d] as const))('%s: meets one group at a time', (id, def) => {
    const ground = groundOf(id), stands = def.packs.map((p) => {
      const who = p.members.filter((m) => (m.from ?? 1) === 1).map((m) => ({ ...m, ear: ENEMIES[m.enemy].assistRadius }));
      if (!p.path) return { id: p.id, at: who.map((m) => ({ x: p.x + m.dx, z: p.z + m.dz, ear: m.ear + (p.roam ?? 0) })) };
      const at = p.path.slice(1).flatMap(([bx, bz], i) => { const [ax, az] = p.path![i]!, n = Math.ceil(Math.hypot(bx - ax, bz - az)); return Array.from({ length: n + 1 }, (_, k) => ({ x: ax + ((bx - ax) * k) / n, z: az + ((bz - az) * k) / n, ear: Math.max(...who.map((m) => m.ear)) })); });
      return { id: p.id, at };
    });
    // Somebody with a name notices people from further away than his friends hear him.
    const named = def.bosses.map((b) => ({ id: b.id, at: [{ x: b.x, z: b.z, ear: ENEMIES[b.enemy].aggroRadius }] })), near: string[] = [];
    for (const [i, a] of stands.entries()) for (const b of [...stands.slice(i + 1), ...named]) for (const p of a.at) for (const q of b.at) {
      const d = Math.hypot(p.x - q.x, p.z - q.z), hears = Math.max(p.ear, q.ear) + 1;
      if (d < hears && Math.abs(ground.height(p.x, p.z) - ground.height(q.x, q.z)) < 3 && ground.roomAt(p.x, p.z) === ground.roomAt(q.x, q.z)) near.push(`${a.id} and ${b.id}: ${d.toFixed(1)} m, and they hear ${hears - 1}`);
    }
    expect([...new Set(near)]).toEqual([]);
  });
});

describe('scaling', () => {
  it('grows with every player, and is itself for one', () => {
    for (const rank of ['normal', 'elite', 'champion', 'boss'] as const) {
      expect(dungeonScale(1, rank)).toEqual({ health: 1, power: 1 });
      for (let n = 2; n <= 5; n++) {
        const less = dungeonScale(n - 1, rank), s = dungeonScale(n, rank);
        expect(s.health).toBeGreaterThan(less.health);
        expect(s.power).toBeGreaterThan(less.power);
        // Ordinary ones fall faster to more people. Bosses last about as long: they are gentle with somebody alone, who has no healer and nobody to hide behind.
        if (rank === 'normal' || rank === 'elite') expect(s.health / n).toBeLessThan(less.health / (n - 1)); else expect(s.health / n).toBeLessThan(1.6);
      }
      expect(dungeonScale(9, rank)).toEqual(dungeonScale(5, rank));
      expect(dungeonScale(0, rank)).toEqual(dungeonScale(1, rank));
    }
  });
  it('is kinder to one alone', () => {
    expect(interruptibleCastScale(1)).toBeGreaterThan(interruptibleCastScale(5));
    expect(interruptibleCastScale(5)).toBe(1);
    expect(blowScale(1)).toBeLessThan(blowScale(3));
    expect(blowScale(5)).toBe(1);
    for (const rank of ['normal', 'boss'] as const) { expect(paceScale(1, rank)).toBe(1); expect(paceScale(5, rank)).toBeLessThan(paceScale(1, rank)); }
    expect(mistakeScale(1)).toBe(1);
    expect(mistakeScale(5)).toBeGreaterThan(1);
  });
  it('reads numbers for one, three and five', () => {
    expect([1, 2, 3, 4, 5].map((n) => forPlayers([2, 4, 6], n))).toEqual([2, 3, 4, 5, 6]);
    expect([1, 2, 3, 4, 5].map((n) => countForPlayers([1, 2, 4], n))).toEqual([1, 2, 2, 3, 4]);
    expect(forPlayers(7, 3)).toBe(7);
  });
  it('water moves without a jerk', () => {
    const p = { from: 0, to: -2, start: 1000, end: 3000 };
    expect(poolLevel(p, 0)).toBe(0);
    expect(poolLevel(p, 2000)).toBe(-1);
    expect(poolLevel(p, 9000)).toBe(-2);
  });
});
