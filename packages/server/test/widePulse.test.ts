import { beforeEach, describe, expect, it } from 'vitest';
import { clockAt, collisionForZone, dungeonZone, fitLifts, liftSheet, layTrack, mulberry32, onRide, onSheet, onTrack, playedOf, rideOf, sheetOf, sheetOfTier, trueX, type DungeonDef, type PackDef, type Rule, type WireDungeon } from '@frontier/shared';
import { DEF } from '../../shared/test/valley.ts';
import { buildSnapshot, createView } from '../src/net/snapshots.ts';
import { damage } from '../src/sim/combat/damage.ts';
import { die, respawn } from '../src/sim/combat/death.ts';
import { nobody } from '../src/sim/combat/model.ts';
import { applyAura } from '../src/sim/combat/auras.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import { recalcStats, setLevel } from '../src/sim/combat/progression.ts';
import { stopCasting } from '../src/sim/combat/stopCasting.ts';
import { addThreatTo } from '../src/sim/combat/threat.ts';
import { evadeState } from '../src/sim/ai/evade.ts';
import { enqueueCommands } from '../src/sim/control.ts';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, spawnPlayer, tickWorld, type World } from '../src/sim/world.ts';
import { createZone, type Zone } from '../src/sim/zone.ts';
import { createLife, type DungeonLife } from '../src/world/instances/life.ts';
import { dungeonListeners } from '../src/world/instances/script.ts';

/** What a wide place goes by: clocks, eyes and ears that change with them, rounds, calls for help, lines on the floor, and what has been left out. */
const pack = (id: string, x: number, z: number, more: Partial<PackDef> = {}): PackDef => ({ id, room: 'valley', x, z, members: [{ enemy: 'drowned_brother', dx: 0, dz: 0 }], ...more });
let world: World, zone: Zone, life: DungeonLife, heard: string[];
const run = (ms: number, each?: () => void): void => { for (let t = 0; t < ms; t += 50) { each?.(); tickWorld(world, world.now + 50); } };
function enter(more: Partial<DungeonDef>): PlayerEntity {
  const def: DungeonDef = playedOf({ ...DEF, ...more });
  zone = createZone(dungeonZone(def), mulberry32(5), () => 1, 1000, 'valley'); world = createWorld([zone.def], 3, 1000); zone = world.startZone;
  zone.dungeon = life = createLife(zone, def); zone.safe = [];
  const p = spawnPlayer(zone, 'Anna', 'warrior'); setLevel(zone, p, 14); recalcStats(p); p.hp = p.stats.maxHp; p.god = true; put(p, 110, -60); run(100);
  return p;
}
const put = (p: PlayerEntity, x: number, z: number): void => teleportPlayer(zone, p, x, z, 0);
const of = (id: string): EnemyEntity[] => [...zone.enemies.values()].filter((e) => e.post?.pack === id && e.state !== 'dead');
const goes = (p: PlayerEntity, mx: number, mz: number, ms: number): void => { let seq = p.control.ackSeq; run(ms, () => { enqueueCommands(p.control, [1, 2, 3].map(() => [++seq, mx, mz, 0, 0] as const), world.now); }); };
const says = (on: string, word: string): Rule => ({ on, do: [{ t: 'word', word }] });
beforeEach(() => { heard = []; dungeonListeners.length = 0; dungeonListeners.push((_, e) => { heard.push(e); }); });

const BELL = { id: 'bell', phases: [{ id: 'toll', ms: 8000 }, { id: 'still', ms: 2000 }] };

describe('clocks', () => {
  it('go round for as long as the place lasts, and rules follow every stroke', () => {
    enter({ clocks: [BELL], gates: [{ id: 'ward', kind: 'door', x: 6, z: -10, yaw: 0, w: 4, h: 3 }], rules: [{ on: 'clock:bell:still', do: [{ t: 'gate', id: 'ward', open: true }] }, { on: 'clock:bell:toll', do: [{ t: 'gate', id: 'ward', open: false }] }] });
    const open: boolean[] = []; run(30_000, () => { open.push(life.open.has('ward')); });
    expect(open.filter((v, i) => v && !open[i - 1])).toHaveLength(3); expect(open.filter(Boolean).length / open.length).toBeCloseTo(0.2, 1);
    expect(heard.filter((e) => e === 'clock:bell:still')).toHaveLength(3); expect(life.done.has('clock:bell:still')).toBe(false);
  });
  it('are the same clock for whoever only knows when it began, and can be set, stopped and started', () => {
    const p = enter({ clocks: [{ ...BELL, stopped: true }], rules: [{ on: 'go', do: [{ t: 'clock', id: 'bell', run: true }] }, { on: 'hush', do: [{ t: 'clock', id: 'bell', to: 'still', run: false }] }, { on: 'x', do: [] }] });
    const now = (): string => clockAt(BELL, life.clocks.bell!, world.now).phase, told = (): unknown => { const m = p.outbox.findLast((q) => q.t === 'dungeon'); return m?.t === 'dungeon' ? m.state?.clocks : null; };
    run(20_000); expect(now()).toBe('toll'); expect(heard).not.toContain('clock:bell:still');
    life.done.add('nothing'); p.outbox.length = 0; happenNow('go'); run(8100); expect(now()).toBe('still'); expect(told()).toEqual(life.clocks);
    run(3000); expect(now()).toBe('toll'); happenNow('hush'); run(100); expect(now()).toBe('still'); run(30_000); expect(now()).toBe('still');
  });
});
/** As if somebody had used something. */
const happenNow = (word: string): void => { for (const r of life.def.rules) if (r.on === word) life.pending.push({ at: 0, acts: r.do, next: 0, by: null, attempt: 0 }); };

