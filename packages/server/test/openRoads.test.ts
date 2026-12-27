import { beforeAll, describe, expect, it } from 'vitest';
import { BOOKS, CELL_M, CONTINENT, HOLDS, PLAYER_SPEED, QUIET_M, RIDE, contRoads, holdLayout, planOf, realmCell, standOff, toRoad, type RealmSpawn } from '@frontier/shared';
import { createWorld } from '../src/sim/world.ts';
import { installRealLand } from '../src/world/land.ts';
import { surveyRealm } from '../src/world/realm/settle.ts';
import { pointAt } from '../src/world/war/ways.ts';
import { stretches, travel } from './roadWalk.ts';

/** The roads of the continent are for travelling: shared/src/realm/quiet.ts. Asked for by the owner on 2026-12-24. */
beforeAll(() => { installRealLand(); surveyRealm(); }, 300_000);
const lanes = (): readonly (readonly { x: number; z: number }[])[] => (all ??= BOOKS.flatMap((b) => planOf(b.id)!.lanes)); let all: readonly (readonly { x: number; z: number }[])[] | null = null;
const beside = (): RealmSpawn[] => { const cells = new Set<string>(); for (const l of [...contRoads().map((r) => r.points), ...lanes()]) for (const p of l) for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) cells.add(`${Math.floor(p.x / CELL_M) + i},${Math.floor(p.z / CELL_M) + k}`); return [...cells].flatMap((c) => { const [x, z] = c.split(',').map(Number) as [number, number]; return [...realmCell(x, z).spawns]; }); };

describe('the roads of the continent', () => {
  it('have nobody beside them who attacks, and nobody further out who notices a traveller two levels too young', () => {
    const bad: string[] = []; let angry = 0;
    for (const s of beside()) {
      if (s.mild) continue;
      angry++; const d = Math.min(...[s, ...(s.route ?? [])].map((q) => toRoad(lanes(), q.x, q.z)));
      if (d < QUIET_M || d < standOff([s.enemy], s.level, s.route ? 0 : s.roam) - 4) bad.push(`${s.enemy} ${s.level} at ${s.x.toFixed(0)}/${s.z.toFixed(0)}, ${d.toFixed(0)} m from the road`);
    }
    expect(bad).toEqual([]);
    // They have gone back, and not away: something to fight is still in sight of whoever travels.
    expect(angry, 'each of them alone (openAlone.test.ts)').toBeGreaterThan(2300);
  }, 300_000);
  it('are not the only quiet spots: whatever somebody has to hold is left to those who come for it', () => {
    const bad: string[] = []; let held = 0;
    for (const b of BOOKS) {
      const plan = planOf(b.id)!, ids = new Set(b.tales.flatMap((t) => t.goals.flatMap((g) => (g.t === 'defend' ? [g.thing] : []))));
      for (const t of plan.things) if (ids.has(t.id)) {
        // Camps of the author are numbered from one, and he has meant them.
        held++; const x = Math.floor(t.x / CELL_M), z = Math.floor(t.z / CELL_M);
        for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const s of realmCell(x + i, z + k).spawns) if (!s.mild && !s.route && s.camp >= 100_000 && Math.hypot(s.x - t.x, s.z - t.z) < standOff([s.enemy], s.level, s.roam) - 4) bad.push(`${s.enemy} ${s.level}, ${Math.hypot(s.x - t.x, s.z - t.z).toFixed(0)} m from ${t.id}`);
      }
    }
    expect(bad).toEqual([]); expect(held).toBeGreaterThan(10);
  }, 200_000);
  it('see garrisons only where a hold stands on them', () => {
    const near = new Set(HOLDS.filter((h) => h.kind !== 'toll' && holdLayout(h, 'host', 3).spawns.some((s) => toRoad(lanes(), s.x, s.z) < standOff([s.enemy], s.level, s.roam))).map((h) => h.id));
    // They have a road going past their gate and let people pass who stay on it (sim/ai/senses.ts).
    expect([...near].sort()).toEqual(['cordage_fort', 'fort_inkwell', 'taxmans_hill']);
  });
  it('are crossed by the Host, and not used by it', () => {
    const w = createWorld([CONTINENT], 5, 0, { start: 'continent' }).zones.get('continent')!.war!, long: string[] = []; let on = 0, whole = 0;
    for (const c of w.columns) { let run = 0; for (let s = 0; s <= c.way.length; s += 6) { const p = pointAt(c.way, s), q = toRoad(lanes(), p.x, p.z) < QUIET_M; whole += 6; if (q) { on += 6; run += 6; } if ((!q || s + 6 > c.way.length) && run) { if (run > 170) long.push(`${c.id}: ${run} m at ${p.x.toFixed(0)}/${p.z.toFixed(0)}`); run = 0; } } }
    expect(long).toEqual([]); expect(on / whole).toBeLessThan(0.035); expect(w.columns.length).toBeGreaterThan(120);
  });
  // One stretch in four, in every country; `npx tsx scripts/sense/walk.ts` walks them all.
  it('are walked from end to end, and nobody goes for the traveller', () => {
    const t = travel(stretches(700).filter((_, i) => i % 4 === 1));
    // A war party on its way to a hold announces itself.
    expect(t.assaults.filter((a) => a.what !== 'war party').map((a) => `${a.what} ${a.who} at ${a.x}/${a.z}, the traveller level ${a.level} at ${a.px}/${a.pz}`)).toEqual([]);
    expect(t.metres).toBeGreaterThan(15_000);
    expect(t.seen / t.looks).toBeGreaterThan(8);
  }, 400_000);
  // Roads were made safe for people on foot. Whoever is past before anybody has turned round must not be worse off for it.
  it('are ridden as well, and nobody goes for the rider', () => {
    const t = travel(stretches(700).filter((_, i) => i % 4 === 3), 9, PLAYER_SPEED * RIDE.pace);
    expect(t.assaults.filter((a) => a.what !== 'war party').map((a) => `${a.what} ${a.who} at ${a.x}/${a.z}, the rider level ${a.level} at ${a.px}/${a.pz}`)).toEqual([]);
    expect(t.metres).toBeGreaterThan(15_000);
  }, 400_000);
});
