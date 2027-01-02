import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

// Which world is played is said before the first module is loaded (shared/src/which.ts).
const before = vi.hoisted(() => { const g = globalThis as { frontierWorld?: string }, was = g.frontierWorld; g.frontierWorld = 'frontline'; return was; });
afterAll(() => { (globalThis as { frontierWorld?: string }).frontierWorld = before; });

import { CONTINENT, FRONT_ON, lineOfSightBlocked } from '@frontier/shared';
import { DEEP, FRONT_PLAN, SNEAK_AURA, setDeep } from '@frontier/shared/frontline';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { dress } from '../../../tests/bots/frontPower.ts';
import { spotsBehind } from '../../../tests/bots/frontRunner.ts';
import { clockAt, goesPast } from '../../../tests/bots/frontSneak.ts';
import { tripOut } from '../../../tests/bots/frontTrip.ts';
import { CROUCHED } from '../src/sim/ai/unseen.ts';
import { requestState } from '../src/sim/ai/types.ts';
import { getMoveSpeed, type EnemyEntity } from '../src/sim/entities.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { movePlayer } from '../src/sim/world.ts';
import { removeEntity } from '../src/sim/zone.ts';
import { pitchCamp } from '../src/world/frontline/wild/camp.ts';
import { switchDeep } from '../src/world/frontline/deep/part.ts';
import { coverHere } from '../src/world/frontline/deep/sneak.ts';
import { postsNear } from '../src/world/frontline/deep/front.ts';
import { deepIn } from '../src/world/frontline/deep/state.ts';
import { frontWake } from '../src/world/frontline/settle.ts';
import { manOf } from '../src/world/frontline/line/traffic.ts';
import { warIn } from '../src/world/frontline/war/state.ts';
import { wallClock } from '../src/world/vale/night.ts';
import { installRealLand } from '../src/world/land.ts';
installRealLand(); const clock = wallClock.now;
afterEach(() => { setDeep(false); wallClock.now = clock; });

/** "Behind the lines", the second half, on the real land: not being seen, and what one loses out there. tests/bots/frontSneak.ts and frontTrip.ts print more of it. */
interface Scene { a: Arena; s: SimPlayer; man: EnemyEntity; calm(): void; low(): boolean; press(on: boolean): void }
function scene(seed: number, far: number, facing: 'away' | 'here' = 'away'): Scene {
  const a = createArena(CONTINENT, seed, { start: 'continent' }), { zone } = a; setDeep(true); clockAt(0.5); const f = warIn(zone)!, /* Nothing between the two, and no thicket. */ at = spotsBehind(f, 20, seed).find((q) => !lineOfSightBlocked(zone.collision, q.x, q.z, q.x, q.z + far) && ![far - 2, far, far + 2].some((m) => coverHere(zone, q.x, q.z + m) > 0.5))!, s = a.join('ranger'); dress(s, { power: 130, rank: 8 }, seed); teleportPlayer(zone, s.p, at.x, at.z + far, Math.PI);
  let man: EnemyEntity | null = null; const calm = (): void => { s.p.hp = s.p.stats.maxHp; for (const e of [...zone.enemies.values()]) if (e !== man && Math.hypot(e.move.x - at.x, e.move.z - at.z) < 120) removeEntity(zone, e.id); if (man && man.threat.entries.size === 0) { man.move.yaw = man.ai.lookYaw = facing === 'away' ? Math.PI : 0; } };
  a.run(6500, calm); man = manOf(f, at.of, 'front:spear', 1, at.x, at.z, facing === 'away' ? Math.PI : 0, { party: 'test/watch', camp: 77 }); man.roam = 0; requestState(man, 'idle');
  return { a, s, man, calm, low: () => s.p.activeAuras.some((q) => q.def.id === SNEAK_AURA), press: (on) => { s.do({ t: 'front', do: 'crouch', on }); a.run(100, calm); } };
}