describe('eyes and ears', () => {
  const near = (p: PlayerEntity, e: EnemyEntity, m: number): boolean => { put(p, e.move.x + m, e.move.z); run(700); const seen = e.threat.entries.size > 0; put(p, 110, -60); run(22_000); return seen; };
  it('whoever sleeps notices nobody who does not walk into him, and is awake when his hour comes', () => {
    const p = enter({ clocks: [BELL], packs: [pack('bed', 0, -30, { sleeps: 'bell:toll', sight: 9 })] }), e = of('bed')[0]!;
    run(2000); expect(e.ai.doing).toBe('sleep'); put(p, 3, -30); run(1500); expect(e.threat.entries.size).toBe(0);
    run(5000); expect(clockAt(BELL, life.clocks.bell!, world.now).phase).toBe('still'); expect(e.threat.entries.size).toBeGreaterThan(0);
  });
  it('a hand on them halves how far they see, for as long as it lies there', () => {
    const p = enter({ packs: [pack('men', 0, -30, { sight: 12 })], senses: [{ id: 'fog', districts: ['low'], see: 0.5 }], rooms: DEF.rooms.map((r) => (r.id === 'valley' ? { ...r, district: 'low' } : r)), rules: [{ on: 'fog', do: [{ t: 'senses', id: 'fog', on: true, ms: 9000 }] }] }), e = of('men')[0]!;
    expect(near(p, e, 9)).toBe(true); happenNow('fog'); run(300); expect(near(p, e, 9)).toBe(false); expect(near(p, e, 9)).toBe(true);
  });
  it('whoever keeps still beside a crate is not noticed, until he moves', () => {
    const p = enter({ packs: [pack('men', 0, -30, { sight: 10 })], props: [{ kind: 'crate', x: 5, z: -30 }], hiding: { by: ['crate'], m: 3, ms: 2000 } }), e = of('men')[0]!;
    e.notice = 0.1; put(p, 6.5, -30); run(200); e.notice = 0.1; for (let i = 0; i < 44; i++) { run(50); if (life.hidden.size === 0) { e.notice = 0.1; e.threat.entries.clear(); } }
    expect(life.hidden.has(p.id)).toBe(true); run(2000); expect(e.threat.entries.size).toBe(0);
    goes(p, 0, 1, 600); expect(life.hidden.size).toBe(0); expect(e.threat.entries.size).toBeGreaterThan(0);
  });
  it('what lies over him everybody is told of, and only where the place has something to lay over him', () => {
    const told = (look?: 'sheet'): unknown[] => {
      const p = enter({ props: [{ kind: 'crate', x: 5, z: -30 }], hiding: { by: ['crate'], m: 3, ms: 1000, ...(look ? { look } : {}) } }), other = spawnPlayer(zone, 'Bert', 'mage'); put(other, 110, -62); put(p, 6.5, -30);
      const seen = (): unknown => { const m = other.outbox.findLast((q) => q.t === 'dungeon'); return m?.t === 'dungeon' ? [m.state?.covered?.map((id) => id === p.id), m.state?.hidden] : null; };
      run(2000); expect(life.hidden.has(p.id)).toBe(true); const lies = seen(); goes(p, 1, 0, 600); expect(life.hidden.size).toBe(0); return [lies, seen()];
    };
    expect(told('sheet')).toEqual([[[true], undefined], [undefined, undefined]]); expect(told()).toEqual([[undefined, undefined], [undefined, undefined]]);
  });
});

