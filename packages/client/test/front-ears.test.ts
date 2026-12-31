import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { FrontView, GameContext } from '../src/contracts.ts';
import type { SoundName } from '../src/audio/bank.ts';
import type { Mixer, PlayOptions } from '../src/audio/mixer.ts';
import type { Deed, NodeId, War, WireTrouble } from '@frontier/shared/frontline';

/** The war by ear, played by the war's own rules: what is heard, when, from which side and how loud. The world has to be named before the first module of the game is loaded. */
vi.hoisted(() => { (globalThis as { frontierWorld?: string }).frontierWorld = 'frontline'; });
const load = async () => ({ f: await import('@frontier/shared/frontline'), a: await import('../src/audio/frontline/index.ts'), far: await import('../src/audio/frontline/far.ts'), sites: await import('../src/audio/frontline/sites.ts'), bank: await import('../src/audio/bank.ts'), dsp: await import('../src/audio/dsp.ts'), front: await import('../src/audio/frontline/bank.ts'), space: await import('../src/audio/space.ts'), places: await import('../src/audio/frontline/places.ts'), hands: await import('../src/audio/frontline/hands.ts'), work: await import('../src/audio/frontline/work.ts') });
let m: Awaited<ReturnType<typeof load>>;
/** On the real land: how high a place lies decides whether the wind is heard there. The files are read by server code, which the client must not be compiled against. */
beforeAll(async () => { m = await load(); (await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { installRealLand(): void }).installRealLand(); }, 120_000);

interface Note { s: number; name: SoundName; /** Metres from me, and towards where. */ d: number; x: number; z: number; /** As it arrives. */ level: number }
function stand(at: { x: number; z: number }) {
  const { f } = m, plan = f.FRONT_PLAN, notes: Note[] = [], on = new Map<string, (ev: unknown) => void>(); let dice = 7;
  const g = { war: f.newWar(plan, 0, 3) as War, ms: 0 }, me = { id: 1, ...at, y: 0, state: 'idle' };
  const state = { me, zone: 'continent', front: null as FrontView | null, squad: { squad: null, again: 0, at: 0 }, entities: new Map([[1, me]]), trouble: [] as WireTrouble[], halls: { list: [], at: 0 } };
  const mix: Mixer = { listen() {}, voices: 0, play(name, o: PlayOptions = {}) {
    const p = o.at ? { x: o.at.x - me.x, z: o.at.z - me.z } : { x: 0, z: 0 }, seat = { level: 1, pan: 0, cutoff: 0 }; if (o.at) m.space.placeSound(p.x, 0, p.z, 1, 0, m.bank.soundDef(name).reach ?? 11, seat);
    notes.push({ s: g.ms / 1000, name, d: Math.hypot(p.x, p.z), x: p.x, z: p.z, level: seat.level * (o.gain ?? 1) }); return null;
  } };
  const tell = (): void => { const w = g.war; state.front = { nodes: new Map(f.idsOf(plan).map((id) => { const n = f.wireNode(plan, w, id), old = state.front?.nodes.get(id); return [id, old && f.gist(old) === f.gist({ ...n, at: old.at } as never) ? old : { ...n, at: g.ms }] as const; })), lands: f.wireLands(w), convoys: f.wireConvoys(w), convoysAt: g.ms, pickets: new Map(), mine: new Map() }; };
  const ctx = { state, bus: { on: (e: string, fn: (ev: unknown) => void) => { on.set(e, fn); return () => {}; } }, groundHeight: () => 0 } as unknown as GameContext;
  const warmed: string[] = [], audio = m.a.createFrontAudio(ctx, mix, { warm: (n) => { warmed.push(n); }, duck() {}, random: () => (dice = (dice * 16807) % 2147483647) / 2147483647, wall: () => g.ms });
  /** `fights`: who stands at which banner. */
  const pass = (seconds: number, acted?: Record<string, { foes: number; friends: number }>): void => { for (let i = 0; i < seconds * 20; i++) { g.ms += 50; if (g.ms % 1000 === 0) { g.war = f.advance(plan, g.war, { now: g.ms, online: 1, ...(acted ? { acted } : {}) } as never).war; tell(); } audio.update(0.05); } };
  const doIt = (d: Deed): void => { g.war = f.deed(plan, g.war, d).war; tell(); audio.update(0.001); };
  tell(); audio.update(0.001);
  return { g, me, state, notes, on, warmed, pass, doIt, heard: (n: SoundName) => notes.filter((q) => q.name === n) };
}
const near = () => m.f.FRONT_PLAN.nodes.filter((n) => n.ring === 1)[1]!, post = () => m.f.FRONT_PLAN.nodes.find((n) => n.ring === 1 && n.place === 'post')!;