describe('not being seen', () => {
  it('past a small post: upright one is seen, crouched at night through what grows there one is not', () => {
    const seeds = [1, 2, 3, 4], up = seeds.map((n) => goesPast(n, { low: false, night: true, past: 10, cover: [0.5, 1] })), low = seeds.map((n) => goesPast(n, { low: true, night: true, past: 10, cover: [0.5, 1] }));
    for (const r of up) if (r) { expect(r.noticed).toBe(true); expect(r.at).toBeGreaterThan(10); } const went = low.filter((r) => r !== null); expect(went.length).toBeGreaterThan(1); for (const r of went) { expect(r.noticed, JSON.stringify(r)).toBe(false); expect(r.signs).toBeGreaterThan(0); }
  }, 120_000);
  it('before his eyes in broad daylight one is seen all the same, behind his back not', () => {
    const seen = (facing: 'away' | 'here'): boolean => { const q = scene(3, 5, facing); q.press(true); expect(q.low()).toBe(true); let got = false; q.a.run(6000, () => { q.calm(); got ||= q.man.threat.entries.size > 0; return got; }); return got; };
    expect([seen('here'), seen('away')]).toEqual([true, false]);
  }, 60_000);
  it('slower; over with the key, a jump, a blow of one\'s own; and no good in a fight', () => {
    const q = scene(5, 24), { a, s, man, calm } = q, full = getMoveSpeed(s.p); q.press(true); expect(getMoveSpeed(s.p) / full).toBeCloseTo(DEEP.sneak.pace); expect(deepIn(a.zone).low.size).toBe(1);
    q.press(false); expect([q.low(), deepIn(a.zone).low.size, CROUCHED.has(s.p)]).toEqual([false, 0, false]); expect(getMoveSpeed(s.p)).toBeCloseTo(full);
    q.press(true); s.input.jump = true; a.run(300, calm); expect(q.low()).toBe(false); a.run(1500, calm);
    q.press(true); expect(q.low()).toBe(true); s.face(man.id); s.attack(man.id); a.run(3000, calm); expect(man.threat.entries.size).toBeGreaterThan(0); expect(q.low()).toBe(false);
    s.messages.length = 0; q.press(true); expect(q.low()).toBe(false); expect(s.messages.some((m) => m.t === 'notice' && /combat/.test(m.text))).toBe(true);
  }, 60_000);
  it('a fight carries: whoever has heard it looks round', () => {
    const q = scene(3, 7), { a, s, calm } = q, { noises } = deepIn(a.zone); q.press(true); let got = false; const look = (): boolean => { calm(); got ||= q.man.threat.entries.size > 0; return got; }; a.run(3000, look); expect(got).toBe(false);
    a.run(5000, () => { noises.set(-1, { x: s.p.move.x, z: s.p.move.z + 20, until: a.now + 1000 }); return look(); }); expect(got).toBe(true);
  }, 60_000);
  it('says how much one is seen only while somebody is near who could', () => {
    const q = scene(3, 7, 'away'); q.press(true); q.a.run(1500, q.calm); const words = (): { seen: number | null }[] => q.s.messages.flatMap((m) => (m.t === 'sneak' ? [m] : [])); expect(words().at(-1)!.seen).not.toBeNull();
    removeEntity(q.a.zone, q.man.id); q.a.run(2000, q.calm); expect(words().at(-1)!.seen).toBeNull();
  }, 60_000);
  it('ends when one goes somewhere else: nobody creeps about in a hall for ever', () => {
    const q = scene(5, 24), { a, s } = q; q.press(true); expect(q.low()).toBe(true); const hall = a.zone; movePlayer(a.world, s.p, 'stormglass_light'); a.run(200); expect(hall.players.has(s.p.id)).toBe(false); expect([q.low(), deepIn(hall).low.size]).toEqual([false, 0]);
  }, 60_000);
  // Only where the front moves (FRONT=1) there are such posts.
  it.runIf(FRONT_ON)('on the trodden ground round a fire of theirs one is in the open', () => {
    const a = createArena(CONTINENT, 2, { start: 'continent' }), { zone } = a; setDeep(true); const f = warIn(zone)!, posts = postsNear(f, 0, 0, 1e5).filter((q) => !q.id.includes('.')).slice(0, 12); expect(posts.length).toBe(12);
    for (const q of posts) for (const m of [0, 4]) expect(coverHere(zone, q.x + m, q.z)).toBeLessThan(0.25);
  }, 60_000);
  it('is nothing at all with the switch off', () => {
    const q = scene(5, 24); q.press(true); expect(q.low()).toBe(true); switchDeep(q.a.zone, false); expect(q.low()).toBe(false); q.press(true); expect([q.low(), deepIn(q.a.zone).low.size]).toEqual([false, 0]);
  }, 60_000);
});

describe('what one loses out there', () => {
  it('a third of what was gathered on this trip, nothing else; told what it was; and one wakes up with ours', () => {
    for (const [n, veins] of [[1, 4], [4, 6]] as const) {
      const t = tripOut(n, { veins }), got = Object.values(t.got).reduce((a, b) => a + b, 0), lost = Object.values(t.lost).reduce((a, b) => a + b, 0);
      expect(got).toBeGreaterThan(3); expect(lost).toBe(Math.floor(got / 3)); for (const id of Object.keys(t.lost)) expect(t.got[id] ?? 0).toBeGreaterThan(0); expect([t.gear, t.began, t.wokeOurs, t.wokeBehind]).toEqual([true, 1, true, false]); expect(t.told).toMatch(/^You died behind enemy lines\. You lost \d/);
    }
  }, 120_000);
  it('nothing once it has been brought home, and nothing with the switch off', () => { for (const o of [{ home: true }, { deep: false }]) { const t = tripOut(1, { veins: 3, ...o }); expect(t.lost).toEqual({}); expect(t.told).toBeNull(); } }, 120_000);
  it('a camp of one\'s own behind their line is no place to wake up', () => {
    const a = createArena(CONTINENT, 2, { start: 'continent' }), { zone } = a; setDeep(true); const s = a.join('ranger'), { p } = s; let at: { x: number; z: number } | null = null;
    for (const q of spotsBehind(warIn(zone)!, 8, 2)) { p.inv = { ...p.inv, goods: { ...p.inv.goods, grass_hide: 40, wreck_oak: 40 } }; teleportPlayer(zone, p, q.x, q.z, 0); a.run(2000, () => { p.hp = p.stats.maxHp; }); s.messages.length = 0; for (const e of [...zone.enemies.values()]) if (Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) < 90) removeEntity(zone, e.id); a.run(8000, () => { p.hp = p.stats.maxHp; }); pitchCamp(zone, p); a.run(100); if (s.messages.some((m) => m.t === 'notice' && /^Camp set up/.test(m.text))) { at = q; break; } }
    expect(at).not.toBeNull(); expect(s.messages.some((m) => m.t === 'notice' && /can't respawn here/.test(m.text))).toBe(true); const woke = frontWake(zone, at!.x, at!.z, p)!; expect(Math.hypot(woke.x - at!.x, woke.z - at!.z)).toBeGreaterThan(60);
    setDeep(false); const then = frontWake(zone, at!.x, at!.z, p)!; expect(Math.hypot(then.x - at!.x, then.z - at!.z)).toBeLessThan(30); expect(FRONT_PLAN.nodes.length).toBeGreaterThan(0);
  }, 60_000);
});
