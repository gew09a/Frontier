import { describe, expect, it } from 'vitest';
import { DUNGEONS, ENEMIES, solidOf, type Act } from '../src/index.ts';
import { TALES } from '../src/realm/tables.ts';

const def = DUNGEONS.wreckers_deep;
/** Everything a list of acts does, those it picks from included. */
const flat = (acts: readonly Act[]): Act[] => acts.flatMap((a) => (a.t === 'oneOf' ? a.acts.flatMap(flat) : [a]));

describe("Wreckers' Deep", () => {
  it('has those the quests of Skerrow ask for', () => {
    const asked = Object.values(TALES).flatMap((t) => t.goals).flatMap((g) => (g.t === 'kill' && g.inside === 'wreckers_deep' ? g.enemies : []));
    expect(asked.length).toBeGreaterThan(1);
    for (const e of asked) expect(def.bosses.some((b) => b.enemy === e.split(':').at(-1)), e).toBe(true);
  });
  it('lets nobody be carried through furniture, and turns no floor under any', () => {
    const { carries } = def.bosses.find((b) => b.id === 'press_gang')!, turn = def.turns![0]!, away = (x: number, z: number): number => Math.hypot(x - turn.x, z - turn.z);
    for (const m of carries!.to) expect(def.marks[m], m).toBeDefined();
    expect(def.props.filter((q) => !q.soft && !q.lift && (solidOf(q.kind)?.h ?? 0) > 0 && away(q.x, q.z) < turn.to + 1).map((q) => q.kind)).toEqual([]);
  });
  it('turns the last deck as fast as the wheel, so that standing still between two spokes is enough', () => {
    const turn = def.turns![0]!, runs = flat(def.bosses.find((b) => b.id === 'captain_thrice')!.phases[1]!.every!.flatMap((e) => e.do)).flatMap((a) => (a.t === 'hazard' ? a.runs : []));
    expect(runs.length).toBeGreaterThan(0);
    for (const r of runs) expect(turn.mps / turn.to).toBeCloseTo((Math.abs(r.turns!) * 2 * Math.PI) / (r.seconds as number), 1);
  });
  it('lets go of what a boss hides behind once those who shield it are down', () => {
    // An aura without an end that nothing takes away would make a boss nobody can beat.
    const taken = new Set([...def.rules.flatMap((r) => flat(r.do)), ...def.bosses.flatMap((b) => b.phases.flatMap((p) => [...flat(p.enter ?? []), ...(p.every ?? []).flatMap((e) => flat(e.do))]))].flatMap((a) => (a.t === 'unaura' ? [a.aura] : [])));
    for (const id of ['wreck_gang_bars', 'wreck_shutters', 'wreck_under_water', 'wreck_gone_down']) expect(taken.has(id), id).toBe(true);
  });
  it('keeps the long chain optional: no gate on the way to a boss waits for a lever', () => {
    const side = def.rules.filter((r) => r.on.includes('use:')).flatMap((r) => flat(r.do)).flatMap((a) => (a.t === 'gate' ? [a.id] : []));
    expect(side).toEqual(['her_side']);
  });
  it('ends with the captain', () => {
    expect(def.bosses.filter((b) => b.last).map((b) => b.id)).toEqual(['captain_thrice']);
    expect(ENEMIES.captain_thrice.level).toBe(20);
  });
});