describe('the war by ear', () => {
  it('renders every sound clean: finite, centred, at its level, without a click in front or behind', () => {
    for (const n of m.front.FRONT_SOUNDS) for (let i = 0; i < m.bank.soundDef(n).takes; i++) {
      const d = m.bank.renderTake(n, i), q = m.dsp.measure(d), def = m.bank.soundDef(n), top = 10 ** (def.peak / 20), who = `${n} ${i}`;
      expect(d.every(Number.isFinite), who).toBe(true); expect(Math.abs(q.dc), who).toBeLessThan(0.002); expect(q.peakDb, who).toBeLessThanOrEqual(Math.min(-10, def.peak + 0.1)); expect(q.peakDb, who).toBeGreaterThan(def.peak - 3.5);
      expect(Math.abs(d.at(-1)!), who).toBeLessThan(0.0005); expect(Math.abs(d[0]!), who).toBeLessThan(top * 0.05);
      // What goes on is laid over itself: it has to begin and end in nothing.
      if (n in { march: 1, wagon_roll: 1, gate_song: 1, portal_air: 1, pass_moan: 1 }) { let edge = 0; for (let k = 0; k < 2000; k++) edge = Math.max(edge, Math.abs(d[k]!), Math.abs(d[d.length - 1 - k]!)); expect(edge, who).toBeLessThan(top * 0.05); }
      // Same name, same take, same samples; and no two takes alike.
      if (i) expect(d.length === m.bank.renderTake(n, 0).length && d.every((v, k) => v === m.bank.renderTake(n, 0)[k]), who).toBe(false);
    }
    const loud = (n: SoundName): number => m.dsp.measure(m.bank.renderTake(n, 0)).loudDb;
    // Never above the greatest blows of the game by more than a little, and what goes on far below them.
    for (const n of m.front.FRONT_SOUNDS) expect(loud(n), n).toBeLessThan(loud('slam') + 1);
    for (const n of ['wagon_roll', 'march', 'gate_song', 'portal_air', 'pass_moan', 'talk', 'children', 'flag'] as const) expect(loud(n), n).toBeLessThan(loud('hit_flesh') - 3);
  }, 120_000);

  it('has everything made that it will need, and is silent while nothing happens', () => {
    const q = stand({ x: 1e5, z: 1e5 }); q.pass(5);
    expect(q.warmed).toEqual(m.front.FRONT_SOUNDS); expect(q.notes).toEqual([]);
    for (const n of m.front.FRONT_SOUNDS) expect(m.bank.soundDef(n).late, n).toBe(true);
  });

  it('is nearly silent far away, and never louder than it is', () => {
    const { CARRIES, carried, hearing } = m.far;
    for (const [k, c] of Object.entries(CARRIES)) { expect(carried(0, c), k).toBe(1); let was = 1; for (let d = 0; d < c.gone + 50; d += 5) { const v = carried(d, c); expect(v, `${k} at ${d}`).toBeLessThanOrEqual(was + 1e-9); was = v; } expect(was, k).toBe(0); expect(carried(c.gone * 0.8, c), k).toBeLessThan(0.16); }
    // From the right side, wherever it is.
    for (const d of [4, 30, 200, 900]) for (const a of [0.3, 2, 4.4]) { const h = hearing({ x: 5, y: 2, z: -7 }, 'war_horn', 5 + Math.sin(a) * d, 2, -7 + Math.cos(a) * d, CARRIES.horn)!; const x = h.at.x - 5, z = h.at.z + 7; expect(Math.atan2(x, z)).toBeCloseTo(Math.atan2(Math.sin(a), Math.cos(a)), 5); expect(Math.hypot(x, z)).toBeLessThan(m.space.EARSHOT - 14); }
  });

  it('rings when a village has noticed us, in haste and then not any more', () => {
    const n = near(), bell = m.sites.bellOf(n.id), q = stand({ x: bell.x + 60, z: bell.z });
    q.doIt({ t: 'wake', node: n.id, to: 1 } as never); if (!q.heard('village_bell').length) { q.g.war.nodes[n.id].ready = 1; q.pass(1); }
    q.pass(40); const b = q.heard('village_bell');
    expect(b.length).toBeGreaterThan(15); expect(b.length).toBeLessThan(30); expect(b.at(-1)!.s - b[0]!.s).toBeGreaterThan(9); expect(b.at(-1)!.s - b[0]!.s).toBeLessThan(25);
    expect(b[0]!.x).toBeLessThan(0); expect(Math.max(...b.map((v) => v.level))).toBeLessThan(0.9);
  });

  it('brings a banner up, drums before every wave from where it will come, and horns when the place is ours', () => {
    const n = post(), q = stand({ x: n.banner.x + 6, z: n.banner.z }), id = n.id as NodeId;
    n.camps.forEach((_, camp) => { while (q.g.war.nodes[id].camps[camp]!.men > 0) q.doIt({ t: 'camp', node: id, camp }); });
    expect(q.heard('camp_down')).toHaveLength(n.camps.length); expect(q.heard('their_horn')).toHaveLength(0);
    q.g.war.nodes[id].quarters.forEach((c, quarter) => { if (c.officer) q.doIt({ t: 'quarter', node: id, quarter, officer: true }); q.doIt({ t: 'quarter', node: id, quarter, worth: 999 }); }); expect(q.heard('their_horn')).toHaveLength(1);
    q.doIt({ t: 'captain', node: id }); q.doIt({ t: 'plant', node: id });
    expect(q.heard('banner_up')).toHaveLength(1); expect(q.heard('banner_up')[0]!.level).toBeGreaterThan(0.9);
    const marks = q.notes.length; q.pass(24); const d = q.notes.slice(marks).filter((v) => v.name === 'war_drum');
    expect(d.length).toBeGreaterThan(8); expect(d.at(-1)!.level).toBeGreaterThan(d[0]!.level * 1.3);
    // From the road of a neighbour of theirs.
    const p = m.sites.downTheRoad(q.state.front!, id, 1, 150), l = Math.hypot(p.x - q.me.x, p.z - q.me.z), v = d[2]!; expect((v.x * (p.x - q.me.x) + v.z * (p.z - q.me.z)) / (l * v.d)).toBeGreaterThan(0.7);
    for (let i = 0; i < 400 && q.g.war.nodes[id].phase === 'contested'; i++) { q.pass(1, { [id]: { foes: 0, friends: 2 } }); if (i % 6 === 0 && (q.g.war.nodes[id].contest?.left ?? 0) > 0) q.doIt({ t: 'foe', node: id, worth: 99 }); }
    expect(q.g.war.nodes[id].phase).toBe('staging');
    expect(q.heard('war_shout')).toHaveLength(m.f.WAR.waves.men.post.length); expect(q.heard('their_horn')).toHaveLength(2);
    q.pass(12); expect(q.heard('place_taken')).toHaveLength(1); expect(q.heard('horn_answer').length).toBeGreaterThan(0);
    expect(q.heard('horn_answer')[0]!.s).toBeGreaterThan(q.heard('place_taken')[0]!.s + 3);
    // Quiet again: no drum without a wave.
    const after = q.notes.length; q.pass(20); expect(q.notes.slice(after).filter((v2) => v2.name.startsWith('war_'))).toEqual([]);
  });

  it('lets one hear a wagon before one sees it, going by, and gone', () => {
    const n = near(), id = n.id as NodeId, plan = m.f.FRONT_PLAN, q = stand({ x: 1e5, z: 1e5 });
    q.doIt({ t: 'phase', node: id, to: 'staging' });
    for (let i = 0; i < 1260 && !q.g.war.convoys.some((c) => c.kind === 'pioneers'); i++) q.pass(1);
    const c = q.g.war.convoys.find((o) => o.kind === 'pioneers')!; expect(c).toBeDefined();
    const p = m.f.pointOn(plan, c.way, c.from, 120); q.me.x = p.x + 4; q.me.z = p.z;
    q.notes.length = 0; q.pass(110); const w = q.heard('wagon_roll');
    expect(w[0]!.level).toBeLessThan(0.2); expect(Math.max(...w.map((v) => v.level))).toBeGreaterThan(0.6); expect(w.at(-1)!.level).toBeLessThan(0.3);
    // One piece after the other, no two at a time: that is what makes it roll.
    const gaps = w.slice(1).map((v, i) => v.s - w[i]!.s); expect(Math.min(...gaps)).toBeGreaterThan(1.7); expect(Math.max(...gaps)).toBeLessThan(2.1);
    expect(q.heard('ox_low').length).toBeGreaterThan(0); expect(q.heard('ox_low').length).toBeLessThan(9);
  });

  it('answers a horn from the garrison that has heard it, and later than it was blown', () => {
    const home = m.f.homeOf(m.f.FRONT_PLAN), q = stand({ x: home.x + 300, z: home.z }); q.pass(1);
    q.on.get('horn')!({ e: 'horn', id: 1 }); q.pass(9);
    expect(q.heard('war_horn')).toHaveLength(1); expect(q.heard('horn_answer')).toHaveLength(1);
    const [h, a] = [q.heard('war_horn')[0]!, q.heard('horn_answer')[0]!]; expect(a.s - h.s).toBeGreaterThan(3); expect(a.s - h.s).toBeLessThan(6); expect(a.x).toBeLessThan(0); expect(a.level).toBeLessThan(h.level);
  });

  it('drums where a war gate stands, a blow for each drum that is left, louder and lower the longer nobody comes, and says when it is down', () => {
    const p = m.f.FRONT_PLAN.wilds.find((w) => w.kind === 'rift')!, q = stand({ x: p.x + 60, z: p.z }), gate = (stage: number | null, left = 3): void => { q.state.trouble = stage === null ? [] : [{ id: 4, kind: 'rift', place: p.id, node: p.near, stage, left, of: 3 }]; };
    // Whoever has only just come in is told nothing of what is there already.
    gate(0); q.pass(1); gate(null); q.pass(4); expect(q.notes.filter((v) => /gate_up|gate_down/.test(v.name))).toEqual([]); const levels: number[] = [];
    for (const stage of [0, 1, 2]) { gate(stage); q.notes.length = 0; q.pass(25); expect(q.heard('gate_up')).toHaveLength(1); const h = q.heard('gate_drum'); expect(h.length).toBeGreaterThan(50); expect(h.length).toBeLessThan(70); expect(q.heard('gate_song').length).toBeGreaterThan(4); levels.push(Math.max(...h.map((v) => v.level))); }
    expect(levels[1]).toBeGreaterThan(levels[0]! * 1.2); expect(levels[2]).toBeGreaterThan(levels[1]! * 1.2);
    // Two drums less: one blow to a bar.
    gate(2, 1); q.pass(2); expect(q.heard('drum_burst')).toHaveLength(1); q.notes.length = 0; q.pass(24); expect(q.heard('gate_drum').length).toBeGreaterThan(17); expect(q.heard('gate_drum').length).toBeLessThan(23);
    gate(null); q.pass(2); expect(q.heard('gate_down')).toHaveLength(1);
    const n = q.notes.length; q.pass(20); expect(q.notes.slice(n).filter((v) => /gate_(song|drum|up|down)|drum_burst/.test(v.name))).toEqual([]);
  });
  it('is heard from the next hill, now and then, and not beyond that', () => {
    const p = m.f.FRONT_PLAN.wilds.find((w) => w.kind === 'rift')!, q = stand({ x: p.x + 250, z: p.z }); q.pass(1); q.state.trouble = [{ id: 4, kind: 'rift', place: p.id, node: p.near, stage: 0, left: 3, of: 3 }];
    q.pass(120); const h = q.heard('gate_drum'); expect(h.length).toBeGreaterThan(30); expect(h.length).toBeLessThan(170); expect(Math.max(...h.map((v) => v.level))).toBeLessThan(0.3); expect(q.heard('gate_song')).toEqual([]);
    q.me.x = p.x + 460; q.notes.length = 0; q.pass(60); expect(q.heard('gate_drum')).toEqual([]);
  });

  it('works where wagons are loaded and walls go up, with rests, and nowhere else', () => {
    const home = m.f.homeOf(m.f.FRONT_PLAN), id = near().id as NodeId, q = stand({ x: home.yard.x + 9, z: home.yard.z });
    q.pass(20); expect(m.hands.workIn(q.state.front!).filter((w) => w.job === 'load')).toEqual([]);
    q.doIt({ t: 'phase', node: id, to: 'staging' }); q.notes.length = 0; q.pass(60);
    expect(m.hands.workIn(q.state.front!).some((w) => w.job === 'load')).toBe(true);
    const work = q.notes.filter((v) => ['mallet', 'plank', 'crate', 'saw'].includes(v.name)); expect(work.length).toBeGreaterThan(8); expect(work.length).toBeLessThan(75);
    // There are rests in it: at least five of two seconds in a minute.
    expect(work.slice(1).filter((v, i) => v.s - work[i]!.s > 2).length).toBeGreaterThan(4);
  });

  it('knows by ear whose place it is and what has become of it', () => {
    const n = near(), set = (v: { day: readonly (readonly [string, number])[]; night: readonly (readonly [string, number])[] }): string[] => [...v.day, ...v.night].map((c) => c[0]), node = (o: object) => ({ phase: 'enemy', gro: 0, ...o }) as never;
    const asleep = m.places.voicesOf(n, node({})), awake = m.places.voicesOf(n, node({ rdy: 1 })), ours = m.places.voicesOf(n, node({ phase: 'front', gro: 1 })), peace = m.places.voicesOf(n, node({ phase: 'pacified', gro: 3 }));
    expect(set(asleep)).toContain('children'); expect(set(awake)).not.toContain('children'); expect(set(peace)).toContain('children');
    for (const p of m.f.FRONT_PLAN.nodes) for (const v of [node({}), node({ rdy: 2 }), node({ phase: 'staging' }), node({ phase: 'front', gro: 1 }), node({ phase: 'front', gro: 2 }), node({ phase: 'front', gro: 3 }), node({ phase: 'pacified' })]) for (const name of set(m.places.voicesOf(p, v))) expect(m.bank.soundDef(name as SoundName), name).toBeDefined();
    expect(new Set([asleep, awake, ours, peace].map((v) => JSON.stringify(v))).size).toBe(4);
    const q = stand({ x: n.banner.x + 30, z: n.banner.z }); q.pass(120); /* The wind over high ground never stops. */ const heard = (): number => q.notes.filter((o) => o.name !== 'pass_moan').length, said = heard(); expect(said).toBeGreaterThan(5); expect(said).toBeLessThan(40);
    // Whoever fights hears the fight.
    q.me.state = 'combat'; q.pass(4); const then = heard(); q.pass(60); expect(heard()).toBe(then);
  });

  it('swings a hammer at what is there: wood, stone, iron, or a bell', () => {
    const n = near(), q = stand({ x: 0, z: 0 }), bell = m.sites.bellOf(n.id), shop = n.plots.find((p) => p.kind === 'workshop')!, f = q.state.front!;
    expect(m.work.workThere(f, 'hammer', bell.x, bell.z + 2, 0, 30)).toMatchObject({ name: 'village_bell' });
    q.doIt({ t: 'phase', node: n.id as NodeId, to: 'front' });
    expect(m.work.workThere(q.state.front, 'hammer', n.banner.x, n.banner.z, 0, 3)).toMatchObject({ name: 'mallet' }); expect(m.work.workThere(q.state.front, 'hammer', shop.x, shop.z, 0, 3)).toBeNull();
    // A few houses away they are heard in bouts, and beside one always.
    const heard = (away: number): number => { let c = 0; for (let t = 0; t < 310; t++) if (m.work.workThere(q.state.front, 'chop', bell.x, bell.z, t, away) !== 'hush') c++; return c / 310; };
    expect(heard(3)).toBe(1); expect(heard(30)).toBeGreaterThan(0.2); expect(heard(30)).toBeLessThan(0.4);
    // At home nothing is different.
    expect(m.work.workThere(null, 'chop', 0, 0, 0, 30)).toBeNull();
  });

  it('hears nothing of it all under the ground', () => {
    const n = near(), q = stand({ x: n.banner.x + 20, z: n.banner.z }); q.pass(2); q.state.zone = 'hall_tally'; q.notes.length = 0; q.doIt({ t: 'phase', node: n.id as NodeId, to: 'front' }); q.pass(30); expect(q.notes).toEqual([]);
    // And up again it is no news any more.
    q.state.zone = 'continent'; q.pass(1); expect(q.notes.filter((v) => v.name.startsWith('place_'))).toEqual([]);
  });
});