describe('rounds', () => {
  const walk = sheetOfTier(DEF, 'walk');
  // Over the terrace, along the walk above the street, to the house on the other side, and back.
  const LINE = [[-34, -12], [-14, -6, 'walk'], [22, -6, 'walk'], [33, -4, 'ground']] as const;
  it('finds its way through a gate that is shut only for those who have the keys', () => {
    const CAUSEWAY = DEF.floors.map((f) => (f.shape.some(([x]) => x === 130) ? { ...f, edge: 'wall' as const } : f)), way = (gates?: 'open'): { length: number; broken: boolean; shut: boolean } => {
      enter({ floors: CAUSEWAY, gates: [{ id: 'bar', kind: 'door', x: 110, z: -60, yaw: Math.PI / 2, w: 4, h: 3 }], packs: [pack('watch', 100, -60, { round: { line: [[100, -60], [120, -60]], ...(gates ? { gates } : {}) } })] });
      const { track } = life.packs.get('watch')!.walk!; return { length: track.length, broken: track.broken !== null, shut: !life.open.has('bar') };
    };
    expect(way()).toMatchObject({ broken: true, shut: true }); expect(way('open')).toMatchObject({ broken: false, shut: true }); expect(way('open').length).toBeCloseTo(20, 0);
    const e = of('watch')[0]!; let most = 0; for (const p of zone.players.values()) put(p, 0, -30); run(14_000, () => { most = Math.max(most, e.move.x); }); expect(most).toBeGreaterThan(118);
  });
  it('goes on where nobody is near, across floors, and is the same every time', () => {
    const p = enter({ packs: [pack('watch', -34, -12, { members: [0, 1, 2].map((i) => ({ enemy: 'drowned_brother' as const, dx: (i - 1) * 0.8, dz: -i })), round: { line: LINE, pace: 3 } })] }), all = of('watch');
    const track = layTrack({ line: LINE.map(([x, z, t]) => [t === 'walk' ? onSheet(x, walk) : x, z] as const) }, life.nav); expect(track.broken).toBeNull(); expect(track.length).toBeGreaterThan(66); expect(track.length).toBeLessThan(72);
    run(200); let onWalk = 0, jump = 0; const was = all.map((e) => ({ ...e.move })); const seen: string[] = [];
    run((track.whole / 3) * 1000 * 2, () => {
      all.forEach((e, i) => { jump = Math.max(jump, Math.hypot(trueX(e.move.x) - trueX(was[i]!.x), e.move.z - was[i]!.z, e.move.y - was[i]!.y)); was[i] = { ...e.move }; expect(Math.abs(e.move.y - zone.collision.height(e.move.x, e.move.z))).toBeLessThan(0.01); });
      if (sheetOf(all[0]!.move.x) === walk) { onWalk++; expect(all[0]!.move.y).toBeCloseTo(11, 1); }
      if (zone.tick % 40 === 0) seen.push(`${trueX(all[0]!.move.x).toFixed(0)}`);
    });
    expect(onWalk).toBeGreaterThan(300); expect(jump).toBeLessThan(1.2); expect(new Set(seen).size).toBeGreaterThan(20);
    expect(p.state).not.toBe('dead'); expect(zone.now - all[0]!.awakeUntil).toBeGreaterThan(0);
  });
  it('one sees it from the other end of the valley, and hears of it in short', () => {
    const p = enter({ packs: [pack('watch', -34, -12, { round: { line: LINE, pace: 3 } }), pack('cellar', 24, -34, { room: 'house' })], rooms: DEF.rooms.map((r) => (r.id === 'house' ? { ...r, roof: 'timber' as const } : r)) }), view = createView(), e = of('watch')[0]!;
    put(p, 74, -46); let told = 0, bytes = 0, there = false; const ids = new Set<number>();
    run(20_000, () => { const s = buildSnapshot(view, zone, p), m = JSON.parse(s) as { enter?: { id: number }[]; afar?: { enter?: { id: number }[]; at?: number[][]; rare?: number[][] } }; bytes += s.length; for (const q of [...m.afar?.enter ?? [], ...m.enter ?? []]) ids.add(q.id); there ||= m.afar?.enter?.some((q) => q.id === e.id) ?? false; told += [...m.afar?.at ?? [], ...m.afar?.rare ?? []].filter((q) => q[0] === e.id).length; });
    expect(there).toBe(true); expect(told).toBeGreaterThan(20); expect(told).toBeLessThan(110); expect(bytes / 20).toBeLessThan(6000);
    // Whoever is in a house is told of only from nearby.
    expect(Math.hypot(74 - 24, -46 + 34)).toBeLessThan(62); put(p, 110, -60); const far = createView(); buildSnapshot(far, zone, p); for (let i = 0; i < 5; i++) { run(50); buildSnapshot(far, zone, p); } expect(far.afar.has(of('cellar')[0]!.id)).toBe(false); expect(far.afar.has(e.id)).toBe(true);
  });
  it('stands where it is to stand, waits for the stroke, and says when it is there', () => {
    enter({ clocks: [BELL], packs: [pack('watch', 0, -40, { round: { line: [[0, -40], [0, -20]], pace: 4, stops: [{ at: 1, until: 'bell:still', word: 'corner', doing: 'watch' }, { at: 0, ms: 1500 }] } })] }); const e = of('watch')[0]!;
    // Five seconds down, and it waits until the eighth. The first stop is where it begins.
    run(7000); expect(e.move.z).toBeCloseTo(-20, 0); expect(e.ai.doing).toBe('watch'); expect(e.spd).toBe(0); expect(heard).toContain('round:watch:corner');
    run(2500); expect(e.move.z).toBeLessThan(-21); expect(e.ai.doing).toBeNull(); run(4000); expect(e.move.z).toBeCloseTo(-40, 0);
  });
  it('what disturbs it finds enemies like any others, and what is left goes on from there', () => {
    const p = enter({ packs: [pack('watch', 0, -40, { members: [{ enemy: 'drowned_brother', dx: 0, dz: 0 }, { enemy: 'drowned_brother', dx: 0, dz: -1.5 }], round: { line: [[0, -40], [0, 10]], pace: 2 } })] }), [a, b] = of('watch');
    run(8000); const z = a!.move.z; put(p, 0, z + 5); run(1500); expect(a!.state).toBe('combat'); expect(b!.state).toBe('combat');
    put(p, 110, -60); run(20_000); void z; expect(a!.state).toBe('idle');
    const at = a!.move.z; run(3000); expect(Math.abs(a!.move.z - at)).toBeGreaterThan(4); expect(Math.abs(a!.move.z - b!.move.z)).toBeCloseTo(1.5, 0);
  });
  it('is laid round what stands in the way', () => {
    enter({}); const t = layTrack({ line: [[18, 14], [18, 36]] }, life.nav), at = { x: 0, z: 0, yaw: 0 }; expect(t.broken).toBeNull(); expect(t.length).toBeGreaterThan(23);
    for (let u = 0; u < t.length; u += 0.5) { onTrack(t, u, at); expect(life.free(at.x, at.z), `${at.x.toFixed(1)} ${at.z.toFixed(1)}`).toBe(true); }
  });
  it('can be sent for, and goes back to what it was at', () => {
    enter({ packs: [pack('men', 0, -40, { yaw: 1, doing: 'sit' })], marks: { lamp: { x: 5, z: -15 } }, rules: [{ on: 'go', do: [{ t: 'send', pack: 'men', to: 'lamp', ms: 3000 }] }] }); const e = of('men')[0]!; run(300); expect(e.ai.doing).toBe('sit');
    happenNow('go'); run(5000); expect(e.ai.doing).toBeNull(); expect(e.move.z).toBeGreaterThan(-32); run(6000); expect(Math.hypot(e.move.x - 5, e.move.z + 15)).toBeLessThan(0.5);
    run(14_000); expect(Math.hypot(e.move.x, e.move.z + 40)).toBeLessThan(0.1); expect(e.move.yaw).toBeCloseTo(1, 1); expect(e.ai.doing).toBe('sit'); expect(life.packs.get('men')!.errand).toBeNull();
  });
  describe('sent for in the middle of a fight', () => {
    const drum = (more: Partial<PackDef> = {}, breaks?: true): { p: PlayerEntity; all: EnemyEntity[] } => {
      const p = enter({ packs: [pack('men', 0, -40, { members: [0, 1, 2].map((i) => ({ enemy: 'drowned_brother' as const, dx: i - 1, dz: 0 })), ...more })], marks: { ranks: { x: 5, z: -10 } }, rules: [{ on: 'go', do: [{ t: 'send', pack: 'men', to: 'ranks', ms: 6000, ...(breaks ? { breaks } : {}) }] }] }), all = of('men');
      put(p, all[0]!.move.x, all[0]!.move.z - 6); run(2500); for (const e of all) { expect(e.state).toBe('combat'); damage(zone, snapshotAttacker(p), e, { base: 40, coeff: 0, sure: true, school: 'physical', abil: 'strike', kind: 'direct' }); }
      return { p, all };
    };
    it('they do not listen, unless they are to break it off', () => {
      const { all } = drum(); happenNow('go'); run(1000); expect(all.every((e) => e.state === 'combat')).toBe(true); expect(life.packs.get('men')!.errand).toBeNull();
    });
    it('they leave it with the wounds they have, nobody touches them on the way, and they are enemies again once they stand there', () => {
      const { p, all } = drum({}, true), hurt = all.map((e) => e.hp); expect(hurt.every((h, i) => h < all[i]!.stats.maxHp)).toBe(true);
      applyAura(zone, all[0]!, 'searing', snapshotAttacker(p), zone.now);
      happenNow('go'); run(200); expect(all[0]!.auras.some((a) => a.id === 'searing')).toBe(false); for (const e of all) { expect(e.threat.entries.size).toBe(0); expect(e.casting).toBeNull(); addThreatTo(zone, e, p.id, 50); expect(e.state).toBe('evade'); }
      // He runs beside them as far as half way, and none of them turns round.
      run(5000, () => put(p, all[1]!.move.x + 1, all[1]!.move.z)); expect(all.every((e) => e.state === 'evade' && e.threat.entries.size === 0)).toBe(true); put(p, 110, -60);
      run(9000); expect(all.every((e) => e.state === 'idle')).toBe(true); expect(all.map((e) => e.hp)).toEqual(hurt); expect(Math.hypot(all[1]!.move.x - 5, all[1]!.move.z + 10)).toBeLessThan(1.5);
      put(p, all[1]!.move.x, all[1]!.move.z + 3); run(1500); expect(all.some((e) => e.state === 'combat')).toBe(true);
    });
    it('and go back to where they stood before it, not to where they fought', () => {
      const { p, all } = drum({ yaw: 1, doing: 'sit' }, true); put(p, 0, -52); run(1500); const hurt = all.map((e) => e.hp); happenNow('go'); put(p, 110, -60);
      run(45_000); expect(life.packs.get('men')!.errand).toBeNull(); all.forEach((e, i) => { expect(Math.hypot(e.move.z + 40, e.move.x)).toBeLessThan(1.2); expect(e.ai.doing).toBe('sit'); expect(e.hp).toBe(hurt[i]); });
    });
    it('called again on the way, or from a round, they still find back', () => {
      const { p, all } = drum({ round: { line: [[0, -40], [0, 5]], pace: 2 } }, true); happenNow('go'); put(p, 110, -60); run(3000); happenNow('go'); run(40_000);
      expect(life.packs.get('men')!.errand).toBeNull(); expect(all.every((e) => e.state === 'idle')).toBe(true); const z = all[1]!.move.z; run(3000); expect(Math.abs(all[1]!.move.z - z)).toBeGreaterThan(3);
    });
  });
});

