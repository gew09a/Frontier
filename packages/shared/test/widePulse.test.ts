import { describe, expect, it } from 'vitest';
import { checkDungeon } from '../src/dungeons/check.ts';
import { clockAt, folkAt, onRide, rideOver, type DungeonDef, type FolkDef, type FolkNow, type RideDef } from '../src/index.ts';
import { DEF } from './valley.ts';

/** What the proof-reader says of what a place goes by, and the plain sums behind it. */
const BELL = { id: 'bell', phases: [{ id: 'toll', ms: 8000 }, { id: 'still', ms: 2000 }] };
const bad = (more: Partial<DungeonDef>): string[] => { const was = new Set(checkDungeon(DEF)); return checkDungeon({ ...DEF, ...more }).filter((s) => !was.has(s)); };
const men = (more: object): DungeonDef['packs'] => [{ id: 'men', room: 'valley', x: 0, z: -40, members: [{ enemy: 'drowned_brother', dx: 0, dz: 0 }], ...more }];
describe('proof-reading what a place goes by', () => {
  it('has nothing against what is right', () => {
    expect(bad({
      clocks: [BELL], senses: [{ id: 'fog', packs: ['men'], see: 0.5, during: 'bell:toll' }], lines: [{ id: 'thread', from: [-6, -30], to: [16, -30] }],
      packs: men({ sleeps: 'bell:still', round: { line: [[0, -40], [0, -20]], stops: [{ at: 1, until: 'bell:still', word: 'there' }] } }),
      rules: [{ on: 'clock:bell:still+pack:men:down', do: [{ t: 'word', word: 'free' }] }, { on: 'line:thread', do: [{ t: 'if', has: 'free', do: [{ t: 'senses', id: 'fog', on: true }] }] }, { on: 'round:men:there', do: [{ t: 'clock', id: 'bell', to: 'toll' }] }],
    })).toEqual([]);
  });
  it.each<[string, Partial<DungeonDef>, RegExp]>([
    ['a bridge one bumps one\'s head on', { floors: [...DEF.floors, { room: 'far', tier: 'beam', shape: [[62, -78], [88, -78], [88, -74], [62, -74]], y: 2.1 }] }, /lie 2\.1 m over one another/],
    ['a phase nobody has', { clocks: [BELL], packs: men({ sleeps: 'bell:night' }) }, /men goes by bell:night/],
    ['a swell by a clock nobody has', { deeps: [{ id: 'sea', y: -2, hurt: 0.1, during: 'tide:high' }] }, /deep sea goes by tide:high/],
    ['a sea that never comes in', { deeps: [{ id: 'sea', y: -2, hurt: 0.1, from: 'use:nothing' }] }, /deep sea goes by use:nothing, which never happens/],
    ['a wind by a phase nobody has', { clocks: [BELL], winds: [{ id: 'gust', shapes: [], blows: { x: 1, z: 0 }, during: 'bell:night' }] }, /wind gust goes by bell:night/],
    ['a wind that waits for a stroke nobody remembers', { clocks: [BELL], winds: [{ id: 'gust', shapes: [], blows: { x: 1, z: 0 }, until: 'clock:bell:still' }] }, /never remembered/],
    ['a round with a stop at no corner', { packs: men({ round: { line: [[0, -40], [0, -20]], stops: [{ at: 4, ms: 100 }] } }) }, /stops at corner 4/],
    ['a round through a rock', { packs: men({ round: { line: [[0, -40], [18, 24]] } }) }, /corner 1 of the round of men/],
    ['a call nobody answers', { packs: men({ calls: { packs: ['ghosts'], abil: 'e_shout' } }) }, /calls unknown ghosts/],
    ['a call nobody can break off', { packs: men({ calls: { packs: ['men'], abil: 'e_ground_slam' } }) }, /nobody can break off/],
    ['a question after what is never remembered', { clocks: [BELL], rules: [{ on: 'clock:bell:still', do: [{ t: 'if', has: 'clock:bell:toll', do: [] }] }] }, /never remembered/],
    ['a question after what never happens', { clocks: [BELL], rules: [{ on: 'clock:bell:still', do: [{ t: 'if', not: 'use:nothing', do: [] }] }] }, /never happens/],
    ['a lift to nowhere', { lifts: [{ id: 'hoist', room: 'valley', shape: [[0, -40], [3, -40], [3, -37]], levels: { a: 0 }, start: 'b', seconds: 2 }] }, /starts at b/],
    ['a boat that ends elsewhere', { marks: { quay: { x: 0, z: -40 } }, fixtures: [{ id: 'boat', kind: 'lever', name: 'Boat', x: 0, z: -40, yaw: 0, verb: '', ms: 0, leads: 'quay', rides: { line: [[0, -40, 6], [20, -40, 6]], seconds: 5 } }] }, /somewhere else/],
  ])('finds %s', (_, more, what) => { expect(bad(more).join('\n')).toMatch(what); });
});
describe('the time alone', () => {
  it('tells which phase it is, how long it has lasted and how long it will', () => {
    const w = { from: 1000 }; expect(clockAt(BELL, w, 1000)).toEqual({ phase: 'toll', i: 0, since: 0, left: 8000 }); expect(clockAt(BELL, w, 9500)).toMatchObject({ phase: 'still', since: 500, left: 1500 });
    expect(clockAt(BELL, w, 1_001_000)).toMatchObject({ phase: 'toll', since: 0 }); expect(clockAt(BELL, w, 500).phase).toBe('still'); expect(clockAt(BELL, { from: 0, stands: 8100 }, 99)).toMatchObject({ phase: 'still', left: Infinity });
  });
  it('tells where a boat is: off softly, in softly, never back', () => {
    const r: RideDef = { line: [[0, 0, 0], [30, 0, 6], [30, 40, 6]], seconds: 10 }, w = { fixture: 'boat', from: 0, seat: 0 }, at = { x: 0, y: 0, z: 0, yaw: 0 }; let was = { ...at }, first = 0, most = 0, whole = 0;
    for (let t = 100; t <= 10_000; t += 100) { onRide(r, w, t, at); const d = Math.hypot(at.x - was.x, at.y - was.y, at.z - was.z); if (!first) first = d; most = Math.max(most, d); whole += d; was = { ...at }; }
    expect(first).toBeLessThan(most / 8); expect(most).toBeLessThan(0.85); expect(whole).toBeCloseTo(Math.hypot(30, 6) + 40, 0); expect(Math.hypot(at.x - 30, at.y - 6, at.z - 40)).toBeLessThan(1e-6); expect(rideOver(r, w, 10_000)).toBe(true); expect(rideOver(r, w, 9999)).toBe(false);
  });
  it('tells where somebody is who has all day, and what he is at', () => {
    const f: FolkDef = { id: 'washer', look: 'folk_farmwife', room: 'valley', x: 0, z: 0, doing: 'sweep', round: { line: [[0, 0], [12, 0]], pace: 1.2, stops: [{ at: 0, ms: 4000 }, { at: 1, ms: 6000, doing: 'talk' }] } }, out: FolkNow = { x: 0, z: 0, yaw: 0, walks: false, doing: null };
    const at = (ms: number): FolkNow => ({ ...folkAt(f, ms, out) });
    expect(at(1000)).toMatchObject({ x: 0, walks: false, doing: 'sweep' }); expect(at(9000)).toMatchObject({ walks: true, doing: null }); expect(at(9000).x).toBeCloseTo(6, 5); expect(at(15_000)).toMatchObject({ x: 12, walks: false, doing: 'talk' }); expect(at(25_000).x).toBeCloseTo(6, 5); expect(at(30_500)).toMatchObject({ x: 0, doing: 'sweep' });
    let was = at(0), jump = 0; for (let t = 50; t < 90_000; t += 50) { const p = at(t); jump = Math.max(jump, Math.hypot(p.x - was.x, p.z - was.z)); was = p; } expect(jump).toBeLessThan(0.07);
    expect({ ...folkAt({ ...f, round: undefined }, 9999, out) }).toMatchObject({ x: 0, z: 0, walks: false, doing: 'sweep' });
  });
});
