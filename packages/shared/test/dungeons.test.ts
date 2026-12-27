import { describe, expect, it } from 'vitest';
import { AURAS, DUNGEONS, DUNGEON_IDS, ENEMIES, ENEMY_ABILITIES, PLAYER_SPEED, blowScale, countForPlayers, createMoveState, dungeonScale, forPlayers, groundOf, interruptibleCastScale, mistakeScale, paceScale, lineOfSightBlocked, mulberry32, poolLevel, startDash, stepMovement, WALL_M } from '../src/index.ts';
import { checkDungeon, dungeonWorld, playThrough, startsOpen, walkingDistance } from '../src/dungeons/check.ts';
import { BUILT } from '../src/dungeons/list.ts';

for (const id of DUNGEON_IDS) describe(id, () => {
  const def = DUNGEONS[id], ground = groundOf(id);

  it('is written without mistakes, and can be played to the end', () => { expect(checkDungeon(def)).toEqual([]); });

  // Two dungeons that call a blow the same would share one of the two, and nobody would be told.
  it('shares no name with anybody else', () => {
    const { enemies, abilities, auras } = BUILT[id];
    for (const e of Object.values(enemies)) expect(ENEMIES[e.id], e.id).toBe(e);
    for (const a of abilities) expect(ENEMY_ABILITIES[a.id], a.id).toBe(a);
    for (const a of auras) expect(AURAS[a.id], a.id).toBe(a);
  });

  it('has no wall that reaches into another room', () => {
    for (const w of ground.walls) {
      const len = Math.hypot(w.bx - w.ax, w.bz - w.az);
      for (let s = 0.1; s < len - 0.05; s += 0.3) for (const d of [0.12, 0.45, WALL_M]) {
        const x = w.ax + ((w.bx - w.ax) * s) / len - w.nx * d, z = w.az + ((w.bz - w.az) * s) / len - w.nz * d;
        expect(ground.inside(x, z), `${w.room}: the wall at ${x.toFixed(1)}, ${z.toFixed(1)} stands in ${ground.roomAt(x, z)?.id}`).toBe(false);
      }
    }
  });

  it('lets nobody out, however they jump and dash', () => {
    const world = dungeonWorld(def, new Set(def.gates.map((g) => g.id))), rng = mulberry32(5), places = [...def.checkpoints, ...def.packs, ...def.bosses];
    for (const p of places) {
      const m = createMoveState(p.x, p.z, 0, world);
      let a = rng() * 6.28;
      for (let i = 0; i < 1500; i++) {
        if (i % 40 === 0) a = rng() * 6.28;
        // Blink and leap as often as one likes.
        if (i % 90 === 45) startDash(m, Math.sin(a), Math.cos(a), 12, 0.15, rng() < 0.5 ? 4 : 0);
        stepMovement(m, { seq: i, mx: Math.sin(a), mz: Math.cos(a), yaw: a, jump: rng() < 0.05 }, PLAYER_SPEED * 1.3, world);
        if (!ground.inside(m.x, m.z)) throw new Error(`out of ${ground.roomAt(p.x, p.z)?.id} at ${m.x.toFixed(2)}, ${m.z.toFixed(2)}`);
      }
    }
  });

  it('shut gates hold', () => {
    const world = dungeonWorld(def, new Set(startsOpen(def))), rng = mulberry32(8), start = def.checkpoints[0]!, met = new Set<string>();
    for (let n = 0; n < 12; n++) {
      const m = createMoveState(start.x, start.z, 0, world);
      let a = rng() * 6.28;
      for (let i = 0; i < 4000; i++) {
        if (i % 60 === 0) a = rng() * 6.28;
        if (i % 200 === 100) startDash(m, Math.sin(a), Math.cos(a), 12, 0.15);
        stepMovement(m, { seq: i, mx: Math.sin(a), mz: Math.cos(a), yaw: a, jump: false }, PLAYER_SPEED, world);
      }
      met.add(ground.roomAt(m.x, m.z)!.id);
    }
    // Everything that cannot be reached before the first boss, by the proof-reader's own reckoning.
    const shut = def.rooms.filter((r) => !Number.isFinite(Math.min(...def.floors.filter((f) => f.room === r.id).map((f) => walkingDistance(def, new Set(startsOpen(def)), start.x, start.z, f.shape.reduce((s, p) => s + p[0], 0) / f.shape.length, f.shape.reduce((s, p) => s + p[1], 0) / f.shape.length)))));
    for (const r of shut) expect(met.has(r.id), `${r.id} was reached through a shut gate`).toBe(false);
  });

  it('keeps storeys apart', () => {
    const world = dungeonWorld(def, new Set(def.gates.map((g) => g.id)));
    for (const l of ground.ledges.filter((s) => s.hiA - s.loA > 4)) {
      const x = (l.ax + l.bx) / 2, z = (l.az + l.bz) / 2;
      expect(lineOfSightBlocked(world, x - l.nx, z - l.nz, x + l.nx, z + l.nz)).toBe(true);
    }
  });
});

describe('the Drowned Abbey', () => {
  const def = DUNGEONS.drowned_abbey;
  it('is played in the order it is meant to be', () => {
    const { order } = playThrough(def), at = (e: string) => order.indexOf(e);
    expect(at('boss:gudgeon:down')).toBeLessThan(at('boss:scrivener:down'));
    expect(at('boss:scrivener:down')).toBeLessThan(at('boss:precentor:down'));
    expect(at('boss:precentor:down')).toBeLessThan(at('use:wheel_crypt'));
    expect(at('use:wheel_bell')).toBeLessThan(at('boss:abbot:down'));
    expect(at('use:spit')).toBeLessThan(at('boss:cellarer:down'));
  });
  it('has a way back that is worth finding', () => {
    const all = new Set(def.gates.map((g) => g.id)), far = new Set([...all].filter((g) => g !== 'great_door')), a = def.checkpoints[0]!, b = def.bosses.find((x) => x.id === 'precentor')!;
    expect(walkingDistance(def, far, a.x, a.z, b.x, b.z)).toBeGreaterThan(3 * walkingDistance(def, all, a.x, a.z, b.x, b.z));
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