describe('calls for help', () => {
  const two = (more: Partial<PackDef> = {}): PlayerEntity => enter({ packs: [pack('post', 0, -40, { calls: { packs: ['others'], abil: 'e_shout' } }), pack('others', 4, 25, more)] });
  it('whoever is let call brings the others, however far they have to run', () => {
    const p = two(), [a] = of('post'), [b] = of('others'); put(p, 0, -37); let cast = false; run(6000, () => { cast ||= a!.casting?.def.id === 'e_shout'; }); expect(cast).toBe(true);
    expect(b!.state).toBe('combat'); run(12_000); expect(Math.hypot(trueX(b!.move.x) - p.move.x, b!.move.z - p.move.z)).toBeLessThan(5);
  });
  it('broken off, nobody comes', () => {
    const p = two(), [a] = of('post'), [b] = of('others'); put(p, 0, -37); let cast = false; run(8000, () => { if (a!.casting?.def.id === 'e_shout') { cast = true; stopCasting(zone, a!, 'interrupted'); } }); expect(cast).toBe(true); expect(b!.state).toBe('idle');
  });
  it('and not whoever is asleep', () => { const p = two({ sleeps: true }), [b] = of('others'); put(p, 0, -37); run(8000); expect(b!.state).toBe('idle'); });
});

