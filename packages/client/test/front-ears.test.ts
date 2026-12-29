import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { FrontView, GameContext } from '../src/contracts.ts';
import type { SoundName } from '../src/audio/bank.ts';
import type { Mixer, PlayOptions } from '../src/audio/mixer.ts';
import type { Deed, NodeId, War } from '@frontier/shared/frontline';

/** The war by ear, played by the war's own rules: what is heard, when, from which side and how loud. The world has to be named before the first module of the game is loaded. */
vi.hoisted(() => { (globalThis as { frontierWorld?: string }).frontierWorld = 'frontline'; });
const load = async () => ({ f: await import('@frontier/shared/frontline'), a: await import('../src/audio/frontline/index.ts'), far: await import('../src/audio/frontline/far.ts'), sites: await import('../src/audio/frontline/sites.ts'), bank: await import('../src/audio/bank.ts'), front: await import('../src/audio/frontline/bank.ts'), space: await import('../src/audio/space.ts') });
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); }, 60_000);

interface Note { s: number; name: SoundName; /** Metres from me, and towards where. */ d: number; x: number; z: number; /** As it arrives. */ level: number }
function stand(at: { x: number; z: number }) {
  const { f } = m, plan = f.FRONT_PLAN, notes: Note[] = [], on = new Map<string, (ev: unknown) => void>(); let dice = 7;
  const g = { war: f.newWar(plan, 0, 3) as War, ms: 0 }, me = { id: 1, ...at, y: 0, state: 'idle' };
  const state = { me, front: null as FrontView | null, squad: { squad: null, again: 0, at: 0 }, entities: new Map([[1, me]]), trouble: [], halls: { list: [], at: 0 } };
  const mix: Mixer = { listen() {}, voices: 0, play(name, o: PlayOptions = {}) {
    const p = o.at ? { x: o.at.x - me.x, z: o.at.z - me.z } : { x: 0, z: 0 }, seat = { level: 1, pan: 0, cutoff: 0 }; if (o.at) m.space.placeSound(p.x, 0, p.z, 1, 0, m.bank.soundDef(name).reach ?? 11, seat);
    notes.push({ s: g.ms / 1000, name, d: Math.hypot(p.x, p.z), x: p.x, z: p.z, level: seat.level * (o.gain ?? 1) }); return null;
  } };
  const tell = (): void => { const w = g.war; state.front = { nodes: new Map(f.idsOf(plan).map((id) => { const n = f.wireNode(plan, w, id), old = state.front?.nodes.get(id); return [id, old && f.gist(old) === f.gist({ ...n, at: old.at } as never) ? old : { ...n, at: g.ms }] as const; })), lands: f.wireLands(w), convoys: f.wireConvoys(w), convoysAt: g.ms }; };
  const ctx = { state, bus: { on: (e: string, fn: (ev: unknown) => void) => { on.set(e, fn); return () => {}; } }, groundHeight: () => 0 } as unknown as GameContext;
  const warmed: string[] = [], audio = m.a.createFrontAudio(ctx, mix, { warm: (n) => { warmed.push(n); }, duck() {}, random: () => (dice = (dice * 16807) % 2147483647) / 2147483647, wall: () => g.ms });
  /** `fights`: who stands at which banner. */
  const pass = (seconds: number, acted?: Record<string, { foes: number; friends: number }>): void => { for (let i = 0; i < seconds * 20; i++) { g.ms += 50; if (g.ms % 1000 === 0) { g.war = f.advance(plan, g.war, { now: g.ms, online: 1, ...(acted ? { acted } : {}) } as never).war; tell(); } audio.update(0.05); } };
  const doIt = (d: Deed): void => { g.war = f.deed(plan, g.war, d).war; tell(); audio.update(0.001); };
  tell(); audio.update(0.001);
  return { g, me, state, notes, on, warmed, pass, doIt, heard: (n: SoundName) => notes.filter((q) => q.name === n) };
}
const near = () => m.f.FRONT_PLAN.nodes.filter((n) => n.ring === 1)[1]!;

describe('the war by ear', () => {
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
    const n = near(), q = stand({ x: n.banner.x + 6, z: n.banner.z }), id = n.id as NodeId;
    n.camps.forEach((_, camp) => { while (q.g.war.nodes[id].camps[camp]!.men > 0) q.doIt({ t: 'camp', node: id, camp }); });
    expect(q.heard('camp_down')).toHaveLength(n.camps.length); expect(q.heard('their_horn')).toHaveLength(1);
    q.doIt({ t: 'captain', node: id }); q.doIt({ t: 'plant', node: id });
    expect(q.heard('banner_up')).toHaveLength(1); expect(q.heard('banner_up')[0]!.level).toBeGreaterThan(0.9);
    const marks = q.notes.length; q.pass(13); const d = q.notes.slice(marks).filter((v) => v.name === 'war_drum');
    expect(d.length).toBeGreaterThan(8); expect(d.at(-1)!.level).toBeGreaterThan(d[0]!.level * 1.3);
    // From the road of a neighbour of theirs.
    const p = m.sites.downTheRoad(q.state.front!, id, 1, 150), l = Math.hypot(p.x - q.me.x, p.z - q.me.z), v = d[2]!; expect((v.x * (p.x - q.me.x) + v.z * (p.z - q.me.z)) / (l * v.d)).toBeGreaterThan(0.7);
    for (let i = 0; i < 400 && q.g.war.nodes[id].phase === 'contested'; i++) { q.pass(1, { [id]: { foes: 0, friends: 2 } }); if (i % 6 === 0 && (q.g.war.nodes[id].contest?.left ?? 0) > 0) q.doIt({ t: 'wave', node: id } as never); }
    expect(q.g.war.nodes[id].phase).toBe('staging');
    expect(q.heard('war_shout')).toHaveLength(m.f.WAR.waves.n[1]!); expect(q.heard('their_horn')).toHaveLength(2);
    q.pass(12); expect(q.heard('place_taken')).toHaveLength(1); expect(q.heard('horn_answer').length).toBeGreaterThan(0);
    expect(q.heard('horn_answer')[0]!.s).toBeGreaterThan(q.heard('place_taken')[0]!.s + 3);
    // Quiet again: no drum without a wave.
    const after = q.notes.length; q.pass(20); expect(q.notes.slice(after).filter((v2) => v2.name.startsWith('war_'))).toEqual([]);
  });

  it('lets one hear a wagon before one sees it, going by, and gone', () => {
    const n = near(), id = n.id as NodeId, plan = m.f.FRONT_PLAN, q = stand({ x: 1e5, z: 1e5 });
    q.doIt({ t: 'phase', node: id, to: 'staging' });
    for (let i = 0; i < 900 && !q.g.war.convoys.some((c) => c.kind === 'pioneers'); i++) q.pass(1);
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
});
