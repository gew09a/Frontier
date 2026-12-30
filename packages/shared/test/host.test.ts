import { describe, expect, it } from 'vitest';
import { AURAS, ENEMIES, ENEMY_ABILITIES, FOOTPRINTS, HOST_ABILITIES, HOLDS, HOST_ENEMIES, LAID_OUT, REGION_IDS, SPOILS, WARLORDS, captainFor, contRoads, holdLayout, hostFor, structureColliders, type HoldPlace, type HostRole } from '../src/index.ts';

/** On the made-up land every test starts with. scripts/host/lay.ts asks the same questions of the real one, and whether one can walk to the captain. */
const spots: readonly (readonly [number, number, number])[] = [[-300, 200, 0], [900, -700, 1.2], [-1500, 1300, 2.6], [2100, 900, -2]];
const road = contRoads()[0]?.points[3];
const place = (kind: HoldPlace['kind'], i: number): HoldPlace => { const [x, z, yaw] = spots[i % spots.length]!, on = kind === 'toll' && road ? road : { x, z }; return { id: `test:${kind}:${i}`, region: REGION_IDS[i % REGION_IDS.length]!, kind, x: on.x, z: on.z, yaw, r: { watch: 18, camp: 28, works: 32, toll: 20, fort: 34, stronghold: 66, kiln: 260 }[kind], level: 6 + i * 9 }; };

describe('the Host', () => {
  it('has soldiers that exist, with abilities, auras and pockets that exist', () => {
    const wrong: string[] = [];
    for (const [id, e] of Object.entries(HOST_ENEMIES)) { if (ENEMIES[e.id]?.name !== e.name || e.id !== id) wrong.push(`${id} is not registered`); if (!Object.hasOwn(SPOILS, e.spoils)) wrong.push(`${id}: ${e.spoils}`); for (const a of e.abilities) if (!Object.hasOwn(ENEMY_ABILITIES, a)) wrong.push(`${id}: ${a}`); if (!(e.hp > 0 && e.power > 0)) wrong.push(`${id} is weightless`); }
    for (const a of HOST_ABILITIES) for (const f of a.effects) { if (f.t === 'aura' && !Object.hasOwn(AURAS, f.aura)) wrong.push(`${a.id}: ${f.aura}`); if (f.t === 'summon' && !Object.hasOwn(ENEMIES, f.enemy)) wrong.push(`${a.id}: ${f.enemy}`); }
    expect(wrong).toEqual([]);
  });
  it('has somebody for every job at every level, and a warlord for every country', () => {
    for (let level = 6; level <= 50; level++) { for (const role of ['foot', 'shot', 'fire', 'hound', 'heavy'] as HostRole[]) for (const k of [0, 0.35, 0.7, 0.999]) expect(ENEMIES[hostFor(role, level, () => k)], `${role} ${level}`).toBeDefined(); for (const k of [0, 0.4, 0.8]) expect(ENEMIES[captainFor('x', 'fort', level, k)].rank).toBe('champion'); }
    const seats = HOLDS.filter((h) => h.kind === 'stronghold'); expect(new Set(seats.map((h) => WARLORDS[h.id])).size).toBe(seats.length);
    for (const h of seats) { const w = ENEMIES[WARLORDS[h.id]!]; expect(w, h.id).toBeDefined(); expect(w.rank).toBe('boss'); expect(w.level, `${h.id}: ${w.name}`).toBeLessThanOrEqual(h.level); expect(w.level, `${h.id}: ${w.name}`).toBeGreaterThanOrEqual(h.level - 2); }
  });
  it('lays a hold out the same way every time, more of it the stronger it is', () => {
    let more = 0;
    for (const kind of LAID_OUT) for (let i = 0; i < 4; i++) {
      const def = place(kind, i), full = holdLayout(def, 'host', 3), again = holdLayout({ ...def, id: def.id }, 'host', 3), weak = holdLayout(def, 'host', 0), free = holdLayout(def, 'free', 0);
      expect(again).toEqual(full); expect(full.structures.every((s) => Object.hasOwn(FOOTPRINTS, s.kind) && Number.isFinite(s.x + s.z + s.yaw))).toBe(true); expect(structureColliders(full.structures).length).toBeGreaterThan(4);
      expect(full.spawns.filter((s) => s.role === 'captain').length, def.id).toBe(1); expect(full.things.filter((t) => t.kind === 'fire').length).toBe(1); expect(new Set(full.spawns.map((s) => s.key)).size).toBe(full.spawns.length); expect(new Set([...full.things, ...full.people].map((s) => s.key)).size).toBe(full.things.length + full.people.length);
      expect(weak.spawns.length).toBeLessThanOrEqual(full.spawns.length); more += full.spawns.length - weak.spawns.length; expect(weak.spawns.some((s) => s.role === 'captain')).toBe(true);
      // The fire is what the place is fought over: never in a gateway, and with room beside it for whoever sits there afterwards.
      const fire = full.things.find((t) => t.kind === 'fire')!; for (const g of full.gates) expect(Math.hypot(g.x - fire.x, g.z - fire.z), `${def.id}: fire in the gate`).toBeGreaterThan(4);
      expect(free.spawns.length).toBe(0); expect(free.people.some((p) => p.kind === 'local')).toBe(true); expect(free.people.some((p) => p.kind === 'prisoner')).toBe(false); expect(free.structures.some((s) => s.kind === 'host_hearth')).toBe(false);
    }
    // On a cliff there may be no room for the second shift; not everywhere.
    expect(more).toBeGreaterThan(40);
  });
});