describe('what has been done, and what has been left out', () => {
  it('a line on the floor tells of whoever steps over it, and not of whoever jumps', () => {
    const p = enter({ lines: [{ id: 'thread', from: [-6, -30], to: [16, -30] }], rules: [says('line:thread', 'caught')] });
    put(p, 5, -33); goes(p, 0, 1, 1200); expect(p.move.z).toBeGreaterThan(-29); expect(heard.filter((e) => e === 'line:thread')).toHaveLength(1); expect(heard).toContain('caught'); goes(p, 0, -1, 1200); expect(heard.filter((e) => e === 'line:thread')).toHaveLength(2);
    put(p, 5, -31.5); run(50); heard = []; let seq = p.control.ackSeq; run(700, () => { enqueueCommands(p.control, [1, 2, 3].map(() => [++seq, 0, 1, 0, 1] as const), world.now); }); expect(p.move.z).toBeGreaterThan(-29.5); expect(heard).not.toContain('line:thread');
  });
  it('acts ask what has happened, and what has not', () => {
    const rules: Rule[] = [{ on: 'ask', do: [{ t: 'if', has: 'pack:men:down', not: 'use:bell', do: [{ t: 'word', word: 'quiet' }], else: [{ t: 'word', word: 'loud' }] }] }];
    enter({ packs: [pack('men', 0, -40)], rules }); happenNow('ask'); run(100); expect(heard).toContain('loud'); heard = []; life.done.add('pack:men:down'); happenNow('ask'); run(100); expect(heard).toContain('quiet'); heard = []; life.done.add('use:bell'); life.done.delete('quiet'); life.done.delete('loud'); happenNow('ask'); run(100); expect(heard).toContain('loud');
  });
  it('everybody comes when they are roused, asleep or not', () => {
    const p = enter({ packs: [pack('men', 0, -40, { sleeps: true })], rules: [{ on: 'alarm', do: [{ t: 'rouse', packs: ['men'] }] }] }), [e] = of('men'); put(p, 4, 25); happenNow('alarm'); run(15_000); expect(Math.hypot(e!.move.x - p.move.x, e!.move.z - p.move.z)).toBeLessThan(5); void addThreatTo;
  });
});

describe('doors and beds', () => {
  const CAMPS = [{ id: 'in', name: '', x: 128, z: -60, yaw: 0 }, { id: 'hall', name: '', x: 94, z: -60, yaw: 0 }, { id: 'gate', name: '', x: 0, z: -50, yaw: 0 }];
  const arena = (): PlayerEntity => enter({
    checkpoints: CAMPS, floors: DEF.floors.map((f) => (f.shape.some(([x]) => x === 130) ? { ...f, room: 'house', edge: 'wall' as const } : f)), gates: [{ id: 'door', kind: 'bars', x: 90.5, z: -60, yaw: Math.PI / 2, w: 4, h: 4, open: true }],
    bosses: [{ id: 'host', enemy: 'drowned_brother', room: 'far', x: 80, z: -72, yaw: 0, seals: ['door'], phases: [{ below: 1 }, { below: 0.5, enter: [{ t: 'word', word: 'enough' }, { t: 'away' }] }], enrageMs: 600_000, loot: Object.keys(DEF.loot)[0]! }],
    rules: [{ on: 'use:rope', do: [{ t: 'checkpoint', id: 'hall' }] }, { on: 'use:page', do: [{ t: 'checkpoint', id: 'gate' }] }, { on: 'open', do: [{ t: 'gate', id: 'door', open: true }] }, { on: 'shut', do: [{ t: 'gate', id: 'door', open: false }] }],
  });
  const second = (): PlayerEntity => { const q = spawnPlayer(zone, 'Bert', 'ranger'); setLevel(zone, q, 14); recalcStats(q); q.god = true; put(q, 120, -60); run(100); return q; };
  it('a door that has shut on a fight lets nobody out, and in whoever stands before it', () => {
    const p = arena(), q = second(), run1 = (): NonNullable<ReturnType<typeof life.bosses.get>> => life.bosses.get('host')!, e = zone.enemies.get(run1().entity!)!;
    put(q, 0, -44); put(p, 80, -66); run(500); addThreatTo(zone, e, p.id, 50); run(7000); expect(run1().sealed).toEqual(['door']); expect(q.move.x).toBeLessThan(10);
    put(p, 88, -60); run(100); goes(p, 1, 0, 2500); expect(p.move.x).toBeLessThan(90.6);
    put(q, 93, -60); run(300); expect(q.move.x).toBeGreaterThan(90); run(900); expect(q.move.x).toBeLessThan(90); expect(Math.hypot(q.move.x - 88, q.move.z + 60)).toBeLessThan(5);
  });
  it('a door that a fight holds stays shut whatever a rule says, and does what was asked of it when the fight is over', () => {
    const p = arena(), run1 = life.bosses.get('host')!, e = zone.enemies.get(run1.entity!)!; put(p, 80, -66); run(500); addThreatTo(zone, e, p.id, 50); run(6000); expect(run1.sealed).toEqual(['door']);
    happenNow('open'); run(300); expect(life.open.has('door')).toBe(false); happenNow('shut'); run(300); expect(life.open.has('door')).toBe(false); addThreatTo(zone, e, p.id, 50); p.god = false; p.hp = 1; p.state = 'dead'; run(12_000);
    expect(run1.state).toBe('up'); expect(run1.sealed).toBeNull(); expect(life.open.has('door')).toBe(false); happenNow('open'); run(100); expect(life.open.has('door')).toBe(true);
  });
  it('a host who has had enough goes, and the place knows that he was not beaten', () => {
    const p = arena(), e = zone.enemies.get(life.bosses.get('host')!.entity!)!; put(p, 80, -68); run(200); addThreatTo(zone, e, p.id, 50); run(6000); e.hp = e.stats.maxHp * 0.4; run(400);
    expect(heard).toContain('boss:host:away'); expect(heard).not.toContain('boss:host:down'); expect(zone.enemies.size).toBe(0); expect(life.open.has('door')).toBe(true); expect(life.bosses.get('host')!.state).toBe('down');
  });
  it('one wakes up where the living are', () => {
    const p = arena(), q = second(); put(p, 126, -60); put(q, 92, -60); run(1500); expect(life.checkpoint).toMatchObject({ id: 'in' });
    happenNow('use:rope'); run(1500); expect(life.checkpoint).toMatchObject({ id: 'hall' }); happenNow('use:page'); run(1500); expect(life.checkpoint).toMatchObject({ id: 'hall' });
    p.god = false; p.state = 'dead'; put(q, 0, -44); run(1500); expect(life.checkpoint).toMatchObject({ id: 'gate' }); put(q, 124, -60); run(1500); expect(life.checkpoint).toMatchObject({ id: 'in' });
  });
});

