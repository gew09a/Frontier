import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { TaleDef, TaleGoal, WireTale } from '@frontier/shared';
import type { NodeId } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../src/sim/entities.ts';
import type { World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';
import type { FrontWar } from '../src/world/frontline/war/state.ts';

/** People and quests of the second world, on the real land: somebody plays every written one, and the war takes none of them away unpaid. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const load = async () => ({
  s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), death: await import('../src/sim/combat/death.ts'),
  inter: await import('../src/world/interact.ts'), talk: await import('../src/world/vale/talk.ts'), tales: await import('../src/world/vale/tales.ts'), gather: await import('../src/world/crafts/gather.ts'), st: await import('../src/world/frontline/war/state.ts'), run: await import('../src/world/frontline/war/run.ts'), dev: await import('../src/dev/frontCommands.ts'), made: await import('../src/world/crafts/make.ts'), ent: await import('../src/sim/entities.ts'), zone: await import('../src/sim/zone.ts'),
});
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);

interface Game { world: World; zone: Zone; f: FrontWar; p: PlayerEntity; step(ms: number): void; until(ok: () => boolean, ms: number): boolean; to(x: number, z: number): void; wire(id: string): WireTale | undefined }
function game(cls: 'warrior' | 'mage' | 'ranger' = 'warrior'): Game {
  const world = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone = world.startZone, f = m.st.warIn(zone)!, p = m.world.spawnPlayer(zone, 'Orla', cls);
  p.god = true;
  let now = 0, log: readonly WireTale[] = [];
  const g: Game = {
    world, zone, f, p,
    step(ms) { for (let t = 0; t < ms; t += 50) { p.lastInputAt = now; m.world.tickWorld(world, now += 50); for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); for (const o of p.outbox.splice(0)) if (o.t === 'tales') log = o.log; } },
    until(ok, ms) { for (let t = 0; t < ms; t += 250) { if (ok()) return true; g.step(250); } return ok(); },
    to(x, z) { m.tele.teleportPlayer(zone, p, x, z); },
    wire: (id) => log.find((t) => t.id === id),
  };
  g.step(1500);
  return g;
}
const node = (g: Game, id: NodeId, what: 'camps' | 'captain' | 'phase', to?: string): void => { m.dev.runFrontCommand(g.world, g.p, { k: 'node', do: what, id, ...(to ? { to } : {}) } as never); g.step(1200); };
/** Whatever stands between the war and this quest is done by somebody else. */
function setStage(g: Game, t: TaleDef): void {
  const { node: id, open } = t.front!, d = m.f.nodeOf(g.f.plan, id);
  for (const o of g.f.plan.nodes) if (o.ring > 0 && o.ring < d.ring) node(g, o.id, 'phase', 'front');
  if (d.ring === 0) return;
  const s = m.f.standOf(m.f.wireNode(g.f.plan, g.f.war, id));
  if (open.includes(s)) return;
  node(g, id, 'phase', open.includes('theirs') ? 'enemy' : open.includes('taken') ? 'staging' : open.includes('front') ? 'front' : 'pacified');
}
function meet(g: Game, who: string): void {
  const d = m.s.PEOPLE[who as keyof typeof m.s.PEOPLE]!;
  g.to(d.x + 1.2, d.z + 0.8);
  const there = () => [...g.zone.npcs.values()].find((e) => e.person?.id === who);
  expect(g.until(() => { const e = there(); return !!e && Math.hypot(e.move.x - g.p.move.x, e.move.z - g.p.move.z) < 4; }, 15_000), `${who} is not where the arrow says`).toBe(true);
  m.inter.interact(g.zone, g.p, there()!.id, g.zone.now); g.step(100);
}
const has = (g: Game, id: string): boolean => m.tales.findTale(g.p, id) !== undefined;
function reach(g: Game, t: TaleDef, goal: TaleGoal, i: number): void {
  const open = (): boolean => { const mine = m.tales.findTale(g.p, t.id); return !!mine && m.s.goalOpen(t, mine.parts, i); };
  if (!open()) return;
  g.step(1200);
  const at = g.wire(t.id)?.goals.find((o) => o.g === i);
  if (goal.t !== 'use') expect(at, `${t.id}: the arrow has nowhere to go for "${goal.label}"`).toBeDefined();
  if (at) expect(Math.abs(at.x) < 1600 && Math.abs(at.z) < 1100 && (at.x !== 0 || at.z !== 0), `${t.id}: ${JSON.stringify(at)}`).toBe(true);
  switch (goal.t) {
    case 'talk': meet(g, goal.who!); break;
    case 'gather': for (let n = 0; n < 40 && open(); n++) m.gather.gain(g.zone, g.p, goal.of[0]!, 1, 'node', g.p.move); break;
    case 'explore': g.to(at!.x, at!.z); g.step(1200); break;
    case 'kill': case 'collect': {
      const foes = goal.t === 'kill' ? goal.enemies : goal.from;
      for (let n = 0; n < 80 && open(); n++) { const e = m.ent.createEnemy(g.zone.nextId(), m.s.ENEMIES[foes[n % foes.length]!], 12, g.p.move.x + 3, g.p.move.z, 0, 0, null, g.zone.collision); m.zone.addEntity(g.zone, e); e.credit.add(g.p.id); m.death.die(g.zone, e, g.p.id); }
      break;
    }
    case 'war': {
      const id = goal.node!, helped = () => { m.st.lendHand(g.f, id, [g.p]); };
      if (goal.act === 'made') { for (const fn of m.made.ON_MADE) fn(g.zone, g.p); break; }
      if (goal.act === 'load') { for (let n = 0; n < goal.count; n++) for (const fn of m.run.ON_DEED) fn(g.zone, g.p, 'load', g.f.war.nodes[id].loading?.from ?? null); break; }
      helped();
      if (goal.act === 'camp') node(g, id, 'camps'); else if (goal.act === 'captain') node(g, id, 'captain'); else if (goal.act === 'held') node(g, id, 'phase', 'staging'); else if (goal.act === 'walk' || goal.act === 'ours') node(g, id, 'phase', 'front'); else if (goal.act === 'plot') { g.f.war.nodes[id].plots[goal.plot!] = 1; g.step(2000); } else for (const fn of m.run.ON_DEED) fn(g.zone, g.p, 'beaten', null);
      break;
    }
    default: throw new Error(`nobody knows how to do "${goal.t}" here`);
  }
  g.step(1200);
  expect(open(), `${t.id}: "${goal.label}" does not count, ${JSON.stringify(m.tales.findTale(g.p, t.id))}`).toBe(false);
}
function play(g: Game, t: TaleDef): void {
  setStage(g, t);
  meet(g, t.giver);
  m.talk.taleAction(g.zone, g.p, 'accept', t.id); g.step(200);
  expect(has(g, t.id), `${t.id} cannot be had: ${JSON.stringify(m.tales.talesAt(g.p, t.giver))}`).toBe(true);
  t.goals.forEach((goal, i) => { if (!m.s.isLastWord(goal)) reach(g, t, goal, i); });
  const end = m.s.enderOf(t, g.p.classId);
  expect(g.until(() => m.f.isThere(end, m.f.frontNow()), 3000), `${end} has not come`).toBe(true);
  meet(g, end);
  const deeds = g.p.front!.deeds;
  m.talk.taleAction(g.zone, g.p, 'turnin', t.id); g.step(200);
  expect(g.p.tales.done, `${t.id} cannot be handed in`).toContain(t.id);
  expect(g.p.front!.deeds).toBeGreaterThan(deeds);
}

describe('the first forty minutes', () => {
  it('six pages lead from the portal to the first tents, one after the other', () => {
    const g = game(), pages = m.f.FRONT_TALES.filter((t) => t.page !== undefined);
    expect(pages.map((t) => t.page)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const t of pages) {
      // Nobody else has anything to say before that, or the next page would not be the next thing.
      const done = (id: string) => g.p.tales.done.includes(id); expect(pages.filter((q) => !done(q.id) && m.s.isNext(q, done, 12, done)).map((q) => q.id)).toEqual([t.id]);
      play(g, t);
    }
    expect(g.f.war.nodes[pages[5]!.front!.node].phase).toBe('front');
  }, 240_000);

  it('whoever comes when the first place is ours already begins with the same two, and is not asked to break its camps', () => {
    const g = game(), pages = m.f.FRONT_TALES.filter((t) => t.page !== undefined);
    node(g, pages[5]!.front!.node, 'phase', 'front');
    play(g, pages[0]!); play(g, pages[1]!);
    const done = (id: string) => g.p.tales.done.includes(id);
    expect(pages.filter((q) => !done(q.id) && m.s.isNext(q, done, 12, done))).toEqual([]);
  }, 120_000);

  it('what somebody else has done meanwhile is done', () => {
    const g = game(), pages = m.f.FRONT_TALES.filter((t) => t.page !== undefined), camps = pages[3]!, id = camps.front!.node;
    for (const t of pages.slice(0, 3)) play(g, t);
    meet(g, camps.giver); m.talk.taleAction(g.zone, g.p, 'accept', camps.id); g.step(500); expect(has(g, camps.id)).toBe(true);
    g.to(-1330, 330); node(g, id, 'phase', 'front'); g.step(1500);
    expect(m.tales.isReady(m.tales.findTale(g.p, camps.id)!)).toBe(true);
    // Rook has got up and stands beside the banner; that is where one hands it in.
    meet(g, camps.ender as string); m.talk.taleAction(g.zone, g.p, 'turnin', camps.id); expect(g.p.tales.done).toContain(camps.id);
  }, 240_000);
});