describe('being carried', () => {
  const boat = { id: 'boat', kind: 'lever' as const, name: 'Boat', x: 128, z: -60, yaw: 0, verb: 'Get in', ms: 0, again: true, leads: 'quay', rides: { line: [[128, -58, -0.5], [100, -30, 3], [6, -30, 4.4]] as const, seconds: 20, boards: 2000 } };
  it('goes where the time has it, takes along whoever stands beside it, and sets them down', () => {
    const p = enter({ fixtures: [boat], marks: { quay: { x: 6, z: -30, yaw: 1 } }, deeps: [] }), q = spawnPlayer(zone, 'Bert', 'ranger'); put(p, 127, -60); put(q, 126, -60); run(100);
    life.use(p, life.fixtures.get('boat')!, zone.now); run(1000); expect(p.aboard).toBe(true); expect(q.aboard).toBe(false); expect(p.move.z).toBeCloseTo(-58, 1);
    run(1500); expect(q.aboard).toBe(true); let jump = 0, x = p.move.x, high = 0; goes(p, -1, 0, 100);
    const def = playedOf(life.def), at = { x: 0, y: 0, z: 0, yaw: 0 }; run(9000, () => { jump = Math.max(jump, Math.abs(p.move.x - x)); x = p.move.x; high = Math.max(high, p.move.y); onRide(rideOf(def, 'boat')!, life.riders.get(p.id)!, zone.now, at); expect(Math.hypot(p.move.x - at.x, p.move.z - at.z)).toBeLessThan(0.45); });
    expect(jump).toBeLessThan(0.6); expect(high).toBeGreaterThan(2.9); p.god = false; const hp = p.hp; damage(zone, nobody(14), p, { base: 500, coeff: 0, sure: true, school: 'physical', abil: 'fall', kind: 'direct' }); expect(p.hp).toBe(hp);
    run(12_000); expect(p.aboard).toBe(false); expect(Math.hypot(p.move.x - 6, p.move.z + 30)).toBeLessThan(0.5); expect(p.move.grounded).toBe(true); expect(Math.hypot(q.move.x - 6, q.move.z + 30)).toBeLessThan(0.5); expect(heard).toContain('ride:boat'); expect(p.hp).toBe(hp);
    goes(p, 0, 1, 500); expect(p.move.z).toBeGreaterThan(-28);
  });
});

describe('floors that go up and down, and air that carries', () => {
  // At the foot of the terrace, whose edge is a cliff eleven metres up.
  const HOIST = { id: 'hoist', room: 'valley', shape: [[-18, -22], [-14, -22], [-14, -18], [-18, -18]] as const, levels: { down: 4.2, up: 11 }, start: 'down', seconds: 4 };
  const sheet = (): number => liftSheet(life.def, 0);
  it('one rides on it without a jerk, and steps off where it lies level', () => {
    const p = enter({ lifts: [HOIST], rules: [{ on: 'cord', do: [{ t: 'cord', lift: 'hoist', here: 'down', there: 'up', boards: 1000 }] }] }); put(p, -11, -20); run(100); goes(p, -1, 0, 700); expect(trueX(p.move.x)).toBeLessThan(-14); run(200); expect(sheetOf(p.move.x)).toBe(sheet());
    happenNow('cord'); run(900); expect(p.move.y).toBeCloseTo(4.2, 1); let most = 0, y = p.move.y; for (let i = 0; i < 88; i++) { goes(p, 0, 0, 50); most = Math.max(most, Math.abs(p.move.y - y)); y = p.move.y; expect(p.move.grounded).toBe(true); }
    expect(p.move.y).toBeCloseTo(11, 2); expect(most).toBeLessThan(0.17); expect(heard).toContain('lift:hoist:up'); goes(p, -1, 0, 800); expect(sheetOf(p.move.x)).toBe(0); expect(p.move.y).toBeCloseTo(11, 1); expect(p.move.x).toBeLessThan(-19); expect(p.hp).toBe(p.stats.maxHp);
  });
  it('goes by a clock without a word, and whoever stands under it when it comes down stands on it', () => {
    const p = enter({ clocks: [BELL], lifts: [{ ...HOIST, start: 'up', by: { clock: 'bell', at: { toll: 'up', still: 'down' } }, seconds: 1.5 }] }); put(p, -15.2, -20); run(300); const floor = p.move.y; expect(sheetOf(p.move.x)).toBe(0); expect(floor).toBeLessThan(4.4);
    goes(p, 0, 0, 9400); expect(heard).toContain('lift:hoist:down'); expect(p.move.y).toBeCloseTo(4.2, 1); expect(sheetOf(p.move.x)).toBe(sheet()); goes(p, 0, 0, 3000); expect(p.move.y).toBeCloseTo(11, 1); expect(p.hp).toBe(p.stats.maxHp);
    const m = p.outbox.filter((q) => q.t === 'dungeon'); expect(m.length).toBeLessThan(4);
    goes(p, 1, 0, 700); goes(p, 0, 0, 1500); expect(sheetOf(p.move.x)).toBe(0); expect(p.move.y).toBeLessThan(5);
  });
  it('both sides have it at the same height', () => {
    const p = enter({ clocks: [BELL], lifts: [{ ...HOIST, by: { clock: 'bell', at: { toll: 'up', still: 'down' } } }] }), here = { ...collisionForZone(dungeonZone(life.def)) };
    fitLifts(here, life.def, () => { const m = p.outbox.findLast((q) => q.t === 'dungeon'); return m?.t === 'dungeon' && m.state ? m.state : {}; }, () => world.now);
    run(12_000, () => { expect(here.height(onSheet(-16, sheet()), -20)).toBe(zone.collision.height(onSheet(-16, sheet()), -20)); });
  });
  it('a sail over a street carries for as long as it is tight, and costs what is written when it lets go', () => {
    // Between the terrace and the foot of it, six metres up over the lower valley: hauled in by hand, slack after five seconds.
    const SAIL = { id: 'sail', room: 'valley', shape: [[-18, 0], [-18, -6], [-6, -6], [-6, 0]] as const, levels: { tight: 11, slack: 9.8 }, start: 'slack', loose: ['slack'], seconds: 1, rise: 1.2, costs: 0.05 };
    const p = enter({ lifts: [SAIL], rules: [{ on: 'winch', do: [{ t: 'lift', lift: 'sail', to: 'tight' }, { t: 'wait', ms: 5000 }, { t: 'lift', lift: 'sail', to: 'slack' }] }] });
    p.god = false; put(p, -20, -3); goes(p, 0, 0, 200); expect(p.move.y).toBeCloseTo(11, 1); happenNow('winch'); goes(p, 0, 0, 1200); goes(p, 1, 0, 1300); expect(sheetOf(p.move.x)).toBe(sheet());
    expect(trueX(p.move.x)).toBeGreaterThan(-15); expect(p.move.y).toBeGreaterThan(11.2); goes(p, 0, 0, 2000); expect(p.move.grounded).toBe(true); expect(p.hp).toBe(p.stats.maxHp);
    const y = p.move.y; let sank = 0; for (let i = 0; i < 60 && p.move.grounded; i++) { goes(p, 0, 0, 50); if (p.move.grounded) sank = y - p.move.y; } expect(sank).toBeGreaterThan(0.6); goes(p, 0, 0, 2000); expect(sheetOf(p.move.x)).toBe(0); expect(p.move.grounded).toBe(true); expect(p.move.y).toBeLessThan(4);
    expect(1 - p.hp / p.stats.maxHp).toBeCloseTo(0.05, 1); const hp = p.hp; put(p, -20, -3); goes(p, 1, 0, 1500); expect(sheetOf(p.move.x)).toBe(0); expect(p.move.y).toBeLessThan(5); expect(p.hp).toBeGreaterThan(hp * 0.8);
  });
  it('air out of the floor takes one up, slow air lets one down, and it costs nothing', () => {
    const p = enter({ vents: [{ id: 'flue', x: 5, z: -30, r: 2, from: -10, to: 14, mps: 7 }, { id: 'well', x: 76, z: -45, r: 6, from: 0, to: 30, mps: -5 }] }), top = sheetOfTier(DEF, 'top'); put(p, 5, -30); goes(p, 0, 0, 3000); expect(p.move.y).toBeGreaterThan(12);
    put(p, onSheet(77, top), -51.2); run(100); expect(p.move.y).toBe(14); p.move.y += 1; p.move.grounded = false; let fastest = 0, y = p.move.y; goes(p, 0.4, 0.92, 900); y = p.move.y; for (let i = 0; i < 70; i++) { goes(p, 0, 0, 50); fastest = Math.max(fastest, (y - p.move.y) / 0.05); y = p.move.y; }
    expect(p.move.y).toBeLessThan(0.1); expect(fastest).toBeLessThan(6.5); expect(p.hp).toBe(p.stats.maxHp);
  });
  it('wind carries whoever jumps, and nobody who walks', () => {
    const wind = { id: 'gust', shapes: [[[60, -80], [90, -80], [90, -40], [60, -40]]] as const, blows: { x: 5, z: 0 } }, far = (jump: 0 | 1, winds: DungeonDef['winds']): number => { const p = enter({ winds: winds! }); put(p, 64, -44); run(100); let seq = p.control.ackSeq; run(700, () => { enqueueCommands(p.control, [1, 2, 3].map((i) => [++seq, 1, 0, 0, i === 1 ? jump : 0] as const), world.now); }); return p.move.x - 64; };
    expect(far(0, [wind])).toBeCloseTo(far(0, []), 1); expect(far(1, [wind]) - far(1, [])).toBeGreaterThan(2);
  });
  it('wind dies down for good once something has happened, on both sides at the same word', () => {
    const wind = { id: 'gust', shapes: [[[60, -80], [90, -80], [90, -40], [60, -40]]] as const, blows: { x: 5, z: 0 }, until: 'hush' }, p = enter({ winds: [wind], rules: [{ on: 'go', do: [{ t: 'word', word: 'hush' }] }] });
    const heard = (): WireDungeon => { const m = p.outbox.findLast((q) => q.t === 'dungeon'); if (m?.t !== 'dungeon' || !m.state) throw new Error('told nothing'); return m.state; }, theirs = { ...collisionForZone(dungeonZone(life.def)) }; fitLifts(theirs, life.def, heard, () => world.now);
    const both = (): unknown[] => [zone.collision.winds!(70, -60), theirs.winds!(70, -60)]; expect(both()).toEqual([wind.blows, wind.blows]); expect(heard().quiet).toBeUndefined();
    happenNow('go'); run(100); expect(both()).toEqual([null, null]); expect(heard().quiet).toEqual(['gust']);
  });
});

describe('deep water', () => {
  it('gives back whoever falls into it, and is walked through once it has run off', () => {
    const lake = [[123, -57], [129, -57], [129, -63], [123, -63]] as const, p = enter({ deeps: [{ id: 'lake', shapes: [lake], y: 900, hurt: 0.06, until: 'dry' }] }), at = (): number => Math.round(p.move.x);
    put(p, 126, -60); run(1500); expect(at()).toBe(110);
    life.done.add('dry'); put(p, 126, -60); run(1500); expect(at()).toBe(126);
  });
  it('comes in when something has happened, and a swell only takes whoever stands there in its time', () => {
    const lake = [[123, -57], [129, -57], [129, -63], [123, -63]] as const, deep = { id: 'lake', shapes: [lake], y: 900, hurt: 0.06 }, SWELL = { id: 'swell', phases: [{ id: 'low', ms: 6000 }, { id: 'high', ms: 4000 }] }; let p = enter({ deeps: [{ ...deep, from: 'tide' }] });
    const at = (): number => Math.round(p.move.x); put(p, 126, -60); run(1500); expect(at()).toBe(126); life.done.add('tide'); run(1500); expect(at()).toBe(110);
    p = enter({ clocks: [SWELL], deeps: [{ ...deep, during: 'swell:high' }] }); const hp = p.hp; p.god = false; put(p, 126, -60); const phase = (): string => clockAt(SWELL, life.clocks.swell!, world.now).phase;
    run(3000); expect([phase(), at(), p.hp >= hp]).toEqual(['low', 126, true]); run(4500); expect(phase()).toBe('high'); expect(at()).toBe(110); expect(p.hp).toBeLessThan(hp);
  });
});

describe('waking up', () => {
  it('is at the nearest bed, unless another one is there for the room somebody is in', () => {
    const near = { id: 'near', name: 'Near', x: 110, z: -60, yaw: 0 }, far = { id: 'far', name: 'Far', x: 0, z: -30, yaw: 0 }, wakes = (serves: string[]): number => { const p = enter({ checkpoints: [near, { ...far, serves }] }); life.reached.add('near'); life.reached.add('far'); put(p, 112, -60); run(1200); return life.checkpoint.x; };
    expect(wakes([])).toBe(110); expect(wakes(DEF.rooms.map((r) => r.id))).toBe(0);
  });
  it('is on the floor the bed stands on, and not under it', () => {
    const p = enter({ checkpoints: [{ id: 'up', name: 'Up', x: 0, z: -6, yaw: 0, tier: 'walk' }] }), c = life.def.checkpoints[0]!, below = zone.collision.height(0, -6);
    expect(c.x).toBe(onSheet(0, sheetOfTier(DEF, 'walk'))); expect(life.checkpoint).toMatchObject({ x: c.x, z: c.z }); p.god = false; die(zone, p, null); respawn(zone, p);
    expect(sheetOf(p.move.x)).toBe(sheetOf(c.x)); expect(Math.hypot(p.move.x - c.x, p.move.z - c.z)).toBeLessThan(5); expect(p.move.y).toBeCloseTo(11, 1); expect(below).toBeLessThan(8);
  });
});

describe('whoever finds no way home', () => {
  it('is set down there, and is there for whoever looks for him', () => {
    enter({ packs: [pack('lost', 0, -30)] }); const e = of('lost')[0]!, here = (x: number, z: number): boolean => zone.grid.query(x, z, 4, []).some((q) => q.id === e.id);
    e.move.x = 100; e.move.z = -60; zone.grid.update(e); expect(here(0, -30)).toBe(false);
    evadeState.enter!(zone, e); e.ai.until = zone.now; evadeState.tick(zone, e); expect([e.move.x, e.move.z]).toEqual([e.home.x, e.home.z]); expect(here(e.home.x, e.home.z)).toBe(true);
  });
});
